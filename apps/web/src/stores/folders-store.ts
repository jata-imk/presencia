import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { FolderDto, UpdateFolderBody } from "@presencia/shared";
import { apiFetch } from "../lib/api.js";

// F6 PR8 — Sidebar (sección "Carpetas") y ModalMoveToFolder comparten esto.
// Mismo patrón chico que chats-store/cards-store.

interface FoldersState {
  folders: FolderDto[] | null;
  /**
   * F12.7: la última carga falló. El sidebar lo ignora (las carpetas ahí son
   * un extra), pero la pantalla de una carpeta no tiene nada que pintar sin
   * la lista: con esto ofrece «Reintentar» en vez de cargar para siempre.
   */
  loadFailed: boolean;
  refresh: () => Promise<void>;
  create: (name: string, icon?: string) => Promise<FolderDto>;
  /** F12.7: PATCH parcial (nombre, ícono, instrucciones, alcance de la memoria). */
  update: (id: string, patch: UpdateFolderBody) => Promise<FolderDto>;
  remove: (id: string) => Promise<void>;
}

export const useFoldersStore = create<FoldersState>()(
  devtools(
    (set, get) => ({
      folders: null,
      loadFailed: false,
      refresh: async () => {
        try {
          const rows = await apiFetch<FolderDto[]>("/api/folders");
          set({ folders: rows, loadFailed: false }, false, "folders/refresh");
        } catch {
          // Las carpetas del sidebar son un extra, no bloquean el chat si esto falla.
          set({ loadFailed: true }, false, "folders/refreshFailed");
        }
      },
      create: async (name, icon) => {
        const folder = await apiFetch<FolderDto>("/api/folders", {
          method: "POST",
          body: { name, icon },
        });
        set({ folders: [...(get().folders ?? []), folder] }, false, "folders/create");
        return folder;
      },
      update: async (id, patch) => {
        const updated = await apiFetch<FolderDto>(`/api/folders/${id}`, {
          method: "PATCH",
          body: patch,
        });
        set(
          (state) => ({
            folders: state.folders?.map((f) => (f.id === id ? updated : f)) ?? null,
          }),
          false,
          "folders/update",
        );
        return updated;
      },
      remove: async (id) => {
        await apiFetch<undefined>(`/api/folders/${id}`, { method: "DELETE" });
        set(
          (state) => ({ folders: state.folders?.filter((f) => f.id !== id) ?? null }),
          false,
          "folders/remove",
        );
      },
    }),
    { name: "folders", enabled: import.meta.env.DEV },
  ),
);
