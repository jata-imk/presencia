import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  cosineDistance,
  desc,
  eq,
  getTableColumns,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type {
  CreateChatBody,
  ExternalChannel,
  FolderMemoryScope,
  MessageStatus,
  ResponseStyle,
} from "@presencia/shared";
import {
  chatSummaries,
  chats,
  folders,
  memoryChunks,
  memoryEntries,
  messages,
  users,
} from "../db/schema.js";
import { replaceableTitleSources } from "./chat-title.js";
import type { Tx } from "../db/db.service.js";
import { CHAT_CHANGED_CHANNEL, encodeChatChanged } from "../realtime/card-events.js";

// Todo acceso a chats/messages vive aquí (contrato de modelo-de-datos.md:
// el shape UIMessage persistido queda encapsulado en el repository).
// Las queries no filtran por user_id: el RLS de la transacción es el filtro.

export type ChatRow = typeof chats.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type ChatSummaryRow = typeof chatSummaries.$inferSelect;
/** F11: por dónde entró o salió un mensaje (`messages.channel`). */
export type MessageChannel = MessageRow["channel"];
/** El chat con lo que la web pinta y no está en su fila. */
export interface ChatExtras {
  /** F11 PR7b: los canales por los que pasó, como los pinta Recientes. */
  channels: ExternalChannel[];
  /** F12.9 PR7: si tiene un enlace público. */
  shared: boolean;
}
export type ChatWithExtras = ChatRow & ChatExtras;

/** Lo que se le vuelve a pegar a la fila que devuelve un UPDATE. */
export const extrasOf = ({ channels, shared }: ChatExtras): ChatExtras => ({ channels, shared });

/**
 * F11 PR7b: los canales que no son la web por los que pasó el chat, sin
 * repetir y en orden fijo. Usa el índice parcial `messages_external_by_chat`.
 * `::text` porque node-postgres no convierte un arreglo de un enum propio: sin
 * él llegaría el texto `{telegram}`, no un arreglo.
 *
 * `"chats"."id"` va escrito, no como `${chats.id}`: en un select de una sola
 * tabla drizzle lo escribe sin tabla (`"id"`), y dentro de la subconsulta eso
 * es `m.id`. Salía `[]` para todos (lo cazó chat.service.spec).
 */
const externalChannels = sql<ExternalChannel[]>`array(
  select distinct m.channel::text from messages m
  where m.chat_id = "chats"."id" and m.channel <> 'web'
  order by 1
)`;
const isShared = sql<boolean>`exists(
  select 1 from chat_shares s where s.chat_id = "chats"."id"
)`;
const chatWithExtras = {
  ...getTableColumns(chats),
  channels: externalChannels,
  shared: isShared,
};

@Injectable()
export class ChatRepository {
  async createChat(
    tx: Tx,
    userId: string,
    /** `folderId`: quien llama ya validó que es del tenant. */
    { title, folderId, responseStyle }: CreateChatBody = {},
  ): Promise<ChatRow> {
    const [chat] = await tx
      .insert(chats)
      // Un título que se manda al crear es del creator: el automático no lo toca.
      .values({
        userId,
        ...(title ? { title, titleSource: "user" as const } : {}),
        ...(folderId ? { folderId } : {}),
        ...(responseStyle ? { responseStyle } : {}),
      })
      .returning();
    if (!chat) throw new Error("No se pudo crear el chat");
    return chat;
  }

  // Archivados no salen en "Recientes" (F6 PR8) — tienen su propia lista
  // (listArchivedChats), como en el mockup (ArchivedView es una pantalla
  // aparte, no un filtro dentro de la misma).
  listChats(tx: Tx): Promise<ChatWithExtras[]> {
    return tx
      .select(chatWithExtras)
      .from(chats)
      .where(isNull(chats.archivedAt))
      .orderBy(
        // `nulls last` explícito NO es opcional: en Postgres DESC implica
        // NULLS FIRST, así que sin esto los chats SIN fijar quedarían
        // arriba de los fijados — y con pocos chats en dev el bug pasa
        // desapercibido.
        sql`${chats.pinnedAt} desc nulls last`,
        desc(sql`coalesce(${chats.lastMessageAt}, ${chats.createdAt})`),
      );
  }

  listArchivedChats(tx: Tx): Promise<ChatWithExtras[]> {
    return tx
      .select(chatWithExtras)
      .from(chats)
      .where(isNotNull(chats.archivedAt))
      .orderBy(desc(chats.archivedAt));
  }

