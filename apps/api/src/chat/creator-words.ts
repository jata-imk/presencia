import { normalizeQuote, quoteAppearsIn } from "../images/direct-quote.js";

// Leer las palabras del creator antes de cambiar algo que él pidió desde el chat:
// su memoria (memory-update.tool.ts) o la app (assistant-actions/creator-consent.ts).
// Quien interpreta es el modelo; aquí solo se confirma que su mensaje lo respalda.

/** Un mensaje por partes, normalizadas: «Ya no abro a las 8, cámbialo» son dos. */
export const clausesOf = (text: string): string[] =>
  text
    .split(/[.,;:!?¡¿\n]+/)
    .map(normalizeQuote)
    .filter(Boolean);

/** Si la cita es de su mensaje. «Sí. Y dame otra idea»: «Sí» es más corta que lo que pide `quoteAppearsIn`. */
export function isAnswerIn(quote: string, message: string): boolean {
  const answer = normalizeQuote(quote);
  return (
    quoteAppearsIn(quote, message) ||
    (answer !== "" && `${normalizeQuote(message)} `.startsWith(`${answer} `))
  );
}
