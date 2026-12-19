import { beforeEach, describe, expect, it, vi } from "vitest";

// F12.7: el estilo por defecto es el de la voz de cada chat, y la card lo
// manda al generar. Una petición por chat, nunca la de otro.

const apiFetch = vi.fn<(path: string) => Promise<unknown>>();
vi.mock("./api.js", () => ({ apiFetch: (path: string) => apiFetch(path) }));

const { forgetImagesConfig, loadImagesConfig } = await import("./use-images-config.js");

beforeEach(() => {
  forgetImagesConfig();
  apiFetch.mockReset();
  apiFetch.mockImplementation((path) =>
    Promise.resolve({ defaultStyle: path.endsWith("chat-cafe") ? "ilus" : "foto" }),
  );
});

describe("use-images-config", () => {
  it("una petición por chat, compartida entre sus cards", async () => {
    const [a, b, propia] = await Promise.all([
      loadImagesConfig("chat-cafe"),
      loadImagesConfig("chat-cafe"),
      loadImagesConfig(null),
    ]);
    expect(a?.defaultStyle).toBe("ilus");
    expect(b).toBe(a);
    expect(propia?.defaultStyle).toBe("foto");
    expect(apiFetch.mock.calls.map(([path]) => path)).toEqual([
      "/api/images/config?chatId=chat-cafe",
      "/api/images/config",
    ]);
  });

  it("olvidar lo vuelve a pedir, y un fallo no se queda guardado", async () => {
    await loadImagesConfig("chat-cafe");
    forgetImagesConfig();
    apiFetch.mockRejectedValueOnce(new Error("503"));
    expect(await loadImagesConfig("chat-cafe")).toBeNull();
    expect((await loadImagesConfig("chat-cafe"))?.defaultStyle).toBe("ilus");
    expect(apiFetch).toHaveBeenCalledTimes(3);
  });
});
