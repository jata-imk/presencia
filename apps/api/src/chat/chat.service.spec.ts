import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import pg from "pg";
import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import type { UIMessage, UIMessageChunk, UIMessageStreamOptions } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { aiUsageEvents, chats, creditLedger, messages, users } from "../db/schema.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { ChatService as ChatServiceType } from "./chat.service.js";
import { markForwarded } from "./forwarded.js";
import type { TurnSink, TurnStream } from "./turn-sink.js";
import { ChatEvents } from "./chat-events.js";

// El turno del chat sin HTTP (F11, PR2; addendum de ADR-006). Hasta aquí el
// turno no tenía pruebas propias: vivía amarrado al ServerResponse. Ahora
// habla con un `TurnSink`, y estas pruebas lo corren con uno de mentira (como
// lo hará Telegram) contra Postgres real y el modelo simulado: que guarde las
// dos partes del turno con su canal, que cobre una sola vez, que un corte se
// guarde como `stopped` sin cobro, que un error con usage se guarde `failed`
// y se cobre, y que avise a las pestañas abiertas solo al guardar la respuesta.

const USAGE = {
  inputTokens: { total: 900, noCache: 900, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 120, text: 120, reasoning: 0 },
};

const textParts = (
  text: string,
  finish: "stop" | "error" = "stop",
): LanguageModelV4StreamPart[] => [
  { type: "stream-start", warnings: [] },
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta: text },
  { type: "text-end", id: "t" },
  { type: "finish", finishReason: { unified: finish, raw: finish }, usage: USAGE },
];

/** Un modelo que contesta de una. */
function modeloQueContesta(text: string, finish: "stop" | "error" = "stop") {
  return new MockLanguageModelV4({
    provider: "openai",
    modelId: "mock-chat",
    doStream: () =>
      Promise.resolve({
        stream: new ReadableStream<LanguageModelV4StreamPart>({
          start(controller) {
            for (const part of textParts(text, finish)) controller.enqueue(part);
            controller.close();
          },
        }),
      }),
  });
}

/**
 * Un modelo que escribe una palabra y se queda pensando hasta que lo aborten,
 * como uno real a media respuesta.
 */
function modeloQueSeQueda() {
  return new MockLanguageModelV4({
    provider: "openai",
    modelId: "mock-chat",
    doStream: ({ abortSignal }) =>
      Promise.resolve({
        stream: new ReadableStream<LanguageModelV4StreamPart>({
          start(controller) {
            controller.enqueue({ type: "stream-start", warnings: [] });
            controller.enqueue({ type: "text-start", id: "t" });
            controller.enqueue({ type: "text-delta", id: "t", delta: "Empiezo " });
            abortSignal?.addEventListener("abort", () => controller.error(abortSignal.reason));
          },
        }),
      }),
  });
}

/** Llama esa tool en el primer paso y contesta «Listo.» en el segundo. */
function modeloQueLlama(toolName: string, input: object): MockLanguageModelV4 {
  let paso = 0;
  return new MockLanguageModelV4({
    provider: "openai",
    modelId: "mock-chat",
    doStream: () => {
      const parts: LanguageModelV4StreamPart[] =
        paso++ > 0
          ? textParts("Listo.")
          : [
              { type: "stream-start", warnings: [] },
              { type: "tool-call", toolCallId: "t", toolName, input: JSON.stringify(input) },
              {
                type: "finish",
                finishReason: { unified: "tool-calls", raw: "tool_calls" },
                usage: USAGE,
              },
            ];
      return Promise.resolve({
        stream: new ReadableStream<LanguageModelV4StreamPart>({
          start(controller) {
            for (const part of parts) controller.enqueue(part);
            controller.close();
          },
        }),
      });
    },
  });
}

const modeloQueArchiva = () =>
  modeloQueLlama("hacer_en_presencia", { accion: "archivar_chat", pedido: "Archiva este chat" });

/**
 * El sink de las pruebas: lee el turno como lo hará Telegram (con
 * `toUIMessageStream`, sin HTTP) y puede "irse" a media respuesta, como el
 * botón de detener.
 */
class SinkDePrueba implements TurnSink {
  gone = false;
  delivered = false;
  readonly chunks: UIMessageChunk[] = [];
  private listeners: (() => void)[] = [];
  /** Se va en cuanto llega el primer pedazo de texto. */
  constructor(private readonly irseAlPrimerTexto = false) {}

  onGone(listener: () => void): void {
    this.listeners.push(listener);
  }

  irse(): void {
    this.gone = true;
    for (const l of this.listeners) l();
  }

  async deliver(stream: TurnStream, options: UIMessageStreamOptions<UIMessage>): Promise<void> {
    for await (const chunk of stream.toUIMessageStream(options)) {
      this.chunks.push(chunk);
      if (this.irseAlPrimerTexto && chunk.type === "text-delta") this.irse();
    }
    if (!this.gone) this.delivered = true;
  }
}

