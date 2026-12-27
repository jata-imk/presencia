import {
  carouselAspect,
  IMAGE_ASPECT_OPTIONS,
  jobGenerator,
  startingGenerator,
  type CarouselSlide,
  type GenerateCardImageBody,
  type ImagesConfigDto,
  type PublicationCardDto,
} from "@presencia/shared";
import type { ImageDraft } from "../../stores/image-draft-store.js";
import { missingImages } from "./card-image.js";

/** Lo que hace falta de la configuración para saber con cuál se genera. */
export type GeneratorsConfig = Pick<ImagesConfigDto, "generators" | "defaultGenerator">;

/** Menos que esto no describe una imagen; la API pide lo mismo. */
const PROMPT_MIN = 3;

function describes(prompt: string | undefined): boolean {
  return (prompt?.trim().length ?? 0) >= PROMPT_MIN;
}

/** Los slides sin imagen que ya dicen cuál llevan. */
export function describedEmptySlides(slides: readonly CarouselSlide[]): CarouselSlide[] {
  return slides.filter((slide) => !slide.assetId && describes(slide.imagePrompt));
}

/** Los slides sin imagen que NO dicen cuál llevan (su lugar, desde 1). */
export function undescribedSlides(slides: readonly CarouselSlide[]): number[] {
  return slides.flatMap((slide, i) =>
    !slide.assetId && !describes(slide.imagePrompt) ? [i + 1] : [],
  );
}

/**
 * Lo que se le pide a la API para generar las imágenes que le faltan a la card:
 * los slides sin imagen, o la imagen suelta que describe. Null si no hay nada
 * que pedir. Lo usan el botón de la card y «Generar y programar» del drawer,
 * para que las dos pidan lo mismo.
 *
 * `draft`: lo que el creator ya eligió en el editor sin generar todavía. Sin
 * estilo elegido va el del último trabajo; y si tampoco hay, no se manda y la
 * API usa el de la voz de ese chat. La imagen de referencia de la card, si
 * tiene, la pone la API y manda sobre los tres.
 *
 * `config`: de dónde sale el generador que enseña el selector de la card. Sin
 * ella solo se manda el que eligió: el del último trabajo pudo salir de la lista,
 * y pedirlo sería un 400.
 */
export function missingImageRequest(
  card: Pick<PublicationCardDto, "content" | "network" | "imageJob">,
  draft: ImageDraft = {},
  config: GeneratorsConfig | null = null,
): GenerateCardImageBody | null {
  const { content, network, imageJob } = card;
  if (content.archetype === "video_script" || !missingImages(content, draft.prompt)) return null;
  const style = draft.style ?? imageJob?.style;
  const generator = config
    ? startingGenerator(
        { chosen: draft.generator, last: imageJob && jobGenerator(imageJob) },
        config,
      )
    : draft.generator;
  const base = { ...(style ? { style } : {}), ...(generator ? { generator } : {}) };
  if (content.slides) {
    const slideIds = describedEmptySlides(content.slides).map((slide) => slide.id);
    if (slideIds.length === 0) return null;
    return { ...base, aspectRatio: carouselAspect(content, network), slideIds };
  }
  const prompt = draft.prompt ?? content.imagePrompt;
  if (!describes(prompt)) return null;
  // La proporción elegida, o la del último intento, como el composer de la card.
  const options = IMAGE_ASPECT_OPTIONS[network];
  const aspect = draft.aspectRatio ?? imageJob?.aspectRatio;
  return {
    ...base,
    aspectRatio: aspect && options.includes(aspect) ? aspect : options[0]!,
    prompt: prompt!.trim(),
  };
}

/** Cuántas imágenes dibuja ese pedido: por ellas se cobra. */
export function requestedImages(request: GenerateCardImageBody | null): number {
  if (!request) return 0;
  return request.slideIds?.length ?? 1;
}
