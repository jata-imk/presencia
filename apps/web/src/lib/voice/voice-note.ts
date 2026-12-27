import { MAX_VOICE_SECONDS } from "@presencia/shared";

// Lo puro de una nota de voz grabada en la web: sus estados, qué formato pedir
// y cómo queda el mensaje. Lo que toca el navegador está en recorder.ts.

/** Se detiene sola un poco antes del tope: el servidor mide la suya, y una de 10:01 la rechaza. */
export const RECORDING_LIMIT_SECONDS = MAX_VOICE_SECONDS - 2;
/** Desde aquí el contador dice cuánto falta: "9:12 / 10:00". */
export const LIMIT_NOTICE_SECONDS = MAX_VOICE_SECONDS - 60;

/** Por qué no se puede grabar. */
export type MicProblem = "denied" | "no-mic" | "in-use" | "unsupported";
/** Por qué se detuvo sin que nadie la mandara. */
export type StopReason = "limit" | "interrupted";

export type VoiceNote =
  | { state: "idle" }
  /** El navegador está pidiendo el permiso. */
  | { state: "asking" }
  /** `startedAt`: `performance.now()` de cuando empezó. */
  | { state: "recording"; startedAt: number }
  | { state: "stopped"; reason: StopReason; seconds: number }
  | { state: "transcribing"; seconds: number }
  /** No se transcribió. La grabación sigue aquí mientras no se descarte. */
  | { state: "failed"; message: string; canRetry: boolean }
  /** No se oyó nada: ni se manda ni se reintenta. */
  | { state: "silent" }
  | { state: "blocked"; problem: MicProblem };

/** Lo que marca a un mensaje como nota de voz: cuánto dura, medida por el servidor. */
export interface VoiceMark {
  seconds: number;
}

const MIME_TYPES = ["audio/webm;codecs=opus", "audio/mp4"];

/**
 * En qué formato grabar: el primero que el navegador sepa. Chrome, Firefox y
 * Safari desde 18.4 graban webm; un iPhone anterior, mp4. `undefined`: que elija
 * el navegador, y el servidor dice si lo entiende.
 */
export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return MIME_TYPES.find(isSupported);
}

/** Qué pasó al pedir el micrófono, por el nombre del error de `getUserMedia`. */
export function micProblemOf(error: unknown): MicProblem {
  switch ((error as { name?: unknown } | null)?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "no-mic";
    case "NotReadableError":
    case "AbortError":
      return "in-use";
    default:
      return "unsupported";
  }
}

/** Lo que ya estaba escrito y, abajo, lo que se dijo: un solo mensaje. */
export function withSpoken(typed: string, spoken: string): string {
  const before = typed.trim();
  return before ? `${before}\n\n${spoken}` : spoken;
}
