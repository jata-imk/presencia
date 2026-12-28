import { z } from "zod";
import type { ImageStyle } from "./image-styles.js";
import {
  IMAGE_ASPECT_OPTIONS,
  imageAspectRatioSchema,
  type ImageAspectRatio,
  type StyleReference,
} from "./images.js";
import {
  CAROUSEL_MAX_BY_NETWORK,
  type CardContent,
  type CarouselSlide,
  type SocialNetwork,
} from "./publication.js";

// El carrusel (F10.6): varias imágenes en una publicación, en orden, la
// primera es la portada.
//
// Vive en `content.slides` y NO reemplaza a `assetIds`: `assetIds` se deriva
// de los slides al escribir (las imágenes de los slides, en orden, sin
// huecos). Así la publicación y las vistas previas siguen leyendo una sola
// lista, y una card sin `slides` es la de imagen suelta de siempre.
//
// Un slide puede existir sin imagen todavía (solo su prompt): ocupa su lugar
// en el orden y no cuenta en `assetIds`.

/**
 * Cuántas imágenes acepta cada red en una publicación. De partida, lo que
 * dicen las redes; el PR de publicar (F10.6 PR6) los confirma contra los
 * openapi de PostFast y Upload-Post y los baja si un proveedor no llega.
 * 0 = la red no lleva imagen (video). Los valores viven en publication.ts
 * (CAROUSEL_MAX_BY_NETWORK), donde las tools del chat también los usan.
 */
export const NETWORK_MAX_IMAGES: Record<SocialNetwork, number> = CAROUSEL_MAX_BY_NETWORK;

/** Las imágenes de los slides, en orden y sin los que no tienen. */
export function assetIdsOfSlides(slides: readonly CarouselSlide[]): string[] {
  return slides.flatMap((slide) => (slide.assetId ? [slide.assetId] : []));
}

/** La card con estos slides; con uno solo deja de ser carrusel. */
export function withSlides<C extends CardContent>(content: C, slides: CarouselSlide[]): C {
  if (content.archetype === "video_script") return content;
  if (slides.length <= 1) {
    // Un carrusel de uno es una imagen suelta: vuelve a la forma de siempre,
    // con el prompt y la imagen del slide que quedó.
    // El prompt es el del slide que quedó, o ninguno: el de la portada que se
    // quitó describiría una imagen que ya no está.
    const rest: Record<string, unknown> = { ...content };
    delete rest.slides;
    delete rest.slidesAspect;
    delete rest.imagePrompt;
    const only = slides[0];
    return {
      ...rest,
      ...(only?.imagePrompt !== undefined ? { imagePrompt: only.imagePrompt } : {}),
      assetIds: only?.assetId ? [only.assetId] : [],
    } as C;
  }
  return { ...content, slides, assetIds: assetIdsOfSlides(slides) };
}

/**
 * «Publicar con las que hay» (2026-12-24): los slides que sí tienen imagen. Si
 * ninguno la tiene queda solo la portada, con su prompt: la card vuelve a ser
 * una imagen suelta sin generar, que se publica solo con el texto.
 *
 * La usan la API, que los quita, y la web, que dice antes del clic cuántos
 * quedan.
 */
export function keepFilledSlides(slides: readonly CarouselSlide[]): CarouselSlide[] {
  const filled = slides.filter((slide) => slide.assetId);
  return filled.length > 0 ? filled : slides.slice(0, 1);
}

/** Si `slideId` es un slide de la card (en una imagen suelta, solo FIRST_SLIDE_ID). */
export function hasSlide(content: CardContent, slideId: string): boolean {
  return slidesOf(content).some((s) => s.id === slideId);
}

/**
 * Los slides de la card. Una imagen suelta se ve como un carrusel de uno
 * (su prompt y su imagen): con eso "agregar slide" a una card que no era
 * carrusel conserva lo que ya tenía como portada.
 */
export function slidesOf(content: CardContent): CarouselSlide[] {
  if (content.archetype === "video_script") return [];
  if (content.slides) return content.slides;
  return [
    {
      id: FIRST_SLIDE_ID,
      ...(content.imagePrompt !== undefined ? { imagePrompt: content.imagePrompt } : {}),
      ...(content.assetIds[0] ? { assetId: content.assetIds[0] } : {}),
    },
  ];
}

/**
 * El id del slide implícito de una card que no es carrusel. Fijo y no
 * aleatorio: un trabajo que empezó sobre la imagen suelta lo registra (en sus
 * filas y en `job.slideIds`) y así encuentra "su" slide aunque la card se
 * vuelva carrusel o se reordene mientras genera.
 */
export const FIRST_SLIDE_ID = "00000000-0000-4000-8000-000000000001";