const userMsg = (text: string): UIMessage => ({
  id: randomUUID(),
  role: "user",
  parts: [{ type: "text", text }],
});

let dbService: DbServiceType;
/** `folderFiles`: lo que contesta FolderFilesService; sin él, una carpeta sin archivos. */
let crear: (
  model: MockLanguageModelV4,
  folderFiles?: object,
  memoria?: MemoriaDePrueba,
  /** F12.9: lo que contesta el servicio de acciones a la tool. */
  pedirAccion?: (...args: unknown[]) => Promise<object>,
) => ChatServiceType;
/** F12.7 PR7b: la memoria del turno; sin ella, prendida y sin leer. */
interface MemoriaDePrueba {
  enabled: boolean;
  summary: object;
  editFromChat: (...args: string[]) => Promise<object>;
}
let modeloLlamado: () => number;
const usuarios: string[] = [];
let userId: string;
let chatId: string;

const filas = () =>
  dbService.runWithTenant(userId, (tx) =>
    tx.select().from(messages).where(eq(messages.chatId, chatId)).orderBy(messages.createdAt),
  );
const cobros = () =>
  dbService.runWithTenant(userId, (tx) =>
    tx
      .select()
      .from(creditLedger)
      .where(and(eq(creditLedger.userId, userId), eq(creditLedger.reason, "chat_message"))),
  );
const usos = () =>
  dbService.runWithTenant(userId, (tx) =>
    tx
      .select()
      .from(aiUsageEvents)
      .where(and(eq(aiUsageEvents.chatId, chatId), eq(aiUsageEvents.taskKind, "chat"))),
  );

/** El turno guarda en onEnd, después de que streamChat ya volvió. */
async function hastaQueHaya(n: number) {
  await vi.waitFor(
    async () => {
      expect(await filas()).toHaveLength(n);
    },
    { timeout: 10_000, interval: 100 },
  );
}

