import type { LibraryGenerationDto } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { dayMonthLabel } from "../library/library.js";
import {
  imageBlockStage,
  initialValues,
  isEditableStage,
  isValidDescription,
  pickNewer,
  type ImageProposal,
} from "./block.js";

const PROPUESTA: ImageProposal = {
  proposalId: "p1",
  description: "Fondo de acuarela en lila",
  aspectRatio: "4:5",
  proposedAt: "2026-11-09T15:00:00.000Z",
};

const gen = (over: Partial<LibraryGenerationDto> = {}): LibraryGenerationDto => ({
  id: "g1",
  batchId: "b1",
  status: "generating",
  origin: "chat",
  chatId: "c1",
  requestId: "p1",
  description: "Fondo de acuarela, más claro",
  aspectRatio: "1:1",
  style: "foto",
  generator: 1,
  assetId: null,
  createdAt: "2026-11-10T15:00:00.000Z",
  ...over,
});

describe("imageBlockStage", () => {
  it("sin generación es propuesta", () => {
    expect(imageBlockStage(undefined)).toBe("propuesta");
    // F12 PR11b: la directa no ofrece "Generar" mientras llega su aviso.
    expect(imageBlockStage(undefined, true)).toBe("generando");
    expect(imageBlockStage(gen({ status: "done", assetId: "a1" }), true)).toBe("lista");
  });

  it("cada estado de la generación da el suyo", () => {
    expect(imageBlockStage(gen())).toBe("generando");
    expect(imageBlockStage(gen({ status: "done", assetId: "a1" }))).toBe("lista");
    expect(imageBlockStage(gen({ status: "failed" }))).toBe("fallo");
    expect(imageBlockStage(gen({ status: "blocked" }))).toBe("rechazada");
    expect(imageBlockStage(gen({ status: "deleted" }))).toBe("eliminada");
  });

  it("lista sin imagen se trata como eliminada", () => {
    expect(imageBlockStage(gen({ status: "done", assetId: null }))).toBe("eliminada");
  });

  it("se edita en propuesta, rechazada y eliminada; no generando, lista ni falló", () => {
    expect(
      (["propuesta", "rechazada", "eliminada", "generando", "lista", "fallo"] as const).map(
        isEditableStage,
      ),
    ).toEqual([true, true, true, false, false, false]);
  });
});

describe("initialValues", () => {
  it("sin generación, lo que propuso el asistente", () => {
    expect(initialValues(PROPUESTA, undefined)).toEqual({
      description: "Fondo de acuarela en lila",
      aspectRatio: "4:5",
    });
  });

  it("con una generación, lo que se pidió (pudo editarse antes del clic)", () => {
    expect(initialValues(PROPUESTA, gen())).toEqual({
      description: "Fondo de acuarela, más claro",
      aspectRatio: "1:1",
    });
  });
});

describe("isValidDescription", () => {
  it("de 3 a 2000 caracteres sin contar espacios de las orillas", () => {
    expect(isValidDescription("  ab ")).toBe(false);
    expect(isValidDescription("abc")).toBe(true);
    expect(isValidDescription("a".repeat(2001))).toBe(false);
  });
});

describe("dayMonthLabel", () => {
  const AHORA = new Date("2026-12-02T18:00:00.000Z"); // 12:00 en Mérida

  it("de hoy en la zona del creator, nada", () => {
    expect(dayMonthLabel("2026-12-02T07:00:00.000Z", "America/Merida", AHORA)).toBeNull();
  });

  it("de otro día, con «de» y el mes corto sin punto", () => {
    expect(dayMonthLabel("2026-11-09T15:00:00.000Z", "America/Merida", AHORA)).toBe("9 de nov");
  });

  it("la zona decide el día: 01:00 UTC del 2 es el 1 en Mérida", () => {
    expect(dayMonthLabel("2026-12-02T01:00:00.000Z", "America/Merida", AHORA)).toBe("1 de dic");
  });

  it("con el reloj del navegador atrasado, una de «mañana» también es de hoy", () => {
    expect(dayMonthLabel("2026-12-03T06:30:00.000Z", "America/Merida", AHORA)).toBeNull();
  });

  it("de otro año, con el año", () => {
    expect(dayMonthLabel("2025-11-09T15:00:00.000Z", "America/Merida", AHORA)).toBe(
      "9 de nov de 2025",
    );
  });
});

describe("pickNewer", () => {
  it("la primera noticia se queda", () => {
    expect(pickNewer(undefined, gen())).toEqual(gen());
  });

  it("del mismo lote, un «generando» tardío no regresa una lista", () => {
    const lista = gen({ status: "done", assetId: "a1" });
    expect(pickNewer(lista, gen())).toBe(lista);
    expect(pickNewer(gen(), lista)).toBe(lista);
  });

  it("del mismo lote, borrada gana a lista (solo lo dice el GET)", () => {
    const borrada = gen({ status: "deleted" });
    expect(pickNewer(gen({ status: "done", assetId: "a1" }), borrada)).toBe(borrada);
  });

  it("de otro lote, la más nueva: reintentar después de fallar", () => {
    const fallo = gen({ status: "failed" });
    const reintento = gen({ id: "g2", batchId: "b2", createdAt: "2026-11-10T16:00:00.000Z" });
    expect(pickNewer(fallo, reintento)).toBe(reintento);
    expect(pickNewer(reintento, fallo)).toBe(reintento);
  });
});
