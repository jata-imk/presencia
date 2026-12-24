import { describe, expect, it, vi } from "vitest";
import type { CardContent, CardToolOutput, SocialNetwork } from "@presencia/shared";
import type { DbService } from "../db/db.service.js";
import {
  referenceFinder,
  type EarlierProposal,
  type ReferenceAttachment,
} from "../images/find-reference.js";
import type { CardsRepository } from "./cards.repository.js";
import { buildPublicationCardTools } from "./publication-card.tools.js";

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

async function crear(input: Record<string, unknown>, toolName = "crear_borrador_visual") {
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
    saved: insertCard.mock.calls[0]![1].content,
    model: (model as { value: Record<string, unknown> }).value,
  };
}

const VISUAL = { network: "instagram", caption: "c", hashtags: [], imagePrompt: "Una taza" };

describe("referenciaEstilo", () => {
  it("un adjunto del chat queda como la referencia de la card, y no como su imagen", async () => {
    const { saved, output, model } = await crear({ ...VISUAL, referenciaEstilo: FOTO });
    expect(saved).toMatchObject({ assetIds: [], styleReference: { attachmentId: FOTO } });
    expect(saved).not.toHaveProperty("referenciaEstilo");
    expect(output.content).toEqual(saved);
    expect(model).toEqual({ ...output });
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
    expect(model).toEqual({ ...output });
  });
});
