import type { ChatSummary } from "@presencia/shared";
import type { ActionContext } from "../assistant-actions/action-registry.js";
import { exactlyNamed } from "../folders/folder-name.js";
import { normalizeQuote } from "../images/direct-quote.js";
import { safeName } from "./attachment-context.js";
import type { ChatService } from "./chat.service.js";

// De qué chat habla el modelo (F12.9, ADR-033). Lo usan las acciones de los chats
// (chat-actions.ts) y la de Telegram (telegram/telegram-chat-action.ts).

/** Cuántas opciones se le dicen al modelo cuando un nombre no es claro. */
const OPTIONS_SHOWN = 5;

export type Target = { chat: ChatSummary; here: boolean };
export type Unresolved = { kind: "invalid"; reason: string };

export const invalid = (reason: string): Unresolved => ({ kind: "invalid", reason });
export const listed = (items: readonly { id: string; name: string }[]) =>
  items
    .slice(0, OPTIONS_SHOWN)
    .map(({ id, name }) => `«${safeName(name)}» (${id.slice(0, 8)})`)
    .join(", ");

/** Por su nombre: igual, o en su defecto el que lo contiene en palabras completas. */
export function byName<T extends { name: string }>(items: readonly T[], name: string) {
  const exact = exactlyNamed(items, name);
  // Sin símbolos ni emojis. Un nombre que es solo eso se queda vacío, y no se busca.
  const asked = normalizeQuote(name);
  const partial = asked
    ? items.filter((item) => ` ${normalizeQuote(item.name)} `.includes(` ${asked} `))
    : [];
  return { exact, partial };
}

/** «Este chat», dicho completo: «Esta semana en redes» es el título de otro. */
const THIS_CHAT =
  /^(?:(?:en )?(?:este|esta)(?: mism[oa])?(?: (?:chat|conversacion))?|(?:el |la )?(?:chat |conversacion )?actual)$/;

/** Cómo se nombra el chat en la tarjeta. */
export const nameOf = ({ chat, here }: Target) => (here ? "este chat" : `el chat «${chat.title}»`);

/** Un id corto (o completo), como los que se le dan al modelo. */
export const isRef = (text: string) => /^[0-9a-f]{8}(?:-|$)/i.test(text);

/** El chat que dijo el modelo: el de la conversación, o uno por su título o su id corto. */
export async function findChat(
  chats: Pick<ChatService, "listChats" | "listArchivedChats">,
  { userId, chatId }: ActionContext,
  ref: string | undefined,
): Promise<Target | Unresolved> {
  const [open, archived] = await Promise.all([
    chats.listChats(userId),
    chats.listArchivedChats(userId),
  ]);
  const all = [...open, ...archived].map((chat) => ({ chat, id: chat.id, name: chat.title }));
  const found = (chat: ChatSummary): Target => ({ chat, here: chat.id === chatId });

  if (!ref || THIS_CHAT.test(normalizeQuote(ref))) {
    const own = all.find((item) => item.id === chatId);
    return own ? found(own.chat) : invalid("este chat ya no existe.");
  }
  if (isRef(ref)) {
    const own = all.find((item) => item.id.startsWith(ref.toLowerCase()));
    if (own) return found(own.chat);
  }
  const { exact, partial } = byName(all, ref);
  const matches = exact.length > 0 ? exact : partial;
  if (matches.length === 1) return found(matches[0]!.chat);
  return invalid(
    matches.length === 0
      ? `no hay ningún chat que se llame «${safeName(ref)}». Pídele el nombre como aparece en su lista.`
      : `hay varios chats con ese nombre: ${listed(matches)}. Pregúntale cuál y pasa su id en chat.`,
  );
}
