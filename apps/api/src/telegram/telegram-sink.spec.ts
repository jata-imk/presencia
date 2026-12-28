import type { UIMessageChunk } from "ai";
import type { AppActionOutput } from "@presencia/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TurnStream } from "../chat/turn-sink.js";
import { copy } from "./telegram.copy.js";
import { parseImageCallbackData } from "./telegram-image-callback.js";
import { TelegramSink, buttonUrlAllowed } from "./telegram-sink.js";

// Cómo se ve un turno en Telegram (F11 PR4): el draft mientras corre (con su
// línea de paso y su ritmo), y lo que se queda: la respuesta en HTML, las
// fuentes, las cards y la nota de detenida o fallida con "Reintentar". Con un
// stream y un cliente de mentira: lo que el turno guarda lo prueba
// chat.service.spec.

const USER_MESSAGE = "11111111-2222-4333-8444-555555555555";

/** Un stream que suelta los chunks cuando el caso lo pide. */
function streamControlado() {
  const queue: (UIMessageChunk | null)[] = [];
  let wake: (() => void) | null = null;
  const push = (chunk: UIMessageChunk | null) => {
    queue.push(chunk);
    wake?.();
  };
  const stream: TurnStream = {
    pipeUIMessageStreamToResponse: () => Promise.reject(new Error("no aplica")),
    toUIMessageStream: () =>
      (async function* () {
        for (;;) {
          while (queue.length === 0) await new Promise<void>((r) => (wake = r));
          const next = queue.shift()!;
          if (next === null) return;
          yield next;
        }
      })(),
  };
  return { stream, push, end: () => push(null) };
}

function apiFalsa() {
  return {
    sendMessage: vi.fn<(...args: unknown[]) => Promise<never>>(() =>
      Promise.resolve({ message_id: 1 } as never),
    ),
    sendMessageDraft: vi.fn<(...args: unknown[]) => Promise<true>>(() => Promise.resolve(true)),
  };
}

function sink(api: ReturnType<typeof apiFalsa>, webUrl = "http://localhost:5173") {
  return new TelegramSink({
    api: api,
    place: { telegramChatId: 99, threadId: 7 },
    chatId: "chat-1",
    userMessageId: USER_MESSAGE,
    draftId: 42,
    webUrl,
    draftIntervalMs: 1_000,
  });
}

const texto = (id: string, ...deltas: string[]): UIMessageChunk[] => [
  { type: "text-start", id },
  ...deltas.map((delta) => ({ type: "text-delta" as const, id, delta })),
  { type: "text-end", id },
];

/** Los textos que quedaron en el chat, en orden. */
const enviados = (api: ReturnType<typeof apiFalsa>) => api.sendMessage.mock.calls.map((c) => c[1]);

