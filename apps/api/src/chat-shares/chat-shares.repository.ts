import { Injectable } from "@nestjs/common";
import { desc, eq, sql } from "drizzle-orm";
import type { Tx } from "../db/db.service.js";
import { chatShares, chats } from "../db/schema.js";
import type { SharedCopy } from "./shared-chat.js";

// Todo acceso a `chat_shares`. Sin filtro por user_id: el RLS de la transacción
// es el filtro (ADR-003), también para quien abre el enlace.

export type ChatShareRow = typeof chatShares.$inferSelect;

const LINK = {
  chatId: chatShares.chatId,
  title: chats.title,
  token: chatShares.token,
  updatedAt: chatShares.updatedAt,
};
export type ChatShareLink = Pick<ChatShareRow, "chatId" | "token" | "updatedAt"> & {
  title: string;
};

@Injectable()
export class ChatSharesRepository {
  async find(tx: Tx, chatId: string): Promise<ChatShareLink | undefined> {
    const [row] = await tx
      .select(LINK)
      .from(chatShares)
      .innerJoin(chats, eq(chats.id, chatShares.chatId))
      .where(eq(chatShares.chatId, chatId));
    return row;
  }

  list(tx: Tx): Promise<ChatShareLink[]> {
    return tx
      .select(LINK)
      .from(chatShares)
      .innerJoin(chats, eq(chats.id, chatShares.chatId))
      .orderBy(desc(chatShares.updatedAt));
  }

  /** Crea el enlace, o cambia lo que enseña el que ya hay (con su mismo token). */
  async save(
    tx: Tx,
    input: { chatId: string; userId: string; token: string } & Pick<
      SharedCopy,
      "content" | "files"
    >,
  ): Promise<Pick<ChatShareRow, "token" | "updatedAt">> {
    const [row] = await tx
      .insert(chatShares)
      .values(input)
      .onConflictDoUpdate({
        target: chatShares.chatId,
        set: { content: input.content, files: input.files, updatedAt: sql`now()` },
      })
      .returning({ token: chatShares.token, updatedAt: chatShares.updatedAt });
    if (!row) throw new Error("No se pudo guardar el enlace");
    return row;
  }

  async remove(tx: Tx, chatId: string): Promise<boolean> {
    const removed = await tx
      .delete(chatShares)
      .where(eq(chatShares.chatId, chatId))
      .returning({ chatId: chatShares.chatId });
    return removed.length > 0;
  }

  /** Lo que ve quien abre el enlace (`runWithShareToken`). */
  async findPublic(
    tx: Tx,
    token: string,
  ): Promise<Pick<ChatShareRow, "content" | "updatedAt"> | undefined> {
    const [row] = await tx
      .select({ content: chatShares.content, updatedAt: chatShares.updatedAt })
      .from(chatShares)
      .where(eq(chatShares.token, token));
    return row;
  }

  async findPublicFile(tx: Tx, token: string, fileId: string): Promise<unknown> {
    const [row] = await tx
      .select({ file: sql<unknown>`${chatShares.files} -> ${fileId}::text` })
      .from(chatShares)
      .where(eq(chatShares.token, token));
    return row?.file ?? null;
  }
}
