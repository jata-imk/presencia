import { describe, expect, it } from "vitest";
import {
  FIRST_SLIDE_ID,
  type CardContent,
  type CardImageJob,
  type PublicationCardDto,
  type SocialNetwork,
} from "@presencia/shared";
import { missingImageRequest } from "./generate-request.js";
import {
  batchPhase,
  describeAsIs,
  describeMissing,
  describeObstacle,
  planMissing,
} from "./missing-plan.js";

const NOW = Date.parse("2026-12-24T18:00:00.000Z");

/** Un slide: `true` con imagen, un texto si solo la describe, `null` si ni eso. */
type SlideSpec = true | string | null;

const slideId = (n: number) => `a1b2c3d4-0000-4000-8000-00000000000${String(n)}`;

function carousel(...specs: SlideSpec[]): CardContent {
  const slides = specs.map((spec, i) => ({
    id: slideId(i + 1),
    ...(typeof spec === "string" ? { imagePrompt: spec } : {}),
    ...(spec === true ? { assetId: `asset-${String(i + 1)}` } : {}),
  }));
  return {
    archetype: "visual_first",
    caption: "Hola",
    hashtags: [],
    slides,
    assetIds: slides.flatMap((s) => ("assetId" in s ? [s.assetId!] : [])),
  };
}

const text = (imagePrompt?: string): CardContent => ({
  archetype: "text_first",
  body: "Hola",
  hashtags: [],
  assetIds: [],
  ...(imagePrompt ? { imagePrompt } : {}),
});

function card(
  network: SocialNetwork,
  content: CardContent,
  over: Partial<PublicationCardDto> = {},
): PublicationCardDto {
  return {
    id: `card-${network}`,
    chatId: "chat",
    archetype: content.archetype,
    network,
    status: "draft",
    content,
    groupId: null,
    scheduledAt: null,
    publishedAt: null,
    socialAccountId: null,
    postUrl: null,
    errorMessage: null,
    updatedAt: "2026-12-24T17:00:00.000Z",
    imageJob: null,
    assetStyles: {},
    styleReferenceState: null,
    ...over,
  };
}

const job = (over: Partial<CardImageJob> = {}): CardImageJob => ({
  id: "job",
  status: "generating",
  kind: "generate",
  aspectRatio: "4:5",
  assetIds: [],
  startedAt: new Date(NOW - 10_000).toISOString(),
  ...over,
});

const gone = { available: false, assetIds: [] };

describe("missingImageRequest", () => {
  it("pide solo los slides vacíos que dicen qué imagen llevan", () => {
    expect(missingImageRequest(card("instagram", carousel(true, "dos", null, "cuatro")))).toEqual({
      aspectRatio: "4:5",
      slideIds: [slideId(2), slideId(4)],
    });
  });

  it("repite el estilo y la proporción del último trabajo; el del chip manda", () => {
    const li = card("linkedin", text("Un diagrama"), {
      imageJob: job({ status: "failed", aspectRatio: "16:9", style: "ilus" }),
    });
    expect(missingImageRequest(li)).toEqual({
      aspectRatio: "16:9",
      style: "ilus",
      prompt: "Un diagrama",
    });
    expect(missingImageRequest(li, { style: "foto" })?.style).toBe("foto");
  });

  it("va con el generador que enseña la card: el elegido, el último o el predeterminado", () => {
    const generators = ["fake:uno", "fake:dos"].map((id) => ({ id, name: id, strength: null }));
    const config = { generators, defaultGenerator: "fake:uno" };
    const conUltimo = card("instagram", carousel(true, "La fila"), {
      imageJob: job({ status: "done", generator: "fake:dos" }),
    });
    const pide = (...args: Parameters<typeof missingImageRequest>) =>
      missingImageRequest(...args)?.generator;
    expect(pide(conUltimo, { generator: "fake:uno" }, config)).toBe("fake:uno");
    expect(pide(conUltimo, {}, config)).toBe("fake:dos");
    expect(pide(card("instagram", carousel(true, "La fila")), {}, config)).toBe("fake:uno");
    // El último salió de la lista: pedirlo sería un 400.
    const retirado = card("facebook", text("Una taza"), {
      imageJob: job({ generator: "fake:tres" }),
    });
    expect(pide(retirado, {}, config)).toBe("fake:uno");
    // Sin la lista no se sabe si sigue: solo va el que eligió en esta visita.
    expect(pide(conUltimo, {})).toBeUndefined();
    expect(pide(conUltimo, { generator: "fake:dos" })).toBe("fake:dos");
    // El drawer pide lo mismo que la card.
    const plan = planMissing([conUltimo], NOW, () => ({}), config)!;
    expect(plan.items[0]!.request).toMatchObject({ generator: "fake:dos" });
  });

  it("no hay nada que pedir si no le falta, o si no dice qué lleva", () => {
    expect(missingImageRequest(card("instagram", carousel(true, true)))).toBeNull();
    expect(missingImageRequest(card("instagram", carousel(true, null)))).toBeNull();
    expect(missingImageRequest(card("linkedin", text()))).toBeNull();
    expect(missingImageRequest(card("linkedin", text("ab")))).toBeNull();
  });
});