describe("TelegramSink", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("la respuesta queda en HTML en su tema, sin vista previa de enlaces", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const c of texto("t1", "**Hola**", ", aquí tienes tus ideas.")) push(c);
    end();
    await entrega;

    expect(s.delivered).toBe(true);
    expect(api.sendMessage).toHaveBeenCalledTimes(1);
    expect(api.sendMessage).toHaveBeenCalledWith(99, "<b>Hola</b>, aquí tienes tus ideas.", {
      message_thread_id: 7,
      link_preview_options: { is_disabled: true },
      parse_mode: "HTML",
    });
  });

  it("el draft: 'Pensando…' al empezar, el paso mientras no hay texto, y uno por segundo", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    await vi.advanceTimersByTimeAsync(0);
    // El primero, "Pensando…" y con el botón de detener.
    expect(api.sendMessageDraft).toHaveBeenNthCalledWith(1, 99, 42, "<i>Pensando…</i>", {
      message_thread_id: 7,
      can_stop: true,
      parse_mode: "HTML",
    });

    push({ type: "tool-input-start", toolCallId: "c1", toolName: "buscar_en_web" });
    push({
      type: "tool-input-available",
      toolCallId: "c1",
      toolName: "buscar_en_web",
      input: { consulta: "café en Mérida" },
    });
    await vi.advanceTimersByTimeAsync(1_000);
    expect(api.sendMessageDraft.mock.calls.at(-1)?.[2]).toBe("<i>Buscando 'café en Mérida'…</i>");

    // Sin cambios, no se vuelve a mandar.
    const antes = api.sendMessageDraft.mock.calls.length;
    await vi.advanceTimersByTimeAsync(3_000);
    expect(api.sendMessageDraft.mock.calls.length).toBe(antes);

    push({
      type: "tool-output-available",
      toolCallId: "c1",
      output: { estado: "sin_resultados", resultados: [] },
    });
    for (const c of texto("t1", "Según **lo que", " encontré**")) push(c);
    await vi.advanceTimersByTimeAsync(1_000);
    // Markdown a medias, HTML cerrado.
    expect(api.sendMessageDraft.mock.calls.at(-1)?.[2]).toBe("Según <b>lo que encontré</b>");

    end();
    await entrega;
  });

  it("detener: avisa al turno, y lo que alcanzó a escribirse queda con la nota y 'Reintentar'", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const corte = vi.fn();
    s.onGone(corte);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const c of texto("t1", "Primera idea")) push(c);
    s.stop();
    expect(s.gone).toBe(true);
    expect(corte).toHaveBeenCalledTimes(1);
    push({ type: "abort" });
    end();
    await entrega;

    expect(enviados(api)).toEqual(["Primera idea", `<i>${copy.stoppedNote}</i>`]);
    expect(api.sendMessage.mock.calls[1]?.[2]).toMatchObject({
      reply_markup: {
        inline_keyboard: [[{ text: "Reintentar", callback_data: `retry:${USER_MESSAGE}` }]],
      },
    });
    // Detener después de entregar ya no hace nada.
    s.stop();
    expect(corte).toHaveBeenCalledTimes(1);
  });

  it("un turno que falla deja el aviso con 'Reintentar'", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    push({
      type: "error",
      errorText: "Algo salió mal generando la respuesta. Inténtalo de nuevo.",
    });
    end();
    await entrega;
    expect(enviados(api)).toEqual([copy.turnFailed]);
    expect(api.sendMessage.mock.calls[0]?.[2]).toMatchObject({
      reply_markup: { inline_keyboard: [[{ callback_data: `retry:${USER_MESSAGE}` }]] },
    });
  });

  it("las fuentes van al final de la respuesta", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    push({ type: "tool-input-start", toolCallId: "b1", toolName: "buscar_en_web" });
    push({
      type: "tool-output-available",
      toolCallId: "b1",
      output: {
        searchId: null,
        consulta: "festival",
        estado: "ok",
        resultados: [
          {
            titulo: "Festival & más",
            url: "https://diario.mx/f",
            dominio: "diario.mx",
            fragmento: "",
            fecha: null,
          },
          {
            titulo: "Otra",
            url: "https://otro.mx/x",
            dominio: "otro.mx",
            fragmento: "",
            fecha: null,
          },
        ],
      },
    });
    for (const c of texto("t1", "Es el sábado ([Diario](https://diario.mx/f)).")) push(c);
    end();
    await entrega;
    expect(enviados(api)).toEqual([
      'Es el sábado (<a href="https://diario.mx/f">Diario</a>).\n\n<b>Fuentes</b>\n• <a href="https://diario.mx/f">Festival &amp; más</a> · diario.mx',
    ]);
  });

  it("si cambió la memoria, la respuesta cierra diciéndolo (F12.7 PR7b)", async () => {
    const actualizar = async (output: object, reply: string) => {
      const api = apiFalsa();
      const s = sink(api);
      const { stream, push, end } = streamControlado();
      const entrega = s.deliver(stream, {});
      push({ type: "tool-input-start", toolCallId: "m1", toolName: "actualizar_memoria" });
      push({ type: "tool-output-available", toolCallId: "m1", output });
      for (const c of texto("t1", reply)) push(c);
      end();
      await entrega;
      return enviados(api);
    };
    expect(await actualizar({ estado: "cambiada", ahora: "Vende pan & café" }, "Listo.")).toEqual([
      "Listo.\n\n<i>Actualicé tu memoria: Vende pan &amp; café</i>",
    ]);
    expect(await actualizar({ estado: "sin_permiso" }, "¿Lo cambio?")).toEqual(["¿Lo cambio?"]);
  });

  it("una card: su mensaje con la red y el texto; el botón solo con una URL que Telegram acepta", async () => {
    const card = {
      type: "tool-output-available" as const,
      toolCallId: "k1",
      output: {
        cardId: "card-1",
        network: "instagram",
        status: "draft",
        content: {
          archetype: "visual_first",
          caption: "Café de olla <3",
          hashtags: ["cafe"],
          assetIds: [],
          slides: [],
        },
      },
    };
    for (const [webUrl, conBoton] of [
      ["http://localhost:5173", false],
      ["https://presencia.josetejero.com", true],
    ] as const) {
      const api = apiFalsa();
      const s = sink(api, webUrl);
      const { stream, push, end } = streamControlado();
      const entrega = s.deliver(stream, {});
      push({ type: "tool-input-start", toolCallId: "k1", toolName: "crear_borrador_visual" });
      push(card);
      for (const c of texto("t1", "Va tu borrador.")) push(c);
      end();
      await entrega;
      const [respuesta, tarjeta] = enviados(api);
      expect(respuesta).toBe("Va tu borrador.");
      expect(tarjeta).toContain("📝 <b>Borrador para Instagram</b>");
      expect(tarjeta).toContain("Café de olla &lt;3");
      const opciones = api.sendMessage.mock.calls[1]?.[2] as { reply_markup?: unknown };
      if (conBoton) {
        expect(opciones.reply_markup).toEqual({
          inline_keyboard: [[{ text: "Abrir en Presencia", url: `${webUrl}/chats/chat-1` }]],
        });
      } else {
        expect(opciones.reply_markup).toBeUndefined();
        expect(tarjeta).toContain(`Ábrelo en Presencia: ${webUrl}/chats/chat-1`);
      }
    }
  });

  // F12 PR11a-2b (diseño 2.4 de rd-telegram.jsx): la imagen propuesta llega
  // como texto con "Abrir en Presencia"; la que pasó el tope no se manda.
  it("una imagen propuesta: texto plano con la proporción y el botón al chat", async () => {
    const imagen = (id: string, output: unknown): UIMessageChunk[] => [
      { type: "tool-input-start", toolCallId: id, toolName: "crear_imagen" },
      { type: "tool-output-available", toolCallId: id, output },
    ];
    for (const [webUrl, conBoton] of [
      ["http://localhost:5173", false],
      ["https://presencia.josetejero.com", true],
    ] as const) {
      const api = apiFalsa();
      const s = sink(api, webUrl);
      const { stream, push, end } = streamControlado();
      const entrega = s.deliver(stream, {});
      for (const c of texto("t1", "Va una idea para tu fondo.")) push(c);
      for (const c of imagen("i1", {
        proposalId: "11111111-1111-4111-8111-111111111111",
        description: "Acuarela lila & azul <suave>",
        aspectRatio: "4:5",
        proposedAt: "2026-12-02T18:00:00.000Z",
      }))
        push(c);
      for (const c of imagen("i2", { proposalId: null, limite: true })) push(c);
      end();
      await entrega;
      const mandados = enviados(api);
      expect(mandados).toHaveLength(2);
      expect(mandados[1]).toBe(
        [
          "Te propongo esta imagen:",
          "Acuarela lila &amp; azul &lt;suave&gt;",
          "Proporción: 4:5",
          ...(conBoton ? [] : [`Ábrelo en Presencia: ${webUrl}/chats/chat-1`]),
        ].join("\n\n"),
      );
      const opciones = api.sendMessage.mock.calls[1]?.[2] as { reply_markup?: unknown };
      expect(opciones.reply_markup).toEqual(
        conBoton
          ? { inline_keyboard: [[{ text: "Abrir en Presencia", url: `${webUrl}/chats/chat-1` }]] }
          : undefined,
      );
    }
  });

  it("una que parte de otra imagen lo dice; la que no la encontró no se manda", async () => {
    const api = apiFalsa();
    const s = sink(api, "https://presencia.josetejero.com");
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const [id, output] of [
      [
        "i1",
        {
          proposalId: "11111111-1111-4111-8111-111111111111",
          description: "Quita el fondo",
          aspectRatio: "4:5",
          proposedAt: "2026-12-20T18:00:00.000Z",
          reference: { use: "edit", attachmentId: "22222222-2222-4222-8222-222222222222" },
        },
      ],
      ["i2", { proposalId: null, sinReferencia: "no-encontrada" }],
    ] as const) {
      push({ type: "tool-input-start", toolCallId: id, toolName: "crear_imagen" });
      push({ type: "tool-output-available", toolCallId: id, output });
    }
    end();
    await entrega;
    const mandados = enviados(api);
    expect(mandados).toHaveLength(1);
    expect(mandados[0]).toContain("Quita el fondo\n\nA partir de tu imagen\n\nProporción: 4:5");
  });

  it("una respuesta que solo trae la imagen no es una respuesta vacía", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    push({ type: "tool-input-start", toolCallId: "i1", toolName: "crear_imagen" });
    push({
      type: "tool-output-available",
      toolCallId: "i1",
      output: {
        proposalId: "11111111-1111-4111-8111-111111111111",
        description: "Fondo lila",
        aspectRatio: "1:1",
        proposedAt: "2026-12-02T18:00:00.000Z",
      },
    });
    push({ type: "finish", finishReason: "stop" });
    end();
    await entrega;
    const mandados = enviados(api);
    expect(mandados).toHaveLength(1);
    expect(mandados[0]).toContain("Te propongo esta imagen:");
    expect(mandados).not.toContain(copy.emptyReply);
  });

  describe("F12 PR11b: generar la imagen aquí", () => {
    const CHAT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
    const PROPUESTA = "11111111-1111-4111-8111-111111111111";
    const DIRECTA = "22222222-2222-5222-8222-222222222222";
    const ANTERIOR = "33333333-3333-4333-8333-333333333333";
    const imagen = (id: string, output: unknown): UIMessageChunk[] => [
      { type: "tool-input-start", toolCallId: id, toolName: "crear_imagen" },
      { type: "tool-output-available", toolCallId: id, output },
    ];
    const propuesta = (proposalId: string, extra: object = {}) => ({
      proposalId,
      description: "Fondo lila",
      aspectRatio: "1:1",
      proposedAt: "2026-12-02T18:00:00.000Z",
      ...extra,
    });

    function conImagenes(webUrl: string, price: number | null = 2) {
      const api = apiFalsa();
      const images = {
        price: vi.fn(() => Promise.resolve(price)),
        expect: vi.fn<(proposalId: string) => void>(),
        expectDraft: vi.fn<(cardId: string) => void>(),
      };
      const s = new TelegramSink({
        api,
        place: { telegramChatId: 99, threadId: 7 },
        chatId: CHAT,
        userMessageId: USER_MESSAGE,
        draftId: 42,
        webUrl,
        draftIntervalMs: 1_000,
        images,
      });
      return { api, images, s };
    }

    async function turno(s: TelegramSink, ...outputs: unknown[]) {
      const { stream, push, end } = streamControlado();
      const entrega = s.deliver(stream, {});
      for (const c of texto("t1", "Va.")) push(c);
      outputs.forEach((output, i) => {
        for (const c of imagen(`i${String(i)}`, output)) push(c);
      });
      end();
      await entrega;
    }

    it("la propuesta trae «Generar · X% de tu cuota» arriba de «Abrir en Presencia»", async () => {
      const webUrl = "https://presencia.josetejero.com";
      const { api, images, s } = conImagenes(webUrl, 2.5);
      await turno(s, propuesta(PROPUESTA));
      const opciones = api.sendMessage.mock.calls[1]?.[2] as {
        reply_markup: {
          inline_keyboard: { text: string; callback_data?: string; url?: string }[][];
        };
      };
      const [generar, abrir] = opciones.reply_markup.inline_keyboard;
      expect(generar).toEqual([
        { text: "Generar · 2.5% de tu cuota", callback_data: expect.any(String) as unknown },
      ]);
      expect(parseImageCallbackData(generar![0]!.callback_data!)).toEqual({
        chatId: CHAT,
        proposalId: PROPUESTA,
      });
      expect(abrir).toEqual([{ text: "Abrir en Presencia", url: `${webUrl}/chats/${CHAT}` }]);
      expect(images.expect).not.toHaveBeenCalled();
    });

    it("en dev el enlace va en el texto, y «Generar» (un callback) se queda", async () => {
      const { api, s } = conImagenes("http://localhost:5173", null);
      await turno(s, propuesta(PROPUESTA));
      expect(enviados(api)[1]).toContain(
        `Ábrelo en Presencia: http://localhost:5173/chats/${CHAT}`,
      );
      const opciones = api.sendMessage.mock.calls[1]?.[2] as {
        reply_markup: { inline_keyboard: { text: string }[][] };
      };
      // Sin precio, el botón dice solo "Generar".
      expect(opciones.reply_markup.inline_keyboard).toEqual([
        [{ text: "Generar", callback_data: expect.any(String) as unknown }],
      ]);
    });

    it("la directa y la propuesta anterior que se genera esperan su foto, sin mensaje propio", async () => {
      const { api, images, s } = conImagenes("http://localhost:5173");
      await turno(
        s,
        propuesta(DIRECTA, { directa: true }),
        { proposalId: null, generaPropuesta: ANTERIOR, estado: "generando" },
        // No salió (sin cuota): ni mensaje ni espera.
        { proposalId: null, generaPropuesta: ANTERIOR, sinGenerar: "cuota" },
      );
      expect(enviados(api)).toEqual(["Va."]);
      expect(images.expect.mock.calls).toEqual([[DIRECTA], [ANTERIOR]]);
      // El precio se lee solo si hay una propuesta que lo anuncie.
      expect(images.price).not.toHaveBeenCalled();
    });

    it("la directa rehecha que reusó la suya ya lista no espera otra foto (review del PR 14)", async () => {
      const { api, images, s } = conImagenes("http://localhost:5173");
      await turno(s, propuesta(DIRECTA, { directa: true, reusada: "lista" }));
      expect(enviados(api)).toEqual(["Va."]);
      expect(images.expect).not.toHaveBeenCalled();
    });

    it("la directa que no salió es una propuesta: lleva «Generar» y no espera nada", async () => {
      const { api, images, s } = conImagenes("http://localhost:5173");
      await turno(s, propuesta(DIRECTA, { sinGenerar: "tope" }), propuesta(PROPUESTA));
      expect(enviados(api)).toHaveLength(3);
      expect(images.expect).not.toHaveBeenCalled();
      // Una sola lectura del precio para las dos.
      expect(images.price).toHaveBeenCalledTimes(1);
    });
  });

  it("si Telegram no acepta el HTML, el mismo texto llega sin formato", async () => {
    const api = apiFalsa();
    api.sendMessage.mockRejectedValueOnce(new Error("Bad Request: can't parse entities: x"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const c of texto("t1", "**Tom & Jerry**")) push(c);
    end();
    await entrega;
    expect(api.sendMessage).toHaveBeenCalledTimes(2);
    expect(api.sendMessage.mock.calls[1]?.[1]).toBe("Tom & Jerry");
    expect(api.sendMessage.mock.calls[1]?.[2]).not.toHaveProperty("parse_mode");
  });

  it("sin tema (Telegram X): sin message_thread_id", async () => {
    const api = apiFalsa();
    const s = new TelegramSink({
      api: api,
      place: { telegramChatId: 99, threadId: null },
      chatId: "chat-1",
      userMessageId: USER_MESSAGE,
      draftId: 1,
      webUrl: "http://localhost:5173",
    });
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const c of texto("t1", "Hola")) push(c);
    end();
    await entrega;
    expect(api.sendMessage.mock.calls[0]?.[2]).not.toHaveProperty("message_thread_id");
  });
});

