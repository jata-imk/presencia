import { createHash } from "node:crypto";
import {
  BadRequestException,
  Controller,
  HttpCode,
  Inject,
  Logger,
  PayloadTooLargeException,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
} from "@nestjs/common";
import { MAX_VOICE_SECONDS, type VoiceTranscriptionDto } from "@presencia/shared";
import type { Request, Response } from "express";
import { readRawBody } from "../assets/read-body.js";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { measureVoiceSeconds } from "./audio-duration.js";
import { TranscriptionService, type NoteCharge } from "./transcription.service.js";

/** Diez minutos de lo que graba un navegador pesan ~4 MB; el resto es holgura. */
export const VOICE_MAX_BYTES = 20 * 1024 * 1024;

const TOO_LONG = `Tu nota dura más de ${String(MAX_VOICE_SECONDS / 60)} minutos. Grábala en partes más cortas.`;

/**
 * Las notas de voz de la web (ADR-030, addendum 2026-12-27). Solo transcribe:
 * la web manda después el texto por el stream de siempre, como un mensaje
 * escrito. El audio no se guarda.
 */
@Controller("voice")
export class VoiceController {
  private readonly logger = new Logger(VoiceController.name);

  constructor(@Inject(TranscriptionService) private readonly transcription: TranscriptionService) {}

  /**
   * El audio viaja como cuerpo crudo. Reintentar la misma nota no la cobra dos
   * veces: el cobro se referencia con la huella del audio.
   */
  @Post("transcriptions")
  @HttpCode(200)
  async transcribe(
    @CurrentUser() user: SessionUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<VoiceTranscriptionDto> {
    // El creator descartó la nota, o se fue la red: se corta la llamada, y lo
    // que ningún proveedor contestó no se cobra.
    const gone = new AbortController();
    res.on("close", () => {
      if (!res.writableFinished) gone.abort();
    });

    // El cuerpo primero, por lo mismo que en los adjuntos (read-body.ts).
    const audio = await readRawBody(req, VOICE_MAX_BYTES).catch((error: unknown) => {
      if (isTooLarge(error)) throw new PayloadTooLargeException(TOO_LONG);
      throw error;
    });
    const seconds = await measureVoiceSeconds(audio);
    if (seconds === null) {
      throw new BadRequestException("No pudimos leer tu grabación. Grábala otra vez.");
    }
    if (seconds > MAX_VOICE_SECONDS) throw new PayloadTooLargeException(TOO_LONG);
    const charge: NoteCharge = { type: "voice_note", id: voiceNoteId(audio) };
    await this.transcription.assertQuota(user.id, seconds, charge);

    try {
      const text = await this.transcription.transcribe({
        userId: user.id,
        charge,
        audio,
        seconds,
        signal: gone.signal,
      });
      return { text, seconds };
    } catch (error) {
      if (!gone.signal.aborted) {
        this.logger.error("[voz] No se pudo transcribir una nota de la web:", error);
      }
      throw new ServiceUnavailableException("No pudimos transcribir tu nota.");
    }
  }
}

/** La huella del audio, con forma de uuid (v8) porque así guarda el ledger sus referencias. */
export function voiceNoteId(audio: Uint8Array): string {
  const hex = createHash("sha256").update(audio).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function isTooLarge(error: unknown): boolean {
  return (error as { getStatus?: () => number }).getStatus?.() === 413;
}
