import { useEffect, useRef, useState } from "react";
import type { PublicationCardDto, QuotaStatusDto } from "@presencia/shared";
import { ApiError } from "../api.js";
import { dropEmptyCardSlides, generateCardImage, setCardStyleReference } from "../cards-api.js";
import { cuotaAgotadaDe } from "../cuota-agotada.js";
import { loadImagesConfig, useImagesConfig } from "../use-images-config.js";
import { useCardsStore } from "../../stores/cards-store.js";
import { imageDraftOf, useImageDraftStore } from "../../stores/image-draft-store.js";
import { showToast } from "../../stores/toast-store.js";
import {
  batchPhase,
  isEditableCard,
  planMissing,
  type MissingPlan,
  type ProgressRow,
} from "./missing-plan.js";
import { useImageQuote, type ImagePrice } from "./use-image-quote.js";
import { useStaleTick } from "./use-stale-tick.js";

// Programar con imágenes pendientes (2026-12-24): lo que hace el drawer entre
// el clic en «Programar» y mandar la programación. Todo vive aquí, en el
// navegador, y no como un estado del servidor: si el drawer se cierra, las
// imágenes siguen en el worker y llegan solas a la card, pero nadie programa.
// Lo que decide (qué falta, cómo va) es puro y está en missing-plan.ts.

/** Un «Generar y programar» en curso, o detenido porque alguna no salió. */
interface Run {
  id: number;
  /** Todo lo que se va a programar: si una deja de ser borrador, se abandona. */
  cardIds: string[];
  /** Las que tenían pendientes: las que enseña el avance. */
  shownIds: string[];
  /** Los pedidos van en camino: las cards todavía no dicen que generan. */
  requesting: boolean;
  /** Lo que contestó la API si no aceptó el pedido, por card. */
  rejected: Record<string, string>;
}

export interface BatchProgress {
  phase: "generating" | "ready" | "stopped";
  rows: ProgressRow[];
}

export interface GenerateAndSchedule {
  /** Lo que falta ahora mismo; null si nada. */
  plan: MissingPlan | null;
  price: ImagePrice;
  /** El diálogo «Faltan N imágenes». */
  asking: boolean;
  ask: () => void;
  stopAsking: () => void;
  /** El avance; null si no se está generando. */
  progress: BatchProgress | null;
  /** De vuelta al formulario, sin programar. */
  reset: () => void;
  /**
   * Pide las que faltan. Solo lo que se cotizó: si la cuenta cambió desde que
   * se pintó el precio, no pide nada y el botón enseña el nuevo.
   */
  generate: () => Promise<void>;
  /** Quita los slides vacíos que enseñó `plan`. Contesta el error, o null si se quitaron. */
  dropEmpty: (plan: MissingPlan) => Promise<string | null>;
  /**
   * Suelta la imagen de la que la card tomaba el estilo, que ya no existe. Se
   * puede desde aquí y no solo en el editor: un borrador cuyo chat se eliminó
   * no tiene dónde abrirse, y sin esto no se podría generar nunca.
   */
  dropReference: (card: PublicationCardDto) => Promise<void>;
  cuota: QuotaStatusDto | null;
  dismissCuota: () => void;
}

const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "No pudimos conectar. Inténtalo de nuevo.";

