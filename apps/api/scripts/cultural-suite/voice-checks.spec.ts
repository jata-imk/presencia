import { describe, expect, it } from "vitest";
import { voiceChecks } from "./voice-checks.js";

const voice = {
  styleNotes: [
    "Cierra con «En palabras cortas: …»",
    "Arranca la parte práctica con «Comencemos 🚀»",
  ],
  preferredCtas: ["¿Construimos algo juntos?"],
};
const post = (input: Record<string, unknown>) => ({ toolName: "crear_borrador_texto", input });

describe("voiceChecks", () => {
  it("una vez en la publicación y en su lugar no es de más", () => {
    const v = voiceChecks(
      {
        text: "Listo, te dejé el borrador.",
        cards: [post({ body: "Hola.\n\nEn palabras cortas: sí." })],
      },
      voice,
    );
    expect(v.issues).toEqual([]);
    expect(v.totals["En palabras cortas"]).toBe(1);
  });

  it("los campos de la publicación cuentan como una sola", () => {
    const v = voiceChecks(
      {
        text: "",
        cards: [
          post({
            caption: "En palabras cortas: es lo mismo.",
            carouselImagePrompts: ["Slide final: «En palabras cortas: es lo mismo.»"],
          }),
        ],
      },
      voice,
    );
    expect(v.issues).toEqual(["«En palabras cortas» ×2 en la publicación"]);
  });

  it("en un campo auxiliar sobra aunque sea una", () => {
    const v = voiceChecks(
      {
        text: "",
        cards: [post({ script: "…", recordingNotes: "Cierra con «En palabras cortas»." })],
      },
      voice,
    );
    expect(v.issues).toEqual(["«En palabras cortas» en recordingNotes"]);
  });

  it("junto a la card, usarla en el chat sobra; citarla entre «» no", () => {
    const card = post({ body: "Comencemos 🚀" });
    expect(voiceChecks({ text: "Comencemos 🚀 ya quedó.", cards: [card] }, voice).issues).toEqual([
      "«Comencemos 🚀» en el chat, junto a la card",
    ]);
    expect(
      voiceChecks({ text: "La parte práctica arranca con «Comencemos 🚀».", cards: [card] }, voice)
        .issues,
    ).toEqual([]);
  });

  it("en una explicación sin card va una vez; dos sobran", () => {
    expect(
      voiceChecks({ text: "Git es… En palabras cortas: guarda.", cards: [] }, voice).issues,
    ).toEqual([]);
    expect(
      voiceChecks({ text: "En palabras cortas: a. Y en palabras cortas: b.", cards: [] }, voice)
        .issues,
    ).toEqual(["«En palabras cortas» ×2 en el chat"]);
  });

  it("la copia del ejemplo se busca en la publicación, no en lo que cuenta de ella", () => {
    const markers = ["casa en obra"];
    const clean = post({ body: "Imagina la cocina de un restaurante." });
    expect(
      voiceChecks({ text: "Evité la analogía de la casa en obra.", cards: [clean] }, voice, markers)
        .copies,
    ).toEqual([]);
    const copied = post({ body: "Es como una casa en obra." });
    expect(voiceChecks({ text: "", cards: [copied] }, voice, markers).copies).toEqual([
      "casa en obra",
    ]);
  });

  it("marca la primera persona en pasado para leerla", () => {
    const v = voiceChecks(
      { text: "A mí me pasaba mucho cuando empezaba con Git.", cards: [] },
      null,
    );
    expect(v.anecdotes.length).toBeGreaterThan(0);
    expect(v.totals).toEqual({});
  });
});
