import { ConflictException, HttpException, HttpStatus } from "@nestjs/common";
import type { LibraryGenerationDto } from "@presencia/shared";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageBatchEvents } from "../realtime/image-batch-events.js";
import { copy } from "./telegram.copy.js";
import { ImageReferenceGoneException } from "../images/image-reference.js";
import { parseImageCallbackData } from "./telegram-image-callback.js";
import type { TelegramImagesService } from "./telegram-images.service.js";

let Service: typeof TelegramImagesService;
let IMAGE_WAIT_MS: number;
let IMAGE_WAIT_SWEEP_MS: number;
let clip: (text: string, max: number) => string;

beforeAll(async () => {
  try {
    process.loadEnvFile("../../.env");
  } catch {
    // sin .env: se usa el process.env tal cual (CI)
  }
  ({
    TelegramImagesService: Service,
    IMAGE_WAIT_MS,
    IMAGE_WAIT_SWEEP_MS,
    clip,
  } = await import("./telegram-images.service.js"));
});

// F12 PR11b: la foto de una imagen pedida desde Telegram llega al tema donde
// se pidió cuando termina (o el aviso si falló o la rechazaron), una sola vez;
// y "Generar" pide la imagen sin cobrar dos veces. Con el motor, los assets y
// Telegram de mentira: el motor lo prueba image-generation.service.spec.

const USER = "u1";
const CHAT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const PROPUESTA = "11111111-1111-4111-8111-111111111111";
const PLACE = { telegramChatId: 99, threadId: 7 };

function generacion(
  status: LibraryGenerationDto["status"],
  extra: Partial<LibraryGenerationDto> = {},
) {
  return {
    status,
    description: "Un atardecer en Progreso",
    aspectRatio: "4:5",
    assetId: status === "done" ? "asset-1" : null,
    ...extra,
  } as LibraryGenerationDto;
}

