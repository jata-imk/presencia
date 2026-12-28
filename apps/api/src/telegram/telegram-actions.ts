import type { InlineKeyboardButton, InlineKeyboardMarkup } from "grammy/types";
import {
  APP_ACTIONS,
  actionLinkLabel,
  splitActionTitle,
  type AppActionName,
  type AppActionOutput,
  type AssistantActionDto,
} from "@presencia/shared";
import { copy } from "./telegram.copy.js";
import { escapeAttr, escapeHtml } from "./telegram-html.js";
import { actionCallbackData, type ActionChoice } from "./telegram-action-callback.js";
import { buttonUrlAllowed, withOpenButton } from "./telegram-sink.js";

// F12.9 PR2 (ADR-033): la tarjeta de permiso en Telegram. El mismo mensaje sirve
// para mandarla y para editarla cuando el creator toca un botón. Puro.

/** Lo que hace falta de una acción para pintarla. */
export type ActionView = Pick<
  AssistantActionDto,
  "id" | "action" | "title" | "status" | "result" | "link" | "cardId"
>;

export interface ActionMessage {
  text: string;
  keyboard: InlineKeyboardMarkup | undefined;
}

const BORN = {
  propuesta: "pending",
  hecha: "done",
  fallo: "failed",
  en_duda: "unknown",
} as const;

/** La acción como salió de la tool; null si no dejó ninguna (faltó un dato, ya estaba así). */
export function actionOf(output: AppActionOutput): ActionView | null {
  if (!("accionId" in output)) return null;
  return {
    id: output.accionId,
    action: output.accion,
    title: output.resumen,
    status: BORN[output.estado],
    result: "resultado" in output ? output.resultado : null,
    link: "enlace" in output ? (output.enlace ?? null) : null,
    cardId: "cardId" in output ? (output.cardId ?? null) : null,
  };
}

/** El borrador cuya imagen se está dibujando por esta acción: Telegram espera la foto. */
export const drawingCardOf = ({ action, status, cardId }: ActionView): string | null =>
  action === "generar_imagenes" && status === "done" ? cardId : null;

/** Lo que ya se hizo, en una línea (HTML). */
export const doneLine = (action: ActionView) =>
  escapeHtml(copy.actionDone(action.result ?? splitActionTitle(action.title, action.action).title));

/** A dónde llevó: un chat de la web se abre con su URL completa. */
const linkUrl = (link: string, webUrl: string) => (link.startsWith("/") ? webUrl + link : link);

/** La línea de una que se hizo sin tarjeta, con su enlace en el texto. */
export function doneLineWithLink(action: ActionView, webUrl: string): string {
  const line = doneLine(action);
  if (!action.link) return line;
  const href = escapeAttr(linkUrl(action.link, webUrl));
  return `${line} <a href="${href}">${escapeHtml(actionLinkLabel(action.action))}</a>`;
}

export function actionMessage(action: ActionView, webUrl: string, chatId: string): ActionMessage {
  const button = (text: string, choice: ActionChoice): InlineKeyboardButton => ({
    text,
    callback_data: actionCallbackData(choice, action.id),
  });
  // El mensaje con que se abre un chat va completo: el creator autoriza ese texto.
  const { title: heading, detail, warnings } = splitActionTitle(action.title, action.action);
  const title = [
    `<b>${escapeHtml(heading)}</b>`,
    ...(detail ? [escapeHtml(detail)] : []),
    ...warnings.map((warning) => `⚠️ ${escapeHtml(warning)}`),
  ].join("\n\n");
  const build = (lines: string[], rows: InlineKeyboardButton[][] = []) =>
    withOpenButton(lines, rows, webUrl, chatId);

  switch (action.status) {
    case "pending": {
      // Una acción que esta versión no conoce no ofrece dejar de preguntar.
      const known = APP_ACTIONS[action.action as AppActionName] as
        (typeof APP_ACTIONS)[AppActionName] | undefined;
      return build(
        [title],
        [
          [button(copy.actionNo, "decline"), button(copy.actionYes, "confirm")],
          ...(known?.allowsAlways ? [[button(copy.actionAlways, "always")]] : []),
        ],
      );
    }
    case "failed":
      return build(
        [title, escapeHtml(action.result ?? copy.actionFailed)],
        [[button(copy.actionNo, "decline"), button(copy.retryButton, "confirm")]],
      );
    case "done":
      if (action.link) {
        const url = linkUrl(action.link, webUrl);
        // En dev (localhost) Telegram no acepta el botón: va en el texto.
        return buttonUrlAllowed(url)
          ? build([doneLine(action)], [[{ text: actionLinkLabel(action.action), url }]])
          : build([doneLineWithLink(action, webUrl)]);
      }
      return build([doneLine(action)]);
    case "declined":
      return build([escapeHtml(copy.actionDeclined(heading))]);
    case "running":
      return build([title, escapeHtml(copy.actionRunning)]);
    case "unknown":
      return build([title, escapeHtml(action.result ?? copy.actionUnknown)]);
  }
}
