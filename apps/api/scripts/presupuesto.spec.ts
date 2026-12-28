import { describe, expect, it } from "vitest";
import type { GastoLocal } from "./gasto-local.js";
import { exigirPrecio, gastado, TOPE_POR_PR_USD, topeAlcanzado, topeDelPr } from "./presupuesto.js";

const DESDE = new Date("2026-12-27T14:00:00Z");

/** Un millón de tokens de entrada de Luna: $0.10. */
const uso = (over: Partial<GastoLocal> = {}): GastoLocal => ({
  at: "2026-12-27T15:00:00Z",
  script: "suite-cultural",
  provider: "openai",
  model: "gpt-6-luna",
  task: "chat",
  inputTokens: 1_000_000,
  outputTokens: 0,
  rama: "feat/a",
  ...over,
});

describe("gastado", () => {
  it("suma el PR por su rama y la fase completa", () => {
    const va = gastado([uso(), uso({ rama: "feat/b" }), uso({ rama: undefined })], "feat/a", DESDE);
    expect(va.pr).toBeCloseTo(0.1);
    expect(va.fase).toBeCloseTo(0.3);
  });

  it("no cuenta lo de antes de la fase", () => {
    expect(gastado([uso({ at: "2026-12-27T13:59:59Z" })], "feat/a", DESDE)).toEqual({
      pr: 0,
      fase: 0,
    });
  });

  it("cobra el tramo largo por paso, no por turno", () => {
    const haiku = { provider: "anthropic", model: "claude-haiku-5-5", inputTokens: 150_000 };
    const unPaso = gastado([uso({ ...haiku, stepsCount: 1 })], "feat/a", DESDE).pr;
    const tresPasos = gastado([uso({ ...haiku, stepsCount: 3 })], "feat/a", DESDE).pr;
    expect(unPaso).toBeCloseTo(0.075);
    expect(tresPasos).toBeCloseTo(0.015);
  });
});

describe("topeAlcanzado", () => {
  it("deja correr mientras queda, y para al llegar", () => {
    expect(topeAlcanzado({ pr: 0.249, fase: 3 }, 0.25, 4)).toBeNull();
    expect(topeAlcanzado({ pr: 0.25, fase: 3 }, 0.25, 4)).toContain("Tope del PR");
    expect(topeAlcanzado({ pr: 0, fase: 4 }, 0.25, 4)).toContain("Tope de la fase");
  });
});

describe("topeDelPr", () => {
  it("el de siempre, o el de la variable", () => {
    expect(topeDelPr(undefined)).toBe(TOPE_POR_PR_USD);
    expect(topeDelPr("0.40")).toBe(0.4);
  });

  it("mal escrito truena en vez de correr sin tope", () => {
    expect(() => topeDelPr("mucho")).toThrow("AI_SUITE_TOPE_PR");
    expect(() => topeDelPr("-1")).toThrow("AI_SUITE_TOPE_PR");
  });
});

describe("exigirPrecio", () => {
  it("rechaza el modelo que no se puede contar", () => {
    expect(() => exigirPrecio(["openai:gpt-6-luna@high"])).not.toThrow();
    expect(() => exigirPrecio(["openai:gpt-6-luna", "openai:no-existe"])).toThrow(
      "openai:no-existe",
    );
  });
});
