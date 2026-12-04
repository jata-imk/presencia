import { STYLE_NOTES_MAX } from "@presencia/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Sumar un rasgo a «Así escribes» desde Configuración o desde Analíticas
// (F12 PR 9b): la misma decisión, el mismo PATCH.

const apiFetch =
  vi.fn<(path: string, init?: { method?: string; body?: unknown }) => Promise<unknown>>();
vi.mock("../api.js", () => ({
  apiFetch: (path: string, init?: { method?: string; body?: unknown }) => apiFetch(path, init),
}));

const { agregarRasgoAlServidor, decidirAgregar, ladoDeLlave } = await import("./agregar-rasgo.js");

describe("ladoDeLlave", () => {
  it("lee rasgo y lado de una llave de Analíticas", () => {
    expect(ladoDeLlave("m-emojis-sin-tiktok")).toEqual({ rasgo: "emojis", direccion: "sin" });
    expect(ladoDeLlave("m-largo-con-facebook")).toEqual({ rasgo: "largo", direccion: "con" });
  });
  it("las de las reglas y la IA no tienen lado", () => {
    expect(ladoDeLlave("emojis")).toBeNull();
    expect(ladoDeLlave("ia-1")).toBeNull();
  });
});

const llena = Array.from({ length: STYLE_NOTES_MAX }, (_, i) => `Rasgo ${String(i)}`);

describe("decidirAgregar", () => {
  it("si ya lo dice, aunque cambien mayúsculas y acentos, no lo repite", () => {
    expect(decidirAgregar(["Frases cortas", "casi sin EMOJIS"], "Casi sin emojis")).toEqual({
      tipo: "ya_esta",
    });
  });

  it("con los 8, no cabe", () => {
    expect(decidirAgregar(llena, "Casi sin emojis")).toEqual({ tipo: "lleno" });
  });

  it("si dice lo contrario de un rasgo que ya está, no entra (review del PR 14)", () => {
    expect(decidirAgregar(["Usa muchos emojis"], "Casi sin emojis")).toEqual({
      tipo: "contradice",
    });
    // Aunque la voz esté llena: arreglar la contradicción va primero.
    expect(decidirAgregar([...llena.slice(1), "Usa muchos emojis"], "Casi sin emojis")).toEqual({
      tipo: "contradice",
    });
    // Un rasgo libre (de la revisión con IA) que no toca los del texto pasa.
    expect(decidirAgregar(["Usa muchos emojis"], "Dice «padre»").tipo).toBe("agregar");
  });

  it("si cabe, va al final", () => {
    expect(decidirAgregar(["Frases cortas"], "Casi sin emojis")).toEqual({
      tipo: "agregar",
      siguientes: ["Frases cortas", "Casi sin emojis"],
    });
  });
});

describe("agregarRasgoAlServidor", () => {
  beforeEach(() => apiFetch.mockReset());

  it("lee la voz de hoy y la reescribe con el rasgo al final", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: ["Frases cortas"] }).mockResolvedValueOnce({});
    await expect(agregarRasgoAlServidor("Casi sin emojis")).resolves.toBe("ok");
    expect(apiFetch).toHaveBeenLastCalledWith("/api/brand-voice", {
      method: "PATCH",
      body: { styleNotes: ["Frases cortas", "Casi sin emojis"] },
    });
  });

  it("si ya estaba, no escribe", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: ["Casi sin emojis"] });
    await expect(agregarRasgoAlServidor("Casi sin emojis")).resolves.toBe("ok");
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  it("llena, no escribe y lo dice", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: llena });
    await expect(agregarRasgoAlServidor("Casi sin emojis")).resolves.toBe("lleno");
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  // Review 9b: Instagram propone «Casi sin emojis» y TikTok «Usa emojis»; tras
  // agregar el primero, la tarjeta de TikTok sigue diciendo "propone".
  it("con su lado, no escribe si la voz de hoy ya dice lo contrario", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: ["Casi sin emojis"] });
    await expect(
      agregarRasgoAlServidor("Usa emojis", { rasgo: "emojis", direccion: "con" }),
    ).resolves.toBe("contradice");
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  it("con su lado, si la voz ya lo dice con otras palabras, no escribe", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: ["Sin emojis"] });
    await expect(
      agregarRasgoAlServidor("Casi sin emojis", { rasgo: "emojis", direccion: "sin" }),
    ).resolves.toBe("ok");
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  it("si el PATCH falla, es error", async () => {
    apiFetch.mockResolvedValueOnce({ styleNotes: [] }).mockRejectedValueOnce(new Error("500"));
    await expect(agregarRasgoAlServidor("Casi sin emojis")).resolves.toBe("error");
  });
});
