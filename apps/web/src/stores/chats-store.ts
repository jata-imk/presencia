import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { ChatShareDto, ChatSummary, CreateChatBody, ResponseStyle } from "@presencia/shared";
import { apiFetch } from "../lib/api.js";
import { deleteShare, saveShare } from "../lib/chat-shares.js";
import { forgetImagesConfig } from "../lib/use-images-config.js";
import { useFoldersStore } from "./folders-store.js";

// FolderDto.chatCount cuenta los chats NO archivados de cada carpeta
// (ver el invariante en shared/folders.ts). Ese número se calcula en el
// servidor, así que cualquier mutación que cambie la membresía o el
// archivado tiene que pedirlo de nuevo — si no, el badge dice 0 al lado de
// una lista de 1 hasta la próxima recarga completa.
function refreshFolderCounts(): void {
  void useFoldersStore.getState().refresh();
}

// Mismo orden que devuelve GET /chats (chat.repository.ts listChats):
// fijados primero por pinned_at desc, después por actividad. Se replica al
// mutar en local para no dejar la lista en un orden que el servidor nunca
// devolvería hasta el próximo refresh.
function sortLikeServer(rows: ChatSummary[]): ChatSummary[] {
  return [...rows].sort((a, b) => {
    if (a.pinnedAt !== b.pinnedAt) {
      if (a.pinnedAt === null) return 1;
      if (b.pinnedAt === null) return -1;
      return b.pinnedAt.localeCompare(a.pinnedAt);
    }
    return (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt);
  });
}

// F6 PR5: la lista de chats la consumen dos lugares que antes no compartían
// estado — el Sidebar del shell (recientes) y la pantalla de nuevo chat
// (routes/chats.tsx, que ya no es una lista cruda). Mismo patrón chico y
// enfocado que cards-store/schedule-drawer-store/toast-store (F6 PR4): un
// store por responsabilidad, no uno grande.
//
// F6 PR8: archivar/mover/eliminar. GET /api/chats ya excluye archivados del
// lado del servidor (chat.repository.ts listChats) — archivar/eliminar acá
// solo tienen que sacar la fila de `chats`, no volver a pedir la lista
// completa. Archivados viven en su propio array (`archivedChats`), cargado
// aparte por ArchivedView — nunca se mezclan (mismo criterio que el mockup:
// ArchivedView es una pantalla distinta, no un filtro de Recientes).

/**
 * Los chats que esta pestaña borró. Un aviso en vivo que ya venía en camino
 * (su título automático, el final de un turno) no los revive en Recientes
 * como fantasma (F11: los avisos de chats desconocidos ahora suman el chat).
 */
const deletedHere = new Set<string>();

/**
 * F12.7: un chat que cambió de carpeta en otra pestaña puede tener otra voz, y
 * con ella otro estilo de imagen: la card lo manda al generar, así que el
 * guardado dibujaría (y cobraría) en el de antes.
 */
function forgetStyleIfMoved(before: ChatSummary[] | null, after: ChatSummary[]): void {
  if (!before) return;
  const folderOf = new Map(before.map((c) => [c.id, c.folderId]));
  if (after.some((c) => folderOf.has(c.id) && folderOf.get(c.id) !== c.folderId)) {
    forgetImagesConfig();
  }
}

/**
 * El último cambio de estilo de cada chat que va en camino. El siguiente mensaje lo
 * espera (lib/chat-transport.ts): el servidor lee el estilo de la fila del chat, y
 * uno mandado en seguida saldría con el de antes. Nunca se rechaza.
 */
const savingStyle = new Map<string, Promise<void>>();
/**
 * El estilo que tiene el servidor mientras hay cambios en camino: a ese se vuelve si
 * fallan. La lista no sirve, porque ya enseña el que todavía no se guarda.
 */
const savedStyle = new Map<string, ResponseStyle | null>();
export const responseStyleSaved = (chatId: string): Promise<void> =>
  savingStyle.get(chatId) ?? Promise.resolve();

