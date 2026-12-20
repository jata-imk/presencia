import { MEMORY_HISTORY_DAYS, type MemoryHistoryItem } from "@presencia/shared";
import type { MemoryEntryWithChat } from "./memory-entries.repository.js";

// El historial del Resumen de memoria (F12.7 PR7). Sale de las mismas filas:
// una entrada nunca se edita, así que cada una cuenta cuándo se anotó, a cuál
// reemplazó y cuándo dejó de valer. Puro, para probarlo sin base.

const DAY_MS = 86_400_000;

/**
 * Lo que pasó en los últimos 30 días, de lo más nuevo a lo más viejo. `rows` es
 * todo lo de una pantalla del resumen. Si lo que reemplazó a una entrada está
 * en otra (una carpeta que después se aisló), aquí solo se dice que dejó de
 * valer: lo nuevo no se enseña fuera de su carpeta.
 */
export function memoryHistory(
  rows: readonly MemoryEntryWithChat[],
  now = new Date(),
): MemoryHistoryItem[] {
  const since = now.getTime() - MEMORY_HISTORY_DAYS * DAY_MS;
  const shown = new Set(rows.map((row) => row.id));
  const replacedBy = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.replacedBy || !shown.has(row.replacedBy)) continue;
    replacedBy.set(row.replacedBy, [...(replacedBy.get(row.replacedBy) ?? []), row.text]);
  }

  const items = rows.flatMap((row): MemoryHistoryItem[] => {
    const base = {
      entryId: row.id,
      section: row.section,
      text: row.text,
      before: [],
      chat:
        row.sourceChatId && row.chatTitle !== null
          ? { id: row.sourceChatId, title: row.chatTitle }
          : null,
    };
    const before = replacedBy.get(row.id) ?? [];
    const found: MemoryHistoryItem[] = [
      {
        ...base,
        kind: before.length > 0 ? "changed" : "added",
        at: row.notedAt.toISOString(),
        by: row.source,
        before,
      },
    ];
    if (row.status === "removed" && row.endedAt) {
      found.push({ ...base, kind: "removed", at: row.endedAt.toISOString(), by: "creator" });
    }
    const replacementShown = row.replacedBy !== null && shown.has(row.replacedBy);
    if (row.status === "superseded" && row.endedAt && !replacementShown) {
      found.push({ ...base, kind: "ended", at: row.endedAt.toISOString(), by: "inferred" });
    }
    return found;
  });
  return items
    .filter((item) => Date.parse(item.at) >= since)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
