import { describe, expect, it } from "vitest";
import {
  generateCardImageBodySchema,
  IMAGE_JOB_STALE_MS,
  jobGenerator,
  repeatableGenerator,
  type CardImageJob,
} from "@presencia/shared";
import type { ImageGenerationRow } from "./image-generations.repository.js";
import { isStale, toLibraryGeneration } from "./library-generation.js";

// F12 PR10: la imagen suelta vista por el navegador. Sin card, el estado sale
// de la fila; estas son sus reglas, sin base de datos.

const NOW = Date.parse("2026-12-01T18:00:00.000Z");

function row(overrides: Partial<ImageGenerationRow> = {}): ImageGenerationRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    cardId: null,
    batchId: "33333333-3333-4333-8333-333333333333",
    kind: "generate",
    providerSlot: "fake:uno",
    provider: "fake",
    model: "fake",
    prompt: "Estilo de la imagen: foto.\n\nQué se ve: Una taza de café",
    description: "Una taza de café",
    instruction: null,
    parentAssetId: null,
    aspectRatio: "4:5",
    slideId: null,
    status: "pending",
    assetId: null,
    errorMessage: null,
    origin: "library",
    chatId: null,
    requestId: null,
    style: "ilus",
    createdAt: new Date(NOW - 30_000),
    settledAt: null,
    chosenAt: null,
    referenceUse: null,
    referenceAttachmentId: null,
    styleReferenceAssetIds: [],
    ...overrides,
  };
}

describe("toLibraryGeneration", () => {
  it("pendiente y viva: generando, con lo que pidió el creator", () => {
    expect(toLibraryGeneration(row(), NOW)).toEqual({
      id: row().id,
      batchId: row().batchId,
      status: "generating",
      origin: "library",
      chatId: null,
      requestId: null,
      description: "Una taza de café",
      aspectRatio: "4:5",
      style: "ilus",
      generator: "fake:uno",
      assetId: null,
      createdAt: new Date(NOW - 30_000).toISOString(),
      settledAt: null,
      chosenAt: null,
    });
  });

  it("el generador es el id de provider_slot; lo que se guardaba antes no dice cuál fue", () => {
    const id = "openrouter:microsoft/mai-image-2.6";
    expect(toLibraryGeneration(row({ providerSlot: id }), NOW).generator).toBe(id);
    for (const viejo of ["1", "3", "primary", "alternate"]) {
      expect(toLibraryGeneration(row({ providerSlot: viejo }), NOW).generator).toBeNull();
    }
  });

  it("pendiente pasado el corte: fallida, aunque nadie la haya liquidado", () => {
    const vieja = row({ createdAt: new Date(NOW - IMAGE_JOB_STALE_MS - 1) });
    expect(isStale(vieja, NOW)).toBe(true);
    expect(toLibraryGeneration(vieja, NOW).status).toBe("failed");
    // Justo en el corte todavía cuenta como viva, igual que la card.
    expect(isStale(row({ createdAt: new Date(NOW - IMAGE_JOB_STALE_MS) }), NOW)).toBe(false);
  });

  it("liquidada: lista con su imagen, rechazada o fallida", () => {
    const assetId = "44444444-4444-4444-8444-444444444444";
    expect(toLibraryGeneration(row({ status: "succeeded", assetId }), NOW)).toMatchObject({
      status: "done",
      assetId,
    });
    expect(toLibraryGeneration(row({ status: "blocked" }), NOW).status).toBe("blocked");
    expect(toLibraryGeneration(row({ status: "failed" }), NOW).status).toBe("failed");
  });

  it("lista pero con la imagen ya borrada de Biblioteca: eliminada, no fallida (sí se cobró)", () => {
    expect(toLibraryGeneration(row({ status: "succeeded", assetId: null }), NOW)).toMatchObject({
      status: "deleted",
      assetId: null,
    });
  });

  it("F12 PR11: la del chat dice su origen, su chat y su propuesta", () => {
    const chatId = "55555555-5555-4555-8555-555555555555";
    const requestId = "66666666-6666-4666-8666-666666666666";
    expect(toLibraryGeneration(row({ origin: "chat", chatId, requestId }), NOW)).toMatchObject({
      origin: "chat",
      chatId,
      requestId,
      status: "generating",
    });
    // Con el chat borrado (SET NULL) sigue siendo del chat.
    expect(
      toLibraryGeneration(row({ origin: "chat", chatId: null, requestId }), NOW),
    ).toMatchObject({ origin: "chat", chatId: null, requestId });
  });

  it("sin estilo guardado cae al Fotográfico; sin descripción, al compuesto", () => {
    const dto = toLibraryGeneration(row({ style: null, description: null }), NOW);
    expect(dto.style).toBe("foto");
    expect(dto.description).toBe(row().prompt);
  });
});

describe("el generador de un pedido guardado", () => {
  const generators = [
    { id: "fake:uno", name: "Uno", strength: null },
    { id: "fake:dos", name: "Dos", strength: null },
  ];

  it("se repite si sigue en la lista; si no, o no se sabe cuál fue, va el predeterminado", () => {
    expect(repeatableGenerator("fake:dos", generators)).toBe("fake:dos");
    expect(repeatableGenerator("fake:dos", generators.slice(0, 1))).toBeUndefined();
    expect(repeatableGenerator(null, generators)).toBeUndefined();
    expect(repeatableGenerator(undefined, generators)).toBeUndefined();
  });

  it("un trabajo de antes del cambio guardó un número: no se sabe cuál fue", () => {
    expect(jobGenerator({ generator: "fake:dos" })).toBe("fake:dos");
    expect(jobGenerator({ generator: 2 } as unknown as CardImageJob)).toBeUndefined();
    expect(jobGenerator({})).toBeUndefined();
  });

  it("una pestaña vieja que manda la posición no es un 400: va el predeterminado", () => {
    const body = { aspectRatio: "4:5", prompt: "Una taza de café" };
    expect(generateCardImageBodySchema.parse({ ...body, generator: 1 }).generator).toBeUndefined();
    expect(generateCardImageBodySchema.parse({ ...body, generator: "fake:dos" }).generator).toBe(
      "fake:dos",
    );
  });
});
