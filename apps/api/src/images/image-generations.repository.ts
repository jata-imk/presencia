import { Injectable } from "@nestjs/common";
import { and, asc, desc, eq, gte, isNotNull, lt, or, sql } from "drizzle-orm";
import { CREATE_IMAGE_TOOL_NAME } from "@presencia/shared";
import { chats, imageGenerations } from "../db/schema.js";
import type { Tx } from "../db/db.service.js";
import { IMAGE_BATCH_CHANGED_CHANNEL, encodeImageBatchChanged } from "../realtime/card-events.js";
import { CHAT_ORIGIN, LIBRARY_ORIGIN } from "./origins.js";

// Todo acceso a `image_generations` vive aquí. Sin filtro por user_id: el RLS
// de la transacción es el filtro (ADR-003).

export type ImageGenerationRow = typeof imageGenerations.$inferSelect;
export type InsertImageGeneration = typeof imageGenerations.$inferInsert;

/**
 * F12 PR11: de dónde sale una suelta, y con eso, qué candado le toca. La de
 * Biblioteca: una en vuelo por usuario. La del chat: una en vuelo por
 * propuesta (el asistente puede dar dos opciones y generarse las dos).
 */
export type LooseOrigin =
  { kind: typeof LIBRARY_ORIGIN } | { kind: typeof CHAT_ORIGIN; chatId: string; requestId: string };

/** El predicado del índice `image_generations_suelta_en_vuelo`, para inferir el conflicto. */
const SUELTA_EN_VUELO = sql`${imageGenerations.origin} = 'library' and ${imageGenerations.status} = 'pending'`;

/** El predicado del índice `image_generations_propuesta_en_vuelo`. */
const PROPUESTA_EN_VUELO = sql`${imageGenerations.origin} = 'chat' and ${imageGenerations.status} = 'pending'`;

@Injectable()
export class ImageGenerationsRepository {
  async insertMany(tx: Tx, rows: InsertImageGeneration[]): Promise<ImageGenerationRow[]> {
    return tx.insert(imageGenerations).values(rows).returning();
  }

  /**
   * F12 PR10: la fila de una imagen suelta, o null si ya hay otra en vuelo
   * con el mismo candado (la de Biblioteca del usuario, o la de esa propuesta
   * del chat). `onConflictDoNothing` contra el índice parcial y no un `if`
   * previo: dos requests simultáneos (doble click, dos pestañas) chocan contra
   * el índice, y el que pierde no aborta su transacción con un error crudo.
   */
  async insertLoose(
    tx: Tx,
    row: Omit<InsertImageGeneration, "origin" | "cardId" | "chatId" | "requestId">,
    origin: LooseOrigin,
  ): Promise<ImageGenerationRow | null> {
    if (origin.kind === LIBRARY_ORIGIN) {
      const [inserted] = await tx
        .insert(imageGenerations)
        .values({ ...row, origin: LIBRARY_ORIGIN, cardId: null })
        .onConflictDoNothing({ target: imageGenerations.userId, where: SUELTA_EN_VUELO })
        .returning();
      return inserted ?? null;
    }
    const [inserted] = await tx
      .insert(imageGenerations)
      .values({
        ...row,
        origin: CHAT_ORIGIN,
        cardId: null,
        chatId: origin.chatId,
        requestId: origin.requestId,
      })
      .onConflictDoNothing({
        target: [imageGenerations.userId, imageGenerations.requestId],
        where: PROPUESTA_EN_VUELO,
      })
      .returning();
    return inserted ?? null;
  }

  /** La imagen suelta de Biblioteca pendiente del usuario (vencida o no), si hay. */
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
   * F12 PR11: la generación pendiente de una propuesta del chat (vencida o
   * no), si hay. Con el chat en el filtro: la misma llave mandada a otro chat
   * no contesta la generación de este (review del 11a-1).
   */
  async findChatPending(
    tx: Tx,
    chatId: string,
    requestId: string,
  ): Promise<ImageGenerationRow | null> {
    const [row] = await tx
      .select()
      .from(imageGenerations)
      .where(
        and(
          PROPUESTA_EN_VUELO,
          eq(imageGenerations.requestId, requestId),
          eq(imageGenerations.chatId, chatId),
        ),
      )
      .orderBy(desc(imageGenerations.createdAt))
      .limit(1);
    return row ?? null;
  }

