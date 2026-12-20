import type {
  MemoryAnswerDto,
  MemoryEntryDto,
  MemoryHistoryItem,
  MemorySummaryDto,
} from "@presencia/shared";
import { apiFetch } from "../api.js";

// Las rutas de la pantalla del Resumen de memoria (F12.7 PR7). `folderId` es la
// carpeta con memoria propia; null, la memoria del creator.

const scope = (folderId: string | null) => (folderId ? `?folderId=${folderId}` : "");
const entry = (id: string) => `/api/memoria/entradas/${id}`;

export const fetchMemorySummary = (folderId: string | null): Promise<MemorySummaryDto> =>
  apiFetch(`/api/memoria${scope(folderId)}`);

export const fetchMemoryHistory = (folderId: string | null): Promise<MemoryHistoryItem[]> =>
  apiFetch(`/api/memoria/historial${scope(folderId)}`);

export const editMemoryEntry = (id: string, text: string): Promise<MemoryEntryDto> =>
  apiFetch(entry(id), { method: "PATCH", body: { text } });

export const removeMemoryEntry = (id: string): Promise<void> =>
  apiFetch(entry(id), { method: "DELETE" });

export const restoreMemoryEntry = (id: string): Promise<void> =>
  apiFetch(`${entry(id)}/restaurar`, { method: "POST" });

export const askMemory = (text: string, folderId: string | null): Promise<MemoryAnswerDto> =>
  apiFetch("/api/memoria/pregunta", {
    method: "POST",
    body: { text, ...(folderId ? { folderId } : {}) },
  });
