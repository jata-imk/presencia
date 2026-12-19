import { describe, expect, it } from "vitest";
import { avisoDeMemoriaAlMover } from "./aviso-al-mover.js";

const carpeta = (id: string, memoryScope: "shared" | "folder") => ({ id, name: id, memoryScope });

describe("avisoDeMemoriaAlMover", () => {
  const cafe = carpeta("Café", "folder");
  const taller = carpeta("Taller", "folder");
  const ideas = carpeta("Ideas", "shared");

  it("avisa al entrar, al salir y al pasar entre carpetas con memoria propia", () => {
    expect(avisoDeMemoriaAlMover(undefined, cafe)).toContain("ya no van a recordar");
    expect(avisoDeMemoriaAlMover(ideas, cafe)).toContain("ya no van a recordar");
    expect(avisoDeMemoriaAlMover(cafe, undefined)).toContain("van a poder recordar");
    expect(avisoDeMemoriaAlMover(cafe, ideas)).toContain("van a poder recordar");
    expect(avisoDeMemoriaAlMover(cafe, taller)).toMatch(/«Taller».*ya no los de «Café»/);
  });

  it("no dice nada si la memoria no cambia", () => {
    expect(avisoDeMemoriaAlMover(cafe, cafe)).toBeNull();
    expect(avisoDeMemoriaAlMover(undefined, ideas)).toBeNull();
    expect(avisoDeMemoriaAlMover(ideas, undefined)).toBeNull();
    expect(avisoDeMemoriaAlMover(undefined, undefined)).toBeNull();
  });
});
