import { BrainCircuit, FolderLock, History } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MEMORY_HISTORY_DAYS } from "@presencia/shared";
import { ApiError } from "../../lib/api.js";
import {
  editMemoryEntry,
  removeMemoryEntry,
  restoreMemoryEntry,
} from "../../lib/memoria/memory-api.js";
import { memorySections } from "../../lib/memoria/memory-sections.js";
import { useMemorySummary } from "../../lib/memoria/use-memory-summary.js";
import { haceCuanto } from "../../lib/relative-time.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { showToast } from "../../stores/toast-store.js";
import { Aviso, Seccion, SeccionPlegable, SkeletonDePagina } from "../configuracion/primitivas.js";
import { NoCargo } from "../folders/EstadosDeCarpeta.js";
import { EntradaDeMemoria } from "./EntradaDeMemoria.js";
import { HistorialDeMemoria } from "./HistorialDeMemoria.js";
import { PreguntaOActualiza } from "./PreguntaOActualiza.js";

// El Resumen de memoria (F12.7 PR7): lo que Presencia aprendió, por secciones,
// con cómo corregirlo y su historial. La misma pantalla para la memoria del
// creator y para la de una carpeta con memoria propia.

const messageOf = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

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

  async function edit(id: string, text: string) {
    try {
      await editMemoryEntry(id, text);
    } catch (e) {
      // Cambió en otra pestaña o la movió Presencia: la lista de aquí es vieja.
      if (!(e instanceof ApiError) || (e.status !== 409 && e.status !== 404)) throw e;
      showToast({ title: e.message });
    }
    await reload();
  }

  async function restore(id: string) {
    try {
      await restoreMemoryEntry(id);
    } catch (e) {
      showToast({ title: messageOf(e, "No pudimos restaurarla. Inténtalo de nuevo.") });
    }
    await reload();
  }

  async function remove(id: string) {
    try {
      await removeMemoryEntry(id);
      showToast({
        title: "La quité de tu memoria.",
        tone: "success",
        ...(enabled ? { onUndo: () => void restore(id) } : {}),
      });
    } catch (e) {
      showToast({ title: messageOf(e, "No pudimos quitarla. Inténtalo de nuevo.") });
    }
    await reload();
  }

  const sections = memorySections(summary.entries);
  return (
    <>
      {enabled ? (
        <PreguntaOActualiza
          folderId={folderId}
          questionsLeft={summary.questionsLeft}
          onChanged={() => void reload()}
        />
      ) : (
        <div className="mb-4">
          <Aviso>
            Tienes apagada «Recordar entre chats»: nada de esto se usa en tus chats y no se guarda
            nada nuevo. Puedes revisarlo y quitar lo que quieras.{" "}
            <Link to="/configuracion/voz-de-marca" className="font-semibold underline">
              Prenderla en tu Voz de marca
            </Link>
          </Aviso>
        </div>
      )}

      {/* Lo de abajo es lo último que llegó: puede no traer el cambio de ahora. */}
      {failed && (
        <NoCargo
          mensaje="No pudimos actualizar la lista. Puede faltar lo último que cambiaste."
          onRetry={reload}
          className="mb-4 rounded-lg border border-line bg-card p-4"
        />
      )}

      <Seccion
        icono={BrainCircuit}
        titulo="Lo que recuerdo"
        subtitulo={summary.updatedAt ? `Se actualizó ${haceCuanto(summary.updatedAt)}.` : undefined}
      >
        {sections.length === 0 && (
          <p className="text-sm text-fg-muted">
            {folderId
              ? "Todavía no he aprendido nada en esta carpeta."
              : "Todavía no he aprendido nada de ti."}{" "}
            Cuando un chat se queda quieto un rato, anoto lo que sirva para después.
          </p>
        )}
        {sections.map((section) => (
          <div key={section.name}>
            <h3 className="font-display text-[13px] font-semibold break-words text-fg-secondary">
              {section.name}
            </h3>
            <ul className="mt-0.5">
              {section.entries.map((entry) => (
                <EntradaDeMemoria
                  key={entry.id}
                  entry={entry}
                  canEdit={enabled}
                  onEdit={(text) => edit(entry.id, text)}
                  onRemove={() => remove(entry.id)}
                />
              ))}
            </ul>
          </div>
        ))}
      </Seccion>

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
          onRestore={restore}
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
