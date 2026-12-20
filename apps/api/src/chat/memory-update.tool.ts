import { tool, type ToolSet, type UIMessage } from "ai";
import {
  MEMORY_ENTRY_TEXT_MAX,
  MEMORY_UPDATES_PER_TURN,
  UPDATE_MEMORY_TOOL_NAME,
  updateMemoryInputSchema,
  type MemoryNotUpdatedReason,
  type UpdateMemoryOutput,
} from "@presencia/shared";
import { normalizeQuote, quoteAppearsIn } from "../images/direct-quote.js";
import { textOf } from "./history-compaction.js";

// F12.7 PR7b (ADR-006 y ADR-026, addenda F12.7 PR7b): la tool
// `actualizar_memoria`. Presencia nunca cambia sola lo que el creator escribió:
// o le contestó que sí a su pregunta, o él se lo ordenó. Cuál de las dos fue lo
// decide el modelo; aquí se revisa que sus palabras lo respalden.
//
// A diferencia de la imagen directa (images/image.tool.ts), la cita no basta:
// «ahora abro a las 9» también está en su mensaje y no es una orden. Por eso una
// orden tiene que nombrar la memoria, y un «sí», contestar a una respuesta que
// la nombró. Si el chequeo se equivoca, sale una pregunta de más, que se ve, y no
// un cambio que nadie pidió.
//
// Sin Nest ni `env`: la suite cultural la importa tal cual, con un guardado falso.

/**
 * Formas de pedir que se recuerde algo, sobre texto normalizado. Los verbos
 * solos no bastan: «recuerda a mis clientes que abrimos a las 9» pide un post, y
 * «guárdalo», un borrador.
 */
const NAMES_MEMORY =
  /\b(?:memoria|(?:recuerda|anota|apunta|guarda) que|(?:recuerda|anota|apunta)l[oa]|acuerdate)\b/;

/** Un mensaje por partes, normalizadas: «Ya no abro a las 8, cámbialo» son dos. */
const clausesOf = (text: string): string[] =>
  text
    .split(/[.,;:!?¡¿\n]+/)
    .map(normalizeQuote)
    .filter(Boolean);

/** «No lo guardes en tu memoria» la nombra, y pide lo contrario. */
const ordersChange = (message: string): boolean =>
  clausesOf(message).some((clause) => {
    const at = clause.search(NAMES_MEMORY);
    return at >= 0 && !/\b(?:no|ni|nunca|tampoco)\b/.test(clause.slice(0, at));
  });

/**
 * Si le contestó que no a la pregunta. Se lee su mensaje y no la cita, que la
 * escoge el modelo. No interpreta más: si contestó otra cosa, decide el modelo.
 */
function refuses(message: string): boolean {
  const clauses = clausesOf(message);
  const text = normalizeQuote(message);
  if (
    /\bno (?:(?:me|te|se|lo|la|los|las) )*(?:cambi|toqu|muev|actualic|hag)|\bdeja(?:lo|la) (?:asi|como)\b/.test(
      text,
    )
  ) {
    return true;
  }
  if (/^(?:si|sip|simon|va|dale|ok|okay|sale|orale)\b/.test(text)) return false;
  return (
    /^(?:no|nel|nop|nah)\b/.test(clauses[0] ?? "") ||
    clauses.some((clause) => /^(?:\S+ ){0,3}(?:no|nel|nop|nah)$/.test(clause))
  );
}

export interface UpdateMemoryToolOptions {
  /** El texto del mensaje que contesta este turno. */
  userMessage: string | null;
  /** Lo último que le contestó Presencia antes de ese mensaje. */
  previousReply: string | null;
  /** Guarda el cambio: el servicio en producción, un falso en la suite. */
  apply: (entrada: string, texto: string) => Promise<UpdateMemoryOutput>;
}

/** La respuesta de Presencia anterior al último mensaje del creator. */
export function previousReplyText(history: readonly UIMessage[]): string | null {
  const asked = history.map((message) => message.role).lastIndexOf("user");
  const before = asked < 0 ? [] : history.slice(0, asked);
  const reply = [...before].reverse().find((message) => message.role === "assistant");
  return reply ? textOf(reply) : null;
}

/** Si las palabras del creator respaldan el cambio. */
export function askedForChange(
  { pedido, pregunta }: { pedido: string; pregunta?: string },
  { userMessage, previousReply }: Pick<UpdateMemoryToolOptions, "userMessage" | "previousReply">,
): boolean {
  if (!userMessage) return false;
  const quoted = quoteAppearsIn(pedido, userMessage);
  if (quoted && NAMES_MEMORY.test(normalizeQuote(pedido)) && ordersChange(userMessage)) return true;

  const answersQuestion =
    pregunta &&
    previousReply &&
    quoteAppearsIn(pregunta, previousReply) &&
    /\bmemoria\b/.test(normalizeQuote(previousReply));
  if (!answersQuestion || refuses(userMessage)) return false;
  // «Sí. Y dame otra idea»: la cita es solo «Sí», más corta que lo que pide `quoteAppearsIn`.
  const answer = normalizeQuote(pedido);
  return quoted || (answer !== "" && `${normalizeQuote(userMessage)} `.startsWith(`${answer} `));
}

