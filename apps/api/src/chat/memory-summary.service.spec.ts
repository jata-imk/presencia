import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { MockLanguageModelV4 } from "ai/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MEMORY_QUESTIONS_PER_DAY } from "@presencia/shared";
import {
  aiUsageEvents,
  brandVoices,
  chats,
  creditLedger,
  folders,
  memoryEntries,
  memorySummaries,
  users,
} from "../db/schema.js";
import type { DbService as DbServiceType, Tx } from "../db/db.service.js";
import type { FoldersService as FoldersServiceType } from "../folders/folders.service.js";
import type { AskOutput } from "./memory-ask.js";
import type { MemorySummaryService as MemorySummaryServiceType } from "./memory-summary.service.js";

// La pantalla del Resumen de memoria (F12.7 PR7) contra Postgres real, con un
// modelo simulado: qué se ve en cada pantalla, qué queda al editar, quitar y
// restaurar, y que lo que cambia mientras el modelo piensa manda.

const USAGE = {
  inputTokens: { total: 700, noCache: 700, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 60, text: 60, reasoning: undefined },
};

type Operation = AskOutput["operaciones"][number];
const op = (texto: string, rest: Partial<Operation> = {}): Operation => ({
  op: "agregar",
  ids: [],
  seccion: "Panorama",
  texto,
  ...rest,
});

/** Redactar lee `<notas>`; «Pregunta o actualiza», `<mensaje>`. */
const writing = (prompt: unknown) => JSON.stringify(prompt).includes("</notas>");

