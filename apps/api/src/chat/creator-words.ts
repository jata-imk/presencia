import { normalizeQuote, quoteAppearsIn } from "../images/direct-quote.js";

// Lo que el servidor revisa de las palabras del creator antes de cambiar algo
// que él pidió desde el chat: su memoria (memory-update.tool.ts) o la app
// (assistant-actions/app-action.tool.ts). Quien interpreta es el modelo; aquí
// solo se confirma que su mensaje lo respalda. Si un chequeo se equivoca, sale
// una pregunta de más, que se ve, y no un cambio que nadie pidió.

/** Un mensaje por partes, normalizadas: «Ya no abro a las 8, cámbialo» son dos. */
export const clausesOf = (text: string): string[] =>
  text
    .split(/[.,;:!?¡¿\n]+/)
    .map(normalizeQuote)
    .filter(Boolean);

/** Si alguna parte del mensaje dice esas palabras sin negarlas: «no lo guardes en tu memoria» la nombra y pide lo contrario. */
export const orders = (message: string, words: RegExp): boolean =>
  clausesOf(message).some((clause) => {
    const at = clause.search(words);
    return at >= 0 && !/\b(?:no|ni|nunca|tampoco)\b/.test(clause.slice(0, at));
  });

/** Empezó aceptando y se echó para atrás: «Ok, mejor no». «Sí, los lunes ya no» es un sí. */
const BACKS_OUT =
  /^(?:(?:pero|mejor|aun|todavia|ahorita|ahora|hoy|por ahora|creo que|siempre|ya|y|o) )*(?:no|nel|nop|nah)$/;

/**
 * Si le contestó que no a la pregunta. Se lee su mensaje y no la cita, que la
 * escoge el modelo. No interpreta más: si contestó otra cosa, decide el modelo.
 */
export function refuses(message: string): boolean {
  const clauses = clausesOf(message);
  const text = normalizeQuote(message);
  if (
    /\bno (?:(?:me|te|se|lo|la|los|las) )*(?:cambi|toqu|muev|actualic|hag|archiv|renombr|fij)|\bdeja(?:lo|la) (?:asi|como)\b/.test(
      text,
    )
  ) {
    return true;
  }
  if (/^(?:si|sip|simon|va|dale|ok|okay|sale|orale)\b/.test(text)) {
    return clauses.some((clause) => BACKS_OUT.test(clause));
  }
  return (
    /^(?:no|nel|nop|nah)\b/.test(clauses[0] ?? "") ||
    clauses.some((clause) => /^(?:\S+ ){0,3}(?:no|nel|nop|nah)$/.test(clause))
  );
}

/** Si la cita es de su mensaje. «Sí. Y dame otra idea»: «Sí» es más corta que lo que pide `quoteAppearsIn`. */
export function isAnswerIn(quote: string, message: string): boolean {
  const answer = normalizeQuote(quote);
  return (
    quoteAppearsIn(quote, message) ||
    (answer !== "" && `${normalizeQuote(message)} `.startsWith(`${answer} `))
  );
}