describe("planMissing", () => {
  it("suma lo que falta en el lote y lo que se pediría", () => {
    const plan = planMissing(
      [
        card("instagram", carousel(true, "dos", "tres")),
        card("linkedin", text("Un diagrama")),
        card("facebook", carousel(true, true)),
      ],
      NOW,
    )!;
    expect(plan).toMatchObject({ count: 3, toRequest: 3, waiting: false, canGenerate: true });
    expect(plan.items.map((i) => i.card.network)).toEqual(["instagram", "linkedin"]);
    expect(plan.canPublishAsIs).toBe(true);
  });

  it("null si no falta nada, y una card programada no cuenta: ya no puede cambiar", () => {
    expect(planMissing([card("instagram", carousel(true, true))], NOW)).toBeNull();
    expect(
      planMissing([card("linkedin", text("Un diagrama"), { status: "scheduled" })], NOW),
    ).toBeNull();
    expect(
      planMissing([card("linkedin", text("Un diagrama"), { status: "failed" })], NOW),
    ).not.toBeNull();
  });

  it("la referencia que ya no está se ve antes de lanzar, y frena a todo el lote", () => {
    const plan = planMissing(
      [
        card("instagram", carousel(true, "dos")),
        card("linkedin", text("Un diagrama"), { styleReferenceState: gone }),
      ],
      NOW,
    )!;
    expect(plan.canGenerate).toBe(false);
    expect(plan.items[1]).toMatchObject({ obstacle: { kind: "reference_gone" }, request: null });
    // Publicar sin ella sí se puede.
    expect(plan.canPublishAsIs).toBe(true);
  });

  it("un slide vacío sin descripción también frena", () => {
    const [item] = planMissing([card("facebook", carousel(true, "dos", null, null))], NOW)!.items;
    expect(item!.obstacle).toEqual({ kind: "no_prompt", slides: [3, 4] });
    expect(describeObstacle(item!.obstacle!)).toBe(
      "Los slides 3 y 4 no dicen qué imagen llevan. Descríbelas.",
    );
    expect(describeObstacle({ kind: "no_prompt", slides: [3] })).toBe(
      "El slide 3 no dice qué imagen lleva. Descríbela.",
    );
  });

  it("la que ya se genera se espera: ni se pide ni se cobra, y no se le quitan slides", () => {
    const plan = planMissing(
      [
        card("instagram", carousel(true, "dos"), {
          imageJob: job({ slideIds: [slideId(2)] }),
          styleReferenceState: gone,
        }),
        card("linkedin", text("Un diagrama")),
      ],
      NOW,
    )!;
    expect(plan).toMatchObject({
      count: 2,
      toRequest: 1,
      waiting: true,
      canGenerate: true,
      canPublishAsIs: false,
    });
    expect(describeMissing(plan.items[0]!)).toBe("Se está generando.");
  });

  it("si el trabajo en curso no llena todos los huecos, no promete que se programa sola", () => {
    const plan = planMissing(
      [
        card("instagram", carousel("uno", "dos", "tres"), {
          imageJob: job({ slideIds: [slideId(1)] }),
        }),
      ],
      NOW,
    )!;
    expect(plan.canGenerate).toBe(false);
    expect(plan.items[0]!.obstacle).toEqual({ kind: "busy", slides: [2, 3] });
  });

  it("pide lo que el creator escribió en el editor, no lo que decía la card", () => {
    const li = card("linkedin", text("Una libreta"));
    const plan = planMissing([li], NOW, () => ({ prompt: "Una taza de café", style: "ilus" }))!;
    expect(plan.items[0]!.request).toMatchObject({ prompt: "Una taza de café", style: "ilus" });
  });

  it("una imagen descrita solo en el editor también falta, aunque la card no la mencione", () => {
    const li = card("linkedin", text());
    expect(planMissing([li], NOW)).toBeNull();
    const plan = planMissing([li], NOW, () => ({ prompt: "Una taza sobre madera" }))!;
    expect(plan).toMatchObject({ count: 1, toRequest: 1, canGenerate: true });
    expect(plan.items[0]!.request).toMatchObject({ prompt: "Una taza sobre madera" });
  });

  it("un trabajo que pasó el corte ya no se espera", () => {
    const viejo = job({ startedAt: new Date(NOW - 6 * 60_000).toISOString() });
    const plan = planMissing([card("instagram", carousel(true, "dos"), { imageJob: viejo })], NOW)!;
    expect(plan).toMatchObject({ toRequest: 1, waiting: false });
  });

  it("Instagram sin ninguna imagen no se puede publicar con las que hay; Facebook sí", () => {
    const ig = planMissing([card("instagram", carousel("uno", "dos"))], NOW)!;
    expect(ig.canPublishAsIs).toBe(false);
    expect(ig.needImage).toHaveLength(1);
    const fb = planMissing([card("facebook", carousel("uno", "dos"))], NOW)!;
    expect(fb.canPublishAsIs).toBe(true);
    expect(fb.items[0]!.emptySlideIds).toEqual([slideId(1), slideId(2)]);
  });

  it("dice qué pasa con cada una antes de quitarle slides", () => {
    const asIs = (network: SocialNetwork, content: CardContent) =>
      describeAsIs(planMissing([card(network, content)], NOW)!.items[0]!);
    expect(asIs("instagram", carousel(true, "dos", "tres", true))).toBe(
      "Instagram: se quitan los slides 2 y 3.",
    );
    expect(asIs("facebook", carousel(true, "dos"))).toBe(
      "Facebook: se quita el slide 2 y queda una sola imagen.",
    );
    expect(asIs("facebook", carousel("uno", "dos"))).toBe("Facebook: se publica solo el texto.");
    expect(asIs("linkedin", text("Un diagrama"))).toBe("LinkedIn: se publica solo el texto.");
  });

  it("dice qué falta", () => {
    const what = (content: CardContent) =>
      describeMissing(planMissing([card("facebook", content)], NOW)!.items[0]!);
    expect(what(carousel("uno", "dos", "tres"))).toBe("Faltan las 3 del carrusel.");
    expect(what(carousel(true, "dos", "tres"))).toBe("Faltan las de los slides 2 y 3.");
    expect(what(carousel(true, "dos"))).toBe("Falta la del slide 2.");
    expect(
      what({
        ...carousel(true),
        slides: undefined,
        assetIds: [],
        imagePrompt: "x y z",
      } as CardContent),
    ).toBe("Falta su imagen.");
  });
});

