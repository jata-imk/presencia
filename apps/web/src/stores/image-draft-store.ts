import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { ImageAspectRatio, ImageStyle, PublicationCardDto } from "@presencia/shared";

// Lo que el creator ya eligió en el editor para la siguiente imagen de una card
// y todavía no viaja a ningún lado: el estilo del chip y, en una imagen suelta,
// la descripción y el formato. (La descripción de un slide sí se guarda en la
// card, al salir del campo.)
//
// Vivía en el estado de cada componente, y al abrir el drawer de programación
// el panel se desmonta: «Generar y programar» habría cobrado y programado una
// imagen con la descripción de antes. Aquí lo leen los dos. En memoria: al
// recargar se vuelve a lo que dice la card.

interface StoredDraft {
  prompt?: { text: string; /** Lo que decía la card al escribirlo. */ base: string };
  aspectRatio?: ImageAspectRatio;
  style?: ImageStyle;
}

export interface ImageDraft {
  prompt?: string;
  aspectRatio?: ImageAspectRatio;
  style?: ImageStyle;
}

interface ImageDraftState {
  byCard: Record<string, StoredDraft>;
  set: (card: PublicationCardDto, patch: ImageDraft) => void;
  /** Tras «Aplicar a las N imágenes»: el chip vuelve a ser el del trabajo. */
  clearStyle: (cardId: string) => void;
}

const promptOf = (card: Pick<PublicationCardDto, "content">): string =>
  card.content.archetype === "video_script" ? "" : (card.content.imagePrompt ?? "");

export const useImageDraftStore = create<ImageDraftState>()(
  devtools(
    (set) => ({
      byCard: {},
      set: (card, { prompt, ...rest }) =>
        set(
          (s) => ({
            byCard: {
              ...s.byCard,
              [card.id]: {
                ...s.byCard[card.id],
                ...rest,
                ...(prompt === undefined ? {} : { prompt: { text: prompt, base: promptOf(card) } }),
              },
            },
          }),
          false,
          "imageDraft/set",
        ),
      clearStyle: (cardId) =>
        set(
          (s) => ({ byCard: { ...s.byCard, [cardId]: { ...s.byCard[cardId], style: undefined } } }),
          false,
          "imageDraft/clearStyle",
        ),
    }),
    { name: "image-draft" },
  ),
);

/**
 * Lo elegido para esta card. La descripción solo vale mientras la card diga lo
 * mismo que cuando se escribió: si la cambió la IA, o ya se generó con ella (la
 * API la guarda en la card), manda la de la card.
 */
export function imageDraftOf(
  byCard: Record<string, StoredDraft>,
  card: Pick<PublicationCardDto, "id" | "content">,
): ImageDraft {
  const { prompt, style, aspectRatio } = byCard[card.id] ?? {};
  return {
    ...(style ? { style } : {}),
    ...(aspectRatio ? { aspectRatio } : {}),
    ...(prompt && prompt.base === promptOf(card) ? { prompt: prompt.text } : {}),
  };
}
