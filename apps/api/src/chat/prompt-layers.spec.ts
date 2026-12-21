import { describe, expect, it } from "vitest";
import type { BrandVoiceForPrompt } from "@presencia/shared";
import { readPromptLayers } from "./prompt-layers.js";

const voiceWith = (formality: number) => ({ formality }) as BrandVoiceForPrompt;

function services(
  folder: { brandVoiceId: string | null } | undefined,
  defaultVoice: number | null,
) {
  const asked: (string | null)[] = [];
  return {
    asked,
    services: {
      folders: {
        findForChat: () =>
          Promise.resolve(
            folder && { name: "Cliente", instructions: null, memoryScope: "shared", ...folder },
          ),
      },
      voices: {
        findForPrompt: (_tx: unknown, id: string | null) => {
          asked.push(id);
          if (id) return Promise.resolve(voiceWith(15));
          return Promise.resolve(defaultVoice === null ? null : voiceWith(defaultVoice));
        },
      },
    } as never,
  };
}

// PR 2a (Jose, 2026-12-21): en una carpeta con voz de cliente, el chat le
// habla al creator con el registro de su voz default.
describe("readPromptLayers: el registro del chat", () => {
  it("en una carpeta con voz propia, trae el registro de la voz default", async () => {
    const { services: s, asked } = services({ brandVoiceId: "v-cliente" }, 90);
    const layers = await readPromptLayers({} as never, s, "chat");
    expect(layers.voice?.formality).toBe(15);
    expect(layers.chatFormality).toBe(90);
    expect(asked).toEqual(["v-cliente", null]);
  });

  it("sin voz default, el registro del chat es null (neutro)", async () => {
    const { services: s } = services({ brandVoiceId: "v-cliente" }, null);
    expect((await readPromptLayers({} as never, s, "chat")).chatFormality).toBeNull();
  });

  it("sin carpeta o sin voz propia, no lo trae: el chat va con la voz efectiva", async () => {
    for (const folder of [undefined, { brandVoiceId: null }]) {
      const { services: s, asked } = services(folder, 90);
      const layers = await readPromptLayers({} as never, s, "chat");
      expect("chatFormality" in layers).toBe(false);
      expect(asked).toEqual([null]);
    }
  });
});
