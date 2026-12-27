import {
  FIRST_SLIDE_ID,
  keepFilledSlides,
  NETWORK_LABELS,
  NETWORKS_REQUIRING_MEDIA,
  slidesOf,
  type CardImageJob,
  type GenerateCardImageBody,
  type PublicationCardDto,
} from "@presencia/shared";
import {
  effectiveImageJob,
  enumerateSlides,
  missingImageCount,
  missingImages,
  type MissingImages,
} from "./card-image.js";
import type { ImageDraft } from "../../stores/image-draft-store.js";
import {
  missingImageRequest,
  requestedImages,
  undescribedSlides,
  type GeneratorsConfig,
} from "./generate-request.js";

// Programar con imágenes pendientes (2026-12-24): qué le falta a cada card del
// lote, qué se puede hacer con ella y cómo va. Puro: lo pintan el diálogo
// «Faltan N imágenes» y el avance de «Generar y programar», y lo decide el hook
// que lanza (use-generate-and-schedule.ts). No sabe CON QUÉ se genera una
// imagen ni cuánto cuesta: el precio lo dice el servidor (`GET /images/quote`).

/** Solo estas pueden cambiar de imagen; una programada ya viajó con la suya. */
export function isEditableCard(card: Pick<PublicationCardDto, "status">): boolean {
  return card.status === "draft" || card.status === "failed";
}

/** Por qué no se puede generar lo que le falta a una card, dicho antes del clic. */
export type MissingObstacle =
  /** La imagen de la que toma el estilo se borró: la API contestaría 410. */
  | { kind: "reference_gone" }
  /** Slides vacíos que no dicen qué imagen llevan (su lugar, desde 1). */
  | { kind: "no_prompt"; slides: number[] }
  /**
   * Se está generando otra imagen de la card, y estos slides no van en ese
   * trabajo. Una card tiene uno a la vez: no se pueden pedir hasta que termine.
   */
  | { kind: "busy"; slides: number[] };

export interface MissingItem {
  card: PublicationCardDto;
  missing: MissingImages;
  /** Ya tiene un trabajo de imagen corriendo: se espera, no se vuelve a pedir. */
  generating: boolean;
  obstacle: MissingObstacle | null;
  /** Lo que se pediría para llenarla; null si nada (genera ya, o no se puede). */
  request: GenerateCardImageBody | null;
  /** Los slides sin imagen: los que quita «Publicar con las que hay». */
  emptySlideIds: string[];
  /** Cuántas imágenes le quedan si se publica así. */
  left: number;
}

export interface MissingPlan {
  items: MissingItem[];
  /** Cuántas imágenes faltan en total. */
  count: number;
  /** Cuántas se pedirían: las únicas que se cobran. */
  toRequest: number;
  /** Alguna se está generando ahora. */
  waiting: boolean;
  /** Con un solo impedimento no se genera ninguna del lote. */
  canGenerate: boolean;
  /** Las que no se pueden publicar sin al menos una imagen. */
  needImage: MissingItem[];
  /** Si se puede ofrecer «Publicar con las que hay». */
  canPublishAsIs: boolean;
}

/**
 * Lo que falta en las cards que se van a programar, o null si no falta nada.
 * `cards` son solo las que se programan: una que se queda en borrador no
 * estorba al resto. `draftOf`: lo que el creator eligió en el editor de cada una
 * sin generar todavía (image-draft-store.ts). `config`: para pedirlas con el
 * generador que enseña cada card (`missingImageRequest`).
 */
