import { Injectable } from "@nestjs/common";
import { eq, and, sql } from "drizzle-orm";
import { aiRunSteps, aiUsageEvents } from "../db/schema.js";
import type { Tx } from "../db/db.service.js";
import type { AiTaskKind } from "./provider-registry.js";

// Todo acceso a ai_usage_events vive aquí (patrón de ChatRepository /
// CardsRepository). Las queries no filtran por user_id: el RLS de la
// transacción es el filtro. La tabla es append-only (0006_rls_ai_usage_events
// revoca UPDATE/DELETE al rol de la API) — este repository nunca ofrece un
// método de actualización o borrado a propósito.

export type AiUsageEventRow = typeof aiUsageEvents.$inferSelect;

export interface InsertAiUsageEventInput {
  userId: string;
  chatId: string | null;
  taskKind: AiTaskKind;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number | null;
  stepsCount: number;
  durationMs: number;
  // Consultas de búsqueda con grounding (F9.8). `null` = la llamada no busca.
  searchQueries: number | null;
  // Imágenes producidas (F10). `null` = la llamada no dibuja.
  imagesCount: number | null;
  // Segundos de audio transcritos (F11). `null` = la llamada no transcribe.
  audioSeconds?: number | null;
  // F10.7: el principal pedido si respondió un respaldo; `null` = el principal.
  fallbackFrom: string | null;
  // Crudo del proveedor (usage + providerMetadata por step, finishReason).
  // Nunca se normaliza aquí — esa lectura es trabajo de F5.
  providerRaw: unknown;
  // F10.8.1: el turno de chat al que pertenece; `null` si no nace de uno.
  runId: string | null;
}

export type InsertRunStepInput = typeof aiRunSteps.$inferInsert;

@Injectable()
export class AiUsageRepository {
  async insertEvent(tx: Tx, input: InsertAiUsageEventInput): Promise<AiUsageEventRow> {
    const [event] = await tx.insert(aiUsageEvents).values(input).returning();
    if (!event) throw new Error("No se pudo registrar el evento de usage");
    return event;
  }

  /**
   * F12.7 PR7: cuántas llamadas de una tarea lleva hoy el usuario, en su día
   * local (`users.timezone`). Para un tope diario sin cobro ni tabla propia.
   */
  async countToday(tx: Tx, task: AiTaskKind, timezone: string): Promise<number> {
    const [row] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(aiUsageEvents)
      .where(
        and(
          eq(aiUsageEvents.taskKind, task),
          sql`${aiUsageEvents.createdAt} >= date_trunc('day', now(), ${timezone})`,
        ),
      );
    return row?.n ?? 0;
  }

  /** F10.8.1: los pasos de un turno, de una vez (append-only, como los eventos). */
  async insertRunSteps(tx: Tx, steps: InsertRunStepInput[]): Promise<void> {
    if (steps.length === 0) return;
    await tx.insert(aiRunSteps).values(steps);
  }
}
