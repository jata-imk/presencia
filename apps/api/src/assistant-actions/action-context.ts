import type { UIMessage } from "ai";
import {
  APP_ACTION_TOOL_NAME,
  APP_ACTIONS_PER_TURN,
  appActionDefinition,
  type AppActionOutput,
  type AssistantActionStatus,
} from "@presencia/shared";
import { safeName } from "../chat/attachment-context.js";

// F12.9 (ADR-033, ADR-006): cómo ve el modelo lo que propuso hacer en la app.
// Funciones puras, con el patrón de chat/image-context.ts: la parte del mensaje
// guarda la tarjeta como nació, y antes del techo la dieta le pega cómo va hoy.
// Sin esto, el modelo creería que una tarjeta sigue esperando para siempre, o
// daría por hecho un cambio que el creator descartó.

export interface LiveAction {
  status: AssistantActionStatus;
  result: string | null;
}

/** El output de la parte después de la dieta. Solo existe del lado del modelo. */
export type AppActionModelOutput = AppActionOutput & {
  hoy?: AssistantActionStatus | "desconocido";
  resultadoHoy?: string | null;
  /** La que no dejó tarjeta, en un turno anterior. */
  pasada?: true;
};

type ActionPart = UIMessage["parts"][number] & {
  state: "output-available";
  output: AppActionOutput;
};

const PART_TYPE = `tool-${APP_ACTION_TOOL_NAME}`;

function isActionPart(part: UIMessage["parts"][number]): part is ActionPart {
  if (part.type !== PART_TYPE) return false;
  const { state, output } = part as Partial<ActionPart>;
  return state === "output-available" && typeof output?.estado === "string";
}

const actionIdOf = (output: AppActionOutput): string | null =>
  "accionId" in output ? output.accionId : null;

/** Lo que contestó cada cambio en la app de un mensaje, en orden. */
export function appActionOutputsIn(message: UIMessage): AppActionOutput[] {
  return message.parts.flatMap((part) => (isActionPart(part) ? [part.output] : []));
}

/** Las acciones que citan los mensajes, sin repetir. */
export function actionIdsIn(messages: readonly UIMessage[]): string[] {
  const ids = messages.flatMap((message) =>
    message.parts.flatMap((part) => (isActionPart(part) ? [actionIdOf(part.output)] : [])),
  );
  return [...new Set(ids.filter((id) => id !== null))];
}

/**
 * Las tarjetas que dejó la respuesta a la que el creator está contestando: las
 * únicas que un «sí» puede confirmar. Una de más atrás se confirma con su botón.
 */
export function proposedInLastReply(history: readonly UIMessage[]): string[] {
  const asked = history.map((message) => message.role).lastIndexOf("user");
  const reply = asked > 0 ? history[asked - 1] : undefined;
  if (reply?.role !== "assistant") return [];
  return reply.parts.flatMap((part) =>
    isActionPart(part) && part.output.estado === "propuesta" ? [part.output.accionId] : [],
  );
}

/** Cada acción con su estado de hoy. `live` es `null` si la lectura falló. */
export function withLiveActions(
  messages: UIMessage[],
  live: ReadonlyMap<string, LiveAction> | null,
): UIMessage[] {
  return messages.map((message) => {
    if (!message.parts.some(isActionPart)) return message;
    return {
      ...message,
      parts: message.parts.map((part) => {
        if (!isActionPart(part)) return part;
        const id = actionIdOf(part.output);
        const today = id ? live?.get(id) : undefined;
        const output: AppActionModelOutput = id
          ? { ...part.output, hoy: today?.status ?? "desconocido", resultadoHoy: today?.result }
          : { ...part.output, pasada: true };
        return { ...part, output };
      }),
    };
  });
}

/** Los títulos de chats y carpetas entran aquí: son texto del creator, no instrucciones. */
const clean = (text: string) => safeName(text, 400);