export function planMissing(
  cards: readonly PublicationCardDto[],
  now: number,
  draftOf: (card: PublicationCardDto) => ImageDraft = () => ({}),
  config: GeneratorsConfig | null = null,
): MissingPlan | null {
  const items = cards.flatMap((card): MissingItem[] => {
    const draft = draftOf(card);
    const missing = isEditableCard(card) ? missingImages(card.content, draft.prompt) : null;
    if (!missing) return [];
    const job = effectiveImageJob(card.imageJob, now);
    const generating = job?.status === "generating";
    const request = missingImageRequest(card, draft, config);
    const obstacle = generating ? leftOut(card, job) : obstacleOf(card, request);
    const slides = slidesOf(card.content);
    return [
      {
        card,
        missing,
        generating,
        obstacle,
        request: generating || obstacle ? null : request,
        emptySlideIds:
          missing.kind === "carousel"
            ? slides.filter((slide) => !slide.assetId).map((slide) => slide.id)
            : [],
        left: keepFilledSlides(slides).filter((slide) => slide.assetId).length,
      },
    ];
  });
  if (items.length === 0) return null;
  const waiting = items.some((item) => item.generating);
  const needImage = items.filter(
    (item) => item.left === 0 && NETWORKS_REQUIRING_MEDIA.has(item.card.network),
  );
  return {
    items,
    count: items.reduce((sum, item) => sum + missingImageCount(item.missing), 0),
    toRequest: items.reduce((sum, item) => sum + requestedImages(item.request), 0),
    waiting,
    canGenerate: items.every((item) => item.obstacle === null),
    needImage,
    // Mientras una se genera no se quitan slides: la imagen llegaría, cobrada,
    // a un lugar que ya no existe.
    canPublishAsIs: !waiting && needImage.length === 0,
  };
}

/** Lo que falta y el trabajo en curso no va a llenar; null si las llena todas. */
function leftOut(card: PublicationCardDto, job: CardImageJob): MissingObstacle | null {
  const asked = job.slideIds ?? [FIRST_SLIDE_ID];
  const slides = slidesOf(card.content).flatMap((slide, i) =>
    slide.assetId || asked.includes(slide.id) ? [] : [i + 1],
  );
  return slides.length > 0 ? { kind: "busy", slides } : null;
}

function obstacleOf(
  card: PublicationCardDto,
  request: GenerateCardImageBody | null,
): MissingObstacle | null {
  if (card.styleReferenceState?.available === false) return { kind: "reference_gone" };
  if (card.content.archetype !== "video_script" && card.content.slides) {
    const slides = undescribedSlides(card.content.slides);
    return slides.length > 0 ? { kind: "no_prompt", slides } : null;
  }
  return request ? null : { kind: "no_prompt", slides: [] };
}

const slidesPhrase = (slides: number[], one = "el slide", many = "los slides") =>
  `${slides.length === 1 ? one : many} ${enumerateSlides(slides)}`;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Qué le falta a la card, en una línea bajo su red. */
export function describeMissing({ missing, generating, obstacle }: MissingItem): string {
  if (generating && !obstacle) return "Se está generando.";
  if (missing.kind === "single") return "Falta su imagen.";
  return missing.slides.length === missing.total
    ? `Faltan las ${String(missing.total)} del carrusel.`
    : `${missing.slides.length === 1 ? "Falta la del" : "Faltan las de los"} ${slidesPhrase(missing.slides, "slide", "slides")}.`;
}

/** Por qué no se puede generar, y qué hacer. */
export function describeObstacle(obstacle: MissingObstacle): string {
  if (obstacle.kind === "reference_gone") {
    return "La imagen de la que toma el estilo ya no está.";
  }
  if (obstacle.kind === "busy") {
    return `Se está generando otra imagen de este carrusel. Cuando termine podrás generar ${slidesPhrase(obstacle.slides, "la del slide", "las de los slides")}.`;
  }
  if (obstacle.slides.length === 0) return "No dice qué imagen lleva. Descríbela.";
  return `${capital(slidesPhrase(obstacle.slides))} no ${obstacle.slides.length === 1 ? "dice" : "dicen"} qué imagen ${obstacle.slides.length === 1 ? "lleva. Descríbela" : "llevan. Descríbelas"}.`;
}

/** Qué pasa con la card si se publica con las imágenes que hay. */
export function describeAsIs({ card, missing, left }: MissingItem): string {
  const network = NETWORK_LABELS[card.network];
  if (left === 0 || missing.kind === "single") return `${network}: se publica solo el texto.`;
  const { slides } = missing;
  const removed = `${network}: ${slides.length === 1 ? "se quita" : "se quitan"} ${slidesPhrase(slides)}`;
  return left === 1 ? `${removed} y queda una sola imagen.` : `${removed}.`;
}

