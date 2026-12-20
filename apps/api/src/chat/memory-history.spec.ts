import { describe, expect, it } from "vitest";
import type { MemoryEntryWithChat } from "./memory-entries.repository.js";
import { memoryHistory } from "./memory-history.js";

const NOW = new Date("2026-12-19T18:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

const row = (
  id: string,
  notedDaysAgo: number,
  rest: Partial<MemoryEntryWithChat> = {},
): MemoryEntryWithChat => ({
  id,
  userId: "u",
  folderId: null,
  section: "Panorama",
  text: `texto ${id}`,
  source: "inferred",
  status: "active",
  sourceChatId: null,
  mixedSources: false,
  replacedBy: null,
  createdAt: daysAgo(300),
  notedAt: daysAgo(notedDaysAgo),
  endedAt: null,
  chatTitle: null,
  ...rest,
});

const kinds = (rows: MemoryEntryWithChat[]) =>
  memoryHistory(rows, NOW).map(({ entryId, kind, by, before }) => ({ entryId, kind, by, before }));

describe("memoryHistory", () => {
  it("un cambio es un solo renglón, con lo que decía antes", () => {
    const rows = [
      row("vieja", 60, { status: "superseded", replacedBy: "nueva", endedAt: daysAgo(2) }),
      row("nueva", 2, { source: "creator" }),
    ];
    expect(kinds(rows)).toEqual([
      { entryId: "nueva", kind: "changed", by: "creator", before: ["texto vieja"] },
    ]);
  });

  it("lo que se agregó y se quitó este mes sale dos veces, de lo más nuevo a lo más viejo", () => {
    const rows = [
      row("a", 10, { status: "removed", endedAt: daysAgo(1) }),
      row("b", 5, { status: "superseded", endedAt: daysAgo(3) }),
    ];
    expect(kinds(rows)).toEqual([
      { entryId: "a", kind: "removed", by: "creator", before: [] },
      { entryId: "b", kind: "ended", by: "inferred", before: [] },
      { entryId: "b", kind: "added", by: "inferred", before: [] },
      { entryId: "a", kind: "added", by: "inferred", before: [] },
    ]);
  });

  // Cuenta cuándo se anotó, no cuándo se dijo: `memoria:destilar` lee chats viejos.
  it("solo los últimos 30 días, por la fecha en que se anotó", () => {
    expect(kinds([row("vigente", 31), row("de un chat viejo", 0)])).toEqual([
      { entryId: "de un chat viejo", kind: "added", by: "inferred", before: [] },
    ]);
  });

  it("no enseña lo que la reemplazó en una carpeta que se aisló", () => {
    const rows = [row("a", 40, { status: "superseded", replacedBy: "fuera", endedAt: daysAgo(1) })];
    expect(kinds(rows)).toEqual([{ entryId: "a", kind: "ended", by: "inferred", before: [] }]);
  });

  it("trae el chat solo si todavía existe", () => {
    const [item] = memoryHistory([row("a", 1, { sourceChatId: "c", chatTitle: "Precios" })], NOW);
    expect(item?.chat).toEqual({ id: "c", title: "Precios" });
    expect(memoryHistory([row("a", 1)], NOW)[0]?.chat).toBeNull();
  });
});
