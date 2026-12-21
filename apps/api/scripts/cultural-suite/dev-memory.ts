// AI_SUITE_MEMORY_FROM (PR 2a de la tarea de Gemini): la memoria real de una
// cuenta de dev en el prompt de la suite. Una regla del prompt puede dar 8/8
// con las 4 entradas de un caso y 1 de 5 con las 30 de la cuenta (lección del
// F12.7 PR7b): con esto, los casos corren con el contexto de verdad.
//
// Solo la capa del creator, la que ve un chat suelto, leída por el mismo
// repositorio que el turno (MemoryEntriesRepository.activeForChat). La base se
// abre solo con la variable: sin ella, la suite no necesita túnel.

import { and, eq, isNull } from "drizzle-orm";
import type { MemoryForPrompt } from "../../src/chat/system-prompt.js";
import { chats, users } from "../../src/db/schema.js";

export async function devMemory(email: string): Promise<MemoryForPrompt> {
  const { printDatabase } = await import("../print-database.js");
  const { DbService } = await import("../../src/db/db.service.js");
  const { MemoryEntriesRepository } = await import("../../src/chat/memory-entries.repository.js");

  printDatabase();
  const db = new DbService();
  try {
    const [user] = await db.db
      .select({ id: users.id, enabled: users.memoryEnabled })
      .from(users)
      .where(eq(users.email, email));
    if (!user) throw new Error(`AI_SUITE_MEMORY_FROM: no existe la cuenta ${email}.`);
    if (!user.enabled) throw new Error(`AI_SUITE_MEMORY_FROM: ${email} tiene la memoria apagada.`);
    const rows = await db.runWithTenant(user.id, async (tx) => {
      const [chat] = await tx
        .select({ id: chats.id })
        .from(chats)
        .where(and(isNull(chats.folderId), isNull(chats.archivedAt)))
        .limit(1);
      if (!chat) throw new Error(`AI_SUITE_MEMORY_FROM: ${email} no tiene un chat suelto.`);
      return new MemoryEntriesRepository().activeForChat(tx, chat.id);
    });
    return { creator: rows.filter((row) => row.layer === "creator"), folder: [] };
  } finally {
    await db.onModuleDestroy();
  }
}
