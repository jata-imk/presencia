import {
  attachmentIdFromUrl,
  sharedChatPath,
  type ChatShareDto,
  type ChatSharePreviewDto,
  type SharedChatContent,
  type SharedPart,
} from "@presencia/shared";
import { apiFetch } from "./api.js";

// El enlace público de un chat (F12.9 PR7, ADR-034), del lado de su dueño.

const shareRoute = (chatId: string) => `/api/chats/${chatId}/share`;

export const fetchShare = (chatId: string, signal?: AbortSignal) =>
  apiFetch<{ share: ChatShareDto | null }>(shareRoute(chatId), { signal });

export const fetchSharePreview = (chatId: string, signal?: AbortSignal) =>
  apiFetch<ChatSharePreviewDto>(`${shareRoute(chatId)}/preview`, { signal });

export const saveShare = (chatId: string, fingerprint: string) =>
  apiFetch<ChatShareDto>(shareRoute(chatId), { method: "PUT", body: { fingerprint } });

export const deleteShare = (chatId: string) =>
  apiFetch<undefined>(shareRoute(chatId), { method: "DELETE" });

export const fetchShares = (signal?: AbortSignal) =>
  apiFetch<{ shares: ChatShareDto[] }>("/api/chat-shares", { signal });

/** El enlace completo, como se pega en un mensaje. */
export const shareLink = (token: string): string =>
  `${window.location.origin}${sharedChatPath(token)}`;

type SharedFile = Extract<SharedPart, { type: "file" }>;

/** Los adjuntos que salen, sin repetir. */
export function sharedFiles(content: SharedChatContent): SharedFile[] {
  const files = content.messages.flatMap((message) =>
    message.parts.filter((part): part is SharedFile => part.type === "file"),
  );
  return [...new Map(files.map((file) => [file.id, file])).values()];
}

/**
 * De dónde se lee el texto de un documento. Un adjunto del creator tiene su
 * ruta; en la página pública no la hay, y se lee el archivo.
 */
export function attachmentTextUrl(url: string): string | null {
  const id = attachmentIdFromUrl(url);
  return id ? `/api/attachments/${id}/text` : null;
}
