import { Injectable } from "@nestjs/common";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { imageGenerations } from "../db/schema.js";
import type { Tx } from "../db/db.service.js";
import { IMAGE_BATCH_CHANGED_CHANNEL, encodeImageBatchChanged } from "../realtime/card-events.js";

// Todo acceso a `image_generations` vive aquí. Sin filtro por user_id: el RLS
// de la transacción es el filtro (ADR-003).

export type ImageGenerationRow = typeof imageGenerations.$inferSelect;
export type InsertImageGeneration = typeof imageGenerations.$inferInsert;

/** F12 PR10: dónde se pidió la imagen (columna `origin`). */
export const LIBRARY_ORIGIN = "library";

/** El predicado del índice `image_generations_suelta_en_vuelo`, para inferir el conflicto. */
const SUELTA_EN_VUELO = sql`${imageGenerations.origin} = 'library' and ${imageGenerations.status} = 'pending'`;

@Injectable()
export class ImageGenerationsRepository {
  async insertMany(tx: Tx, rows: InsertImageGeneration[]): Promise<ImageGenerationRow[]> {
    return tx.insert(imageGenerations).values(rows).returning();
  }

  /**
   * F12 PR10: la fila de una imagen suelta, o null si ya hay otra en vuelo.
   * `onConflictDoNothing` contra el índice parcial y no un `if` previo: dos
   * requests simultáneos (doble click, dos pestañas) chocan contra el índice,
   * y el que pierde no aborta su transacción con un error crudo.
   */
  async insertLoose(
    tx: Tx,
    row: Omit<InsertImageGeneration, "origin" | "cardId">,
  ): Promise<ImageGenerationRow | null> {
    const [inserted] = await tx
      .insert(imageGenerations)
      .values({ ...row, origin: LIBRARY_ORIGIN, cardId: null })
      .onConflictDoNothing({ target: imageGenerations.userId, where: SUELTA_EN_VUELO })
      .returning();
    return inserted ?? null;
  }

  /** La imagen suelta pendiente del usuario (vencida o no), si hay. */
  async findLoosePending(tx: Tx): Promise<ImageGenerationRow | null> {
    const [row] = await tx
      .select()
      .from(imageGenerations)
      .where(SUELTA_EN_VUELO)
      .orderBy(desc(imageGenerations.createdAt))
      .limit(1);
    return row ?? null;
  }

  /**
   * Da por fallidas las sueltas que siguen pendientes desde antes de
   * `staleBefore`: el worker se reinició a la mitad, o la cola se atrasó más
   * que el corte. Sin esto, una pendiente muerta ocuparía el candado para
   * siempre. Devuelve los lotes que cambió, para avisar al stream.
   */
  async expireStaleLoose(tx: Tx, staleBefore: Date): Promise<ImageGenerationRow[]> {
    return tx
      .update(imageGenerations)
      .set({ status: "failed", errorMessage: "se dio por muerta", settledAt: new Date() })
      .where(and(SUELTA_EN_VUELO, lt(imageGenerations.createdAt, staleBefore)))
      .returning();
  }

  /**
   * La fila, bloqueada, para decidir si se cobra (la puerta del cobro de la
   * suelta, como `isImageJobCurrent` en la card). `FOR NO KEY UPDATE` por lo
   * mismo que allá: el `settle` de esta transacción la actualiza, y ningún
   * insert apunta a ella con FK.
   */
  async lockForCharge(tx: Tx, id: string): Promise<ImageGenerationRow | null> {
    const [row] = await tx
      .select()
      .from(imageGenerations)
      .where(eq(imageGenerations.id, id))
      .for("no key update");
    return row ?? null;
  }

  async listBatch(tx: Tx, batchId: string): Promise<ImageGenerationRow[]> {
    return tx.select().from(imageGenerations).where(eq(imageGenerations.batchId, batchId));
  }

  async settle(
    tx: Tx,
    id: string,
    result: {
      status: "succeeded" | "failed" | "blocked";
      assetId?: string;
      errorMessage?: string;
      /** F10.7: el generador que de verdad corrió, si un respaldo reemplazó al pedido. */
      ran?: { provider: string; model: string };
    },
  ): Promise<void> {
    await tx
      .update(imageGenerations)
      .set({
        status: result.status,
        assetId: result.assetId ?? null,
        errorMessage: result.errorMessage ?? null,
        settledAt: new Date(),
        ...(result.ran ? { provider: result.ran.provider, model: result.ran.model } : {}),
      })
      .where(eq(imageGenerations.id, id));
  }

  /**
   * F12 PR10: avisa al stream que un lote suelto cambió. NOTIFY transaccional
   * (F8.6): solo sale si la transacción hace COMMIT. Solo ids: el objeto lo
   * arma el listener, con el RLS del usuario.
   */
  async notifyBatch(tx: Tx, userId: string, batchId: string): Promise<void> {
    const payload = encodeImageBatchChanged({ userId, batchId });
    await tx.execute(sql`select pg_notify(${IMAGE_BATCH_CHANGED_CHANNEL}, ${payload})`);
  }
}
