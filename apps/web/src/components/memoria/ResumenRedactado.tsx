import { BrainCircuit, ChevronRight, LoaderCircle, NotebookPen } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { MemorySummaryDto } from "@presencia/shared";
import { useMemoryProse } from "../../lib/memoria/use-memory-prose.js";
import { haceCuanto } from "../../lib/relative-time.js";
import { Seccion } from "../configuracion/primitivas.js";
import { NoCargo } from "../folders/EstadosDeCarpeta.js";

// Lo que se lee al abrir el Resumen de memoria (F12.7 PR7a-2): texto redactado
// por secciones, sin botones. Se corrige escribiendo («Pregunta o actualiza»,
// justo debajo) o una por una en «Ver y editar lo que guardé».

export function ResumenRedactado({
  folderId,
  summary,
  failed,
  reload,
  entriesPath,
}: {
  folderId: string | null;
  summary: MemorySummaryDto;
  /** La última recarga falló: el texto de aquí puede decir algo que ya se quitó. */
  failed: boolean;
  reload: () => Promise<void>;
  entriesPath: string;
}) {
  const writer = useMemoryProse(folderId, summary, reload);
  const { enabled, entries, updatedAt } = summary;

  let content: ReactNode;
  if (failed) {
    content = (
      <NoCargo
        mensaje="No pudimos actualizar tu resumen. Puede faltar lo último que cambiaste."
        onRetry={reload}
      />
    );
  } else if (entries.length === 0) {
    content = (
      <p className="text-sm text-fg-muted">
        {folderId
          ? "Todavía no he aprendido nada en esta carpeta."
          : "Todavía no he aprendido nada de ti."}{" "}
        Cuando un chat se queda quieto un rato, anoto lo que sirva para después.
      </p>
    );
  } else if (writer.prose) {
    content = writer.prose.sections.map(({ title, text }) => (
      <div key={title}>
        <h3 className="font-display text-[13px] font-semibold break-words text-fg-secondary">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line text-fg">
          {text}
        </p>
      </div>
    ));
  } else if (!enabled) {
    content = (
      <p className="text-sm text-fg-muted">
        Algo cambió desde el último resumen, y con la memoria apagada no redacto otro. Lo que guardé
        sigue en la lista.
      </p>
    );
  } else if (writer.failed) {
    content = (
      <NoCargo
        mensaje="No pude redactar tu resumen. Lo que guardé sigue aquí."
        onRetry={() => {
          writer.retry();
          return Promise.resolve();
        }}
      />
    );
  } else {
    content = <Redactando />;
  }

  return (
    <Seccion
      icono={BrainCircuit}
      titulo={folderId ? "Lo que sé de esta carpeta" : "Lo que sé de ti"}
      subtitulo={updatedAt ? `Se actualizó ${haceCuanto(updatedAt)}.` : undefined}
    >
      {content}
      {entries.length > 0 && (
        <Link
          to={entriesPath}
          className="-mx-2 -mb-2 flex items-center gap-2 rounded-b-md border-t border-line-subtle px-2 py-2.5 text-sm font-semibold text-accent hover:bg-secondary-hover"
        >
          <NotebookPen size={15} strokeWidth={1.75} className="shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">Ver y editar lo que guardé</span>
          <span className="text-[12.5px] font-normal text-fg-muted tabular-nums">
            {entries.length}
          </span>
          <ChevronRight
            size={15}
            strokeWidth={1.75}
            className="shrink-0 text-fg-muted"
            aria-hidden
          />
        </Link>
      )}
    </Seccion>
  );
}

/** Del tamaño de dos secciones cortas: lo más común. */
function Redactando() {
  return (
    <div role="status">
      <p className="mb-3 flex items-center gap-1.5 text-[12.5px] text-fg-muted">
        <LoaderCircle size={14} className="shrink-0 motion-safe:animate-spin" aria-hidden />
        Estoy redactando tu resumen…
      </p>
      {["w-24", "w-32"].map((title) => (
        <div key={title} className="mb-4 flex flex-col gap-2 last:mb-0" aria-hidden>
          <div className={`skeleton h-3.5 rounded-md ${title}`} />
          <div className="skeleton h-3.5 rounded-md" />
          <div className="skeleton h-3.5 rounded-md" />
          <div className="skeleton h-3.5 w-[60%] rounded-md" />
        </div>
      ))}
    </div>
  );
}