describe("MemorySummaryService", { timeout: 60_000 }, () => {
  let dbService: DbServiceType;
  let foldersService: FoldersServiceType;
  let service: MemorySummaryServiceType;
  let userId: string;
  let answer: AskOutput | Error;
  /** Lo que escribe el modelo cuando redacta. */
  let prose: string;
  let finish: "stop" | "length";
  let prompts: string[];
  let meanwhile: () => Promise<unknown>;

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
    const { MemorySummaryService } = await import("./memory-summary.service.js");

    dbService = new DbService();
    const usageRepo = new AiUsageRepository();
    const voices = new BrandVoiceService(dbService, new BrandVoiceRepository());
    foldersService = new FoldersService(dbService, new FoldersRepository(), voices, {
      documentKeys: () => Promise.resolve([]),
      deleteObjects: () => Promise.resolve(),
    } as never);
    const model = new MockLanguageModelV4({
      doGenerate: async ({ prompt }) => {
        prompts.push(JSON.stringify(prompt));
        await meanwhile();
        if (answer instanceof Error) throw answer;
        return {
          content: [{ type: "text", text: writing(prompt) ? prose : JSON.stringify(answer) }],
          finishReason: { unified: finish, raw: undefined },
          usage: USAGE,
          warnings: [],
        };
      },
    });
    service = new MemorySummaryService(
      dbService,
      new ChatRepository(),
      new MemoryEntriesRepository(),
      foldersService,
      voices,
      {
        resolveForTask: () => ({ model, id: "openai:mock", provider: "openai", modelName: "mock" }),
      } as never,
      new AiUsageService(dbService, usageRepo),
      usageRepo,
    );
  }, 30_000);

  beforeEach(async () => {
    answer = { respuesta: "Listo.", operaciones: [] };
    prose = "## Panorama\nEres de Mérida.";
    finish = "stop";
    prompts = [];
    meanwhile = () => Promise.resolve();
    const [user] = await dbService.db
      .insert(users)
      .values({ name: "Pantalla", email: `pantalla-${randomUUID()}@test.local` })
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

  const newFolder = (memoryScope: "shared" | "folder") =>
    as(async (tx) => {
      const [row] = await tx
        .insert(folders)
        .values({ userId, name: "Café", memoryScope })
        .returning({ id: folders.id });
      return row!.id;
    });

  const newChat = (folderId: string | null = null) =>
    as(async (tx) => {
      const [row] = await tx
        .insert(chats)
        .values({ userId, folderId, title: "Precios" })
        .returning({ id: chats.id });
      return row!.id;
    });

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
  const texts = async (folderId: string | null = null) =>
    (await service.summary(userId, folderId)).entries.map((entry) => entry.text);
  const setMemory = (memoryEnabled: boolean) =>
    dbService.db.update(users).set({ memoryEnabled }).where(eq(users.id, userId));

  describe("qué se ve", () => {
    it("lo del creator y lo de una carpeta aislada van en pantallas distintas", async () => {
      const shared = await newFolder("shared");
      const isolated = await newFolder("folder");
      await insertEntry("Le gusta el café", { section: "Personal" });
      await insertEntry("Vive en Mérida");
      await insertEntry("De la compartida", { folderId: shared, section: "Panadería" });
      await insertEntry("La dueña es Rosa", { folderId: isolated });

      // Quién es, sus negocios y lo personal.
      expect(await texts()).toEqual(["Vive en Mérida", "De la compartida", "Le gusta el café"]);
      expect(await texts(isolated)).toEqual(["La dueña es Rosa"]);
      await expect(service.summary(userId, shared)).rejects.toThrow(/memoria propia/);
      await expect(service.summary(userId, randomUUID())).rejects.toThrow(/memoria propia/);
    });

    it("dice cuándo cambió por última vez, también si lo último fue quitar", async () => {
      expect((await service.summary(userId, null)).updatedAt).toBeNull();
      const endedAt = new Date(Date.now() - 60_000);
      const notedAt = new Date(Date.now() - 3_600_000);
      await insertEntry("Vive en Mérida", { notedAt });
      await insertEntry("Está a dieta", { notedAt, status: "removed", endedAt });
      expect((await service.summary(userId, null)).updatedAt).toBe(endedAt.toISOString());
    });
  });

  describe("editar, quitar y restaurar", () => {
    it("editar deja la vieja en el historial y conserva de dónde salió", async () => {
      const folderId = await newFolder("folder");
      const chatId = await newChat(folderId);
      const old = await insertEntry("Abre a las 8", {
        folderId,
        sourceChatId: chatId,
        mixedSources: true,
        section: "Café",
      });
      const { id } = await service.edit(userId, old, "Abre a las 9");
      const rows = await stored();
      expect(rows.find((row) => row.id === id)).toMatchObject({
        text: "Abre a las 9",
        source: "creator",
        section: "Café",
        folderId,
        sourceChatId: chatId,
        mixedSources: true,
      });
      expect(rows.find((row) => row.id === old)).toMatchObject({
        status: "superseded",
        replacedBy: id,
      });
      const [item, ...rest] = await service.history(userId, folderId);
      expect(rest).toMatchObject([{ kind: "added", text: "Abre a las 8" }]);
      expect(item).toMatchObject({
        kind: "changed",
        by: "creator",
        before: ["Abre a las 8"],
        chat: { id: chatId, title: "Precios" },
      });
    });

    it("no edita una que ya cambió, una ajena, ni guarda una contraseña", async () => {
      const gone = await insertEntry("Vieja", { status: "superseded", endedAt: new Date() });
      await expect(service.edit(userId, gone, "Nueva")).rejects.toThrow(/ya cambió/);
      await expect(service.edit(userId, randomUUID(), "Nueva")).rejects.toThrow(/ya cambió/);
      const id = await insertEntry("Vive en Mérida");
      await expect(service.edit(userId, id, "Su contraseña es x")).rejects.toThrow(/seguridad/);
      expect(await texts()).toEqual(["Vive en Mérida"]);
    });

    it("quitar y deshacer; quitar dos veces no falla", async () => {
      const id = await insertEntry("Está a dieta");
      await service.remove(userId, id);
      await service.remove(userId, id);
      expect(await texts()).toEqual([]);
      expect((await service.history(userId, null))[0]).toMatchObject({ kind: "removed" });
      await service.restore(userId, id);
      await service.restore(userId, id);
      expect(await texts()).toEqual(["Está a dieta"]);
    });

    it("no restaura lo que volvió a anotarse, salvo que sea de otra memoria", async () => {
      const id = await insertEntry("Su gata se llama Canela");
      await service.remove(userId, id);
      const folderId = await newFolder("folder");
      await insertEntry("Su gata se llama Canela", { folderId });
      await service.restore(userId, id);
      expect(await texts()).toEqual(["Su gata se llama Canela"]);

      await service.remove(userId, id);
      await insertEntry("su gata se llama canela");
      await expect(service.restore(userId, id)).rejects.toThrow(/ya está/);
      expect(await texts()).toEqual(["su gata se llama canela"]);
    });

    it("mover el chat espera a la corrección, y se la lleva", async () => {
      const chatId = await newChat();
      const id = await insertEntry("Abre a las 8", { sourceChatId: chatId });
      const folderId = await newFolder("folder");
      const repo = service["entries"];
      const insert = repo.insert.bind(repo);
      let moving: Promise<unknown> | undefined;
      let moved = false;
      // El movimiento llega justo cuando la corrección está por guardarse.
      repo.insert = async (tx, row) => {
        moving = as((other) => service["chats"].moveToFolder(other, chatId, folderId)).then(() => {
          moved = true;
        });
        await new Promise((done) => setTimeout(done, 500));
        expect(moved).toBe(false);
        return insert(tx, row);
      };
      try {
        await service.edit(userId, id, "Abre a las 9");
        await moving;
      } finally {
        repo.insert = insert;
      }
      expect(await texts()).toEqual([]);
      expect(await texts(folderId)).toEqual(["Abre a las 9"]);
    });

    it("una reemplazada no se quita ni se restaura", async () => {
      const id = await insertEntry("Vieja", { status: "superseded", endedAt: new Date() });
      await expect(service.remove(userId, id)).rejects.toThrow(/ya cambió/);
      await expect(service.restore(userId, id)).rejects.toThrow(/ya cambió/);
    });

    it("apagada se ve y se quita, y nada más", async () => {
      const id = await insertEntry("Está a dieta");
      await setMemory(false);
      expect((await service.summary(userId, null)).enabled).toBe(false);
      await expect(service.edit(userId, id, "Otra")).rejects.toThrow(/apagada/);
      await expect(service.ask(userId, { text: "hola" })).rejects.toThrow(/apagada/);
      await service.remove(userId, id);
      await expect(service.restore(userId, id)).rejects.toThrow(/apagada/);
      expect(await texts()).toEqual([]);
      expect(prompts).toHaveLength(0);
    });
  });

  describe("editar desde un chat (F12.7 PR7b)", () => {
    const ref = (id: string) => id.slice(0, 8);
    const fromChat = (chatId: string, id: string, text = "Abre a las 9") =>
      service.editFromChat(userId, chatId, ref(id), text);

    it("cambia lo que ve el chat y conserva de dónde salió; repetirlo no agrega otra", async () => {
      const folderId = await newFolder("folder");
      const source = await newChat(folderId);
      const old = await insertEntry("Abre a las 8", {
        folderId,
        sourceChatId: source,
        mixedSources: true,
        source: "creator",
        section: "Café",
      });
      // Otro chat de la misma carpeta: el que pide el cambio no es de donde salió.
      const chatId = await newChat(folderId);
      // Con el nombre de su sección pegado, como a veces lo copia el modelo.
      const out = await fromChat(chatId, old, "Café: Abre a las 9");
      const now = (await stored()).find((row) => row.status === "active")!;
      expect(out).toEqual({
        estado: "cambiada",
        ahora: "Abre a las 9",
        entrada: now.id.slice(0, 8),
      });
      expect(now).toMatchObject({
        text: "Abre a las 9",
        source: "creator",
        section: "Café",
        folderId,
        sourceChatId: source,
        mixedSources: true,
      });
      expect(await fromChat(chatId, now.id)).toEqual({ estado: "igual", ahora: "Abre a las 9" });
      expect(await stored()).toHaveLength(2);
      // La vieja ya no está a la vista: no se puede volver a cambiar.
      expect(await fromChat(chatId, old, "Abre a las 10")).toEqual({ estado: "no_encontrada" });
    });

    it("en una carpeta aislada solo cambia lo de ella", async () => {
      const general = await insertEntry("Abre a las 8", { source: "creator" });
      const folderId = await newFolder("folder");
      const chatId = await newChat(folderId);
      expect(await fromChat(chatId, general)).toEqual({ estado: "general" });
      // Lo de la carpeta no se alcanza desde fuera.
      const own = await insertEntry("La dueña es Rosa", { folderId });
      expect(await fromChat(await newChat(), own)).toEqual({ estado: "no_encontrada" });
      expect(await texts()).toEqual(["Abre a las 8"]);
      expect(await texts(folderId)).toEqual(["La dueña es Rosa"]);

      const shared = await newChat(await newFolder("shared"));
      expect((await fromChat(shared, general)).estado).toBe("cambiada");
    });

    it("no cambia nada de otro creator, con la memoria apagada, ni guarda una contraseña", async () => {
      const id = await insertEntry("Abre a las 8");
      const chatId = await newChat();
      expect(await fromChat(chatId, randomUUID())).toEqual({ estado: "no_encontrada" });
      expect(await fromChat(chatId, id, "Su contraseña es x")).toEqual({ estado: "secreto" });
      await setMemory(false);
      expect(await fromChat(chatId, id)).toEqual({ estado: "apagada" });
      await setMemory(true);

      const [other] = await dbService.db
        .insert(users)
        .values({ name: "Otro", email: `otro-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      try {
        const out = await service.editFromChat(other!.id, chatId, ref(id), "Abre a las 9");
        expect(out).toEqual({ estado: "no_encontrada" });
      } finally {
        await dbService.db.delete(users).where(eq(users.id, other!.id));
      }
      expect(await texts()).toEqual(["Abre a las 8"]);
    });

    it("dos con el mismo id corto: no adivina cuál", async () => {
      const id = await insertEntry("Abre a las 8");
      await insertEntry("Cierra a las 14", { id: `${ref(id)}-0000-4000-8000-000000000000` });
      expect(await fromChat(await newChat(), id)).toEqual({ estado: "no_encontrada" });
    });
  });

  describe("el resumen redactado", () => {
    const summaries = () => as((tx) => tx.select().from(memorySummaries));
    const proseNow = async (folderId: string | null = null) =>
      (await service.summary(userId, folderId)).prose;

    it("se redacta una vez, se guarda, se registra y no se cobra", async () => {
      await insertEntry("Vive en Mérida");
      expect(await proseNow()).toBeNull();
      const written = await service.write(userId, null);
      expect(written?.sections).toEqual([{ title: "Panorama", text: "Eres de Mérida." }]);
      expect(await proseNow()).toEqual(written);
      expect(await service.write(userId, null)).toEqual(written);
      expect(prompts).toHaveLength(1);
      const usage = await as((tx) =>
        tx.select({ task: aiUsageEvents.taskKind }).from(aiUsageEvents),
      );
      expect(usage).toEqual([{ task: "memory_summary" }]);
      expect(await as((tx) => tx.select().from(creditLedger))).toEqual([]);
    });

    it("sin entradas no hay nada que redactar", async () => {
      expect(await service.write(userId, null)).toBeNull();
      expect(prompts).toHaveLength(0);
    });

    it("quitar o corregir lo borra de verdad, no solo de la pantalla", async () => {
      const id = await insertEntry("Vive en Mérida");
      await service.write(userId, null);
      const { id: edited } = await service.edit(userId, id, "Vive en Progreso");
      expect(await summaries()).toEqual([]);
      await service.write(userId, null);
      await insertEntry("Publica los lunes");
      // Anotar algo más no borra el anterior, pero ya no vale.
      expect(await summaries()).toHaveLength(1);
      expect(await proseNow()).toBeNull();
      await service.write(userId, null);
      expect(await summaries()).toHaveLength(1);
      await service.remove(userId, edited);
      expect(await summaries()).toEqual([]);
      await service.write(userId, null);
      await service.restore(userId, edited);
      expect(await proseNow()).toBeNull();
      // «Borrar todo lo que recuerdo».
      await as((tx) => service["entries"].deleteAll(tx));
      expect(await summaries()).toEqual([]);
    });

    it("lo de una carpeta aislada nunca llega al general, ni lo ya redactado", async () => {
      const folderId = await newFolder("folder");
      await insertEntry("Vive en Mérida");
      await insertEntry("La dueña es Rosa", { folderId });
      await service.write(userId, null);
      await service.write(userId, folderId);
      expect(prompts[0]).not.toContain("Rosa");
      expect(prompts[1]).toContain("Rosa");
      expect(prompts[1]).not.toContain("Mérida");

      // Una compartida sí sale en el general, hasta que se aísla.
      const scope = (memoryScope: "shared" | "folder") =>
        as((tx) => tx.update(folders).set({ memoryScope }).where(eq(folders.id, folderId)));
      await scope("shared");
      expect(await proseNow()).toBeNull();
      await service.write(userId, null);
      expect(prompts[2]).toContain("Rosa");
      await scope("folder");
      expect(await proseNow()).toBeNull();
      // Y olvidar la carpeta se lleva también ese texto.
      await foldersService.deleteFolder(userId, folderId);
      expect(await summaries()).toEqual([]);
    });

    it("mover el chat a una carpeta aislada lo deja sin vigencia", async () => {
      const chatId = await newChat();
      await insertEntry("Vive en Mérida");
      await insertEntry("Abre a las 8", { sourceChatId: chatId });
      await service.write(userId, null);
      const folderId = await newFolder("folder");
      await as((tx) => service["chats"].moveToFolder(tx, chatId, folderId));
      expect(await proseNow()).toBeNull();
    });

    it("lo que se quita mientras el modelo redacta no se guarda ni se enseña", async () => {
      const id = await insertEntry("Vive en Mérida");
      meanwhile = () => service.remove(userId, id);
      await expect(service.write(userId, null)).rejects.toMatchObject({ status: 409 });
      expect(await summaries()).toEqual([]);

      await insertEntry("Publica los lunes");
      meanwhile = () => insertEntry("Publica los martes");
      await expect(service.write(userId, null)).rejects.toMatchObject({ status: 409 });
      expect(await summaries()).toEqual([]);
    });

    it("apagada se lee el que hay, y no redacta otro", async () => {
      await insertEntry("Vive en Mérida");
      const written = await service.write(userId, null);
      await setMemory(false);
      expect(await proseNow()).toEqual(written);
      expect(await service.write(userId, null)).toEqual(written);
      await insertEntry("Publica los lunes");
      await expect(service.write(userId, null)).rejects.toThrow(/apagada/);
      expect(prompts).toHaveLength(1);
    });

    it("si falla, sale cortado o no se entiende, lo dice y no guarda nada", async () => {
      await insertEntry("Vive en Mérida");
      finish = "length";
      await expect(service.write(userId, null)).rejects.toMatchObject({ status: 503 });
      finish = "stop";
      prose = "Eres de Mérida.";
      await expect(service.write(userId, null)).rejects.toMatchObject({ status: 503 });
      // Esas sí gastaron, aunque no sirvieran.
      expect(await as((tx) => tx.select().from(aiUsageEvents))).toHaveLength(2);
      answer = new Error("boom");
      await expect(service.write(userId, null)).rejects.toMatchObject({ status: 503 });
      expect(await summaries()).toEqual([]);
    });
  });

  describe("pregunta o actualiza", () => {
    it("guarda el cambio como del creator, lo registra y no lo cobra", async () => {
      const changed = await insertEntry("Abre a las 8", { source: "creator" });
      const ended = await insertEntry("Trabaja con Titán");
      answer = {
        respuesta: "Va, ya quedó.",
        operaciones: [
          op("Abre a las 9", { op: "reemplazar", ids: ["m1"] }),
          op("", { op: "terminar", ids: ["m2"] }),
          op("Su perro se llama Taco", { seccion: "Personal" }),
        ],
      };
      const result = await service.ask(userId, { text: "Abro a las 9, ya no veo a Titán…" });
      expect(result).toEqual({
        answer: "Va, ya quedó.",
        changes: [
          { kind: "changed", text: "Abre a las 9", before: ["Abre a las 8"] },
          { kind: "added", text: "Su perro se llama Taco", before: [] },
          { kind: "removed", text: "Trabaja con Titán", before: [] },
        ],
        questionsLeft: MEMORY_QUESTIONS_PER_DAY - 1,
      });
      const rows = await stored();
      expect(rows.filter((row) => row.status === "active").map((row) => row.source)).toEqual([
        "creator",
        "creator",
      ]);
      expect(rows.find((row) => row.id === changed)?.status).toBe("superseded");
      // Quitada, no reemplazada: el job no la vuelve a anotar.
      expect(rows.find((row) => row.id === ended)?.status).toBe("removed");
      expect((await service.summary(userId, null)).questionsLeft).toBe(
        MEMORY_QUESTIONS_PER_DAY - 1,
      );
      expect(await as((tx) => tx.select().from(creditLedger))).toEqual([]);
    });

    it("una pregunta no cambia nada", async () => {
      await insertEntry("Su gata se llama Canela");
      answer = { respuesta: "Se llama Canela.", operaciones: [] };
      const result = await service.ask(userId, { text: "¿Cómo se llama mi gata?" });
      expect(result).toMatchObject({ answer: "Se llama Canela.", changes: [] });
      expect(await stored()).toHaveLength(1);
    });

    it("en una carpeta aislada anota ahí, y lo del creator va de referencia", async () => {
      const folderId = await newFolder("folder");
      await insertEntry("Vive en Mérida");
      answer = { respuesta: "Listo.", operaciones: [op("La dueña es Rosa")] };
      await service.ask(userId, { text: "La dueña es Rosa", folderId });
      expect(await texts(folderId)).toEqual(["La dueña es Rosa"]);
      expect(await texts()).toEqual(["Vive en Mérida"]);
      expect(prompts[0]).toContain("ya_se_sabe");
    });

    it("lee los datos fijos, que mandan", async () => {
      await as((tx) =>
        tx.insert(brandVoices).values({
          userId,
          name: "Mía",
          isDefault: true,
          niche: ["pan"],
          businessFacts: "Abrimos de 8 a 14",
        }),
      );
      await service.ask(userId, { text: "¿A qué hora abro?" });
      expect(prompts[0]).toContain("Abrimos de 8 a 14");
    });

    it("lo que el creator hace mientras el modelo piensa manda", async () => {
      const id = await insertEntry("Abre a las 8");
      answer = {
        respuesta: "Listo.",
        operaciones: [op("Abre a las 9", { op: "reemplazar", ids: ["m1"] }), op("Vende pan")],
      };
      meanwhile = () => service.remove(userId, id);
      await expect(service.ask(userId, { text: "Abro a las 9" })).rejects.toThrow(/ya cambió/);
      expect(await texts()).toEqual([]);

      // Y un «Borrar todo» también, aunque lo nuevo no toque ninguna entrada.
      answer = { respuesta: "Listo.", operaciones: [op("Vende pan")] };
      meanwhile = () =>
        dbService.db
          .update(users)
          .set({ memoryForgottenAt: new Date() })
          .where(eq(users.id, userId));
      await expect(service.ask(userId, { text: "Vendo pan" })).rejects.toThrow(/ya cambió/);
      expect(await texts()).toEqual([]);
    });

    it("no cambia lo de una carpeta que se aisló mientras el modelo pensaba", async () => {
      const folderId = await newFolder("shared");
      await insertEntry("Abre a las 8", { folderId });
      answer = {
        respuesta: "Listo.",
        operaciones: [op("Abre a las 9", { op: "reemplazar", ids: ["m1"] })],
      };
      meanwhile = () =>
        as((tx) =>
          tx.update(folders).set({ memoryScope: "folder" }).where(eq(folders.id, folderId)),
        );
      await expect(service.ask(userId, { text: "Abro a las 9" })).rejects.toThrow(/ya cambió/);
      expect(await texts(folderId)).toEqual(["Abre a las 8"]);
    });

    it("tiene tope al día, y lo de ayer no cuenta", async () => {
      const used = (createdAt: Date) => ({
        userId,
        taskKind: "memory_ask" as const,
        provider: "openai",
        model: "mock",
        inputTokens: 1,
        outputTokens: 1,
        stepsCount: 1,
        durationMs: 1,
        providerRaw: {},
        createdAt,
      });
      await as((tx) =>
        tx
          .insert(aiUsageEvents)
          .values([
            ...Array.from({ length: MEMORY_QUESTIONS_PER_DAY - 1 }, () => used(new Date())),
            ...Array.from({ length: 5 }, () => used(new Date(Date.now() - 25 * 3_600_000))),
          ]),
      );
      expect((await service.ask(userId, { text: "hola" })).questionsLeft).toBe(0);
      await expect(service.ask(userId, { text: "hola" })).rejects.toMatchObject({ status: 429 });
      expect(prompts).toHaveLength(1);
    });

    it("si el modelo no contesta, lo dice en español y no gasta una", async () => {
      answer = new Error("boom");
      await expect(service.ask(userId, { text: "hola" })).rejects.toMatchObject({ status: 503 });
      expect((await service.summary(userId, null)).questionsLeft).toBe(MEMORY_QUESTIONS_PER_DAY);
    });
  });
});
