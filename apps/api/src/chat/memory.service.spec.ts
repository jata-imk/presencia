import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { MockEmbeddingModelV4 } from "ai/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsageEvents, chats, folders, memoryChunks, messages, users } from "../db/schema.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { FoldersService as FoldersServiceType } from "../folders/folders.service.js";
import type { MemoryService as MemoryServiceType } from "./memory.service.js";
import { EMBEDDING_DIMENSIONS } from "../ai/provider-registry.js";
import { embeddingOptions, exchangeText, memoryToolDescription } from "./memory.js";
import { MemoryEntriesRepository } from "./memory-entries.repository.js";

// Memoria entre chats (F10.8) contra Postgres real con pgvector, con un modelo
// de embeddings simulado: vectores por tema, así "marquesitas" queda cerca de
// "marquesitas" y lejos de todo lo demás.

describe("lo puro de la memoria", () => {
  it("el fragmento es el intercambio: quién dijo qué", () => {
    const texto = exchangeText(
      { id: "u", role: "user", parts: [{ type: "text", text: "Mi promo es 2x1 los martes" }] },
      { id: "a", role: "assistant", parts: [{ type: "text", text: "Te armo el post." }] },
    );
    expect(texto).toBe("Creator: Mi promo es 2x1 los martes\n\nPresencia: Te armo el post.");
  });

  it("Google distingue documento de consulta; las dimensiones son siempre las mismas", () => {
    expect(embeddingOptions("google", "document")).toEqual({
      google: { outputDimensionality: 1536, taskType: "RETRIEVAL_DOCUMENT" },
    });
    expect(embeddingOptions("google", "query").google?.taskType).toBe("RETRIEVAL_QUERY");
    expect(embeddingOptions("openai", "query")).toEqual({ openai: { dimensions: 1536 } });
  });
});

describe("lo que el modelo sabe de buscar_en_memoria", () => {
  it("dice dónde busca: en todos sus chats, solo en la carpeta, o en nada", () => {
    const todos = memoryToolDescription({ enabled: true, folderOnly: false });
    const carpeta = memoryToolDescription({ enabled: true, folderOnly: true });
    expect(todos).toContain("(otros chats)");
    expect(todos).not.toContain("carpeta");
    expect(carpeta).toContain("solo sus chats");
    expect(carpeta).toContain("sin afirmar que no lo han hablado");
    // Apagada manda sobre el alcance.
    expect(memoryToolDescription({ enabled: false, folderOnly: true })).toContain(
      "no devuelve nada",
    );
  });
});

const TEMAS = ["marquesita", "hashtag", "lasaña"];

/** Un vector por tema: 1 en la dimensión del tema, más un fondo común chico. */
function vectorDe(texto: string): number[] {
  const v = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  TEMAS.forEach((tema, i) => {
    if (texto.toLowerCase().includes(tema)) v[i] = 1;
  });
  v[EMBEDDING_DIMENSIONS - 1] = 0.3;
  return v;
}

const modelo = new MockEmbeddingModelV4({
  doEmbed: ({ values }) =>
    Promise.resolve({ embeddings: values.map((v) => vectorDe(String(v))), warnings: [] }),
});

