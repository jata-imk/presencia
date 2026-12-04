import { BRAND_VOICE_EXAMPLE_MAX, type CardContent } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { textoDeEjemplo } from "./ejemplo-de-publicada.js";

// El texto de una publicación que se vuelve ejemplo de voz (F12 PR13).

const texto = (body: string, hashtags: string[] = []): CardContent => ({
  archetype: "text_first",
  body,
  hashtags,
  assetIds: [],
});

describe("textoDeEjemplo", () => {
  it("toma el cuerpo sin hashtags", () => {
    expect(
      textoDeEjemplo({
        archetype: "visual_first",
        caption: "  Marquesitas en el centro.  ",
        hashtags: ["merida"],
        assetIds: [],
      }),
    ).toEqual({ text: "Marquesitas en el centro.", recortado: false });
  });

  it("en un guion, el hook y el guion; el caption no", () => {
    const result = textoDeEjemplo({
      archetype: "video_script",
      hook: "Si nunca has probado una marquesita…",
      script: "Escena 1: la plancha.",
      caption: "La descripción del video.",
      hashtags: [],
      assetIds: [],
    });
    expect(result?.text).toBe("Si nunca has probado una marquesita…\n\nEscena 1: la plancha.");
  });

  it("sin texto no hay ejemplo", () => {
    expect(textoDeEjemplo(texto("   "))).toBeNull();
  });

  it("justo en el tope no se recorta", () => {
    const body = "a".repeat(BRAND_VOICE_EXAMPLE_MAX);
    expect(textoDeEjemplo(texto(body))).toEqual({ text: body, recortado: false });
  });

  it("uno largo se corta en el último fin de oración que cabe", () => {
    const oracion = "Esta es una oración de prueba. "; // 31
    const body = oracion.repeat(60).trim(); // ~1,860
    const result = textoDeEjemplo(texto(body));
    expect(result?.recortado).toBe(true);
    expect(result!.text.length).toBeLessThanOrEqual(BRAND_VOICE_EXAMPLE_MAX);
    expect(result!.text.endsWith("prueba.")).toBe(true);
    // 38 oraciones caben en 1,200 (38 × 31 − 1 = 1,177).
    expect(result!.text.length).toBe(1177);
  });

  it("un punto que cae justo en el tope cuenta", () => {
    const body = `${"a".repeat(19)}. ${"b".repeat(8)}.`; // el punto en el carácter 20
    expect(textoDeEjemplo(texto(body), 20)?.text).toBe(`${"a".repeat(19)}.`);
  });

  it("un párrafo también es un corte", () => {
    const body = `${"Uno dos tres cuatro cinco seis siete ocho"}\n\n${"nueve ".repeat(20)}`;
    expect(textoDeEjemplo(texto(body), 60)?.text).toBe("Uno dos tres cuatro cinco seis siete ocho");
  });

  it("sin fin de oración en la mitad final, corta en el último espacio", () => {
    const body = "Hola. " + "palabra ".repeat(30);
    const result = textoDeEjemplo(texto(body), 50);
    expect(result!.text.length).toBeLessThanOrEqual(50);
    expect(result!.text.endsWith("palabra")).toBe(true);
  });

  it("sin espacios, corte duro en el tope", () => {
    const result = textoDeEjemplo(texto("x".repeat(80)), 50);
    expect(result).toEqual({ text: "x".repeat(50), recortado: true });
  });

  it("el corte duro no parte un emoji", () => {
    // 49 letras y un emoji (2 unidades UTF-16) que cruza el tope de 50.
    const result = textoDeEjemplo(texto(`${"x".repeat(49)}🧀${"x".repeat(20)}`), 50);
    expect(result?.text).toBe("x".repeat(49));
  });

  it("los cierres de comillas se quedan con su oración", () => {
    const body = `Me dijo «ya llegó.» ${"después ".repeat(10)}`;
    expect(textoDeEjemplo(texto(body), 30)?.text).toBe("Me dijo «ya llegó.»");
  });
});
