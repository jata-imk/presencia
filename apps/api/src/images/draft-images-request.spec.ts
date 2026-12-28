import { describe, expect, it } from "vitest";
import type { CardContent, PublicationCardDto } from "@presencia/shared";
import { draftImagesProposal } from "./draft-images-request.js";

// F12.9 PR6: qué contesta `generar_imagenes` antes de gastar cuota.

const VISUAL = {
  archetype: "visual_first",
  caption: "Tu primera taza.",
  hashtags: [],
  assetIds: [],
};
const card = (content: object, over: Partial<PublicationCardDto> = {}) =>
  ({
    id: "card",
    network: "instagram",
    status: "draft",
    content: content as CardContent,
    imageJob: null,
    assetStyles: {},
    styleReferenceState: null,
    ...over,
  }) as PublicationCardDto;

const propose = (of: PublicationCardDto, descripcion?: string, percent: number | null = 2) =>
  draftImagesProposal({
    card: of,
    descripcion,
    config: { generators: [], defaultGenerator: "g" },
    percentOf: (count) => Promise.resolve(percent === null ? null : count * percent),
  });

describe("generar_imagenes", () => {
  it("dice cuántas son y cuánto gastan", async () => {
    const one = await propose(card({ ...VISUAL, imagePrompt: "Una taza" }));
    expect(one).toMatchObject({ kind: "ready", data: { count: 1, descripcion: null } });
    expect((one as { title: string }).title).toContain(
      "Generar la imagen de tu borrador de Instagram (2% de tu cuota del mes)",
    );
    const slides = [
      { id: "s1", assetId: "a" },
      { id: "s2", imagePrompt: "Dos" },
      { id: "s3", imagePrompt: "Tres" },
      { id: "s4" },
    ];
    const several = await propose(card({ ...VISUAL, assetIds: ["a"], slides }));
    expect(several).toMatchObject({ kind: "ready", data: { count: 2 } });
    expect((several as { title: string }).title).toContain("las 2 imágenes");
    expect((several as { title: string }).title).toContain("Un slide no dice qué imagen lleva");
  });

  it("sin descripción, la pide; con la suya, sigue", async () => {
    const sin = card(VISUAL);
    expect(await propose(sin)).toMatchObject({
      kind: "invalid",
      reason: expect.stringContaining("descripcion") as string,
    });
    expect(await propose(sin, "Una taza azul")).toMatchObject({
      kind: "ready",
      data: { descripcion: "Una taza azul", count: 1 },
    });
  });

  it("sin cuota no hay tarjeta", async () => {
    const said = await propose(card({ ...VISUAL, imagePrompt: "Una taza" }), undefined, null);
    expect(said).toMatchObject({
      kind: "invalid",
      reason: expect.stringContaining("/configuracion/plan") as string,
    });
  });

  it.each([
    ["ya la tiene", { ...VISUAL, assetIds: ["a"], imagePrompt: "Una taza" }, {}, "unchanged"],
    [
      "se está generando",
      { ...VISUAL, imagePrompt: "Una taza" },
      { imageJob: { status: "generating" } },
      "unchanged",
    ],
    ["programada", { ...VISUAL, imagePrompt: "Una taza" }, { status: "scheduled" }, "invalid"],
    [
      "se borró la imagen de su estilo",
      { ...VISUAL, imagePrompt: "Una taza" },
      { styleReferenceState: { available: false } },
      "invalid",
    ],
    [
      "guion de video",
      {
        archetype: "video_script",
        hook: "h",
        script: "s",
        caption: "c",
        hashtags: [],
        assetIds: [],
      },
      {},
      "invalid",
    ],
  ])("%s: no gasta", async (_, content, over, kind) => {
    expect((await propose(card(content, over as Partial<PublicationCardDto>), "Otra")).kind).toBe(
      kind,
    );
  });
});
