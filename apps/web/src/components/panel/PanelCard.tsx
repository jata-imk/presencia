import {
  AlertCircle,
  ArrowLeft,
  BarChart2,
  Calendar,
  CalendarClock,
  Check,
  ExternalLink,
  GalleryHorizontal,
  Eye,
  ImageIcon,
  Link2,
  Lock,
  Monitor,
  Pencil,
  RefreshCw,
  Repeat2,
  Smartphone,
  Sparkles,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import {
  NETWORK_MAX_IMAGES,
  NETWORK_TEXT_LIMITS,
  buildPostText,
  trimToLimitInstruction,
  type CardStatus,
  type CardVersionDto,
  type ChannelAccountDto,
  type PublicationCardDto,
  type SocialNetwork,
} from "@presencia/shared";
import { textoAdaptar } from "../../lib/adaptar.js";
import {
  missingImageNote,
  missingImages,
  missingImagesNotice,
} from "../../lib/cards/card-image.js";
import { useCardController, type CardController } from "../../lib/cards/use-card-controller.js";
import { ApiError } from "../../lib/api.js";
import {
  cancelRewrite,
  fetchCardVersions,
  restoreCardVersion,
  rewriteCard,
} from "../../lib/cards-api.js";
import { cuotaAgotadaDe } from "../../lib/cuota-agotada.js";
import { NETWORK_LABELS } from "../../lib/network-labels.js";
import { useCardsByIds, useCardsStore } from "../../stores/cards-store.js";
import { percentLabel } from "../../lib/cards/price-label.js";
import { useToastStore } from "../../stores/toast-store.js";
import { usePublicationPanelStore, type PanelMode } from "../../stores/publication-panel-store.js";
import { PublishedBanner, ScheduledBanner } from "../cards/Banner.js";
import { EmptyImageState, JobNotice, SelectedImage } from "../cards/CardMedia.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { NetworkPreview } from "../preview/NetworkPreview.js";
import type { PreviewAccount } from "../preview/PreviewParts.js";
import { QuotaExhaustedModal } from "../QuotaExhaustedModal.js";
import { AskBar } from "./AskBar.js";
import { ContentEditor, type SaveState } from "./ContentEditor.js";
import { CarouselEditor } from "./CarouselEditor.js";
import { Notice, Segmented, Section } from "./PanelParts.js";
import {
  CompareView,
  VersionsButton,
  VersionsMenu,
  ViewingBanner,
  versionAsContent,
} from "./Versions.js";
import { Tooltip } from "../ui/Tooltip.js";

// El contenido del panel de publicación (F10.5, rd-panel.jsx → Panel): las
// pestañas de las cards abiertas, el conmutador Vista previa / Editar, el
// cuerpo y las acciones según el estado. Lee la card viva de cards-store, así
// que lo que cambie en otra parte (el worker termina la imagen, otra pestaña
// la programa) se ve aquí sin hacer nada.

const EDITABLE: CardStatus[] = ["draft", "failed"];

export function PanelCard({
  channels,
  onAdapt,
  mobile = false,
}: {
  /** Las cuentas conectadas; null mientras cargan. */
  channels: ChannelAccountDto[] | null;
  onAdapt: (text: string) => void;
  mobile?: boolean;
}) {
  const cardIds = usePublicationPanelStore((s) => s.cardIds);
  const activeId = usePublicationPanelStore((s) => s.activeId);
  const mode = usePublicationPanelStore((s) => s.mode);
  const setMode = usePublicationPanelStore((s) => s.setMode);
  const close = usePublicationPanelStore((s) => s.close);
  const cards = useCardsByIds(cardIds);
  const controller = useCardController(activeId ?? undefined);
  const { card } = controller;

  const applyCards = useCardsStore((s) => s.apply);
  const toast = useToastStore((s) => s.show);

  const editable = card ? EDITABLE.includes(card.status) : false;

  // Versiones del texto (F10.5 PR3). La lista se pide al abrir la card y al
  // abrir el menú; entre medio, lo que devuelve cada guardado basta para
  // saber en qué versión se va.
  const [versions, setVersions] = useState<CardVersionDto[] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [comparing, setComparing] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  // Restaurar remonta el editor: lo que se escriba después es otra sesión,
  // y el borrador arranca del texto restaurado.
  const [editorKey, setEditorKey] = useState(0);
  const flushEditor = useRef<(() => Promise<boolean>) | null>(null);
  const cardId = card?.id;

  const refreshVersions = useCallback(() => {
    if (!cardId) return;
    fetchCardVersions(cardId)
      .then(setVersions)
      .catch(() => {
        // Sin historial el panel sigue sirviendo; el menú muestra su esqueleto de carga.
      });
  }, [cardId]);
  useEffect(() => refreshVersions(), [refreshVersions]);

  const onSaved = useCallback((version: CardVersionDto) => {
    setVersions((list) => {
      if (!list) return [version];
      const rest = list.filter((v) => v.n !== version.n);
      return [...rest, version].sort((a, b) => a.n - b.n);
    });
  }, []);

  const latest = versions?.at(-1)?.n ?? null;
  const viewed = viewing !== null ? versions?.find((v) => v.n === viewing) : undefined;
  const compared = comparing !== null ? versions?.find((v) => v.n === comparing) : undefined;
  const lookingBack = Boolean(viewed) || Boolean(compared);

  // Pedir un cambio a la IA (F10.5 PR4). Mientras reescribe, Editar se
  // apaga: lo que se escribiera a mano en ese rato lo pisaría el resultado.
  const [rewriting, setRewriting] = useState(false);
  // El candado de verdad: el estado se actualiza hasta el siguiente render, y
  // entre el click y ahí pasan dos awaits (guardar lo pendiente, esperar un
  // "Detener" en vuelo). Sin el ref, un segundo atajo se colaba en ese hueco.
  const rewritingRef = useRef(false);
  const rewriteAbort = useRef<AbortController | null>(null);
  // El DELETE de "Detener" en vuelo: el siguiente pedido lo espera, o podría
  // llegar al servidor antes y chocar con el candado de la detenida.
  const cancelling = useRef<Promise<void> | null>(null);
  const effectiveMode: PanelMode = editable && !lookingBack && !rewriting ? mode : "preview";

  async function askAI(instruction: string) {
    if (!card || rewritingRef.current) return;
    rewritingRef.current = true;
    setRewriting(true);
    setViewing(null);
    setComparing(null);
    const abort = new AbortController();
    rewriteAbort.current = abort;
    // Con margen: el reloj del servidor y el del navegador no coinciden.
    const startedAt = Date.now() - 60_000;
    try {
      // Lo que el editor tenga pendiente se guarda antes: la IA parte del
      // texto guardado, no del que el usuario acaba de escribir.
      if (flushEditor.current && !(await flushEditor.current())) {
        toast({
          title: "No se pudo pedir el cambio",
          description: "Tu último cambio no se guardó. Revísalo y vuelve a intentarlo.",
        });
        return;
      }
      await cancelling.current;
      const result = await rewriteCard(card.id, instruction, abort.signal);
      applyCards(result.card);
      onSaved(result.version);
      setEditorKey((k) => k + 1);
      if (result.changed) {
        // La anterior sale de la respuesta y no de la lista del panel: la
        // lista pudo no haber cargado, o quedarse atrás del guardado de
        // arriba. Los números son consecutivos por card.
        const before = result.version.n - 1;
        refreshVersions();
        // El resultado se ve como diff contra lo que había: así se nota qué
        // cambió sin tener que leerlo todo otra vez.
        setComparing(before);
        toast({
          title: `Ajustada por IA · Versión ${String(result.version.n)}`,
          tone: "success",
          onUndo: () => void restore(before),
        });
      } else {
        toast({
          title: "La IA dejó el borrador igual",
          description: "Prueba pedirlo de otra forma.",
        });
      }
    } catch (err) {
      const agotada = cuotaAgotadaDe(err);
      if (agotada) controller.showCuota(agotada);
      else if (abort.signal.aborted) {
        // "Detener" pudo llegar tarde: si el servidor ya había guardado (el
        // COMMIT pasó antes que el DELETE), la versión existe y se cobró.
        // Antes de decir "no se cobró" se pregunta al historial.
        await cancelling.current;
        const saved = await fetchCardVersions(card.id)
          .then((list) => {
            setVersions(list);
            const last = list.at(-1);
            return last?.source === "ai" &&
              last.instruction === instruction &&
              Date.parse(last.createdAt) >= startedAt
              ? last
              : null;
          })
          .catch(() => null);
        if (saved) {
          setEditorKey((k) => k + 1);
          toast({
            title: `Ya se había guardado · Versión ${String(saved.n)}`,
            description: "La reescritura terminó antes de detenerla.",
            tone: "success",
            onUndo: () => void restore(saved.n - 1),
          });
        } else {
          toast({ title: "Se detuvo la reescritura", description: "No se cobró nada." });
        }
      } else {
        toast({
          title: "No se pudo pedir el cambio",
          description: err instanceof ApiError ? err.message : "Inténtalo de nuevo.",
        });
      }
    } finally {
      rewriteAbort.current = null;
      rewritingRef.current = false;
      setRewriting(false);
    }
  }
  // Cambiar de pestaña o cerrar el panel NO la detiene: el resultado llega
  // igual a cards-store y queda como versión. Solo "Detener" la cancela.

  async function restore(n: number) {
    if (!card) return;
    setMenuOpen(false);
    // Lo que el editor tenga pendiente se guarda ANTES: si saliera después
    // (al remontarse el editor) pisaría la versión restaurada.
    if (flushEditor.current && !(await flushEditor.current())) {
      toast({
        title: "No se pudo restaurar esa versión",
        description: "Tu último cambio no se guardó. Revísalo y vuelve a intentarlo.",
      });
      return;
    }
    try {
      const result = await restoreCardVersion(card.id, n);
      applyCards(result.card);
      onSaved(result.version);
      setViewing(null);
      setComparing(null);
      setEditorKey((k) => k + 1);
      toast({
        title: `Restauraste la Versión ${String(n)}`,
        description: `Ahora es la Versión ${String(result.version.n)}. No se borró ninguna.`,
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "No se pudo restaurar esa versión",
        description: err instanceof ApiError ? err.message : "Inténtalo de nuevo.",
      });
    }
  }

  // ⌘E / Ctrl+E alterna vista previa y edición (rd-main.jsx, tip del panel).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "e") return;
      if (!editable || lookingBack) return;
      e.preventDefault();
      setMode(effectiveMode === "edit" ? "preview" : "edit");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editable, lookingBack, effectiveMode, setMode]);

  const account = accountFor(card, channels);

  return (
    <section
      aria-label="Panel de publicación"
      className="relative flex h-full min-h-0 flex-col border-l border-line bg-card"
    >
      {controller.cuota && (
        <QuotaExhaustedModal quota={controller.cuota} onDismiss={controller.dismissCuota} />
      )}

      {mobile && (
        <div className="flex h-12 shrink-0 items-center border-b border-line px-2">
          <button
            type="button"
            onClick={close}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 font-display text-[13px] font-semibold text-fg-secondary hover:bg-surface"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Chat
          </button>
        </div>
      )}

      <Tabs cards={cards} activeId={activeId} mobile={mobile} onClose={close} />

      <div className="relative flex h-[46px] shrink-0 items-center gap-2.5 border-b border-line px-3">
        <Segmented
          label="Modo del panel"
          value={effectiveMode}
          onChange={(m) => {
            setViewing(null);
            setComparing(null);
            setMode(m);
          }}
          options={[
            { value: "preview", label: "Vista previa", Icon: Eye },
            {
              value: "edit",
              label: "Editar",
              Icon: editable ? Pencil : Lock,
              disabled: !editable || rewriting,
              title: editable ? "Editar (Ctrl+E)" : "Solo se editan borradores",
            },
          ]}
        />
        {!mobile && <SaveIndicator state={saveState} latest={latest} />}
        <span className="flex-1" />
        {card && (
          <VersionsButton
            latest={latest}
            viewing={viewing}
            open={menuOpen}
            onToggle={() => {
              if (!menuOpen) refreshVersions();
              setMenuOpen(!menuOpen);
            }}
          />
        )}
        {menuOpen && card && (
          <VersionsMenu
            versions={versions}
            viewing={viewing}
            editable={editable}
            mobile={mobile}
            onView={(n) => {
              setComparing(null);
              setViewing(n === latest ? null : n);
              setMenuOpen(false);
            }}
            onCompare={(n) => {
              setViewing(null);
              setComparing(n);
              setMenuOpen(false);
            }}
            onRestore={(n) => void restore(n)}
            onClose={() => setMenuOpen(false)}
          />
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!card ? (
          <p className="p-6 text-sm text-fg-muted">Cargando borrador…</p>
        ) : compared && latest !== null ? (
          <CompareView
            version={compared}
            latest={latest}
            current={card.content}
            network={card.network}
            editable={editable}
            onRestore={() => void restore(compared.n)}
            onClose={() => setComparing(null)}
          />
        ) : (
          <>
            <StatusBanner card={card} />
            {editable && !lookingBack && <FirstTimeTip />}
            {viewed && (
              <ViewingBanner
                version={viewed}
                editable={editable}
                onCompare={() => {
                  setComparing(viewed.n);
                  setViewing(null);
                }}
                onRestore={() => void restore(viewed.n)}
                onBack={() => setViewing(null)}
              />
            )}
            {effectiveMode === "preview" ? (
              <PreviewBody
                card={viewed ? { ...card, content: versionAsContent(viewed, card.content) } : card}
                controller={controller}
                account={account}
                // Mientras las cuentas cargan no se sabe si hay una: decir
                // "Conecta tu cuenta" ahí sería afirmar algo falso.
                missingAccount={channels !== null && account === null}
                onEditImage={() => setMode("edit")}
                rewriting={rewriting}
                onTrim={
                  editable && !viewed
                    ? () => void askAI(trimToLimitInstruction(NETWORK_TEXT_LIMITS[card.network]))
                    : undefined
                }
              />
            ) : (
              <EditBody
                card={card}
                controller={controller}
                editorKey={editorKey}
                onSaved={onSaved}
                onSaveState={setSaveState}
                flushRef={flushEditor}
              />
            )}
          </>
        )}
      </div>

      {card && editable && (
        <AskBar
          busy={rewriting}
          // Mirando una versión vieja no: el cambio se aplicaría a la actual,
          // no a la que se ve. Comparando sí, porque la actual está a la vista.
          disabled={Boolean(viewed)}
          mobile={mobile}
          onSubmit={(instruction) => void askAI(instruction)}
          onStop={() => {
            rewriteAbort.current?.abort();
            cancelling.current = cancelRewrite(card.id)
              .catch(() => {
                // Si no llega, el candado del servidor se suelta al terminar.
              })
              .finally(() => {
                cancelling.current = null;
              });
          }}
        />
      )}
      {card && <Footer card={card} controller={controller} onAdapt={onAdapt} />}
    </section>
  );
}

