// Llena el Resumen de memoria (F12.7) con los chats que ya existían: lee cada
// uno como lo haría el job `memory.distill`, del más viejo al más nuevo, para
// que lo más reciente corrija a lo de antes.
//
// Uso:
//   pnpm --filter @presencia/api memoria:destilar
//
// Se puede repetir: cada chat guarda hasta dónde se leyó, así que correrlo otra
// vez solo lee lo que falló o lo nuevo. No lee nada de quien tiene apagada
// «Recordar entre chats», ni lo que se pidió olvidar.
//
// Usa la base y las keys del .env (o las variables de la shell, que ganan): en
// prod lo corre Jose, con el túnel al 5435 y las keys de prod, igual que las
// migraciones. No se le cobra al creator: es una llamada de AI_MODEL_ADAPT por
// chat (más si es muy largo), y queda en `ai_usage_events`.
import { asc, sql } from "drizzle-orm";
import { printDatabase } from "./print-database.js";

async function main(): Promise<void> {
  printDatabase();
  const { AiService } = await import("../src/ai/ai.service.js");
  const { AiUsageRepository } = await import("../src/ai/ai-usage.repository.js");
  const { AiUsageService } = await import("../src/ai/ai-usage.service.js");
  const { BrandVoiceRepository } = await import("../src/brand-voice/brand-voice.repository.js");
  const { BrandVoiceService } = await import("../src/brand-voice/brand-voice.service.js");
  const { ChatRepository } = await import("../src/chat/chat.repository.js");
  const { MemoryDistillService } = await import("../src/chat/memory-distill.service.js");
  const { MemoryEntriesRepository } = await import("../src/chat/memory-entries.repository.js");
  const { MemoryService } = await import("../src/chat/memory.service.js");
  const { DbService } = await import("../src/db/db.service.js");
  const { chats, users } = await import("../src/db/schema.js");
  const { FoldersRepository } = await import("../src/folders/folders.repository.js");
  const { FoldersService } = await import("../src/folders/folders.service.js");

  const dbService = new DbService();
  const chatRepo = new ChatRepository();
  const entries = new MemoryEntriesRepository();
  const aiUsage = new AiUsageService(dbService, new AiUsageRepository());
  const voices = new BrandVoiceService(dbService, new BrandVoiceRepository());
  // Sin cola ni archivos: el script lee directo, de uno en uno.
  const distill = new MemoryDistillService(
    dbService,
    chatRepo,
    entries,
    new MemoryService(dbService, chatRepo, aiUsage, {} as never, entries),
    new FoldersService(dbService, new FoldersRepository(), voices, {} as never),
    voices,
    new AiService(),
    aiUsage,
    {} as never,
  );

  let totalChats = 0;
  let totalChanges = 0;
  let failed = 0;
  for (const { id: userId } of await dbService.db.select({ id: users.id }).from(users)) {
    const rows = await dbService.runWithTenant(userId, (tx) =>
      tx
        .select({ id: chats.id })
        .from(chats)
        .orderBy(asc(sql`coalesce(${chats.lastMessageAt}, ${chats.createdAt})`)),
    );
    let changes = 0;
    let failedHere = 0;
    for (const { id: chatId } of rows) {
      // Uno que falla (un 429, un timeout) no tumba el resto.
      try {
        let result = await distill.distill(userId, chatId, { ignoreIdle: true });
        while (result.status === "more") {
          changes += result.changes;
          result = await distill.distill(userId, chatId, { ignoreIdle: true });
        }
        if (result.status === "done") changes += result.changes;
      } catch (error) {
        failedHere++;
        console.error(`[memoria] No se pudo leer el chat ${chatId}:`, error);
      }
    }
    totalChats += rows.length;
    totalChanges += changes;
    failed += failedHere;
    if (rows.length > 0) {
      console.log(
        `[memoria] ${userId}: ${String(rows.length)} chats revisados, ${String(changes)} cambios` +
          (failedHere > 0 ? `, ${String(failedHere)} fallaron` : ""),
      );
    }
  }
  console.log(
    `[memoria] Listo: ${String(totalChats)} chats revisados, ${String(totalChanges)} cambios en la memoria.`,
  );
  if (failed > 0) {
    console.error(
      `[memoria] ${String(failed)} fallaron: corre el script otra vez para reintentarlos.`,
    );
    process.exitCode = 1;
  }
  await dbService.onModuleDestroy();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
