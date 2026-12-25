import { PanelLeftClose, PanelLeftOpen, Sparkles, X } from "lucide-react";
import type { FolderDto, PublicationCardDto } from "@presencia/shared";
import type { DraftGroupsState } from "../../lib/calendar/use-draft-groups.js";
import { BottomSheet } from "./BottomSheet.js";
import { DraftDeck } from "./DraftDeck.js";

// Bandeja de borradores (presencia-calendario.md §3): lo que se creó en Chat
// y todavía no tiene fecha, en un mazo por conversación (DraftDeck). Qué mazos
// están abiertos lo guarda la ruta (`useDraftGroups`), no el panel.
//
// A la IZQUIERDA y no a la derecha por dirección de lectura: la izquierda es
// el origen mental (de dónde vienen las cosas) y el calendario es el destino.
// Arrastrar de acá a un día es el flujo más común del módulo.
//
// Es una región hermana de la grilla, con su propio scroll — permitido por el
// addendum de ADR-014 ("un eje vertical por región", no por pantalla).
//
// Abajo de 768px no hay ancho para una columna fija ni gesto de arrastre, así
// que la misma lista se sirve como hoja inferior (`asSheet`) que se abre
// desde la toolbar, y cada borrador gana un botón "Programar" — el arrastre
// era su única forma de llegar a una fecha.

export function DraftsPanel({
  bandeja,
  folders,
  filtered = false,
  collapsed,
  onToggle,
  onStartDrag,
  onSchedule,
  draggingId,
  asSheet = false,
  dropTarget,
}: {
  bandeja: DraftGroupsState;
  /** Para nombrar la carpeta de cada conversación. */
  folders: FolderDto[];
  /** Hay filtros puestos: una bandeja vacía no significa que no haya borradores. */
  filtered?: boolean;
  collapsed: boolean;
  onToggle: () => void;
  /** Ausente en pantallas táctiles: ahí no hay arrastre (ver calendario.tsx). */
  onStartDrag?: (event: React.PointerEvent, card: PublicationCardDto) => void;
  /** Solo en la hoja mobile: reemplaza al arrastre para poner fecha. */
  onSchedule?: (card: PublicationCardDto) => void;
  draggingId: string | null;
  asSheet?: boolean;
  /**
   * Hay un arrastre en curso que se puede soltar acá (una publicación
   * programada volviendo a borrador). Solo cambia el aspecto: el destino lo
   * detecta el motor del gesto por `data-drop-drafts`.
   */
  dropTarget?: "idle" | "over";
}) {
  const { groups, count, isOpen, toggle } = bandeja;

  // Marca de destino: punteado cuando hay algo arrastrándose que puede caer
  // acá, relleno cuando el puntero está encima. Mismo lenguaje que las celdas
  // de la grilla, para que soltar en un lado o en el otro se lea igual.
  const dropClass =
    dropTarget === "over"
      ? "border-r-2 border-r-ai bg-cal-drop-target"
      : dropTarget === "idle"
        ? "border-r-2 border-dashed border-r-ai bg-cal-drop-valid"
        : "";

  if (collapsed && !asSheet) {
    return (
      <aside
        data-drop-drafts
        className={`flex w-14 shrink-0 flex-col items-center gap-3 border-r border-line bg-card py-3 ${dropClass}`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-label="Mostrar los borradores"
          aria-expanded={false}
          className="flex size-9 items-center justify-center rounded-lg bg-secondary text-brand transition-colors hover:bg-secondary-hover"
        >
          <PanelLeftOpen size={17} strokeWidth={1.75} />
        </button>
        {count > 0 && (
          <span className="rounded-full bg-accent-cta px-1.5 py-0.5 font-display text-[10px] font-bold text-accent-cta-fg">
            {count}
          </span>
        )}
        {/* Vertical para que el rail siga diciendo qué es sin ocupar ancho. */}
        <span
          className="font-display text-[13px] font-bold tracking-wide text-fg-secondary"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          Borradores
        </span>
      </aside>
    );
  }

  const body = (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="flex-1 font-display text-sm font-bold text-fg">
          Borradores <span className="text-accent">({count})</span>
        </h2>
        <button
          type="button"
          onClick={onToggle}
          aria-label={asSheet ? "Cerrar los borradores" : "Ocultar los borradores"}
          aria-expanded={asSheet ? undefined : true}
          className="flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary hover:text-brand"
        >
          {asSheet ? (
            <X size={17} strokeWidth={2} />
          ) : (
            <PanelLeftClose size={16} strokeWidth={1.75} />
          )}
        </button>
      </div>

      <p className="flex shrink-0 items-center gap-1.5 px-4 py-2 text-[11px] text-fg-muted">
        <Sparkles size={12} strokeWidth={1.75} className="shrink-0 text-ai" />
        {dropTarget
          ? "Suelta acá para devolverlo a borrador"
          : count > 0 && onStartDrag
            ? "Arrastra uno a un día para programarlo"
            : "Creados en Chat, sin fecha programada"}
      </p>

      {count === 0 ? (
        <p className="px-4 pt-2 text-[13px] leading-relaxed text-fg-secondary">
          {filtered
            ? "Ningún borrador coincide con los filtros."
            : "No tienes borradores sin fecha. Los que crees en Chat y no programes van a aparecer aquí."}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 touch-pan-y flex-col gap-2 overflow-y-auto overscroll-contain px-3 pt-1 pb-4">
          {groups.map((group) => (
            <DraftDeck
              key={group.key}
              group={group}
              folder={folders.find((folder) => folder.id === group.chat?.folderId)}
              open={isOpen(group.key)}
              onToggle={() => toggle(group.key)}
              onStartDrag={onStartDrag}
              onSchedule={onSchedule}
              draggingId={draggingId}
            />
          ))}
        </div>
      )}
    </>
  );

  if (asSheet) {
    return (
      <BottomSheet label="Borradores sin fecha" onClose={onToggle}>
        {body}
      </BottomSheet>
    );
  }

  return (
    <aside
      data-drop-drafts
      className={`flex w-[300px] shrink-0 flex-col border-r border-line bg-card ${dropClass}`}
    >
      {body}
    </aside>
  );
}
