import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { GenerateLibraryImageBody, LibraryGenerationDto } from "@presencia/shared";
import {
  afterLoad,
  nextGenerationState,
  type GenerationSnapshot,
  type LibraryGenerationArrival,
} from "../lib/library/generation.js";
import {
  fetchCurrentLibraryGeneration,
  requestLibraryGeneration,
} from "../lib/library/library-api.js";
import { showToast } from "./toast-store.js";

// "Generar imagen" en Biblioteca (F12 PR10b). Un store y no estado de la
// pantalla: el stream (`LiveCards`) vive en todo el shell, y la imagen llega
// aunque el creator ya se haya ido a otra sección. Ahí avisa con un toast.
// La regla de qué lote se aplica vive en lib/library/generation.ts.

interface LibraryGenerationState extends GenerationSnapshot {
  modalOpen: boolean;
  /** Pregunta por la que va en vuelo: al cargar, al reconectar y en `resync`. */
  load: () => Promise<void>;
  /** Pide una. Si ya iba otra, el servidor contesta esa y se sigue esa. Lanza ApiError. */
  start: (body: GenerateLibraryImageBody) => Promise<LibraryGenerationDto>;
  /** Un aviso `image-batch` del stream. */
  apply: (dto: LibraryGenerationDto) => void;
  openModal: () => void;
  closeModal: () => void;
}

const INITIAL: GenerationSnapshot & { modalOpen: boolean } = {
  current: null,
  lastDone: null,
  doneSeq: 0,
  modalOpen: false,
};

/**
 * Sube con cada cambio que llega por otro camino (el POST, el stream). Una
 * lectura de `GET current` que salió antes trae el estado viejo y no debe
 * pisarlo: diría "ninguna en vuelo" de una que acaba de nacer.
 */
let generation = 0;

/**
 * Con el modal cerrado nadie ve cómo terminó: un toast lo dice. Con "Ver"
 * solo si el creator no está ya en Biblioteca.
 */
function announce(dto: LibraryGenerationDto): void {
  if (dto.status === "done") {
    const away = !window.location.pathname.startsWith("/biblioteca");
    showToast({
      title: "Tu imagen ya está en tu Biblioteca",
      tone: "success",
      ...(away ? { link: { label: "Ver", href: "/biblioteca" } } : {}),
    });
  } else if (dto.status === "failed") {
    showToast({ title: "No pudimos generar tu imagen. No se cobró." });
  } else if (dto.status === "blocked") {
    showToast({
      title: "No pudimos generar esa imagen",
      description:
        "Suele pasar con personajes conocidos, personas reales o contenido sensible: descríbela sin eso. No se cobró.",
    });
  }
}

export const useLibraryGenerationStore = create<LibraryGenerationState>()(
  devtools(
    (set, get) => {
      /** Aplica un aviso del lote; con el modal cerrado, anuncia cómo terminó el nuestro. */
      const receive = (dto: LibraryGenerationDto) => {
        const state = get();
        const next = nextGenerationState(state, dto);
        if (!next) return;
        // El guard de `load` solo protege a `current`: una llegada que no lo
        // toca (la imagen del chat que terminó, F12 PR11) no debe tirar la
        // respuesta de un GET en vuelo, o Biblioteca perdería la suya.
        if (next.current !== state.current) generation += 1;
        set(next);
        const ours = next.current?.batchId === dto.batchId && next.current !== state.current;
        if (ours && dto.status !== "generating" && !state.modalOpen) announce(dto);
      };

      return {
        ...INITIAL,

        load: async () => {
          const startedAt = generation;
          try {
            const { generation: inFlight } = await fetchCurrentLibraryGeneration();
            if (startedAt !== generation) return;
            const next = afterLoad(get(), inFlight);
            if (next) set(next);
          } catch {
            // Silencioso: el siguiente aviso o la siguiente reconexión lo corrige.
          }
        },

        start: async (body) => {
          const dto = await requestLibraryGeneration(body);
          const state = get();
          if (state.current?.batchId === dto.batchId) receive(dto);
          else if (state.lastDone?.batchId === dto.batchId) {
            // El stream ganó la carrera: ya avisó que salió, y la respuesta
            // del POST (todavía "generando") llegó después.
            generation += 1;
            const { assetId, drawnBy, insteadOf } = state.lastDone;
            set({ current: { ...dto, status: "done", assetId, drawnBy, insteadOf } });
          } else {
            // La respuesta manda sobre lo que hubiera: es lo que el servidor
            // dice que va (la nueva o la que ya iba).
            generation += 1;
            set({ current: dto });
          }
          return get().current ?? dto;
        },

        apply: receive,
        openModal: () => set({ modalOpen: true }),
        closeModal: () => set({ modalOpen: false }),
      };
    },
    { name: "library-generation-store", enabled: import.meta.env.DEV },
  ),
);

export type { LibraryGenerationArrival };

/** Para Storybook y tests: vuelve al estado inicial. */
export function resetLibraryGenerationStore(): void {
  generation += 1;
  useLibraryGenerationStore.setState(INITIAL);
}
