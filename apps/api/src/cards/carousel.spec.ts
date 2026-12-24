import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  CARD_ARCHETYPE_TOOLS,
  FIRST_SLIDE_ID,
  cardContentSchema,
  keepFilledSlides,
  mediaOf,
  placeImage,
  removeImages,
  slidesOf,
  styleReferenceOf,
  styleReferencesFor,
  withSlides,
  withStyleReference,
  type CardContent,
} from "@presencia/shared";

// Las reglas del carrusel (F10.6, packages/shared/src/carousel.ts), sin DB:
// cómo se deriva `assetIds` de los slides y cuándo una card deja de ser
// carrusel. Los endpoints que las usan se prueban en card-media.service.spec.

const SINGLE: CardContent = {
  archetype: "visual_first",
  caption: "c",
  hashtags: [],
  imagePrompt: "portada",
  assetIds: [],
};

describe("carrusel", () => {
  it("«con las que hay»: quedan los slides con imagen, o la portada si no hay ninguna", () => {
    const [a, b, c] = [
      { id: randomUUID(), imagePrompt: "uno" },
      { id: randomUUID(), assetId: randomUUID() },
      { id: randomUUID(), assetId: randomUUID() },
    ];
    expect(keepFilledSlides([a, b, c])).toEqual([b, c]);
    expect(keepFilledSlides([a, b])).toEqual([b]);
    expect(keepFilledSlides([a, { id: randomUUID() }])).toEqual([a]);
  });

  it("assetIds es la lista de imágenes de los slides, en orden y sin huecos", () => {
    const [a, b] = [randomUUID(), randomUUID()];
    const content = withSlides(SINGLE, [
      { id: randomUUID(), assetId: a },
      { id: randomUUID() },
      { id: randomUUID(), assetId: b },
    ]);
    expect(content.assetIds).toEqual([a, b]);
  });

  it("una imagen suelta se ve como carrusel de uno, con id fijo", () => {
    const a = randomUUID();
    expect(slidesOf({ ...SINGLE, assetIds: [a] })).toEqual([
      { id: FIRST_SLIDE_ID, imagePrompt: "portada", assetId: a },
    ]);
  });

  it("al volver a imagen suelta, un slide sin prompt no hereda el de la portada quitada", () => {
    const content = withSlides(SINGLE, [{ id: randomUUID() }]);
    expect(content).not.toHaveProperty("imagePrompt");
  });

  it("con un solo slide deja de ser carrusel y conserva su prompt y su imagen", () => {
    const a = randomUUID();
    const content = withSlides(SINGLE, [{ id: randomUUID(), imagePrompt: "quedó", assetId: a }]);
    expect(content).not.toHaveProperty("slides");
    expect(content).toMatchObject({ imagePrompt: "quedó", assetIds: [a] });
  });

  it("placeImage: en un carrusel va al slide pedido, o a la portada; un slide que no existe no recibe nada", () => {
    const [s1, s2, a] = [randomUUID(), randomUUID(), randomUUID()];
    const carousel = withSlides(SINGLE, [{ id: s1 }, { id: s2 }]);
    expect(placeImage(carousel, a, s2).assetIds).toEqual([a]);
    expect(placeImage(carousel, a).assetIds).toEqual([a]);
    expect(placeImage(carousel, a, s2)).toMatchObject({
      slides: [{ id: s1 }, { id: s2, assetId: a }],
    });
    expect(placeImage(carousel, a, randomUUID())).toEqual(carousel);
    // En una imagen suelta reemplaza la imagen; un slide ajeno no aplica.
    expect(placeImage(SINGLE, a).assetIds).toEqual([a]);
    expect(placeImage(SINGLE, a, randomUUID())).toEqual(SINGLE);
  });

  it("removeImages: el slide se queda con su prompt; la imagen suelta se queda sin imagen", () => {
    const [s1, s2, s3, a, b, c] = [
      randomUUID(),
      randomUUID(),
      randomUUID(),
      randomUUID(),
      randomUUID(),
      randomUUID(),
    ];
    const carousel = withSlides(SINGLE, [
      { id: s1, assetId: a },
      { id: s2, imagePrompt: "segunda", assetId: b },
      { id: s3, assetId: c },
    ]);
    const without = removeImages(carousel, [b, randomUUID()]);
    expect(without.assetIds).toEqual([a, c]);
    expect(without).toMatchObject({
      slides: [{ id: s1, assetId: a }, { id: s2, imagePrompt: "segunda" }, { id: s3 }],
    });
    expect(without.slides?.[1]).not.toHaveProperty("assetId");
    // Sin ninguna de esas imágenes, la card no cambia (ni de objeto).
    expect(removeImages(carousel, [randomUUID()])).toBe(carousel);
    const single = { ...SINGLE, assetIds: [a] };
    expect(removeImages(single, [a])).toMatchObject({ imagePrompt: "portada", assetIds: [] });
  });

  it("las tools reciben prompts, no `slides`: los ids y las imágenes son de la app", () => {
    for (const tool of CARD_ARCHETYPE_TOOLS) {
      const parsed = tool.inputSchema.safeParse({
        network:
          tool.archetype === "text_first"
            ? "linkedin"
            : tool.archetype === "visual_first"
              ? "instagram"
              : "tiktok",
        caption: "c",
        body: "b",
        hook: "h",
        script: "s",
        hashtags: [],
        slides: [{ id: randomUUID() }, { id: randomUUID() }],
      });
      expect(parsed.success).toBe(true);
      expect(parsed.data).not.toHaveProperty("slides");
    }
  });

  const visualTool = CARD_ARCHETYPE_TOOLS.find((t) => t.archetype === "visual_first")!;
  const textTool = CARD_ARCHETYPE_TOOLS.find((t) => t.archetype === "text_first")!;
  const build = (tool: typeof visualTool, input: Record<string, unknown>) =>
    tool.buildContent(tool.inputSchema.parse(input));

  it("el chat propone un carrusel: un slide por prompt, el primero de portada", () => {
    const content = build(visualTool, {
      network: "instagram",
      caption: "c",
      hashtags: [],
      carouselImagePrompts: ["portada", "paso 1", "paso 2"],
    });
    expect(content).toMatchObject({
      imagePrompt: "portada",
      assetIds: [],
      slides: [{ imagePrompt: "portada" }, { imagePrompt: "paso 1" }, { imagePrompt: "paso 2" }],
    });
    expect(content).not.toHaveProperty("carouselImagePrompts");
  });

  it("el primero de la lista es la portada: un imagePrompt reescrito no duplica ni corre slides", () => {
    // El modelo repitió la portada con otras palabras en imagePrompt: no
    // entra como slide extra. Y en X (tope 4) no se pierde el último.
    const x = build(textTool, {
      network: "x",
      body: "b",
      hashtags: [],
      imagePrompt: "La portada, dicha de otra forma.",
      carouselImagePrompts: ["portada", "paso 1", "paso 2", "paso 3"],
    });
    const slides = x.archetype !== "video_script" ? x.slides! : [];
    expect(slides.map((s) => s.imagePrompt)).toEqual(["portada", "paso 1", "paso 2", "paso 3"]);
    expect(x).toMatchObject({ imagePrompt: "portada" });
    // Un solo prompt distinto de imagePrompt sigue siendo imagen suelta.
    const one = build(visualTool, {
      network: "instagram",
      caption: "c",
      hashtags: [],
      imagePrompt: "la de siempre",
      carouselImagePrompts: ["otra"],
    });
    expect(one).not.toHaveProperty("slides");
    expect(one).toMatchObject({ imagePrompt: "la de siempre" });
  });

  it("un prompt largo se recorta a 2000 en vez de tumbar la card", () => {
    const content = build(visualTool, {
      network: "instagram",
      caption: "c",
      hashtags: [],
      carouselImagePrompts: ["portada", "x".repeat(2500)],
    });
    const slides = content.archetype === "visual_first" ? content.slides! : [];
    expect(slides[1]!.imagePrompt).toHaveLength(2000);
  });

  it("respeta el tope de la red y un solo prompt no es carrusel", () => {
    const x = build(textTool, {
      network: "x",
      body: "b",
      hashtags: [],
      carouselImagePrompts: ["1", "2", "3", "4", "5", "6"],
    });
    expect(x.archetype !== "video_script" && x.slides).toHaveLength(4);
    const one = build(visualTool, {
      network: "facebook",
      caption: "c",
      hashtags: [],
      carouselImagePrompts: ["solo una"],
    });
    expect(one).not.toHaveProperty("slides");
    expect(one).toMatchObject({ imagePrompt: "solo una" });
  });
});

