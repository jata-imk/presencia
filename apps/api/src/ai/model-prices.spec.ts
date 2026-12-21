import { afterEach, describe, expect, it, vi } from "vitest";
import { costOf, MODEL_PRICES, priceAt } from "./model-prices.js";

// Fechas siempre explícitas: un test que cobra "ahora" cambia de resultado el
// día que cambia una tarifa (lección de los tests con fechas literales).
const DIC_2026 = new Date("2026-12-15T12:00:00Z");
const ULTIMO_MINUTO = new Date("2026-12-31T23:59:59-08:00");
const PRIMER_MINUTO = new Date("2027-01-01T00:00:00-08:00");

const millonConCache = {
  provider: "google",
  model: "gemini-3.8-flash",
  inputTokens: 1_000_000,
  cachedInputTokens: 800_000,
  outputTokens: 1_000_000,
};

describe("costOf", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("una imagen 1K de Nano Banana 2 (1,120 tokens) cuesta lo que dice Google: $0.067", () => {
    const usd = costOf({
      provider: "google",
      model: "gemini-3.1-flash-image",
      inputTokens: 0,
      outputTokens: 1120,
      imagesCount: 1,
    });
    expect(usd).toBeCloseTo(0.0672, 4);
  });

  it("la entrada en caché se cobra a su tarifa, no a la completa", () => {
    const usd = costOf({
      provider: "google",
      model: "gemini-3.6-flash",
      inputTokens: 1_000_000,
      cachedInputTokens: 800_000,
      outputTokens: 0,
      at: DIC_2026,
    });
    // 200k × $0.75/M + 800k × $0.075/M
    expect(usd).toBeCloseTo(0.15 + 0.06, 6);
  });

  it("las búsquedas y las imágenes de precio plano suman aparte", () => {
    expect(
      costOf({
        provider: "google",
        model: "gemini-3.6-flash",
        inputTokens: 0,
        outputTokens: 0,
        searchQueries: 3,
        at: DIC_2026,
      }),
    ).toBeCloseTo(0.042, 6);
    expect(
      costOf({
        provider: "xai",
        model: "grok-imagine-image-2.0",
        inputTokens: 0,
        outputTokens: 0,
        imagesCount: 2,
      }),
    ).toBeCloseTo(0.08, 6);
  });

  it("un modelo sin fila en la tabla no tiene precio (null), no cero", () => {
    expect(
      costOf({ provider: "openai", model: "no-existe", inputTokens: 10, outputTokens: 10 }),
    ).toBeNull();
  });

  describe("tarifa por fecha (Gemini 3.x Flash, 2027-01-01)", () => {
    it("el último minuto de 2026 se cobra a la tarifa vieja", () => {
      // 200k × $0.75/M + 800k × $0.075/M + 1M × $3.75/M
      expect(costOf({ ...millonConCache, at: ULTIMO_MINUTO })).toBeCloseTo(0.15 + 0.06 + 3.75, 6);
    });

    it("desde la medianoche del Pacífico, a la nueva (caché incluida)", () => {
      // 200k × $1.50/M + 800k × $0.15/M + 1M × $7.50/M
      expect(costOf({ ...millonConCache, at: PRIMER_MINUTO })).toBeCloseTo(0.3 + 0.12 + 7.5, 6);
      expect(
        costOf({ ...millonConCache, model: "gemini-3.6-flash", at: PRIMER_MINUTO }),
      ).toBeCloseTo(0.3 + 0.12 + 7.5, 6);
    });

    it("la búsqueda con grounding no cambia de precio", () => {
      const busquedas = {
        provider: "google",
        model: "gemini-3.8-flash",
        inputTokens: 0,
        outputTokens: 0,
        searchQueries: 1000,
      };
      expect(costOf({ ...busquedas, at: ULTIMO_MINUTO })).toBeCloseTo(14, 6);
      expect(costOf({ ...busquedas, at: PRIMER_MINUTO })).toBeCloseTo(14, 6);
    });

    it("sin fecha, cobra con la tarifa de ahora", () => {
      vi.useFakeTimers();
      vi.setSystemTime(DIC_2026);
      expect(costOf(millonConCache)).toBeCloseTo(0.15 + 0.06 + 3.75, 6);
      vi.setSystemTime(PRIMER_MINUTO);
      expect(costOf(millonConCache)).toBeCloseTo(0.3 + 0.12 + 7.5, 6);
    });
  });

  it("Helium y Hydrogen: la caché a $0.075 aunque la entrada sea de $1.50", () => {
    for (const model of ["gemini-helium", "gemini-4-hydrogen"]) {
      // 200k × $1.50/M + 800k × $0.075/M + 1M × $7.50/M
      expect(costOf({ ...millonConCache, model, at: PRIMER_MINUTO })).toBeCloseTo(
        0.3 + 0.06 + 7.5,
        6,
      );
    }
  });
});

describe("MODEL_PRICES", () => {
  it("cada modelo con tramos los tiene en orden, con fechas válidas, y solo el último abierto", () => {
    for (const [id, row] of Object.entries(MODEL_PRICES)) {
      if (!Array.isArray(row)) {
        expect(row.until, `${id}: una fila sola no lleva until`).toBeUndefined();
        continue;
      }
      expect(row.length, id).toBeGreaterThan(1);
      const cortes = row.slice(0, -1).map((p) => Date.parse(p.until ?? ""));
      for (const t of cortes) expect(Number.isNaN(t), `${id}: until inválido`).toBe(false);
      for (let i = 1; i < cortes.length; i++) {
        expect(cortes[i], `${id}: tramos fuera de orden`).toBeGreaterThan(cortes[i - 1] ?? 0);
      }
      expect(row.at(-1)?.until, `${id}: el último tramo no cierra`).toBeUndefined();
    }
  });

  it("priceAt devuelve el tramo de su fecha", () => {
    expect(priceAt("google:gemini-3.8-flash", ULTIMO_MINUTO)?.inputPerM).toBe(0.75);
    expect(priceAt("google:gemini-3.8-flash", PRIMER_MINUTO)?.inputPerM).toBe(1.5);
    expect(priceAt("openai:gpt-6-luna", PRIMER_MINUTO)?.inputPerM).toBe(0.1);
    expect(priceAt("openai:no-existe", PRIMER_MINUTO)).toBeUndefined();
  });
});