interface ChatsState {
  chats: ChatSummary[] | null;
  archivedChats: ChatSummary[] | null;
  error: string | null;
  /** Devuelve lo que mandó el servidor, o `null` si falló (no lanza). */
  refresh: () => Promise<ChatSummary[] | null>;
  /** Igual que `refresh`, con los archivados. */
  refreshArchived: () => Promise<ChatSummary[] | null>;
  /** F12.7: con `folderId`, el chat nace dentro de la carpeta y usa su contexto. */
  create: (body?: CreateChatBody) => Promise<ChatSummary>;
  /**
   * F12.9 PR4: el estilo se ve elegido de inmediato, y vuelve al de antes si no se
   * pudo guardar (lanza, para que quien llama lo diga).
   */
  setResponseStyle: (id: string, style: ResponseStyle | null) => Promise<void>;
  rename: (id: string, title: string) => Promise<ChatSummary>;
  moveToFolder: (id: string, folderId: string | null) => Promise<ChatSummary>;
  setPinned: (id: string, pinned: boolean) => Promise<ChatSummary>;
  archive: (id: string) => Promise<void>;
  unarchive: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /**
   * F12.9 PR7: crea o actualiza el enlace público, con la huella de lo que se
   * revisó. Lanza un 409 si el chat cambió mientras tanto.
   */
  share: (id: string, fingerprint: string) => Promise<ChatShareDto>;
  stopSharing: (id: string) => Promise<void>;
  /**
   * F10.8: un chat cuyo título cambió en el servidor (el automático, o un
   * renombre en otra pestaña) y llegó por el stream de eventos. Es la fila
   * completa, así que se acomoda según `archivedAt`: si se archivó en otra
   * pestaña, sale de Recientes. F12.9: si cambió de carpeta o de archivado, las
   * carpetas se vuelven a pedir (su conteo, o la que acaba de nacer).
   */
  applyRemote: (chat: ChatSummary) => void;
  /**
   * F11: el último mensaje guardado de cada chat, según el evento en vivo
   * (`lastMessageId`). Aparte de las listas y para cualquier chat, esté o no
   * en ellas (uno archivado abierto por URL, o con el sidebar sin cargar): la
   * pestaña que lo tiene abierto lo compara con sus mensajes.
   */
  lastMessageIdByChat: Readonly<Record<string, string>>;
}

/** Si el chat tiene un enlace público, esté en Recientes o archivado. */
export const isShared = (
  { chats, archivedChats }: Pick<ChatsState, "chats" | "archivedChats">,
  id: string,
): boolean =>
  [...(chats ?? []), ...(archivedChats ?? [])].find((c) => c.id === id)?.shared ?? false;

const withShared = (rows: ChatSummary[] | null, id: string, shared: boolean) =>
  rows?.map((c) => (c.id === id ? { ...c, shared } : c)) ?? null;

