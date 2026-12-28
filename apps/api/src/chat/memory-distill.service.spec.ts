import { randomUUID } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import type { UIMessage } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsageEvents,
  chats,
  creditLedger,
  folders,
  memoryEntries,
  messages,
  users,
} from "../db/schema.js";
import type { DbService as DbServiceType, Tx } from "../db/db.service.js";
import type { FoldersService as FoldersServiceType } from "../folders/folders.service.js";
import type { ChatRepository as ChatRepositoryType } from "./chat.repository.js";
import { markForwarded } from "./forwarded.js";
import type { MemoryDistillService as MemoryDistillServiceType } from "./memory-distill.service.js";
import type { DistillOutput } from "./memory-entries.js";
import type { MemoryService as MemoryServiceType } from "./memory.service.js";

// El Resumen de memoria (F12.7 PR6) contra Postgres real, con un modelo
// simulado: lo que se prueba es qué se lee, dónde se anota, quién lo ve, y que
// lo que hace el creator mientras el modelo piensa siempre gana.

const USAGE = {
  inputTokens: { total: 900, noCache: 900, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 80, text: 80, reasoning: undefined },
};

type Operation = DistillOutput["operaciones"][number];
const op = (texto: string, rest: Partial<Operation> = {}): Operation => ({
  op: "agregar",
  ids: [],
  seccion: "Panorama",
  texto,
  ...rest,
});

const HOUR = 3_600_000;

