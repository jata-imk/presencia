import { useEffect } from "react";
import type { ResponseStyleControl } from "../components/chat/ResponseStyleMenu.js";
import { useChatsStore } from "../stores/chats-store.js";
import { showToast } from "../stores/toast-store.js";

/**
 * El «Estilo de respuesta» de un chat (F12.9 PR4). Vive en la fila del chat, así que
 * uno que se cambió por Telegram o desde una tarjeta llega con el aviso en vivo.
 * `undefined` mientras no se sabe cuál tiene: ofrecer «Predeterminado» mentiría.
 */
export function useResponseStyle(chatId: string): ResponseStyleControl | undefined {
  const chats = useChatsStore((s) => s.chats);
  const archived = useChatsStore((s) => s.archivedChats);
  const refreshArchived = useChatsStore((s) => s.refreshArchived);
  const setResponseStyle = useChatsStore((s) => s.setResponseStyle);
  const chat =
    chats?.find((c) => c.id === chatId) ?? archived?.find((c) => c.id === chatId) ?? undefined;

  // Uno archivado se puede seguir usando, y su lista solo la pide su pantalla.
  const missing = chats !== null && !chat && archived === null;
  useEffect(() => {
    if (missing) void refreshArchived();
  }, [missing, refreshArchived]);

  if (!chat) return undefined;
  return {
    value: chat.responseStyle,
    onChange: (style) => {
      setResponseStyle(chatId, style).catch(() => {
        showToast({
          title: "No se pudo cambiar el estilo",
          description: "Inténtalo de nuevo en un rato.",
        });
      });
    },
  };
}