  /**
   * F11 PR7b: el chat con sus canales, para lo que se le devuelve a la web
   * (renombrar, fijar, el evento en vivo). El turno usa `getChat`: no los
   * necesita.
   */
  async getChatWithExtras(tx: Tx, chatId: string): Promise<ChatWithExtras | undefined> {
    const [chat] = await tx.select(chatWithExtras).from(chats).where(eq(chats.id, chatId));
    return chat;
  }

  async getChat(tx: Tx, chatId: string): Promise<ChatRow | undefined> {
    const [chat] = await tx.select().from(chats).where(eq(chats.id, chatId));
    return chat;
  }

  /**
   * F10.9: el chat con su fila bloqueada hasta el final de la transacción.
   * Lo usa el borrado: una subida a este chat que llegue a media
   * transacción espera (su FK pide un lock que choca con este) y luego falla,
   * en vez de colarse entre la lectura de las llaves y el DELETE.
   */
  async getChatForDelete(tx: Tx, chatId: string): Promise<ChatRow | undefined> {
    const [chat] = await tx.select().from(chats).where(eq(chats.id, chatId)).for("update");
    return chat;
  }

  listMessages(tx: Tx, chatId: string): Promise<MessageRow[]> {
    return tx
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(asc(messages.createdAt));
  }

  async insertMessage(
    tx: Tx,
    input: {
      /**
       * F10.8.2: el id que ya conoce la web (el del cliente para el mensaje
       * user, el del stream para la respuesta). Sin él, la base genera uno.
       */
      id?: string;
      chatId: string;
      userId: string;
      role: "user" | "assistant";
      parts: unknown;
      /** F10.8.1: el turno que produjo la respuesta. */
      runId?: string | null;
      /** F10.8.2: cómo terminó la respuesta. Default `complete`. */
      status?: MessageStatus;
      /** F11: por dónde entró (o salió) el mensaje. Default `web`. */
      channel?: MessageChannel;
      /** F11: duración de la nota de voz transcrita; null si se escribió. */
      voiceSeconds?: number | null;
      /** F12.7: no se recuerda en otros chats (ver `messages.memory_skipped`). */
      memorySkipped?: boolean;
    },
  ): Promise<MessageRow> {
    const [message] = await tx.insert(messages).values(input).returning();
    if (!message) throw new Error("No se pudo guardar el mensaje");
    return message;
  }

  /** F11: el id del último mensaje del chat (para el evento en vivo), o null. */
  async lastMessageId(tx: Tx, chatId: string): Promise<string | null> {
    const [row] = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    return row?.id ?? null;
  }

  async touchChat(tx: Tx, chatId: string): Promise<void> {
    await tx
      .update(chats)
      .set({ lastMessageAt: sql`now()`, updatedAt: sql`now()` })
      .where(eq(chats.id, chatId));
  }

  /** F10.8: el resumen del tramo viejo del chat, si ya se compactó. */
  async getSummary(tx: Tx, chatId: string): Promise<ChatSummaryRow | undefined> {
    const [row] = await tx.select().from(chatSummaries).where(eq(chatSummaries.chatId, chatId));
    return row;
  }

  /**
   * Guarda el resumen SOLO si avanza: si ya hay uno que cubre hasta un mensaje
   * igual o posterior (otro job que corrió a la vez), no lo pisa con uno más
   * corto. `false` si no se escribió; quien llama no cobra en ese caso.
   */
  async saveSummary(tx: Tx, row: Omit<ChatSummaryRow, "updatedAt">): Promise<boolean> {
    const saved = await tx
      .insert(chatSummaries)
      .values(row)
      .onConflictDoUpdate({
        target: chatSummaries.chatId,
        set: {
          blocks: row.blocks,
          throughMessageId: row.throughMessageId,
          throughCreatedAt: row.throughCreatedAt,
          cards: row.cards,
          model: row.model,
          updatedAt: sql`now()`,
        },
        setWhere: sql`${chatSummaries.throughCreatedAt} < excluded.through_created_at`,
      })
      .returning({ chatId: chatSummaries.chatId });
    return saved.length > 0;
  }

