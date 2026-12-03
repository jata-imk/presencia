import type { UIMessage } from "ai";
import { summarizeCardContent } from "@presencia/shared";
import type { CompressedCardOutput, LiveCard } from "./context-diet.js";
import { renderBlocks } from "./history-compaction.js";
import { estimateTextTokens } from "./text-tokens.js";

// Lo que el modelo ve de un chat largo (F10.8). Puro: nada de base ni de red.
//
// Dos mecanismos, en este orden:
// 1. **Compactación.** El tramo viejo ya resumido (`chat_summaries`) se
//    sustituye por el resumen, y lo posterior viaja completo. El resumen
//    reemplaza mensajes ENTEROS, nunca partes sueltas: OpenAI exige que cada
//    texto con razonamiento viaje con su reasoning item, y recortar un mensaje
//    a medias rompe el request con un 400 (ADR-006, addendum F4.5).
// 2. **Techo mecánico.** Si aun así el historial pasa del tope (el resumen
//    falló, o todavía no corrió), se mandan solo los mensajes más recientes
//    que quepan, con una nota. Sin LLM: es el seguro para que un chat de
//    cientos de turnos nunca tumbe el turno ni vacíe la cuota de golpe.
//
// La UI y lo que se persiste nunca pasan por aquí: siguen viendo todo.

/**
 * Cuánto de lo reciente se queda completo, sin resumir, al compactar
 * (F10.8.1). Por tokens y no por mensajes: diez mensajes pueden ser 1k tokens
 * ("ok, va") o 15k (tres carruseles), y lo que importa es cuánto viaja.
 */
export const KEEP_RECENT_TOKENS = 12_000;

/** Lo mínimo que se queda completo aunque pese más: dos intercambios. */
export const MIN_KEEP_MESSAGES = 4;

/** Prefijo de los mensajes que arma Presencia (no están en la base). */
const SYNTHETIC = "presencia-";

/** El resumen y la nota del techo: los arma Presencia, no están en la base. */
export function isSyntheticMessage(message: UIMessage): boolean {
  return message.id.startsWith(SYNTHETIC);
}

export interface HistorySummary {
  /** Los bloques del resumen, en orden (F10.8.1). */
  blocks: { summary: string; throughCreatedAt?: string }[];
  /** El último mensaje que cubre el resumen; los posteriores viajan completos. */
  throughMessageId: string;
  cards: CompressedCardOutput[];
}

/**
 * Cuántos mensajes del principio de `pending` se compactan. Se conservan
 * completos los más recientes que quepan en `keepTokens` (nunca menos de
 * `MIN_KEEP_MESSAGES`), y el corte se mueve hacia atrás hasta que el primer
 * mensaje conservado sea del creator: el tramo resumido termina en una
 * respuesta, y lo que queda empieza con una pregunta, sin partir un turno.
 */
export function compactionCut(pending: UIMessage[], keepTokens = KEEP_RECENT_TOKENS): number {
  let kept = 0;
  let budget = keepTokens;
  while (kept < pending.length) {
    const cost = estimateTokens([pending[pending.length - 1 - kept]!]);
    if (kept >= MIN_KEEP_MESSAGES && cost > budget) break;
    budget -= cost;
    kept++;
  }
  let cut = pending.length - kept;
  while (cut > 0 && pending[cut]?.role !== "user") cut--;
  return cut;
}

function cardLine(card: CompressedCardOutput): string {
  return `- ${card.network} (${card.status}, id ${card.cardId}): ${card.resumen}`;
}

/** Un intercambio sintético: el contexto como mensaje del creator y un acuse. */
function syntheticPair(id: string, text: string): UIMessage[] {
  return [
    { id: `${SYNTHETIC}${id}-u`, role: "user", parts: [{ type: "text", text }] },
    {
      id: `${SYNTHETIC}${id}-a`,
      role: "assistant",
      parts: [{ type: "text", text: "Entendido, sigo con ese contexto." }],
    },
  ];
}

/**
 * El historial con el tramo compactado sustituido por su resumen. Va como un
 * intercambio (creator → acuse) y no como mensaje de sistema: los roles siguen
 * alternando, que algunos proveedores exigen, y el resto del prompt de sistema
 * no cambia de un turno a otro (su caché sigue sirviendo).
 *
 * Si el mensaje donde termina el resumen ya no está (no debería pasar: nunca se
 * borra un mensaje del tramo viejo), se devuelve el historial completo y el
 * techo mecánico hace su trabajo.
 *
 * `live` es lo que las cards de la lista son HOY: las del tramo resumido ya no
 * aparecen en ningún output de tool, así que withLiveCards no las alcanza. Una
 * card programada, editada o publicada después de compactar se describe como
 * es ahora, y una borrada sale de la lista. `null` si no se pudo leer: queda
 * la foto del resumen, peor contexto pero no un turno caído.
 *
 * `extra` (F12 PR11a-2b): lo vivo que el tramo resumido ya no trae en sus
 * partes y no es una card (hoy, las imágenes propuestas con su estado:
 * image-context.ts `summarizedImagesBlock`). Va al final, después de las cards.
 */
