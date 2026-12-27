import type { ImageAuthorDto, LibraryGenerationDto } from "@presencia/shared";

// "Generar imagen" en Biblioteca (F12 PR10b): qué hace el navegador con cada
// aviso del lote. Puro, para probarlo sin zustand; el store solo lo aplica.
//
// El navegador **sigue** un lote: el que pidió, el que le contestó el
// servidor porque ya iba uno (una en vuelo por usuario, PR 10a) o el que
// pidió otra pestaña. El modal y la celda pintan solo ese. Una suelta que se
// dio por muerta puede terminar después y avisar `done` (hallazgo 5 de la
// review de 10a): ese aviso solo refresca la cuadrícula, sin tocar el modal.

/** Llegó una imagen: la página refresca la cuadrícula y el bento. */
export interface LibraryGenerationArrival extends ImageAuthorDto {
  batchId: string;
  /** Null si no se sabe cuál (se liquidó mientras no escuchábamos). */
  assetId: string | null;
  /** Es el lote que seguimos: su imagen se puede poner arriba sin volver a pedir. */
  followed: boolean;
}

const arrivalOf = (dto: LibraryGenerationDto, followed: boolean): LibraryGenerationArrival => ({
  batchId: dto.batchId,
  assetId: dto.assetId,
  followed,
  drawnBy: dto.drawnBy,
  insteadOf: dto.insteadOf,
});

export interface GenerationSnapshot {
  current: LibraryGenerationDto | null;
  lastDone: LibraryGenerationArrival | null;
  doneSeq: number;
}

/** Lo que cambia con un aviso, o `null` si no cambia nada. */
export function nextGenerationState(
  state: GenerationSnapshot,
  dto: LibraryGenerationDto,
): GenerationSnapshot | null {
  const { current } = state;
  // F12 PR11: una del chat nunca es la que sigue Biblioteca (ni su celda
  // "Generando…" ni su modal): su candado es otro, uno por propuesta. Solo si
  // terminó cuenta como llegada, para que la cuadrícula la muestre.
  if (dto.origin !== "library") return dto.status === "done" ? arrivedElsewhere(state, dto) : null;
  if (current && dto.batchId === current.batchId) {
    // El mismo aviso dos veces (el POST y el stream traen el mismo estado):
    // nada que hacer, y así una llegada no se cuenta dos veces.
    if (dto.status === current.status) return null;
    // Uno liquidado no vuelve a "generando": es la respuesta del POST que
    // llegó después del `done` del stream (review del 10b).
    if (dto.status === "generating") return null;
    if (dto.status === "done") {
      return {
        current: dto,
        lastDone: arrivalOf(dto, true),
        doneSeq: state.doneSeq + 1,
      };
    }
    return { ...state, current: dto };
  }
  // Otro lote que empieza: lo pidió otra pestaña. Se adopta si no seguimos
  // uno vivo (el candado del servidor dice que no puede haber dos).
  if (dto.status === "generating") {
    if (current?.status === "generating") return null;
    return { ...state, current: dto };
  }
  // Una que terminó y no es la nuestra: su imagen existe, la cuadrícula la
  // tiene que mostrar.
  if (dto.status === "done") return arrivedElsewhere(state, dto);
  return null;
}

/**
 * Llegó una imagen de un lote que no seguimos: la cuadrícula la tiene que
 * mostrar. El mismo `done` dos veces (el aviso al entregar y otro después, o
 * un resync) se cuenta una sola: si no, la cuadrícula recarga dos veces
 * (review del 11a-1).
 */
function arrivedElsewhere(
  state: GenerationSnapshot,
  dto: LibraryGenerationDto,
): GenerationSnapshot | null {
  if (state.lastDone?.batchId === dto.batchId) return null;
  return {
    ...state,
    lastDone: arrivalOf(dto, false),
    doneSeq: state.doneSeq + 1,
  };
}

/**
 * `GET current` contestó. Una en vuelo se sigue. Ninguna mientras seguíamos
 * una en `generating` = se liquidó sin que nos enteráramos (el stream estaba
 * cortado): se suelta, y la cuadrícula vuelve a preguntar por si salió.
 */
export function afterLoad(
  state: GenerationSnapshot,
  generation: LibraryGenerationDto | null,
): GenerationSnapshot | null {
  const { current } = state;
  if (generation && current?.batchId === generation.batchId) {
    // `current` solo devuelve una en vuelo: si es la nuestra, o ya lo
    // sabíamos o ya se liquidó y esa lectura salió antes. Nada que cambiar.
    return null;
  }
  // La que seguíamos ya no va (salió, falló o vino otra después).
  const lost = current?.status === "generating";
  if (!generation && !lost) return null;
  return {
    current: generation,
    lastDone: lost ? { ...arrivalOf(current, false), assetId: null } : state.lastDone,
    doneSeq: lost ? state.doneSeq + 1 : state.doneSeq,
  };
}

export type GenerationStage = "idle" | "generating" | "done" | "failed" | "blocked";

/**
 * Cómo terminó una suelta que no salió: el mismo copy en el modal de
 * Biblioteca y en el bloque del chat (F12 PR11a-2).
 */
export const GENERATION_NOT_DONE_COPY = {
  failed: "No pudimos generar la imagen. No se cobró.",
  blocked:
    "El generador no quiso crear esta imagen. Suele pasar con personajes conocidos, personas reales o contenido sensible: descríbela sin eso. No se cobró.",
} as const;

/**
 * Lo que pinta el modal: el lote que se le mostró (`shownBatchId`) si sigue
 * siendo el que seguimos; si no, el formulario en reposo.
 */
export function stageOf(
  current: LibraryGenerationDto | null,
  shownBatchId: string | null,
): GenerationStage {
  if (!current || !shownBatchId || current.batchId !== shownBatchId) return "idle";
  // `deleted` (F12 PR11) no llega aquí: Biblioteca solo sigue pendientes, y
  // borrar no avisa por el stream. Si llegara, el modal ya no tiene imagen
  // que mostrar: el formulario en reposo.
  if (current.status === "deleted") return "idle";
  return current.status;
}