export const useChatsStore = create<ChatsState>()(
  devtools(
    (set, get) => ({
      chats: null,
      archivedChats: null,
      error: null,
      lastMessageIdByChat: {},
      applyRemote: (chat) => {
        forgetStyleIfMoved([...(get().chats ?? []), ...(get().archivedChats ?? [])], [chat]);
        const before = [...(get().chats ?? []), ...(get().archivedChats ?? [])].find(
          (c) => c.id === chat.id,
        );
        const moved = before
          ? before.folderId !== chat.folderId ||
            (chat.folderId !== null && (before.archivedAt === null) !== (chat.archivedAt === null))
          : // Uno que la lista todavía no tiene, o uno archivado que no conoce.
            get().chats !== null && chat.folderId !== null && !deletedHere.has(chat.id);
        if (moved) refreshFolderCounts();
        const lastMessageId = chat.lastMessageId;
        if (lastMessageId) {
          set(
            (state) => ({
              lastMessageIdByChat: { ...state.lastMessageIdByChat, [chat.id]: lastMessageId },
            }),
            false,
            "chats/lastMessageId",
          );
        }
        set(
          (state) => {
            const known =
              (state.chats?.some((c) => c.id === chat.id) ?? false) ||
              (state.archivedChats?.some((c) => c.id === chat.id) ?? false);
            const archived = chat.archivedAt !== null;
            // F11: un chat que esta pestaña no conoce nació en otro lado (un
            // tema de Telegram, otra pestaña): entra a Recientes en vivo. Uno
            // archivado que no conoce se queda fuera, como antes: su lista se
            // pide al abrirla.
            if (!known) {
              if (archived || !state.chats || deletedHere.has(chat.id)) return {};
              return { chats: sortLikeServer([chat, ...state.chats]) };
            }
            const without = (rows: ChatSummary[] | null) =>
              rows?.filter((c) => c.id !== chat.id) ?? null;
            return {
              chats: archived
                ? without(state.chats)
                : state.chats && sortLikeServer([chat, ...(without(state.chats) ?? [])]),
              archivedChats: archived
                ? state.archivedChats && [chat, ...(without(state.archivedChats) ?? [])]
                : without(state.archivedChats),
            };
          },
          false,
          "chats/applyRemote",
        );
      },
      refresh: async () => {
        try {
          const rows = await apiFetch<ChatSummary[]>("/api/chats");
          forgetStyleIfMoved(get().chats, rows);
          set({ chats: rows, error: null }, false, "chats/refresh");
          return rows;
        } catch {
          set({ error: "No se pudieron cargar tus chats." }, false, "chats/refresh");
          return null;
        }
      },
      refreshArchived: async () => {
        try {
          const rows = await apiFetch<ChatSummary[]>("/api/chats/archived");
          set({ archivedChats: rows, error: null }, false, "chats/refreshArchived");
          return rows;
        } catch {
          set(
            { error: "No se pudieron cargar tus chats archivados." },
            false,
            "chats/refreshArchived",
          );
          return null;
        }
      },
      create: async (body = {}) => {
        const chat = await apiFetch<ChatSummary>("/api/chats", {
          method: "POST",
          body,
        });
        // Sin duplicar: el aviso en vivo de este mismo chat pudo llegar antes.
        set(
          { chats: [chat, ...(get().chats ?? []).filter((c) => c.id !== chat.id)] },
          false,
          "chats/create",
        );
        if (body.folderId) refreshFolderCounts();
        return chat;
      },
      setResponseStyle: async (id, style) => {
        const paint = (responseStyle: ResponseStyle | null) => {
          const patch = (rows: ChatSummary[] | null) =>
            rows?.map((c) => (c.id === id ? { ...c, responseStyle } : c)) ?? null;
          set(
            (state) => ({ chats: patch(state.chats), archivedChats: patch(state.archivedChats) }),
            false,
            "chats/setResponseStyle",
          );
        };
        const { chats, archivedChats } = get();
        if (!savingStyle.has(id)) {
          const chat = [...(chats ?? []), ...(archivedChats ?? [])].find((c) => c.id === id);
          savedStyle.set(id, chat?.responseStyle ?? null);
        }
        paint(style);
        // De uno en uno: dos cambios seguidos llegan en el orden en que se eligieron.
        const request = responseStyleSaved(id).then(() =>
          apiFetch<ChatSummary>(`/api/chats/${id}/response-style`, {
            method: "PATCH",
            body: { responseStyle: style },
          }),
        );
        const saved = request.then(
          () => void savedStyle.set(id, style),
          () => undefined,
        );
        savingStyle.set(id, saved);
        try {
          await request;
        } finally {
          await saved;
          // Si ya eligió otro, ese manda. También al salir bien: una fila leída antes
          // de guardar (un aviso en vivo, un refresh) pudo pintar el de antes.
          if (savingStyle.get(id) === saved) {
            paint(savedStyle.get(id) ?? null);
            savingStyle.delete(id);
            savedStyle.delete(id);
          }
        }
      },
      rename: async (id, title) => {
        const updated = await apiFetch<ChatSummary>(`/api/chats/${id}`, {
          method: "PATCH",
          body: { title },
        });
        set(
          (state) => ({
            chats: state.chats?.map((c) => (c.id === id ? updated : c)) ?? null,
          }),
          false,
          "chats/rename",
        );
        return updated;
      },
      moveToFolder: async (id, folderId) => {
        const updated = await apiFetch<ChatSummary>(`/api/chats/${id}/folder`, {
          method: "PATCH",
          body: { folderId },
        });
        set(
          (state) => ({
            chats: state.chats?.map((c) => (c.id === id ? updated : c)) ?? null,
          }),
          false,
          "chats/moveToFolder",
        );
        refreshFolderCounts();
        // F12.7: la carpeta puede tener su voz, y con ella otro estilo.
        forgetImagesConfig();
        return updated;
      },
      setPinned: async (id, pinned) => {
        const updated = await apiFetch<ChatSummary>(
          `/api/chats/${id}/${pinned ? "pin" : "unpin"}`,
          {
            method: "POST",
          },
        );
        set(
          (state) => ({
            chats: state.chats
              ? sortLikeServer(state.chats.map((c) => (c.id === id ? updated : c)))
              : null,
          }),
          false,
          "chats/setPinned",
        );
        return updated;
      },
      archive: async (id) => {
        const updated = await apiFetch<ChatSummary>(`/api/chats/${id}/archive`, {
          method: "POST",
        });
        // Si los archivados ya se habían pedido, entra ahí: abierto, un chat que no
        // está en ninguna lista se queda sin su estilo de respuesta.
        set(
          (state) => ({
            chats: state.chats?.filter((c) => c.id !== id) ?? null,
            archivedChats: state.archivedChats && [
              updated,
              ...state.archivedChats.filter((c) => c.id !== id),
            ],
          }),
          false,
          "chats/archive",
        );
        refreshFolderCounts();
      },
      unarchive: async (id) => {
        // El mirror de archive() no basta: archive() solo saca de `chats`
        // porque archivedChats se carga aparte, pero unarchive() necesita
        // meterlo de vuelta en `chats` (code review 2026-08-20) — sin esto, un
        // chat recién desarchivado desaparecía de Recientes hasta un refresh
        // que nada dispara (Sidebar solo llama refresh() una vez, al montar).
        const updated = await apiFetch<ChatSummary>(`/api/chats/${id}/unarchive`, {
          method: "POST",
        });
        set(
          (state) => ({
            archivedChats: state.archivedChats?.filter((c) => c.id !== id) ?? null,
            chats: sortLikeServer([updated, ...(state.chats ?? [])]),
          }),
          false,
          "chats/unarchive",
        );
        refreshFolderCounts();
      },
      remove: async (id) => {
        await apiFetch<undefined>(`/api/chats/${id}`, { method: "DELETE" });
        deletedHere.add(id);
        set(
          (state) => ({
            chats: state.chats?.filter((c) => c.id !== id) ?? null,
            archivedChats: state.archivedChats?.filter((c) => c.id !== id) ?? null,
          }),
          false,
          "chats/remove",
        );
        refreshFolderCounts();
      },
      share: async (id, fingerprint) => {
        const link = await saveShare(id, fingerprint);
        set(
          (state) => ({
            chats: withShared(state.chats, id, true),
            archivedChats: withShared(state.archivedChats, id, true),
          }),
          false,
          "chats/share",
        );
        return link;
      },
      stopSharing: async (id) => {
        await deleteShare(id);
        set(
          (state) => ({
            chats: withShared(state.chats, id, false),
            archivedChats: withShared(state.archivedChats, id, false),
          }),
          false,
          "chats/stopSharing",
        );
      },
    }),
    { name: "chats", enabled: import.meta.env.DEV },
  ),
);
