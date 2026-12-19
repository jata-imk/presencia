import { and, eq, inArray } from "drizzle-orm";
import type { Tx } from "../db/db.service.js";
import { chats, memoryChunks, messages } from "../db/schema.js";

/**
 * F12.7 PR4: olvida lo que se dijo en los chats de una carpeta (también los
 * archivados), sin tocar los chats. Lo llama FoldersService al eliminar una
 * carpeta aislada, en la misma transacción y ANTES de borrarla: después, sus
 * chats ya no dicen de qué carpeta eran. Una función y no un servicio: el
 * módulo del chat importa el de carpetas, y al revés sería un ciclo.
 *
 * El orden importa. Primero se marcan los mensajes (`memory_skipped`, la marca
 * de F12.5) y luego se borran los fragmentos: `memory.index` bloquea esos
 * mensajes antes de insertar, así que o ve la marca, o su fragmento ya está
 * cuando se borra. La marca también frena un `memoria:reindexar` posterior.
 */
export async function forgetFolderMemory(tx: Tx, folderId: string): Promise<void> {
  const folderChats = tx.select({ id: chats.id }).from(chats).where(eq(chats.folderId, folderId));
  await tx
    .update(messages)
    .set({ memorySkipped: true })
    .where(and(inArray(messages.chatId, folderChats), eq(messages.memorySkipped, false)));
  await tx.delete(memoryChunks).where(inArray(memoryChunks.chatId, folderChats));
}