const TIP_KEY = "presencia.panel.tip";

/**
 * La primera vez que se abre el panel (nota de decisiones del diseño): un
 * solo tip descartable que presenta los dos flujos del panel. Se recuerda en
 * este navegador; si se pierde, lo peor es volver a verlo.
 */
function FirstTimeTip() {
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(TIP_KEY) === "1";
    } catch {
      return true;
    }
  });
  if (seen) return null;
  return (
    <div className="flex items-start gap-2.5 border-b border-line bg-tint-plum px-4 py-2.5 text-[13px] leading-normal text-fg">
      <Sparkles size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
      <p className="flex-1">
        <b>Edita aquí o pídele un cambio a la IA:</b> todo queda en versiones. Ctrl+E alterna vista
        previa y edición.
      </p>
      <button
        type="button"
        onClick={() => {
          setSeen(true);
          try {
            localStorage.setItem(TIP_KEY, "1");
          } catch {
            // Sin almacenamiento, el tip solo vuelve a aparecer.
          }
        }}
        className="shrink-0 font-display text-xs font-semibold text-accent"
      >
        Entendido
      </button>
    </div>
  );
}

/** "Guardando…" / "Guardado · v4" / el error del último guardado. */
function SaveIndicator({ state, latest }: { state: SaveState; latest: number | null }) {
  if (state.kind === "idle") return null;
  if (state.kind === "error") {
    return (
      <Tooltip label={state.message}>
        <span role="alert" className="truncate text-[11.5px] text-error">
          {state.message}
        </span>
      </Tooltip>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] whitespace-nowrap text-fg-muted">
      {state.kind === "saving" ? (
        <>
          <span className="inline-block size-2.5 animate-spin rounded-full border-[1.5px] border-line border-t-fg-muted" />
          Guardando…
        </>
      ) : (
        <>
          <Check size={12} aria-hidden="true" />
          Guardado{latest !== null ? ` · v${String(latest)}` : ""}
        </>
      )}
    </span>
  );
}

