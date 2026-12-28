import { isToolUIPart, type UIMessage } from "ai";

type Part = UIMessage["parts"][number];

/** Una tool que ya corría cuando se cortó la respuesta. */
export interface LateCall {
  toolName: string;
  toolCallId: string;
  input: unknown;
  output: Promise<unknown>;
}

/**
 * Las partes con el resultado de las tools que terminaron después del corte
 * (F12.9). Son las que cambian algo que ya no se deshace con el corte: sin esto,
 * el chat diría que se detuvo un cambio que sí se hizo. Las que no contestan en
 * `waitMs`, o fallan, se quedan como estaban.
 */
export async function withLateOutputs(
  parts: UIMessage["parts"],
  calls: readonly LateCall[],
  waitMs: number,
): Promise<UIMessage["parts"]> {
  const missing = calls.filter(
    ({ toolCallId }) =>
      !parts.some(
        (part) =>
          isToolUIPart(part) &&
          part.toolCallId === toolCallId &&
          (part.state === "output-available" || part.state === "output-error"),
      ),
  );
  if (missing.length === 0) return parts;
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), waitMs);
  });
  const settled = await Promise.all(
    missing.map(async ({ toolName, toolCallId, input, output }) => {
      const value = await Promise.race([output.catch(() => undefined), late]);
      if (value === undefined) return [];
      const type = `tool-${toolName}` as const;
      return [{ type, toolCallId, state: "output-available", input, output: value }] as Part[];
    }),
  );
  clearTimeout(timer);
  // En su lugar si la parte alcanzó a salir; si no, al final.
  const done = settled.flat();
  const idOf = (part: Part) => (isToolUIPart(part) ? part.toolCallId : undefined);
  const placed = parts.map((part) => done.find((d) => idOf(d) === idOf(part) && idOf(d)) ?? part);
  return [...placed, ...done.filter((part) => !placed.includes(part))];
}

/**
 * Las partes de una respuesta que se cortó o falló, listas para guardarse
 * (F10.8.2). Se guarda lo que alcanzó a escribirse, pero solo lo que puede
 * volver a viajar al modelo en los turnos siguientes sin romper el request:
 *
 * - **Tools sin terminar fuera.** Una tool que se quedó en `input-streaming` o
 *   `input-available` viajaría como tool-call sin resultado, y el proveedor lo
 *   rechaza. La UI ya las escondía al terminar el stream (CardBlock).
 * - **Razonamiento fuera.** Uno cortado puede no traer su contenido cifrado
 *   completo, y no aporta nada a la conversación.
 * - **Sin metadata del proveedor.** Con `store` activo, OpenAI manda el texto y
 *   las tools como `item_reference` a su `itemId`, y un item de una respuesta
 *   cancelada puede no existir de su lado: el turno siguiente daría 400. Sin
 *   el id, viajan como contenido normal. Es la regla del reasoning item
 *   (ADR-006, addendum F4.5) al revés: aquí no queda reasoning que acompañar.
 */
export function sanitizeInterruptedParts(parts: UIMessage["parts"]): UIMessage["parts"] {
  return parts.flatMap((part): Part[] => {
    if (part.type === "reasoning") return [];
    // `undefined` y no borrar la llave: el jsonb no guarda las que valen
    // undefined, y así el tipo de la parte no cambia.
    if (part.type === "text") return [{ ...part, state: "done", providerMetadata: undefined }];
    if (isToolUIPart(part)) {
      if (part.state !== "output-available" && part.state !== "output-error") return [];
      return [{ ...part, callProviderMetadata: undefined }];
    }
    return [part];
  });
}
