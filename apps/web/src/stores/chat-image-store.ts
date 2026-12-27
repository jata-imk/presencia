import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { LibraryGenerationDto } from "@presencia/shared";
import { ApiError } from "../lib/api.js";
import {
  pickNewer,
  type ImageBlockOutcome,
  type ImageBlockValues,
} from "../lib/chat-image/block.js";
import { cuotaAgotadaDe } from "../lib/cuota-agotada.js";
import { chooseChatImage, fetchChatImages, requestChatImage } from "../lib/library/library-api.js";
import { showToast } from "./toast-store.js";

// La imagen que el asistente propone en el chat (F12 PR11a-2): cómo va la
// generación de cada propuesta, por su `proposalId` (el `requestId` del
// servidor). Un store y no estado del bloque: la imagen avisa por el stream
// (`LiveCards`) aunque el bloque no esté montado, y dos bloques de la misma
// propuesta (dos pestañas no, pero sí un re-render) leen lo mismo.
//
// Separado de `library-generation-store` a propósito: aquel sigue UNA suelta
// de Biblioteca; aquí van varias a la vez, una por propuesta (PR 11a-1).
//
// Post-F12 PR3: una propuesta tiene varias generaciones (versiones). `byBatch`
// las guarda todas y el bloque las cruza (`imageBlockState`); `byRequest`
// sigue siendo el último intento de cada una.

interface ChatImageState {
  /** El chat cuyas imágenes se cargaron (el abierto): el que se revalida. */
  chatId: string | null;
  /** El último intento por propuesta. */
  byRequest: Record<string, LibraryGenerationDto>;
  /** Post-F12 PR3: todas las generaciones de cada propuesta, por lote. */
  byBatch: Record<string, Record<string, LibraryGenerationDto>>;
  /** Lo que contestó el servidor al pedirla, si no fue una generación. */
  outcome: Record<string, ImageBlockOutcome>;
  /** Propuestas con el POST en vuelo (el botón se deshabilita). */
  sending: Record<string, true>;
  /** GET del chat: al abrirlo, al terminar el turno y al reconectar. */
  load: (chatId: string) => Promise<void>;
  /**
   * "Generar", "Reintentar" o con otro generador (`generator`, su id; sin él,
   * el predeterminado). Con `newVersion`, «Otra versión» o «Con otro generador» con la
   * imagen lista: el servidor dibuja otra en vez de contestar la que salió.
   * `withReference`: la propuesta parte de otra imagen. Cuál, lo sabe el
   * servidor; esto solo evita que la dibuje de cero si aún no la encuentra.
   * Nunca lanza: lo que salga mal queda en `outcome` o en un toast.
   */
  generate: (
    chatId: string,
    requestId: string,
    values: ImageBlockValues,
    generator?: string,
    newVersion?: boolean,
    withReference?: boolean,
  ) => Promise<void>;
  /**
   * Post-F12 PR3: tocar una versión en la tira. Se ve elegida al instante; si
   * la API la rechaza, vuelve la de antes y sale un toast.
   */
  choose: (chatId: string, generation: LibraryGenerationDto) => Promise<void>;
  /** Un aviso `image-batch` del stream (solo los del chat). */
  apply: (dto: LibraryGenerationDto) => void;
  /** Vuelve a pedir el chat cargado, si hay. */
  revalidate: () => Promise<void>;
  /** Se salió del chat: revalidar ya no lo pide. */
  unload: (chatId: string) => void;
}

const INITIAL = {
  chatId: null,
  byRequest: {},
  byBatch: {},
  outcome: {},
  sending: {},
} satisfies Pick<ChatImageState, "chatId" | "byRequest" | "byBatch" | "outcome" | "sending">;

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const rest = { ...record };
  delete rest[key];
  return rest;
}

