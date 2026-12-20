import { describe, expect, it } from "vitest";
import { CREATE_IMAGE_TOOL_NAME, type CreateImageOutput } from "@presencia/shared";
import {
  buildCreateImageTool,
  type DirectImageRequester,
  type DirectImageResult,
  type EarlierProposal,
  type ReferenceAttachment,
} from "./image.tool.js";

// Pulido post-F12.7: `referencia` en crear_imagen. Lo que se cuida: que la
// imagen de partida se resuelva contra este chat, y que si no está no quede
// una propuesta que la dibuje de cero.

const FOTO = "aaaaaaaa-1111-4111-8111-111111111111";
const PDF = "bbbbbbbb-2222-4222-8222-222222222222";
const LISTA = "cccccccc-3333-4333-8333-333333333333";
const SIN_GENERAR = "dddddddd-4444-4444-8444-444444444444";
const ASSET = "eeeeeeee-5555-4555-8555-555555555555";

const ADJUNTOS: Record<string, ReferenceAttachment> = {
  // 3:2: de las tres proporciones, la más cercana es 16:9.
  [FOTO]: { id: FOTO, kind: "image", width: 1500, height: 1000 },
  "taza.jpg": { id: FOTO, kind: "image", width: 1500, height: 1000 },
  [PDF]: { id: PDF, kind: "pdf", width: null, height: null },
};

const ANTERIORES: EarlierProposal[] = [
  {
    proposalId: LISTA,
    description: "Taza de café",
    aspectRatio: "4:5",
    image: { assetId: ASSET, aspectRatio: "1:1" },
  },
  { proposalId: SIN_GENERAR, description: "Pan dulce", aspectRatio: "4:5" },
];

function setup(answer: DirectImageResult["kind"] = "started") {
  const calls: Parameters<DirectImageRequester["request"]>[0][] = [];
  const crear = buildCreateImageTool({
    chatId: "11111111-1111-4111-8111-111111111111",
    userMessage: { id: "22222222-2222-4222-8222-222222222222", text: "Quítale el fondo" },
    earlier: ANTERIORES,
    direct: {
      request: (input) => {
        calls.push(input);
        return Promise.resolve(
          answer === "started" || answer === "reused"
            ? { kind: answer, generation: { status: "generating" } }
            : { kind: answer },
        );
      },
    },
    findAttachment: (ref) => Promise.resolve(ADJUNTOS[ref] ?? null),
  })[CREATE_IMAGE_TOOL_NAME]!;
  const call = (input: Record<string, unknown>) =>
    crear.execute!({ descripcion: "Quita el fondo", proporcion: "4:5", ...input }, {
      toolCallId: "t",
      messages: [],
      context: undefined,
    } as never) as Promise<CreateImageOutput>;
  return { calls, call };
}

describe("crear_imagen con referencia", () => {
  it("un adjunto, por su id o su nombre: la propuesta lo guarda, con su proporción", async () => {
    for (const referencia of [FOTO, "taza.jpg"]) {
      const { call } = setup();
      expect(await call({ referencia, usoReferencia: "editar" })).toMatchObject({
        reference: { use: "edit", attachmentId: FOTO },
        aspectRatio: "16:9",
      });
    }
  });

  it("si el creator pidió otra proporción, manda la suya", async () => {
    const { call } = setup();
    expect(
      await call({
        referencia: FOTO,
        usoReferencia: "editar",
        proporcion: "1:1",
        cambiarProporcion: true,
      }),
    ).toMatchObject({ aspectRatio: "1:1" });
  });

  it("inspirar es otra escena: la proporción la elige el asistente", async () => {
    const { call } = setup();
    expect(await call({ referencia: FOTO, usoReferencia: "inspirar" })).toMatchObject({
      reference: { use: "inspire", attachmentId: FOTO },
      aspectRatio: "4:5",
    });
  });

  it("una imagen generada, por el id corto de su propuesta: parte de la elegida", async () => {
    const { call } = setup();
    expect(await call({ referencia: LISTA.slice(0, 8), usoReferencia: "editar" })).toMatchObject({
      reference: { use: "edit", assetId: ASSET },
      aspectRatio: "1:1",
    });
  });

  it("la directa manda la referencia al motor", async () => {
    const { call, calls } = setup();
    const out = await call({
      referencia: FOTO,
      usoReferencia: "editar",
      generarAhora: true,
      pedido: "Quítale el fondo",
    });
    expect(out).toMatchObject({ directa: true, reference: { attachmentId: FOTO } });
    expect(calls[0]).toMatchObject({ reference: { use: "edit", attachmentId: FOTO } });
  });

  it.each([
    ["no existe", { referencia: "otra-foto.jpg", usoReferencia: "editar" }, "no-encontrada"],
    ["no es imagen", { referencia: PDF, usoReferencia: "editar" }, "no-encontrada"],
    ["no dice cuál", { usoReferencia: "editar" }, "no-encontrada"],
    ["es de una propuesta sin imagen", { referencia: SIN_GENERAR }, "sin-imagen"],
  ])("%s: no queda propuesta ni se pide nada", async (_caso, input, sinReferencia) => {
    const { call, calls } = setup();
    const out = await call({ ...input, generarAhora: true, pedido: "Quítale el fondo" });
    expect(out).toEqual({ proposalId: null, sinReferencia });
    expect(calls).toHaveLength(0);
  });

  it("no encontrarla no gasta el tope del mensaje: se puede corregir el id", async () => {
    const { call } = setup();
    for (let i = 0; i < 3; i++) await call({ referencia: "mal", usoReferencia: "editar" });
    expect(await call({ referencia: FOTO, usoReferencia: "editar" })).toMatchObject({
      reference: { attachmentId: FOTO },
    });
  });

  it("se borró justo al pedirla: no deja una propuesta que ya no se puede generar", async () => {
    const { call } = setup("reference-gone");
    expect(
      await call({
        referencia: FOTO,
        usoReferencia: "editar",
        generarAhora: true,
        pedido: "Quítale el fondo",
      }),
    ).toEqual({ proposalId: null, sinReferencia: "no-encontrada" });
  });

  it("cambiar una imagen ya lista es otra imagen, aunque pase propuestaAnterior", async () => {
    const { call, calls } = setup();
    const out = await call({
      descripcion: "Taza de café",
      referencia: LISTA,
      usoReferencia: "editar",
      propuestaAnterior: LISTA,
      generarAhora: true,
      pedido: "Quítale el fondo",
    });
    expect(out).toMatchObject({ directa: true, reference: { assetId: ASSET } });
    expect(calls[0]!.requestId).not.toBe(LISTA);
  });
});