describe("ChatService · el turno por un TurnSink", () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { AiUsageRepository } = await import("../ai/ai-usage.repository.js");
    const { AiUsageService } = await import("../ai/ai-usage.service.js");
    const { CreditsRepository } = await import("../credits/credits.repository.js");
    const { CreditsService } = await import("../credits/credits.service.js");
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const { ChatRepository } = await import("./chat.repository.js");
    const { ChatService } = await import("./chat.service.js");
    dbService = new DbService();
    const aiUsage = new AiUsageService(dbService, new AiUsageRepository());
    const credits = new CreditsService(dbService, new CreditsRepository());

    crear = (
      model,
      folderFiles = { indexForChat: () => Promise.resolve([]) },
      memoria,
      pedirAccion,
    ) => {
      let llamadas = 0;
      const contado = new MockLanguageModelV4({
        provider: model.provider,
        modelId: model.modelId,
        doStream: (options) => {
          llamadas++;
          return model.doStream(options);
        },
      });
      modeloLlamado = () => llamadas;
      const ai = {
        resolveForTask: () => ({
          model: contado,
          id: "openai:mock-chat",
          provider: "openai",
          modelName: "mock-chat",
          reasoning: undefined,
          fallbackFrom: null,
          attempts: [],
          chain: [],
        }),
      };
      // Lo que no es el turno en sí (título, compactación, memoria, adjuntos,
      // páginas leídas) va de mentira: tiene sus propias pruebas.
      const noop = () => Promise.resolve();
      return new ChatService(
        dbService,
        new ChatRepository(),
        ai as never,
        new CardsRepository(),
        { findForPrompt: () => Promise.resolve(null) } as never,
        aiUsage,
        credits,
        {} as never,
        { maybeTitle: noop } as never,
        { maybeEnqueue: noop } as never,
        {
          search: () => Promise.resolve([]),
          enqueueIndex: noop,
          // F12.5: el turno pregunta si «Recordar entre chats» está prendida.
          isEnabled: () => Promise.resolve(memoria?.enabled ?? true),
          summaryForPrompt: () => Promise.resolve(memoria?.summary ?? null),
        } as never,
        { enqueue: noop } as never,
        { editFromChat: memoria?.editFromChat } as never,
        {
          resolveForMessage: (_tx: unknown, _chat: string, _id: string, m: UIMessage) =>
            Promise.resolve({ parts: m.parts, ids: [] }),
          linkToMessage: noop,
          forContext: () => Promise.resolve(new Map()),
          materialize: (m: UIMessage[]) => Promise.resolve(m),
        } as never,
        { enqueue: noop } as never,
        { forContext: () => Promise.resolve(new Map()) } as never,
        { enqueue: noop } as never,
        {} as never,
        // F12 PR11a-2b: el estado de las imágenes propuestas.
        { forChatContext: () => Promise.resolve(new Map()) } as never,
        // F12.7: los archivos de la carpeta del chat (folder-files/).
        folderFiles as never,
        { enqueue: noop } as never,
        new ChatEvents(),
        // F12.9: los cambios propuestos en la app.
        { forContext: () => Promise.resolve(new Map()), request: pedirAccion } as never,
        // F12.9 PR3: lo que se ve de la cuenta (app-views/).
        {} as never,
        // F12.9 PR6: las fotos que el creator pide poner en un borrador.
        {} as never,
      );
    };
  }, 30_000);

  beforeEach(async () => {
    const [user] = await dbService.db
      .insert(users)
      .values({ name: "Turno", email: `turno-${randomUUID()}@test.local`, emailVerified: true })
      .returning({ id: users.id });
    if (!user) throw new Error("No se pudo crear el usuario de prueba");
    usuarios.push(user.id);
    userId = user.id;
    chatId = await dbService.runWithTenant(userId, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
      return chat!.id;
    });
  });

  afterAll(async () => {
    // Un turno cortado registra su traza 3 s después (ABORTED_TRACE_GRACE_MS):
    // se espera antes de borrar al usuario, o choca con la FK.
    await new Promise((r) => setTimeout(r, 3_500));
    if (usuarios.length > 0) await dbService.db.delete(users).where(inArray(users.id, usuarios));
    await dbService.onModuleDestroy();
  }, 30_000);

  it(
    "un turno completo por un canal sin HTTP guarda las dos partes con su canal y cobra una vez",
    { timeout: 20_000 },
    async () => {
      const sink = new SinkDePrueba();
      await crear(modeloQueContesta("Va, aquí tienes tres ideas.")).streamChat(
        userId,
        chatId,
        userMsg("Dame ideas para mi café"),
        sink,
        { channel: "telegram", timezone: "America/Merida" },
      );
      await hastaQueHaya(2);

      const [user, reply] = await filas();
      expect(user).toMatchObject({ role: "user", channel: "telegram" });
      expect(reply).toMatchObject({ role: "assistant", channel: "telegram", status: "complete" });
      expect(JSON.stringify(reply!.parts)).toContain("tres ideas");
      // El sink recibió el stream del SDK, sin HTTP.
      expect(sink.chunks.some((c) => c.type === "text-delta")).toBe(true);
      // La respuesta se guarda en onEnd, antes de que el sink termine de leer.
      await vi.waitFor(() => expect(sink.delivered).toBe(true), { timeout: 5_000 });

      await vi.waitFor(async () => expect(await cobros()).toHaveLength(1), { timeout: 5_000 });
      const [cobro] = await cobros();
      expect(cobro!.delta).toBeLessThan(0);
      expect(cobro!.referenceId).toBe(reply!.id);
      await vi.waitFor(async () => expect(await usos()).toHaveLength(1), { timeout: 5_000 });
    },
  );

  // F12.7: el índice de los archivos de la carpeta y la tool que los abre.
  it(
    "con archivos en la carpeta, el modelo recibe su índice y su tool",
    { timeout: 20_000 },
    async () => {
      const model = modeloQueContesta("Va.");
      const indexForChat = vi.fn(() =>
        Promise.resolve([
          {
            id: "11111111-1111-4111-8111-111111111111",
            kind: "text",
            filename: "menu.md",
            pages: null,
            description: "Menú con precios.",
            describedAt: new Date(),
            excerpt: null,
          },
        ]),
      );
      await crear(model, { indexForChat }).streamChat(
        userId,
        chatId,
        userMsg("¿Cuánto cuesta el frappé?"),
        new SinkDePrueba(),
      );
      await hastaQueHaya(2);
      expect(indexForChat).toHaveBeenCalledWith(userId, chatId);
      const { prompt, tools } = model.doStreamCalls[0]!;
      expect(JSON.stringify(prompt[0])).toContain("Menú con precios.");
      expect(tools?.map((t) => t.name)).toContain("ver_archivo_de_carpeta");
    },
  );

  it(
    "sin archivos no hay índice ni tool, y lo que abrió antes se lee como línea",
    { timeout: 20_000 },
    async () => {
      // El chat salió de la carpeta: en su historial queda un archivo abierto.
      await dbService.runWithTenant(userId, (tx) =>
        tx.insert(messages).values([
          {
            chatId,
            userId,
            role: "user",
            parts: [{ type: "text", text: "¿Cuánto cuesta?" }],
            createdAt: new Date(Date.now() - 2_000),
          },
          {
            chatId,
            userId,
            role: "assistant",
            parts: [
              {
                type: "tool-ver_archivo_de_carpeta",
                toolCallId: "v1",
                state: "output-available",
                input: { archivo: "menu.md" },
                output: {
                  fileId: "11111111-1111-4111-8111-111111111111",
                  nombre: "menu.md",
                  tipo: "text",
                  paginas: null,
                  totalPaginas: null,
                  estado: "ok",
                  recortado: false,
                },
              },
              { type: "text", text: "Cuesta $75." },
            ],
            createdAt: new Date(Date.now() - 1_000),
          },
        ]),
      );
      const model = modeloQueContesta("Va.");
      await crear(model).streamChat(userId, chatId, userMsg("Gracias"), new SinkDePrueba());
      await hastaQueHaya(4);
      const { prompt, tools } = model.doStreamCalls[0]!;
      expect(tools?.map((t) => t.name)).not.toContain("ver_archivo_de_carpeta");
      const visto = JSON.stringify(prompt.slice(1));
      expect(visto).toContain("sí te llegó completo");
      expect(visto).not.toContain("vuelve a abrirlo");
      expect(JSON.stringify(prompt[0])).not.toContain("<archivos_de_la_carpeta>");
    },
  );

  // F12.7 PR7b: cambiar la memoria desde el chat, si el creator se lo pide.
  const MEMORIA = {
    creator: [
      {
        id: "a1b2c3d4-0000-4000-8000-000000000000",
        section: "Café",
        text: "Abre a las 8",
        source: "creator",
      },
    ],
    folder: [],
  };

  it(
    "una orden directa cambia la memoria con el chat y el creator del turno",
    { timeout: 20_000 },
    async () => {
      const pedido = "Cámbialo en tu memoria: abro a las 9";
      const model = modeloQueLlama("actualizar_memoria", {
        entrada: "a1b2c3d4",
        texto: "Abre a las 9",
        pedido,
      });
      const editFromChat = vi.fn(() =>
        Promise.resolve({ estado: "cambiada", ahora: "Abre a las 9" }),
      );
      await crear(model, undefined, { enabled: true, summary: MEMORIA, editFromChat }).streamChat(
        userId,
        chatId,
        userMsg(pedido),
        new SinkDePrueba(),
      );
      await hastaQueHaya(2);
      expect(editFromChat).toHaveBeenCalledWith(userId, chatId, "a1b2c3d4", "Abre a las 9");
      expect(JSON.stringify((await filas())[1]!.parts)).toContain('"cambiada"');
      // Lo que el modelo lee de vuelta es lo que pasó, en palabras.
      expect(JSON.stringify(model.doStreamCalls[1]!.prompt)).toContain("La memoria cambió.");
    },
  );

  it(
    "un mensaje reenviado no cambia la memoria ni genera una imagen sin clic",
    { timeout: 30_000 },
    async () => {
      const reenviar = async (model: MockLanguageModelV4, text: string, memoria?: object) => {
        const mensaje = userMsg(text);
        const antes = (await filas()).length;
        await crear(model, undefined, memoria as MemoriaDePrueba | undefined).streamChat(
          userId,
          chatId,
          { ...mensaje, parts: markForwarded(mensaje.parts) },
          new SinkDePrueba(),
        );
        await hastaQueHaya(antes + 2);
        return JSON.stringify((await filas()).at(-1)!.parts);
      };
      const pedido = "Cámbialo en tu memoria: abro a las 9";
      const editFromChat = vi.fn(() => Promise.resolve({}));
      const memoria = await reenviar(
        modeloQueLlama("actualizar_memoria", {
          entrada: "a1b2c3d4",
          texto: "Abre a las 9",
          pedido,
        }),
        pedido,
        { enabled: true, summary: MEMORIA, editFromChat },
      );
      expect(memoria).toContain('"sin_permiso"');
      expect(editFromChat).not.toHaveBeenCalled();

      const imagen = await reenviar(
        modeloQueLlama("crear_imagen", {
          descripcion: "Una taza de café sobre una mesa",
          proporcion: "1:1",
          generarAhora: true,
          pedido: "genera una imagen de una taza",
        }),
        "genera una imagen de una taza",
      );
      expect(imagen).toContain('"sinGenerar":"cita"');
    },
  );

  it(
    "con la memoria apagada no hay aviso ni herramienta, y lo que cambió antes se lee en palabras",
    { timeout: 20_000 },
    async () => {
      await dbService.runWithTenant(userId, (tx) =>
        tx.insert(messages).values([
          {
            chatId,
            userId,
            role: "user",
            parts: [{ type: "text", text: "sí" }],
            createdAt: new Date(Date.now() - 2_000),
          },
          {
            chatId,
            userId,
            role: "assistant",
            parts: [
              {
                type: "tool-actualizar_memoria",
                toolCallId: "m0",
                state: "output-available",
                input: { entrada: "a1b2c3d4", texto: "Abre a las 9", pedido: "sí" },
                output: { estado: "cambiada", ahora: "Abre a las 9" },
              },
              { type: "text", text: "Listo." },
            ],
            createdAt: new Date(Date.now() - 1_000),
          },
        ]),
      );
      const model = modeloQueContesta("Va.");
      const editFromChat = vi.fn(() => Promise.resolve({}));
      await crear(model, undefined, { enabled: false, summary: MEMORIA, editFromChat }).streamChat(
        userId,
        chatId,
        userMsg("Cámbialo en tu memoria: abro a las 10"),
        new SinkDePrueba(),
      );
      await hastaQueHaya(4);
      const { prompt, tools } = model.doStreamCalls[0]!;
      expect(tools?.map((t) => t.name)).not.toContain("actualizar_memoria");
      expect(JSON.stringify(prompt[0])).not.toContain("Cuando algo no coincide");
      expect(JSON.stringify(prompt.slice(1))).toContain("La memoria cambió.");
    },
  );

  it(
    "una nota de voz guarda su duración y su canal, y los devuelve como metadata (F11 PR6, PR7a)",
    { timeout: 20_000 },
    async () => {
      const { toUIMessage } = await import("./chat-summary.js");
      await crear(modeloQueContesta("Va.")).streamChat(
        userId,
        chatId,
        userMsg("hazme tres ideas para reels"),
        new SinkDePrueba(),
        { channel: "telegram", voiceSeconds: 42 },
      );
      await hastaQueHaya(2);
      const [user, reply] = await filas();
      expect(user).toMatchObject({ role: "user", voiceSeconds: 42 });
      expect(reply!.voiceSeconds).toBeNull();
      expect(toUIMessage(user!).metadata).toEqual({
        voice: { seconds: 42 },
        channel: "telegram",
      });
      expect(toUIMessage(reply!).metadata).toBeUndefined();
    },
  );

  it(
    "reintentar una nota de voz desde la web conserva su duración y su canal; editarla, no (revisión del PR6)",
    { timeout: 30_000 },
    async () => {
      const nota = userMsg("hazme tres ideas para reels");
      await crear(modeloQueContesta("Va.")).streamChat(userId, chatId, nota, new SinkDePrueba(), {
        channel: "telegram",
        voiceSeconds: 42,
      });
      await hastaQueHaya(2);
      // La web reenvía el mismo id con el mismo texto (Reintentar).
      await crear(modeloQueContesta("Otra vez.")).streamChat(
        userId,
        chatId,
        nota,
        new SinkDePrueba(),
      );
      await hastaQueHaya(2);
      expect((await filas())[0]).toMatchObject({ voiceSeconds: 42, channel: "telegram" });
      // Editada: ya no es la nota.
      await crear(modeloQueContesta("Editado.")).streamChat(
        userId,
        chatId,
        { ...nota, parts: [{ type: "text", text: "mejor dos ideas" }] },
        new SinkDePrueba(),
      );
      await hastaQueHaya(2);
      expect((await filas())[0]).toMatchObject({ voiceSeconds: null, channel: "web" });
    },
  );

  it(
    "reintentar un mensaje olvidado lo deja olvidado; editarlo, no (F12.7, revisión del PR4)",
    { timeout: 30_000 },
    async () => {
      const mensaje = userMsg("mi promo es 2x1 los martes");
      const enviar = async (m: typeof mensaje) => {
        await crear(modeloQueContesta("Va.")).streamChat(userId, chatId, m, new SinkDePrueba());
        await hastaQueHaya(2);
        return (await filas())[0]!.memorySkipped;
      };
      expect(await enviar(mensaje)).toBe(false);
      await dbService.runWithTenant(userId, (tx) =>
        tx.update(messages).set({ memorySkipped: true }).where(eq(messages.chatId, chatId)),
      );
      expect(await enviar(mensaje)).toBe(true);
      const editado = { ...mensaje, parts: [{ type: "text" as const, text: "ya no hay promo" }] };
      expect(await enviar(editado)).toBe(false);
    },
  );

  // Revisión de la fase F12.7: la marca dependía del job `memory.index`, que
  // puede no correr o correr cuando ya la volvieron a prender.
  it(
    "lo dicho con la memoria apagada se guarda marcado, sin esperar a ningún job",
    { timeout: 30_000 },
    async () => {
      const memoria = (memoryEnabled: boolean) =>
        dbService.db.update(users).set({ memoryEnabled }).where(eq(users.id, userId));
      const mensaje = userMsg("me estoy divorciando");
      const enviar = async (m: typeof mensaje) => {
        await crear(modeloQueContesta("Va.")).streamChat(userId, chatId, m, new SinkDePrueba());
        await hastaQueHaya(2);
        return (await filas())[0]!.memorySkipped;
      };
      try {
        await memoria(false);
        expect(await enviar(mensaje)).toBe(true);
        await memoria(true);
        // Reintentado es lo mismo que dijo en pausa; editado, ya lo dice ahora.
        expect(await enviar(mensaje)).toBe(true);
        const editado = { ...mensaje, parts: [{ type: "text" as const, text: "vendo café" }] };
        expect(await enviar(editado)).toBe(false);
      } finally {
        await memoria(true);
      }
    },
  );

  it("sin canal, el turno es de la web", { timeout: 20_000 }, async () => {
    await crear(modeloQueContesta("Listo.")).streamChat(
      userId,
      chatId,
      userMsg("Hola"),
      new SinkDePrueba(),
    );
    await hastaQueHaya(2);
    expect((await filas()).map((f) => f.channel)).toEqual(["web", "web"]);
  });

  it(
    "el estilo de respuesta entra al turno y al reintento, y solo a su chat (F12.9 PR4)",
    { timeout: 30_000 },
    async () => {
      const model = modeloQueContesta("Va.");
      const servicio = crear(model);
      const conEstilo = await servicio.createChat(userId, { responseStyle: "creativo" });
      expect(conEstilo.responseStyle).toBe("creativo");
      const system = (call: number) => JSON.stringify(model.doStreamCalls[call]!.prompt[0]);

      expect(await servicio.setResponseStyle(userId, chatId, "conciso")).toMatchObject({
        responseStyle: "conciso",
      });
      const mensaje = userMsg("hola");
      await servicio.streamChat(userId, chatId, mensaje, new SinkDePrueba());
      await hastaQueHaya(2);
      expect(system(0)).toContain("«Conciso»");

      await servicio.setResponseStyle(userId, chatId, "explicativo");
      await servicio.regenerateChat(userId, chatId, mensaje.id, new SinkDePrueba());
      await vi.waitFor(() => expect(model.doStreamCalls).toHaveLength(2), { timeout: 5000 });
      expect(system(1)).toContain("«Explicativo»");
      await hastaQueHaya(2);

      await expect(servicio.setResponseStyle(randomUUID(), chatId, "conciso")).rejects.toThrow(
        "Ese chat no existe.",
      );
    },
  );

  it(
    "un mensaje en segundo plano se contesta, se cobra y no autoriza nada (F12.9 PR5)",
    { timeout: 30_000 },
    async () => {
      const pedirAccion = vi.fn<(...args: unknown[]) => Promise<object>>(() =>
        Promise.resolve({ estado: "igual", motivo: "ya está archivado." }),
      );
      const model = modeloQueArchiva();
      const servicio = crear(model, undefined, undefined, pedirAccion);
      await servicio.sendInBackground(userId, chatId, "Archiva este chat");
      await hastaQueHaya(2);
      const [mensaje, respuesta] = await filas();
      expect(mensaje).toMatchObject({ role: "user", channel: "web" });
      expect(respuesta).toMatchObject({ role: "assistant", status: "complete" });
      expect(await cobros()).toHaveLength(1);
      // Aunque la acción tenga «siempre»: lo escribió el asistente.
      expect(pedirAccion.mock.calls[0]?.[3]).toMatchObject({ ordered: false, accepted: [] });
      await vi.waitFor(async () =>
        expect(await servicio.turnState(userId, chatId)).toEqual({ running: false }),
      );
    },
  );

  it(
    "un turno que nadie ve se puede consultar y detener, solo su dueño (F12.9 PR5)",
    { timeout: 30_000 },
    async () => {
      const servicio = crear(modeloQueSeQueda());
      await servicio.sendInBackground(userId, chatId, "Dame ideas");
      expect(await servicio.turnState(userId, chatId)).toEqual({ running: true });
      const otro = randomUUID();
      await expect(servicio.turnState(otro, chatId)).rejects.toThrow("Ese chat no existe.");
      await expect(servicio.stopTurn(otro, chatId)).rejects.toThrow("Ese chat no existe.");
      expect(await servicio.turnState(userId, chatId)).toEqual({ running: true });

      await servicio.stopTurn(userId, chatId);
      await hastaQueHaya(2);
      expect((await filas())[1]).toMatchObject({ role: "assistant", status: "stopped" });
      expect(await cobros()).toHaveLength(0);
      await vi.waitFor(async () =>
        expect(await servicio.turnState(userId, chatId)).toEqual({ running: false }),
      );
    },
  );

  it(
    "Recientes sabe por qué canales pasó cada chat, y renombrar o fijar no lo pierde (F11 PR7b)",
    { timeout: 30_000 },
    async () => {
      const servicio = crear(modeloQueContesta("Va."));
      const soloWeb = await servicio.createChat(userId, { title: "Solo web" });
      expect(soloWeb.channels).toEqual([]);
      await servicio.streamChat(userId, chatId, userMsg("hola"), new SinkDePrueba(), {
        channel: "telegram",
      });
      await hastaQueHaya(2);
      await servicio.streamChat(userId, chatId, userMsg("sigo en la web"), new SinkDePrueba());
      await hastaQueHaya(4);

      const recientes = await servicio.listChats(userId);
      expect(recientes.find((c) => c.id === chatId)?.channels).toEqual(["telegram"]);
      expect(recientes.find((c) => c.id === soloWeb.id)?.channels).toEqual([]);
      // La web reemplaza la fila con lo que vuelve: sin canales, el ícono se iría.
      expect((await servicio.renameChat(userId, chatId, "Ideas")).channels).toEqual(["telegram"]);
      expect((await servicio.pinChat(userId, chatId)).channels).toEqual(["telegram"]);
      expect((await servicio.archiveChat(userId, chatId)).channels).toEqual(["telegram"]);
      expect(
        (await servicio.listArchivedChats(userId)).find((c) => c.id === chatId)?.channels,
      ).toEqual(["telegram"]);
    },
  );

  it(
    "si el que recibe ya se fue antes de empezar, no se toca nada ni se llama al modelo",
    { timeout: 20_000 },
    async () => {
      const sink = new SinkDePrueba();
      sink.gone = true;
      await crear(modeloQueContesta("No debería")).streamChat(
        userId,
        chatId,
        userMsg("Hola"),
        sink,
        { channel: "telegram" },
      );
      // Un respiro para que, si algo se fuera a guardar, se guarde.
      await new Promise((r) => setTimeout(r, 500));
      expect(await filas()).toHaveLength(0);
      expect(modeloLlamado()).toBe(0);
      expect(await cobros()).toHaveLength(0);
    },
  );

  it(
    "si se va a media respuesta (detener), se guarda lo escrito como stopped y no se cobra",
    { timeout: 20_000 },
    async () => {
      await crear(modeloQueSeQueda()).streamChat(
        userId,
        chatId,
        userMsg("Escríbeme algo largo"),
        new SinkDePrueba(true),
        { channel: "telegram" },
      );
      await hastaQueHaya(2);
      const [, reply] = await filas();
      expect(reply).toMatchObject({ role: "assistant", status: "stopped", channel: "telegram" });
      expect(JSON.stringify(reply!.parts)).toContain("Empiezo");
      // Un turno cortado no se cobra (ADR-012): se espera la gracia de la traza.
      await new Promise((r) => setTimeout(r, 500));
      expect(await cobros()).toHaveLength(0);
    },
  );

  it(
    "si se detiene mientras corre un cambio en la app, se guarda cómo terminó",
    { timeout: 20_000 },
    async () => {
      const sink = new SinkDePrueba();
      const hecha = { estado: "hecha", accionId: randomUUID(), accion: "archivar_chat" };
      await crear(modeloQueArchiva(), undefined, undefined, async () => {
        sink.irse();
        await new Promise((r) => setTimeout(r, 300));
        return hecha;
      }).streamChat(userId, chatId, userMsg("Archiva este chat"), sink);
      await hastaQueHaya(2);
      const [, reply] = await filas();
      expect(reply).toMatchObject({ role: "assistant", status: "stopped" });
      expect(reply!.parts).toContainEqual(
        expect.objectContaining({ toolCallId: "t", state: "output-available", output: hecha }),
      );
    },
  );

  it(
    "un mensaje reenviado no autoriza un cambio, tampoco al reintentarlo desde la web",
    { timeout: 30_000 },
    async () => {
      const pedidos: unknown[] = [];
      const pedir = (...args: unknown[]) => {
        pedidos.push((args[3] as { ordered: boolean }).ordered);
        return Promise.resolve({ estado: "igual", motivo: "ya estaba" });
      };
      const enviar = async (message: UIMessage) => {
        const antes = pedidos.length;
        const sink = new SinkDePrueba();
        await crear(modeloQueArchiva(), undefined, undefined, pedir).streamChat(
          userId,
          chatId,
          message,
          sink,
        );
        await vi.waitFor(() => expect(sink.delivered).toBe(true), { timeout: 8_000 });
        await hastaQueHaya(2);
        return pedidos[antes];
      };
      const mensaje = userMsg("Archiva este chat");
      expect(await enviar({ ...mensaje, parts: markForwarded(mensaje.parts) })).toBe(false);
      // La web reenvía el mismo id y el mismo texto, sin la marca.
      expect(await enviar(mensaje)).toBe(false);
      // Editado, ya lo escribió el creator.
      const editado = "Archiva este chat, por favor";
      expect(await enviar({ ...mensaje, parts: [{ type: "text", text: editado }] })).toBe(true);
    },
  );

  it(
    "un error del modelo con usage legible se guarda como failed y se cobra",
    { timeout: 20_000 },
    async () => {
      await crear(modeloQueContesta("A medias", "error")).streamChat(
        userId,
        chatId,
        userMsg("Hola"),
        new SinkDePrueba(),
        { channel: "telegram" },
      );
      await hastaQueHaya(2);
      const [, reply] = await filas();
      expect(reply).toMatchObject({ status: "failed", channel: "telegram" });
      await vi.waitFor(async () => expect(await cobros()).toHaveLength(1), { timeout: 5_000 });
    },
  );

  it(
    "regenerar por un sink reemplaza la respuesta y la nueva sale por el canal pedido",
    { timeout: 20_000 },
    async () => {
      const msg = userMsg("Dame un título");
      await crear(modeloQueContesta("Primero")).streamChat(userId, chatId, msg, new SinkDePrueba());
      await hastaQueHaya(2);
      // El turno anterior tiene que soltar el chat antes de regenerar.
      await new Promise((r) => setTimeout(r, 200));

      await crear(modeloQueContesta("Segundo")).regenerateChat(
        userId,
        chatId,
        msg.id,
        new SinkDePrueba(),
        { channel: "telegram" },
      );
      await vi.waitFor(
        async () => {
          const rows = await filas();
          expect(rows).toHaveLength(2);
          expect(JSON.stringify(rows[1]!.parts)).toContain("Segundo");
        },
        { timeout: 10_000, interval: 100 },
      );
      const [user, reply] = await filas();
      // El mensaje del creator se queda como entró; la respuesta nueva es de Telegram.
      expect(user!.channel).toBe("web");
      expect(reply!.channel).toBe("telegram");
    },
  );

  it(
    "si la entrega se cae, el modelo se corta y el chat queda libre para otro turno",
    { timeout: 20_000 },
    async () => {
      let abortado = false;
      const colgado = new MockLanguageModelV4({
        provider: "openai",
        modelId: "mock-chat",
        doStream: ({ abortSignal }) =>
          Promise.resolve({
            stream: new ReadableStream<LanguageModelV4StreamPart>({
              start(controller) {
                controller.enqueue({ type: "stream-start", warnings: [] });
                // Ya cortado al llegar (el catch corre antes que el modelo), o
                // cortado después: un proveedor real rechaza en los dos casos.
                if (abortSignal?.aborted) {
                  abortado = true;
                  controller.error(abortSignal.reason);
                  return;
                }
                abortSignal?.addEventListener("abort", () => {
                  abortado = true;
                  controller.error(abortSignal.reason);
                });
              },
            }),
          }),
      });
      // Un sink cuyo envío truena (Telegram caído a media respuesta).
      const roto = new SinkDePrueba();
      roto.deliver = () => Promise.reject(new Error("El envío falló"));
      await crear(colgado).streamChat(userId, chatId, userMsg("Hola"), roto, {
        channel: "telegram",
      });
      await vi.waitFor(() => expect(abortado).toBe(true), { timeout: 5_000 });

      // El chat ya acepta otro turno: no hay uno corriendo para nadie.
      await crear(modeloQueContesta("Ahora sí")).streamChat(
        userId,
        chatId,
        userMsg("¿Sigues ahí?"),
        new SinkDePrueba(),
        { channel: "telegram" },
      );
      await vi.waitFor(
        async () => {
          const rows = await filas();
          expect(JSON.stringify(rows.at(-1)?.parts)).toContain("Ahora sí");
        },
        { timeout: 10_000, interval: 100 },
      );
    },
  );

  it(
    "avisa a las pestañas abiertas (chat_changed) cuando se guarda la respuesta",
    { timeout: 20_000 },
    async () => {
      // Como el listener de realtime: una conexión aparte escuchando el canal.
      const url = process.env.DATABASE_URL;
      if (!url) throw new Error("Falta DATABASE_URL");
      const listener = new pg.Client({ connectionString: url });
      await listener.connect();
      const avisos: string[] = [];
      listener.on("notification", (n) => {
        if (n.payload) avisos.push(n.payload);
      });
      await listener.query("LISTEN chat_changed");
      try {
        await crear(modeloQueContesta("Listo")).streamChat(
          userId,
          chatId,
          userMsg("Hola"),
          new SinkDePrueba(),
          { channel: "telegram" },
        );
        await hastaQueHaya(2);
        await vi.waitFor(() => expect(avisos).toContain(`${userId}:${chatId}`), {
          timeout: 5_000,
        });
        // Uno solo por turno: al guardar la respuesta, no al guardar el mensaje
        // del creator (una pestaña lo vería como "sin respuesta" a medio turno).
        expect(avisos.filter((a) => a === `${userId}:${chatId}`)).toHaveLength(1);
      } finally {
        await listener.end();
      }
    },
  );
});