  /**
   * F10.8: una respuesta y el mensaje que la precede en su chat, el
   * intercambio que indexa la memoria, sin leer el chat entero. null si la
   * respuesta ya no existe (se regeneró o se borró el chat).
   */
  async findExchange(
    tx: Tx,
    chatId: string,
    messageId: string,
  ): Promise<{ reply: MessageRow; previous: MessageRow | undefined } | null> {
    const [reply] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.chatId, chatId)));
    if (!reply) return null;
    const [previous] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.chatId, chatId), lt(messages.createdAt, reply.createdAt)))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    return { reply, previous };
  }

  /** F10.8: ¿ese intercambio ya tiene su fragmento de memoria? */
  async hasMemoryChunk(tx: Tx, messageId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: memoryChunks.id })
      .from(memoryChunks)
      .where(eq(memoryChunks.messageId, messageId));
    return Boolean(row);
  }

  /** F12.5: «Borrar todo lo que recuerdo». RLS acota al usuario. Devuelve cuántos borró. */
  async deleteAllMemoryChunks(tx: Tx): Promise<number> {
    const rows = await tx.delete(memoryChunks).returning({ id: memoryChunks.id });
    return rows.length;
  }

  /**
   * F12.5: «Recordar entre chats» y el último «Borrar todo», con la fila del
   * usuario bloqueada (FOR SHARE) hasta el fin de la transacción. `users` no
   * tiene RLS: se filtra por id.
   */
  async lockMemoryPreferences(
    tx: Tx,
    userId: string,
  ): Promise<{ enabled: boolean; forgottenAt: Date | null } | undefined> {
    const [row] = await tx
      .select({ enabled: users.memoryEnabled, forgottenAt: users.memoryForgottenAt })
      .from(users)
      .where(eq(users.id, userId))
      .for("share");
    return row;
  }

  /**
   * F12.7 PR4: ¿alguno de estos mensajes quedó marcado para no recordarse? Con
   * las filas bloqueadas (FOR SHARE) hasta el fin de la transacción: eliminar
   * una carpeta los marca y luego borra sus fragmentos, así que o esto ve la
   * marca, o ese borrado espera y se lleva lo que se insertó.
   */
  async lockMemorySkipped(tx: Tx, messageIds: string[]): Promise<boolean> {
    const rows = await tx
      .select({ skipped: messages.memorySkipped })
      .from(messages)
      .where(inArray(messages.id, messageIds))
      .for("share");
    return rows.some((row) => row.skipped);
  }

  /**
   * ¿«Recordar entre chats» está prendida? Para marcar lo que dice el creator
   * al guardarlo. Sin bloquear la fila, y sin tragarse el error como
   * `MemoryService.isEnabled`: contarlo como apagada dejaría el mensaje sin
   * recordarse para siempre.
   */
  async isMemoryEnabled(tx: Tx, userId: string): Promise<boolean> {
    const [row] = await tx
      .select({ enabled: users.memoryEnabled })
      .from(users)
      .where(eq(users.id, userId));
    return row?.enabled ?? false;
  }

  /**
   * F12.5: esta respuesta se dijo con la memoria apagada. `memory.index` y
   * `memoria:reindexar` ya no la guardan nunca.
   */
  async markMemorySkipped(tx: Tx, messageId: string): Promise<void> {
    await tx.update(messages).set({ memorySkipped: true }).where(eq(messages.id, messageId));
  }

  /** F10.8: guarda un fragmento; uno solo por respuesta (índice único). */
  async insertMemoryChunk(
    tx: Tx,
    row: Omit<typeof memoryChunks.$inferInsert, "id" | "createdAt">,
  ): Promise<void> {
    await tx.insert(memoryChunks).values(row).onConflictDoNothing();
  }

  /**
   * F10.8: los fragmentos más parecidos a `embedding` en los OTROS chats del
   * usuario (RLS) que comparten memoria con este (`sameMemorySpace`, F12.7),
   * del modelo vigente. Con `hnsw.iterative_scan`: el índice
   * es global y el filtro por usuario, chat y carpeta se aplica después, así que sin
   * esto podría devolver menos resultados de los que hay (pgvector ≥ 0.8).
   */
  async searchMemory(
    tx: Tx,
    input: {
      chatId: string;
      /**
       * F10.8.1: el mensaje más viejo que el modelo ve completo. Del chat
       * actual se busca solo lo anterior a él (lo que ya solo ve resumido);
       * `null` excluye el chat actual entero, como antes.
       */
      visibleFromMessageId: string | null;
      model: string;
      embedding: number[];
      limit: number;
    },
  ): Promise<
    { content: string; chatId: string; chatTitle: string; createdAt: Date; similarity: number }[]
  > {
    await tx.execute(sql`set local hnsw.iterative_scan = relaxed_order`);
    const distance = cosineDistance(memoryChunks.embedding, input.embedding);
    const rows = await tx
      .select({
        content: memoryChunks.content,
        chatId: memoryChunks.chatId,
        chatTitle: chats.title,
        // La fecha de la conversación, no la del indexado: `memoria:reindexar`
        // indexa hoy intercambios de hace meses.
        createdAt: messages.createdAt,
        distance,
      })
      .from(memoryChunks)
      .innerJoin(chats, eq(chats.id, memoryChunks.chatId))
      .innerJoin(messages, eq(messages.id, memoryChunks.messageId))
      .leftJoin(folders, eq(folders.id, chats.folderId))
      .where(
        and(eq(memoryChunks.model, input.model), memoryScope(input), sameMemorySpace(input.chatId)),
      )
      .orderBy(distance)
      .limit(input.limit);
    // relaxed_order puede devolverlos casi en orden: se ordena aquí de nuevo.
    return rows
      .map((r) => ({
        content: r.content,
        chatId: r.chatId,
        chatTitle: r.chatTitle,
        createdAt: r.createdAt,
        similarity: 1 - Number(r.distance),
      }))
      .sort((a, b) => b.similarity - a.similarity);
  }

  /** F12.7 PR6: la carpeta del chat y hace cuántos segundos fue su último mensaje. */
  async chatForDistill(
    tx: Tx,
    chatId: string,
  ): Promise<{ folderId: string | null; idleSeconds: number } | undefined> {
    const [row] = await tx
      .select({
        folderId: chats.folderId,
        // Con el reloj de Postgres, que es el que fechó el mensaje.
        idleSeconds: sql<number>`extract(epoch from now() - coalesce(${chats.lastMessageAt}, ${chats.createdAt}))::float8`,
      })
      .from(chats)
      .where(eq(chats.id, chatId));
    return row;
  }

  /**
   * F12.7 PR6: los mensajes que el Resumen de memoria no ha leído, en orden, y
   * el último que sí: una respuesta que se rehízo es nueva, pero lo que
   * contesta puede ser de antes. La comparación va en SQL por los microsegundos
   * (ver `chats.memory_distilled_through`).
   */
  listForDistill(tx: Tx, chatId: string): Promise<{ message: MessageRow; pending: boolean }[]> {
    const through = sql`(select c.memory_distilled_through from chats c where c.id = ${chatId})`;
    return tx
      .select({
        message: messages,
        pending: sql<boolean>`${messages.createdAt} > coalesce(${through}, '-infinity')`,
      })
      .from(messages)
      .where(
        and(
          eq(messages.chatId, chatId),
          sql`${messages.createdAt} >= coalesce((
            select max(m.created_at) from messages m
            where m.chat_id = ${chatId} and m.created_at <= ${through}
          ), '-infinity')`,
        ),
      )
      .orderBy(asc(messages.createdAt));
  }

  /**
   * F12.7 PR6: bloquea las carpetas donde se va a anotar (null es ninguna) y
   * dice si su memoria sigue siendo del mismo alcance. Antes que el chat, como
   * quien elimina una: al revés se cruzarían.
   */
  async lockFoldersScope(
    tx: Tx,
    folderIds: (string | null)[],
    layer: "creator" | "folder",
  ): Promise<boolean> {
    const ids = [...new Set(folderIds.filter((id) => id !== null))];
    if (ids.length === 0) return true;
    const rows = await tx
      .select({ scope: folders.memoryScope })
      .from(folders)
      .where(inArray(folders.id, ids))
      .orderBy(asc(folders.id))
      .for("share");
    const expected: FolderMemoryScope = layer === "folder" ? "folder" : "shared";
    return rows.length === ids.length && rows.every((row) => row.scope === expected);
  }

  /** F12.7 PR6: bloquea el chat y dice si sigue en esa carpeta (o en ninguna). */
  async lockChatInFolder(tx: Tx, chatId: string, folderId: string | null): Promise<boolean> {
    const [row] = await tx
      .select({ folderId: chats.folderId })
      .from(chats)
      .where(eq(chats.id, chatId))
      .for("update");
    return row !== undefined && row.folderId === folderId;
  }

  /**
   * F12.7 PR6: el Resumen de memoria leyó hasta este mensaje. `false` si ya iba
   * igual o más lejos, o si el mensaje ya no existe.
   */
  async advanceDistilled(tx: Tx, chatId: string, messageId: string): Promise<boolean> {
    const rows = await tx
      .update(chats)
      .set({
        memoryDistilledThrough: sql`(select m.created_at from messages m where m.id = ${messageId})`,
      })
      .where(
        and(
          eq(chats.id, chatId),
          sql`coalesce("chats"."memory_distilled_through", '-infinity') < (
            select m.created_at from messages m where m.id = ${messageId} and m.chat_id = ${chatId}
          )`,
        ),
      )
      .returning({ id: chats.id });
    return rows.length > 0;
  }

  /** F11: el chat de un mensaje ("Reintentar" de Telegram lo trae solo por su id). */
  async chatIdOfMessage(tx: Tx, messageId: string): Promise<string | undefined> {
    const [row] = await tx
      .select({ chatId: messages.chatId })
      .from(messages)
      .where(eq(messages.id, messageId));
    return row?.chatId;
  }

  async deleteMessage(tx: Tx, messageId: string): Promise<void> {
    await tx.delete(messages).where(eq(messages.id, messageId));
  }

  /**
   * El creator lo renombró: desde aquí el título es suyo (`user`) y el
   * automático ya no lo toca, ni el que estuviera en camino (setAutoTitle).
   */
  async renameChat(tx: Tx, chatId: string, title: string): Promise<ChatRow> {
    const [chat] = await tx
      .update(chats)
      .set({ title, titleSource: "user", updatedAt: sql`now()` })
      .where(eq(chats.id, chatId))
      .returning();
    if (!chat) throw new Error("No se pudo renombrar el chat");
    await this.notifyChanged(tx, chat);
    return chat;
  }

  /**
   * F10.8: el título que propuso el modelo, SOLO si el chat sigue con el de
   * nacimiento. La condición va en el mismo UPDATE, no en una lectura previa:
   * si el creator lo renombra mientras el modelo pensaba, gana el creator.
   * `undefined` si no se escribió (ya tenía título).
   */
  async setAutoTitle(
    tx: Tx,
    chatId: string,
    title: string,
    /** F10.9: también sobre un título automático (se rehízo el primer turno). */
    retitle = false,
  ): Promise<ChatRow | undefined> {
    const [chat] = await tx
      .update(chats)
      .set({ title, titleSource: "auto", updatedAt: sql`now()` })
      .where(
        and(eq(chats.id, chatId), inArray(chats.titleSource, replaceableTitleSources(retitle))),
      )
      .returning();
    if (chat) await this.notifyChanged(tx, chat);
    return chat;
  }

  /**
   * NOTIFY transaccional (F8.6, F10.8): Postgres lo entrega solo si hay
   * COMMIT, así que ninguna pestaña ve un título que no quedó guardado.
   */
  private async notifyChanged(tx: Tx, chat: ChatRow): Promise<void> {
    await this.notifyMessagesChanged(tx, chat.userId, chat.id);
  }

  /**
   * F11: el chat tiene mensajes nuevos (una respuesta guardada). Mismo canal
   * que el título: el listener manda el ChatSummary al día (`lastMessageAt`
   * incluido) y la pestaña que tiene el chat abierto relee sus mensajes.
   */
  async notifyMessagesChanged(tx: Tx, userId: string, chatId: string): Promise<void> {
    const payload = encodeChatChanged({ userId, chatId });
    await tx.execute(sql`select pg_notify(${CHAT_CHANGED_CHANNEL}, ${payload})`);
  }

  // Archivar limpia el pin en el MISMO update (y el CHECK
  // chats_not_pinned_and_archived lo respalda): las dos cosas se
  // contradicen. Desarchivar no lo restaura a propósito — resucitar un pin
  // que el usuario ya olvidó, desde una pantalla (Archivados) que ni
  // siquiera muestra el estado de fijado, sería un efecto invisible.
  async setArchived(tx: Tx, chatId: string, archived: boolean): Promise<ChatRow> {
    const [chat] = await tx
      .update(chats)
      .set({
        archivedAt: archived ? sql`now()` : null,
        ...(archived ? { pinnedAt: null } : {}),
        updatedAt: sql`now()`,
      })
      .where(eq(chats.id, chatId))
      .returning();
    if (!chat) throw new Error("No se pudo archivar/desarchivar el chat");
    return chat;
  }

  async setPinned(tx: Tx, chatId: string, pinned: boolean): Promise<ChatRow> {
    const [chat] = await tx
      .update(chats)
      .set({ pinnedAt: pinned ? sql`now()` : null, updatedAt: sql`now()` })
      .where(eq(chats.id, chatId))
      .returning();
    if (!chat) throw new Error("No se pudo fijar/desfijar el chat");
    return chat;
  }

  async setResponseStyle(tx: Tx, chatId: string, style: ResponseStyle | null): Promise<ChatRow> {
    const [chat] = await tx
      .update(chats)
      .set({ responseStyle: style, updatedAt: sql`now()` })
      .where(eq(chats.id, chatId))
      .returning();
    if (!chat) throw new Error("No se pudo cambiar el estilo del chat");
    await this.notifyChanged(tx, chat);
    return chat;
  }

  /**
   * F12.7 PR6: lo que se aprendió en el chat se va con él, también lo que ya es
   * historial. Los fragmentos no hace falta moverlos (salen de la carpeta que
   * el chat tiene al buscar), pero una entrada guarda la suya, porque puede
   * vivir más que su chat.
   *
   * Una que reemplazó a otra de otro chat (`mixed_sources`) también dice lo que
   * se habló allá, y ese chat se queda. Solo se va si es para cerrarse más: de
   * donde la ven todos a una carpeta aislada. Sacarla de una aislada, o pasarla
   * a otra, abriría lo del chat que se quedó.
   */
  async moveToFolder(tx: Tx, chatId: string, folderId: string | null): Promise<ChatRow> {
    const [chat] = await tx
      .update(chats)
      .set({ folderId, updatedAt: sql`now()` })
      .where(eq(chats.id, chatId))
      .returning();
    if (!chat) throw new Error("No se pudo mover el chat de carpeta");
    const isolated = (id: SQL) =>
      sql`exists (select 1 from folders f where f.id = ${id} and f.memory_scope = 'folder')`;
    await tx
      .update(memoryEntries)
      .set({ folderId })
      .where(
        and(
          eq(memoryEntries.sourceChatId, chatId),
          or(
            eq(memoryEntries.mixedSources, false),
            and(isolated(sql`${folderId}::uuid`), not(isolated(sql`"memory_entries"."folder_id"`))),
          ),
        ),
      );
    return chat;
  }

  // messages.chatId es onDelete:"cascade" — se borran solos. publication_
  // cards.chatId es onDelete:"set null" (F6 PR8) — sobreviven huérfanas;
  // ChatService.deleteChat ya validó antes de llegar acá que no hay
  // ninguna "scheduled" entre ellas.
  async deleteChat(tx: Tx, chatId: string): Promise<void> {
    await tx.delete(chats).where(eq(chats.id, chatId));
  }
}

