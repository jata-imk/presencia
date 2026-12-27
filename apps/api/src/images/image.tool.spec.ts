import { describe, expect, it } from "vitest";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  type CreateImageOutput,
  type CreateImageRequest,
  type LibraryGenerationStatus,
} from "@presencia/shared";
import { directRequestId } from "./direct-quote.js";
import type { EarlierProposal } from "./find-reference.js";
import {
  buildCreateImageTool,
  type DirectImageRequester,
  type DirectImageResult,
} from "./image.tool.js";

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

// F12 PR11b: la generación directa. El modelo decide si es una orden; la
// tool solo revisa la cita, una por mensaje, y le pasa al motor (aquí un
// falso) la cuota y el tope.
describe("buildCreateImageTool con generación directa", () => {
  const CHAT = "11111111-1111-4111-8111-111111111111";
  const MSG = {
    id: "22222222-2222-4222-8222-222222222222",
    text: "Genérame una imagen de un atardecer, porfa",
  };
  const ANTERIOR = {
    proposalId: "abcdef12-3456-4789-8abc-def012345678",
    description: "Fondo lila",
    aspectRatio: "4:5" as const,
  };
  /** Lo que manda el modelo para generar ESA tal cual: su descripción y su proporción. */
  const ESA = { descripcion: ANTERIOR.description, proporcion: ANTERIOR.aspectRatio };

  function setup(
    answer: DirectImageResult["kind"] = "started",
    status: LibraryGenerationStatus = "generating",
    /** Lo que ya salió de este mensaje (una respuesta rehecha). */
    started?: string[],
    /** «Crear una imagen» del menú ＋, y lo que cambia de la propuesta anterior. */
    chip: CreateImageRequest | null = null,
    earlier: Partial<EarlierProposal> = {},
  ) {
    const calls: Parameters<DirectImageRequester["request"]>[0][] = [];
    const direct: DirectImageRequester = {
      ...(started ? { startedForMessage: () => Promise.resolve(started) } : {}),
      request: (input) => {
        calls.push(input);
        return Promise.resolve(
          answer === "started" || answer === "reused"
            ? { kind: answer, generation: { status } }
            : { kind: answer },
        );
      },
    };
    const crear = buildCreateImageTool({
      chatId: CHAT,
      userMessage: MSG,
      earlier: [{ ...ANTERIOR, ...earlier }],
      direct,
      chip,
    })[CREATE_IMAGE_TOOL_NAME]!;
    const call = (input: Record<string, unknown>) =>
      crear.execute!(
        { descripcion: "Atardecer en el malecón", proporcion: "16:9", ...input },
        options,
      ) as Promise<CreateImageOutput>;
    const forModel = async (output: CreateImageOutput) =>
      ((await crear.toModelOutput!({ toolCallId: "t", input: {}, output })) as { value: string })
        .value;
    return { calls, call, forModel };
  }

  it("con la cita en el mensaje, la genera ya con la llave del mensaje", async () => {
    const { calls, call, forModel } = setup();
    const out = await call({ generarAhora: true, pedido: "genérame una imagen" });
    expect(out).toMatchObject({ directa: true, proposalId: directRequestId(CHAT, MSG.id) });
    expect(calls).toEqual([
      {
        requestId: directRequestId(CHAT, MSG.id),
        description: "Atardecer en el malecón",
        aspectRatio: "16:9",
        reuse: ["generating", "done", "deleted"],
        keepRequested: false,
        reference: null,
      },
    ]);
    const texto = await forModel(out);
    expect(texto).toContain("generándose ahora");
    expect(texto).toContain("Todavía NO está lista");
    expect(texto).toContain("No digas que ya la generaste, que ya está lista");
    expect(texto).not.toContain("Estado hoy: lista");
  });

  it("dos a la vez en el mismo paso: sale una, la otra queda como propuesta", async () => {
    for (const started of [undefined, []]) {
      const { calls, call } = setup("started", "generating", started);
      const orden = { generarAhora: true, pedido: "genérame una imagen" };
      const [a, b] = await Promise.all([
        call({ ...orden, descripcion: "El mar en Progreso" }),
        call({ ...orden, descripcion: "La selva en Valladolid" }),
      ]);
      expect(calls).toHaveLength(1);
      expect(a).toMatchObject({ directa: true });
      expect(b).toMatchObject({ sinGenerar: "una-por-mensaje" });
      expect(b.proposalId).not.toBe(a.proposalId);
    }
  });

  it("rehecha: si la de este mensaje ya salió, no dice que se está generando", async () => {
    for (const [status, reusada, frase] of [
      ["done", "lista", "Está lista"],
      ["deleted", "eliminada", "la borró de su Biblioteca"],
      ["generating", undefined, "generándose ahora"],
    ] as const) {
      const { call, forModel } = setup("reused", status);
      const out = await call({ generarAhora: true, pedido: "genérame una imagen" });
      expect(out).toMatchObject({ directa: true });
      expect((out as { reusada?: string }).reusada).toBe(reusada);
      const texto = await forModel(out);
      expect(texto).toContain(frase);
      if (reusada) expect(texto).not.toContain("generándose ahora");
    }
  });

  it("sin la cita, queda como propuesta y no llama al motor", async () => {
    const { calls, call, forModel } = setup();
    const out = await call({ generarAhora: true, pedido: "házmela ya" });
    expect(calls).toHaveLength(0);
    expect(out).toMatchObject({ sinGenerar: "cita" });
    expect(out).not.toHaveProperty("directa");
    expect(out.proposalId).not.toBe(directRequestId(CHAT, MSG.id));
    expect(await forModel(out)).toContain("No la vuelvas a pedir en este mensaje");
  });

  it("sin pedido tampoco: la orden tiene que venir de su texto", async () => {
    const { calls, call } = setup();
    expect(await call({ generarAhora: true })).toMatchObject({ sinGenerar: "cita" });
    expect(calls).toHaveLength(0);
  });

  it("una directa por mensaje: la segunda queda como propuesta", async () => {
    const { calls, call, forModel } = setup();
    await call({ generarAhora: true, pedido: "genérame una imagen" });
    const segunda = await call({ generarAhora: true, pedido: "genérame una imagen" });
    expect(calls).toHaveLength(1);
    expect(segunda).toMatchObject({ sinGenerar: "una-por-mensaje" });
    expect(await forModel(segunda)).toContain("una por mensaje");
  });

  it.each([
    ["quota", "cuota", "no tiene cuota"],
    ["full", "tope", "el máximo de imágenes generándose"],
    ["error", "error", "una falla nuestra"],
  ] as const)("si el motor contesta %s, queda como propuesta (%s)", async (kind, reason, text) => {
    const { call, forModel } = setup(kind);
    const out = await call({ generarAhora: true, pedido: "genérame una imagen" });
    // Con la llave del mensaje: su "Generar" pide justo esta.
    expect(out).toMatchObject({ sinGenerar: reason, proposalId: directRequestId(CHAT, MSG.id) });
    const texto = await forModel(out);
    expect(texto).toContain(text);
    expect(texto).toContain('Quedó como propuesta con el botón "Generar"');
  });

  it("sin generarAhora solo propone, aunque haya motor", async () => {
    const { calls, call } = setup();
    const out = await call({});
    expect(calls).toHaveLength(0);
    expect(out).not.toHaveProperty("directa");
    expect(out).not.toHaveProperty("sinGenerar");
  });

  it("sin motor, generarAhora se ignora y propone", async () => {
    const crear = buildCreateImageTool({
      chatId: CHAT,
      userMessage: MSG,
      earlier: [],
      direct: null,
    })[CREATE_IMAGE_TOOL_NAME]!;
    const out = (await crear.execute!(
      {
        descripcion: "Atardecer",
        proporcion: "1:1",
        generarAhora: true,
        pedido: "genérame una imagen",
      },
      options,
    )) as CreateImageOutput;
    expect(out).not.toHaveProperty("directa");
    expect(out).not.toHaveProperty("sinGenerar");
  });

  it("la directa cuenta en el tope de bloques del turno", async () => {
    const { call } = setup();
    await call({ generarAhora: true, pedido: "genérame una imagen" });
    await call({});
    expect(await call({})).toEqual({ proposalId: null, limite: true });
  });

  it("genera una propuesta anterior por su id corto, sin abrir otro bloque", async () => {
    const { calls, call, forModel } = setup();
    const out = await call({
      generarAhora: true,
      pedido: "un atardecer, porfa",
      ...ESA,
      propuestaAnterior: "abcdef12",
    });
    expect(out).toEqual({
      proposalId: null,
      generaPropuesta: ANTERIOR.proposalId,
      estado: "generando",
    });
    expect(calls[0]).toMatchObject({
      requestId: ANTERIOR.proposalId,
      description: "Fondo lila",
      aspectRatio: "4:5",
      reuse: ["generating", "done"],
      keepRequested: true,
    });
    expect(await forModel(out)).toContain("Se está generando ahora la imagen abcdef12");
    // Y sigue habiendo lugar para dos bloques: no abrió ninguno.
    await call({});
    expect((await call({})).proposalId).not.toBeNull();
  });

  it("si esa propuesta ya estaba lista, lo dice y no presume otra", async () => {
    const { call, forModel } = setup("reused", "done");
    const out = await call({
      generarAhora: true,
      pedido: "un atardecer, porfa",
      ...ESA,
      propuestaAnterior: "abcdef12",
    });
    expect(out).toMatchObject({ estado: "lista" });
    expect(await forModel(out)).toContain("ya estaba lista");
  });

  it("la propuesta anterior también exige la cita", async () => {
    const { calls, call } = setup();
    const out = await call({
      ...ESA,
      generarAhora: true,
      pedido: "dale",
      propuestaAnterior: "abcdef12",
    });
    expect(calls).toHaveLength(0);
    expect(out).toEqual({
      proposalId: null,
      generaPropuesta: ANTERIOR.proposalId,
      sinGenerar: "cita",
    });
  });

  it("un id que no es de ninguna propuesta no adivina: queda como propuesta nueva", async () => {
    const { calls, call, forModel } = setup();
    const out = await call({
      generarAhora: true,
      pedido: "un atardecer, porfa",
      propuestaAnterior: "99999999",
    });
    expect(calls).toHaveLength(0);
    expect(out).toMatchObject({ sinGenerar: "no-encontrada" });
    expect(out).not.toHaveProperty("directa");
    expect(await forModel(out)).toContain("no es de ninguna propuesta");
  });

  describe("una propuesta anterior con otra cosa es una imagen nueva (QA de F12)", () => {
    it("con otra descripción genera la nueva, en su bloque, y no la de antes", async () => {
      const { calls, call, forModel } = setup();
      const out = await call({
        descripcion: "Atardecer en el malecón de Progreso con palmeras",
        proporcion: "4:5",
        generarAhora: true,
        pedido: "un atardecer, porfa",
        propuestaAnterior: "abcdef12",
      });
      expect(out).toMatchObject({ directa: true, proposalId: directRequestId(CHAT, MSG.id) });
      expect(out).not.toHaveProperty("generaPropuesta");
      expect(calls).toEqual([
        {
          requestId: directRequestId(CHAT, MSG.id),
          description: "Atardecer en el malecón de Progreso con palmeras",
          aspectRatio: "4:5",
          reuse: ["generating", "done", "deleted"],
          keepRequested: false,
          reference: null,
        },
      ]);
      expect(await forModel(out)).toContain("Atardecer en el malecón de Progreso con palmeras");
    });

    it("con otra proporción también", async () => {
      const { calls, call } = setup();
      const out = await call({
        descripcion: ANTERIOR.description,
        proporcion: "16:9",
        generarAhora: true,
        pedido: "un atardecer, porfa",
        propuestaAnterior: "abcdef12",
      });
      expect(out).toMatchObject({ directa: true, aspectRatio: "16:9" });
      expect(calls[0]).toMatchObject({
        requestId: directRequestId(CHAT, MSG.id),
        keepRequested: false,
      });
    });

    it("sin la cita queda como propuesta nueva, no como la anterior", async () => {
      const { calls, call } = setup();
      const out = await call({
        descripcion: "Fondo lila sin texto",
        proporcion: "4:5",
        generarAhora: true,
        pedido: "dale",
        propuestaAnterior: "abcdef12",
      });
      expect(calls).toHaveLength(0);
      expect(out).toMatchObject({ sinGenerar: "cita", description: "Fondo lila sin texto" });
      expect(out.proposalId).not.toBeNull();
    });

    it("mayúsculas, acentos, espacios y comillas no la vuelven otra", async () => {
      const crear = buildCreateImageTool({
        chatId: CHAT,
        userMessage: MSG,
        earlier: [{ ...ANTERIOR, description: 'Un "café" en Mérida,  al amanecer' }],
        direct: {
          request: () => Promise.resolve({ kind: "started", generation: { status: "generating" } }),
        },
      })[CREATE_IMAGE_TOOL_NAME]!;
      const out = (await crear.execute!(
        {
          // Como la ve el modelo, pasada por safeName: comillas simples.
          descripcion: "un 'cafe' en merida al amanecer",
          proporcion: "4:5",
          generarAhora: true,
          pedido: "un atardecer, porfa",
          propuestaAnterior: "abcdef12",
        },
        options,
      )) as CreateImageOutput;
      expect(out).toMatchObject({ proposalId: null, generaPropuesta: ANTERIOR.proposalId });
    });

    /** La tool con una propuesta anterior a la medida y un motor que siempre arranca. */
    function conAnterior(anterior: EarlierProposal) {
      const calls: Parameters<DirectImageRequester["request"]>[0][] = [];
      const crear = buildCreateImageTool({
        chatId: CHAT,
        userMessage: MSG,
        earlier: [anterior],
        direct: {
          request: (input) => {
            calls.push(input);
            return Promise.resolve({ kind: "started", generation: { status: "generating" } });
          },
        },
      })[CREATE_IMAGE_TOOL_NAME]!;
      const call = (descripcion: string, proporcion: string) =>
        crear.execute!(
          {
            descripcion,
            proporcion,
            generarAhora: true,
            pedido: "un atardecer, porfa",
            propuestaAnterior: "abcdef12",
          },
          options,
        ) as Promise<CreateImageOutput>;
      return { calls, call };
    }

    it("editada en la web: copiar con lo que se generó también es ESA (review del PR)", async () => {
      const { calls, call } = conAnterior({
        ...ANTERIOR,
        generated: { description: "Fondo lila con flores", aspectRatio: "16:9" },
      });
      const out = await call("Fondo lila con flores", "16:9");
      expect(out).toMatchObject({ proposalId: null, generaPropuesta: ANTERIOR.proposalId });
      expect(calls[0]).toMatchObject({ requestId: ANTERIOR.proposalId, keepRequested: true });
    });

    it("la copia recortada del resumen también es ESA; un pedazo corto no", async () => {
      const larga = `Una taza de café de olla humeante ${"sobre una barra de madera clara ".repeat(15)}`;
      const recortada = larga.slice(0, 300);
      expect(
        await conAnterior({ ...ANTERIOR, description: larga }).call(recortada, "4:5"),
      ).toMatchObject({ generaPropuesta: ANTERIOR.proposalId });
      // "Quítale el final" con poco texto: es un cambio.
      expect(
        await conAnterior({ ...ANTERIOR, description: larga }).call(larga.slice(0, 60), "4:5"),
      ).toMatchObject({ directa: true });
    });
  });

  // 2026-12-26: el permiso es haber prendido el chip, no unas palabras.
  describe("con el chip «Crear una imagen»", () => {
    const CHIP = { generator: "google:gemini-nano-banana-3" };

    it("genera sin generarAhora ni cita, con el generador del chip, y el part lo guarda", async () => {
      const { calls, call } = setup("started", "generating", undefined, CHIP);
      const out = await call({});
      expect(calls).toEqual([
        expect.objectContaining({ requestId: directRequestId(CHAT, MSG.id), ...CHIP }),
      ]);
      expect(out).toMatchObject({ directa: true, ...CHIP });
    });

    it("sin generador en el chip no manda ninguno: va el predeterminado", async () => {
      const { calls, call } = setup("started", "generating", undefined, {});
      const out = await call({});
      expect(out).toMatchObject({ directa: true });
      expect(calls[0]).not.toHaveProperty("generator");
      expect(out).not.toHaveProperty("generator");
    });

    it("la segunda del mensaje queda como propuesta, también si van en el mismo paso", async () => {
      const { calls, call } = setup("started", "generating", undefined, CHIP);
      const [a, b] = await Promise.all([call({}), call({ descripcion: "La selva" })]);
      expect(calls).toHaveLength(1);
      expect(a).toMatchObject({ directa: true });
      expect(b).toMatchObject({ sinGenerar: "una-por-mensaje", ...CHIP });
    });

    it.each([
      ["quota", "cuota"],
      ["full", "tope"],
    ] as const)(
      "si el motor contesta %s, la propuesta recuerda el generador",
      async (kind, por) => {
        const { call } = setup(kind, "generating", undefined, CHIP);
        expect(await call({})).toMatchObject({ sinGenerar: por, ...CHIP });
      },
    );

    it("una propuesta sin generar se genera en su bloque, con el generador del chip", async () => {
      const { calls, call } = setup("started", "generating", undefined, CHIP, {
        generator: "openai:gpt-image-2.6-sunburst",
      });
      const out = await call({ ...ESA, propuestaAnterior: "abcdef12" });
      expect(out).toMatchObject({ generaPropuesta: ANTERIOR.proposalId, estado: "generando" });
      expect(calls).toEqual([
        expect.objectContaining({ requestId: ANTERIOR.proposalId, keepRequested: true, ...CHIP }),
      ]);
    });

    it("una que ya tiene imagen es otra: no contesta que ya estaba lista", async () => {
      const { calls, call } = setup("started", "generating", undefined, CHIP, {
        image: { assetId: "a", aspectRatio: "4:5", versions: ["a"] },
      });
      const out = await call({ ...ESA, propuestaAnterior: "abcdef12" });
      expect(out).toMatchObject({ directa: true, proposalId: directRequestId(CHAT, MSG.id) });
      expect(calls).toEqual([expect.objectContaining({ keepRequested: false })]);
    });

    it("una que se está dibujando también es otra (review de #284)", async () => {
      const { calls, call } = setup("started", "generating", undefined, CHIP, {
        imageUnavailable: "generando",
        generator: "openai:gpt-image-2.6-sunburst",
      });
      const out = await call({ ...ESA, propuestaAnterior: "abcdef12" });
      expect(out).toMatchObject({ directa: true, proposalId: directRequestId(CHAT, MSG.id) });
      expect(calls).toEqual([expect.objectContaining({ keepRequested: false, ...CHIP })]);
    });

    it("al repetirla va la descripción completa, no el pedazo que ve el modelo (review de #284)", async () => {
      const description = `${"Una marquesita recién hecha en el parque ".repeat(8)}con luces rojas`;
      const { calls, call } = setup("started", "generating", undefined, CHIP, {
        image: { assetId: "a", aspectRatio: "4:5", versions: ["a"] },
        generated: { description, aspectRatio: "4:5" },
      });
      const out = await call({
        descripcion: description.slice(0, 300),
        proporcion: "4:5",
        propuestaAnterior: "abcdef12",
      });
      expect(calls).toEqual([expect.objectContaining({ description })]);
      expect(out).toMatchObject({ directa: true, description });
    });

    it("al repetirla parte de la misma foto, aunque el modelo no la nombre (review de #284)", async () => {
      const reference = { use: "edit" as const, attachmentId: "foto" };
      const { calls, call } = setup("started", "generating", undefined, CHIP, {
        image: { assetId: "a", aspectRatio: "4:5", versions: ["a"] },
        reference,
      });
      const out = await call({ ...ESA, propuestaAnterior: "abcdef12" });
      expect(calls).toEqual([expect.objectContaining({ reference, keepRequested: false })]);
      expect(out).toMatchObject({ directa: true, reference });
      // Con otra descripción es otra imagen, y la foto la tiene que nombrar.
      const otra = setup("started", "generating", undefined, CHIP, {
        image: { assetId: "a", aspectRatio: "4:5", versions: ["a"] },
        reference,
      });
      await otra.call({ ...ESA, descripcion: "Un cenote", propuestaAnterior: "abcdef12" });
      expect(otra.calls).toEqual([expect.objectContaining({ reference: null })]);
    });

    it("un id que no es de ninguna propuesta no la detiene", async () => {
      const { call } = setup("started", "generating", undefined, CHIP);
      expect(await call({ propuestaAnterior: "99999999" })).toMatchObject({ directa: true });
    });
  });

  it("sin chip, la propuesta anterior lleva el generador con que nació", async () => {
    const { calls, call } = setup("started", "generating", undefined, null, {
      generator: "google:gemini-nano-banana-3",
    });
    await call({
      ...ESA,
      propuestaAnterior: "abcdef12",
      generarAhora: true,
      pedido: "genérame una imagen",
    });
    expect(calls[0]).toMatchObject({ generator: "google:gemini-nano-banana-3" });
  });

  it("una palabra suelta como cita no genera", async () => {
    const { calls, call } = setup();
    const out = await call({ generarAhora: true, pedido: "una" });
    expect(calls).toHaveLength(0);
    expect(out).toMatchObject({ sinGenerar: "cita" });
  });

  describe("rehecha por el otro camino (review del PR 11b)", () => {
    it("la primera vez generó una anterior: ahora una nueva no sale", async () => {
      const { calls, call } = setup("started", "generating", [ANTERIOR.proposalId]);
      const out = await call({ generarAhora: true, pedido: "un atardecer, porfa" });
      expect(calls).toHaveLength(0);
      expect(out).toMatchObject({ sinGenerar: "una-por-mensaje" });
    });

    it("la primera vez generó una nueva: ahora la anterior no sale", async () => {
      const { calls, call } = setup("started", "generating", [directRequestId(CHAT, MSG.id)]);
      const out = await call({
        generarAhora: true,
        pedido: "un atardecer, porfa",
        ...ESA,
        propuestaAnterior: "abcdef12",
      });
      expect(calls).toHaveLength(0);
      expect(out).toMatchObject({ sinGenerar: "una-por-mensaje" });
    });

    it("la misma que ya salió no cuenta: se reusa", async () => {
      const llave = directRequestId(CHAT, MSG.id);
      const { calls, call } = setup("reused", "generating", [llave]);
      const out = await call({ generarAhora: true, pedido: "un atardecer, porfa" });
      expect(calls).toHaveLength(1);
      expect(out).toMatchObject({ directa: true, proposalId: llave });
    });
  });
});
