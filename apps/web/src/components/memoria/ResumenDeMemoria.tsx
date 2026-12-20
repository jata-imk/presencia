import { FolderLock, History } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MEMORY_HISTORY_DAYS } from "@presencia/shared";
import { useMemorySummary } from "../../lib/memoria/use-memory-summary.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { Seccion, SeccionPlegable, SkeletonDePagina } from "../configuracion/primitivas.js";
import { NoCargo } from "../folders/EstadosDeCarpeta.js";
import { AvisoDeMemoriaApagada } from "./AvisoDeMemoriaApagada.js";
import { restoreEntry } from "./EntradasDeMemoria.js";
import { HistorialDeMemoria } from "./HistorialDeMemoria.js";
import { PreguntaOActualiza } from "./PreguntaOActualiza.js";
import { ResumenRedactado } from "./ResumenRedactado.js";

// El Resumen de memoria (F12.7 PR7 y PR7a-2): un texto que se lee, con cómo
// corregirlo escribiendo y su historial. Las entradas de donde sale viven en su
// propia página. La misma pantalla para la memoria del creator y para la de una
// carpeta con memoria propia.

export function ResumenDeMemoria({ folderId = null }: { folderId?: string | null }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const { summary, failed, history, historyFailed, reload } = useMemorySummary(
    folderId,
    historyOpen,
  );

  if (!summary) {
    if (!failed) return <SkeletonDePagina />;
    return (
      <NoCargo
        mensaje="No pudimos cargar tu memoria."
        onRetry={reload}
        className="rounded-lg border border-line bg-card p-6"
      />
    );
  }
  const { enabled } = summary;
  const entriesPath = folderId
    ? `/carpetas/${folderId}/memoria/entradas`
    : "/configuracion/voz-de-marca/memoria/entradas";

  return (
    <>
      {!enabled && <AvisoDeMemoriaApagada />}

      <ResumenRedactado
        folderId={folderId}
        summary={summary}
        failed={failed}
        reload={reload}
        entriesPath={entriesPath}
      />

      {enabled && (
        <PreguntaOActualiza
          folderId={folderId}
          questionsLeft={summary.questionsLeft}
          entriesPath={entriesPath}
        />
      )}

      {folderId === null && <CarpetasConMemoria />}

      <SeccionPlegable
        icono={History}
        titulo="Historial"
        resumen={`Lo que cambió en los últimos ${String(MEMORY_HISTORY_DAYS)} días`}
        abierta={historyOpen}
        onAlternar={() => setHistoryOpen((open) => !open)}
      >
        <HistorialDeMemoria
          items={history}
          failed={historyFailed}
          enabled={enabled}
          onRetry={reload}
          onRestore={restoreEntry}
        />
      </SeccionPlegable>
    </>
  );
}

/** Las carpetas aisladas: lo suyo no sale aquí, y sin esto parecería que falta. */
function CarpetasConMemoria() {
  const folders = useFoldersStore((s) => s.folders);
  const refresh = useFoldersStore((s) => s.refresh);
  useEffect(() => {
    if (!folders) void refresh();
  }, [folders, refresh]);
  const isolated = folders?.filter((folder) => folder.memoryScope === "folder") ?? [];
  if (isolated.length === 0) return null;
  return (
    <Seccion
      icono={FolderLock}
      titulo="Carpetas con memoria propia"
      subtitulo="Lo que aprendo en ellas no sale aquí ni en tus otros chats."
    >
      <ul className="-my-1.5 divide-y divide-line-subtle">
        {isolated.map((folder) => (
          <li key={folder.id}>
            <Link
              to={`/carpetas/${folder.id}/memoria`}
              className="flex items-center gap-2.5 rounded-md px-1 py-2.5 text-sm font-medium text-fg hover:bg-secondary-hover"
            >
              <span aria-hidden>{folder.icon ?? "📁"}</span>
              <span className="min-w-0 truncate">{folder.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Seccion>
  );
}
