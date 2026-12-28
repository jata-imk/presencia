import type { ActionChoice } from "./telegram-action-callback.js";
import type { ActionButtonOutcome } from "./telegram-conversation.service.js";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { TelegramBotService as BotService } from "./telegram-bot.service.js";

// El arranque del bot (F11 PR3, hallazgos de la revisión): un fallo pasajero
// de Telegram se reintenta solo, y apagar el módulo a medio arranque no deja
// un polling huérfano (la trampa de `tsx watch`). Con un bot de mentira: lo
// que se prueba es el ciclo de vida, no grammY.

let TelegramBotService: typeof BotService;
let LAUNCH_RETRY_MS: readonly number[];

beforeAll(async () => {
  // El modo se fija antes de leer el .env: loadEnvFile no pisa lo que ya hay.
  process.env.TELEGRAM_MODE = "polling";
  try {
    process.loadEnvFile("../../.env");
  } catch {
    // sin .env: se usa el process.env tal cual (CI)
  }
  ({ TelegramBotService, LAUNCH_RETRY_MS } = await import("./telegram-bot.service.js"));
});

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
}
function deferred(): Deferred {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
}

/** Un Bot de grammY de mentira: `init` y `start` hacen lo que cada caso pida. */
function botFalso(opts: { init?: () => Promise<void>; start?: () => Promise<void> } = {}) {
  const bot = {
    inited: false,
    isInited: () => bot.inited,
    init: vi.fn(async () => {
      await (opts.init ?? (() => Promise.resolve()))();
      bot.inited = true;
    }),
    api: {
      // El menú de comandos falla siempre: no debe impedir el arranque.
      setMyCommands: vi.fn(() => Promise.reject(new Error("menú caído"))),
      setWebhook: vi.fn(() => Promise.resolve(true)),
    },
    // Por default, el polling corre hasta que lo detengan.
    start: vi.fn(opts.start ?? (() => new Promise<void>(() => {}))),
    isRunning: () => false,
    stop: vi.fn(() => Promise.resolve()),
    botInfo: { username: "bot_de_prueba" },
  };
  return bot;
}

function servicio(bot: ReturnType<typeof botFalso>) {
  const s = new TelegramBotService(
    {} as never,
    {} as never,
    { onTitled: () => () => undefined } as never,
    { attach: () => undefined } as never,
    { attach: () => undefined } as never,
  );
  (s as unknown as { bot: unknown }).bot = bot;
  const launch = () => (s as unknown as { launch(b: unknown): Promise<void> }).launch(bot);
  return { s, launch };
}

