import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { AiUsageService } from "../ai/ai-usage.service.js";
import { CreditsService } from "../credits/credits.service.js";
import { getRateCard, quoteFlatAction } from "../credits/rate-card.js";
import { DbService } from "../db/db.service.js";
import { isUniqueViolation } from "../db/pg-error.js";
import { creditLedger } from "../db/schema.js";
import type { TranscriptionChain } from "./transcription-chain.js";
import { billedMinutes } from "./voice.js";

// F11 (ADR-030): transcribir una nota de voz, de Telegram o de la web. Pregunta a la
// cadena, cobra los minutos (tarifa fija por minuto iniciado,
// `flat.audio_transcription`) y deja su fila de gasto. El audio no se guarda:
// la transcripción es el texto del mensaje del creator.

export const TRANSCRIPTION_CHAIN = Symbol("TRANSCRIPTION_CHAIN");

/** Lo que cuesta transcribir una nota de `seconds`: lo que se cobra y lo que pide el gate. */
export function transcriptionUnits(seconds: number): number {
  return quoteFlatAction("audio_transcription") * billedMinutes(seconds);
}

/**
 * La referencia del asiento, que hace que la misma nota no se cobre dos veces.
 * En Telegram, el mensaje que va a llevar la transcripción; en la web, la
 * huella del audio (`voiceNoteId`): un id que mandara el navegador serviría
 * para transcribir otros audios sin pagar.
 */
export interface NoteCharge {
  type: "message" | "voice_note";
  id: string;
}

export interface TranscribeInput {
  userId: string;
  charge: NoteCharge;
  audio: Uint8Array;
  /**
   * Cuánto dura: de aquí sale el cobro. La da Telegram (`voice.duration`); la
   * de la web la mide el servidor (audio-duration.ts).
   */
  seconds: number;
  signal?: AbortSignal;
}

@Injectable()
export class TranscriptionService {
  private readonly logger = new Logger(TranscriptionService.name);

  constructor(
    @Inject(DbService) private readonly db: DbService,
    @Inject(CreditsService) private readonly credits: CreditsService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    // null si este entorno no transcribe (`transcriptionOn`): la cadena
    // exigiría keys que CI no tiene.
    @Inject(TRANSCRIPTION_CHAIN) private readonly chain: TranscriptionChain | null,
  ) {}

  /**
   * El gate antes de transcribir: que alcance para la nota Y para el turno que
   * la contesta (`minimumTurnUnits`). Lanza el 402 del chat, que el bot y la
   * web ya traducen a "sin cuota". Sin él, se cobraría una nota cuyo turno el
   * chat después rechaza. Con `charge`, una nota ya cobrada (un reintento) no
   * se vuelve a pedir: solo el turno.
   */
  async assertQuota(userId: string, seconds: number, charge?: NoteCharge): Promise<void> {
    const charged = charge ? await this.isCharged(userId, charge) : false;
    await this.credits.assertQuotaOr402(
      userId,
      (charged ? 0 : transcriptionUnits(seconds)) + getRateCard().minimumTurnUnits,
    );
  }

  private async isCharged(userId: string, charge: NoteCharge): Promise<boolean> {
    const rows = await this.db.runWithTenant(userId, (tx) =>
      tx
        .select({ id: creditLedger.id })
        .from(creditLedger)
        .where(
          and(
            eq(creditLedger.userId, userId),
            eq(creditLedger.reason, "audio_transcription"),
            eq(creditLedger.referenceType, charge.type),
            eq(creditLedger.referenceId, charge.id),
          ),
        )
        .limit(1),
    );
    return rows.length > 0;
  }

  /**
   * Devuelve el texto tal cual (puede venir vacío: una nota en silencio).
   * Lanza si la cadena entera cae o si el creator detuvo: en los dos casos no
   * se cobra, porque ningún proveedor contestó.
   */
  async transcribe(input: TranscribeInput): Promise<string> {
    if (!this.chain) throw new Error("La transcripción está apagada (falta AI_MODEL_TRANSCRIBE).");
    const arranque = Date.now();
    const { text, raw, ran } = await this.chain.transcribe(input.audio, input.signal);

    // El proveedor ya cobró: se cobra aunque el texto venga vacío o el creator
    // detenga justo después (costo ya incurrido, como una búsqueda web).
    try {
      await this.db.runWithTenant(input.userId, (tx) =>
        this.credits.spend(tx, {
          userId: input.userId,
          reason: "audio_transcription",
          referenceType: input.charge.type,
          referenceId: input.charge.id,
          count: billedMinutes(input.seconds),
          allowOverdraft: true,
        }),
      );
    } catch (error) {
      // Sin cobro el creator no pierde nada; sin su nota, sí. Se registra y se
      // sigue: la fila de gasto de abajo deja la transcripción a la vista.
      // La misma nota otra vez: la web la reintenta si la respuesta anterior se
      // perdió en la red. Ya se cobró, y no se cobra dos veces.
      if (!isUniqueViolation(error, "ledger_dedup")) {
        this.logger.error(
          `[transcripción] No se cobró la nota ${input.charge.type}:${input.charge.id}:`,
          error,
        );
      }
    }
    await this.aiUsage.registrar({
      userId: input.userId,
      task: "transcription",
      modelo: {
        provider: ran.provider,
        modelName: ran.modelName,
        fallbackFrom: ran.fallbackFrom,
        attempts: ran.attempts,
      },
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      stepsCount: 1,
      arranque,
      audioSeconds: input.seconds,
      providerRaw: raw,
    });
    return text.trim();
  }
}
