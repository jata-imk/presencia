import { describe, expect, it } from "vitest";
import { fechaLocal, instanteLocal } from "./hora-local.js";

// El bug que estas pruebas existen para impedir: agrupar por la hora UTC.
// Sin conversión, la noche del domingo en México aparece como madrugada del
// lunes, y el heatmap recomienda una hora a la que el usuario nunca publicó.

const MERIDA = "America/Mexico_City";

describe("fechaLocal", () => {
  it("la noche del domingo en México no es el lunes de UTC", () => {
    const instante = new Date("2026-09-21T01:00:00.000Z");
    expect(fechaLocal(instante, "UTC")).toEqual({ diaSemana: 0, hora: 1, dia: "2026-09-21" });
    expect(fechaLocal(instante, MERIDA)).toEqual({ diaSemana: 6, hora: 19, dia: "2026-09-20" });
  });

  it("cruza también hacia adelante", () => {
    const instante = new Date("2026-09-21T01:00:00.000Z");
    expect(fechaLocal(instante, "Asia/Tokyo")).toEqual({
      diaSemana: 0,
      hora: 10,
      dia: "2026-09-21",
    });
  });

  it("la medianoche local es la hora 0, nunca 24", () => {
    expect(fechaLocal(new Date("2026-09-21T06:00:00.000Z"), MERIDA).hora).toBe(0);
  });

  it("truena con una zona inválida en vez de caer a UTC en silencio", () => {
    // Una zona mal guardada produciría un heatmap desplazado que nadie
    // detecta: fallar ruidosamente es la única forma de enterarse.
    expect(() => fechaLocal(new Date(), "Mordor/Barad_dur")).toThrow();
  });
});

describe("instanteLocal", () => {
  const iso = (dia: string, hora: string, zona = "America/Merida") =>
    instanteLocal(dia, hora, zona)?.toISOString();

  it("la noche en Mérida ya es el día siguiente en UTC", () => {
    expect(iso("2026-10-29", "19:00")).toBe("2026-10-30T01:00:00.000Z");
    expect(iso("2026-10-29", "9:05")).toBe("2026-10-29T15:05:00.000Z");
  });

  it("al este de UTC, la madrugada todavía es el día anterior", () => {
    expect(iso("2026-10-29", "07:00", "Asia/Tokyo")).toBe("2026-10-28T22:00:00.000Z");
  });

  it("usa el desfase de ese día, no el de hoy", () => {
    const TIJUANA = "America/Tijuana";
    expect(iso("2026-07-01", "19:00", TIJUANA)).toBe("2026-07-02T02:00:00.000Z");
    expect(iso("2026-12-01", "19:00", TIJUANA)).toBe("2026-12-02T03:00:00.000Z");
    // El día del cambio, antes y después de las 2:00.
    expect(iso("2026-11-01", "00:30", TIJUANA)).toBe("2026-11-01T07:30:00.000Z");
    expect(iso("2026-11-01", "19:00", TIJUANA)).toBe("2026-11-02T03:00:00.000Z");
  });

  it("la hora que se repite es la primera, y la que se salta sale una después", () => {
    const TIJUANA = "America/Tijuana";
    expect(iso("2026-11-01", "01:30", TIJUANA)).toBe("2026-11-01T08:30:00.000Z");
    // 2:30 no existe el 8 de marzo: las 3:30 de verano.
    expect(iso("2026-03-08", "02:30", TIJUANA)).toBe("2026-03-08T10:30:00.000Z");
  });

  it.each([
    ["2026-02-31", "10:00"],
    ["2026-13-01", "10:00"],
    ["29/10/2026", "10:00"],
    ["2026-10-29", "24:00"],
    ["2026-10-29", "7 pm"],
  ])("%s %s no existe", (dia, hora) => {
    expect(instanteLocal(dia, hora, "America/Merida")).toBeNull();
  });
});