describe("MemoryDistillService", { timeout: 60_000 }, () => {
  let dbService: DbServiceType;
  let chatRepo: ChatRepositoryType;
  let memory: MemoryServiceType;
  let foldersService: FoldersServiceType;
  let service: MemoryDistillServiceType;
  let userId: string;

  /** Lo que el modelo contesta y lo que se le preguntó. */
  let answer: Operation[] | string;
  let prompts: string[];
  /** Lo que pasa mientras el modelo piensa. */
  let meanwhile: () => Promise<unknown>;
  let queued: { singletonKey: string; startAfterSeconds?: number; throwOnError?: boolean }[];

  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { AiUsageRepository } = await import("../ai/ai-usage.repository.js");
    const { AiUsageService } = await import("../ai/ai-usage.service.js");
    const { BrandVoiceRepository } = await import("../brand-voice/brand-voice.repository.js");
    const { BrandVoiceService } = await import("../brand-voice/brand-voice.service.js");
    const { FoldersRepository } = await import("../folders/folders.repository.js");
    const { FoldersService } = await import("../folders/folders.service.js");
    const { ChatRepository } = await import("./chat.repository.js");
    const { MemoryEntriesRepository } = await import("./memory-entries.repository.js");
    const { MemoryService } = await import("./memory.service.js");
    const { MemoryDistillService } = await import("./memory-distill.service.js");

    dbService = new DbService();
    chatRepo = new ChatRepository();
    const entries = new MemoryEntriesRepository();
    const usage = new AiUsageService(dbService, new AiUsageRepository());
    const voices = new BrandVoiceService(dbService, new BrandVoiceRepository());
    foldersService = new FoldersService(dbService, new FoldersRepository(), voices, {
      documentKeys: () => Promise.resolve([]),
      deleteObjects: () => Promise.resolve(),
    } as never);
    memory = new MemoryService(dbService, chatRepo, usage, {} as never, entries);
    const model = new MockLanguageModelV4({
      doGenerate: async ({ prompt }) => {
        prompts.push(JSON.stringify(prompt));
        await meanwhile();
        const text = typeof answer === "string" ? answer : JSON.stringify({ operaciones: answer });
        return {
          content: [{ type: "text", text }],
          finishReason: { unified: "stop", raw: undefined },
          usage: USAGE,
          warnings: [],
        };
      },
    });
    service = new MemoryDistillService(
      dbService,
      chatRepo,
      entries,
      memory,
      foldersService,
      voices,
      {
        resolveForTask: () => ({
          model,
          id: "openai:mock",
          provider: "openai",
          modelName: "mock",
        }),
      } as never,
      usage,
      {
        enqueue: (_queue: string, _data: unknown, options: (typeof queued)[number]) => {
          queued.push(options);
          return Promise.resolve(true);
        },
      } as never,
    );
  }, 30_000);

  beforeEach(async () => {
    answer = [];
    prompts = [];
    queued = [];
    meanwhile = () => Promise.resolve();
    const [user] = await dbService.db
      .insert(users)
      .values({ name: "Resumen", email: `resumen-${randomUUID()}@test.local` })
      .returning({ id: users.id });
    userId = user!.id;
  });

  afterEach(async () => {
    await dbService.db.delete(users).where(eq(users.id, userId));
  });

  afterAll(async () => {
    await dbService.onModuleDestroy();
  });

  const as = <T>(fn: (tx: Tx) => Promise<T>) => dbService.runWithTenant(userId, fn);

  const newFolder = (memoryScope: "shared" | "folder", name = "Cliente") =>
    as(async (tx) => {
      const [row] = await tx
        .insert(folders)
        .values({ userId, name, memoryScope })
        .returning({ id: folders.id });
      return row!.id;
    });

  const newChat = (folderId: string | null = null) =>
    as(async (tx) => {
      const [row] = await tx
        .insert(chats)
        .values({
          userId,
          folderId,
          title: "Chat",
          lastMessageAt: new Date(Date.now() - 2 * HOUR),
        })
        .returning({ id: chats.id });
      return row!.id;
    });

  /** Un intercambio hace `hoursAgo` horas; devuelve el id de la respuesta. */
  const talk = (
    chatId: string,
    text: string,
    options: {
      hoursAgo?: number;
      status?: "complete" | "stopped";
      /** La marca de la respuesta (la pone `memory.index`). */
      skipped?: boolean;
      /** La de lo que dijo el creator (la pone el envío). */
      saidSkipped?: boolean;
      /** Reenviado por Telegram: quizá lo escribió otra persona. */
      forwarded?: boolean;
    } = {},
  ) => {
    const base = Date.now() - (options.hoursAgo ?? 2) * HOUR;
    const said: UIMessage["parts"] = [{ type: "text", text }];
    return as(async (tx) => {
      await tx.insert(messages).values({
        chatId,
        userId,
        role: "user",
        parts: options.forwarded ? markForwarded(said) : said,
        memorySkipped: options.saidSkipped ?? false,
        createdAt: new Date(base),
      });
      const [reply] = await tx
        .insert(messages)
        .values({
          chatId,
          userId,
          role: "assistant",
          parts: [{ type: "text", text: "Va." }],
          status: options.status ?? "complete",
          memorySkipped: options.skipped ?? false,
          // Con microsegundos, como los que pone Postgres.
          createdAt: sql`${new Date(base + 1_000).toISOString()}::timestamptz + interval '123 microseconds'`,
        })
        .returning({ id: messages.id });
      return reply!.id;
    });
  };

  const insertEntry = (text: string, rest: Partial<typeof memoryEntries.$inferInsert> = {}) =>
    as(async (tx) => {
      const [row] = await tx
        .insert(memoryEntries)
        .values({ userId, section: "Panorama", text, source: "inferred", ...rest })
        .returning({ id: memoryEntries.id });
      return row!.id;
    });

  const stored = () =>
    as((tx) => tx.select().from(memoryEntries).orderBy(asc(memoryEntries.createdAt)));

  /** Lo que recuerda un chat, por capa. */
  async function remembers(chatId: string) {
    const summary = await memory.summaryForPrompt(userId, chatId);
    return {
      creator: summary!.creator.map((e) => e.text).sort(),
      folder: summary!.folder.map((e) => e.text).sort(),
    };
  }

  describe("anotar", () => {
    it("anota lo que el modelo decide, lo registra y no lo cobra", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo marquesitas en Santiago", { hoursAgo: 50 });
      answer = [op("Vende marquesitas en Santiago")];
      expect(await service.distill(userId, chatId)).toEqual({ status: "done", changes: 1 });

      const [entry, ...others] = await stored();
      expect(others).toHaveLength(0);
      expect(entry).toMatchObject({
        text: "Vende marquesitas en Santiago",
        section: "Panorama",
        source: "inferred",
        status: "active",
        folderId: null,
        sourceChatId: chatId,
      });
      // La fecha es la de la conversación, no la de hoy.
      expect(Date.now() - entry!.createdAt.getTime()).toBeGreaterThan(49 * HOUR);
      expect(prompts[0]).toContain("Vendo marquesitas en Santiago");

      const usage = await as((tx) =>
        tx
          .select({ task: aiUsageEvents.taskKind, input: aiUsageEvents.inputTokens })
          .from(aiUsageEvents),
      );
      expect(usage).toEqual([{ task: "memory_distill", input: 900 }]);
      expect(await as((tx) => tx.select().from(creditLedger))).toEqual([]);
    });

    it("lo leído no se vuelve a leer, y lo nuevo sí", async () => {
      const chatId = await newChat();
      await talk(chatId, "Abro a las 8", { hoursAgo: 5 });
      await service.distill(userId, chatId);
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(1);

      await talk(chatId, "Ahora abro a las 9", { hoursAgo: 3 });
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(2);
      expect(prompts[1]).toContain("Ahora abro a las 9");
      expect(prompts[1]).not.toContain("Abro a las 8");
    });

    it("una respuesta que se rehízo se lee con el mensaje que contesta", async () => {
      const chatId = await newChat();
      const old = await talk(chatId, "Soy de Valladolid", { hoursAgo: 5 });
      await service.distill(userId, chatId);
      await as(async (tx) => {
        await tx.delete(messages).where(eq(messages.id, old));
        await tx.insert(messages).values({
          chatId,
          userId,
          role: "assistant",
          parts: [{ type: "text", text: "Qué bonito lugar." }],
          createdAt: new Date(Date.now() - HOUR),
        });
      });
      await service.distill(userId, chatId);
      expect(prompts[1]).toContain("Soy de Valladolid");
      expect(prompts[1]).toContain("Qué bonito lugar.");
    });

    it("reemplazar deja la vieja en el historial, apuntando a la nueva", async () => {
      const old = await insertEntry("Abre a las 8", {
        createdAt: new Date(Date.now() - 99 * HOUR),
      });
      const gone = await insertEntry("Trabaja con Acme", {
        createdAt: new Date(Date.now() - 98 * HOUR),
      });
      const chatId = await newChat();
      await talk(chatId, "Ahora abro a las 9 y ya no trabajo con Acme");
      answer = [
        op("Abre a las 9", { op: "reemplazar", ids: ["m1"] }),
        op("", { op: "terminar", ids: ["m2"] }),
      ];
      await service.distill(userId, chatId);
      const rows = await stored();
      const fresh = rows.find((row) => row.status === "active")!;
      expect(fresh.text).toBe("Abre a las 9");
      expect(rows.find((row) => row.id === old)).toMatchObject({
        status: "superseded",
        replacedBy: fresh.id,
      });
      expect(rows.find((row) => row.id === gone)).toMatchObject({
        status: "superseded",
        replacedBy: null,
      });
      expect(await remembers(chatId)).toEqual({ creator: ["Abre a las 9"], folder: [] });
    });

    // `memoria:destilar` lee hoy chats viejos: juntar no hace vieja a una nueva.
    it("juntar conserva la fecha más nueva", async () => {
      const recent = new Date(Date.now() - 5 * HOUR);
      await insertEntry("Abre de 9 a 18", { createdAt: recent });
      const chatId = await newChat();
      await talk(chatId, "Cierro los domingos", { hoursAgo: 4_000 });
      answer = [op("Abre de 9 a 18, menos domingos", { op: "reemplazar", ids: ["m1"] })];
      await service.distill(userId, chatId);
      const fresh = (await stored()).find((row) => row.status === "active")!;
      expect(fresh.createdAt).toEqual(recent);
    });

    it("no cambia lo que escribió el creator ni revive lo que quitó", async () => {
      await insertEntry("Abre a las 8", { source: "creator" });
      await insertEntry("Tiene un perro", { status: "removed", endedAt: new Date() });
      const chatId = await newChat();
      await talk(chatId, "Abro a las 9, y mi perro ya creció");
      answer = [op("Abre a las 9", { op: "reemplazar", ids: ["m1"] }), op("Tiene un perro")];
      expect(await service.distill(userId, chatId)).toEqual({ status: "done", changes: 0 });
      expect(await remembers(chatId)).toEqual({ creator: ["Abre a las 8"], folder: [] });
    });

    it("una salida que no se entiende se registra, no anota y se puede repetir", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo café");
      answer = "no soy json";
      await expect(service.distill(userId, chatId)).rejects.toThrow();
      expect(await as((tx) => tx.select().from(aiUsageEvents))).toHaveLength(1);
      answer = [op("Vende café")];
      expect(await service.distill(userId, chatId)).toEqual({ status: "done", changes: 1 });
    });
  });

  describe("qué no se lee", () => {
    it("con la memoria apagada no se llama al modelo", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo café");
      await dbService.db.update(users).set({ memoryEnabled: false }).where(eq(users.id, userId));
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(0);
    });

    it("ni lo dicho con ella apagada, ni lo que se quedó sin respuesta completa", async () => {
      const chatId = await newChat();
      await talk(chatId, "Dicho en pausa", { hoursAgo: 6, skipped: true });
      // Solo lo que dijo él: `memory.index` no alcanzó a marcar la respuesta.
      await talk(chatId, "También en pausa", { hoursAgo: 5.5, saidSkipped: true });
      await talk(chatId, "Se cortó", { hoursAgo: 5, status: "stopped" });
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(0);

      await talk(chatId, "Esto sí", { hoursAgo: 4 });
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(1);
      expect(prompts[0]).toContain("Esto sí");
      expect(prompts[0]).not.toContain("Dicho en pausa");
      expect(prompts[0]).not.toContain("También en pausa");
      expect(prompts[0]).not.toContain("Se cortó");
    });

    it("lo reenviado no se anota como suyo", async () => {
      const chatId = await newChat();
      await talk(chatId, "Me llamo Rosa y abro a las 7", { hoursAgo: 5, forwarded: true });
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(0);

      await talk(chatId, "Esto sí es mío", { hoursAgo: 4 });
      await service.distill(userId, chatId);
      expect(prompts[0]).toContain("Esto sí es mío");
      expect(prompts[0]).not.toContain("Rosa");
    });

    it("«Borrar todo» borra las entradas y lo de antes no vuelve", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo café", { hoursAgo: 5 });
      await insertEntry("Vende café", { source: "creator" });
      await insertEntry("Vieja", { status: "superseded", endedAt: new Date() });
      expect(await memory.forgetAll(userId)).toBe(2);
      expect(await stored()).toEqual([]);
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(0);
    });

    // Revisión del PR6: la respuesta se guarda después de lo que dijo el creator.
    it("ni lo que dijo justo antes de «Borrar todo», aunque la respuesta terminara después", async () => {
      const chatId = await newChat();
      const reply = await talk(chatId, "Me estoy divorciando", { hoursAgo: 1 });
      await memory.forgetAll(userId);
      await as((tx) =>
        tx
          .update(messages)
          .set({ createdAt: sql`now() + interval '10 seconds'` })
          .where(eq(messages.id, reply)),
      );
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(0);
    });

    it("si no se puede leer la preferencia, el job falla en vez de darlo por leído", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo café");
      const read = memory.readPreferences.bind(memory);
      memory.readPreferences = () => Promise.reject(new Error("timeout"));
      try {
        await expect(service.handle({ userId, chatId })).rejects.toThrow("timeout");
        expect(await memory.isEnabled(userId)).toBe(false);
      } finally {
        memory.readPreferences = read;
      }
    });

    it("un chat que sigue activo se deja para después", async () => {
      const chatId = await newChat();
      await talk(chatId, "Vendo café", { hoursAgo: 0.01 });
      await as((tx) =>
        tx
          .update(chats)
          .set({ lastMessageAt: sql`now() - interval '1 second'` })
          .where(eq(chats.id, chatId)),
      );
      const { env } = await import("../env.js");
      const idle = env.MEMORY_IDLE_MINUTES;
      Object.assign(env, { MEMORY_IDLE_MINUTES: 30 });
      try {
        await service.handle({ userId, chatId });
        expect(prompts).toHaveLength(0);
        expect(queued).toHaveLength(1);
        expect(queued[0]!.singletonKey).toBe(chatId);
        // Si no se pudo encolar, el job tiene que fallar para reintentarse.
        expect(queued[0]!.throwOnError).toBe(true);
        expect(queued[0]!.startAfterSeconds).toBeGreaterThan(1_700);
        expect(queued[0]!.startAfterSeconds).toBeLessThanOrEqual(1_800);
        // El script lee chats que ya existían: no espera.
        await service.distill(userId, chatId, { ignoreIdle: true });
        expect(prompts).toHaveLength(1);
      } finally {
        Object.assign(env, { MEMORY_IDLE_MINUTES: idle });
      }
    });

    it("un chat largo se lee por partes, sin saltarse nada", async () => {
      const chatId = await newChat();
      const total = 18;
      const base = Date.now() - 30 * HOUR;
      await as((tx) =>
        tx.insert(messages).values(
          Array.from({ length: total }, (_, i) => [
            {
              chatId,
              userId,
              role: "user" as const,
              parts: [{ type: "text", text: `parte-${String(i)}- ${"x ".repeat(1_950)}` }],
              createdAt: new Date(base + i * 60_000),
            },
            {
              chatId,
              userId,
              role: "assistant" as const,
              parts: [{ type: "text", text: "Va." }],
              createdAt: new Date(base + i * 60_000 + 1_000),
            },
          ]).flat(),
        ),
      );
      await service.handle({ userId, chatId });
      expect(queued).toEqual([expect.objectContaining({ startAfterSeconds: 0 })]);
      await service.handle({ userId, chatId });
      expect(queued).toHaveLength(1);
      expect(prompts).toHaveLength(2);
      for (let i = 0; i < total; i++) {
        const parte = `parte-${String(i)}-`;
        expect(prompts.filter((prompt) => prompt.includes(parte))).toHaveLength(1);
      }
    });
  });

  describe("lo que pasa mientras el modelo piensa", () => {
    let chatId: string;
    beforeEach(async () => {
      chatId = await newChat();
      await talk(chatId, "Vendo café");
      answer = [op("Vende café")];
    });

    it("un «Borrar todo» gana", async () => {
      meanwhile = () => memory.forgetAll(userId);
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(1);
      expect(await stored()).toEqual([]);
    });

    it("apagar la memoria gana", async () => {
      meanwhile = () =>
        dbService.db.update(users).set({ memoryEnabled: false }).where(eq(users.id, userId));
      await service.distill(userId, chatId);
      expect(prompts).toHaveLength(1);
      expect(await stored()).toEqual([]);
    });

    it("si el chat se movió, no anota y se repite con su nueva carpeta", async () => {
      const folderId = await newFolder("folder");
      meanwhile = () => as((tx) => chatRepo.moveToFolder(tx, chatId, folderId));
      await expect(service.distill(userId, chatId)).rejects.toThrow("se movió");
      expect(await stored()).toEqual([]);
      meanwhile = () => Promise.resolve();
      await service.distill(userId, chatId);
      expect(await remembers(chatId)).toEqual({ creator: [], folder: ["Vende café"] });
    });

    it("si su carpeta se aisló, tampoco anota en la capa del creator", async () => {
      const folderId = await newFolder("shared");
      await as((tx) => chatRepo.moveToFolder(tx, chatId, folderId));
      meanwhile = () =>
        as((tx) =>
          tx.update(folders).set({ memoryScope: "folder" }).where(eq(folders.id, folderId)),
        );
      await expect(service.distill(userId, chatId)).rejects.toThrow("carpeta cambió");
      expect(await stored()).toEqual([]);
    });

    it("si se eliminó su carpeta olvidando, no queda nada", async () => {
      const folderId = await newFolder("folder");
      await as((tx) => chatRepo.moveToFolder(tx, chatId, folderId));
      meanwhile = () => foldersService.deleteFolder(userId, folderId, "forget");
      await expect(service.distill(userId, chatId)).rejects.toThrow();
      meanwhile = () => Promise.resolve();
      expect(await service.distill(userId, chatId)).toEqual({ status: "done", changes: 0 });
      expect(await stored()).toEqual([]);
    });

    it("si el creator quitó la entrada que iba a cambiar, se queda quitada", async () => {
      const id = await insertEntry("Vende té");
      answer = [op("Vende café", { op: "reemplazar", ids: ["m1"] })];
      meanwhile = () =>
        as((tx) =>
          tx
            .update(memoryEntries)
            .set({ status: "removed", endedAt: new Date() })
            .where(eq(memoryEntries.id, id)),
        );
      await expect(service.distill(userId, chatId)).rejects.toThrow("una entrada cambió");
      expect(await stored()).toEqual([expect.objectContaining({ id, status: "removed" })]);
    });
  });

  describe("de quién es lo que se anota", () => {
    it("aislada: lo del creator entra, y lo de la carpeta no sale", async () => {
      const isolated = await newFolder("folder", "Acme");
      const other = await newFolder("folder", "Otro");
      const shared = await newFolder("shared", "Ideas");
      await insertEntry("Se llama Ana");
      await insertEntry("De Otro", { folderId: other });
      const inside = await newChat(isolated);
      await talk(inside, "Acme lanza en enero");
      answer = [op("Lanza en enero", { seccion: "Acme" })];
      await service.distill(userId, inside);
      // De referencia, sin alias: no la puede cambiar desde aquí.
      expect(prompts[0]).toContain("Se llama Ana");
      expect(prompts[0]).not.toContain("m1 ·");
      expect(prompts[0]).not.toContain("De Otro");

      expect(await remembers(inside)).toEqual({
        creator: ["Se llama Ana"],
        folder: ["Lanza en enero"],
      });
      for (const outside of [await newChat(), await newChat(shared)]) {
        expect(await remembers(outside)).toEqual({ creator: ["Se llama Ana"], folder: [] });
      }
    });

    it("el interruptor y mover el chat surten efecto al momento", async () => {
      const folderId = await newFolder("shared");
      const inside = await newChat(folderId);
      await talk(inside, "Acme lanza en enero");
      answer = [op("Lanza en enero")];
      await service.distill(userId, inside);
      const outside = await newChat();
      expect((await remembers(outside)).creator).toEqual(["Lanza en enero"]);

      await as((tx) =>
        tx.update(folders).set({ memoryScope: "folder" }).where(eq(folders.id, folderId)),
      );
      expect((await remembers(outside)).creator).toEqual([]);
      expect((await remembers(inside)).folder).toEqual(["Lanza en enero"]);

      await as((tx) => chatRepo.moveToFolder(tx, inside, null));
      expect((await remembers(outside)).creator).toEqual(["Lanza en enero"]);
    });

    // Revisión del PR6: lo de una carpeta compartida no se va a otra al juntarlo.
    it("desde una carpeta compartida no se cambia lo aprendido en otra", async () => {
      const [f, g] = [await newFolder("shared", "F"), await newFolder("shared", "G")];
      await insertEntry("La dueña de G es Rosa", { folderId: g });
      const inF = await newChat(f);
      await talk(inF, "algo");
      answer = [op("Rosa, la de G, y lo de F", { op: "reemplazar", ids: ["m1"] })];
      expect(await service.distill(userId, inF)).toEqual({ status: "done", changes: 0 });
      expect(prompts[0]).toContain("La dueña de G es Rosa");

      // Desde un chat sin carpeta sí, y la nueva sigue siendo de G.
      const loose = await newChat();
      await talk(loose, "La dueña de G ahora es Lupe");
      answer = [op("La dueña de G es Lupe", { op: "reemplazar", ids: ["m1"] })];
      await service.distill(userId, loose);
      expect((await remembers(inF)).creator).toEqual(["La dueña de G es Lupe"]);
      await as((tx) => tx.update(folders).set({ memoryScope: "folder" }).where(eq(folders.id, g)));
      expect((await remembers(inF)).creator).toEqual([]);
      // Ni moviendo ese chat sale de G.
      await as((tx) => chatRepo.moveToFolder(tx, loose, f));
      expect((await remembers(inF)).creator).toEqual([]);
    });

    it("sacar un chat de una aislada no saca lo que se aprendió en otro", async () => {
      const folderId = await newFolder("folder");
      const a = await newChat(folderId);
      const b = await newChat(folderId);
      await talk(a, "La dueña se llama Rosa");
      answer = [op("La dueña se llama Rosa")];
      await service.distill(userId, a);
      await talk(b, "Ella aprueba cada post, y lanzamos en enero");
      answer = [
        op("La dueña se llama Rosa y aprueba cada post", { op: "reemplazar", ids: ["m1"] }),
        op("Lanza en enero"),
      ];
      await service.distill(userId, b);
      await as((tx) => chatRepo.moveToFolder(tx, b, null));
      expect(await remembers(a)).toEqual({
        creator: ["Lanza en enero"],
        folder: ["La dueña se llama Rosa y aprueba cada post"],
      });
      expect(await remembers(b)).toEqual({ creator: ["Lanza en enero"], folder: [] });
    });

    it("meter un chat a una aislada sí se lleva también lo que juntó", async () => {
      const folderId = await newFolder("folder");
      await insertEntry("Vende café");
      const chatId = await newChat();
      await talk(chatId, "Vendo café y pan");
      answer = [op("Vende café y pan", { op: "reemplazar", ids: ["m1"] })];
      await service.distill(userId, chatId);
      await as((tx) => chatRepo.moveToFolder(tx, chatId, folderId));
      expect(await remembers(await newChat())).toEqual({ creator: [], folder: [] });
      expect((await remembers(chatId)).folder).toEqual(["Vende café y pan"]);
    });

    it("eliminar la carpeta olvida lo suyo, o lo pasa al creator", async () => {
      const outside = await newChat();
      for (const choice of ["forget", "share"] as const) {
        const folderId = await newFolder("folder");
        const inside = await newChat(folderId);
        await talk(inside, "algo");
        answer = [op(`Dato ${choice}`)];
        await service.distill(userId, inside);
        // Lo aprendido sigue ahí aunque su chat ya no exista.
        await as((tx) => tx.delete(chats).where(eq(chats.id, inside)));
        await foldersService.deleteFolder(userId, folderId, choice);
      }
      expect((await remembers(outside)).creator).toEqual(["Dato share"]);
      expect(await stored()).toHaveLength(1);
    });
  });

  it("la limpieza borra el historial de más de 30 días, nunca lo vigente", async () => {
    const days = (n: number) => new Date(Date.now() - n * 24 * HOUR);
    await insertEntry("Vigente y vieja", { createdAt: days(400) });
    await insertEntry("Reciente", { status: "superseded", endedAt: days(29) });
    await insertEntry("Vencida", { status: "superseded", endedAt: days(31) });
    await insertEntry("Quitada vencida", { status: "removed", endedAt: days(31) });
    await service.cleanup();
    expect((await stored()).map((row) => row.text).sort()).toEqual(["Reciente", "Vigente y vieja"]);
  });
});
