import {
  proposalImages,
  type CreateImageOutput,
  type ImageAspectRatio,
  type LibraryGenerationDto,
  type QuotaStatusDto,
} from "@presencia/shared";

// La imagen que el asistente propone en el chat (F12 PR11a-2): qué pinta su
// bloque. Puro, para probarlo sin zustand ni React.
//
// La propuesta vive en el part de la tool (`crear_imagen`); cómo va su
// generación, en `image_generations` (el último intento y, desde post-F12
// PR3, las versiones de cada propuesta, que trae el GET del chat y actualiza
// `image-batch`). El bloque cruza las dos (`imageBlockState`).

export type ImageProposal = Extract<CreateImageOutput, { proposalId: string }>;

export type ImageBlockStage =
  /** Sin generar: descripción y proporción editables y "Generar". */
  | "propuesta"
  | "generando"
  | "lista"
  /** Falló el proveedor: "Reintentar" con lo mismo que se pidió. */
  | "fallo"
  /** El proveedor la rechazó: se edita la descripción y se vuelve a generar. */
  | "rechazada"
  /** Salió, se cobró y el creator la borró de Biblioteca: se puede generar otra. */
  | "eliminada";

/**
 * Lo que dijo el servidor al pedirla, si no fue una generación: sin cuota
 * (402) o un conflicto (409: el tope de 3 en vuelo, o "acaba de terminar").
 * Se sobrepone al estado hasta el siguiente intento.
 */
export type ImageBlockOutcome =
  | { kind: "quota"; quota: QuotaStatusDto }
  | { kind: "conflict"; message: string }
  /** La imagen de la que partía ya no está: reintentar no sirve, así que no hay botón. */
  | { kind: "gone"; message: string };

/**
 * F12 PR11b: `directa` es la que el asistente pidió sin clic. Su fila ya
 * existe cuando llega el part, pero el aviso del stream o el GET pueden
 * tardar un instante: mientras, el bloque dice "generando" y no ofrece un
 * "Generar" que ya no toca.
 */
export function imageBlockStage(
  generation: LibraryGenerationDto | undefined,
  directa = false,
): ImageBlockStage {
  switch (generation?.status) {
    case undefined:
      return directa ? "generando" : "propuesta";
    case "generating":
      return "generando";
    // Lista sin imagen no debería existir (el servidor la da `deleted`), pero
    // si llegara no hay nada que mostrar: como borrada.
    case "done":
      return generation.assetId ? "lista" : "eliminada";
    case "failed":
      return "fallo";
    case "blocked":
      return "rechazada";
    case "deleted":
      return "eliminada";
  }
}

/** Lo que pinta el bloque de una propuesta con todas sus generaciones (post-F12 PR3). */
export interface ImageBlockState {
  stage: ImageBlockStage;
  /**
   * La generación que el bloque muestra: la elegida si manda (shared
   * `proposalImages`), si no el último intento. De ella salen los valores,
   * la imagen y "Reintentar".
   */
  shown: LibraryGenerationDto | undefined;
  /** Las que salieron y siguen en Biblioteca, de la más vieja a la más nueva. */
  versions: LibraryGenerationDto[];
  /** La elegida (null sin versiones). */
  chosen: LibraryGenerationDto | null;
}

/**
 * El estado del bloque con todas las generaciones de la propuesta. Lo último
 * que pasó manda (decisión de Jose): si el creator pidió otra versión y falló,
 * el bloque dice que falló (la tira sigue para volver); si después eligió una,
 * vuelve a "lista" con ella.
 */
export function imageBlockState(
  generations: readonly LibraryGenerationDto[],
  directa = false,
): ImageBlockState {
  const images = proposalImages(generations);
  if (!images) {
    return {
      stage: imageBlockStage(undefined, directa),
      shown: undefined,
      versions: [],
      chosen: null,
    };
  }
  const { latest, versions, chosen, showsChosen } = images;
  return showsChosen && chosen
    ? { stage: "lista", shown: chosen, versions, chosen }
    : { stage: imageBlockStage(latest, directa), shown: latest, versions, chosen };
}

/**
 * El cierre de una respuesta con imágenes (pulido post-F12.7): una línea
 * nuestra, no del modelo, que para cuando la imagen sale ya terminó de
 * escribir. Solo cuando ya no queda ninguna en camino y al menos una salió;
 * una propuesta sin generar, una que falló o una borrada no cuentan. Manda lo
 * que el bloque enseña: si «Otra versión» falló, dice que falló aunque la
 * anterior siga en la tira, y un "ya quedó" debajo lo contradiría. Vuelve al
 * elegir esa versión.
 */
export function imagesClosing(stages: readonly ImageBlockStage[]): string | null {
  if (stages.includes("generando")) return null;
  const ready = stages.filter((stage) => stage === "lista").length;
  if (ready === 0) return null;
  return ready === 1
    ? "Listo, ya quedó tu imagen. Si quieres cambiarle algo, dímelo."
    : "Listo, ya quedaron tus imágenes. Si quieres cambiarles algo, dímelo.";
}

/** Los estados donde el creator puede editar la descripción y la proporción. */
export function isEditableStage(stage: ImageBlockStage): boolean {
  return stage === "propuesta" || stage === "rechazada" || stage === "eliminada";
}

export interface ImageBlockValues {
  description: string;
  aspectRatio: ImageAspectRatio;
}

/**
 * Con qué arranca el bloque: lo que se generó la última vez si ya hubo una
 * generación (el creator pudo editar antes del clic), o la propuesta.
 */
export function initialValues(
  proposal: ImageProposal,
  generation: LibraryGenerationDto | undefined,
): ImageBlockValues {
  return generation
    ? { description: generation.description, aspectRatio: generation.aspectRatio }
    : { description: proposal.description, aspectRatio: proposal.aspectRatio };
}

/** Lo mismo que valida el servidor (`generateChatImageBodySchema`). */
export function isValidDescription(description: string): boolean {
  const length = description.trim().length;
  return length >= 3 && length <= 2000;
}

// Terminal sobre "generando"; `deleted` sobre `done` (se borró de Biblioteca
// después, y eso no avisa por el stream: solo lo trae el GET).
const RANK: Record<LibraryGenerationDto["status"], number> = {
  generating: 0,
  done: 1,
  failed: 1,
  blocked: 1,
  deleted: 2,
};

/**
 * Cuál de dos noticias de la misma propuesta se queda. Llegan por tres
 * caminos (el POST, `image-batch` y el GET del chat) en cualquier orden:
 *
 * - del mismo lote, la más avanzada (un "generando" tardío nunca regresa una
 *   lista); con el mismo estado, la elegida más tarde (post-F12 PR3: elegir
 *   una versión avisa con su lote y el mismo estado);
 * - de lotes distintos (reintentar es otra fila con la misma propuesta), la
 *   más nueva.
 */
export function pickNewer(
  current: LibraryGenerationDto | undefined,
  incoming: LibraryGenerationDto,
): LibraryGenerationDto {
  if (!current) return incoming;
  if (current.batchId === incoming.batchId) {
    if (RANK[incoming.status] !== RANK[current.status]) {
      return RANK[incoming.status] > RANK[current.status] ? incoming : current;
    }
    return (incoming.chosenAt ?? "") > (current.chosenAt ?? "") ? incoming : current;
  }
  return Date.parse(incoming.createdAt) >= Date.parse(current.createdAt) ? incoming : current;
}
