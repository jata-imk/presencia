import { describe, expect, it, vi } from "vitest";
import {
  describeGenerators,
  imageCallOptions,
  imageGeneratorIds,
  knownGenerator,
  sameGenerator,
} from "./image-models.js";

describe("imageGeneratorIds", () => {
  it("la lista de AI_MODEL_IMAGE en orden; sin variable, el default", () => {
    expect(imageGeneratorIds("xai:grok-imagine-image-2.0,openai:gpt-image-2", undefined)).toEqual([
      "xai:grok-imagine-image-2.0",
      "openai:gpt-image-2",
    ]);
    expect(imageGeneratorIds(undefined, undefined)).toEqual(["google:gemini-nano-banana-3"]);
  });

  it("el AI_MODEL_IMAGE_ALT viejo entra segundo (donde lo busca 'alternate'), con aviso y sin duplicarse", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(imageGeneratorIds("google:gemini-3.1-flash-image", "openai:gpt-image-2")).toEqual([
      "google:gemini-3.1-flash-image",
      "openai:gpt-image-2",
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("AI_MODEL_IMAGE_ALT está obsoleta"));
    warn.mockClear();
    expect(
      imageGeneratorIds("google:gemini-3.1-flash-image,openai:gpt-image-1.5", "openai:gpt-image-2"),
    ).toEqual(["google:gemini-3.1-flash-image", "openai:gpt-image-2", "openai:gpt-image-1.5"]);
    warn.mockClear();
    // Ya en la lista, pero más abajo: se mueve al segundo lugar.
    expect(
      imageGeneratorIds(
        "google:gemini-3.1-flash-image,openai:gpt-image-1.5,openai:gpt-image-2",
        "openai:gpt-image-2",
      ),
    ).toEqual(["google:gemini-3.1-flash-image", "openai:gpt-image-2", "openai:gpt-image-1.5"]);
    warn.mockClear();
    expect(
      imageGeneratorIds("google:gemini-3.1-flash-image,openai:gpt-image-2", "openai:gpt-image-2"),
    ).toHaveLength(2);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

// Cómo se pide cada imagen según el generador (F10.7, ADR-025): proporción,
// tamaño y resolución 1K, cada proveedor a su manera.

describe("imageCallOptions", () => {
  it("OpenAI: tamaño fijo y calidad media; gpt-image-2 con la proporción exacta", () => {
    expect(imageCallOptions("openai", "gpt-image-1.5", "4:5")).toEqual({
      size: "1024x1536",
      providerOptions: { openai: { quality: "medium" } },
    });
    expect(imageCallOptions("openai", "gpt-image-2", "4:5").size).toBe("1024x1280");
    expect(imageCallOptions("openai", "gpt-image-2.6-sunburst", "4:5").size).toBe("1024x1280");
  });

  it("Google: la proporción y 1K en imageConfig (el SDK los junta)", () => {
    expect(imageCallOptions("google", "gemini-3.1-flash-image", "4:5")).toEqual({
      aspectRatio: "4:5",
      providerOptions: { google: { imageConfig: { imageSize: "1K" } } },
    });
  });

  it("Grok y MAI no tienen 4:5: se pide 3:4 (más alta) y el recorte hace el resto", () => {
    expect(imageCallOptions("xai", "grok-imagine-image-2.0", "4:5")).toEqual({
      aspectRatio: "3:4",
      providerOptions: { xai: { resolution: "1k" } },
    });
    expect(imageCallOptions("openrouter", "microsoft/mai-image-2.6", "4:5")).toEqual({
      aspectRatio: "3:4",
      providerOptions: { openrouter: { resolution: "1K" } },
    });
    // Por familia: un alias o la versión siguiente heredan la regla.
    expect(imageCallOptions("xai", "grok-imagine-image", "4:5").aspectRatio).toBe("3:4");
    expect(imageCallOptions("openrouter", "microsoft/mai-image-2.7", "4:5").aspectRatio).toBe(
      "3:4",
    );
    // Las otras proporciones sí las tienen.
    expect(imageCallOptions("xai", "grok-imagine-image-2.0", "16:9").aspectRatio).toBe("16:9");
  });

  it("Muse recibe 4:5 tal cual: OpenRouter normaliza y lo que entregue lo recorta image-fit", () => {
    expect(imageCallOptions("openrouter", "meta/muse-image", "4:5").aspectRatio).toBe("4:5");
  });
});

describe("los nombres y fuertes de los generadores", () => {
  it("cada modelo medido tiene los suyos; uno sin medir no los hereda de su familia", () => {
    expect(knownGenerator("openai:gpt-image-2.6-sunburst")).toEqual({
      name: "Sunburst",
      strength: "Dibujo y colores vivos",
    });
    expect(knownGenerator("google:gemini-nano-banana-3")).toEqual({
      name: "Nano Banana 3",
      strength: "Fotos y ediciones",
    });
    // gpt-image-2, mientras un .env lo use; el snapshot fechado es el mismo modelo.
    expect(knownGenerator("openai:gpt-image-2")?.name).toBe("GPT Image 2");
    expect(knownGenerator("openai:gpt-image-2-2026-04-21")?.name).toBe("GPT Image 2");
    for (const id of [
      "openai:gpt-image-1.5",
      "openai:gpt-image-2-mini",
      "openai:gpt-image-2.6-flare",
      "google:gemini-nano-banana-2.1",
      "openrouter:meta/muse-image",
    ]) {
      expect(knownGenerator(id)).toBeNull();
    }
  });

  it("el alias y su snapshot son el mismo generador; dos modelos distintos, no", () => {
    const sunburst = "openai:gpt-image-2.6-sunburst";
    expect(sameGenerator(sunburst, `${sunburst}-2026-12-01`)).toBe(true);
    expect(sameGenerator("openai:gpt-image-1.5", "openai:gpt-image-1.5")).toBe(true);
    expect(sameGenerator(sunburst, "openai:gpt-image-2")).toBe(false);
    // Sin nombre conocido no se adivina parentesco.
    expect(sameGenerator("openai:gpt-image-1.5", "openai:gpt-image-1.5-2026-01-01")).toBe(false);
  });

  it("uno sin nombre se enseña por su lugar en la lista", () => {
    expect(describeGenerators(["google:gemini-nano-banana-3", "openai:gpt-image-1.5"])).toEqual([
      { id: "google:gemini-nano-banana-3", name: "Nano Banana 3", strength: "Fotos y ediciones" },
      { id: "openai:gpt-image-1.5", name: "Generador 2", strength: null },
    ]);
  });
});
