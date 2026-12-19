import { Inject, Injectable } from "@nestjs/common";
import { AiService } from "../ai/ai.service.js";
import { AiUsageService } from "../ai/ai-usage.service.js";
import { CreditsService } from "../credits/credits.service.js";
import { DbService } from "../db/db.service.js";
import { BossService } from "../jobs/boss.service.js";
import { AttachmentsRepository } from "./attachments.repository.js";
import { AttachmentsService } from "./attachments.service.js";
import { ATTACHMENT_DESCRIPTION_CHARS, DIGEST_SYSTEM } from "./attachment-digest.js";
import { digestMessages, runContentDigest } from "./content-digest.js";

// La descripción de cada adjunto (F10.9, ADR-006 addendum). Cuando un adjunto
// ya quedó atrás (fuera de los últimos turnos, attachment-context.ts) viaja
// como una línea con esto, en vez de sus bytes: describirlo una vez sale más
// barato que reenviarlo en cada turno, y deja al modelo saber qué había en la
// foto sin volver a verla.
//
// Corre en segundo plano, después de que el mensaje se guardó: el turno no lo
// espera. Desde F10.11 se pide solo cuando el adjunto está por salir de la
// ventana (chat.service, `attachmentIdsToDescribe`), o desde la compactación
// antes de resumirlo; ya no al enviarse. La tarea es genérica
// (`content_digest`): F10.10 describe igual las páginas que el chat lee.

export const ATTACHMENT_DIGEST_QUEUE = "attachment.describe";
export const ATTACHMENT_DIGEST_EXPIRE_SECONDS = 2 * 60;

export interface AttachmentDigestJob {
  userId: string;
  attachmentId: string;
  chatId: string;
  runId?: string;
}

@Injectable()
export class AttachmentDigestService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AttachmentsRepository) private readonly repo: AttachmentsRepository,
    @Inject(AttachmentsService) private readonly attachments: AttachmentsService,
    @Inject(AiService) private readonly ai: AiService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    @Inject(CreditsService) private readonly credits: CreditsService,
    @Inject(BossService) private readonly boss: BossService,
  ) {}

  /** Encola la descripción de unos adjuntos (los que están por salir de la ventana). Nunca lanza. */
  async enqueue(
    userId: string,
    chatId: string,
    attachmentIds: readonly string[],
    runId?: string,
  ): Promise<void> {
    await Promise.all(
      attachmentIds.map(async (attachmentId) => {
        const job: AttachmentDigestJob = { userId, attachmentId, chatId, runId };
        try {
          await this.boss.enqueue(ATTACHMENT_DIGEST_QUEUE, job, {
            singletonKey: attachmentId,
            expireInSeconds: ATTACHMENT_DIGEST_EXPIRE_SECONDS,
          });
        } catch (error) {
          // Sin descripción, el adjunto viaja como su principio o su nombre;
          // el siguiente turno la vuelve a pedir (ChatService.runAgentTurn).
          console.error(`[adjuntos] No se encoló la descripción de ${attachmentId}:`, error);
        }
      }),
    );
  }

  /**
   * El handler del job. Idempotente: uno que ya tiene descripción (otro job
   * se adelantó, o un reintento después de guardarla) no vuelve a llamar al
   * modelo ni a cobrar. Uno que ya no está en ningún mensaje (se quitó al
   * editar) tampoco: nadie lo va a volver a ver. Qué se cobra y qué se
   * reintenta lo dice runContentDigest.
   */
  async describe(job: AttachmentDigestJob): Promise<void> {
    const { userId, attachmentId, chatId, runId } = job;
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.findById(tx, attachmentId),
    );
    if (!row || row.description !== null || row.messageId === null) return;

    const { dbService, ai, aiUsage, credits } = this;
    await runContentDigest(
      { dbService, ai, aiUsage, credits },
      {
        userId,
        chatId,
        runId,
        system: DIGEST_SYSTEM,
        // Los bytes directo del bucket, sin la caché del chat: en el worker
        // nadie la volvería a leer.
        messages: () =>
          digestMessages(row, async () => ({
            data: await this.attachments.readModelBytes(row),
            mediaType: row.mimeType,
          })),
        maxChars: ATTACHMENT_DESCRIPTION_CHARS,
        // ~1,500 caracteres son ~430 tokens; con margen, para que un cierre por
        // tokens no la corte a media frase (F10.11).
        maxOutputTokens: 700,
        reference: { type: "message_attachment", id: attachmentId },
        save: (tx, description) => this.repo.setDescription(tx, attachmentId, description),
        markAttempt: (tx) => this.repo.markDescribeAttempt(tx, attachmentId),
        log: "[adjuntos]",
      },
    );
  }
}
