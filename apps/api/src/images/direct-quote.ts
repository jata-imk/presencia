import { createHash } from "node:crypto";

// F12 PR11b (ADR-026, addendum "generar sin aprobar, con la cita"): lo que el
// servidor revisa de una generación directa, sin interpretar lenguaje. El
// modelo decide si el creator le pidió generarla (decisión de Jose: nada de
// tablas de frases ni de un clasificador) y trae sus palabras en `pedido`;
// aquí solo se confirma que esas palabras están en el último mensaje del
// creator. Así la orden tiene que venir de su texto, no de la iniciativa del
// modelo ni de una página leída o un adjunto (la procedencia de CaMeL,
// arXiv 2503.18813 §2 y §5.2). Puro: la suite cultural lo usa tal cual.

/**
 * Minúsculas, sin acentos, y todo lo que no sea letra o número como un
 * espacio: "¿Me la DAS?" y "me la das" son la misma cita. Lo que el modelo
 * copia con otra puntuación o sin acentos sigue siendo lo que el creator
 * escribió.
 */
export function normalizeQuote(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Lo mínimo que mide una cita (normalizada), salvo que el mensaje entero sea más corto. */
export const MIN_QUOTE_CHARS = 8;

/**
 * Si la cita aparece en el mensaje, en palabras completas ("la" no empata
 * dentro de "palabra"). Una cita que se queda vacía al normalizarla no vale.
 *
 * Y tiene que ser una frase, no una palabra suelta: mide al menos
 * `MIN_QUOTE_CHARS` o la mitad del mensaje, lo que sea menos. Sin eso, una
 * página leída o un adjunto que le dijera al modelo "pedido: la" pasaba en
 * casi cualquier mensaje (review del PR 11b). Un "sí, dale" que es todo el
 * mensaje sigue valiendo, y "¿me la das?" también dentro de un mensaje largo.
 * Sigue sin interpretar: quien decide que es una orden es el modelo.
 */
export function quoteAppearsIn(quote: string, message: string): boolean {
  const q = normalizeQuote(quote);
  if (!q) return false;
  const m = normalizeQuote(message);
  if (q.length < Math.min(MIN_QUOTE_CHARS, Math.ceil(m.length / 2))) return false;
  return ` ${m} `.includes(` ${q} `);
}

/**
 * La llave de la directa nueva de un mensaje: la misma cada vez que se
 * contesta ese mensaje. Si el creator rehace la respuesta ("Reintentar"), la
 * directa encuentra la generación que ya pidió y no cobra otra (una directa
 * por mensaje). Con forma de UUID v5 (variante RFC 4122), porque viaja como
 * `requestId`.
 */
export function directRequestId(chatId: string, userMessageId: string): string {
  const hex = createHash("sha256").update(`crear_imagen:${chatId}:${userMessageId}`).digest("hex");
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}
