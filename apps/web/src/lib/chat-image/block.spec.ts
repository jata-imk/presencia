import type { LibraryGenerationDto } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { dayMonthLabel } from "../library/library.js";
import {
  imageBlockStage,
  imageBlockState,
  imagesClosing,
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
  generator: "openai:gpt-image-2.6-sunburst",
  drawnBy: null,
  insteadOf: null,
  assetId: null,
  createdAt: "2026-11-10T15:00:00.000Z",
  settledAt: null,
  chosenAt: null,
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

describe("imageBlockState (post-F12 PR3: versiones)", () => {
  const at = (min: number) =>
    new Date(Date.parse("2026-11-10T15:00:00.000Z") + min * 60_000).toISOString();
  const lista = (n: number, over: Partial<LibraryGenerationDto> = {}) =>
    gen({
      id: `g${String(n)}`,
      batchId: `b${String(n)}`,
      status: "done",
      assetId: `a${String(n)}`,
      createdAt: at(n * 10),
      settledAt: at(n * 10 + 1),
      ...over,
    });

  it("sin generaciones es la propuesta (o generando, la directa)", () => {
    expect(imageBlockState([])).toMatchObject({ stage: "propuesta", versions: [] });
    expect(imageBlockState([], true).stage).toBe("generando");
  });

  it("la versión nueva queda elegida sola y se muestra", () => {
    const state = imageBlockState([lista(1), lista(2)]);
    expect(state).toMatchObject({ stage: "lista", shown: { id: "g2" }, chosen: { id: "g2" } });
    expect(state.versions.map((v) => v.id)).toEqual(["g1", "g2"]);
  });

  it("elegir una vieja la vuelve la imagen del bloque", () => {
    const state = imageBlockState([lista(1, { chosenAt: at(30) }), lista(2)]);
    expect(state).toMatchObject({ stage: "lista", shown: { id: "g1" } });
  });

  it("otra versión en camino o que falló: manda el intento, con la tira", () => {
    const enCamino = gen({ id: "g3", batchId: "b3", createdAt: at(30) });
    expect(imageBlockState([lista(1), enCamino])).toMatchObject({
      stage: "generando",
      shown: { id: "g3" },
      chosen: { id: "g1" },
    });
    const fallo = gen({ id: "g3", batchId: "b3", status: "failed", createdAt: at(30) });
    expect(imageBlockState([lista(1), fallo]).stage).toBe("fallo");
    // Volver a una versión después del fallo.
    expect(imageBlockState([lista(1, { chosenAt: at(40) }), fallo])).toMatchObject({
      stage: "lista",
      shown: { id: "g1" },
    });
  });

  it("una borrada de Biblioteca sale de la tira; sin versiones vivas, eliminada", () => {
    const borrada = lista(2, { status: "deleted", assetId: null });
    expect(imageBlockState([lista(1), borrada])).toMatchObject({
      stage: "lista",
      shown: { id: "g1" },
    });
    expect(imageBlockState([lista(1, { status: "deleted", assetId: null })]).stage).toBe(
      "eliminada",
    );
  });
});

describe("pickNewer con chosenAt (post-F12 PR3)", () => {
  it("del mismo lote y mismo estado, la elegida más tarde", () => {
    const lista = gen({ status: "done", assetId: "a1" });
    const elegida = { ...lista, chosenAt: "2026-11-10T16:00:00.000Z" };
    expect(pickNewer(lista, elegida)).toBe(elegida);
    expect(pickNewer(elegida, lista)).toBe(elegida);
  });
});

describe("imagesClosing (pulido post-F12.7)", () => {
  it("una lista, en singular; dos, en plural", () => {
    expect(imagesClosing(["lista"])).toContain("ya quedó tu imagen");
    expect(imagesClosing(["lista", "lista"])).toContain("ya quedaron tus imágenes");
  });

  it("no sale si alguna sigue en camino, aunque otra ya esté", () => {
    expect(imagesClosing(["lista", "generando"])).toBeNull();
    expect(imagesClosing(["generando"])).toBeNull();
  });

  it("no sale si ninguna salió", () => {
    expect(imagesClosing([])).toBeNull();
    expect(imagesClosing(["fallo", "rechazada"])).toBeNull();
    expect(imagesClosing(["propuesta"])).toBeNull();
    expect(imagesClosing(["eliminada"])).toBeNull();
  });

  it("otra versión que falló lo quita, aunque la anterior siga en la tira", () => {
    const lista = gen({ status: "done", assetId: "a1" });
    const fallo = gen({
      id: "g2",
      batchId: "b2",
      status: "failed",
      createdAt: "2026-11-10T16:00:00.000Z",
    });
    const state = imageBlockState([lista, fallo]);
    expect(state.versions).toHaveLength(1);
    expect(imagesClosing([state.stage])).toBeNull();
    const elegida = { ...lista, chosenAt: "2026-11-10T17:00:00.000Z" };
    expect(imagesClosing([imageBlockState([elegida, fallo]).stage])).not.toBeNull();
  });

  it("cuenta solo las que salieron: una lista y una que falló es una", () => {
    expect(imagesClosing(["lista", "fallo"])).toContain("ya quedó tu imagen");
    expect(imagesClosing(["propuesta", "lista"])).toContain("ya quedó tu imagen");
  });
});