/**
 * F12.7 PR4: el aislamiento de las carpetas con memoria propia. Cada chat tiene
 * un "espacio" de memoria: su carpeta si está aislada (`memory_scope =
 * 'folder'`), o ninguno (NULL) si es compartida o no está en una. Un chat solo
 * ve fragmentos de su mismo espacio, y con esa sola regla salen los dos
 * sentidos: uno de una carpeta aislada busca solo ahí, y los demás no ven nada
 * de ella.
 *
 * Se deriva al buscar, del `folder_id` que los chats tienen en ese momento:
 * mover un chat o cambiar el interruptor surte efecto sin reindexar. Va en la
 * misma consulta, y no en una lectura previa, para que las dos puntas salgan de
 * la misma foto de la base. Cuenta con el leftJoin a `folders` de searchMemory.
 */
function sameMemorySpace(chatId: string): SQL {
  return sql`(case when ${folders.memoryScope} = 'folder' then ${folders.id} end) is not distinct from (
    select f.id from chats c
    join folders f on f.id = c.folder_id and f.memory_scope = 'folder'
    where c.id = ${chatId}
  )`;
}

/**
 * Dónde busca la memoria (F10.8, F10.8.1): los OTROS chats y, de este, lo
 * anterior a la frontera (lo que el modelo ya solo ve resumido).
 *
 * La subconsulta de la frontera va acotada al mismo chat: un id ajeno o que ya
 * no existe da NULL y el chat actual queda fuera.
 */
function memoryScope(input: {
  chatId: string;
  visibleFromMessageId: string | null;
}): SQL | undefined {
  const otrosChats = ne(memoryChunks.chatId, input.chatId);
  if (!input.visibleFromMessageId) return otrosChats;
  return or(
    otrosChats,
    and(
      eq(memoryChunks.chatId, input.chatId),
      lt(
        messages.createdAt,
        sql`(select m.created_at from messages m where m.id = ${input.visibleFromMessageId} and m.chat_id = ${input.chatId})`,
      ),
    ),
  );
}