export function applySummary(
  history: UIMessage[],
  summary: HistorySummary | null,
  live: ReadonlyMap<string, LiveCard> | null = null,
  extra = "",
): UIMessage[] {
  if (!summary) return history;
  const through = history.findIndex((m) => m.id === summary.throughMessageId);
  if (through === -1) return history;
  const current = live
    ? summary.cards.flatMap((card) => {
        const now = live.get(card.cardId);
        return now
          ? [{ ...card, status: now.status, resumen: summarizeCardContent(now.content) }]
          : [];
      })
    : summary.cards;
  const cards =
    current.length > 0
      ? `\n\nPublicaciones que ya se crearon en esta conversación (usa su id si el creator se refiere a una):\n${current.map(cardLine).join("\n")}`
      : "";
  // Los bloques en orden y las cards (y lo vivo de `extra`) al final: un
  // bloque nuevo entra antes de la lista, así que el texto de los bloques
  // viejos no cambia y su prefijo sigue en la caché del proveedor. La fecha
  // ayuda a ubicar "lo de la otra semana" y a saber qué dato es el más reciente.
  const partes = renderBlocks(summary.blocks);
  const text = `[Contexto: resumen de la parte anterior de esta conversación, que ya no ves completa. Va por partes, en orden; si una parte posterior cambia algo, vale la posterior.]\n\n${partes}${cards}${extra ? `\n\n${extra}` : ""}`;
  return [...syntheticPair("resumen", text), ...history.slice(through + 1)];
}

/** Lo que el resumen todavía no cubre (todo, si no hay resumen). */
export function pendingAfterSummary(
  history: UIMessage[],
  summary: HistorySummary | null,
): UIMessage[] {
  const through = summary ? history.findIndex((m) => m.id === summary.throughMessageId) : -1;
  return history.slice(through + 1);
}

/**
 * Menos que esto en el tramo no vale la llamada: se espera a que haya más.
 * Resumir un tramo chico no achica el contexto y cobraría cada par de
 * turnos. Y al menos dos intercambios, para que haya algo que resumir.
 */
export const MIN_TRAMO_TOKENS = 6_000;
export const MIN_TRAMO_MESSAGES = 4;

/**
 * Cuántos mensajes de `pending` se resumirían, o 0 si el tramo no vale la
 * llamada. Una sola regla para el encolado (al cerrar el turno) y para el job:
 * si no coincidieran, se encolaría en cada turno un job que no hace nada.
 *
 * Se mide sobre lo guardado (outputs de tools completos), no sobre lo que
 * viaja después de la dieta: es una cota alta, que conserva un poco menos de
 * lo reciente y compacta un poco antes. Del lado seguro.
 */
export function compactableCut(pending: UIMessage[]): number {
  const cut = compactionCut(pending);
  if (cut < MIN_TRAMO_MESSAGES || estimateTokens(pending.slice(0, cut)) < MIN_TRAMO_TOKENS)
    return 0;
  return cut;
}

/**
 * Tokens aproximados de lo que viaja: ~4 caracteres por token sobre el JSON de
 * las partes. No es exacto (no cuenta el prompt de sistema ni las tools), pero
 * sí estable y suficiente para un tope de seguridad. Del razonamiento solo se
 * cuenta el texto: su metadata (el contenido cifrado de OpenAI, varios KB por
 * mensaje) inflaría la cuenta y el techo recortaría historia de más.
 *
 * F10.9: un adjunto (parte `file`) no se cuenta por su JSON (una URL corta, o
 * megas de base64): pesa lo que estimó la subida, que la dieta de adjuntos
 * deja en la parte; sin ese dato, lo de una imagen.
 */
export function estimateTokens(messages: UIMessage[]): number {
  let fileTokens = 0;
  const chars = messages.reduce(
    (total, m) =>
      total +
      m.parts.reduce((sum, part) => {
        if (part.type === "file") {
          fileTokens += fileTokensOf(part);
          return sum;
        }
        return sum + (part.type === "reasoning" ? part.text.length : JSON.stringify(part).length);
      }, 0),
    0,
  );
  return estimateTextTokens(chars) + fileTokens;
}

/** Lo que una imagen a 1568 px le cuesta al modelo más caro de la cadena (ADR-006, F10.9). */
const DEFAULT_FILE_TOKENS = 1_600;

function fileTokensOf(part: Extract<UIMessage["parts"][number], { type: "file" }>): number {
  const tokens = (part.providerMetadata?.presencia as { tokens?: unknown } | undefined)?.tokens;
  return typeof tokens === "number" ? tokens : DEFAULT_FILE_TOKENS;
}

/**
 * El techo mecánico. Bajo el tope, el historial pasa tal cual. Arriba, se
 * conservan los intercambios sintéticos del principio (el resumen) y, del
 * resto, los mensajes más recientes que quepan, empezando en un mensaje del
 * creator; adelante va una nota para que el modelo sepa que hubo más.
 */
export function capHistory(messages: UIMessage[], capTokens: number): UIMessage[] {
  if (estimateTokens(messages) <= capTokens) return messages;
  let pinned = 0;
  while (pinned < messages.length && isSyntheticMessage(messages[pinned]!)) pinned++;
  const head = messages.slice(0, pinned);
  const rest = messages.slice(pinned);
  let budget = capTokens - estimateTokens(head);
  let start = rest.length;
  while (start > 0) {
    const cost = estimateTokens([rest[start - 1]!]);
    if (cost > budget) break;
    budget -= cost;
    start--;
  }
  // Nunca vacío: el último mensaje (la pregunta de este turno) va siempre.
  start = Math.min(start, rest.length - 1);
  while (start < rest.length - 1 && rest[start]!.role !== "user") start++;
  const note = syntheticPair(
    "nota",
    "[Nota: esta conversación es muy larga y ya no ves completa la parte más antigua. Si el creator se refiere a algo de antes que no ves aquí, búscalo con buscar_en_memoria; si no aparece, pídele que te lo recuerde.]",
  );
  return [...head, ...note, ...rest.slice(start)];
}
