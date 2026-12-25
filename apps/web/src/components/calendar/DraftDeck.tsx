import { CalendarPlus, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId } from "react";
import type { FolderDto, PublicationCardDto } from "@presencia/shared";
import { networksOf, type DraftGroup } from "../../lib/calendar/draft-groups.js";
import { collapseSection } from "../../lib/motion.js";
import { cardPreviewText } from "../cards/card-text.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";

// Un mazo de la bandeja: los borradores de una conversación
// (presencia-calendario.md §3). Cerrado se ve como tarjetas apiladas y dice
// de qué chat son, cuántos hay y para qué redes; al tocarlo se despliega en
// su lugar, igual que las carpetas del sidebar.
//
// Lo que se arrastra es cada borrador, nunca el mazo: programar varias
// publicaciones de un gesto es una acción en bloque, fuera de V1 (§7).

export function DraftDeck({
  group,
  folder,
  open,
  onToggle,
  onStartDrag,
  onSchedule,
  draggingId,
}: {
  group: DraftGroup;
  /** La carpeta del chat, si está en una. */
  folder: FolderDto | undefined;
  open: boolean;
  onToggle: () => void;
  onStartDrag?: (event: React.PointerEvent, card: PublicationCardDto) => void;
  onSchedule?: (card: PublicationCardDto) => void;
  draggingId: string | null;
}) {
  const listId = useId();
  const count = group.cards.length;
  const networks = networksOf(group.cards);
  // Sin chat: se eliminó, o su lista todavía no llega.
  const title =
    group.chat?.title ?? (group.kind === "orphans" ? "Sin conversación" : "Conversación");

  return (
    // shrink-0: la lista es una columna flex con scroll, y sin esto los mazos
    // se aplastarían para caber en vez de desbordar.
    <section className="shrink-0">
      <div className={`relative ${!open && count > 1 ? "pb-1.5" : ""}`}>
        {/* El canto de la tarjeta de abajo: solo si de verdad hay más de una. */}
        {!open && count > 1 && (
          <span
            aria-hidden="true"
            className="absolute inset-x-2 bottom-0 h-6 rounded-xl border border-ai-border bg-ai-bg"
          />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={listId}
          className={`relative flex w-full items-start gap-1.5 rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
            open
              ? "border-transparent hover:bg-secondary-hover"
              : "border-ai-border bg-ai-bg hover:border-line-focus"
          }`}
        >
          <ChevronRight
            size={13}
            strokeWidth={2.25}
            aria-hidden="true"
            className={`mt-0.5 shrink-0 text-fg-muted transition-transform duration-(--duration-fast) ease-(--ease-out) ${
              open ? "rotate-90" : ""
            }`}
          />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            {folder && (
              // El emoji lo elige el usuario: es un ícono suyo, no cromo.
              <span className="truncate text-[10.5px] text-fg-secondary">
                {folder.icon ?? "📁"} {folder.name}
              </span>
            )}
            <span className="truncate font-display text-[12.5px] font-bold text-fg" title={title}>
              {title}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-[11px] text-fg-secondary tabular-nums">
                {count === 1 ? "1 borrador" : `${String(count)} borradores`}
              </span>
              <span className="ml-auto flex items-center gap-1">
                {networks.map((network) => {
                  const { Logo, label } = NETWORK_META[network];
                  return (
                    <span key={network} title={label}>
                      <Logo size={12} />
                      <span className="sr-only">{label}</span>
                    </span>
                  );
                })}
              </span>
            </span>
          </span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={listId}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={collapseSection}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-2 pt-1 pb-1">
              {group.cards.map((card) => (
                <DraftCard
                  key={card.id}
                  card={card}
                  lifted={card.id === draggingId}
                  onStartDrag={onStartDrag}
                  onSchedule={onSchedule}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function DraftCard({
  card,
  lifted,
  onStartDrag,
  onSchedule,
}: {
  card: PublicationCardDto;
  /** Se está arrastrando: la original se atenúa y la sigue el fantasma. */
  lifted: boolean;
  onStartDrag?: (event: React.PointerEvent, card: PublicationCardDto) => void;
  onSchedule?: (card: PublicationCardDto) => void;
}) {
  const meta = NETWORK_META[card.network];
  return (
    <article
      // touch-action: sin esto, en una pantalla táctil el navegador
      // se queda el gesto para hacer scroll y el pointermove nunca
      // llega. En desktop no cambia nada.
      // touchAction solo cuando hay arrastre: en táctil dejaría
      // la lista sin scroll, porque todo deslizamiento vertical
      // que empiece sobre una tarjeta se lo comería el gesto.
      style={onStartDrag ? { touchAction: "none" } : undefined}
      onPointerDown={onStartDrag ? (event) => onStartDrag(event, card) : undefined}
      className={`rounded-xl border border-ai-border bg-ai-bg px-3 py-2.5 transition-opacity select-none ${
        onStartDrag ? "cursor-grab active:cursor-grabbing" : ""
      } ${lifted ? "opacity-40" : ""}`}
    >
      <div className="mb-1 flex items-center gap-2">
        <meta.Logo size={13} />
        <span className="font-display text-[11px] font-semibold" style={{ color: meta.color }}>
          {meta.label}
        </span>
        <span className="ml-auto rounded-full border border-ai-border px-2 font-display text-[9.5px] font-bold text-accent">
          Borrador
        </span>
      </div>
      <p className="line-clamp-2 text-[12px] leading-relaxed text-cal-draft-fg">
        {cardPreviewText(card.content)}
      </p>
      {onSchedule && (
        <button
          type="button"
          onClick={() => onSchedule(card)}
          className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border-[1.5px] border-line bg-card px-3 font-display text-[12px] font-semibold text-fg-secondary transition-colors hover:border-line-focus hover:text-brand"
        >
          <CalendarPlus size={14} strokeWidth={1.75} />
          Programar
        </button>
      )}
    </article>
  );
}
