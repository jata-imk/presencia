import { beforeEach, describe, expect, it } from "vitest";
import type { PublicationCardDto } from "@presencia/shared";
import { imageDraftOf, useImageDraftStore } from "./image-draft-store.js";

// Lo elegido en el editor de una card sin generar todavía.

const card = {
  id: "card",
  content: { archetype: "text_first", body: "Hola", hashtags: [], assetIds: [] },
} as unknown as PublicationCardDto;

const draft = () => imageDraftOf(useImageDraftStore.getState().byCard, card);

describe("image-draft-store", () => {
  beforeEach(() => useImageDraftStore.setState({ byCard: {} }));

  it("junta lo que se elige por separado: estilo, generador y descripción", () => {
    const { set } = useImageDraftStore.getState();
    set(card, { style: "neo" });
    set(card, { generator: "fake:dos" });
    set(card, { prompt: "Una taza" });
    expect(draft()).toEqual({ style: "neo", generator: "fake:dos", prompt: "Una taza" });
  });

  it("al aplicar el estilo a todas se olvidan los chips, no la descripción", () => {
    const { set, clearChips } = useImageDraftStore.getState();
    set(card, { style: "neo", generator: "fake:dos", prompt: "Una taza", aspectRatio: "1:1" });
    clearChips(card.id);
    expect(draft()).toEqual({ prompt: "Una taza", aspectRatio: "1:1" });
  });
});