function montar() {
  let actual: LibraryGenerationDto | null = null;
  const images = {
    currentForProposal: vi.fn(() => Promise.resolve(actual)),
    requestFromChat: vi.fn(() => {
      actual = generacion("generating");
      return Promise.resolve(actual);
    }),
    config: vi.fn(() => Promise.resolve({ generatePercent: 2 })),
  };
  const assets = {
    find: vi.fn(() => Promise.resolve({ id: "asset-1", mimeType: "image/png" })),
    readBytes: vi.fn(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
  };
  const chat = {
    findImageProposal: vi.fn(() =>
      Promise.resolve({ proposalId: PROPUESTA, description: "Lo que propuso", aspectRatio: "1:1" }),
    ),
  };
  const api = {
    sendMessage: vi.fn<(...args: unknown[]) => Promise<never>>(() => Promise.resolve({} as never)),
    sendPhoto: vi.fn<(...args: unknown[]) => Promise<never>>(() => Promise.resolve({} as never)),
  };
  const events = new ImageBatchEvents();
  const service = new Service(
    events,
    images as never,
    assets as never,
    { runWithTenant: (_u: string, fn: (tx: unknown) => unknown) => fn({}) } as never,
    chat as never,
  );
  service.onModuleInit();
  service.attach(api);
  return {
    service,
    images,
    assets,
    chat,
    api,
    events,
    /** El worker terminó (o no) la imagen y avisó por el NOTIFY. */
    termina: async (next: LibraryGenerationDto | null) => {
      actual = next;
      events.changed({ userId: USER, batchId: "lote" });
      await vi.waitFor(() => undefined);
      await new Promise((r) => setTimeout(r, 0));
    },
    fija: (next: LibraryGenerationDto | null) => {
      actual = next;
    },
  };
}

const esperar = (service: TelegramImagesService) =>
  service.expect({ userId: USER, chatId: CHAT, requestId: PROPUESTA, place: PLACE });

const asentar = () => new Promise((r) => setTimeout(r, 0));

describe("TelegramImagesService · la foto al terminar", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("lista: sendPhoto en su tema, con el caption y una sola vez", async () => {
    const m = montar();
    m.fija(generacion("generating"));
    esperar(m.service);
    await asentar();
    expect(m.api.sendPhoto).not.toHaveBeenCalled();
    await m.termina(generacion("done"));
    // Un segundo aviso del mismo lote no la manda otra vez.
    await m.termina(generacion("done"));
    expect(m.api.sendPhoto).toHaveBeenCalledTimes(1);
    const [chatId, , opciones] = m.api.sendPhoto.mock.calls[0]!;
    expect(chatId).toBe(99);
    expect(opciones).toMatchObject({
      message_thread_id: 7,
      parse_mode: "HTML",
      caption: expect.stringContaining(copy.imageReady) as unknown,
    });
    expect((opciones as { caption: string }).caption).toContain("Un atardecer en Progreso");
    expect(m.service.pending).toBe(0);
  });

  it("si la hizo otro generador, lo dice en el mismo mensaje; si no, no dice nada", async () => {
    const m = montar();
    m.fija(generacion("done", { drawnBy: "Nano Banana 3", insteadOf: "Sunburst" }));
    esperar(m.service);
    await asentar();
    m.fija(generacion("done", { drawnBy: "Sunburst", insteadOf: null }));
    esperar(m.service);
    await asentar();
    const captions = m.api.sendPhoto.mock.calls.map(
      ([, , opciones]) => (opciones as { caption: string }).caption,
    );
    expect(captions).toHaveLength(2);
    expect(captions[0]).toContain("La hizo Nano Banana 3: Sunburst no respondió.");
    expect(captions[1]).not.toContain("no respondió");
  });

  it("falló: el aviso sin cobro, con «Reintentar» que es el mismo «Generar»", async () => {
    const m = montar();
    m.fija(generacion("generating"));
    esperar(m.service);
    await m.termina(generacion("failed"));
    expect(m.api.sendPhoto).not.toHaveBeenCalled();
    const [, texto, opciones] = m.api.sendMessage.mock.calls[0]!;
    expect(texto).toContain(copy.imageFailed);
    const teclado = (
      opciones as {
        reply_markup: { inline_keyboard: { text: string; callback_data?: string }[][] };
      }
    ).reply_markup.inline_keyboard;
    expect(teclado[0]![0]!.text).toBe(copy.retryButton);
    expect(parseImageCallbackData(teclado[0]![0]!.callback_data!)).toEqual({
      chatId: CHAT,
      proposalId: PROPUESTA,
    });
  });

  it("rechazada: el aviso del filtro, sin «Reintentar»", async () => {
    const m = montar();
    m.fija(generacion("generating"));
    esperar(m.service);
    await m.termina(generacion("blocked"));
    const [, texto, opciones] = m.api.sendMessage.mock.calls[0]!;
    expect(texto).toContain(copy.imageBlocked);
    expect(JSON.stringify(opciones)).not.toContain(copy.retryButton);
  });

  it("si ya estaba lista al registrar la espera (la carrera), se entrega en ese momento", async () => {
    const m = montar();
    m.fija(generacion("done"));
    esperar(m.service);
    await asentar();
    expect(m.api.sendPhoto).toHaveBeenCalledTimes(1);
  });

  it("sin espera, un lote que termina no manda nada (lo pedido en la web se queda en la web)", async () => {
    const m = montar();
    await m.termina(generacion("done"));
    expect(m.api.sendPhoto).not.toHaveBeenCalled();
    expect(m.images.currentForProposal).not.toHaveBeenCalled();
  });

  it("los avisos de otro usuario no leen nada", async () => {
    const m = montar();
    m.fija(generacion("generating"));
    esperar(m.service);
    await asentar();
    m.images.currentForProposal.mockClear();
    m.events.changed({ userId: "otro", batchId: "lote" });
    await asentar();
    expect(m.images.currentForProposal).not.toHaveBeenCalled();
  });

  it("la espera caduca: pasado el TTL, un aviso ya no entrega", async () => {
    vi.useFakeTimers();
    try {
      const m = montar();
      m.fija(generacion("generating"));
      esperar(m.service);
      await vi.advanceTimersByTimeAsync(IMAGE_WAIT_MS + 1);
      m.fija(generacion("done"));
      m.events.changed({ userId: USER, batchId: "lote" });
      await vi.advanceTimersByTimeAsync(0);
      expect(m.api.sendPhoto).not.toHaveBeenCalled();
      expect(m.service.pending).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sin aviso (se perdió el NOTIFY), el barrido de cada minuto la entrega", async () => {
    vi.useFakeTimers();
    try {
      const m = montar();
      m.fija(generacion("generating"));
      esperar(m.service);
      await vi.advanceTimersByTimeAsync(0);
      // Terminó, pero nadie avisó.
      m.fija(generacion("done"));
      await vi.advanceTimersByTimeAsync(IMAGE_WAIT_SWEEP_MS);
      expect(m.api.sendPhoto).toHaveBeenCalledTimes(1);
      expect(m.service.pending).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("una que murió sin avisar llega como fallida antes de soltar la espera", async () => {
    vi.useFakeTimers();
    try {
      const m = montar();
      m.fija(generacion("generating"));
      esperar(m.service);
      // El worker se cayó: hasta vencer sigue "generating"; luego el DTO la da por fallida.
      await vi.advanceTimersByTimeAsync(IMAGE_WAIT_MS - IMAGE_WAIT_SWEEP_MS);
      m.fija(generacion("failed"));
      await vi.advanceTimersByTimeAsync(IMAGE_WAIT_SWEEP_MS * 2);
      expect(m.api.sendMessage.mock.calls[0]?.[1]).toContain(copy.imageFailed);
      expect(m.service.pending).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("si la foto no sale, avisa que está lista en Biblioteca", async () => {
    const m = montar();
    m.api.sendPhoto.mockRejectedValueOnce(new Error("Bad Request: file too big"));
    m.fija(generacion("done", { drawnBy: "Nano Banana 3", insteadOf: "Sunburst" }));
    esperar(m.service);
    await asentar();
    await asentar();
    expect(m.api.sendMessage.mock.calls[0]?.[1]).toContain(copy.imageReadyNoPhoto);
    expect(m.api.sendMessage.mock.calls[0]?.[1]).toContain("La hizo Nano Banana 3");
  });

  it("sin el cliente del bot (canal apagado) no espera nada", () => {
    const m = montar();
    m.service.attach(null as never);
    (m.service as unknown as { api: null }).api = null;
    esperar(m.service);
    expect(m.service.pending).toBe(0);
  });
});

describe("TelegramImagesService · «Generar»", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const generar = (service: TelegramImagesService) =>
    service.generateFromButton(USER, CHAT, PROPUESTA, PLACE);

  it("nunca pedida: la pide con lo que propuso el asistente y espera la foto", async () => {
    const m = montar();
    await expect(generar(m.service)).resolves.toEqual({ toast: copy.imageStarted, done: true });
    expect(m.images.requestFromChat).toHaveBeenCalledWith(USER, CHAT, {
      requestId: PROPUESTA,
      description: "Lo que propuso",
      aspectRatio: "1:1",
    });
    expect(m.service.pending).toBe(1);
    await m.termina(generacion("done"));
    expect(m.api.sendPhoto).toHaveBeenCalledTimes(1);
  });

  it("falló antes: la pide otra vez con la descripción con que se pidió", async () => {
    const m = montar();
    m.fija(generacion("failed", { description: "Editada en la web" }));
    await generar(m.service);
    expect(m.images.requestFromChat).toHaveBeenCalledWith(USER, CHAT, {
      requestId: PROPUESTA,
      description: "Editada en la web",
      aspectRatio: "4:5",
    });
    expect(m.chat.findImageProposal).not.toHaveBeenCalled();
  });

  it("ya generándose: no pide otra, avisa y espera la foto", async () => {
    const m = montar();
    m.fija(generacion("generating"));
    await expect(generar(m.service)).resolves.toEqual({
      toast: copy.imageAlreadyGenerating,
      done: true,
    });
    expect(m.images.requestFromChat).not.toHaveBeenCalled();
    expect(m.service.pending).toBe(1);
  });

  it("ya lista: no pide otra y la manda", async () => {
    const m = montar();
    m.fija(generacion("done"));
    await expect(generar(m.service)).resolves.toEqual({
      toast: copy.imageAlreadyReady,
      done: true,
    });
    await asentar();
    expect(m.images.requestFromChat).not.toHaveBeenCalled();
    expect(m.api.sendPhoto).toHaveBeenCalledTimes(1);
  });

  it("la propuesta ya no existe: lo dice y el botón se va", async () => {
    const m = montar();
    m.chat.findImageProposal.mockResolvedValueOnce(null as never);
    await expect(generar(m.service)).resolves.toEqual({ toast: copy.imageGone, done: true });
    expect(m.images.requestFromChat).not.toHaveBeenCalled();
  });

  it("sin cuota: el aviso con el plan, y el botón se queda", async () => {
    const m = montar();
    m.images.requestFromChat.mockRejectedValueOnce(
      new HttpException({ code: "quota_exhausted" }, HttpStatus.PAYMENT_REQUIRED),
    );
    await expect(generar(m.service)).resolves.toEqual({ done: false });
    expect(m.api.sendMessage.mock.calls[0]?.[1]).toContain("/configuracion/plan");
    expect(m.service.pending).toBe(0);
  });

  it("el tope de 3: el mensaje del servidor en el globo, y el botón se queda", async () => {
    const m = montar();
    m.images.requestFromChat.mockRejectedValueOnce(
      new ConflictException("Ya tienes 3 imágenes generándose. Espera a que termine una."),
    );
    await expect(generar(m.service)).resolves.toEqual({
      toast: "Ya tienes 3 imágenes generándose. Espera a que termine una.",
      done: false,
    });
  });

  it("la imagen de la que partía ya no está: el globo lo dice y el botón se quita", async () => {
    const m = montar();
    m.images.requestFromChat.mockRejectedValueOnce(new ImageReferenceGoneException());
    await expect(generar(m.service)).resolves.toEqual({
      toast: new ImageReferenceGoneException().message,
      done: true,
    });
  });

  it("un error cualquiera: el globo genérico, sin lanzar", async () => {
    const m = montar();
    m.images.requestFromChat.mockRejectedValueOnce(new Error("se cayó la base"));
    await expect(generar(m.service)).resolves.toEqual({
      toast: copy.imageRequestFailed,
      done: false,
    });
  });

  it("el precio sale de la config; si falla, null", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const m = montar();
    await expect(m.service.price(USER)).resolves.toBe(2);
    m.images.config.mockRejectedValueOnce(new Error("x"));
    await expect(m.service.price(USER)).resolves.toBeNull();
  });
});

describe("clip", () => {
  it("cuenta como Telegram (UTF-16) y no parte un emoji", () => {
    expect(clip("hola", 10)).toBe("hola");
    const emojis = "😀".repeat(10); // 20 unidades
    const out = clip(emojis, 9);
    expect(out.length).toBeLessThanOrEqual(9);
    expect(out).toBe(`${"😀".repeat(4)}…`);
  });
});
