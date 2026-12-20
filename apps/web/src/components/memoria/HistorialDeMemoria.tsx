import { useState } from "react";
import { Link } from "react-router";
import type { MemoryHistoryItem } from "@presencia/shared";
import { haceCuanto } from "../../lib/relative-time.js";
import { NoCargo } from "../folders/EstadosDeCarpeta.js";

// El historial del Resumen de memoria (F12.7 PR7): qué se agregó, cambió o
// quitó en los últimos 30 días, y de qué chat salió.

/** "La cambiaste", "La anotó Presencia"…: qué pasó y quién fue. */
function quePaso({ kind, by }: MemoryHistoryItem): string {
  if (kind === "removed") return "La quitaste";
  if (kind === "ended") return "Dejó de ser cierta";
  if (by === "creator") return kind === "changed" ? "La cambiaste" : "La agregaste";
  return kind === "changed" ? "La cambió Presencia" : "La anotó Presencia";
}

const ACCION = "font-semibold text-accent hover:underline disabled:opacity-60";

export function HistorialDeMemoria({
  items,
  failed,
  enabled,
  onRetry,
  onRestore,
}: {
  /** null: todavía no llega. */
  items: MemoryHistoryItem[] | null;
  failed: boolean;
  /** Con la memoria apagada no se restaura: sería volver a guardar. */
  enabled: boolean;
  onRetry: () => Promise<void>;
  onRestore: (entryId: string) => Promise<void>;
}) {
  const [restoring, setRestoring] = useState<string | null>(null);
  if (items === null) {
    if (failed) return <NoCargo mensaje="No pudimos cargar el historial." onRetry={onRetry} />;
    return (
      <div aria-busy="true" aria-label="Cargando el historial" className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-12 rounded-md" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <p className="text-sm text-fg-muted">
        Nada ha cambiado en los últimos 30 días. Aquí vas a ver lo que se agregue, cambie o quites.
      </p>
    );
  }
  return (
    <ul className="-my-2.5 divide-y divide-line-subtle">
      {items.map((item) => {
        const canRestore = item.kind === "removed" && enabled;
        return (
          <li key={`${item.entryId}-${item.kind}`} className="py-2.5">
            <p className="text-[11.5px] text-fg-muted">
              <span className="font-semibold text-fg-secondary">{quePaso(item)}</span> ·{" "}
              <time dateTime={item.at}>{haceCuanto(item.at)}</time> · {item.section}
            </p>
            {item.before.map((before, i) => (
              <p key={i} className="mt-0.5 text-[12.5px] leading-snug break-words text-fg-muted">
                <del>{before}</del>
              </p>
            ))}
            <p className="mt-0.5 text-sm leading-snug break-words text-fg">
              {item.kind === "removed" || item.kind === "ended" ? (
                <del>{item.text}</del>
              ) : (
                item.text
              )}
            </p>
            {(item.chat || canRestore) && (
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                {canRestore && (
                  <button
                    type="button"
                    disabled={restoring !== null}
                    onClick={() => {
                      setRestoring(item.entryId);
                      void onRestore(item.entryId).finally(() => setRestoring(null));
                    }}
                    className={ACCION}
                  >
                    {restoring === item.entryId ? "Restaurando…" : "Restaurar"}
                  </button>
                )}
                {item.chat && (
                  <Link to={`/chats/${item.chat.id}`} title={item.chat.title} className={ACCION}>
                    Abrir el chat
                  </Link>
                )}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
