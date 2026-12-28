import type { ChatTurnDto } from "@presencia/shared";
import { apiFetch } from "./api.js";
import type { ChatUIMessage } from "./chat-types.js";

/**
 * La conversación como la guardó el servidor. La carga del chat la usa al
 * entrar, y desde F10.9 también el regenerar o editar que la API rechaza: el
 * SDK ya había cambiado la lista en pantalla antes de mandar, y el servidor
 * conservó la original.
 */
export function fetchChatMessages(chatId: string): Promise<ChatUIMessage[]> {
  return apiFetch<ChatUIMessage[]>(`/api/chats/${chatId}/messages`);
}

/** Si el servidor está contestando en este chat (F12.9 PR5): Telegram, o uno que abrió el asistente. */
export async function isAnswering(chatId: string): Promise<boolean> {
  return (await apiFetch<ChatTurnDto>(`/api/chats/${chatId}/turn`)).running;
}

/**
 * Lo que hace falta para abrir el chat. Si termina en un mensaje del creator, falta
 * saber si le están contestando o si se quedó sin respuesta: los demás no lo preguntan.
 */
export async function openChat(
  chatId: string,
): Promise<{ messages: ChatUIMessage[]; answering: boolean }> {
  const messages = await fetchChatMessages(chatId);
  if (messages.at(-1)?.role !== "user") return { messages, answering: false };
  const answering = await isAnswering(chatId).catch(() => false);
  // Pudo terminar entre las dos lecturas: su respuesta ya está guardada.
  return { messages: answering ? messages : await fetchChatMessages(chatId), answering };
}
