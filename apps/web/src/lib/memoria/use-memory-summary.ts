import type { MemoryHistoryItem, MemorySummaryDto } from "@presencia/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMemoryHistory, fetchMemorySummary, watchMemory } from "./memory-api.js";

/**
 * Lo último que llegó de una ruta: mientras se vuelve a pedir, se conserva lo
 * anterior. Sin `enabled`, `reload` no hace nada.
 */
function useLatest<T>(load: () => Promise<T>, enabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  // Dos recargas seguidas pueden contestar al revés: vale la última que se pidió.
  const turn = useRef(0);
  // En un ref: quien guarda un cambio espera la respuesta con el `reload` de
  // cuando empezó, y si mientras se abrió el historial, también hay que pedirlo.
  const active = useRef(false);
  const reload = useCallback(async () => {
    if (!active.current) return;
    const mine = ++turn.current;
    try {
      const fresh = await load();
      if (mine !== turn.current) return;
      setData(fresh);
      setFailed(false);
    } catch {
      if (mine === turn.current) setFailed(true);
    }
  }, [load]);
  useEffect(() => {
    active.current = enabled;
    void reload();
    return () => {
      active.current = false;
      turn.current++;
    };
  }, [enabled, reload]);
  return { data, failed, reload };
}

export interface MemorySummaryController {
  /** null: todavía no llega. */
  summary: MemorySummaryDto | null;
  failed: boolean;
  history: MemoryHistoryItem[] | null;
  historyFailed: boolean;
  /** Vuelve a pedir lo que está a la vista. Después de un cambio pasa solo. */
  reload: () => Promise<void>;
}

/**
 * El Resumen de memoria en sus pantallas (F12.7 PR7). El historial se pide hasta
 * que se abre. Después de cada cambio se vuelve a pedir en vez de ajustarlo
 * aquí: editar crea otra entrada y mueve la vieja al historial, y esa regla
 * vive en la API.
 */
export function useMemorySummary(
  folderId: string | null,
  historyOpen: boolean,
): MemorySummaryController {
  const loadSummary = useCallback(() => fetchMemorySummary(folderId), [folderId]);
  const loadHistory = useCallback(() => fetchMemoryHistory(folderId), [folderId]);
  const summary = useLatest(loadSummary, true);
  const history = useLatest(loadHistory, historyOpen);
  const reloadSummary = summary.reload;
  const reloadHistory = history.reload;
  const reload = useCallback(async () => {
    await Promise.all([reloadSummary(), reloadHistory()]);
  }, [reloadSummary, reloadHistory]);
  useEffect(() => watchMemory(reload), [reload]);
  return {
    summary: summary.data,
    failed: summary.failed,
    history: history.data,
    historyFailed: history.failed,
    reload,
  };
}
