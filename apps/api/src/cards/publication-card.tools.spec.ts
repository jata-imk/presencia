import { describe, expect, it, vi } from "vitest";
import {
  FIRST_SLIDE_ID,
  type CardContent,
  type CardToolOutput,
  type SocialNetwork,
  type ToolPermissionMode,
} from "@presencia/shared";
import type { DbService } from "../db/db.service.js";
import {
  referenceFinder,
  type EarlierProposal,
  type ReferenceAttachment,
} from "../images/find-reference.js";
import type { CardsRepository } from "./cards.repository.js";
import {
  buildPublicationCardTools,
  type PublicationCardToolsDeps,
} from "./publication-card.tools.js";

// `referenciaEstilo` en las tools de borrador (2026-12-24): que el id se
// resuelva contra este chat, y que uno que no está nunca se lleve el borrador.
// La base va de mentira: aquí importa qué content se guarda y qué lee el modelo.

const FOTO = "aaaaaaaa-1111-4111-8111-111111111111";
const PDF = "bbbbbbbb-2222-4222-8222-222222222222";
const ASSET = "cccccccc-3333-4333-8333-333333333333";
const LISTA = "dddddddd-4444-4444-8444-444444444444";
const EN_CURSO = "eeeeeeee-5555-4555-8555-555555555555";

const ADJUNTOS: Record<string, ReferenceAttachment | "ambigua"> = {
  [FOTO]: { id: FOTO, kind: "image", width: 1200, height: 900 },
  [PDF]: { id: PDF, kind: "pdf", width: null, height: null },
  "image.jpg": "ambigua",
};
const ANTES: EarlierProposal[] = [
  {
    proposalId: LISTA,
    description: "Una taza en acuarela",
    aspectRatio: "4:5",
    image: { assetId: ASSET, aspectRatio: "4:5", versions: [ASSET] },
  },
  {
    proposalId: EN_CURSO,
    description: "Otra",
    aspectRatio: "4:5",
    imageUnavailable: "generando",
  },
];

async function crear(
  input: Record<string, unknown>,
  toolName = "crear_borrador_visual",
  permiso: ToolPermissionMode = "always",
) {
  const placePhotos = vi.fn<PublicationCardToolsDeps["placePhotos"]>((_card, photos) =>
    Promise.resolve({ card: null, placed: photos.length, error: null }),
  );
  const insertCard = vi.fn((_tx: unknown, card: { network: SocialNetwork; content: CardContent }) =>
    Promise.resolve({ id: "card-1", network: card.network, status: "draft" }),
  );
  const tools = buildPublicationCardTools({
    userId: "u",
    chatId: "c",
    dbService: {
      runWithTenant: (_: string, run: (tx: unknown) => unknown) => run({}),
    } as unknown as DbService,
    cardsRepository: { insertCard } as unknown as CardsRepository,
    turnCards: { add: () => undefined },
    groupId: "g",
    findReference: referenceFinder({
      earlier: ANTES,
      findAttachment: (ref) => Promise.resolve(ADJUNTOS[ref] ?? null),
    }),
    placePhotos,
    photoPermission: () => Promise.resolve(permiso),
  });
  const def = tools[toolName]!;
  const output = (await def.execute!(input, {
    toolCallId: "t",
    messages: [],
    context: {},
  })) as CardToolOutput;
  const model = await def.toModelOutput!({ toolCallId: "t", input, output });
  expect(insertCard).toHaveBeenCalledTimes(1);
  return {
    output,
    /** Las fotos que mandó poner, con su slide. */
    puestas: placePhotos.mock.calls[0]?.[1] ?? [],
    saved: insertCard.mock.calls[0]![1].content,
    model: (model as { value: Record<string, unknown> }).value,
  };
}

const VISUAL = { network: "instagram", caption: "c", hashtags: [], imagePrompt: "Una taza" };

// Medido con Luna el 2026-12-26: pidió 10, el output traía 5 y creó la card otra
// vez hasta agotar los pasos del turno.
describe("el tope de hashtags", () => {
  const con = (n: number) => Array.from({ length: n }, (_, i) => `t${String(i)}`);

  it("con más de 5 la card se crea con los primeros y el modelo se entera", async () => {
    const { saved, output, model } = await crear({ ...VISUAL, hashtags: con(10) });
    expect(saved.hashtags).toEqual(con(5));
    expect(output.hashtagsQuitados).toBe(5);
    expect(model).not.toHaveProperty("hashtagsQuitados");
    expect(model.aviso).toContain("máximo por publicación");
    expect(model.aviso).toContain("No lo crees otra vez");
  });

  it("con 5 no hay nada que avisar", async () => {
    const { saved, output, model } = await crear({ ...VISUAL, hashtags: con(5) });
    expect(saved.hashtags).toHaveLength(5);
    expect(output).not.toHaveProperty("hashtagsQuitados");
    expect(model).toEqual({ ...output, imagen: "todavía no la tiene" });
  });

  it("los escritos en el texto cuentan para el tope y no se repiten", async () => {
    const { saved, output } = await crear({
      ...VISUAL,
      caption: "Ven hoy #T0 y #otro",
      hashtags: con(5),
    });
    expect(saved.hashtags).toEqual(["t1", "t2", "t3"]);
    expect(output.hashtagsQuitados).toBe(1);
  });

  it("«#1» en el texto no es un hashtag y no quita lugar", async () => {
    const { saved, output } = await crear({
      ...VISUAL,
      caption: "Somos la cafetería #1 de Mérida",
      hashtags: con(5),
    });
    expect(saved.hashtags).toHaveLength(5);
    expect(output).not.toHaveProperty("hashtagsQuitados");
  });

  it("uno que solo se repetía en el texto no cuenta como quitado", async () => {
    const { saved, output } = await crear({ ...VISUAL, caption: "Ven #t0", hashtags: con(3) });
    expect(saved.hashtags).toEqual(["t1", "t2"]);
    expect(output).not.toHaveProperty("hashtagsQuitados");
  });

  it("si además falta la referencia, van los dos avisos", async () => {
    const { model } = await crear({ ...VISUAL, hashtags: con(6), referenciaEstilo: "zzz" });
    expect(model.aviso).toContain("no hay ninguna imagen");
    expect(model.aviso).toContain("máximo por publicación");
  });
});