/**
 * Pone una imagen en su lugar: en el slide `slideId` si la card es carrusel,
 * o como LA imagen si no. Sin `slideId` en un carrusel, va a la portada.
 * Un slide que ya no existe (se borró mientras generaba) no recibe nada:
 * la imagen igual queda en las versiones de la card.
 */
export function placeImage<C extends CardContent>(
  content: C,
  assetId: string,
  slideId?: string | null,
): C {
  if (content.archetype === "video_script") return content;
  if (!content.slides) {
    if (slideId && slideId !== FIRST_SLIDE_ID) return content;
    return { ...content, assetIds: [assetId] };
  }
  const target = slideId ?? content.slides[0]!.id;
  if (!content.slides.some((s) => s.id === target)) return content;
  return withSlides(
    content,
    content.slides.map((s) => (s.id === target ? { ...s, assetId } : s)),
  );
}

/**
 * F12: quita estas imágenes de la card (se eliminaron de Biblioteca). En un
 * carrusel el slide se queda en su lugar, con su prompt y sin imagen: el
 * orden que armó el creator no cambia, y el slide se puede volver a llenar.
 * Devuelve el mismo objeto si la card no tenía ninguna.
 */
export function removeImages<C extends CardContent>(content: C, assetIds: readonly string[]): C {
  if (content.archetype === "video_script") return content;
  const gone = new Set(assetIds);
  if (!content.assetIds.some((id) => gone.has(id))) return content;
  if (!content.slides) {
    return { ...content, assetIds: content.assetIds.filter((id) => !gone.has(id)) };
  }
  return withSlides(
    content,
    content.slides.map((slide) => {
      if (!slide.assetId || !gone.has(slide.assetId)) return slide;
      const rest = { ...slide };
      delete rest.assetId;
      return rest;
    }),
  );
}

/** La imagen de la que las de la card toman el estilo, si tiene. */
export function styleReferenceOf(content: CardContent): StyleReference | null {
  return content.archetype === "video_script" ? null : (content.styleReference ?? null);
}

/** La card con esta referencia de estilo, o sin ninguna. */
export function withStyleReference<C extends CardContent>(
  content: C,
  reference: StyleReference | null,
): C {
  if (content.archetype === "video_script") return content;
  const rest: Record<string, unknown> = { ...content };
  delete rest.styleReference;
  return { ...rest, ...(reference ? { styleReference: reference } : {}) } as C;
}

/**
 * Lo que es imagen en la card: `assetIds`, la referencia de estilo y, si es
 * carrusel, `slides`. Lo que el texto no toca: editar, restaurar una versión o
 * reescribir con IA lo copian tal cual de la card viva.
 */
export function mediaOf(content: CardContent): Pick<CardContent, "assetIds"> & {
  slides?: CarouselSlide[];
  slidesAspect?: ImageAspectRatio;
  styleReference?: StyleReference;
} {
  const { assetIds } = content;
  if (content.archetype === "video_script") return { assetIds };
  const { slides, slidesAspect, styleReference } = content;
  return {
    assetIds,
    ...(slides ? { slides, ...(slidesAspect ? { slidesAspect } : {}) } : {}),
    ...(styleReference ? { styleReference } : {}),
  };
}

/** La proporción del carrusel: la elegida, o la primera que usa la red. */
export function carouselAspect(content: CardContent, network: SocialNetwork): ImageAspectRatio {
  const options = IMAGE_ASPECT_OPTIONS[network];
  const chosen = content.archetype !== "video_script" ? content.slidesAspect : undefined;
  return chosen && options.includes(chosen) ? chosen : options[0]!;
}

/**
 * Cuántas imágenes van como referencia de estilo al generar un slide, contando
 * la que eligió el creator. Los generadores aceptan más (14 y 16), pero cada
 * una se paga y con tres ya se ve la serie (decisión de Jose, 2026-12-23).
 */
export const STYLE_REFERENCES_MAX = 3;

/**
 * Qué cuenta como «del mismo estilo» al generar un slide:
 * - `style`: hechas en ese estilo del catálogo (`PublicationCardDto.assetStyles`);
 * - `reference`: hechas con la misma imagen de referencia
 *   (`PublicationCardDto.styleReferenceState.assetIds`). La referencia manda
 *   sobre el estilo, así que sus imágenes no tienen ninguno que comparar.
 */
export type SameStyle =
  | { style: ImageStyle; assetStyles: Readonly<Record<string, ImageStyle>> }
  | { reference: StyleReference; madeWith: readonly string[] };

/**
 * Las imágenes del carrusel que van como referencia de estilo al generar
 * `targetSlideIds`: las de los OTROS slides que son del mismo estilo, en orden
 * (la portada primero) y hasta STYLE_REFERENCES_MAX. Vacío si ninguna coincide.
 *
 * Con una referencia del creator, esa va aparte y primero, y ocupa uno de los
 * lugares; aquí no viene, ni repetida si también es la imagen de un slide.
 *
 * Una foto subida nunca es referencia: no está en `assetStyles` ni se hizo con
 * nada. La imagen que se va a reemplazar tampoco, ni siquiera si otro slide usa
 * la misma: regenerar es pedir otra.
 *
 * La usan la API, que las manda al generador, y la web, que las enseña antes
 * del clic: lo que se ve es lo que se manda.
 */
