import type { UIMessage } from "ai";
import {
  HELP_TOOL_NAME,
  VIEW_APP_TOOL_NAME,
  type HelpOutput,
  type ViewAppOutput,
} from "@presencia/shared";

// Lo que el asistente consultó de Presencia en turnos anteriores (F12.9 PR3,
// ADR-006): ya no viaja completo, solo una línea de que lo consultó.
//
// No es solo por el peso. Un calendario de ayer, aunque vaya recortado, sigue
// diciendo «programada» de algo que ya salió, y el modelo lo repetiría como si fuera
// de hoy. Con la línea, si le hace falta, lo vuelve a consultar: es una lectura en la
// base. La ayuda no cambia, pero lo que servía ya quedó en la respuesta.

/** Lo que lee `toModelOutput` después de la dieta. Solo existe del lado del modelo. */
export type ViewAppModelOutput =
  ViewAppOutput | { pasada: true; que: ViewAppOutput["que"]; consultadoEn: string | null };
export type HelpModelOutput = HelpOutput & { pasada?: true };

const VIEW_PART = `tool-${VIEW_APP_TOOL_NAME}`;
const HELP_PART = `tool-${HELP_TOOL_NAME}`;

/** El historial son turnos cerrados: los pasos del turno en curso los lleva el SDK. */
export function dietAppReads(messages: UIMessage[]): UIMessage[] {
  return messages.map((message) => {
    let changed = false;
    const parts = message.parts.map((part) => {
      if (part.type !== VIEW_PART && part.type !== HELP_PART) return part;
      const { state, output } = part as { state?: string; output?: unknown };
      if (state !== "output-available" || !output) return part;
      changed = true;
      if (part.type === HELP_PART) {
        const past: HelpModelOutput = { ...(output as HelpOutput), pasada: true };
        return { ...part, output: past } as typeof part;
      }
      const seen = output as ViewAppOutput;
      const past: ViewAppModelOutput = {
        pasada: true,
        que: seen.que,
        consultadoEn: seen.estado === "ok" ? seen.consultadoEn : null,
      };
      return { ...part, output: past } as typeof part;
    });
    return changed ? { ...message, parts } : message;
  });
}
