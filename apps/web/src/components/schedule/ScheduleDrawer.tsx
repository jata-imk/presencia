import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicationCardDto, ScheduleGroupBody } from "@presencia/shared";
import { FloatingFocusManager, FloatingOverlay, useFloating } from "@floating-ui/react";
import { X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Link, useNavigate } from "react-router";
import { Button } from "../ui/Button.js";
import { QuotaExhaustedModal } from "../QuotaExhaustedModal.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { useHorariosDeRed } from "../../lib/use-ritmo.js";
import { DrawerPreview, previewSubtitle } from "./DrawerPreview.js";
import { DrawerErrors, type CardError } from "./DrawerErrors.js";
import { GenerateProgress } from "./GenerateProgress.js";
import { MiniCalendar } from "./MiniCalendar.js";
import { MissingImagesDialog } from "./MissingImagesDialog.js";
import { NetworkScheduleRow } from "./NetworkScheduleRow.js";
import { TimeChips } from "./TimeChips.js";
import { WeekStrip } from "./WeekStrip.js";
import { parseAbsolute } from "@internationalized/date";
import { combineDateAndTime, dateKey, formatTime, startOfDay } from "./date-utils.js";
import { ConflictDialog } from "../calendar/ConflictDialog.js";
import { ApiError } from "../../lib/api.js";
import { isEditableCard, type MissingPlan } from "../../lib/cards/missing-plan.js";
import { useGenerateAndSchedule } from "../../lib/cards/use-generate-and-schedule.js";
import { fetchScheduleConflicts, scheduleGroup } from "../../lib/cards-api.js";
import { backdropFade, drawerPush, sheetUp } from "../../lib/motion.js";
import { useChannels } from "../../lib/use-channels.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import { useCardsByIds, useCardsStore } from "../../stores/cards-store.js";
import { usePublicationPanelStore } from "../../stores/publication-panel-store.js";
import { useScheduleDrawerStore } from "../../stores/schedule-drawer-store.js";
import { showToast } from "../../stores/toast-store.js";