/** La cuenta con la que se publicaría: la elegida al programar, o la conectada de esa red. */
export function accountFor(
  card: PublicationCardDto | undefined,
  channels: ChannelAccountDto[] | null,
): PreviewAccount | null {
  if (!card || !channels) return null;
  const chosen =
    channels.find((c) => c.id === card.socialAccountId) ??
    channels.find((c) => c.network === card.network && c.status === "active");
  if (!chosen) return null;
  return { name: chosen.displayName ?? `Tu cuenta de ${NETWORK_LABELS[card.network]}` };
}

const STATUS_DOT: Record<CardStatus, string> = {
  draft: "bg-accent",
  scheduled: "bg-info",
  published: "bg-success",
  failed: "bg-error",
  canceled: "bg-fg-muted",
};

function Tabs({
  cards,
  activeId,
  mobile,
  onClose,
}: {
  cards: PublicationCardDto[];
  activeId: string | null;
  mobile: boolean;
  onClose: () => void;
}) {
  const setActive = usePublicationPanelStore((s) => s.setActive);
  // Dos cards de la misma red en las pestañas (el usuario pidió otra versión
  // en el chat): se numeran, si no serían dos pestañas idénticas.
  const counts = new Map<string, number>();
  const seen = new Map<string, number>();
  for (const c of cards) counts.set(c.network, (counts.get(c.network) ?? 0) + 1);

  return (
    <div className="flex h-[45px] shrink-0 items-end gap-0.5 border-b border-line px-2">
      <div
        role="tablist"
        aria-label="Borradores abiertos"
        className="flex min-w-0 flex-1 overflow-x-auto"
      >
        {cards.map((c) => {
          const { Logo, label } = NETWORK_META[c.network];
          const n = (seen.get(c.network) ?? 0) + 1;
          seen.set(c.network, n);
          const active = c.id === activeId;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActive(c.id)}
              className={`inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 font-display text-[13px] font-semibold whitespace-nowrap transition-colors ${
                active
                  ? "border-fg text-fg"
                  : "border-transparent text-fg-muted hover:text-fg-secondary"
              }`}
            >
              <Logo size={14} />
              {label}
              {(counts.get(c.network) ?? 0) > 1 && ` ${String(n)}`}
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${STATUS_DOT[c.status]}`}
              />
            </button>
          );
        })}
      </div>
      {!mobile && (
        <Tooltip label="Cerrar (Esc)">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel (Esc)"
            className="mb-2 inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg"
          >
            <X size={16} />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

export function StatusBanner({
  card,
  showCalendarLink = true,
}: {
  card: PublicationCardDto;
  /** El modal del propio Calendario lo apaga: ya estás ahí. */
  showCalendarLink?: boolean;
}) {
  if (card.status === "scheduled" && card.scheduledAt) {
    return (
      <ScheduledBanner
        scheduledAt={card.scheduledAt}
        cardId={card.id}
        showCalendarLink={showCalendarLink}
      />
    );
  }
  if (card.status === "published" && card.publishedAt) {
    return <PublishedBanner publishedAt={card.publishedAt} cardId={card.id} />;
  }
  if (card.status === "failed") {
    return (
      <div className="flex items-start gap-2.5 border-b border-error-border bg-error-bg px-4 py-2.5">
        <AlertCircle size={16} className="mt-0.5 shrink-0 text-error" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold text-error">No se pudo publicar</p>
          {card.errorMessage && <p className="text-xs text-fg-secondary">{card.errorMessage}</p>}
        </div>
      </div>
    );
  }
  return null;
}

function PreviewBody({
  card,
  controller,
  account,
  missingAccount,
  onEditImage,
  rewriting,
  onTrim,
}: {
  card: PublicationCardDto;
  controller: CardController;
  account: PreviewAccount | null;
  missingAccount: boolean;
  onEditImage: () => void;
  /** La IA está reescribiendo: la vista previa late mientras tanto. */
  rewriting: boolean;
  /** "Recortar con IA" en el aviso de texto excedido; solo si se puede editar. */
  onTrim?: () => void;
}) {
  const [device, setDevice] = useState<"mobile" | "desktop">("desktop");
  const { content, network } = card;
  const editable = EDITABLE.includes(card.status);
  const text = buildPostText(content);
  const limit = NETWORK_TEXT_LIMITS[network];
  const over = text.length - limit;
  const job = controller.imageJob;
  const generating = job?.status === "generating";
  // Lo que la card ya describe y no tiene (los prompts del carrusel o el de la
  // imagen suelta). Va antes que el "sin imagen" de siempre: en prod, un
  // carrusel de Facebook con sus tres prompts decía "se publicará solo el
  // texto", y ni lo traía ni se iba a programar a medias.
  const missing = editable && !generating ? missingImages(content) : null;
  // Generarlas desde aquí, con el precio a la vista. Si algo lo impide, el
  // aviso lleva al editor, que es donde se arregla.
  const fill = missing ? controller.fillMissing : undefined;
  const goToImages = {
    label: missing?.kind === "carousel" ? "Ir al carrusel" : "Ir a la imagen",
    onClick: onEditImage,
  };
  const needsImageNote =
    editable &&
    !missing &&
    content.archetype === "visual_first" &&
    content.assetIds.length === 0 &&
    !generating &&
    (network === "instagram" || network === "facebook");

  // LinkedIn en escritorio es más ancho que el resto; los avisos se alinean
  // con la vista previa que acompañan.
  const widthClass =
    network === "linkedin" && device === "desktop" ? "max-w-[555px]" : "max-w-[420px]";

  return (
    <div className="flex min-h-full flex-col gap-3 bg-surface px-5 py-4.5">
      <div className={`mx-auto flex w-full flex-col gap-2 ${widthClass}`}>
        {network === "linkedin" && content.archetype !== "video_script" && (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-fg-muted">Así se verá al publicarse</span>
            <Segmented
              label="Dispositivo"
              small
              value={device}
              onChange={setDevice}
              options={[
                { value: "mobile", label: "Móvil", Icon: Smartphone },
                { value: "desktop", label: "Escritorio", Icon: Monitor },
              ]}
            />
          </div>
        )}
        {missing && (
          <Notice
            kind="info"
            Icon={ImageIcon}
            {...(fill
              ? {
                  action: {
                    label: `${fill.count === 1 ? "Generar imagen" : `Generar ${String(fill.count)} imágenes`} · ${percentLabel(fill.percent)}`,
                    onClick: fill.run,
                    disabled: fill.busy,
                  },
                  secondary: goToImages,
                }
              : { action: goToImages })}
          >
            {missingImagesNotice(network, missing)}
          </Notice>
        )}
        {needsImageNote && (
          <Notice
            kind="info"
            Icon={ImageIcon}
            action={{ label: "Agregar imagen", onClick: onEditImage }}
          >
            {network === "facebook"
              ? "Sin imagen: se publicará solo el texto."
              : missingImageNote(network)}
          </Notice>
        )}
        {editable && (job?.status === "failed" || job?.status === "blocked") && (
          <JobNotice job={job} />
        )}
        {over > 0 && (
          <Notice
            kind="error"
            Icon={AlertCircle}
            action={
              onTrim && !rewriting ? { label: "Recortar con IA", onClick: onTrim } : undefined
            }
          >
            Te pasas por {over.toLocaleString("es-MX")} caracteres del límite de{" "}
            {NETWORK_LABELS[network]} ({limit.toLocaleString("es-MX")}).
            {network === "x" && " Lo que sobra está resaltado."}
          </Notice>
        )}
        {missingAccount && content.archetype !== "video_script" && (
          <Notice kind="info" Icon={Link2}>
            Conecta tu cuenta de {NETWORK_LABELS[network]} para verla con tu nombre.{" "}
            <Link to="/configuracion/canales" className="font-semibold underline">
              Conectar
            </Link>
          </Notice>
        )}
      </div>
      <div
        className={`mx-auto w-full ${widthClass} ${rewriting ? "animate-pulse" : ""}`}
        aria-busy={rewriting}
      >
        <NetworkPreview
          network={network}
          content={content}
          account={account}
          imageJob={job}
          device={device}
        />
      </div>
    </div>
  );
}

function EditBody({
  card,
  controller,
  editorKey,
  onSaved,
  onSaveState,
  flushRef,
}: {
  card: PublicationCardDto;
  controller: CardController;
  editorKey: number;
  onSaved: (version: CardVersionDto) => void;
  onSaveState: (state: SaveState) => void;
  flushRef: MutableRefObject<(() => Promise<boolean>) | null>;
}) {
  const { content, network } = card;
  const assetId = content.assetIds[0];
  const prompt = "imagePrompt" in content ? content.imagePrompt : undefined;

  return (
    <div>
      {content.archetype !== "video_script" && controller.carousel && (
        <Section
          title="Carrusel"
          Icon={GalleryHorizontal}
          meta={`${String(controller.carousel.slides.length)} slides`}
        >
          <CarouselEditor carousel={controller.carousel} />
        </Section>
      )}
      {content.archetype !== "video_script" && !controller.carousel && (
        <Section title="Imagen" Icon={ImageIcon}>
          {assetId ? (
            <SelectedImage
              key={assetId}
              assetId={assetId}
              alt={prompt ?? "Imagen de la publicación"}
              prompt={prompt}
              media={controller.media}
            />
          ) : (
            <EmptyImageState
              note={missingImageNote(network)}
              prompt={prompt}
              media={controller.media}
            />
          )}
          {controller.startCarousel && (
            <StartCarouselButton network={network} onStart={controller.startCarousel} />
          )}
        </Section>
      )}
      <ContentEditor
        key={editorKey}
        card={card}
        onSaved={onSaved}
        onSaveState={onSaveState}
        flushRef={flushRef}
      />
    </div>
  );
}

function Footer({
  card,
  controller,
  onAdapt,
}: {
  card: PublicationCardDto;
  controller: CardController;
  onAdapt: (text: string) => void;
}) {
  const adapt = () => onAdapt(textoAdaptar(card.network));
  const buttons: ReactNode = (() => {
    switch (card.status) {
      case "draft":
        return (
          <>
            <FooterButton primary Icon={Calendar} onClick={controller.openSchedule}>
              Programar
            </FooterButton>
            <FooterButton Icon={Repeat2} onClick={adapt}>
              Adaptar a otra red
            </FooterButton>
          </>
        );
      case "scheduled":
        return (
          <>
            <FooterButton Icon={CalendarClock} onClick={controller.openSchedule}>
              Reprogramar
            </FooterButton>
            <FooterButton
              danger
              Icon={XCircle}
              onClick={controller.cancel}
              disabled={controller.busy}
            >
              Cancelar programación
            </FooterButton>
          </>
        );
      case "failed":
        return (
          <FooterButton primary Icon={RefreshCw} onClick={controller.openSchedule}>
            Reintentar
          </FooterButton>
        );
      case "published":
        return (
          <>
            {card.postUrl && (
              <a
                href={card.postUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-primary px-3.5 font-display text-[13px] font-semibold text-primary-fg"
              >
                <ExternalLink size={15} aria-hidden="true" />
                Ver en la red
              </a>
            )}
            {/* F12: convive con el del banner (presencia-chat.md §632). El
                banner se va con el scroll del cuerpo; el pie siempre está. */}
            <Link
              to={`/analiticas?post=${card.id}`}
              className={`${FOOTER_BUTTON_CLASS} border border-line bg-card text-fg hover:bg-surface`}
            >
              <BarChart2 size={15} aria-hidden="true" />
              Ver estadísticas
            </Link>
            <FooterButton Icon={Repeat2} onClick={adapt}>
              Adaptar a otra red
            </FooterButton>
          </>
        );
      case "canceled":
        return null;
    }
  })();
  if (!buttons) return null;
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line px-3 pt-2.5 pb-3">
      {buttons}
    </div>
  );
}

const FOOTER_BUTTON_CLASS =
  "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3.5 font-display text-[13px] font-semibold whitespace-nowrap";

function FooterButton({
  children,
  Icon,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
}: {
  children: ReactNode;
  Icon: LucideIcon;
  onClick: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${FOOTER_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "bg-primary text-primary-fg"
          : danger
            ? "border border-line text-error hover:bg-error-bg"
            : "border border-line bg-card text-fg hover:bg-surface"
      }`}
    >
      <Icon size={15} aria-hidden="true" />
      {children}
    </button>
  );
}

/**
 * F10.6: vuelve carrusel la imagen suelta. Lo que ya tiene queda de portada y
 * se agrega el segundo slide, vacío, para escribirle su prompt.
 */
function StartCarouselButton({
  network,
  onStart,
}: {
  network: SocialNetwork;
  onStart: () => Promise<boolean>;
}) {
  const [working, setWorking] = useState(false);
  return (
    <button
      type="button"
      disabled={working}
      onClick={() => {
        setWorking(true);
        void onStart().finally(() => setWorking(false));
      }}
      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline disabled:opacity-50"
    >
      <GalleryHorizontal size={14} aria-hidden />
      Hacer carrusel · hasta {NETWORK_MAX_IMAGES[network]} imágenes
    </button>
  );
}
