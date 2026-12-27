import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  AssistantActionDto,
  AssistantActionsDto,
  ConfirmAssistantActionBody,
} from "@presencia/shared";
import { apiFetch } from "../lib/api.js";
import { showToast } from "./toast-store.js";

// Los cambios que el asistente propuso en el chat abierto (F12.9, ADR-033): cómo
// va cada uno hoy. La parte del mensaje solo sabe cómo nació la tarjeta.
//
// Lo que el cambio tocó (el nombre del chat, su carpeta) no se pide aquí: la API
// avisa por el stream y `chats-store.applyRemote` lo acomoda, igual que cuando el
// cambio se hizo desde otra pestaña.

interface AssistantActionsState {
  /** El chat que se está mirando: el que se revalida. */
  chatId: string | null;
  /**
   * El chat del que ya contestó el servidor. Antes, la tarjeta no enseña sus
   * botones: al recargar saldrían un momento en una que ya se hizo.
   */
  loadedChat: string | null;
  byId: Readonly<Record<string, AssistantActionDto>>;
  /** Con un clic en vuelo. */
  sending: Readonly<Record<string, true>>;
  load: (chatId: string) => Promise<void>;
  /** Vuelve a pedir las del chat abierto; con `chatId`, solo si es ese. */
  revalidate: (chatId?: string) => Promise<void>;
  /** «Hacerlo» o «Reintentar». `always`: además, no volver a preguntar. */
  confirm: (id: string, always: boolean) => Promise<void>;
  decline: (id: string) => Promise<void>;
  unload: (chatId: string) => void;
}

/** La última lectura pedida: la respuesta de una anterior ya no cuenta. */
let latest = 0;
/** Si la última todavía no contesta. */
let reading = false;

export const useAssistantActionsStore = create<AssistantActionsState>()(
  devtools(
    (set, get) => {
      const send = async (id: string, path: string, body?: ConfirmAssistantActionBody) => {
        if (get().sending[id]) return;
        set((s) => ({ sending: { ...s.sending, [id]: true } }));
        try {
          const action = await apiFetch<AssistantActionDto>(
            `/api/assistant-actions/${id}/${path}`,
            { method: "POST", body },
          );
          set((s) => ({ byId: { ...s.byId, [id]: action } }));
          // Una lectura que ya iba en camino pudo ver la acción antes de este clic:
          // se pide otra, que la reemplaza. Si es de otro chat, no le afecta.
          if (reading) void get().revalidate(action.chatId);
        } catch {
          // Repetir el clic es seguro: la API no hace dos veces la misma acción.
          showToast({ title: "No pudimos hacerlo. Inténtalo de nuevo." });
          void get().revalidate();
        } finally {
          set((s) => {
            const sending = { ...s.sending };
            delete sending[id];
            return { sending };
          });
        }
      };

      return {
        chatId: null,
        loadedChat: null,
        byId: {},
        sending: {},
        load: async (chatId) => {
          set({ chatId });
          const request = ++latest;
          reading = true;
          try {
            const { actions } = await apiFetch<AssistantActionsDto>(
              `/api/chats/${chatId}/assistant-actions`,
            );
            if (request !== latest) return;
            set({ byId: Object.fromEntries(actions.map((a) => [a.id, a])), loadedChat: chatId });
          } catch {
            // Sin lectura, los botones salen igual: la API contesta cómo va de verdad.
            if (request === latest) set({ loadedChat: chatId });
          } finally {
            if (request === latest) reading = false;
          }
        },
        revalidate: async (chatId) => {
          const open = get().chatId;
          if (open && (chatId === undefined || chatId === open)) await get().load(open);
        },
        confirm: (id, always) => send(id, "confirm", always ? { always } : {}),
        decline: (id) => send(id, "decline"),
        unload: (chatId) => {
          if (get().chatId === chatId) set({ chatId: null });
        },
      };
    },
    { name: "assistant-actions", enabled: import.meta.env.DEV },
  ),
);
