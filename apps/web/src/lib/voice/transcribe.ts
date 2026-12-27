import type { VoiceTranscriptionDto } from "@presencia/shared";
import { ApiError } from "../api.js";

/**
 * Manda la grabación como cuerpo crudo y devuelve lo que se dijo. Un rechazo
 * de la API llega como ApiError, con su cuerpo (el 402 trae la cuota).
 * Reintentar manda el mismo audio, y el servidor no lo cobra otra vez.
 */
export async function transcribeVoice(
  audio: Blob,
  signal: AbortSignal,
): Promise<VoiceTranscriptionDto> {
  const res = await fetch("/api/voice/transcriptions", {
    method: "POST",
    headers: { "Content-Type": audio.type || "application/octet-stream" },
    body: audio,
    signal,
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (body as { message?: unknown } | null)?.message;
    throw new ApiError(typeof message === "string" ? message : "", res.status, body);
  }
  return body as VoiceTranscriptionDto;
}
