import type { LibraryGenerationDto } from "@presencia/shared";

// "Generar imagen" en Biblioteca (F12 PR10b): qué hace el navegador con cada
// aviso del lote. Puro, para probarlo sin zustand; el store solo lo aplica.
//
// El navegador **sigue** un lote: el que pidió, el que le contestó el
// servidor porque ya iba uno (una en vuelo por usuario, PR 10a) o el que
// pidió otra pestaña. El modal y la celda pintan solo ese. Una suelta que se
// dio por muerta puede terminar después y avisar `done` (hallazgo 5 de la
// review de 10a): ese aviso solo refresca la cuadrícula, sin tocar el modal.

/** Llegó una imagen: la página refresca la cuadrícula y el bento. */
export interface LibraryGenerationArrival {
  batchId: string;
  /** Null si no se sabe cuál (se liquidó mientras no escuchábamos). */
  assetId: string | null;
  /** Es el lote que seguimos: su imagen se puede poner arriba sin volver a pedir. */
  followed: boolean;
}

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
        lastDone: { batchId: dto.batchId, assetId: dto.assetId, followed: true },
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
  if (dto.status === "done") {
    return {
      ...state,
      lastDone: { batchId: dto.batchId, assetId: dto.assetId, followed: false },
      doneSeq: state.doneSeq + 1,
    };
  }
  return null;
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
    lastDone: lost ? { batchId: current.batchId, assetId: null, followed: false } : state.lastDone,
    doneSeq: lost ? state.doneSeq + 1 : state.doneSeq,
  };
}

export type GenerationStage = "idle" | "generating" | "done" | "failed" | "blocked";

/**
 * Lo que pinta el modal: el lote que se le mostró (`shownBatchId`) si sigue
 * siendo el que seguimos; si no, el formulario en reposo.
 */
export function stageOf(
  current: LibraryGenerationDto | null,
  shownBatchId: string | null,
): GenerationStage {
  if (!current || !shownBatchId || current.batchId !== shownBatchId) return "idle";
  return current.status;
}
