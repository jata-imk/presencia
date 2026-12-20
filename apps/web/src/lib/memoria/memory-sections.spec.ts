import { describe, expect, it } from "vitest";
import type { MemoryEntryDto } from "@presencia/shared";
import { memorySections } from "./memory-sections.js";

const entry = (id: string, section: string): MemoryEntryDto => ({
  id,
  section,
  text: id,
  source: "inferred",
});

describe("memorySections", () => {
  it("junta las de una sección aunque lleguen separadas, sin cambiar el orden", () => {
    const sections = memorySections([
      entry("a", "Panorama"),
      entry("b", "Café Uno"),
      entry("c", "Gimnasio"),
      entry("d", "Café Uno"),
    ]);
    expect(sections.map(({ name, entries }) => [name, entries.map((e) => e.id)])).toEqual([
      ["Panorama", ["a"]],
      ["Café Uno", ["b", "d"]],
      ["Gimnasio", ["c"]],
    ]);
  });

  it("sin entradas no hay secciones", () => {
    expect(memorySections([])).toEqual([]);
  });
});
