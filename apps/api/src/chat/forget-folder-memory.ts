import { and, arrayOverlaps, eq, inArray } from "drizzle-orm";
import type { Tx } from "../db/db.service.js";
import { chats, memoryChunks, memoryEntries, memorySummaries, messages } from "../db/schema.js";

/**
 * F12.7 PR4: olvida lo que se dijo en los chats de una carpeta (también los
 * archivados), sin tocar los chats. Lo llama FoldersService al eliminar una
 * carpeta aislada, en la misma transacción y ANTES de borrarla: después, sus
 * chats ya no dicen de qué carpeta eran. Una función y no un servicio: el
 * módulo del chat importa el de carpetas, y al revés sería un ciclo.
 *
 * Los chats se leen una sola vez y con candado: sacar uno de la carpeta a media
 * eliminación dejaba sus mensajes marcados y sus fragmentos vivos (revisión del
 * PR4).
 *
 * El orden importa. Primero se marcan los mensajes (`memory_skipped`, la marca
 * de F12.5) y luego se borran los fragmentos: `memory.index` bloquea esos
 * mensajes antes de insertar, así que o ve la marca, o su fragmento ya está
 * cuando se borra. La marca también frena un `memoria:reindexar` posterior.
 *
 * F12.7 PR6: y las entradas del Resumen de memoria que se aprendieron ahí, con
 * su historial. Van al final por lo mismo: `memory.distill` bloquea la carpeta y
 * los mensajes antes de escribir.
 */
export async function forgetFolderMemory(tx: Tx, folderId: string): Promise<void> {
  const rows = await tx
    .select({ id: chats.id })
    .from(chats)
    .where(eq(chats.folderId, folderId))
    .for("update");
  const chatIds = rows.map((chat) => chat.id);
  if (chatIds.length > 0) {
    await tx
      .update(messages)
      .set({ memorySkipped: true })
      .where(and(inArray(messages.chatId, chatIds), eq(messages.memorySkipped, false)));
    await tx.delete(memoryChunks).where(inArray(memoryChunks.chatId, chatIds));
  }
  // Por carpeta y no por chat: el chat donde se aprendió una pudo borrarse.
  const entries = await tx
    .delete(memoryEntries)
    .where(eq(memoryEntries.folderId, folderId))
    .returning({ id: memoryEntries.id });
  // Su resumen redactado se va con la carpeta (cascade). Uno general escrito
  // antes de aislarla también cuenta lo suyo: ya no se enseña, pero ahí sigue.
  if (entries.length > 0) {
    const ids = entries.map((entry) => entry.id);
    await tx.delete(memorySummaries).where(arrayOverlaps(memorySummaries.entryIds, ids));
  }
}
