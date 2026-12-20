import type { MemoryEntryDto } from "@presencia/shared";

export interface MemorySection {
  name: string;
  entries: MemoryEntryDto[];
}

/** Las entradas por sección, en el orden en que llegan (la API ya las ordena). */
export function memorySections(entries: readonly MemoryEntryDto[]): MemorySection[] {
  const sections = new Map<string, MemoryEntryDto[]>();
  for (const entry of entries) {
    const group = sections.get(entry.section);
    if (group) group.push(entry);
    else sections.set(entry.section, [entry]);
  }
  return [...sections].map(([name, group]) => ({ name, entries: group }));
}