describe("batchPhase", () => {
  const phase = (
    cards: PublicationCardDto[],
    opts: { requesting?: boolean; rejected?: Record<string, string> } = {},
  ) =>
    batchPhase(
      cards.map((c) => c.id),
      Object.fromEntries(cards.map((c) => [c.id, c])),
      { now: NOW, requesting: opts.requesting ?? false, rejected: opts.rejected ?? {} },
    );

  it("mientras se piden, va generando aunque la card no lo diga todavía", () => {
    const cards = [card("instagram", carousel(true, "dos"))];
    expect(phase(cards, { requesting: true }).phase).toBe("generating");
    expect(phase(cards).phase).toBe("stopped");
  });

  it("espera a todas: una lista no detiene ni programa a la otra", () => {
    const result = phase([
      card("instagram", carousel(true, "dos", "tres"), {
        imageJob: job({ slideIds: [slideId(2)] }),
      }),
      card("linkedin", { ...text("Un diagrama"), assetIds: ["x"] }),
    ]);
    if (result.phase === "changed") throw new Error("no cambió");
    expect(result.phase).toBe("generating");
    expect(result.rows.map((r) => r.state)).toEqual(["generating", "ready"]);
    // Solo gira el slide que el trabajo está llenando.
    expect(result.rows[0]!.slots.map((s) => s.generating)).toEqual([false, true, false]);
  });

  it("lista cuando todas tienen sus imágenes", () => {
    expect(
      phase([card("instagram", carousel(true, true), { imageJob: job({ status: "done" }) })]).phase,
    ).toBe("ready");
  });

  const problem = (c: PublicationCardDto, rejected?: Record<string, string>) => {
    const result = phase([c], { rejected });
    if (result.phase === "changed") throw new Error("no cambió");
    expect(result.phase).toBe("stopped");
    return result.rows[0]!.problem;
  };

  it("un trabajo `done` al que le faltó un slide se detiene y dice cuál", () => {
    const slideIds = [slideId(2), slideId(3)];
    expect(
      problem(
        card("instagram", carousel(true, true, "tres"), {
          imageJob: job({ status: "done", slideIds }),
        }),
      ),
    ).toBe("El slide 3: no se pudo generar. No se cobró.");
    expect(
      problem(
        card("instagram", carousel(true, "dos", "tres"), {
          imageJob: job({ status: "blocked", slideIds }),
        }),
      ),
    ).toBe(
      "Los slides 2 y 3: el generador no quiso crearlas. Cambia lo que describen. No se cobró.",
    );
  });

  it("la suelta que falló, y la que dejó el worker colgada", () => {
    const failed = "La imagen: no se pudo generar. No se cobró.";
    const slideIds = [FIRST_SLIDE_ID];
    expect(
      problem(card("linkedin", text("Un diagrama"), { imageJob: job({ status: "failed" }) })),
    ).toBe(failed);
    expect(
      problem(
        card("linkedin", text("Un diagrama"), {
          imageJob: job({ slideIds, startedAt: new Date(NOW - 6 * 60_000).toISOString() }),
        }),
      ),
    ).toBe(failed);
  });

  it("si se esperaba un trabajo de otros slides, los demás no «fallaron»", () => {
    expect(
      problem(
        card("instagram", carousel(true, true, "tres"), {
          imageJob: job({ status: "done", slideIds: [slideId(2)] }),
        }),
      ),
    ).toBe("El slide 3: falta por generar.");
  });

  it("lo que contestó la API manda sobre el estado del trabajo", () => {
    expect(
      problem(card("linkedin", text("Un diagrama")), { "card-linkedin": "La imagen cambió." }),
    ).toBe("La imagen cambió.");
  });

  it("si la API no aceptó una descrita solo en el editor, se detiene: no se publica sin ella", () => {
    const li = card("linkedin", text());
    const state = { now: NOW, requesting: false, rejected: { [li.id]: "No se pudo." } };
    const draftOf = () => ({ prompt: "Una taza sobre madera" });
    expect(batchPhase([li.id], { [li.id]: li }, { ...state, draftOf })).toMatchObject({
      phase: "stopped",
      rows: [{ state: "stopped", problem: "No se pudo." }],
    });
  });

  it("una card programada, publicada o borrada en otra pestaña abandona el lote", () => {
    expect(phase([card("instagram", carousel(true, true), { status: "scheduled" })]).phase).toBe(
      "changed",
    );
    expect(batchPhase(["borrada"], {}, { now: NOW, requesting: false, rejected: {} }).phase).toBe(
      "changed",
    );
  });
});