  /**
   * F12 PR11: cuántas del chat lleva en vuelo el usuario, para el tope
   * (`MAX_CHAT_IN_FLIGHT`). Antes de contar, toma un candado transaccional
   * por usuario: sin él, varios pedidos a la vez cuentan el mismo número y
   * pasan todos. Va después de `expireStaleLoose`, así que las vencidas ya
   * no cuentan.
   */
  async lockAndCountChatInFlight(tx: Tx, userId: string): Promise<number> {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`image_generations:chat:${userId}`}))`,
    );
    const [row] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(imageGenerations)
      .where(PROPUESTA_EN_VUELO);
    return row?.n ?? 0;
  }

  /**
   * F12 PR11: el chat donde nace la imagen, bloqueado `FOR KEY SHARE` para
   * que no se borre mientras se guarda su asset; null si ya no existe (el
   * creator lo borró mientras se dibujaba: la imagen se queda en Biblioteca
   * sin chat, como cualquier otra cuyo chat se borró). Va antes que el
   * candado de la fila de generación: es el mismo orden que el borrado del
   * chat (chat, luego su SET NULL en esta tabla), y así no se cruzan.
   */
  async lockChat(tx: Tx, chatId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: chats.id })
      .from(chats)
      .where(eq(chats.id, chatId))
      .for("key share");
    return row !== undefined;
  }

  /**
   * F12 PR11: las generaciones de un chat que pinta su bloque. De cada
   * propuesta, la más nueva (reintentar deja la vieja fallida y agrega otra
   * con la misma llave) y, desde el PR3 post-F12, todas las versiones que
   * salieron y siguen en Biblioteca (shared `proposalImages` las cruza). Las
   * fallidas viejas no: ya no dicen nada. En el orden en que se pidieron,
   * para que la respuesta no dependa del uuid.
   */
  async forChat(tx: Tx, chatId: string): Promise<ImageGenerationRow[]> {
    const ofChat = and(
      eq(imageGenerations.chatId, chatId),
      eq(imageGenerations.origin, CHAT_ORIGIN),
    );
    const latest = await tx
      .selectDistinctOn([imageGenerations.requestId])
      .from(imageGenerations)
      .where(ofChat)
      .orderBy(asc(imageGenerations.requestId), desc(imageGenerations.createdAt));
    const versions = await tx
      .select()
      .from(imageGenerations)
      .where(
        and(ofChat, eq(imageGenerations.status, "succeeded"), isNotNull(imageGenerations.assetId)),
      );
    const byId = new Map([...latest, ...versions].map((row) => [row.id, row]));
    return [...byId.values()].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  /**
   * Post-F12 PR3: lo mismo que `forChat`, de una sola propuesta: su último
   * intento y sus versiones vivas.
   */
  async forRequest(tx: Tx, chatId: string, requestId: string): Promise<ImageGenerationRow[]> {
    const latest = await this.latestForRequest(tx, chatId, requestId);
    if (!latest) return [];
    const versions = await tx
      .select()
      .from(imageGenerations)
      .where(
        and(
          eq(imageGenerations.chatId, chatId),
          eq(imageGenerations.origin, CHAT_ORIGIN),
          eq(imageGenerations.requestId, requestId),
          eq(imageGenerations.status, "succeeded"),
          isNotNull(imageGenerations.assetId),
        ),
      );
    return [latest, ...versions.filter((row) => row.id !== latest.id)];
  }

  /**
   * Post-F12 PR3: elegir una versión en la tira del bloque del chat. Solo una
   * que salió y sigue en Biblioteca, de ese chat; null si no (ajena, de otro
   * chat, fallida o borrada).
   */
  async setChosen(
    tx: Tx,
    chatId: string,
    generationId: string,
  ): Promise<ImageGenerationRow | null> {
    const [row] = await tx
      .update(imageGenerations)
      .set({ chosenAt: new Date() })
      .where(
        and(
          eq(imageGenerations.id, generationId),
          eq(imageGenerations.chatId, chatId),
          eq(imageGenerations.origin, CHAT_ORIGIN),
          eq(imageGenerations.status, "succeeded"),
          isNotNull(imageGenerations.assetId),
        ),
      )
      .returning();
    return row ?? null;
  }

  /**
   * F12 PR11b: la más nueva de una propuesta, en cualquier estado. La
   * directa y el botón "Generar" de Telegram la leen para no cobrar dos veces
   * una imagen que ya va o ya salió.
   */
  async latestForRequest(
    tx: Tx,
    chatId: string,
    requestId: string,
  ): Promise<ImageGenerationRow | null> {
    const [row] = await tx
      .select()
      .from(imageGenerations)
      .where(
        and(
          eq(imageGenerations.chatId, chatId),
          eq(imageGenerations.origin, CHAT_ORIGIN),
          eq(imageGenerations.requestId, requestId),
        ),
      )
      .orderBy(desc(imageGenerations.createdAt))
      .limit(1);
    return row ?? null;
  }

  /**
   * Pulido post-F12.7: lo que guardó la tool de una propuesta del chat, o null
   * si su mensaje todavía no se guarda (la respuesta se está escribiendo) o ya
   * no existe. Se lee de aquí y no de ChatRepository: ChatModule ya depende de
   * este módulo. La más nueva, por si la respuesta se rehizo con la misma llave.
   */
  async proposalOutput(tx: Tx, chatId: string, requestId: string): Promise<unknown> {
    const result = await tx.execute<{ output: unknown }>(sql`
      select p.part -> 'output' as output
      from messages m
      cross join lateral jsonb_array_elements(m.parts) as p(part)
      where m.chat_id = ${chatId}::uuid
        and m.role = 'assistant'
        and p.part ->> 'type' = ${`tool-${CREATE_IMAGE_TOOL_NAME}`}
        and p.part #>> '{output,proposalId}' = ${requestId}
      order by m.created_at desc
      limit 1`);
    return result.rows[0]?.output ?? null;
  }

  /**
   * F12 PR11b: las llaves de las propuestas del chat con una generación en
   * vuelo o entregada creada después de ese mensaje (por su `created_at`).
   * Las que fallaron o rechazaron no cuentan: no se cobraron. Tampoco una
   * pendiente más vieja que `staleBefore`: murió sin cobrarse y la web ya la
   * muestra fallida (`isStale`), aunque nadie la haya liquidado todavía.
   */
  async requestIdsSinceMessage(
    tx: Tx,
    chatId: string,
    messageId: string,
    staleBefore: Date,
  ): Promise<string[]> {
    const rows = await tx
      .selectDistinct({ requestId: imageGenerations.requestId })
      .from(imageGenerations)
      .where(
        and(
          eq(imageGenerations.chatId, chatId),
          eq(imageGenerations.origin, CHAT_ORIGIN),
          or(
            and(
              eq(imageGenerations.status, "pending"),
              gte(imageGenerations.createdAt, staleBefore),
            ),
            eq(imageGenerations.status, "succeeded"),
          ),
          sql`${imageGenerations.createdAt} > (select m.created_at from messages m where m.id = ${messageId})`,
        ),
      );
    return rows.flatMap((r) => (r.requestId ? [r.requestId] : []));
  }

  /**
   * F12 PR11: si el chat es del usuario de la transacción. La FK de
   * `image_generations.chat_id` no pasa por RLS: sin esta lectura, una
   * generación se podría colgar de un chat ajeno con solo conocer su id.
   */
  async chatIsOwned(tx: Tx, chatId: string): Promise<boolean> {
    const [row] = await tx.select({ id: chats.id }).from(chats).where(eq(chats.id, chatId));
    return row !== undefined;
  }

  /**
   * Da por fallidas las sueltas (de Biblioteca y del chat) que siguen
   * pendientes desde antes de `staleBefore`: el worker se reinició a la
   * mitad, o la cola se atrasó más que el corte. Sin esto, una pendiente
   * muerta ocuparía su candado para siempre. Devuelve los lotes que cambió,
   * para avisar al stream.
   *
   * Los dos predicados de los índices parciales, con OR, y no
   * `origin <> 'card'`: así el planner puede usar los dos índices en vez de
   * recorrer la tabla en cada "Generar" (review del 11a-1).
   */
  async expireStaleLoose(tx: Tx, staleBefore: Date): Promise<ImageGenerationRow[]> {
    return tx
      .update(imageGenerations)
      .set({ status: "failed", errorMessage: "se dio por muerta", settledAt: new Date() })
      .where(
        and(or(SUELTA_EN_VUELO, PROPUESTA_EN_VUELO), lt(imageGenerations.createdAt, staleBefore)),
      )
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
