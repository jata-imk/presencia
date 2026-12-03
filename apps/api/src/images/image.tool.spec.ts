import { describe, expect, it } from "vitest";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  type CreateImageOutput,
} from "@presencia/shared";
import { buildCreateImageTool } from "./image.tool.js";

// F12 PR11a-2b: la tool solo propone. No recibe dependencias, así que no
// tiene cómo tocar la base ni cobrar: lo que se prueba aquí es el contrato
// (el mismo que pinta la web) y el tope por turno.

const options = { toolCallId: "t", messages: [], abortSignal: undefined, context: {} };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const proponer = (
  crear = buildCreateImageTool()[CREATE_IMAGE_TOOL_NAME]!,
  descripcion = "Fondo de acuarela lila",
) => crear.execute!({ descripcion, proporcion: "4:5" }, options) as Promise<CreateImageOutput>;

describe("buildCreateImageTool", () => {
  it("devuelve exactamente el contrato de la propuesta, con una llave nueva", async () => {
    const antes = Date.now();
    const out = await proponer();
    expect(Object.keys(out).sort()).toEqual([
      "aspectRatio",
      "description",
      "proposalId",
      "proposedAt",
    ]);
    if (out.proposalId === null) throw new Error("debía proponer");
    expect(out.proposalId).toMatch(UUID);
    expect(out.description).toBe("Fondo de acuarela lila");
    expect(out.aspectRatio).toBe("4:5");
    expect(Date.parse(out.proposedAt)).toBeGreaterThanOrEqual(antes - 1);
    expect(new Date(out.proposedAt).toISOString()).toBe(out.proposedAt);
  });

  it(`la propuesta ${String(IMAGE_PROPOSALS_PER_TURN + 1)} del turno no se registra`, async () => {
    const crear = buildCreateImageTool()[CREATE_IMAGE_TOOL_NAME]!;
    const outs: CreateImageOutput[] = [];
    for (let i = 0; i <= IMAGE_PROPOSALS_PER_TURN; i++) outs.push(await proponer(crear));
    const ids = outs.slice(0, IMAGE_PROPOSALS_PER_TURN).map((o) => o.proposalId);
    expect(new Set(ids).size).toBe(IMAGE_PROPOSALS_PER_TURN);
    expect(outs.at(-1)).toEqual({ proposalId: null, limite: true });
  });

  it("cada turno arma la suya: el tope no pasa de un turno a otro", async () => {
    const primero = buildCreateImageTool()[CREATE_IMAGE_TOOL_NAME]!;
    for (let i = 0; i < IMAGE_PROPOSALS_PER_TURN; i++) await proponer(primero);
    const out = await proponer();
    expect(out.proposalId).not.toBeNull();
  });

  it("al modelo le dice que la propuesta todavía no existe", async () => {
    const crear = buildCreateImageTool()[CREATE_IMAGE_TOOL_NAME]!;
    const out = await proponer(crear);
    const visto = await crear.toModelOutput!({ toolCallId: "t", input: {}, output: out });
    expect(visto).toMatchObject({ type: "text" });
    const texto = (visto as { value: string }).value;
    expect(texto).toContain("Todavía NO existe");
    expect(texto).toContain("No digas que ya la generaste");
  });

  it("pasado el tope, al modelo le dice que no la registró", async () => {
    const crear = buildCreateImageTool()[CREATE_IMAGE_TOOL_NAME]!;
    const visto = await crear.toModelOutput!({
      toolCallId: "t",
      input: {},
      output: { proposalId: null, limite: true },
    });
    expect((visto as { value: string }).value).toContain("No se registró esta propuesta");
  });
});
