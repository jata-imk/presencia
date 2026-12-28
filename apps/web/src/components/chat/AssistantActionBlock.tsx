import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleAlert,
  CircleHelp,
  Loader2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  actionLinkLabel,
  APP_ACTIONS,
  splitActionTitle,
  type AppActionName,
  type AssistantActionStatus,
} from "@presencia/shared";
import type { AppActionCard } from "../../lib/chat-types.js";
import { useAssistantActionsStore } from "../../stores/assistant-actions-store.js";

// La tarjeta de permiso (F12.9 PR1, ADR-033): lo que el asistente quiere cambiar
// en la app y nadie ha hecho todavía. Con la anatomía del bloque de imagen
// (`ImageProposalBlock`), que ya es «proponer no es ejecutar». Ya resuelta, es una
// línea: lo que importa es qué quedó.
//
// Cada estado se entiende quieto, sobrevive a recargar y no caduca.

const BUTTON =
  "flex h-10 flex-1 items-center justify-center gap-2 rounded-md px-4 font-display text-sm font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:flex-none";
const PRIMARY = `${BUTTON} bg-primary text-primary-fg enabled:hover:bg-primary-hover`;
const SECONDARY = `${BUTTON} border border-line bg-card text-brand enabled:hover:bg-secondary`;

const CARD = "w-full max-w-[460px] rounded-xl border border-line bg-card p-3 text-sm";

export interface AssistantActionViewProps {
  action: string;
  /** Lo que va a pasar, escrito por el servidor, con su detalle y sus avisos (`splitActionTitle`). */
  title: string;
  status: AssistantActionStatus;
  /** Lo que pasó, o por qué no se pudo. */
  result: string | null;
  /** A dónde llevó la que ya se hizo: una ruta de aquí o una URL. */
  link?: { href: string; label: string } | null;
  /** Completa «No volver a preguntar para …». Sin él, esa acción siempre pregunta. */
  alwaysLabel?: string;
  /** Un clic va en vuelo. */
  busy: boolean;
  /** Ya se sabe cómo va hoy. Antes, sin botones. */
  ready: boolean;
  onConfirm: (always: boolean) => void;
  onDecline: () => void;
}