describe("styleReferencesFor", () => {
  const slide = (n: number, assetId?: string) => ({
    id: `s${String(n)}`,
    ...(assetId ? { assetId } : {}),
  });
  const SLIDES = [slide(1, "a"), slide(2, "b"), slide(3, "c"), slide(4, "d"), slide(5)];

  it("las del mismo estilo, en el orden del carrusel y hasta 3", () => {
    const styles = { a: "foto", b: "foto", c: "foto", d: "foto" } as const;
    expect(styleReferencesFor(SLIDES, { style: "foto", assetStyles: styles }, ["s5"])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("salta las de otro estilo y las que no tienen (una foto subida)", () => {
    const styles = { a: "ilus", c: "foto", d: "foto" } as const;
    expect(styleReferencesFor(SLIDES, { style: "foto", assetStyles: styles }, ["s5"])).toEqual([
      "c",
      "d",
    ]);
    expect(styleReferencesFor(SLIDES, { style: "neo", assetStyles: styles }, ["s5"])).toEqual([]);
  });

  it("los slides que se piden no cuentan, aunque tengan imagen", () => {
    const styles = { a: "foto", b: "foto" } as const;
    expect(styleReferencesFor(SLIDES, { style: "foto", assetStyles: styles }, ["s1"])).toEqual([
      "b",
    ]);
    expect(
      styleReferencesFor(SLIDES, { style: "foto", assetStyles: styles }, ["s1", "s2"]),
    ).toEqual([]);
  });

  it("la que se va a reemplazar no va, aunque otro slide use la misma", () => {
    const styles = { a: "foto", b: "foto" } as const;
    const repeated = [slide(1, "a"), slide(2, "a"), slide(3, "b")];
    expect(styleReferencesFor(repeated, { style: "foto", assetStyles: styles }, ["s2"])).toEqual([
      "b",
    ]);
  });

  it("la misma imagen en dos slides va una vez", () => {
    const styles = { a: "foto", b: "foto" } as const;
    const repeated = [slide(1, "a"), slide(2, "a"), slide(3, "b")];
    expect(styleReferencesFor(repeated, { style: "foto", assetStyles: styles }, [])).toEqual([
      "a",
      "b",
    ]);
  });

  describe("con una imagen de referencia en la card", () => {
    const FOTO = { attachmentId: "foto" };

    it("son del mismo estilo las hechas con ella, y dejan un lugar para la del creator", () => {
      const same = { reference: FOTO, madeWith: ["d", "a", "b", "c"] };
      expect(styleReferencesFor(SLIDES, same, ["s5"])).toEqual(["a", "b"]);
      expect(styleReferencesFor(SLIDES, { ...same, madeWith: ["c"] }, ["s5"])).toEqual(["c"]);
      expect(styleReferencesFor(SLIDES, { ...same, madeWith: [] }, ["s5"])).toEqual([]);
    });

    it("la que se regenera no va", () => {
      const same = { reference: FOTO, madeWith: ["a", "b"] };
      expect(styleReferencesFor(SLIDES, same, ["s1"])).toEqual(["b"]);
    });

    it("si la referencia es la imagen de un slide, no va dos veces", () => {
      const same = { reference: { assetId: "a" }, madeWith: ["a", "b"] };
      expect(styleReferencesFor(SLIDES, same, ["s5"])).toEqual(["b"]);
    });
  });
});

describe("la referencia de estilo es media, no texto", () => {
  // Que no viaje en las versiones del texto se prueba en card-content.service.spec.
  const reference = { attachmentId: randomUUID() };
  const con = withStyleReference(SINGLE, reference);

  it("va en mediaOf, que es lo que editar el texto copia tal cual", () => {
    expect(mediaOf(con)).toEqual({ assetIds: [], styleReference: reference });
    expect(mediaOf(SINGLE)).toEqual({ assetIds: [] });
  });

  it("sobrevive a volverse carrusel y a dejar de serlo", () => {
    const slides = [{ id: randomUUID() }, { id: randomUUID() }];
    const carousel = withSlides(con, slides);
    expect(styleReferenceOf(carousel)).toEqual(reference);
    expect(styleReferenceOf(withSlides(carousel, slides.slice(0, 1)))).toEqual(reference);
  });

  it("quitarla no deja la llave, y un guion de video no la lleva", () => {
    expect(withStyleReference(con, null)).toEqual(SINGLE);
    const video: CardContent = {
      archetype: "video_script",
      hook: "h",
      script: "s",
      caption: "c",
      hashtags: [],
      assetIds: [],
    };
    expect(withStyleReference(video, reference)).toBe(video);
    expect(styleReferenceOf(video)).toBeNull();
  });

  it("el content la valida: uno de los dos ids, no los dos", () => {
    const parse = (styleReference: unknown) =>
      cardContentSchema.safeParse({ ...SINGLE, styleReference }).success;
    expect(parse(reference)).toBe(true);
    expect(parse({ assetId: randomUUID() })).toBe(true);
    expect(parse({ ...reference, assetId: randomUUID() })).toBe(false);
    expect(parse({})).toBe(false);
  });
});
