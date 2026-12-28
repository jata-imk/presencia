import { describe, expect, it } from "vitest";
import type { CardContent, SocialNetwork } from "@presencia/shared";
import { photoProblem, slotsFor } from "./photo-placement.js";

// F12.9 PR6: en qué slide queda cada foto del chat.

const SUELTA = { archetype: "visual_first", caption: "c", hashtags: [], assetIds: [] };
const suelta = SUELTA as CardContent;
const carrusel = (...assets: (string | undefined)[]) =>
  ({
    ...SUELTA,
    assetIds: assets.filter(Boolean),
    slides: assets.map((assetId, i) => ({
      id: `s${String(i + 1)}`,
      ...(assetId ? { assetId } : {}),
    })),
  }) as CardContent;
const slots = (
  content: CardContent,
  count: number,
  slide?: number,
  red: SocialNetwork = "instagram",
) => slotsFor(content, red, count, slide);

describe("slotsFor", () => {
  it("una en un borrador de una sola imagen va a su lugar", () => {
    const plan = slots(suelta, 1) as { slots: unknown[] };
    expect(plan.slots).toHaveLength(1);
    expect(plan.slots[0]).toBeTruthy();
  });

  it("varias lo vuelven carrusel: la primera es la portada y las demás se agregan", () => {
    const plan = slots(suelta, 3) as { slots: unknown[] };
    expect(plan.slots[0]).toBeTruthy();
    expect(plan.slots.slice(1)).toEqual([null, null]);
  });

  it("en un carrusel llenan los vacíos en orden", () => {
    expect(slots(carrusel("a", undefined, "b", undefined), 2)).toEqual({ slots: ["s2", "s4"] });
    expect(slots(carrusel("a", undefined), 2)).toEqual({ slots: ["s2", null] });
  });

  it("sin vacíos, pregunta cuál cambia", () => {
    expect(slots(carrusel("a", "b"), 1)).toMatchObject({
      reason: expect.stringContaining("Pregúntale cuál") as string,
    });
  });

  it("con slide va a ese, y uno más agrega al final", () => {
    expect(slots(carrusel("a", "b"), 1, 2)).toEqual({ slots: ["s2"] });
    expect(slots(carrusel("a", "b"), 1, 3)).toEqual({ slots: [null] });
    expect(slots(carrusel("a", "b"), 1, 4)).toMatchObject({
      reason: expect.stringContaining("no existe") as string,
    });
  });

  it("no pasa del máximo de la red", () => {
    expect(slots(suelta, 5, undefined, "x")).toMatchObject({
      reason: expect.stringContaining("hasta 4") as string,
    });
  });
});

it("una imagen de otro chat no se distingue de una que no existe", () => {
  expect(photoProblem("no-encontrada")).toBe(photoProblem("no-es-imagen" as never));
});
