import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { FolderDeleteMemory, FolderDto, UpdateFolderBody } from "@presencia/shared";
import { apiFetch } from "../lib/api.js";
import { forgetImagesConfig } from "../lib/use-images-config.js";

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
  /** `memory` (F12.7): qué hacer con la memoria de una carpeta aislada. */
  remove: (id: string, memory?: FolderDeleteMemory) => Promise<void>;
  /** F12.7: «Voz propia de esta carpeta» (idempotente) y volver a la del creator. */
  createVoice: (id: string) => Promise<FolderDto>;
  removeVoice: (id: string) => Promise<FolderDto>;
  /**
   * Cuántas veces se guardó cada voz de carpeta en esta pestaña. El resumen de
   * la carpeta lo mira para volver a leer: al salir del editor, lo último que
   * se escribió todavía viaja, y su GET llegaba antes que ese PATCH.
   */
  voiceEdits: Readonly<Record<string, number>>;
  voiceEdited: (voiceId: string) => void;
  /**
   * F12.7 PR5b: cuántos archivos tiene una carpeta, según la lista que se
   * acaba de leer o cambiar. Sin esto, el banner de sus chats seguiría con el
   * conteo de cuando cargó el sidebar.
   */
  setFileCount: (id: string, count: number) => void;
}

/**
 * Lo que cambió una petición, en la carpeta de la lista. Solo esos campos, no la
 * fila entera: las instrucciones se autoguardan y el interruptor de la memoria
 * va por su lado, así que dos respuestas se pueden cruzar, y la que llega al
 * final regresaba lo que guardó la otra (revisión del PR4 de F12.7).
 */
const mergeFolder =
  (updated: FolderDto, changed: readonly (keyof FolderDto)[]) => (state: FoldersState) => {
    const fields = Object.fromEntries(changed.map((key) => [key, updated[key]]));
    return {
      folders: state.folders?.map((f) => (f.id === updated.id ? { ...f, ...fields } : f)) ?? null,
    };
  };

export const useFoldersStore = create<FoldersState>()(
  devtools(
    (set, get) => ({
      folders: null,
      loadFailed: false,
      voiceEdits: {},
      voiceEdited: (voiceId) => {
        set(
          (state) => ({
            voiceEdits: { ...state.voiceEdits, [voiceId]: (state.voiceEdits[voiceId] ?? 0) + 1 },
          }),
          false,
          "folders/voiceEdited",
        );
      },
      setFileCount: (id, count) => {
        const folder = get().folders?.find((f) => f.id === id);
        if (!folder || folder.fileCount === count) return;
        set(mergeFolder({ ...folder, fileCount: count }, ["fileCount"]), false, "folders/files");
      },
      refresh: async () => {
        try {
          const rows = await apiFetch<FolderDto[]>("/api/folders");
          // Una voz creada o quitada en otra pestaña cambia el estilo de sus chats.
          const voiceOf = new Map(rows.map((f) => [f.id, f.brandVoiceId]));
          if (get().folders?.some((f) => f.brandVoiceId !== (voiceOf.get(f.id) ?? null))) {
            forgetImagesConfig();
          }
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
          mergeFolder(updated, Object.keys(patch) as (keyof UpdateFolderBody)[]),
          false,
          "folders/update",
        );
        return updated;
      },
      remove: async (id, memory) => {
        const query = memory ? `?memory=${memory}` : "";
        await apiFetch<undefined>(`/api/folders/${id}${query}`, { method: "DELETE" });
        set(
          (state) => ({ folders: state.folders?.filter((f) => f.id !== id) ?? null }),
          false,
          "folders/remove",
        );
        // Sus chats vuelven a la Voz de marca, y con ella a su estilo.
        forgetImagesConfig();
      },
      createVoice: async (id) => {
        const updated = await apiFetch<FolderDto>(`/api/folders/${id}/voz`, { method: "POST" });
        set(mergeFolder(updated, ["brandVoiceId"]), false, "folders/createVoice");
        forgetImagesConfig();
        return updated;
      },
      removeVoice: async (id) => {
        const updated = await apiFetch<FolderDto>(`/api/folders/${id}/voz`, { method: "DELETE" });
        set(mergeFolder(updated, ["brandVoiceId"]), false, "folders/removeVoice");
        forgetImagesConfig();
        return updated;
      },
    }),
    { name: "folders", enabled: import.meta.env.DEV },
  ),
);