export function styleReferencesFor(
  slides: readonly CarouselSlide[],
  same: SameStyle,
  targetSlideIds: readonly string[],
): string[] {
  const skipped = new Set(
    slides.filter((slide) => targetSlideIds.includes(slide.id)).map((slide) => slide.assetId),
  );
  let matches: (assetId: string) => boolean;
  let max = STYLE_REFERENCES_MAX;
  if ("reference" in same) {
    if ("assetId" in same.reference) skipped.add(same.reference.assetId);
    matches = (assetId) => same.madeWith.includes(assetId);
    max -= 1;
  } else {
    matches = (assetId) => same.assetStyles[assetId] === same.style;
  }
  const matching = slides.flatMap(({ assetId }) =>
    assetId && !skipped.has(assetId) && matches(assetId) ? [assetId] : [],
  );
  return [...new Set(matching)].slice(0, max);
}

/** Agregar un slide: con el prompt que se quiera, o vacío para llenarlo después. */
export const addSlideBodySchema = z.object({
  imagePrompt: z.string().trim().max(2000).optional(),
});
export type AddSlideBody = z.infer<typeof addSlideBodySchema>;

/** Cambiar el prompt de un slide (el de la imagen que TODAVÍA no se genera). */
export const updateSlideBodySchema = z.object({
  imagePrompt: z.string().trim().max(2000),
});
export type UpdateSlideBody = z.infer<typeof updateSlideBodySchema>;

/** El orden nuevo: los mismos ids, todos, una vez cada uno. La primera es la portada. */
export const reorderSlidesBodySchema = z.object({
  slideIds: z.array(z.uuid()).min(2).max(10),
});
export type ReorderSlidesBody = z.infer<typeof reorderSlidesBodySchema>;

/**
 * Quitar de un golpe los slides sin imagen, de una card o de todo un lote. Van
 * los ids que el creator vio que se quitaban: si en alguna ya no son esos (otra
 * pestaña llenó uno), no se quita ninguno de ninguna.
 */
export const dropEmptySlidesBodySchema = z.object({
  cards: z.array(z.object({ cardId: z.uuid(), slideIds: z.array(z.uuid()).min(1).max(10) })).min(1),
});
export type DropEmptySlidesBody = z.infer<typeof dropEmptySlidesBodySchema>;

/** "Recorte: 4:5 / 1:1": la proporción de todo el carrusel. */
export const setSlidesAspectBodySchema = z.object({ aspectRatio: imageAspectRatioSchema });
export type SetSlidesAspectBody = z.infer<typeof setSlidesAspectBodySchema>;

export const slideParamSchema = z.object({ id: z.uuid(), slideId: z.uuid() });

/**
 * F10.6: los slides (1-based) de un carrusel que todavía no tienen imagen.
 * Un carrusel a medias no se programa (la API lo rechaza): al programar, el
 * drawer pregunta si se generan o se quitan (missing-plan.ts).
 */
export function missingSlides(content: CardContent): number[] {
  if (content.archetype === "video_script" || !content.slides) return [];
  return content.slides.flatMap((slide, i) => (slide.assetId ? [] : [i + 1]));
}

/**
 * Las imágenes que la card ya dice que lleva y todavía no tiene. En un
 * carrusel, cada slide sin imagen (la API no programa uno a medias, tenga
 * prompt o no); en una imagen suelta, la que trae `imagePrompt` y no se ha
 * generado. `null` si no le falta ninguna.
 *
 * `draftPrompt`: la descripción que el creator escribió en el editor y todavía
 * no está en la card (image-draft-store.ts). También es una imagen que espera.
 *
 * No dice CÓMO se va a llenar (generada, subida, traída de Biblioteca): eso
 * lo decide quien la muestra.
 */
export type MissingImages =
  { kind: "carousel"; slides: number[]; total: number } | { kind: "single" };

export function missingImages(content: CardContent, draftPrompt?: string): MissingImages | null {
  if (content.archetype === "video_script") return null;
  if (content.slides) {
    const slides = missingSlides(content);
    return slides.length > 0 ? { kind: "carousel", slides, total: content.slides.length } : null;
  }
  const described = [content.imagePrompt, draftPrompt].some((prompt) => prompt?.trim());
  return described && content.assetIds.length === 0 ? { kind: "single" } : null;
}

/** Cuántas imágenes faltan, para sumar las de varias cards. */
export function missingImageCount(missing: MissingImages | null): number {
  if (!missing) return 0;
  return missing.kind === "carousel" ? missing.slides.length : 1;
}