/** Un lugar de la card en el avance: su imagen, o que falta. */
export interface ProgressSlot {
  id: string;
  assetId: string | null;
  generating: boolean;
}

export interface ProgressRow {
  cardId: string;
  network: PublicationCardDto["network"];
  state: "generating" | "ready" | "stopped";
  slots: ProgressSlot[];
  /** Por qué se detuvo; null si no se detuvo. */
  problem: string | null;
}

export type BatchPhase =
  | { phase: "generating" | "ready" | "stopped"; rows: ProgressRow[] }
  /** Una card ya no es un borrador que se pueda programar: se abandona. */
  | { phase: "changed" };

/**
 * Cómo va el lote, leído de las cards vivas. La verdad es si la card tiene sus
 * imágenes, no el estado del trabajo: uno que llenó dos de tres slides termina
 * `done`.
 *
 * - `requesting`: los pedidos van en camino y la card todavía no dice que
 *   genera. Sin esto, el lote se daría por detenido antes de empezar.
 * - `rejected`: lo que contestó la API al pedir cada card, si no la aceptó.
 * - `draftOf`: como en `planMissing`. Una imagen descrita solo en el editor
 *   también falta: si la API no aceptó el pedido, la card no la menciona, y sin
 *   esto el lote se daría por listo y se publicaría sin ella.
 */
export function batchPhase(
  cardIds: readonly string[],
  byId: Readonly<Record<string, PublicationCardDto>>,
  {
    now,
    requesting,
    rejected,
    draftOf = () => ({}),
  }: {
    now: number;
    requesting: boolean;
    rejected: Readonly<Record<string, string>>;
    draftOf?: (card: PublicationCardDto) => ImageDraft;
  },
): BatchPhase {
  const rows: ProgressRow[] = [];
  for (const cardId of cardIds) {
    const card = byId[cardId];
    if (!card || !isEditableCard(card)) return { phase: "changed" };
    const job = effectiveImageJob(card.imageJob, now);
    const missing = missingImages(card.content, draftOf(card).prompt);
    const working = missing !== null && (requesting || job?.status === "generating");
    // Mientras se pide no se sabe cuáles: van todos los vacíos.
    const target = job?.status === "generating" ? (job.slideIds ?? [FIRST_SLIDE_ID]) : undefined;
    rows.push({
      cardId,
      network: card.network,
      state: working ? "generating" : missing ? "stopped" : "ready",
      slots: slidesOf(card.content).map((slide) => ({
        id: slide.id,
        assetId: slide.assetId ?? null,
        generating: working && !slide.assetId && (target?.includes(slide.id) ?? true),
      })),
      problem: working || !missing ? null : (rejected[cardId] ?? problemOf(card, missing, job)),
    });
  }
  if (rows.some((row) => row.state === "generating")) return { phase: "generating", rows };
  return { phase: rows.every((row) => row.state === "ready") ? "ready" : "stopped", rows };
}

/**
 * Por qué no salió. Con un trabajo a medias (`done` y le faltan) no se sabe si
 * cada slide falló o lo rechazaron: el trabajo guarda un solo resultado. Y si
 * el último trabajo era de otros slides, estos ni se intentaron.
 */
function problemOf(
  card: PublicationCardDto,
  missing: MissingImages,
  job: CardImageJob | null,
): string {
  const which = missing.kind === "carousel" ? capital(slidesPhrase(missing.slides)) : "La imagen";
  const many = missing.kind === "carousel" && missing.slides.length > 1;
  const asked = job ? (job.slideIds ?? [FIRST_SLIDE_ID]) : [];
  const tried = slidesOf(card.content).every((s) => s.assetId || asked.includes(s.id));
  if (!tried) return `${which}: falta${many ? "n" : ""} por generar.`;
  if (job?.status === "blocked") {
    return `${which}: el generador no quiso ${many ? "crearlas. Cambia lo que describen" : "crearla. Cambia lo que describe"}. No se cobró.`;
  }
  return `${which}: no se ${many ? "pudieron" : "pudo"} generar. No se cobró.`;
}
