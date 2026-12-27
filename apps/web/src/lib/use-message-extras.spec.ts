import { chatStreamBodySchema } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { extrasFor } from "./use-message-extras.js";

describe("extrasFor", () => {
  it("sin nada prendido no agrega nada al body", () => {
    expect(extrasFor(null, "google:gemini-nano-banana-3")).toBeUndefined();
  });

  it("la búsqueda no lleva el generador", () => {
    expect(extrasFor("web", "google:gemini-nano-banana-3")).toEqual({ webSearch: true });
  });

  it("la imagen lleva el del chip, y sin la lista va sin él", () => {
    expect(extrasFor("image", "google:gemini-nano-banana-3")).toEqual({
      createImage: { generator: "google:gemini-nano-banana-3" },
    });
    expect(extrasFor("image", undefined)).toEqual({ createImage: {} });
  });

  it("el servidor lo lee; un generador mal formado es como no mandarlo", () => {
    for (const extras of [extrasFor("image", "google:x"), extrasFor("image", undefined)]) {
      expect(chatStreamBodySchema.parse({ ...extras })).toMatchObject(extras!);
    }
    expect(chatStreamBodySchema.parse({ createImage: { generator: 7 } }).createImage).toEqual({});
  });
});