/** `Date` → "HH:MM" en hora local, que es en la que trabajan las filas. */
function formatClock(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** "el martes 15 de diciembre a las 18:00", en hora local como el resto del drawer. */
function formatWhen(row: RowState): string {
  const day = row.date.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return `el ${day.replace(",", "")} a las ${row.time}`;
}

const MIN_LEAD_MINUTES = 5;
const TOO_SOON = `Elige un horario al menos ${String(MIN_LEAD_MINUTES)} minutos en el futuro.`;
const CHANGED_ELSEWHERE =
  "Una de las publicaciones cambió en otro lado, así que no programamos nada. Revísala.";
const CONFLICT_WINDOW_MINUTES = 30;

interface RowState {
  cardId: string;
  network: PublicationCardDto["network"];
  mode: "schedule" | "draft";
  date: Date;
  time: string;
  socialAccountId: string | null;
  conflictWarning: string | null;
}

function defaultDate(): Date {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(10, 0, 0, 0);
  return d;
}

// Drawer de programación (reconciliado con Claude Design "Presencia -
// Chat" / Chat Part 3.html, artboards d1-d6). Un solo <ScheduleDrawer/> vive
// montado en protected.tsx, hermano flex del contenido (F6 PR5) — su
// visibilidad depende de schedule-drawer-store, no de un useState local por
// card (F6 PR4). AnimatePresence acá arriba: cuando `cards` pasa a null, el
// hijo no desaparece de golpe, motion le deja terminar su animación de
// salida (variants "closed"/"exit" — lib/motion.ts) antes de desmontar.
export function ScheduleDrawer() {
  const cardIds = useScheduleDrawerStore((s) => s.cardIds);
  // Vivas desde cards-store (F8.6), no una foto tomada al abrir.
  const cards = useCardsByIds(cardIds);
  const presetDate = useScheduleDrawerStore((s) => s.presetDate);
  const close = useScheduleDrawerStore((s) => s.close);
  // key por ids, no un string fijo (code review 2026-08-20): el panel
  // desktop es a propósito no-modal (el chat de al lado sigue
  // interactivo), así que dar "Programar" en OTRA card mientras el drawer
  // sigue abierto llama open() de nuevo sin pasar por null primero — con
  // un key fijo, React reutiliza la instancia y `rows` (useState inicial
  // en ScheduleDrawerInner) se queda con las cards/horarios viejos. Un key
  // que cambia con el set de ids fuerza un remount real, `rows` nace
  // fresco del nuevo `cards`.
  // El preset entra en la key por el mismo motivo que los ids: reabrir con
  // la MISMA card pero otra fecha (reprogramar dos veces desde el
  // Calendario) reutilizaría la instancia y `rows` se quedaría con el
  // horario anterior.
  //
  // La key sale de los ids pedidos y NO de las cards vivas: que una card
  // cambie de estado con el drawer abierto no debe remontarlo, o se perdería
  // lo que el usuario ya llenó.
  const drawerKey = cardIds
    ? `${cardIds.join(",")}@${String(presetDate?.getTime() ?? "")}`
    : "closed";
  return (
    <AnimatePresence>
      {cardIds && cards.length > 0 && (
        <ScheduleDrawerInner
          key={drawerKey}
          cards={cards}
          presetDate={presetDate}
          onClose={close}
        />
      )}
    </AnimatePresence>
  );
}

function ScheduleDrawerInner({
  cards,
  presetDate,
  onClose,
}: {
  cards: PublicationCardDto[];
  presetDate: Date | null;
  onClose: () => void;
}) {
  const { channels } = useChannels();
  const applyCards = useCardsStore((s) => s.apply);
  const revalidateCards = useCardsStore((s) => s.revalidate);
  // Desktop (≥1024px): hermano flex que empuja, sin backdrop, no es modal.
  // Mobile: bottom sheet con backdrop, sí es modal (focus-trap + Escape).
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isBatch = cards.length > 1;
  // False mientras se anima para salir: el drawer ya se cerró, aunque siga
  // montado unos milisegundos, y desde ahí no debe programar nada.
  const present = useIsPresent();
  const [sameTime, setSameTime] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Errores por card de scheduleGroup (ok:false) — antes se descartaban por
  // completo, así que un 503 "PostFast no devolvió el id..." (o cualquier
  // otro fallo específico) nunca llegaba a la pantalla, solo el genérico de
  // abajo si la llamada entera tronaba.
  const [submitErrors, setSubmitErrors] = useState<CardError[]>([]);
  const initialDate = presetDate ?? defaultDate();
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );
  const [markers, setMarkers] = useState<Record<string, number>>({});
  // Solo para FloatingFocusManager (trampa de foco del bottom-sheet mobile
  // — ver más abajo). No lleva useDismiss/useClick propios: Escape y el
  // click en el backdrop ya se manejan a mano abajo, exactamente igual que
  // antes; esto solo reemplaza el querySelectorAll de ~25 líneas que
  // ciclaba Tab manualmente (F6 PR8 follow-up, arquitectura de portales).
  const { refs, context } = useFloating();

  // Choque duro detectado al confirmar: guarda el instante para que el
  // diálogo pueda proponer +30 min y para poder reintentar forzando.
  const [pendingConflict, setPendingConflict] = useState<{ at: Date } | null>(null);
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [rows, setRows] = useState<RowState[]>(() =>
    cards.map((card) => ({
      cardId: card.id,
      network: card.network,
      mode: "schedule",
      date: initialDate,
      time: formatTime(initialDate),
      socialAccountId: null,
      conflictWarning: null,
    })),
  );

  // Un clic a la vez, de punta a punta. Es un ref y no `submitting`: dos clics
  // en el mismo frame ven el mismo estado de React, y los dos programarían (o
  // generarían) antes de que el botón se apague.
  const locked = useRef(false);
  async function once(action: () => Promise<void>): Promise<void> {
    if (locked.current) return;
    locked.current = true;
    try {
      await action();
    } finally {
      locked.current = false;
    }
  }

  // Lo que falta en las que se van a programar; una que se queda en borrador
  // no estorba.
  const scheduledIds = rows.filter((row) => row.mode === "schedule").map((row) => row.cardId);
  const generation = useGenerateAndSchedule({
    cards: cards.filter((card) => scheduledIds.includes(card.id)),
    present,
    onReady: () => void scheduleGenerated(),
    onChanged: () => setFormError(CHANGED_ELSEWHERE),
  });
  const { plan, progress } = generation;
  const navigate = useNavigate();

  // Auto-selecciona la cuenta si solo hay una activa para esa red.
  useEffect(() => {
    if (!channels) return;
    setRows((prev) =>
      prev.map((row) => {
        if (row.socialAccountId) return row;
        const active = channels.filter((c) => c.network === row.network && c.status === "active");
        return active.length === 1 && active[0] ? { ...row, socialAccountId: active[0].id } : row;
      }),
    );
  }, [channels]);

  // Marcadores del mes visible — cards realmente programadas, no datos de muestra.
  useEffect(() => {
    const from = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).toISOString();
    const to = new Date(
      viewMonth.getFullYear(),
      viewMonth.getMonth() + 1,
      0,
      23,
      59,
      59,
    ).toISOString();
    fetchScheduleConflicts(from, to)
      .then((conflicts) => {
        const counts: Record<string, number> = {};
        for (const c of conflicts) {
          if (!c.scheduledAt) continue;
          const key = dateKey(new Date(c.scheduledAt));
          counts[key] = (counts[key] ?? 0) + 1;
        }
        setMarkers(counts);
      })
      .catch(() => {
        // Los marcadores son una ayuda visual, no bloquean el drawer.
      });
  }, [viewMonth]);

  // Con un diálogo encima, Escape es de él: cerraba también el drawer, y con
  // eso se perdía el horario que el creator ya había elegido. Lo mismo si ya la
  // usó algo del chat de al lado: la barra de formato, o cancelar una edición.
  const dialogOpen = pendingConflict !== null || generation.asking || generation.cuota !== null;
  useEffect(() => {
    // Escape cierra en los dos modos. En desktop es un panel hermano
    // no-modal — el chat de al lado sigue interactivo, la trampa de foco
    // (FloatingFocusManager, ver el JSX de abajo) solo envuelve la rama
    // mobile.
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented && !dialogOpen) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, dialogOpen]);

  function accountsFor(network: PublicationCardDto["network"]) {
    return (channels ?? []).filter((c) => c.network === network && c.status === "active");
  }

  function updateRow(cardId: string, patch: Partial<RowState>) {
    setRows((prev) => prev.map((r) => (r.cardId === cardId ? { ...r, ...patch } : r)));
  }

  const effectiveRows = useMemo(() => {
    if (!sameTime || rows.length === 0) return rows;
    const [leaderRow] = rows;
    if (!leaderRow) return rows;
    return rows.map((r) => ({ ...r, date: leaderRow.date, time: leaderRow.time }));
  }, [rows, sameTime]);

  /**
   * Choque DURO, distinto del aviso de ±30 min de `checkConflict`: misma red
   * y el mismo instante exacto, que es el criterio de `findConflict` en el
   * Calendario. El aviso suave informa mientras se elige; esto se comprueba
   * al confirmar y abre el mismo diálogo que el arrastre, para que el mismo
   * problema se vea igual sin importar por dónde se llegue.
   */
  async function hardConflict(row: RowState, at: Date): Promise<boolean> {
    try {
      const dayStart = startOfDay(row.date).toISOString();
      const dayEnd = new Date(
        row.date.getFullYear(),
        row.date.getMonth(),
        row.date.getDate(),
        23,
        59,
        59,
      ).toISOString();
      const conflicts = await fetchScheduleConflicts(dayStart, dayEnd);
      const card = cards?.find((c) => c.id === row.cardId);
      return conflicts.some(
        (c) =>
          c.id !== row.cardId &&
          c.network === card?.network &&
          c.scheduledAt !== null &&
          new Date(c.scheduledAt).getTime() === at.getTime(),
      );
    } catch {
      // Igual que el aviso suave: si no se puede preguntar, no se bloquea.
      return false;
    }
  }

  // El creator ya dijo que sí a publicar encima de otra, para esta hora.
  const conflictForced = useRef(false);

  /**
   * Si ya hay otra publicación de la misma red a esa hora, lo pregunta y
   * contesta true. Se mira justo antes de programar, y no solo al confirmar:
   * mientras se dibujan las imágenes pasan minutos, y en ese rato se pudo
   * programar otra. Se pregunta por la fila líder — en modo "mismo horario"
   * todas comparten instante, y si no, la primera es la que manda el diálogo.
   */
  async function askAboutConflict(): Promise<boolean> {
    if (conflictForced.current) return false;
    const lider = effectiveRows.find((row) => row.mode !== "draft");
    const at = lider ? combineDateAndTime(lider.date, lider.time) : null;
    if (!lider || !at || !(await hardConflict(lider, at))) return false;
    setPendingConflict({ at });
    return true;
  }

  async function checkConflict(cardId: string, date: Date, time: string) {
    const combined = combineDateAndTime(date, time);
    if (!combined) return;
    const dayStart = startOfDay(date).toISOString();
    const dayEnd = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      23,
      59,
      59,
    ).toISOString();
    try {
      const conflicts = await fetchScheduleConflicts(dayStart, dayEnd);
      const target = combined.getTime();
      const clash = conflicts.find(
        (c) =>
          c.id !== cardId &&
          c.scheduledAt &&
          Math.abs(new Date(c.scheduledAt).getTime() - target) < CONFLICT_WINDOW_MINUTES * 60_000,
      );
      updateRow(cardId, {
        conflictWarning: clash ? "Ya tienes una publicación programada cerca de esta hora." : null,
      });
    } catch {
      // El conflicto es una ayuda, no un bloqueo.
    }
  }

  function handleDateChange(cardId: string, date: Date) {
    updateRow(cardId, { date, conflictWarning: null });
    setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    const row = rows.find((r) => r.cardId === cardId);
    if (row) void checkConflict(cardId, date, row.time);
  }

  function handleTimeChange(cardId: string, time: string) {
    updateRow(cardId, { time, conflictWarning: null });
    const row = rows.find((r) => r.cardId === cardId);
    if (row) void checkConflict(cardId, row.date, time);
  }

  /**
   * Lo que se le manda a la API, o null (con el motivo en el formulario) si
   * falta una cuenta o la hora ya no alcanza. Se arma justo antes de usarse:
   * entre elegir la hora y tener las imágenes pueden pasar minutos.
   */
  function readyItems(tooSoonMessage: string): ScheduleGroupBody["items"] | null {
    const items = effectiveRows.map((row) => {
      if (row.mode === "draft") return { cardId: row.cardId, keepDraft: true as const };
      const combined = combineDateAndTime(row.date, row.time);
      return {
        cardId: row.cardId,
        socialAccountId: row.socialAccountId ?? "",
        scheduledAt: combined ? combined.toISOString() : "",
      };
    });

    const invalid = items.find(
      (item) => !("keepDraft" in item) && (!item.socialAccountId || !item.scheduledAt),
    );
    if (invalid) {
      setFormError("Completa la cuenta y el horario de cada red antes de programar.");
      return null;
    }
    const tooSoon = effectiveRows.some((row) => {
      if (row.mode === "draft") return false;
      const combined = combineDateAndTime(row.date, row.time);
      return !combined || combined.getTime() < Date.now() + MIN_LEAD_MINUTES * 60_000;
    });
    if (tooSoon) {
      setFormError(tooSoonMessage);
      return null;
    }
    return items;
  }

  async function handleSubmit({ force = false }: { force?: boolean } = {}) {
    setFormError(null);
    setSubmitErrors([]);
    const items = readyItems(TOO_SOON);
    if (!items || cards.length === 0) return;

    // El choque se comprueba al confirmar y no antes: hasta acá el usuario
    // estaba eligiendo, y un diálogo mientras mueve la hora sería un
    // interrogatorio.
    conflictForced.current = force;
    if (await askAboutConflict()) return;

    // Con imágenes pendientes no se programa ni se apaga el botón: se pregunta
    // (presencia-calendario.md, «Programar con imágenes pendientes»). Va al
    // final para que, si luego hay que generar, la hora ya esté resuelta.
    if (plan) {
      generation.ask();
      return;
    }
    await send(items);
  }

  /**
   * «Generar y programar» y «Reintentar». La hora primero: entre abrir el
   * diálogo (o que fallara una) y este clic pudo vencerse, y se cobrarían
   * imágenes para no programar nada.
   */
  async function generateMissing() {
    setFormError(null);
    if (readyItems(TOO_SOON)) return generation.generate();
    generation.stopAsking();
    generation.reset();
  }

  /** «Generar y programar» terminó y todas salieron: ahora sí, sin otro clic. */
  async function scheduleGenerated() {
    // Algo más está en camino con este mismo lote: no se programa encima. De
    // vuelta en el formulario, el creator ve cómo quedó.
    if (locked.current) {
      generation.reset();
      return;
    }
    locked.current = true;
    try {
      const items = readyItems(
        "Tus imágenes están listas, pero la hora que elegiste ya pasó o falta muy poco. Elige otra.",
      );
      const conflict = items !== null && (await askAboutConflict());
      // Se cerró mientras se comprobaba: ya no se programa nada.
      if (!stillOpen.current) return tellNotScheduled();
      const changed = changedElsewhere();
      if (changed) setFormError(CHANGED_ELSEWHERE);
      const closed = items && !conflict && !changed ? await send(items) : false;
      if (!closed) generation.reset();
    } finally {
      locked.current = false;
    }
  }

  /**
   * Una que era borrador al dar el clic ya no lo es (se programó, se publicó o
   * se borró en otra pestaña mientras se esperaba una respuesta). La API lo
   * tomaría como reprogramar, y le cambiaría la hora que le pusieron allá.
   */
  function changedElsewhere(): boolean {
    const { byId } = useCardsStore.getState();
    return cards.some((card) => {
      if (!scheduledIds.includes(card.id) || !isEditableCard(card)) return false;
      const latest = byId[card.id];
      return !latest || !isEditableCard(latest);
    });
  }

  function tellNotScheduled(description = "Cerraste antes de que se enviara.") {
    showToast({ title: "No se programó", description });
  }

  async function publishAsIs(shown: MissingPlan) {
    setFormError(null);
    // La hora primero: si ya no alcanza, no se le quita ningún slide a nadie.
    const items = readyItems(TOO_SOON);
    setSubmitting(true);
    const conflict = items !== null && (await askAboutConflict());
    if (!stillOpen.current) return tellNotScheduled();
    if (items && !conflict && changedElsewhere()) {
      setFormError(CHANGED_ELSEWHERE);
    } else if (items && !conflict) {
      const problem = await generation.dropEmpty(shown);
      setSubmitting(false);
      // Cerrar a la mitad es arrepentirse: no se programa. Los slides vacíos ya
      // no están, y eso sí hay que decirlo.
      if (!problem && !stillOpen.current) {
        const removed = shown.items.some((item) => item.emptySlideIds.length > 0);
        return removed
          ? tellNotScheduled("Cerraste antes. Los slides sin imagen ya se quitaron.")
          : tellNotScheduled();
      }
      if (problem) {
        setFormError(`No programamos nada. ${problem}`);
        void revalidateCards();
      } else if (changedElsewhere()) {
        setFormError(CHANGED_ELSEWHERE);
      } else if (await send(items)) {
        return;
      }
    }
    setSubmitting(false);
    generation.stopAsking();
    generation.reset();
  }

  /** Cierra el drawer y abre la card en el editor, para arreglar lo que le falta. */
  function openCard(card: PublicationCardDto) {
    if (!card.chatId) return;
    const panel = usePublicationPanelStore.getState();
    if (useCardsStore.getState().openChatId === card.chatId) {
      panel.open(card.chatId, [card.id], card.id);
    } else {
      panel.openForHandoff(card.chatId, [card.id], card.id);
      void navigate(`/chats/${card.chatId}`);
    }
    panel.setMode("edit");
    onClose();
  }

  // El drawer puede cerrarse (o cambiar de card) con la programación en camino:
  // al contestar, cerrar otra vez cerraría el de la siguiente card.
  const stillOpen = useRef(true);
  useEffect(() => {
    stillOpen.current = present;
    return () => {
      stillOpen.current = false;
    };
  }, [present]);

  /** Manda la programación. Contesta true si salió todo y el drawer se cerró. */
  async function send(items: ScheduleGroupBody["items"]): Promise<boolean> {
    setSubmitting(true);
    try {
      const results = await scheduleGroup({ items });
      // Cada item es independiente (CardsService.scheduleGroup): los que
      // salieron bien traen su card ya programada y se aplican al store, que
      // la mueve de la bandeja a la grilla y cambia el badge del chat a la
      // vez (F8.6). Los que fallaron no traen card, pero del lado del
      // servidor pueden haber quedado en `draft` o `failed`: para esos se
      // vuelve a pedir lo que está en pantalla, o el badge viejo se quedaría.
      applyCards(results.flatMap((r) => (r.card ? [r.card] : [])));

      const failures = results.filter((r) => !r.ok);
      if (failures.length > 0) void revalidateCards();
      if (failures.length === 0) {
        if (stillOpen.current) onClose();
        return true;
      }
      // No cerrar: el mensaje real ya viene calculado por el backend
      // (CardsService.scheduleGroup/toHttpException) — antes se
      // descartaba por completo y Jose solo veía el genérico de abajo.
      setSubmitErrors(
        failures.map((f) => ({
          cardId: f.cardId,
          network: rows.find((r) => r.cardId === f.cardId)?.network ?? null,
          message: f.error ?? "No se pudo programar.",
        })),
      );
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "No se pudo programar. Inténtalo de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
    return false;
  }

  const displayRows = sameTime ? effectiveRows : rows;
  const [leader] = displayRows;
  // Los mejores horarios de la red que se está programando, para los chips.
  //
  // SOLO cuando el lote es de una sola red. Con "mismo horario" activado la
  // hora del líder se aplica a todas, así que mostrar el lift de su red
  // afirmaría un dato medido en Instagram para una publicación de LinkedIn —
  // justo el "no fabricar porcentajes" que este drawer viene respetando desde
  // F6. Con varias redes, los chips vuelven a ser los atajos de siempre.
  const redUnica = displayRows.every((fila) => fila.network === leader?.network)
    ? (leader?.network ?? null)
    : null;
  const horariosDeLaRed = useHorariosDeRed(redUnica);
  const anyReschedule = cards.some((c) => c.status === "scheduled" || c.status === "failed");
  const subtitle = previewSubtitle(cards);

  const drawerContent = (
    // `h-full` para la rama de escritorio (su contenedor mide alto fijo) y
    // `min-h-0 flex-1` para la hoja móvil, cuyo alto es `max-h-[85vh]`: sin
    // altura definida, `h-full` no aplica y el contenido crecía por contenido
    // hasta que el `overflow-hidden` de la hoja recortaba el pie. Los botones
    // de confirmar quedaban fuera de la pantalla y el cuerpo tampoco
    // desplazaba, porque nada lo obligaba a desbordar. Cada clase se ignora
    // sola en la rama que no le toca.
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start justify-between border-b border-line px-5 py-4">
        <div>
          <h2 id="schedule-drawer-title" className="text-lg font-bold text-fg">
            {anyReschedule ? "Reprogramar publicación" : "Programar publicación"}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-fg-secondary">{subtitle}</p>}
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="rounded-md p-1.5 text-fg-muted hover:bg-secondary-hover"
        >
          <X size={16} />
        </button>
      </div>

      {/* Cuerpo — única zona de scroll del drawer, independiente de la del
          chat de al lado (son dos regiones side-by-side, no encimadas). */}
      {progress ? (
        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 py-4">
          <GenerateProgress
            phase={progress.phase}
            rows={progress.rows}
            when={
              leader && (!isBatch || sameTime)
                ? formatWhen(leader)
                : "a la hora que elegiste para cada red"
            }
            plan={plan}
            price={generation.price}
            busy={submitting}
            onRetry={() => void once(generateMissing)}
            onPublishAsIs={() => plan && void once(() => publishAsIs(plan))}
            onOpenCard={openCard}
            onDropReference={(card) => void once(() => generation.dropReference(card))}
            onBack={generation.reset}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 py-4">
          <div className="mb-4">
            <DrawerPreview cards={cards} />
          </div>

          {isBatch && (
            <div className="mb-4 flex items-center gap-1 rounded-lg bg-tint-plum p-1 text-sm">
              <button
                type="button"
                onClick={() => setSameTime(true)}
                className={`flex-1 rounded-md py-1.5 font-semibold ${sameTime ? "bg-card text-fg shadow-sm" : "text-fg-secondary"}`}
              >
                Mismo horario
              </button>
              <button
                type="button"
                onClick={() => setSameTime(false)}
                className={`flex-1 rounded-md py-1.5 font-semibold ${!sameTime ? "bg-card text-fg shadow-sm" : "text-fg-secondary"}`}
              >
                Personalizar por red
              </button>
            </div>
          )}

          {(!isBatch || sameTime) && leader && (
            <div className="mb-4 flex flex-col gap-3">
              <p className="text-[11px] font-bold tracking-wide text-fg-secondary uppercase">
                ¿Cuándo publicar?
              </p>
              <MiniCalendar
                viewMonth={viewMonth}
                onChangeMonth={setViewMonth}
                selectedDate={leader.date}
                onSelectDate={(d) => handleDateChange(leader.cardId, d)}
                markers={markers}
              />
              <p className="text-[11px] font-bold tracking-wide text-fg-secondary uppercase">
                ¿A qué hora?
              </p>
              <TimeChips
                selectedTime={leader.time}
                onSelectTime={(t) => handleTimeChange(leader.cardId, t)}
                horarios={horariosDeLaRed}
                // El motor cuenta 0 = lunes; `getDay()` cuenta 0 = domingo.
                diaSemana={(leader.date.getDay() + 6) % 7}
              />
              <p className="text-[11px] font-bold tracking-wide text-fg-secondary uppercase">
                Tu semana
              </p>
              <WeekStrip
                selectedDate={leader.date}
                onSelectDate={(d) => handleDateChange(leader.cardId, d)}
                markers={markers}
                hasConflict={leader.conflictWarning !== null}
              />
              {leader.conflictWarning && (
                <p className="text-xs text-warning">⚠ {leader.conflictWarning}</p>
              )}
              {!isBatch &&
                (accountsFor(leader.network).length === 0 ? (
                  <p className="text-xs text-warning">
                    No tienes una cuenta de {NETWORK_META[leader.network].label} conectada.{" "}
                    <Link to="/configuracion/canales" className="underline">
                      Conéctala primero
                    </Link>
                    .
                  </p>
                ) : (
                  accountsFor(leader.network).length > 1 && (
                    <select
                      value={leader.socialAccountId ?? ""}
                      onChange={(e) =>
                        updateRow(leader.cardId, { socialAccountId: e.target.value })
                      }
                      className="rounded-md border border-line bg-card px-2.5 py-2 text-sm text-fg"
                    >
                      <option value="" disabled>
                        Elige la cuenta
                      </option>
                      {accountsFor(leader.network).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.displayName ?? a.id}
                        </option>
                      ))}
                    </select>
                  )
                ))}
            </div>
          )}

          {isBatch && (
            <div className="flex flex-col gap-3">
              <p className="text-[11px] font-bold tracking-wide text-fg-secondary uppercase">
                Por red
              </p>
              {displayRows.map((row) => (
                <NetworkScheduleRow
                  key={row.cardId}
                  network={row.network}
                  mode={row.mode}
                  onChangeMode={(mode) => updateRow(row.cardId, { mode })}
                  showModeToggle
                  showDateTimePicker={!sameTime}
                  date={row.date}
                  time={row.time}
                  viewMonth={viewMonth}
                  onChangeMonth={setViewMonth}
                  onChangeDate={(d) => handleDateChange(row.cardId, d)}
                  onChangeTime={(t) => handleTimeChange(row.cardId, t)}
                  markers={markers}
                  conflictWarning={sameTime ? null : row.conflictWarning}
                  accounts={accountsFor(row.network)}
                  socialAccountId={row.socialAccountId}
                  onChangeAccount={(id) => updateRow(row.cardId, { socialAccountId: id })}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="shrink-0 border-t border-line px-5 py-4">
        {!progress && (
          <DrawerErrors formError={formError} cardErrors={submitErrors} isBatch={isBatch} />
        )}
        <div className="flex gap-2">
          {progress ? (
            // Las salidas de un lote detenido van arriba, con lo que cuesta cada
            // una; aquí solo se cierra.
            <Button variant="secondary" onClick={onClose} disabled={submitting} className="flex-1">
              Cerrar sin programar
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={submitting}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => void once(() => handleSubmit())}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? "Programando…" : anyReschedule ? "Reprogramar" : "Programar"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  // El mismo diálogo que usa el arrastre: un choque de horario se ve igual
  // sin importar si se llegó soltando una card o eligiendo la hora a mano.
  const conflictDialog =
    pendingConflict && cards ? (
      <ConflictDialog
        cards={cards}
        // Zona del NAVEGADOR y no la del perfil: todo este drawer trabaja en
        // hora local (deuda anotada desde F6, `date-utils.ts`). Con la zona
        // del perfil el diálogo decía "a las 15:00" mientras el campo que el
        // usuario estaba editando marcaba 13:00.
        target={parseAbsolute(pendingConflict.at.toISOString(), browserZone)}
        suggestion={parseAbsolute(
          new Date(pendingConflict.at.getTime() + 30 * 60_000).toISOString(),
          browserZone,
        )}
        onAccept={() => {
          const suggested = new Date(pendingConflict.at.getTime() + 30 * 60_000);
          setPendingConflict(null);
          for (const row of rows) {
            if (row.mode === "draft") continue;
            // La FECHA también: +30 min sobre las 23:45 cae al día siguiente,
            // y cambiando solo la hora la card volvía a las 00:15 de esta
            // misma madrugada — 23 horas antes de lo que ofrecía el diálogo,
            // y encima en el pasado.
            handleDateChange(row.cardId, startOfDay(suggested));
            handleTimeChange(row.cardId, formatClock(suggested));
          }
        }}
        onForce={() => {
          setPendingConflict(null);
          void once(() => handleSubmit({ force: true }));
        }}
        onPickAnother={() => setPendingConflict(null)}
        onCancel={() => setPendingConflict(null)}
      />
    ) : null;

  // Uno a la vez: el choque de horario se resuelve antes de preguntar por las
  // imágenes, y la cuota agotada cierra el de las imágenes detrás de ella.
  const dialogs = (
    <>
      {conflictDialog}
      {generation.asking && plan && !generation.cuota && (
        <MissingImagesDialog
          plan={plan}
          price={generation.price}
          busy={submitting}
          onGenerate={() => void once(generateMissing)}
          onPublishAsIs={() => void once(() => publishAsIs(plan))}
          onOpenCard={openCard}
          onDropReference={(card) => void once(() => generation.dropReference(card))}
          onCancel={() => {
            if (!submitting) generation.stopAsking();
          }}
        />
      )}
      {generation.cuota && (
        <QuotaExhaustedModal quota={generation.cuota} onDismiss={generation.dismissCuota} />
      )}
    </>
  );

  if (isDesktop) {
    return (
      <motion.aside
        aria-labelledby="schedule-drawer-title"
        // Ver el comentario de data-toast-viewport en ui/Toast.tsx: el panel
        // del día del Calendario excluye estos clicks de su "cerrar al
        // clickear afuera". El drawer se abre DESDE el panel; que lo cerrara
        // al primer click adentro sería absurdo.
        data-schedule-drawer
        initial="closed"
        animate="open"
        exit="closed"
        variants={drawerPush}
        className="h-full shrink-0 overflow-hidden border-l border-line bg-surface shadow-lg"
      >
        <div tabIndex={-1} className="h-full w-[520px] outline-none">
          {drawerContent}
          {dialogs}
        </div>
      </motion.aside>
    );
  }

  return (
    <>
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={backdropFade}
        className="fixed inset-0 z-40 bg-overlay"
      />
      {/* lockScroll: sin esto el documento de atrás seguía siendo la zona de
          scroll en táctil, así que arrastrar el dedo dentro de la hoja movía
          la página y los botones de confirmación quedaban fuera de alcance.
          Modal y BottomSheet ya lo hacían; esta rama era la única sin él. */}
      <FloatingOverlay lockScroll className="z-50">
        <FloatingFocusManager context={context}>
          <motion.div
            ref={refs.setFloating}
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-drawer-title"
            // Mismo motivo que en la rama de escritorio: entre 768 y 1023px el
            // panel del día del Calendario todavía es un inspector (no una
            // hoja) y el drawer ya es hoja modal — sin esta marca, el primer
            // click adentro del drawer cerraba el panel que lo abrió.
            data-schedule-drawer
            tabIndex={-1}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={sheetUp}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-surface shadow-xl outline-none"
          >
            {drawerContent}
          </motion.div>
        </FloatingFocusManager>
      </FloatingOverlay>
      {/* Fuera del FloatingFocusManager de la hoja: `Modal` sale por un portal
          a <body>, o sea fuera del elemento flotante de la hoja, y las dos
          trampas de foco son modales. Anidado, la hoja recuperaba el foco en
          cada focusout del diálogo y sus botones quedaban inalcanzables con
          teclado. */}
      {dialogs}
    </>
  );
}
