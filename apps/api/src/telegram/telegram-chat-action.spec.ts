import { describe, expect, it, vi } from "vitest";
import type { ChatSummary } from "@presencia/shared";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import { TelegramChatAction } from "./telegram-chat-action.js";

vi.mock("./telegram-bot.service.js", () => ({ TelegramBotService: class {} }));
vi.mock("./telegram-links.service.js", () => ({ TelegramLinksService: class {} }));
vi.mock("../chat/chat.service.js", () => ({ ChatService: class {} }));

// F12.9 PR5 (ADR-033): «continúa este chat en Telegram», pedido en el chat.

const CONTEXT = { userId: "u", chatId: "11111111-0000-4000-8000-000000000000" };
const chat = (over: Partial<ChatSummary>) => ({ archivedAt: null, ...over }) as ChatSummary;
const OPEN = [
  chat({ id: CONTEXT.chatId, title: "Ideas" }),
  chat({ id: "22222222-0000-4000-8000-000000000000", title: "Lanzamiento" }),
];
const OLD = [chat({ id: "33333333-0000-4000-8000-000000000000", title: "Viejo", archivedAt: "x" })];

function setup(connected = true) {
  const registry = new ActionRegistry();
  const findImage = () => Promise.resolve("no-encontrada" as const);
  const continueChat = vi.fn(() => Promise.resolve({ url: "https://t.me/presencia_bot" }));
  new TelegramChatAction(
    registry,
    {
      listChats: () => Promise.resolve(OPEN),
      listArchivedChats: () => Promise.resolve(OLD),
    } as never,
    { activeExternalId: () => Promise.resolve(connected ? "99" : null) } as never,
    { continueChat } as never,
  ).onModuleInit();
  const handler = registry.get("continuar_en_telegram")!;
  const prepare = (other?: string) =>
    handler.prepare(
      { ...CONTEXT, findImage },
      {
        accion: "continuar_en_telegram",
        pedido: "",
        ...(other ? { chat: other } : {}),
      },
    );
  return { handler, prepare, continueChat };
}

describe("continuar_en_telegram", () => {
  it("este chat u otro, y la tarjeta hecha lleva al bot", async () => {
    const { handler, prepare, continueChat } = setup();
    expect(await prepare()).toMatchObject({ title: "Seguir este chat en tu Telegram" });
    const ready = await prepare("Lanzamiento");
    expect(ready).toMatchObject({ title: "Seguir el chat «Lanzamiento» en tu Telegram" });
    const done = await handler.run(CONTEXT, ready.kind === "ready" ? ready.data : null);
    expect(continueChat).toHaveBeenCalledWith("u", OPEN[1]!.id);
    expect(done.link).toBe("https://t.me/presencia_bot");
  });

  it("sin Telegram conectado dice dónde se conecta; uno archivado, que se desarchive", async () => {
    expect(await setup(false).prepare()).toMatchObject({
      kind: "invalid",
      reason: expect.stringContaining("/configuracion/canales") as string,
    });
    expect(await setup().prepare("Viejo")).toMatchObject({ kind: "invalid" });
  });
});