describe("TelegramBotService: arranque", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("un fallo al arrancar se reintenta solo, y el menú caído no lo frena", async () => {
    let fallas = 2;
    const bot = botFalso({
      init: () => (fallas-- > 0 ? Promise.reject(new Error("502 Bad Gateway")) : Promise.resolve()),
    });
    const { s, launch } = servicio(bot);

    await launch();
    expect(s.username).toBeNull();
    expect(bot.start).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(LAUNCH_RETRY_MS[0]!);
    expect(bot.init).toHaveBeenCalledTimes(2);
    expect(s.username).toBeNull();

    await vi.advanceTimersByTimeAsync(LAUNCH_RETRY_MS[1]!);
    expect(bot.init).toHaveBeenCalledTimes(3);
    expect(bot.start).toHaveBeenCalledTimes(1);
    expect(s.username).toBe("bot_de_prueba");
  });

  it("si el polling se cae (409), vuelve a intentarlo", async () => {
    let caidas = 1;
    const bot = botFalso({
      start: () =>
        caidas-- > 0 ? Promise.reject(new Error("409 Conflict")) : new Promise<void>(() => {}),
    });
    const { s, launch } = servicio(bot);

    await launch();
    await vi.advanceTimersByTimeAsync(0);
    expect(s.username).toBeNull();

    await vi.advanceTimersByTimeAsync(LAUNCH_RETRY_MS[0]!);
    expect(bot.start).toHaveBeenCalledTimes(2);
    expect(s.username).toBe("bot_de_prueba");
  });

  it("apagar a medio arranque no deja un polling huérfano", async () => {
    const init = deferred();
    const bot = botFalso({ init: () => init.promise });
    const { s, launch } = servicio(bot);

    const arrancando = launch();
    await s.onModuleDestroy();
    init.resolve();
    await arrancando;

    expect(bot.start).not.toHaveBeenCalled();
    expect(s.username).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("apagar con un reintento pendiente lo cancela", async () => {
    const bot = botFalso({ init: () => Promise.reject(new Error("timeout")) });
    const { s, launch } = servicio(bot);

    await launch();
    expect(vi.getTimerCount()).toBe(1);
    await s.onModuleDestroy();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(LAUNCH_RETRY_MS.at(-1)!);
    expect(bot.init).toHaveBeenCalledTimes(1);
  });
});

// F11 PR5: a dónde va cada mensaje. Con un Bot de grammY de verdad (sus
// filtros son lo que se prueba) y la API interceptada: nada sale a Telegram.
describe("TelegramBotService: a dónde va cada mensaje", () => {
  async function montarRuteo(fallas: Record<string, string> = {}) {
    const { Bot } = await import("grammy");
    const bot = new Bot("123:abc", {
      botInfo: {
        id: 123,
        is_bot: true,
        first_name: "Presencia",
        username: "bot_de_prueba",
        can_join_groups: false,
        can_read_all_group_messages: false,
        supports_inline_queries: false,
        can_connect_to_business: false,
        has_main_web_app: false,
      } as never,
    });
    const respuestas: string[] = [];
    const llamadas: { method: string; payload: Record<string, unknown> }[] = [];
    bot.api.config.use((_prev, method, payload) => {
      llamadas.push({ method, payload: payload });
      const error = fallas[method];
      if (error) {
        return Promise.resolve({ ok: false, error_code: 400, description: error } as never);
      }
      if (method === "sendMessage") respuestas.push((payload as { text: string }).text);
      return Promise.resolve({ ok: true, result: true } as never);
    });
    const conversation = {
      text: vi.fn(() => Promise.resolve()),
      media: vi.fn(() => Promise.resolve()),
      voice: vi.fn(() => Promise.resolve()),
      retry: vi.fn(() => Promise.resolve()),
      generateImage: vi.fn<(...args: unknown[]) => Promise<{ toast?: string; done: boolean }>>(() =>
        Promise.resolve({ toast: "Generando tu imagen…", done: true }),
      ),
      resolveAction: vi.fn<(...args: unknown[]) => Promise<ActionButtonOutcome>>(() =>
        Promise.resolve({ message: { text: "✓ Archivé este chat.", keyboard: undefined } }),
      ),
    };
    const commands = { message: vi.fn(() => Promise.resolve("no lo leo")) };
    const s = new TelegramBotService(
      commands as never,
      conversation as never,
      { onTitled: () => () => undefined } as never,
      { attach: () => undefined } as never,
      { attach: () => undefined } as never,
    );
    (s as unknown as { register(b: unknown): void }).register(bot);
    let id = 0;
    const enviar = (message: Record<string, unknown>) =>
      bot.handleUpdate({
        update_id: ++id,
        message: {
          message_id: id,
          date: 0,
          chat: { id: 5, type: "private", first_name: "Jose" },
          from: { id: 5, is_bot: false, first_name: "Jose" },
          ...message,
        },
      } as never);
    /** Un toque a un botón de un mensaje del bot (callback_query). */
    const tocar = (data: string, inline_keyboard: unknown[][]) =>
      bot.handleUpdate({
        update_id: ++id,
        callback_query: {
          id: `cb-${String(id)}`,
          chat_instance: "ci",
          data,
          from: { id: 5, is_bot: false, first_name: "Jose" },
          message: {
            message_id: 40,
            date: 0,
            chat: { id: 5, type: "private", first_name: "Jose" },
            message_thread_id: 7,
            text: "Te propongo esta imagen:",
            reply_markup: { inline_keyboard },
          },
        },
      } as never);
    return { conversation, commands, respuestas, enviar, tocar, llamadas };
  }

  // F12 PR11b: "Generar" de una imagen propuesta.
  describe("el botón «Generar»", () => {
    const CHAT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
    const PROPUESTA = "11111111-1111-4111-8111-111111111111";
    let data: string;
    let teclado: unknown[][];

    beforeAll(async () => {
      const { imageCallbackData } = await import("./telegram-image-callback.js");
      data = imageCallbackData(CHAT, PROPUESTA);
      teclado = [
        [{ text: "Generar · 2% de tu cuota", callback_data: data }],
        [{ text: "Abrir en Presencia", url: `https://presencia.example/chats/${CHAT}` }],
      ];
    });

    const globo = (t: Awaited<ReturnType<typeof montarRuteo>>) =>
      t.llamadas.filter((l) => l.method === "answerCallbackQuery").map((l) => l.payload.text);
    const marcados = (t: Awaited<ReturnType<typeof montarRuteo>>) =>
      t.llamadas
        .filter((l) => l.method === "editMessageReplyMarkup")
        .map((l) => l.payload.reply_markup);

    it("pide la imagen de ese chat en ese tema, contesta el globo y quita solo «Generar»", async () => {
      const t = await montarRuteo();
      await t.tocar(data, teclado);
      await vi.waitFor(() => expect(marcados(t)).toHaveLength(1));
      const [, , place, chatId, proposalId] = t.conversation.generateImage.mock.calls[0]!;
      expect([place, chatId, proposalId]).toEqual([
        { telegramChatId: 5, threadId: 7 },
        CHAT,
        PROPUESTA,
      ]);
      expect(globo(t)).toEqual(["Generando tu imagen…"]);
      expect(marcados(t)).toEqual([{ inline_keyboard: [teclado[1]] }]);
      expect(t.conversation.retry).not.toHaveBeenCalled();
    });

    it("si no salió (cuota, tope), el botón se queda", async () => {
      const t = await montarRuteo();
      t.conversation.generateImage.mockResolvedValueOnce({
        toast: "Ya tienes 3 imágenes generándose.",
        done: false,
      });
      await t.tocar(data, teclado);
      await vi.waitFor(() => expect(globo(t)).toHaveLength(1));
      expect(globo(t)).toEqual(["Ya tienes 3 imágenes generándose."]);
      expect(marcados(t)).toEqual([]);
    });

    it("«Reintentar» de una respuesta sigue yendo a retry", async () => {
      const t = await montarRuteo();
      await t.tocar(`retry:${PROPUESTA}`, [
        [{ text: "Reintentar", callback_data: `retry:${PROPUESTA}` }],
      ]);
      await vi.waitFor(() => expect(t.conversation.retry).toHaveBeenCalledTimes(1));
      expect(t.conversation.generateImage).not.toHaveBeenCalled();
    });
  });

  // F12.9 PR2 (ADR-033).
  describe("los botones de un cambio en la app", () => {
    const ACCION = "11111111-1111-4111-8111-111111111111";
    const tocarBoton = async (
      t: Awaited<ReturnType<typeof montarRuteo>>,
      choice: ActionChoice = "confirm",
    ) => {
      const { actionCallbackData } = await import("./telegram-action-callback.js");
      await t.tocar(actionCallbackData(choice, ACCION), []);
    };
    const de = (t: Awaited<ReturnType<typeof montarRuteo>>, method: string) =>
      t.llamadas.filter((l) => l.method === method).map((l) => l.payload);

    it.each<ActionChoice>(["confirm", "always", "decline"])(
      "%s: la resuelve en ese tema y el mensaje dice cómo quedó",
      async (choice) => {
        const t = await montarRuteo();
        await tocarBoton(t, choice);
        await vi.waitFor(() => expect(de(t, "editMessageText")).toHaveLength(1));
        expect(t.conversation.resolveAction.mock.calls[0]!.slice(2)).toEqual([
          { telegramChatId: 5, threadId: 7 },
          choice,
          ACCION,
        ]);
        expect(de(t, "editMessageText")[0]).toMatchObject({
          text: "✓ Archivé este chat.",
          reply_markup: { inline_keyboard: [] },
        });
        expect(de(t, "answerCallbackQuery")).toHaveLength(1);
        expect(t.respuestas).toEqual([]);
      },
    );

    it("un segundo toque con el cambio en curso solo saca el globo", async () => {
      const t = await montarRuteo();
      t.conversation.resolveAction.mockResolvedValueOnce({ toast: "Ya se está haciendo…" });
      await tocarBoton(t);
      await vi.waitFor(() => expect(de(t, "answerCallbackQuery")).toHaveLength(1));
      expect(de(t, "answerCallbackQuery")[0]).toMatchObject({ text: "Ya se está haciendo…" });
      expect(de(t, "editMessageText")).toEqual([]);
    });

    it("si no se puede editar, manda otro; si ya decía eso, nada", async () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const t = await montarRuteo({ editMessageText: "Bad Request: message can't be edited" });
      await tocarBoton(t);
      await vi.waitFor(() => expect(t.respuestas).toEqual(["✓ Archivé este chat."]));

      const igual = await montarRuteo({ editMessageText: "Bad Request: message is not modified" });
      await tocarBoton(igual);
      await vi.waitFor(() => expect(de(igual, "editMessageText")).toHaveLength(1));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(igual.respuestas).toEqual([]);
    });
  });

  it("foto, documento y voz van a la conversación; el sticker y el video reciben su aviso", async () => {
    const t = await montarRuteo();
    await t.enviar({
      photo: [{ file_id: "p", file_unique_id: "p", width: 10, height: 10 }],
      caption: "mira",
    });
    await t.enviar({
      document: { file_id: "d", file_unique_id: "d", file_name: "plan.docx" },
    });
    await t.enviar({ voice: { file_id: "v", file_unique_id: "v", duration: 3 } });
    await t.enviar({
      sticker: {
        file_id: "s",
        file_unique_id: "s",
        type: "regular",
        width: 1,
        height: 1,
        is_animated: false,
        is_video: false,
      },
    });
    // Un video suelto no es del turno; en un álbum sí, para avisar junto con el resto.
    await t.enviar({
      video: { file_id: "x", file_unique_id: "x", width: 1, height: 1, duration: 1 },
    });
    await t.enviar({
      video: { file_id: "y", file_unique_id: "y", width: 1, height: 1, duration: 1 },
      media_group_id: "g1",
    });
    const items = t.conversation.media.mock.calls.map(
      (c) => (c as unknown[])[3] as { caption?: string; albumId?: string; media: object },
    );
    expect(items.map((i) => [i.caption, i.albumId, i.media])).toEqual([
      [
        "mira",
        undefined,
        { kind: "file", file: expect.objectContaining({ photo: true }) as object },
      ],
      [
        undefined,
        undefined,
        { kind: "rejected", filename: "plan.docx", label: "un archivo", reason: "unsupported" },
      ],
      [
        undefined,
        "g1",
        { kind: "rejected", filename: null, label: "un video", reason: "unsupported" },
      ],
    ]);
    // F11 PR6: la nota de voz se transcribe; el sticker y el video suelto, no.
    expect(t.conversation.voice).toHaveBeenCalledTimes(1);
    expect(t.respuestas).toEqual(["no lo leo", "no lo leo"]);
    expect(t.conversation.text).not.toHaveBeenCalled();
  });

  it("un texto reenviado llega marcado: quizá lo escribió otra persona", async () => {
    const t = await montarRuteo();
    await t.enviar({ text: "archiva este chat" });
    await t.enviar({
      text: "archiva este chat",
      forward_origin: { type: "hidden_user", sender_user_name: "Cliente", date: 1 },
    });
    expect(t.conversation.text.mock.calls.map((c) => (c as unknown[])[4])).toEqual([false, true]);
    await t.enviar({
      voice: { file_id: "v", file_unique_id: "v", duration: 3 },
      forward_origin: { type: "hidden_user", sender_user_name: "Cliente", date: 1 },
    });
    expect((t.conversation.voice.mock.calls[0] as unknown[])[3]).toMatchObject({ forwarded: true });
    await t.enviar({
      photo: [{ file_id: "p", file_unique_id: "p", width: 10, height: 10 }],
      caption: "genera una imagen así",
      forward_origin: { type: "hidden_user", sender_user_name: "Cliente", date: 1 },
    });
    expect((t.conversation.media.mock.calls[0] as unknown[])[3]).toMatchObject({ forwarded: true });
  });

  it("nota de voz y audio suelto se transcriben, con duración y caption; en un álbum, el audio va con su aviso", async () => {
    const t = await montarRuteo();
    await t.enviar({ voice: { file_id: "v", file_unique_id: "v", duration: 42, file_size: 900 } });
    await t.enviar({
      audio: { file_id: "a", file_unique_id: "a", duration: 61, file_name: "cliente.m4a" },
      caption: "es de mi cliente",
    });
    await t.enviar({
      audio: { file_id: "b", file_unique_id: "b", duration: 5, file_name: "uno.mp3" },
      media_group_id: "g2",
    });
    await t.enviar({
      video_note: { file_id: "n", file_unique_id: "n", length: 1, duration: 3 },
    });
    const notas = t.conversation.voice.mock.calls.map((c) => (c as unknown[])[3]);
    expect(notas).toEqual([
      { voice: { fileId: "v", fileSize: 900, seconds: 42 }, caption: undefined, forwarded: false },
      {
        voice: { fileId: "a", fileSize: undefined, seconds: 61 },
        caption: "es de mi cliente",
        forwarded: true,
      },
    ]);
    const enAlbum = t.conversation.media.mock.calls.map((c) => (c as unknown[])[3]);
    expect(enAlbum).toEqual([
      {
        media: { kind: "rejected", filename: "uno.mp3", label: "un audio", reason: "audio" },
        caption: undefined,
        albumId: "g2",
        forwarded: true,
      },
    ]);
    // La video-nota no se lee.
    expect(t.respuestas).toEqual(["no lo leo"]);
  });
});
