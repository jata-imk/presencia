import {
  NETWORK_LABELS,
  NETWORK_MAX_IMAGES,
  slidesOf,
  type CardContent,
  type CardToolOutput,
  type PublicationCardDto,
  type SocialNetwork,
  type StyleReference,
} from "@presencia/shared";
import type { PreparedAction } from "../assistant-actions/action-registry.js";
import { invalid } from "../chat/chat-target.js";
import type { ReferenceFinder } from "../images/find-reference.js";
import { excerptOf, isGenerating } from "./draft-target.js";

// Dónde va cada foto del chat en una publicación (F12.9 PR6, ADR-005). Puro.

/** El slide de cada foto; null es uno nuevo, al final. */
export type PhotoSlots = (string | null)[];

/**
 * El lugar de `count` fotos en una publicación que ya existe. Con `slide` (desde 1),
 * de ese en adelante. Sin él, una imagen suelta se reemplaza, y en un carrusel van a
 * los slides vacíos en orden; si no hay, se pregunta cuál.
 */
export function slotsFor(
  content: CardContent,
  network: SocialNetwork,
  count: number,
  slide?: number,
): { slots: PhotoSlots } | { reason: string } {
  if (content.archetype === "video_script") {
    return { reason: "es un guion de video: no lleva imagen." };
  }
  const slides = slidesOf(content);
  const max = NETWORK_MAX_IMAGES[network];
  if (slide !== undefined && (!Number.isInteger(slide) || slide < 1 || slide > slides.length + 1)) {
    return { reason: `ese slide no existe: tiene ${String(slides.length)}.` };
  }
  let free: string[];
  if (slide !== undefined) free = slides.slice(slide - 1).map(({ id }) => id);
  else if (!content.slides) free = slides.map(({ id }) => id);
  else {
    free = slides.flatMap(({ id, assetId }) => (assetId ? [] : [id]));
    if (free.length === 0) {
      return {
        reason: `su carrusel ya tiene imagen en los ${String(slides.length)} slides. Pregúntale cuál cambia y pásalo en slide, o ${String(slides.length + 1)} para agregarla al final.`,
      };
    }
  }
  const slots: PhotoSlots = Array.from({ length: count }, (_, i) => free[i] ?? null);
  const total = slides.length + slots.filter((id) => id === null).length;
  if (total > max) {
    return {
      reason: `${NETWORK_LABELS[network]} acepta hasta ${String(max)} imágenes por publicación, y quedarían ${String(total)}. Pregúntale cuáles deja.`,
    };
  }
  return { slots };
}

type PhotoProblem = NonNullable<CardToolOutput["fotosQueFaltaron"]>["motivos"][number];

const PROBLEMS: Partial<Record<PhotoProblem, string>> = {
  ambigua: "hay varias con ese nombre en este chat y no se sabe cuál es",
  "sin-imagen": "esa propuesta no tiene una imagen lista",
  generando: "todavía se está generando",
  desconocida: "por una falla nuestra no se pudo consultar",
  error: "por una falla nuestra no se pudo poner",
  apagada:
    "él apagó «Poner tus fotos en un borrador» en [Herramientas](/configuracion/herramientas). Las puede poner él desde el borrador",
  preguntar:
    "en Herramientas pidió que le preguntes antes. Pídelo ahora con poner_imagen, todas en una sola llamada y en su orden: le deja la tarjeta",
};

/** Por qué no se pudo usar una imagen del chat. */
export const photoProblem = (problem: PhotoProblem): string =>
  PROBLEMS[problem] ?? "no está en este chat (o no es una imagen, o ya se borró)";

export interface PhotoData {
  cardId: string;
  photos: StyleReference[];
  slots: PhotoSlots;
}

/** Qué imágenes van en qué lugar de un borrador que ya existe, y lo que dice la tarjeta. */
export async function photoProposal({
  card,
  refs,
  slide,
  findImage,
  alreadyHas,
}: {
  card: PublicationCardDto;
  refs: readonly string[];
  slide: number | undefined;
  findImage: ReferenceFinder;
  alreadyHas: (photos: readonly StyleReference[]) => Promise<boolean>;
}): Promise<PreparedAction<PhotoData>> {
  if (card.status !== "draft" && card.status !== "failed") {
    return invalid(
      "esa publicación ya está programada o publicada. Para cambiarle la imagen, primero cancela él la programación en el Calendario.",
    );
  }
  if (isGenerating(card)) {
    return invalid(
      "su imagen se está generando y al terminar taparía la foto. Dile que te la pida otra vez en cuanto la vea lista.",
    );
  }
  const photos: StyleReference[] = [];
  for (const ref of new Set(refs)) {
    const found = await findImage(ref);
    if (typeof found === "string") {
      return invalid(`la imagen ${ref.slice(0, 40)}: ${photoProblem(found)}.`);
    }
    photos.push(found.target);
  }
  if (photos.length === 0) return invalid("faltan los ids de las imágenes, en imagenes.");
  // Rehacer la respuesta, o pedirlo dos veces: no se copia otra vez.
  if (slide === undefined && (await alreadyHas(photos))) {
    return { kind: "unchanged", reason: "el borrador ya tiene esas imágenes." };
  }
  const plan = slotsFor(card.content, card.network, photos.length, slide);
  if ("reason" in plan) return invalid(plan.reason);
  const what = photos.length === 1 ? "tu imagen" : `tus ${String(photos.length)} imágenes`;
  const where = slide === undefined ? "" : ` (slide ${String(slide)})`;
  return {
    kind: "ready",
    data: { cardId: card.id, photos, slots: plan.slots },
    title: `Poner ${what} en tu borrador de ${NETWORK_LABELS[card.network]}${where}\n«${excerptOf(card.content)}»`,
  };
}