describe("referenciaEstilo", () => {
  it("un adjunto del chat queda como la referencia de la card, y no como su imagen", async () => {
    const { saved, output, model } = await crear({ ...VISUAL, referenciaEstilo: FOTO });
    expect(saved).toMatchObject({ assetIds: [], styleReference: { attachmentId: FOTO } });
    expect(saved).not.toHaveProperty("referenciaEstilo");
    expect(output.content).toEqual(saved);
    expect(model).toEqual({ ...output, imagen: "todavía no la tiene" });
  });

  it("una generada en el chat, por su id corto, y también en un borrador de texto", async () => {
    const { saved } = await crear(
      { network: "linkedin", body: "b", hashtags: [], referenciaEstilo: LISTA.slice(0, 8) },
      "crear_borrador_texto",
    );
    expect(saved).toMatchObject({ archetype: "text_first", styleReference: { assetId: ASSET } });
  });

  it.each([
    [PDF, "no-encontrada", "no hay ninguna imagen"],
    ["zzz", "no-encontrada", "no hay ninguna imagen"],
    ["image.jpg", "ambigua", "varias fotos con ese nombre"],
    [EN_CURSO.slice(0, 8), "generando", "todavía se está generando"],
  ])("con %s la card se crea sin ella y el modelo se entera (%s)", async (ref, problem, why) => {
    const { saved, output, model } = await crear({ ...VISUAL, referenciaEstilo: ref });
    expect(saved).not.toHaveProperty("styleReference");
    expect(output.sinReferencia).toBe(problem);
    expect(model).not.toHaveProperty("sinReferencia");
    expect(model.aviso).toContain(why);
    expect(model.aviso).toContain("No lo crees otra vez");
  });

  it("sin referenciaEstilo no cambia nada", async () => {
    const { saved, output, model } = await crear(VISUAL);
    expect(saved).not.toHaveProperty("styleReference");
    expect(output).not.toHaveProperty("sinReferencia");
    expect(model).toEqual({ ...output, imagen: "todavía no la tiene" });
  });
});

// F12.9 PR6: «usa esta foto». Que se guarde en su slide, y que una que no está se diga.
describe("imagenesDelChat", () => {
  it("una es la imagen de la publicación", async () => {
    const { puestas, saved, output } = await crear({ ...VISUAL, imagenesDelChat: [FOTO] });
    expect(puestas).toEqual([{ photo: { attachmentId: FOTO }, slot: FIRST_SLIDE_ID }]);
    expect(saved).not.toHaveProperty("slides");
    expect(output).not.toHaveProperty("fotosQueFaltaron");
  });

  it("sin fotos no pone nada", async () => {
    expect((await crear(VISUAL)).puestas).toEqual([]);
  });

  it("varias son un carrusel en su orden, y lo que sobra queda descrito", async () => {
    const { puestas, saved } = await crear({
      ...VISUAL,
      imagenesDelChat: [LISTA, FOTO],
      carouselImagePrompts: ["Uno", "Dos", "Tres"],
    });
    const { slides } = saved as { slides: { id: string; imagePrompt?: string }[] };
    expect(slides).toHaveLength(3);
    expect(slides[2]!.imagePrompt).toBe("Tres");
    expect(puestas).toEqual([
      { photo: { assetId: ASSET }, slot: slides[0]!.id },
      { photo: { attachmentId: FOTO }, slot: slides[1]!.id },
    ]);
  });

  it("con «Nunca» o «Preguntar» en Herramientas, el borrador nace sin ella y se dice", async () => {
    const con = (permiso: ToolPermissionMode) =>
      crear({ ...VISUAL, imagenesDelChat: [FOTO] }, undefined, permiso);
    const nunca = await con("never");
    expect(nunca.puestas).toEqual([]);
    expect(nunca.model.aviso).toContain("Herramientas");
    const preguntar = await con("ask");
    expect(preguntar.puestas).toEqual([]);
    expect(preguntar.model.aviso).toContain("poner_imagen");
    // Un solo aviso para todas: una tarjeta por foto las pondría en el mismo slide.
    const dos = await crear({ ...VISUAL, imagenesDelChat: [FOTO, LISTA] }, undefined, "ask");
    expect(dos.model.aviso).toContain("2 de sus fotos no quedaron");
    expect(String(dos.model.aviso).match(/poner_imagen/g)).toHaveLength(1);
  });

  it("la que no se encuentra no se lleva el borrador, y el modelo lo sabe", async () => {
    const { puestas, output, model } = await crear({
      ...VISUAL,
      imagenesDelChat: ["ffffffff-9999-4999-8999-999999999999", FOTO, EN_CURSO],
    });
    expect(puestas).toHaveLength(1);
    expect(output.fotosQueFaltaron?.motivos).toEqual(["no-encontrada", "generando"]);
    expect(model.aviso).toContain("No lo crees otra vez");
  });
});