/** La vista, sin store: las historias la pintan en cada estado. */
export function AssistantActionView({
  action,
  title: fullTitle,
  status,
  result,
  link,
  alwaysLabel,
  busy,
  ready,
  onConfirm,
  onDecline,
}: AssistantActionViewProps) {
  const [always, setAlways] = useState(false);
  const { title, detail, warnings } = splitActionTitle(fullTitle, action);

  if (status === "done") {
    return (
      <Line icon={<Check size={15} aria-hidden className="text-success" />}>
        {result ?? title}
        {link && <ResultLink {...link} />}
      </Line>
    );
  }
  if (status === "declined") {
    return (
      <Line icon={<X size={15} aria-hidden className="text-fg-muted" />} muted>
        No se hizo: {title.charAt(0).toLowerCase() + title.slice(1)}
      </Line>
    );
  }
  if (status === "running" && !busy) {
    return (
      <Line
        icon={<Loader2 size={15} aria-hidden className="text-accent motion-safe:animate-spin" />}
      >
        {title}…
      </Line>
    );
  }

  return (
    <section aria-label="Cambio en Presencia" className={`${CARD} flex flex-col gap-3`}>
      <p className="font-display font-semibold text-pretty break-words text-fg">{title}</p>
      {detail && (
        <p className="rounded-lg bg-secondary px-3 py-2 leading-normal break-words whitespace-pre-wrap text-fg">
          {detail}
        </p>
      )}
      {/* Ya no se puede confirmar: lo que decían los avisos dejó de importar. */}
      {status !== "unknown" &&
        warnings.map((warning) => (
          <Notice
            key={warning}
            role="status"
            icon={<TriangleAlert size={14} aria-hidden className="text-warning-fg" />}
          >
            {warning}
          </Notice>
        ))}
      {status === "failed" && (
        <Notice role="alert" icon={<CircleAlert size={14} aria-hidden className="text-error-fg" />}>
          {result ?? "No se pudo hacer el cambio."}
        </Notice>
      )}
      {status === "unknown" ? (
        <Notice
          role="status"
          icon={<CircleHelp size={14} aria-hidden className="text-warning-fg" />}
        >
          {result ??
            "Se cortó a la mitad y no sé si el cambio quedó. Revísalo antes de pedirlo otra vez."}
        </Notice>
      ) : (
        ready && (
          <>
            {alwaysLabel && status !== "failed" && (
              <label className="flex cursor-pointer items-start gap-2 text-[13px] leading-normal text-fg-secondary">
                <input
                  type="checkbox"
                  checked={always}
                  disabled={busy}
                  onChange={(event) => setAlways(event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
                />
                <span className="text-pretty">
                  No volver a preguntar para {alwaysLabel}
                  {always && (
                    <span className="block">Lo cambias en Configuración › Herramientas.</span>
                  )}
                </span>
              </label>
            )}
            <div className="flex gap-2 sm:justify-end">
              <button type="button" disabled={busy} onClick={onDecline} className={SECONDARY}>
                No
              </button>
              <button
                type="button"
                disabled={busy}
                aria-busy={busy}
                onClick={() => onConfirm(always)}
                className={PRIMARY}
              >
                {busy && <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden />}
                {status === "failed" ? "Reintentar" : "Hacerlo"}
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}

/** A dónde llevó el cambio. Lo de fuera de Presencia se abre en otra pestaña. */
function ResultLink({ href, label }: { href: string; label: string }) {
  const inside = href.startsWith("/");
  const Icon = inside ? ArrowRight : ArrowUpRight;
  const className =
    "mt-1 flex w-fit items-center gap-1 rounded-sm py-1 font-display font-semibold text-brand hover:underline";
  const content = (
    <>
      {label}
      <Icon size={14} aria-hidden />
    </>
  );
  return inside ? (
    <Link to={href} className={className}>
      {content}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  );
}

/** Ya resuelta: una línea que dice qué quedó. */
function Line({
  icon,
  muted,
  children,
}: {
  icon: ReactNode;
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <div role="status" className={`${CARD} flex items-start gap-2`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span
        className={`min-w-0 text-pretty break-words ${muted ? "text-fg-secondary" : "text-fg"}`}
      >
        {children}
      </span>
    </div>
  );
}

function Notice({
  role,
  icon,
  children,
}: {
  role: "alert" | "status";
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role={role}
      className="flex items-start gap-2 text-[13px] leading-normal text-fg-secondary"
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0 flex-1 text-pretty">{children}</span>
    </div>
  );
}

/** Cómo nació, para cuando el servidor todavía no contesta. */
const BORN: Record<AppActionCard["estado"], AssistantActionStatus> = {
  propuesta: "pending",
  hecha: "done",
  fallo: "failed",
  en_duda: "unknown",
};

/** Cada cuánto se vuelve a leer una que sigue en curso. */
const RUNNING_REFRESH_MS = 30_000;

/** La tarjeta conectada: la de la parte del mensaje, con su estado de hoy. */
export function AssistantActionBlock({ chatId, card }: { chatId: string; card: AppActionCard }) {
  const today = useAssistantActionsStore((s) => s.byId[card.accionId]);
  const busy = useAssistantActionsStore((s) => s.sending[card.accionId] === true);
  const ready = useAssistantActionsStore((s) => s.loadedChat === chatId);
  const confirm = useAssistantActionsStore((s) => s.confirm);
  const decline = useAssistantActionsStore((s) => s.decline);
  const revalidate = useAssistantActionsStore((s) => s.revalidate);
  // Si el proceso murió a la mitad, nadie avisa: la API la da por dudosa a los 2
  // minutos, y solo al leerla.
  const running = today?.status === "running";
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => void revalidate(chatId), RUNNING_REFRESH_MS);
    return () => clearInterval(timer);
  }, [running, chatId, revalidate]);
  // Una acción que esta versión no conoce (la pestaña quedó vieja) no la tumba.
  const action = APP_ACTIONS[card.accion] as (typeof APP_ACTIONS)[AppActionName] | undefined;
  const href = today ? today.link : "enlace" in card ? card.enlace : null;

  return (
    <AssistantActionView
      action={card.accion}
      title={today?.title ?? card.resumen}
      status={today?.status ?? BORN[card.estado]}
      result={today ? today.result : "resultado" in card ? card.resultado : null}
      link={href ? { href, label: actionLinkLabel(card.accion) } : null}
      alwaysLabel={action?.allowsAlways ? action.label : undefined}
      busy={busy}
      ready={ready}
      onConfirm={(always) => void confirm(card.accionId, always)}
      onDecline={() => void decline(card.accionId)}
    />
  );
}