export const useChatImageStore = create<ChatImageState>()(
  devtools(
    (set, get) => {
      /** Guarda la generación entre las de su propuesta (la del mismo lote, si gana). */
      const keepBatch = (dto: LibraryGenerationDto) => {
        const key = dto.requestId!;
        const batches = get().byBatch[key] ?? {};
        const current = batches[dto.batchId];
        const next = pickNewer(current, dto);
        if (next === current) return;
        set((s) => ({
          byBatch: { ...s.byBatch, [key]: { ...s.byBatch[key], [dto.batchId]: next } },
        }));
      };

      const receive = (dto: LibraryGenerationDto) => {
        if (dto.origin !== "chat" || !dto.requestId) return;
        keepBatch(dto);
        const key = dto.requestId;
        const current = get().byRequest[key];
        const next = pickNewer(current, dto);
        if (next === current) return;
        // Lo que contestó el servidor al pedirla (un 409) ya no es cierto si
        // la propuesta cambió: "acaba de terminar" y ahí está la imagen. Y si
        // una dejó de generarse, ya no hay 3 en vuelo: el aviso del tope, que
        // vive en la llave de OTRA propuesta, tampoco (review de #247).
        const libera = current?.status === "generating" && next.status !== "generating";
        set((s) => ({
          byRequest: { ...s.byRequest, [key]: next },
          outcome: libera
            ? Object.fromEntries(
                Object.entries(without(s.outcome, key)).filter(([, o]) => o.kind !== "conflict"),
              )
            : without(s.outcome, key),
        }));
      };

      /** El GET del chat, sin tocar cuál es el chat abierto. */
      const fetchInto = async (chatId: string) => {
        try {
          const { generations } = await fetchChatImages(chatId);
          // Una versión borrada de Biblioteca ya no viene en el GET (ni avisa
          // por el stream): de cada propuesta que trae, se quitan las
          // versiones que dejó de traer. Lo que llegó por el stream después
          // del intento más nuevo del GET se queda (pudo llegar mientras).
          const fresh = new Map<string, number>();
          for (const g of generations) {
            if (!g.requestId) continue;
            fresh.set(
              g.requestId,
              Math.max(fresh.get(g.requestId) ?? -Infinity, Date.parse(g.createdAt)),
            );
          }
          const kept = new Set(generations.map((g) => g.batchId));
          set((s) => {
            const byBatch = { ...s.byBatch };
            for (const [requestId, newest] of fresh) {
              const batches = byBatch[requestId];
              if (!batches) continue;
              byBatch[requestId] = Object.fromEntries(
                Object.entries(batches).filter(
                  ([batchId, g]) => kept.has(batchId) || Date.parse(g.createdAt) > newest,
                ),
              );
            }
            return { byBatch };
          });
          // Sin contador de lecturas viejas: `pickNewer` ya decide entre lo
          // que trae un GET lento y lo que llegó mientras por el stream.
          generations.forEach(receive);
        } catch {
          // Silencioso: el siguiente aviso o la siguiente reconexión lo corrige.
        }
      };

      // Abrir el chat, terminar un turno o volver a la pestaña limpia los
      // avisos de cuota: sin cuota pudo dejar de serlo (subió de plan,
      // renovó), y el bloque sin cuota no tiene botón con qué volver a
      // intentar. Los demás ("ya tienes 3 generándose", "acaba de terminar")
      // se quedan en el mismo chat: antes se borraban al terminar cada turno,
      // casi al instante (review del PR 14).
      const load = async (chatId: string) => {
        set((s) => {
          if (s.chatId !== chatId) return { chatId, outcome: {} };
          const keep = Object.entries(s.outcome).filter(([, o]) => o.kind !== "quota");
          return keep.length === Object.keys(s.outcome).length
            ? { chatId }
            : { chatId, outcome: Object.fromEntries(keep) };
        });
        await fetchInto(chatId);
      };

      return {
        ...INITIAL,
        load,

        generate: async (
          chatId,
          requestId,
          values,
          generator,
          newVersion = false,
          withReference = false,
        ) => {
          if (get().sending[requestId]) return;
          // El intento que el bloque mostraba al clic (para el aviso del 409, abajo).
          const shownBatch = get().byRequest[requestId]?.batchId;
          set((s) => ({
            sending: { ...s.sending, [requestId]: true },
            outcome: without(s.outcome, requestId),
          }));
          try {
            receive(
              await requestChatImage(chatId, {
                requestId,
                ...values,
                ...(generator ? { generator } : {}),
                ...(newVersion ? { newVersion: true } : {}),
                ...(withReference ? { withReference: true } : {}),
              }),
            );
          } catch (error) {
            const quota = cuotaAgotadaDe(error);
            if (quota) {
              set((s) => ({ outcome: { ...s.outcome, [requestId]: { kind: "quota", quota } } }));
            } else if (error instanceof ApiError && error.status === 410) {
              set((s) => ({
                outcome: { ...s.outcome, [requestId]: { kind: "gone", message: error.message } },
              }));
            } else if (error instanceof ApiError && error.status === 409) {
              set((s) => ({
                outcome: {
                  ...s.outcome,
                  [requestId]: { kind: "conflict", message: error.message },
                },
              }));
              // "Acaba de terminar" o el tope: lo que el servidor sabe y aquí
              // no. Sin `load`: el creator pudo irse ya de este chat. Si el
              // stream ya la había dado por terminada, el GET no cambia nada y
              // el aviso quedaría junto a la imagen: se quita aquí. Con
              // «Otra versión» (`newVersion`), solo si llegó otro intento que
              // el del clic: el tope deja la misma lista, y el aviso se
              // borraba al instante (review del PR3 post-F12).
              void fetchInto(chatId).then(() => {
                const latest = get().byRequest[requestId];
                if (
                  latest &&
                  latest.status !== "generating" &&
                  (!newVersion || latest.batchId !== shownBatch)
                ) {
                  set((s) => ({ outcome: without(s.outcome, requestId) }));
                }
              });
            } else {
              showToast({ title: "No pudimos pedir tu imagen. Inténtalo de nuevo." });
            }
          } finally {
            set((s) => ({ sending: without(s.sending, requestId) }));
          }
        },

        choose: async (chatId, generation) => {
          const requestId = generation.requestId;
          if (!requestId) return;
          const before = get().byBatch[requestId]?.[generation.batchId];
          if (before) {
            set((s) => ({
              byBatch: {
                ...s.byBatch,
                [requestId]: {
                  ...s.byBatch[requestId],
                  [generation.batchId]: { ...before, chosenAt: new Date().toISOString() },
                },
              },
            }));
          }
          try {
            // Lo que contesta el servidor reemplaza al optimista tal cual, sin
            // `pickNewer`: el `chosenAt` optimista es del reloj del navegador,
            // y uno adelantado le ganaba al del servidor para siempre (una
            // versión nueva ya no quedaba elegida en esta pestaña). Review del
            // PR3 post-F12.
            const chosen = await chooseChatImage(chatId, generation.id);
            set((s) => ({
              byBatch: {
                ...s.byBatch,
                [requestId]: { ...s.byBatch[requestId], [chosen.batchId]: chosen },
              },
            }));
          } catch {
            if (before) {
              set((s) => ({
                byBatch: {
                  ...s.byBatch,
                  [requestId]: { ...s.byBatch[requestId], [generation.batchId]: before },
                },
              }));
            }
            showToast({ title: "No pudimos elegir esa versión. Inténtalo de nuevo." });
            // Si fue un 404 (la borró de Biblioteca), el GET la quita de la tira.
            void fetchInto(chatId);
          }
        },

        apply: receive,

        revalidate: () => {
          const { chatId } = get();
          return chatId ? load(chatId) : Promise.resolve();
        },

        unload: (chatId) => {
          if (get().chatId === chatId) set({ chatId: null });
        },
      };
    },
    { name: "chat-image-store", enabled: import.meta.env.DEV },
  ),
);

/** Para Storybook y tests: vuelve al estado inicial. */
export function resetChatImageStore(): void {
  useChatImageStore.setState(INITIAL);
}
