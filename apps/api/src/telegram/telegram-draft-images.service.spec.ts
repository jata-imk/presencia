import type { PublicationCardDto } from "@presencia/shared";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CardChangeEvents } from "../realtime/change-events.js";
import type { TelegramDraftImagesService } from "./telegram-draft-images.service.js";
import { copy } from "./telegram.copy.js";

// F12.9 PR6: la imagen de un borrador pedida desde Telegram llega a ese tema una sola
// vez, como foto o como álbum, o llega el aviso de que no se pudo.

let Service: typeof TelegramDraftImagesService;
let SWEEP_MS: number;

beforeAll(async () => {
  try {
    process.loadEnvFile("../../.env");
  } catch {
    // sin .env: se usa el process.env tal cual (CI)
  }
  ({ TelegramDraftImagesService: Service, DRAFT_IMAGE_SWEEP_MS: SWEEP_MS } =
    await import("./telegram-draft-images.service.js"));
});

const USER = "u1";
const CARD = "card-1";
const CHAT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const VISUAL = { archetype: "visual_first", caption: "c", hashtags: [] };

const card = (status: string, content: object, slideIds?: string[]) =>
  ({
    id: CARD,
    network: "instagram",
    content: { ...VISUAL, ...content },
    imageJob: { id: "tanda-1", status, ...(slideIds ? { slideIds } : {}) },
  }) as unknown as PublicationCardDto;
const GENERANDO = card("generating", { assetIds: [] });

function montar() {
  let actual: PublicationCardDto | null = GENERANDO;
  const send = () =>
    vi.fn<(...args: unknown[]) => Promise<never>>(() => Promise.resolve({} as never));
  const api = { sendMessage: send(), sendPhoto: send(), sendMediaGroup: send() };
  const cards = { findDto: vi.fn(() => Promise.resolve(actual)) };
  const events = new CardChangeEvents();
  const service = new Service(
    events,
    cards as never,
    {
      find: (_tx: unknown, id: string) => Promise.resolve({ id, mimeType: "image/png" }),
      readBytes: () => Promise.resolve(new Uint8Array([1])),
    } as never,
    { runWithTenant: (_u: string, fn: (tx: unknown) => unknown) => fn({}) } as never,
  );
  service.onModuleInit();
  service.attach(api);
  service.expect({
    userId: USER,
    chatId: CHAT,
    cardId: CARD,
    place: { telegramChatId: 99, threadId: 7 },
  });
  const settle = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
    await vi.advanceTimersByTimeAsync(0);
  };
  return {
    service,
    api,
    cards,
    settle,
    set: (next: PublicationCardDto | null) => void (actual = next),
    changes: async (next: PublicationCardDto | null, times = 1) => {
      actual = next;
      for (let i = 0; i < times; i++) events.changed({ userId: USER, cardId: CARD });
      await settle();
    },
  };
}

describe("TelegramDraftImagesService", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("mientras se genera no manda nada; al terminar, una foto y una sola vez", async () => {
    const t = montar();
    await t.settle();
    await t.changes(GENERANDO);
    expect(t.api.sendPhoto).not.toHaveBeenCalled();
    await t.changes(card("done", { assetIds: ["a"] }), 2);
    expect(t.api.sendPhoto).toHaveBeenCalledTimes(1);
    expect(t.api.sendPhoto).toHaveBeenCalledWith(
      99,
      expect.anything(),
      expect.objectContaining({
        message_thread_id: 7,
        caption: expect.stringContaining("está lista") as string,
      }),
    );
    await t.changes(card("done", { assetIds: ["a"] }));
    expect(t.api.sendPhoto).toHaveBeenCalledTimes(1);
    // El botón de antes, tocado después: esa tanda ya llegó.
    t.service.expect({
      userId: USER,
      chatId: CHAT,
      cardId: CARD,
      place: { telegramChatId: 99, threadId: 7 },
    });
    await t.settle();
    expect(t.api.sendPhoto).toHaveBeenCalledTimes(1);
    t.service.onModuleDestroy();
  });

  it("un carrusel llega como álbum, sin la foto que ya estaba, y dice cuántas faltaron", async () => {
    const t = montar();
    await t.settle();
    const slides = [
      { id: "s1", assetId: "suya" },
      { id: "s2", assetId: "b" },
      { id: "s3", assetId: "c" },
      { id: "s4" },
    ];
    await t.changes(card("done", { assetIds: ["suya", "b", "c"], slides }, ["s2", "s3", "s4"]));
    expect(t.api.sendMediaGroup).toHaveBeenCalledTimes(1);
    expect(t.api.sendMediaGroup.mock.calls[0]![1]).toHaveLength(2);
    const text = String(t.api.sendMessage.mock.calls[0]![1]);
    expect(text).toContain(copy.draftImageReady("Instagram", 2));
    expect(text).toContain(copy.draftImagesMissing(1));
    t.service.onModuleDestroy();
  });

  it.each([
    ["failed", () => copy.draftImageFailed("Instagram")],
    ["blocked", () => copy.draftImageBlocked("Instagram")],
  ])("si terminó en %s, lo dice", async (status, text) => {
    const t = montar();
    await t.settle();
    await t.changes(card(status, { assetIds: [] }));
    expect(String(t.api.sendMessage.mock.calls[0]![1])).toContain(text());
    expect(t.api.sendPhoto).not.toHaveBeenCalled();
    t.service.onModuleDestroy();
  });

  it("si se perdió el aviso, la entrega el barrido; si borraron el borrador, nada", async () => {
    const t = montar();
    await t.settle();
    t.set(card("done", { assetIds: ["a"] }));
    await vi.advanceTimersByTimeAsync(SWEEP_MS);
    await t.settle();
    expect(t.api.sendPhoto).toHaveBeenCalledTimes(1);
    t.service.onModuleDestroy();

    const borrado = montar();
    await borrado.settle();
    await borrado.changes(null);
    expect(borrado.api.sendMessage).not.toHaveBeenCalled();
    borrado.service.onModuleDestroy();
  });

  it("si Telegram no acepta la foto, avisa que está en el borrador", async () => {
    const t = montar();
    await t.settle();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    t.api.sendPhoto.mockRejectedValueOnce(new Error("PHOTO_INVALID"));
    await t.changes(card("done", { assetIds: ["a"] }));
    expect(String(t.api.sendMessage.mock.calls[0]![1])).toContain(
      copy.draftImageNoPhoto("Instagram"),
    );
    // Esa no llegó: el botón, otra vez, sí la manda.
    t.service.expect({
      userId: USER,
      chatId: CHAT,
      cardId: CARD,
      place: { telegramChatId: 99, threadId: 7 },
    });
    await t.settle();
    expect(t.api.sendPhoto).toHaveBeenCalledTimes(2);
    t.service.onModuleDestroy();
  });
});
