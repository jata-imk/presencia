import type { ChatSummary, PublicationCardDto, SocialNetwork } from "@presencia/shared";

// La bandeja agrupada por conversación (presencia-calendario.md §3).
//
// Como el grupo multi-red (group.ts), no se guarda en ningún lado: se deriva
// de `card.chatId` en cada render. El título y la carpeta salen de
// chats-store y no del DTO de la card, así un chat renombrado en vivo
// se ve aquí sin volver a pedir los borradores.

/**
 * El chat de un borrador: `null` = ya no existe (se eliminó), `undefined` =
 * todavía no se sabe (la lista de chats no ha llegado). Son casos distintos:
 * mandar a «Sin conversación» un chat que aún está cargando haría saltar sus
 * borradores de lugar en cada visita.
 */
export type ChatLookup = (chatId: string) => ChatSummary | null | undefined;

export interface DraftGroup {
  /** El id del chat, o `ORPHANS_KEY`. Estable entre renders. */
  key: string;
  kind: "chat" | "loading" | "orphans";
  /** Solo con `kind: "chat"`. */
  chat: ChatSummary | null;
  /** En el orden en que llegaron: del más nuevo al más viejo. */
  cards: PublicationCardDto[];
}

/** Los borradores cuyo chat se eliminó: un solo grupo, al final. */
export const ORPHANS_KEY = "sin-conversacion";

/** Los chats de los borradores, sin repetir, en orden de primera aparición. */
export function chatIdsOf(drafts: PublicationCardDto[]): string[] {
  return [...new Set(drafts.map((card) => card.chatId))].filter((id) => id !== null);
}

/**
 * El orden de las conversaciones en pantalla. La API manda los borradores del
 * más nuevo al más viejo, así que al entrar la más reciente queda primero sin
 * comparar fechas. Desde ahí, la que ya estaba conserva su lugar y solo las
 * nuevas entran arriba.
 *
 * No se reordena en vivo a propósito: mover un mazo en el DOM le quita el
 * puntero a la tarjeta que se arrastra (`lostpointercapture` cancela el
 * gesto), y un programado viejo que vuelve a borrador subiría su conversación
 * como si fuera la más reciente.
 *
 * Devuelve `previous` tal cual si nada cambió, para poder guardarlo en estado
 * durante el render sin ciclar.
 */
export function stableOrder(previous: readonly string[], chatIds: string[]): readonly string[] {
  const present = new Set(chatIds);
  const seen = new Set(previous);
  const added = chatIds.filter((id) => !seen.has(id));
  const kept = previous.filter((id) => present.has(id));
  if (added.length === 0 && kept.length === previous.length) return previous;
  return [...added, ...kept];
}

/** Agrupa por conversación, en el orden de `order` (ver `stableOrder`). */
export function groupDrafts(
  drafts: PublicationCardDto[],
  chatOf: ChatLookup,
  order: readonly string[],
): DraftGroup[] {
  const groups = new Map<string, DraftGroup>();
  const orphans: PublicationCardDto[] = [];

  for (const card of drafts) {
    const chat = card.chatId === null ? null : chatOf(card.chatId);
    if (card.chatId === null || chat === null) {
      orphans.push(card);
      continue;
    }
    const existing = groups.get(card.chatId);
    if (existing) {
      existing.cards.push(card);
      continue;
    }
    groups.set(card.chatId, {
      key: card.chatId,
      kind: chat ? "chat" : "loading",
      chat: chat ?? null,
      cards: [card],
    });
  }

  const result = order.flatMap((chatId) => groups.get(chatId) ?? []);
  if (orphans.length > 0) {
    result.push({ key: ORPHANS_KEY, kind: "orphans", chat: null, cards: orphans });
  }
  return result;
}

/** La carpeta de un borrador, con el mismo significado de `null` y `undefined`. */
export function folderOfDraft(
  card: PublicationCardDto,
  chatOf: ChatLookup,
): string | null | undefined {
  if (card.chatId === null) return null;
  const chat = chatOf(card.chatId);
  return chat ? chat.folderId : chat;
}

/** Las redes de un grupo, sin repetir, en orden de aparición. */
export function networksOf(cards: PublicationCardDto[]): SocialNetwork[] {
  return [...new Set(cards.map((card) => card.network))];
}

/**
 * Qué mazo sale abierto si el usuario no ha tocado nada: el que ya lo estaba
 * mientras siga en la bandeja, y si no, el primero.
 *
 * No es siempre el primero a propósito: un borrador nuevo de otro chat (llega
 * en vivo) lo cambiaría, y cerraría el mazo que se está usando, a medio
 * arrastre incluso.
 */
export function defaultOpenKey(groups: DraftGroup[], current: string | null): string | null {
  if (current !== null && groups.some((group) => group.key === current)) return current;
  return groups[0]?.key ?? null;
}
