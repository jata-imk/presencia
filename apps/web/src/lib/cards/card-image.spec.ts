import { describe, expect, it } from "vitest";
import type { CardContent, CardImageJob } from "@presencia/shared";
import {
  effectiveImageJob,
  imageFileProblem,
  missingImageCount,
  missingImageNote,
  missingImages,
  missingImagesNotice,
} from "./card-image.js";

describe("imageFileProblem", () => {
  it("acepta JPG, PNG y WebP hasta 10 MB", () => {
    expect(imageFileProblem({ type: "image/jpeg", size: 2_000_000 })).toBeNull();
    expect(imageFileProblem({ type: "image/webp", size: 10 * 1024 * 1024 })).toBeNull();
  });

  it("rechaza otros formatos", () => {
    expect(imageFileProblem({ type: "image/gif", size: 10 })).toMatch(/JPG, PNG o WebP/);
    expect(imageFileProblem({ type: "application/pdf", size: 10 })).toMatch(/JPG, PNG o WebP/);
  });

  it("dice cuánto pesa lo que se pasa, con tuteo", () => {
    expect(imageFileProblem({ type: "image/png", size: 14 * 1024 * 1024 })).toBe(
      "El límite es 10 MB. Tu archivo pesa 14 MB. Prueba comprimirlo o sube uno más pequeño.",
    );
  });
});

describe("missingImageNote", () => {
  it("no le dice a Facebook que necesita imagen: sin ella publica solo el texto", () => {
    expect(missingImageNote("facebook")).toMatch(/solo el texto/);
    expect(missingImageNote("facebook")).not.toMatch(/necesita/);
    expect(missingImageNote("instagram")).toMatch(/necesita/);
  });
});

describe("missingImages", () => {
  const visual = (
    extra: Partial<Extract<CardContent, { archetype: "visual_first" }>>,
  ): CardContent => ({
    archetype: "visual_first",
    caption: "Hola",
    hashtags: [],
    assetIds: [],
    ...extra,
  });
  const slide = (n: number, assetId?: string) => ({
    id: `s${String(n)}`,
    imagePrompt: `Escena ${String(n)}`,
    ...(assetId ? { assetId } : {}),
  });

  it("un carrusel de Facebook sin generar no es «solo texto»: le faltan sus slides (prod, 2026-12-23)", () => {
    const missing = missingImages(
      visual({ imagePrompt: "Escena 1", slides: [slide(1), slide(2), slide(3)] }),
    );
    expect(missing).toEqual({ kind: "carousel", slides: [1, 2, 3], total: 3 });
    expect(missingImageCount(missing)).toBe(3);
    expect(missingImagesNotice("facebook", missing!)).toBe(
      "Faltan las 3 imágenes del carrusel. Genéralas o quita esos slides antes de programar.",
    );
  });

  it("dice cuáles slides faltan cuando ya hay alguno", () => {
    const content = visual({ slides: [slide(1, "a"), slide(2), slide(3)], assetIds: ["a"] });
    expect(missingImagesNotice("instagram", missingImages(content)!)).toBe(
      "Faltan las imágenes de los slides 2 y 3. Genéralas o quita esos slides antes de programar.",
    );
    const one = visual({ slides: [slide(1, "a"), slide(2)], assetIds: ["a"] });
    expect(missingImagesNotice("instagram", missingImages(one)!)).toMatch(
      /^Falta la imagen del slide 2\./,
    );
  });

  it("una imagen suelta descrita y sin generar falta; sin prompt, no", () => {
    expect(missingImages(visual({ imagePrompt: "Una taza" }))).toEqual({ kind: "single" });
    expect(missingImages(visual({ imagePrompt: "  " }))).toBeNull();
    expect(missingImages(visual({}))).toBeNull();
    expect(missingImages(visual({ imagePrompt: "Una taza", assetIds: ["a"] }))).toBeNull();
  });

  it("también en LinkedIn, X o Threads: la imagen es opcional pero la card ya la trae", () => {
    const content: CardContent = {
      archetype: "text_first",
      body: "Hola",
      hashtags: [],
      imagePrompt: "Un diagrama",
      assetIds: [],
    };
    expect(missingImagesNotice("linkedin", missingImages(content)!)).toMatch(/solo el texto/);
  });

  it("Instagram sin su imagen no se programa, y lo dice", () => {
    expect(missingImagesNotice("instagram", { kind: "single" })).toMatch(/Instagram la necesita/);
  });

  it("un guion de video no lleva imagen", () => {
    expect(
      missingImages({
        archetype: "video_script",
        hook: "",
        script: "",
        caption: "",
        hashtags: [],
        assetIds: [],
      }),
    ).toBeNull();
  });
});

describe("effectiveImageJob", () => {
  const job = (startedAt: string): CardImageJob => ({
    id: "j",
    status: "generating",
    provider: "primary",
    kind: "generate",
    aspectRatio: "4:5",
    assetIds: [],
    startedAt,
  });
  const t0 = Date.parse("2026-09-27T12:00:00Z");

  it("un trabajo reciente sigue generando", () => {
    expect(effectiveImageJob(job("2026-09-27T12:00:00Z"), t0 + 60_000)?.status).toBe("generating");
  });

  it("pasados 5 minutos se muestra fallido aunque la API no haya escrito nada", () => {
    expect(effectiveImageJob(job("2026-09-27T12:00:00Z"), t0 + 5 * 60_000 + 1)?.status).toBe(
      "failed",
    );
  });
});