describe("TelegramSink · detener y el ritmo del draft", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("detener con la respuesta ya completa no la vuelve detenida", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    for (const c of texto("t1", "Respuesta completa")) push(c);
    push({ type: "finish", finishReason: "stop" });
    await vi.advanceTimersByTimeAsync(0);
    s.stop();
    end();
    await entrega;
    expect(enviados(api)).toEqual(["Respuesta completa"]);
  });

  // F12.9 PR2 (ADR-033).
  describe("un cambio en la app", () => {
    const ACCION = "11111111-1111-4111-8111-111111111111";
    const base = {
      accionId: ACCION,
      accion: "archivar_chat" as const,
      resumen: "Archivar este chat",
    };
    const hecha = { estado: "hecha" as const, ...base, resultado: "Archivé este chat." };
    const pedir = (id: string, output?: unknown): UIMessageChunk[] => [
      { type: "tool-input-start", toolCallId: id, toolName: "hacer_en_presencia" },
      ...(output ? [{ type: "tool-output-available" as const, toolCallId: id, output }] : []),
    ];
    function montar(savedActions?: () => Promise<AppActionOutput[]>) {
      const api = apiFalsa();
      const s = new TelegramSink({
        api,
        place: { telegramChatId: 99, threadId: 7 },
        chatId: "chat-1",
        userMessageId: USER_MESSAGE,
        draftId: 42,
        webUrl: "https://presencia.example",
        savedActions,
      });
      const { stream, push, end } = streamControlado();
      const correr = async (...chunks: UIMessageChunk[]) => {
        const entrega = s.deliver(stream, {});
        for (const c of chunks) push(c);
        end();
        await entrega;
      };
      return { api, s, correr };
    }

    it("la tarjeta va en su mensaje con botones, una vez aunque la pida dos", async () => {
      const { api, correr } = montar();
      const propuesta = { estado: "propuesta", ...base };
      await correr(...pedir("a", propuesta), ...pedir("b", propuesta));
      // Sola, tampoco es una respuesta vacía.
      expect(enviados(api)).toEqual(["<b>Archivar este chat</b>"]);
      const { reply_markup } = api.sendMessage.mock.calls[0]![2] as {
        reply_markup: { inline_keyboard: { text: string }[][] };
      };
      expect(reply_markup.inline_keyboard.flat().map((b) => b.text)).toEqual([
        "No",
        "Hacerlo",
        "Hacerlo y no volver a preguntar",
        "Abrir en Presencia",
      ]);
    });

    it("lo que ya se hizo es una línea de la respuesta", async () => {
      const { api, correr } = montar();
      await correr(...texto("t1", "Listo."), ...pedir("a", hecha));
      expect(enviados(api)).toEqual(["Listo.\n\n<i>✓ Archivé este chat.</i>"]);
    });

    it("sin tarjeta (ya estaba así), no manda nada más", async () => {
      const saved = vi.fn(() => Promise.resolve([]));
      const { api, correr } = montar(saved);
      await correr(...texto("t1", "Ya estaba."), ...pedir("a", { estado: "igual", motivo: "x" }));
      expect(enviados(api)).toEqual(["Ya estaba."]);
      expect(saved).not.toHaveBeenCalled();
    });

    it("detenida con el cambio en curso: dice que sí se hizo", async () => {
      const { api, correr } = montar(() => Promise.resolve([hecha]));
      await correr(...pedir("a"), { type: "abort" });
      expect(enviados(api)).toEqual([
        "<i>✓ Archivé este chat.</i>",
        "<i>Detuviste la respuesta.</i>",
      ]);
    });

    it("si la respuesta no se guardó, lo que ya se había hecho se dice igual", async () => {
      const { api, correr } = montar(() => Promise.resolve([]));
      await correr(...pedir("a", hecha), ...pedir("b"), { type: "abort" });
      expect(enviados(api)[0]).toContain("✓ Archivé este chat.");
    });

    it("si no se puede leer cómo quedó, la nota sale igual", async () => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      const { api, correr } = montar(() => Promise.reject(new Error("sin base")));
      await correr(...pedir("a"), { type: "abort" });
      expect(enviados(api)).toEqual(["<i>Detuviste la respuesta.</i>"]);
    });
  });

  it("después de detener no sale ni un draft más", async () => {
    const api = apiFalsa();
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    await vi.advanceTimersByTimeAsync(0);
    s.stop();
    const antes = api.sendMessageDraft.mock.calls.length;
    for (const c of texto("t1", "algo que alcanzó a llegar")) push(c);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(api.sendMessageDraft.mock.calls.length).toBe(antes);
    end();
    await entrega;
  });

  it("un draft que se saltó (el anterior seguía en camino) sale en el siguiente tick", async () => {
    const api = apiFalsa();
    let soltar!: () => void;
    api.sendMessageDraft.mockImplementationOnce(
      () => new Promise<true>((r) => (soltar = () => r(true))),
    );
    const s = sink(api);
    const { stream, push, end } = streamControlado();
    const entrega = s.deliver(stream, {});
    push({ type: "tool-input-start", toolCallId: "c1", toolName: "leer_enlace" });
    push({
      type: "tool-input-available",
      toolCallId: "c1",
      toolName: "leer_enlace",
      input: { url: "https://www.diario.mx/nota" },
    });
    // El "Pensando…" sigue en camino: este tick se salta.
    await vi.advanceTimersByTimeAsync(1_000);
    expect(api.sendMessageDraft).toHaveBeenCalledTimes(1);
    soltar();
    // Sin chunks nuevos, el siguiente tick igual manda el paso.
    await vi.advanceTimersByTimeAsync(1_000);
    expect(api.sendMessageDraft.mock.calls.at(-1)?.[2]).toBe("<i>Leyendo diario.mx…</i>");
    end();
    await entrega;
  });
});

describe("buttonUrlAllowed", () => {
  it("solo dominios públicos", () => {
    expect(buttonUrlAllowed("https://presencia.josetejero.com/chats/1")).toBe(true);
    expect(buttonUrlAllowed("http://localhost:5173/chats/1")).toBe(false);
    expect(buttonUrlAllowed("http://127.0.0.1:5173")).toBe(false);
    expect(buttonUrlAllowed("javascript:alert(1)")).toBe(false);
  });
});