describe("MemoryService", { timeout: 60_000 }, () => {
  let dbService: DbServiceType;
  let service: MemoryServiceType;
  let userId: string;
  let otherUser: string;

  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { AiUsageRepository } = await import("../ai/ai-usage.repository.js");
    const { AiUsageService } = await import("../ai/ai-usage.service.js");
    const { ChatRepository } = await import("./chat.repository.js");
    const { MemoryService } = await import("./memory.service.js");
    dbService = new DbService();
    service = new MemoryService(
      dbService,
      new ChatRepository(),
      new AiUsageService(dbService, new AiUsageRepository()),
      {} as never,
      new MemoryEntriesRepository(),
    );
    // El modelo real se resuelve por env; aquí, el simulado.
    Object.assign(service, { resolve: () => modelo });
    const [a, b] = await dbService.db
      .insert(users)
      .values([
        { name: "Memoria", email: `memoria-${randomUUID()}@test.local` },
        { name: "Ajeno", email: `ajeno-${randomUUID()}@test.local` },
      ])
      .returning({ id: users.id });
    userId = a!.id;
    otherUser = b!.id;
  });

  afterAll(async () => {
    await dbService.db.delete(users).where(eq(users.id, userId));
    await dbService.db.delete(users).where(eq(users.id, otherUser));
    await dbService.onModuleDestroy();
  });

  /** Un chat con un intercambio; devuelve el chat y la respuesta. */
  async function chatCon(owner: string, pregunta: string, respuesta: string, base = Date.now()) {
    return dbService.runWithTenant(owner, async (tx) => {
      const [chat] = await tx
        .insert(chats)
        .values({ userId: owner, title: pregunta.slice(0, 30) })
        .returning({ id: chats.id });
      const [, reply] = await tx
        .insert(messages)
        .values([
          {
            chatId: chat!.id,
            userId: owner,
            role: "user" as const,
            parts: [{ type: "text", text: pregunta }],
            createdAt: new Date(base),
          },
          {
            chatId: chat!.id,
            userId: owner,
            role: "assistant" as const,
            parts: [{ type: "text", text: respuesta }],
            createdAt: new Date(base + 1_000),
          },
        ])
        .returning({ id: messages.id });
      return { chatId: chat!.id, messageId: reply!.id };
    });
  }

  it("indexa un intercambio una sola vez y registra el uso", async () => {
    const { chatId, messageId } = await chatCon(
      userId,
      "Vendo marquesitas en Santa Ana",
      "Te armo un post de marquesitas.",
    );
    await service.index({ userId, chatId, messageId });
    await service.index({ userId, chatId, messageId }); // pg-boss lo entregó dos veces
    const filas = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(memoryChunks).where(eq(memoryChunks.messageId, messageId)),
    );
    expect(filas).toHaveLength(1);
    expect(filas[0]!.content).toContain("Creator: Vendo marquesitas");
    const usos = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(aiUsageEvents).where(eq(aiUsageEvents.chatId, chatId)),
    );
    expect(usos.map((u) => u.taskKind)).toEqual(["memory_index"]);
  });

  it("una respuesta que ya no existe (se regeneró) no se indexa ni se cobra", async () => {
    const { chatId, messageId } = await chatCon(userId, "Más marquesitas de nutella", "Va.");
    await dbService.runWithTenant(userId, (tx) =>
      tx.delete(messages).where(eq(messages.id, messageId)),
    );
    await service.index({ userId, chatId, messageId });
    const usos = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(aiUsageEvents).where(eq(aiUsageEvents.chatId, chatId)),
    );
    expect(usos).toEqual([]);
  });

  it("busca en los OTROS chats, por significado, y descarta lo que no se parece", async () => {
    const haceTresMeses = Date.now() - 90 * 24 * 3600 * 1000;
    const viejo = await chatCon(
      userId,
      "¿Qué hashtags uso?",
      "Usa #SantaAnaMerida.",
      haceTresMeses,
    );
    await service.index({ userId, ...viejo });
    const actual = await chatCon(userId, "Hola de nuevo", "¿En qué te ayudo?");

    const hashtags = await service.search(userId, actual.chatId, "los hashtag que me dijiste");
    expect(hashtags.resultados).toHaveLength(1);
    expect(hashtags.resultados[0]!.fragmento).toContain("#SantaAnaMerida");
    // La fecha es la de la conversación, no la de cuando se indexó.
    expect(hashtags.resultados[0]!.fecha).toBe(new Date(haceTresMeses + 1_000).toISOString());

    // Nada que ver con lo guardado: la similitud no pasa el umbral.
    const nada = await service.search(userId, actual.chatId, "receta de lasaña");
    expect(nada.resultados).toEqual([]);

    // Desde el mismo chat donde pasó, no se "recuerda" a sí mismo.
    const mismo = await service.search(userId, viejo.chatId, "los hashtag que me dijiste");
    expect(mismo.resultados).toEqual([]);
  });

  it("en el mismo chat, encuentra solo lo que ya quedó resumido (F10.8.1)", async () => {
    // Un chat con un intercambio viejo y uno reciente, los dos de hashtags.
    const viejo = await chatCon(
      userId,
      "Usa el hashtag #Lupe",
      "Va, #Lupe.",
      Date.now() - 3_600_000,
    );
    await service.index({ userId, ...viejo });
    const [, reciente] = await dbService.runWithTenant(userId, (tx) =>
      tx
        .insert(messages)
        .values([
          {
            chatId: viejo.chatId,
            userId,
            role: "user" as const,
            parts: [{ type: "text", text: "Otro hashtag" }],
            createdAt: new Date(Date.now() - 1_000),
          },
          {
            chatId: viejo.chatId,
            userId,
            role: "assistant" as const,
            parts: [{ type: "text", text: "Usa #Reciente." }],
            createdAt: new Date(),
          },
        ])
        .returning({ id: messages.id }),
    );
    await service.index({ userId, chatId: viejo.chatId, messageId: reciente!.id });
    // El modelo ve completo desde el mensaje "Otro hashtag": lo anterior solo resumido.
    const [frontera] = await dbService
      .runWithTenant(userId, (tx) =>
        tx
          .select({ id: messages.id, createdAt: messages.createdAt })
          .from(messages)
          .where(eq(messages.chatId, viejo.chatId))
          .orderBy(messages.createdAt),
      )
      .then((rows) => rows.slice(2));
    const r = await service.search(
      userId,
      viejo.chatId,
      "el hashtag que me dijiste",
      undefined,
      frontera!.id,
    );
    // (Otros chats de este usuario también salen; aquí importa este chat.)
    const aqui = r.resultados.filter((h) => h.mismoChat);
    expect(aqui).toHaveLength(1);
    expect(aqui[0]!.fragmento).toContain("#Lupe"); // el reciente (#Reciente) el modelo ya lo ve
    // Sin frontera (todo visible), el chat actual queda fuera, como antes.
    const sinFrontera = await service.search(userId, viejo.chatId, "el hashtag que me dijiste");
    expect(sinFrontera.resultados.some((h) => h.mismoChat)).toBe(false);
  });

  it("otro usuario nunca encuentra la memoria ajena (RLS)", async () => {
    const mio = await chatCon(userId, "Mis marquesitas de cajeta", "Anotado.");
    await service.index({ userId, ...mio });
    const suyo = await chatCon(otherUser, "Hola", "¿Qué tal?");
    const r = await service.search(otherUser, suyo.chatId, "marquesitas de cajeta");
    expect(r.resultados).toEqual([]);
  });

  it("solo busca entre los fragmentos del modelo vigente", async () => {
    const viejo = await chatCon(userId, "Más marquesitas", "Va.");
    await dbService.runWithTenant(userId, (tx) =>
      tx.insert(memoryChunks).values({
        userId,
        chatId: viejo.chatId,
        messageId: viejo.messageId,
        content: "Creator: marquesitas de otro modelo",
        embedding: vectorDe("marquesita"),
        model: "openai:un-modelo-viejo",
      }),
    );
    const actual = await chatCon(userId, "Hola", "Hola.");
    const r = await service.search(userId, actual.chatId, "marquesitas");
    expect(r.resultados.some((h) => h.fragmento.includes("otro modelo"))).toBe(false);
  });

  // F12.5: «Recordar entre chats» apagada y «Borrar todo lo que recuerdo».
  describe("memoria apagada y borrar todo (F12.5)", () => {
    let apagado: string;

    beforeAll(async () => {
      const [u] = await dbService.db
        .insert(users)
        .values({
          name: "Sin memoria",
          email: `sin-memoria-${randomUUID()}@test.local`,
          memoryEnabled: false,
        })
        .returning({ id: users.id });
      apagado = u!.id;
    });

    afterAll(async () => {
      await dbService.db.delete(users).where(eq(users.id, apagado));
    });

    it("apagada, no guarda nada nuevo para recordar", async () => {
      const { chatId, messageId } = await chatCon(apagado, "Mis marquesitas de cajeta", "Va.");
      await service.index({ userId: apagado, chatId, messageId });
      const filas = await dbService.runWithTenant(apagado, (tx) => tx.select().from(memoryChunks));
      expect(filas).toEqual([]);
    });

    it("borrar todo deja sin recuerdos a ese usuario y no toca a los demás", async () => {
      // Un recuerdo de cuando estaba prendida.
      const otro = await chatCon(apagado, "¿Qué hashtags uso?", "Usa #Santiago.");
      await dbService.runWithTenant(apagado, (tx) =>
        tx.insert(memoryChunks).values({
          userId: apagado,
          chatId: otro.chatId,
          messageId: otro.messageId,
          content: "Creator: ¿Qué hashtags uso?\nPresencia: Usa #Santiago.",
          embedding: vectorDe("hashtag"),
          // El modelo vigente del servicio: solo esos fragmentos cuentan.
          model: (service as unknown as { modelId: string }).modelId,
        }),
      );
      const antesDelOtro = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(memoryChunks),
      );
      expect(antesDelOtro.length).toBeGreaterThan(0);

      const borrados = await service.forgetAll(apagado);
      expect(borrados).toBe(1);
      expect(
        await dbService.runWithTenant(apagado, (tx) => tx.select().from(memoryChunks)),
      ).toEqual([]);
      const despuesDelOtro = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(memoryChunks),
      );
      expect(despuesDelOtro).toHaveLength(antesDelOtro.length);
    });

    // Un memory.index que ya estaba en cola al borrar (expira en 2 min) no
    // devuelve a la memoria lo que se dijo antes de borrar.
    it("después de borrar todo, un job en cola de antes no regresa el intercambio", async () => {
      const [prendido] = await dbService.db
        .insert(users)
        .values({ name: "Olvida", email: `olvida-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      const dueno = prendido!.id;
      try {
        // Con un minuto de margen: `forgottenAt` lo sella el reloj de Postgres
        // y estas fechas el de la máquina de pruebas (en la app, los dos son
        // el de la base).
        const viejo = await chatCon(dueno, "Mis marquesitas de cajeta", "Va.", Date.now() - 60_000);
        await service.forgetAll(dueno);
        await service.index({ userId: dueno, ...viejo }); // el job que estaba en cola
        expect(
          await dbService.runWithTenant(dueno, (tx) => tx.select().from(memoryChunks)),
        ).toEqual([]);
        // Lo que se dice después de borrar sí se recuerda.
        const nuevo = await chatCon(
          dueno,
          "Mis marquesitas de nutella",
          "Va.",
          Date.now() + 60_000,
        );
        await service.index({ userId: dueno, ...nuevo });
        expect(
          await dbService.runWithTenant(dueno, (tx) => tx.select().from(memoryChunks)),
        ).toHaveLength(1);
      } finally {
        await dbService.db.delete(users).where(eq(users.id, dueno));
      }
    });

    // Revisión de la fase: el embedding tarda, y un «Borrar todo» que llega
    // mientras tanto ganaba la carrera.
    it("un «Borrar todo» durante el embedding no deja el fragmento", async () => {
      const [prendido] = await dbService.db
        .insert(users)
        .values({ name: "Carrera", email: `carrera-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      const dueno = prendido!.id;
      try {
        const viejo = await chatCon(dueno, "Mis marquesitas", "Va.", Date.now() - 60_000);
        const lento = new MockEmbeddingModelV4({
          doEmbed: async ({ values }) => {
            await service.forgetAll(dueno); // llega mientras se calcula
            return { embeddings: values.map((v) => vectorDe(String(v))), warnings: [] };
          },
        });
        Object.assign(service, { resolve: () => lento });
        await service.index({ userId: dueno, ...viejo });
        expect(
          await dbService.runWithTenant(dueno, (tx) => tx.select().from(memoryChunks)),
        ).toEqual([]);
      } finally {
        Object.assign(service, { resolve: () => modelo });
        await dbService.db.delete(users).where(eq(users.id, dueno));
      }
    });

    // Revisión de la fase y del PR7: lo dicho con la memoria apagada sigue
    // fuera al volver a prenderla, aunque un reindexado lo vuelva a pedir; y
    // lo de ANTES de la pausa se puede seguir reindexando (un sello en el
    // usuario lo habría perdido al cambiar de modelo).
    it("lo dicho con la memoria apagada no se guarda ni reindexando; lo de antes sí", async () => {
      const { ProfileRepository } = await import("../profile/profile.repository.js");
      const perfiles = new ProfileRepository(dbService);
      const [prendido] = await dbService.db
        .insert(users)
        .values({ name: "Pausa", email: `pausa-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      const dueno = prendido!.id;
      const fragmentos = () =>
        dbService.runWithTenant(dueno, (tx) => tx.select().from(memoryChunks));
      try {
        // Antes de la pausa: su job falló (no hay fragmento todavía).
        const antes = await chatCon(dueno, "Mis lasañas", "Va.");

        await perfiles.update(dueno, { memoryEnabled: false });
        const enPausa = await chatCon(dueno, "Mis marquesitas", "Va.");
        await service.index({ userId: dueno, ...enPausa }); // el job de ese turno
        await perfiles.update(dueno, { memoryEnabled: true });

        // Un reindexado pide las dos otra vez.
        await service.index({ userId: dueno, ...enPausa });
        await service.index({ userId: dueno, ...antes });
        const guardados = await fragmentos();
        expect(guardados.map((f) => f.messageId)).toEqual([antes.messageId]);
        const [marcada] = await dbService.runWithTenant(dueno, (tx) =>
          tx
            .select({ saltada: messages.memorySkipped })
            .from(messages)
            .where(eq(messages.id, enPausa.messageId)),
        );
        expect(marcada?.saltada).toBe(true);
      } finally {
        await dbService.db.delete(users).where(eq(users.id, dueno));
      }
    });

    it("isEnabled lee la preferencia del usuario", async () => {
      expect(await service.isEnabled(apagado)).toBe(false);
      expect(await service.isEnabled(userId)).toBe(true);
    });
  });

  // F12.7 PR4: las carpetas con memoria «solo esta carpeta».
  describe("memoria de una carpeta (F12.7)", () => {
    let dueno: string;
    let folderService: FoldersServiceType;

    beforeAll(async () => {
      const { FoldersRepository } = await import("../folders/folders.repository.js");
      const { FoldersService } = await import("../folders/folders.service.js");
      // Sin voz propia en estas carpetas: el servicio de voz no se usa.
      folderService = new FoldersService(
        dbService,
        new FoldersRepository(),
        {} as never,
        {
          documentKeys: () => Promise.resolve([]),
          deleteObjects: () => Promise.resolve(),
        } as never,
      );
    });

    beforeEach(async () => {
      const [u] = await dbService.db
        .insert(users)
        .values({ name: "CM", email: `cm-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      dueno = u!.id;
    });

    afterEach(async () => {
      await dbService.db.delete(users).where(eq(users.id, dueno));
    });

    async function carpeta(memoryScope: "shared" | "folder"): Promise<string> {
      const [row] = await dbService.runWithTenant(dueno, (tx) =>
        tx
          .insert(folders)
          .values({ userId: dueno, name: `Carpeta ${memoryScope}`, memoryScope })
          .returning({ id: folders.id }),
      );
      return row!.id;
    }

    const mover = (chatId: string, folderId: string | null) =>
      dbService.runWithTenant(dueno, (tx) =>
        tx.update(chats).set({ folderId }).where(eq(chats.id, chatId)),
      );

    /** Un chat que habló de hashtags, ya indexado, en esa carpeta. */
    async function chatEn(folderId: string | null, hashtag: string, base = Date.now()) {
      const chat = await chatCon(dueno, "¿Qué hashtag uso?", `Usa ${hashtag}.`, base);
      await mover(chat.chatId, folderId);
      await service.index({ userId: dueno, ...chat });
      return chat;
    }

    /** Los hashtags que recuerda un chat, en orden alfabético. */
    async function recuerda(chatId: string): Promise<string[]> {
      const { resultados } = await service.search(dueno, chatId, "el hashtag que me dijiste");
      return resultados.map((r) => /#\w+/.exec(r.fragmento)![0]).sort();
    }

    it("aislada: adentro solo se ve lo de adentro, y afuera nada de ella", async () => {
      const [cafe, taller, compartida] = [
        await carpeta("folder"),
        await carpeta("folder"),
        await carpeta("shared"),
      ];
      const enCafe = await chatEn(cafe, "#Cafe");
      const enCafe2 = await chatEn(cafe, "#Cafe2");
      const enTaller = await chatEn(taller, "#Taller");
      const suelto = await chatEn(null, "#Suelto");
      const enCompartida = await chatEn(compartida, "#Compartida");

      expect(await recuerda(enCafe.chatId)).toEqual(["#Cafe2"]);
      expect(await recuerda(enCafe2.chatId)).toEqual(["#Cafe"]);
      expect(await recuerda(enTaller.chatId)).toEqual([]);
      // La compartida es como no tener carpeta, en los dos sentidos.
      expect(await recuerda(suelto.chatId)).toEqual(["#Compartida"]);
      expect(await recuerda(enCompartida.chatId)).toEqual(["#Suelto"]);
    });

    it("el interruptor y mover un chat surten efecto sin reindexar", async () => {
      const cafe = await carpeta("shared");
      const enCafe = await chatEn(cafe, "#Cafe");
      const suelto = await chatEn(null, "#Suelto");
      expect(await recuerda(suelto.chatId)).toEqual(["#Cafe"]);

      await folderService.updateFolder(dueno, cafe, { memoryScope: "folder" });
      expect(await recuerda(suelto.chatId)).toEqual([]);
      expect(await recuerda(enCafe.chatId)).toEqual([]);

      // Sacarlo lleva su memoria con él, también lo que se dijo adentro.
      await mover(enCafe.chatId, null);
      expect(await recuerda(suelto.chatId)).toEqual(["#Cafe"]);
      // Y meter otro lo esconde de los de afuera.
      await mover(suelto.chatId, cafe);
      expect(await recuerda(enCafe.chatId)).toEqual([]);

      await folderService.updateFolder(dueno, cafe, { memoryScope: "shared" });
      expect(await recuerda(enCafe.chatId)).toEqual(["#Suelto"]);
    });

    it("en una aislada, la parte resumida del mismo chat se sigue encontrando", async () => {
      const cafe = await carpeta("folder");
      const viejo = await chatEn(cafe, "#Viejo", Date.now() - 3_600_000);
      const [frontera] = await dbService.runWithTenant(dueno, (tx) =>
        tx
          .insert(messages)
          .values({
            chatId: viejo.chatId,
            userId: dueno,
            role: "user",
            parts: [{ type: "text", text: "Sigamos" }],
          })
          .returning({ id: messages.id }),
      );
      const r = await service.search(
        dueno,
        viejo.chatId,
        "el hashtag que me dijiste",
        undefined,
        frontera!.id,
      );
      expect(r.resultados).toMatchObject([{ mismoChat: true }]);
    });

    it("eliminar una aislada olvida lo suyo, también lo archivado y al reindexar", async () => {
      const cafe = await carpeta("folder");
      const enCafe = await chatEn(cafe, "#Cafe");
      const archivado = await chatEn(cafe, "#Archivado");
      await dbService.runWithTenant(dueno, (tx) =>
        tx.update(chats).set({ archivedAt: new Date() }).where(eq(chats.id, archivado.chatId)),
      );
      const suelto = await chatEn(null, "#Suelto");

      // Sin decir qué hacer con la memoria: lo aislado no se abre.
      await folderService.deleteFolder(dueno, cafe);
      await service.index({ userId: dueno, ...enCafe });
      await service.index({ userId: dueno, ...archivado });
      expect(await recuerda(suelto.chatId)).toEqual([]);
      // Los chats siguen, y desde ahora recuerdan como cualquier otro.
      expect(await recuerda(enCafe.chatId)).toEqual(["#Suelto"]);
    });

    it("eliminar una aislada compartiendo, o una compartida sin pedirlo, no olvida nada", async () => {
      const suelto = await chatEn(null, "#Suelto");
      const cafe = await carpeta("folder");
      await chatEn(cafe, "#Cafe");
      await folderService.deleteFolder(dueno, cafe, "share");
      expect(await recuerda(suelto.chatId)).toEqual(["#Cafe"]);

      const compartida = await carpeta("shared");
      await chatEn(compartida, "#Compartida");
      await folderService.deleteFolder(dueno, compartida);
      expect(await recuerda(suelto.chatId)).toEqual(["#Cafe", "#Compartida"]);
    });

    // Revisión del PR4: el modal la vio aislada y el creator confirmó olvidar,
    // pero otra pestaña ya la había vuelto compartida.
    it("pedir que se olvide se cumple aunque ya sea compartida", async () => {
      const suelto = await chatEn(null, "#Suelto");
      const compartida = await carpeta("shared");
      await chatEn(compartida, "#Compartida");
      await folderService.deleteFolder(dueno, compartida, "forget");
      expect(await recuerda(suelto.chatId)).toEqual([]);
    });

    it("eliminarla durante el embedding no deja el fragmento", async () => {
      const cafe = await carpeta("folder");
      const chat = await chatCon(dueno, "¿Qué hashtag uso?", "Usa #Cafe.");
      await mover(chat.chatId, cafe);
      const lento = new MockEmbeddingModelV4({
        doEmbed: async ({ values }) => {
          await folderService.deleteFolder(dueno, cafe);
          return { embeddings: values.map((v) => vectorDe(String(v))), warnings: [] };
        },
      });
      Object.assign(service, { resolve: () => lento });
      try {
        await service.index({ userId: dueno, ...chat });
      } finally {
        Object.assign(service, { resolve: () => modelo });
      }
      expect(await dbService.runWithTenant(dueno, (tx) => tx.select().from(memoryChunks))).toEqual(
        [],
      );
    });
  });
});
