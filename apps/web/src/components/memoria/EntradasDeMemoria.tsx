import { NotebookPen } from "lucide-react";
import { ApiError } from "../../lib/api.js";
import {
  editMemoryEntry,
  removeMemoryEntry,
  restoreMemoryEntry,
} from "../../lib/memoria/memory-api.js";
import { memorySections } from "../../lib/memoria/memory-sections.js";
import { useMemorySummary } from "../../lib/memoria/use-memory-summary.js";
import { haceCuanto } from "../../lib/relative-time.js";
import { showToast } from "../../stores/toast-store.js";
import { Seccion, SkeletonDePagina } from "../configuracion/primitivas.js";
import { NoCargo } from "../folders/EstadosDeCarpeta.js";
import { AvisoDeMemoriaApagada } from "./AvisoDeMemoriaApagada.js";
import { EntradaDeMemoria } from "./EntradaDeMemoria.js";

// «Ver y editar lo que guardé» (F12.7 PR7a-2): las entradas una por una, que son
// lo que viaja a los chats y de donde sale el resumen. Página aparte y no un
// plegable del resumen: quitar cinco seguidas lo redactaría cinco veces, y así
// se redacta una, al volver.

export function EntradasDeMemoria({ folderId = null }: { folderId?: string | null }) {
  const { summary, failed, reload } = useMemorySummary(folderId, false);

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
      // Cambió en otra pestaña o la movió Presencia: la lista ya se recargó.
      if (!(e instanceof ApiError) || (e.status !== 409 && e.status !== 404)) throw e;
      showToast({ title: e.message });
    }
  }

  async function remove(id: string) {
    try {
      await removeMemoryEntry(id);
      showToast({
        title: "La quité de tu memoria.",
        tone: "success",
        ...(enabled ? { onUndo: () => void restoreEntry(id) } : {}),
      });
    } catch (e) {
      showToast({
        title: e instanceof ApiError ? e.message : "No pudimos quitarla. Inténtalo de nuevo.",
      });
    }
  }

  return (
    <>
      {!enabled && <AvisoDeMemoriaApagada />}

      {/* Lo de abajo es lo último que llegó: puede no traer el cambio de ahora. */}
      {failed && (
        <NoCargo
          mensaje="No pudimos actualizar la lista. Puede faltar lo último que cambiaste."
          onRetry={reload}
          className="mb-4 rounded-lg border border-line bg-card p-4"
        />
      )}

      <Seccion
        icono={NotebookPen}
        titulo="Lo que guardé"
        subtitulo={summary.updatedAt ? `Se actualizó ${haceCuanto(summary.updatedAt)}.` : undefined}
      >
        {summary.entries.length === 0 && (
          <p className="text-sm text-fg-muted">No tengo nada guardado.</p>
        )}
        {memorySections(summary.entries).map((section) => (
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
    </>
  );
}

/** «Deshacer», y «Restaurar» del historial. */
export async function restoreEntry(id: string): Promise<void> {
  try {
    await restoreMemoryEntry(id);
  } catch (e) {
    showToast({
      title: e instanceof ApiError ? e.message : "No pudimos restaurarla. Inténtalo de nuevo.",
    });
  }
}
