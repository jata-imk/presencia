import type {
  MemoryAnswerDto,
  MemoryEntryDto,
  MemoryHistoryItem,
  MemoryProseDto,
  MemorySummaryDto,
} from "@presencia/shared";
import { apiFetch } from "../api.js";

// Las rutas de las pantallas del Resumen de memoria (F12.7 PR7). `folderId` es
// la carpeta con memoria propia; null, la memoria del creator.

const scope = (folderId: string | null) => (folderId ? `?folderId=${folderId}` : "");
const entry = (id: string) => `/api/memoria/entradas/${id}`;

const watchers = new Set<() => Promise<void>>();

/**
 * Avisa a la pantalla abierta cuando algo cambió la memoria. No siempre es la
 * que lo pidió: el creator puede quitar una entrada, volver al resumen y
 * apretar «Deshacer» ahí. Devuelve cómo dejar de escuchar.
 */
export function watchMemory(reload: () => Promise<void>): () => void {
  watchers.add(reload);
  return () => watchers.delete(reload);
}

/**
 * Un cambio termina cuando la pantalla ya recargó: así la respuesta y lo que
 * se ve dicen lo mismo. También si falló: un conflicto es que lo que se ve ya
 * es viejo.
 */
async function change<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } finally {
    await Promise.all([...watchers].map((reload) => reload()));
  }
}

export const fetchMemorySummary = (folderId: string | null): Promise<MemorySummaryDto> =>
  apiFetch(`/api/memoria${scope(folderId)}`);

export const fetchMemoryHistory = (folderId: string | null): Promise<MemoryHistoryItem[]> =>
  apiFetch(`/api/memoria/historial${scope(folderId)}`);

const writing = new Map<string, Promise<MemoryProseDto | null>>();

/**
 * Redacta el resumen (F12.7 PR7a-2). `entriesKey` dice de qué entradas: salir y
 * volver mientras se redacta espera a la misma petición, en vez de pagar otra.
 */
export function writeMemoryProse(
  folderId: string | null,
  entriesKey: string,
): Promise<MemoryProseDto | null> {
  const key = `${folderId ?? ""}:${entriesKey}`;
  const current = writing.get(key);
  if (current) return current;
  const request = apiFetch<{ prose: MemoryProseDto | null }>(
    `/api/memoria/resumen${scope(folderId)}`,
    { method: "POST" },
  )
    .then(({ prose }) => prose)
    .finally(() => writing.delete(key));
  writing.set(key, request);
  return request;
}

export const editMemoryEntry = (id: string, text: string): Promise<MemoryEntryDto> =>
  change(apiFetch(entry(id), { method: "PATCH", body: { text } }));

export const removeMemoryEntry = (id: string): Promise<void> =>
  change(apiFetch(entry(id), { method: "DELETE" }));

export const restoreMemoryEntry = (id: string): Promise<void> =>
  change(apiFetch(`${entry(id)}/restaurar`, { method: "POST" }));

export const askMemory = (text: string, folderId: string | null): Promise<MemoryAnswerDto> =>
  change(
    apiFetch("/api/memoria/pregunta", {
      method: "POST",
      body: { text, ...(folderId ? { folderId } : {}) },
    }),
  );