const TODAY: Record<AssistantActionStatus | "desconocido", string> = {
  pending: "sigue esperando que el creator confirme en la tarjeta; todavía no está hecho",
  running: "se está haciendo",
  // «Aunque…»: su respuesta de entonces decía que faltaba confirmar, y le creía a ella.
  done: "hecho: el creator ya la confirmó, aunque tu respuesta de entonces diga que falta",
  failed: "falló; puede reintentar en la tarjeta",
  unknown:
    "se cortó a la mitad y no se sabe si quedó; que lo revise antes de repetirlo, y no lo vuelvas a pedir tú",
  declined: "el creator dijo que no; no lo propongas otra vez si no te lo pide",
  desconocido:
    "no se pudo consultar ahora; si el creator pregunta, dile que lo vea en la tarjeta del chat",
};

/** Las primeras letras del id: con ellas el modelo confirma una tarjeta. */
export const shortActionId = (id: string) => id.slice(0, 8);

/**
 * Lo que lee el modelo (el `toModelOutput` de la tool). Sin `hoy` ni `pasada`
 * es lo que acaba de pasar en este turno.
 */
export function appActionForModel(output: AppActionModelOutput): string {
  if (output.hoy && "accionId" in output) {
    const result = output.resultadoHoy ? ` ${clean(output.resultadoHoy)}` : "";
    // El creator lo puede quitar después desde el menú, y la tarjeta sigue «hecha».
    const style =
      output.accion === "cambiar_estilo" && output.hoy === "done"
        ? " Pudo cambiarlo después: vale el estilo que digan tus instrucciones, y si no dicen ninguno, contesta como siempre."
        : output.cardId && output.hoy === "done"
          ? " Pudo cambiar después: vale lo que diga la publicación."
          : "";
    return (
      `[Cambio en la app, tarjeta ${shortActionId(output.accionId)}: ${clean(output.resumen)}. ` +
      `Estado hoy: ${TODAY[output.hoy]}.${result}${style}]`
    );
  }
  if (output.pasada) return "[En ese mensaje quisiste cambiar algo en la app y no quedó tarjeta.]";
  switch (output.estado) {
    case "propuesta":
      return (
        `Tarjeta ${shortActionId(output.accionId)}: ${clean(output.resumen)}. Todavía NO está ` +
        "hecho: el creator ve la tarjeta debajo de tu respuesta, con «Hacerlo» y «No», y solo " +
        (appActionDefinition(output.accion).allowsAlways
          ? "pasa si él confirma. "
          : "pasa si él le da al botón: si te contesta que sí por escrito, dile que falta el botón. ") +
        "No digas que ya lo hiciste. Pídele en una frase que confirme, sin repetir lo " +
        "que dice la tarjeta."
      );
    case "hecha":
      return (
        `Hecho: ${clean(output.resultado)} ` +
        (output.confirmada
          ? "El creator contestó que sí. Díselo en una frase."
          : "El creator te dejó hacer esto sin preguntar. Díselo en una frase.") +
        (output.accion === "generar_imagenes"
          ? " Todavía no hay imagen: tarda cerca de un minuto y aparece sola en el borrador."
          : "") +
        (output.enlace ? " Ya ve un botón para abrirlo: no pongas el enlace." : "")
      );
    case "fallo":
      return `No se hizo: ${clean(output.resultado)} Díselo; puede reintentar en la tarjeta.`;
    case "en_duda":
      return (
        `Se está haciendo o se cortó a la mitad: no se sabe si quedó. ${clean(output.resultado)} ` +
        "Dile que lo revise antes de repetirlo, y no lo vuelvas a pedir tú."
      );
    case "igual":
      return `No hizo falta: ${output.motivo}`;
    case "no_se_puede":
      return `No se hizo nada ni quedó tarjeta: ${output.motivo}`;
    case "sin_permiso":
      return (
        "No se confirmó: lo que copiaste en pedido no está en su último mensaje, la tarjeta no " +
        "es de tu respuesta anterior, o en este mensaje leíste algo que él no escribió. Si él sí " +
        "te contestó que sí y copiaste otra cosa, vuelve a llamar con las palabras de su último " +
        "mensaje en pedido. Si no, que le dé «Hacerlo» en la tarjeta."
      );
    case "apagada":
      return (
        "No se puede: el creator apagó esta acción para ti. Díselo, y que puede volver a " +
        "prenderla en Configuración › Herramientas. No insistas."
      );
    case "limite":
      return (
        `No se registró: ya pediste ${String(APP_ACTIONS_PER_TURN)} cambios en este mensaje, el ` +
        "máximo. Dile cuáles faltan."
      );
  }
}