export function useGenerateAndSchedule({
  cards,
  present,
  onReady,
  onChanged,
}: {
  /** Las cards vivas que se van a programar (sin las que se quedan en borrador). */
  cards: PublicationCardDto[];
  /** El drawer sigue abierto. Mientras se anima para salir ya no programa. */
  present: boolean;
  /** Todas tienen sus imágenes. Se llama una sola vez por intento. */
  onReady: () => void;
  /** Una card dejó de ser un borrador que se pueda programar. */
  onChanged: () => void;
}): GenerateAndSchedule {
  const applyCards = useCardsStore((s) => s.apply);
  const [asking, setAsking] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [round, setRound] = useState(0);
  const [cuota, setCuota] = useState<QuotaStatusDto | null>(null);
  const now = useStaleTick(cards);

  const drafts = useImageDraftStore((s) => s.byCard);
  const draftOf = (card: PublicationCardDto) => imageDraftOf(drafts, card);
  // Con qué generador va cada una. Es de la cuenta: sirve el de cualquier chat.
  const imagesConfig = useImagesConfig(null, { enabled: cards.length > 0 });
  const plan = planMissing(cards, now, draftOf, imagesConfig);
  const batch = run
    ? batchPhase(run.cardIds, Object.fromEntries(cards.map((card) => [card.id, card])), {
        now,
        requesting: run.requesting,
        rejected: run.rejected,
        draftOf,
      })
    : null;
  const phase = batch?.phase ?? null;
  // Al programarse, la card llega por el stream ya `scheduled` antes de que
  // conteste la petición: se sigue viendo el avance de hace un instante, y no el
  // formulario por medio segundo.
  const lastSeen = useRef<BatchProgress | null>(null);
  if (!run) {
    lastSeen.current = null;
  } else if (batch && batch.phase !== "changed") {
    lastSeen.current = {
      phase: batch.phase,
      rows: batch.rows.filter((row) => run.shownIds.includes(row.cardId)),
    };
  }

  // Se cotiza cuando hay un botón que lo diga: el diálogo, o el lote detenido.
  const quoting = asking || phase === "stopped";
  const price = useImageQuote(quoting && plan?.canGenerate ? plan.toRequest : null, round);

  // Otra pestaña llenó lo que faltaba con el diálogo abierto: ya no hay nada
  // que preguntar. No programa sola: nadie lo pidió con las imágenes puestas.
  useEffect(() => {
    if (asking && !plan) setAsking(false);
  }, [asking, plan]);

  // Qué puede hacer todavía el intento actual. Un clic programa una vez:
  // - `armed`: al estar todas, programa.
  // - `stopped`: alguna no salió. Desde aquí solo «Reintentar» (un intento
  //   nuevo) vuelve a programar solo. Si lo que falta llega por otro lado (el
  //   creator la sube en el panel, otra pestaña, o «Publicar con las que hay»,
  //   que quita los huecos y programa por su cuenta), se vuelve al formulario:
  //   programar aquí sería hacerlo sin que nadie lo pida, o dos veces.
  // - `done`: ya programó, o ya se abandonó.
  const stage = useRef<"armed" | "stopped" | "done">("done");
  const requesting = run?.requesting ?? false;
  useEffect(() => {
    if (!run || run.requesting || !present || stage.current === "done") return;
    if (phase === "changed") {
      stage.current = "done";
      setRun(null);
      onChanged();
    } else if (stage.current === "stopped") {
      if (phase !== "stopped") {
        stage.current = "done";
        setRun(null);
      }
    } else if (phase === "stopped") {
      stage.current = "stopped";
    } else if (phase === "ready") {
      stage.current = "done";
      onReady();
    }
  }, [run?.id, requesting, phase, present]);

  // Cerrar a la mitad (X, Escape, el fondo, otra card, otra pantalla): se dice
  // una vez que las imágenes siguen y que no se programó nada.
  const live = useRef({ generating: false, present: true, told: false });
  useEffect(() => {
    live.current.generating = phase === "generating";
  }, [phase]);
  const tellItKeepsGoing = () => {
    if (!live.current.generating || live.current.told) return;
    live.current.told = true;
    showToast({ title: "Tus imágenes se siguen generando", description: "Programa cuando estén." });
  };
  useEffect(() => {
    live.current.present = present;
    if (present) live.current.told = false;
    else tellItKeepsGoing();
  }, [present]);
  useEffect(
    () => () => {
      live.current.present = false;
      tellItKeepsGoing();
    },
    [],
  );

  // Sube cuando el clic en «Generar y programar» que todavía espera la lista de
  // generadores deja de valer: canceló, eligió otra salida o volvió a tocar.
  const click = useRef(0);

  async function generate(): Promise<void> {
    if (price.status !== "ready") return;
    let config = imagesConfig;
    if (!config) {
      // Casi siempre ya llegó. Sin ella, una que se hizo con otro generador
      // saldría con el predeterminado, y no con el que enseña su card.
      const mine = ++click.current;
      config = await loadImagesConfig(null);
      if (click.current !== mine || !live.current.present) return;
    }
    // Lo de ahora, no lo del último render.
    const { byId } = useCardsStore.getState();
    const current = cards.map((card) => byId[card.id] ?? card);
    const latestDrafts = useImageDraftStore.getState().byCard;
    const fresh = planMissing(
      current,
      Date.now(),
      (card) => imageDraftOf(latestDrafts, card),
      config,
    );
    if (!fresh?.canGenerate || fresh.toRequest !== price.count) return;
    if (price.quota) {
      setCuota(price.quota);
      return;
    }
    stage.current = "armed";
    const base = {
      id: (run?.id ?? 0) + 1,
      cardIds: current.filter(isEditableCard).map((card) => card.id),
      // En un reintento se siguen viendo las que ya salieron.
      shownIds: run?.shownIds ?? fresh.items.map((item) => item.card.id),
    };
    setAsking(false);
    setRun({ ...base, requesting: true, rejected: {} });

    // Todas juntas: cerrar el drawer no deja el lote a medio pedir. Una que ya
    // genera no se vuelve a pedir (`request` null), se espera.
    const rejected: Record<string, string> = {};
    let exhausted: QuotaStatusDto | null = null;
    await Promise.all(
      fresh.items.map(async ({ card, request }) => {
        if (!request) return;
        try {
          applyCards(await generateCardImage(card.id, request));
        } catch (error) {
          rejected[card.id] = messageOf(error);
          const quota = cuotaAgotadaDe(error);
          if (quota) {
            exhausted = quota;
            rejected[card.id] = "No te alcanzó la cuota del mes para esta. No se cobró.";
          }
          // Su imagen de referencia se borró en este instante: la card lo dice
          // desde ya, y el lote deja de ofrecer «Reintentar».
          const latest = useCardsStore.getState().byId[card.id];
          if (error instanceof ApiError && error.status === 410 && latest) {
            applyCards({ ...latest, styleReferenceState: { available: false, assetIds: [] } });
          }
        }
      }),
    );
    if (exhausted) setCuota(exhausted);
    setRound((n) => n + 1);
    setRun({ ...base, requesting: false, rejected });
    // Ya se cerró y el aviso prometió que se generaban: se corrige.
    const [problem] = Object.values(rejected);
    if (problem && !live.current.present) {
      showToast({ title: "No se pudieron generar todas tus imágenes", description: problem });
    }
  }

  async function dropEmpty(shown: MissingPlan): Promise<string | null> {
    // Quien publica así programa por su cuenta: desde aquí, que una card pase a
    // `scheduled` es obra suya y no un cambio de otra pestaña.
    stage.current = "done";
    click.current += 1;
    // Una imagen suelta no tiene slides que quitar: se publica como está.
    const carousels = shown.items
      .filter((item) => item.emptySlideIds.length > 0)
      .map((item) => ({ cardId: item.card.id, slideIds: item.emptySlideIds }));
    if (carousels.length === 0) return null;
    try {
      applyCards(await dropEmptyCardSlides(carousels));
      return null;
    } catch (error) {
      return messageOf(error);
    }
  }

  async function dropReference(card: PublicationCardDto): Promise<void> {
    try {
      applyCards(await setCardStyleReference(card.id, null));
      // El motivo por el que se detuvo ya no aplica: queda «falta por generar».
      setRun((current) => {
        if (!current) return current;
        const rejected = { ...current.rejected };
        delete rejected[card.id];
        return { ...current, rejected };
      });
    } catch (error) {
      showToast({ title: "No se pudo quitar la referencia", description: messageOf(error) });
    }
  }

  return {
    plan,
    price,
    asking,
    ask: () => {
      setRound((n) => n + 1);
      setAsking(true);
    },
    stopAsking: () => {
      click.current += 1;
      setAsking(false);
    },
    progress: lastSeen.current,
    reset: () => setRun(null),
    generate,
    dropEmpty,
    dropReference,
    cuota,
    dismissCuota: () => setCuota(null),
  };
}