/**
 * El modelo copia a veces la línea con todo y su marca («- [a1b2c3d4 · lo
 * escribió él] Abre…»): eso es del prompt, no de la memoria del creator.
 */
function withoutTag(texto: string): string {
  return texto
    .replace(/\s+/g, " ")
    .replace(/^[\s-]*(?:\[(?:[0-9a-f]{8}|lo escribió él)\b[^\]]*\])?\s*/i, "")
    .trim();
}

export function buildUpdateMemoryTool(options: UpdateMemoryToolOptions): ToolSet {
  let updates = 0;
  // Cada cambio le da a la línea otro id, y el prompt sigue con el de antes. De
  // uno en uno, porque el modelo puede pedir dos cambios a la vez.
  const changed = new Map<string, { ahora: string; entrada?: string }>();
  let last: Promise<unknown> = Promise.resolve();

  const change = async (ref: string, text: string): Promise<UpdateMemoryOutput> => {
    const before = changed.get(ref);
    if (before) return { estado: "ya_cambiada", ...before };
    if (updates >= MEMORY_UPDATES_PER_TURN) return { estado: "limite" };
    updates += 1;
    try {
      const output = await options.apply(ref, text);
      if (output.estado === "cambiada") {
        changed.set(ref, { ahora: output.ahora, entrada: output.entrada });
      }
      return output;
    } catch (error) {
      console.error("[memoria] No se pudo cambiar una entrada desde el chat:", error);
      return { estado: "error" };
    }
  };

  return {
    [UPDATE_MEMORY_TOOL_NAME]: tool({
      description:
        "Cambia una línea de lo que recuerdas del creator. Úsala solo si él te dijo que sí a tu " +
        "pregunta de cambiarla, o si te ordenó cambiar tu memoria. No sirve para anotar algo " +
        "nuevo, para olvidar, ni para los datos fijos o las instrucciones de la carpeta. En " +
        "entrada va el id de la línea: una sola llamada por línea, con todo lo que cambió. En texto, la misma línea completa, cambiando solo el dato " +
        "que cambió, sin el id, su marca ni el nombre de la sección. En pedido, copiadas letra por letra, las " +
        "palabras de su último mensaje con que te lo pidió (si el mensaje es corto, completo). Si " +
        "te contestó a una pregunta tuya, copia esa pregunta en pregunta.",
      inputSchema: updateMemoryInputSchema,
      execute: async (
        { entrada, texto, pedido, pregunta },
        { abortSignal },
      ): Promise<UpdateMemoryOutput> => {
        abortSignal?.throwIfAborted();
        if (!askedForChange({ pedido, pregunta }, options)) return { estado: "sin_permiso" };
        const text = withoutTag(texto);
        if (!text) return { estado: "error" };
        if (text.length > MEMORY_ENTRY_TEXT_MAX) return { estado: "larga" };
        const ref = entrada.replace(/^\[|\]$/g, "").toLowerCase();
        const result = last.then(() => change(ref, text));
        last = result;
        return result;
      },
      toModelOutput: ({ output }) => ({
        type: "text",
        value: memoryUpdateForModel(output),
      }),
    }),
  };
}

const NOT_UPDATED: Record<MemoryNotUpdatedReason, string> = {
  sin_permiso:
    "el creator no te lo ha pedido. Si contestó que sí a tu pregunta, copia sus palabras en " +
    "pedido y tu pregunta en pregunta. Si no, pregúntale si lo cambias en tu memoria, sin " +
    "decirle que algo falló, y espera su respuesta.",
  no_encontrada:
    "esa línea ya no está en la memoria o cambió hace un momento. Dile que no la pudiste cambiar.",
  general:
    "esa línea es de su memoria general y desde esta carpeta no se puede cambiar. Dile que se " +
    "cambia en Configuración › Voz de marca › Memoria.",
  secreto: "por seguridad no se guardan contraseñas ni números de tarjetas o cuentas. Díselo.",
  apagada: "tiene apagada «Recordar entre chats». Díselo.",
  larga:
    `la línea pasa de ${String(MEMORY_ENTRY_TEXT_MAX)} caracteres. Acórtala sin perder datos y ` +
    "vuelve a intentarlo.",
  limite: `ya cambiaste ${String(MEMORY_UPDATES_PER_TURN)} en este mensaje. Dile cuáles faltan.`,
  error: "falló al guardar. Dile que no se pudo y que lo intente otra vez.",
};

/** Lo que de verdad pasó, en palabras para el modelo. También en los turnos siguientes. */
export function memoryUpdateForModel(output: UpdateMemoryOutput): string {
  if (output.estado === "cambiada") return `La memoria cambió. Ahora dice: «${output.ahora}».`;
  if (output.estado === "ya_cambiada") {
    return (
      `Ya cambiaste esa línea en este mensaje. Ahora dice: «${output.ahora}». Si le falta algo ` +
      `que te pidió, cámbiala otra vez con la línea completa${output.entrada ? ` y el id ${output.entrada}` : ""}.`
    );
  }
  if (output.estado === "igual") return `La memoria ya decía eso: «${output.ahora}».`;
  return `La memoria NO cambió: ${NOT_UPDATED[output.estado]}`;
}
