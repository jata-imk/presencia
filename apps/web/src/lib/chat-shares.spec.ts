import { ATTACHMENT_TEXT_MAX_CHARS } from "@presencia/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchFileText } from "./chat-shares.js";

describe("fetchFileText", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (body: BodyInit, init?: ResponseInit) =>
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(body, init)));

  it("lee el archivo completo, con acentos partidos entre trozos", async () => {
    const [a, b] = [new Uint8Array([0x63, 0xc3]), new Uint8Array([0xa9])];
    answer(
      new ReadableStream({
        start(controller) {
          controller.enqueue(a);
          controller.enqueue(b);
          controller.close();
        },
      }),
    );
    expect(await fetchFileText("/x")).toEqual({ text: "cé", truncated: false });
  });

  it("se detiene en el tope, y lo dice", async () => {
    const cancel = vi.fn();
    answer(
      new ReadableStream({
        pull: (controller) => controller.enqueue(new Uint8Array(60_000).fill(97)),
        cancel,
      }),
    );
    const { text, truncated } = await fetchFileText("/x");
    expect(text).toHaveLength(ATTACHMENT_TEXT_MAX_CHARS);
    expect(truncated).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("falla si el enlace ya no abre", async () => {
    answer("{}", { status: 404 });
    await expect(fetchFileText("/x")).rejects.toThrow();
  });
});
