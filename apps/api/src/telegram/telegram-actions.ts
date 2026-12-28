import type { InlineKeyboardButton, InlineKeyboardMarkup } from "grammy/types";
import {
  APP_ACTIONS,
  type AppActionName,
  type AppActionOutput,
  type AssistantActionDto,
} from "@presencia/shared";
import { copy } from "./telegram.copy.js";
import { escapeHtml } from "./telegram-html.js";
import { actionCallbackData, type ActionChoice } from "./telegram-action-callback.js";
import { withOpenButton } from "./telegram-sink.js";

// F12.9 PR2 (ADR-033): la tarjeta de permiso en Telegram. El mismo mensaje sirve
// para mandarla y para editarla cuando el creator toca un botón. Puro.

/** Lo que hace falta de una acción para pintarla. */
export type ActionView = Pick<AssistantActionDto, "id" | "action" | "title" | "status" | "result">;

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
  };
}

/** Lo que ya se hizo, en una línea (HTML). */
export const doneLine = (action: ActionView) =>
  escapeHtml(copy.actionDone(action.result ?? action.title));

export function actionMessage(action: ActionView, webUrl: string, chatId: string): ActionMessage {
  const button = (text: string, choice: ActionChoice): InlineKeyboardButton => ({
    text,
    callback_data: actionCallbackData(choice, action.id),
  });
  const title = `<b>${escapeHtml(action.title)}</b>`;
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
      return build([doneLine(action)]);
    case "declined":
      return build([escapeHtml(copy.actionDeclined(action.title))]);
    case "running":
      return build([title, escapeHtml(copy.actionRunning)]);
    case "unknown":
      return build([title, escapeHtml(copy.actionUnknown)]);
  }
}
