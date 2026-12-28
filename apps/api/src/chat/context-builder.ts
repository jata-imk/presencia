import type { UIMessage } from "ai";
import { withLiveActions, type LiveAction } from "../assistant-actions/action-context.js";
import { dietAppReads } from "./app-reads-context.js";
import {
  cardIdsIn,
  compressToolOutputsForModel,
  trimMemoryOutputsForModel,
  withLiveCards,
  type LiveCard,
} from "./context-diet.js";
import {
  applySummary,
  capHistory,
  isSyntheticMessage,
  pendingAfterSummary,
  type HistorySummary,
} from "./history-window.js";
import { markUnansweredTurns } from "./unanswered-turns.js";
import {
  attachmentIdsIn,
  dietAttachmentsWith,
  dietViewedAttachments,
  fullAttachmentIds,
  type AttachmentForContext,
} from "./attachment-context.js";
import {
  dietWebReads,
  trimWebSearchOutputsForModel,
  webReadIdsIn,
  type WebReadForContext,
} from "./web-read-context.js";
import { summarizedImagesBlock, withLiveImages, type ImageForContext } from "./image-context.js";

// Lo que el modelo ve en cada turno (F10.8.1, ADR-026: "guardar ≠ recordar ≠
// mandar al modelo"). Puro: recibe el historial completo, el resumen y las
// cards como son hoy, y arma la ventana. La UI y lo que se persiste nunca
// pasan por aquí. El orden importa:
//
// 1. El resumen sustituye al tramo viejo (history-window.ts), y los turnos que
//    se quedaron sin respuesta completa van marcados (unanswered-turns.ts).
// 2. Las cards se describen como son HOY, no como quedaron en messages.parts.
//    Las imágenes propuestas, igual: con su estado de hoy (F12 PR11a-2b,
//    image-context.ts), en la ventana y en un bloque al final del resumen. Y los
//    cambios que propuso en la app (F12.9, assistant-actions/action-context.ts).
// 3. Dieta: los adjuntos viejos viajan como su descripción (F10.9,
//    attachment-context.ts), las páginas leídas fuera de la ventana como una
//    línea (F10.10, web-read-context.ts), lo que se volvió a ver con
//    ver_adjunto en turnos anteriores también (F10.11), lo que consultó de la
//    cuenta o de la ayuda igual (F12.9 PR3, app-reads-context.ts), y las cards
//    viejas y los recuerdos de turnos pasados, cortos (context-diet.ts).
// 4. El techo mecánico, medido sobre lo que de verdad viaja. Los bytes de los
//    adjuntos que sobreviven se cargan después (AttachmentsService.materialize).

export interface ModelContext {
  messages: UIMessage[];
  /**
   * El mensaje real más viejo que el modelo ve completo (el primero que no es
   * el resumen ni la nota del techo). Lo anterior solo lo ve resumido: la
   * memoria (F10.8.1) busca ahí también. `null` si ve el chat completo (sin
   * resumen ni techo): no hay nada escondido que buscar en este chat.
   */
  oldestVisibleMessageId: string | null;
  /**
   * F10.11: hay algún adjunto en el chat que el modelo ya no ve completo
   * (salió de la ventana, o quedó en el tramo resumido). Solo entonces se le
   * da ver_adjunto. Una vez que pasa no deja de pasar (la ventana solo avanza),
   * así que la lista de tools no cambia de un turno a otro y su prefijo sigue
   * en la caché del proveedor.
   */
  hiddenAttachments: boolean;
}

/**
 * Las cards cuyo estado vivo hace falta: las de la lista del resumen y las que
 * aparecen en la ventana. Juntas, para leerlas de una sola vez.
 */
export function cardIdsForContext(history: UIMessage[], summary: HistorySummary | null): string[] {
  // La ventana es lo que el resumen no cubre: mismo corte que applySummary.
  const window = pendingAfterSummary(history, summary);
  return [...new Set([...(summary?.cards.map((card) => card.cardId) ?? []), ...cardIdsIn(window)])];
}

/**
 * F10.9: los adjuntos cuyas filas hacen falta: los que cita la ventana (lo
 * resumido ya no los nombra).
 */
export function attachmentIdsForContext(
  history: UIMessage[],
  summary: HistorySummary | null,
): string[] {
  return attachmentIdsIn(pendingAfterSummary(history, summary));
}

/** F10.10: las páginas leídas cuyas filas hacen falta, igual que los adjuntos. */
export function webReadIdsForContext(
  history: UIMessage[],
  summary: HistorySummary | null,
): string[] {
  return webReadIdsIn(pendingAfterSummary(history, summary));
}

/**
 * `live` es `null` si la lectura de las cards falló: la lista del resumen se
 * queda con su foto y las de la ventana con lo que guardó el mensaje. Peor
 * contexto, pero nunca un turno caído.
 */
export function assembleContext(
  history: UIMessage[],
  summary: HistorySummary | null,
  live: ReadonlyMap<string, LiveCard> | null,
  capTokens: number,
  /** F10.9: las filas de los adjuntos citados; `null` si la lectura falló. */
  attachments: ReadonlyMap<string, AttachmentForContext> | null = new Map(),
  /** F10.10: las filas de las páginas leídas; `null` si la lectura falló. */
  webReads: ReadonlyMap<string, WebReadForContext> | null = new Map(),
  /**
   * F12 PR11a-2b: la generación más nueva de cada propuesta de imagen, por
   * `proposalId`; `null` si la lectura falló (el modelo ve "desconocido").
   */
  images: ReadonlyMap<string, ImageForContext> | null = new Map(),
  /** F12.9: cómo va cada acción propuesta; `null` si la lectura falló. */
  actions: ReadonlyMap<string, LiveAction> | null = new Map(),
): ModelContext {
  // Después del resumen: un turno sin respuesta que ya quedó resumido no se
  // marca, y la marca no puede quedar pegada al acuse sintético del resumen.
  const windowed = dietAppReads(
    withLiveActions(
      withLiveImages(
        markUnansweredTurns(
          applySummary(history, summary, live, summarizedImagesBlock(history, summary, images)),
        ),
        images,
      ),
      actions,
    ),
  );
  const full = fullAttachmentIds(windowed, attachments);
  const messages = capHistory(
    trimWebSearchOutputsForModel(
      trimMemoryOutputsForModel(
        compressToolOutputsForModel(
          dietViewedAttachments(
            dietWebReads(
              dietAttachmentsWith(withLiveCards(windowed, live ?? new Map()), attachments, full),
              webReads,
            ),
          ),
        ),
      ),
    ),
    capTokens,
  );
  return {
    messages,
    oldestVisibleMessageId:
      messages[0] && isSyntheticMessage(messages[0])
        ? (messages.find((m) => !isSyntheticMessage(m))?.id ?? null)
        : null,
    hiddenAttachments: attachmentIdsIn(history).some((id) => !full.has(id)),
  };
}
