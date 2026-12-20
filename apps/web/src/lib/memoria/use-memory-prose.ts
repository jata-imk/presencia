import type { MemoryProseDto, MemorySummaryDto } from "@presencia/shared";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api.js";
import { writeMemoryProse } from "./memory-api.js";

export interface MemoryProseController {
  /** null: no hay uno vigente. */
  prose: MemoryProseDto | null;
  /** No se pudo redactar. Sin esto y sin `prose`, se está redactando. */
  failed: boolean;
  retry: () => void;
}

/**
 * El resumen redactado de una pantalla (F12.7 PR7a-2). Si el que guardó la API
 * ya no dice lo que dicen las entradas, pide otro: una vez por cada cambio, y
 * nunca solo después de una falla. Con la memoria apagada no se redacta.
 */
export function useMemoryProse(
  folderId: string | null,
  summary: MemorySummaryDto | null,
  reload: () => Promise<void>,
): MemoryProseController {
  const needed =
    summary !== null && summary.enabled && !summary.prose && summary.entries.length > 0;
  /** De qué entradas sale: null si no hay nada que pedir. */
  const key = needed
    ? summary.entries
        .map((entry) => entry.id)
        .sort()
        .join()
    : null;
  const [written, setWritten] = useState<{ key: string; prose: MemoryProseDto } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Un conflicto es que las entradas cambiaron: se recarga y se pide otra vez.
  // Si con las mismas vuelve a chocar, es una falla y no un ciclo.
  const conflicted = useRef<string | null>(null);

  useEffect(() => {
    if (key === null) return;
    let current = true;
    setFailedKey(null);
    writeMemoryProse(folderId, key)
      .then((prose) => {
        if (!current) return;
        if (prose) setWritten({ key, prose });
        else setFailedKey(key);
      })
      .catch(async (error: unknown) => {
        if (!current) return;
        const conflict = error instanceof ApiError && error.status === 409;
        if (!conflict || conflicted.current === key) {
          setFailedKey(key);
          return;
        }
        conflicted.current = key;
        await reload();
        // Si la recarga trajo otras entradas, el efecto ya volvió a correr.
        if (current) setAttempt((n) => n + 1);
      });
    return () => {
      current = false;
    };
  }, [folderId, key, attempt, reload]);

  return {
    prose: summary?.prose ?? (key !== null && written?.key === key ? written.prose : null),
    failed: key !== null && failedKey === key,
    retry: () => {
      conflicted.current = null;
      setAttempt((n) => n + 1);
    },
  };
}
