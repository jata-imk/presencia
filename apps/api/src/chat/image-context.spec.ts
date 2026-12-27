import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";
import {
  CREATE_IMAGE_TOOL_NAME,
  type CreateImageOutput,
  type ImageAspectRatio,
  type LibraryGenerationDto,
} from "@presencia/shared";
import { proposalWith } from "../test-support/proposal-images.js";
import {
  SUMMARIZED_IMAGES_SHOWN,
  earlierProposalsIn,
  lastUserMessage,
  stateOf,
  imageProposalForModel,
  imageProposalIdsIn,
  imageProposalLines,
  summarizedImagesBlock,
  withLiveImages,
  type CreateImageModelOutput,
  type ImageForContext,
} from "./image-context.js";
import type { HistorySummary } from "./history-window.js";
import { transcriptForSummary } from "./history-compaction.js";
import { transcriptForTitle } from "./chat-title.js";

const PROPUESTA = "11111111-1111-4111-8111-111111111111";
const OTRA = "22222222-2222-4222-8222-222222222222";

function propuesta(
  proposalId: string,
  description = "Fondo lila",
  aspectRatio: ImageAspectRatio = "4:5",
) {
  const output: CreateImageOutput = {
    proposalId,
    description,
    aspectRatio,
    proposedAt: "2026-12-01T18:00:00.000Z",
  };
  return {
    type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
    toolCallId: `c-${proposalId}`,
    state: "output-available",
    input: { descripcion: description, proporcion: aspectRatio },
    output,
  } as unknown as UIMessage["parts"][number];
}

const usuario = (id: string, text = "hola"): UIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});
const asistente = (id: string, ...parts: UIMessage["parts"]): UIMessage => ({
  id,
  role: "assistant",
  parts,
});

/** Una propuesta con una sola generación (por defecto, lista). */
const generacion = (over: Partial<LibraryGenerationDto> = {}): ImageForContext =>
  proposalWith(over);

function salidaDe(messages: UIMessage[], index = 0): CreateImageModelOutput {
  const part = messages
    .flatMap((m) => m.parts)
    .filter((p) => p.type === `tool-${CREATE_IMAGE_TOOL_NAME}`)[index] as unknown as {
    output: CreateImageModelOutput;
  };
  return part.output;
}

describe("stateOf", () => {
  it.each([
    ["generating", "generando"],
    ["done", "lista"],
    ["failed", "fallo"],
    ["blocked", "rechazada"],
    ["deleted", "eliminada"],
  ] as const)("%s → %s", (status, estado) => {
    expect(stateOf(PROPUESTA, new Map([[PROPUESTA, generacion({ status })]]))).toBe(estado);
  });

  it("sin generación es una propuesta; sin lectura, desconocido", () => {
    expect(stateOf(PROPUESTA, new Map())).toBe("propuesta");
    expect(stateOf(PROPUESTA, null)).toBe("desconocido");
  });
});

describe("withLiveImages", () => {
  const chat = [
    usuario("u1"),
    asistente("a1", { type: "text", text: "Va." }, propuesta(PROPUESTA)),
  ];

  it("pega el estado de hoy a cada propuesta, sin tocar lo demás", () => {
    const out = withLiveImages(chat, new Map([[PROPUESTA, generacion()]]));
    expect(salidaDe(out).estado).toBe("lista");
    expect(out[0]).toBe(chat[0]);
    expect(out[1]!.parts[0]).toBe(chat[1]!.parts[0]);
    // Lo guardado no cambia.
    expect(salidaDe(chat).estado).toBeUndefined();
  });

  it("con lo que se generó, si el creator la editó antes del clic", () => {
    const out = withLiveImages(
      chat,
      new Map([[PROPUESTA, generacion({ description: "Fondo azul", aspectRatio: "1:1" })]]),
    );
    expect(salidaDe(out)).toMatchObject({
      estado: "lista",
      descripcionGenerada: "Fondo azul",
      proporcionGenerada: "1:1",
    });
    expect(imageProposalForModel(salidaDe(out))).toContain(
      'otra descripción, que escribió el creator: "Fondo azul"',
    );
  });

  it("si la lectura falló, desconocido", () => {
    expect(salidaDe(withLiveImages(chat, null)).estado).toBe("desconocido");
  });

  it("no toca la propuesta pasada del tope ni una parte a medias", () => {
    const limite = {
      type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
      toolCallId: "x",
      state: "output-available",
      input: {},
      output: { proposalId: null, limite: true },
    } as unknown as UIMessage["parts"][number];
    const aMedias = {
      type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
      toolCallId: "y",
      state: "input-available",
      input: {},
    } as unknown as UIMessage["parts"][number];
    const mensajes = [asistente("a", limite, aMedias)];
    const out = withLiveImages(mensajes, new Map());
    expect(out[0]!.parts[1]).toBe(aMedias);
    expect(imageProposalIdsIn(mensajes)).toEqual([]);
    // La del tope, en un turno anterior, se lee en pasado (review del PR 11a-2b).
    const pasada = (out[0]!.parts[0] as unknown as { output: CreateImageModelOutput }).output;
    expect(pasada).toMatchObject({ proposalId: null, limite: true, pasada: true });
    expect(imageProposalForModel(pasada)).toContain("no se registró y no existe");
    expect(imageProposalForModel({ proposalId: null, limite: true })).toContain("en este mensaje");
  });
});

// Pulido post-F12.7: la imagen de la que parte.
describe("imagen de partida", () => {
  const base = {
    proposalId: PROPUESTA,
    description: "Quita el fondo",
    aspectRatio: "4:5",
    proposedAt: "2026-12-01T18:00:00.000Z",
  } as const;

  it("la línea dice de cuál parte y cómo, también días después", () => {
    const reference = { use: "edit", attachmentId: OTRA } as const;
    for (const output of [
      { ...base, reference },
      { ...base, reference, estado: "lista" as const },
    ]) {
      const texto = imageProposalForModel(output);
      expect(texto).toContain("Es una edición de la imagen que adjuntó el creator");
      expect(texto).toContain(OTRA);
    }
    expect(
      imageProposalForModel({ ...base, reference: { use: "inspire", assetId: OTRA } }),
    ).toContain("Toma el estilo de una imagen que ya se había generado aquí");
    expect(imageProposalForModel(base)).not.toContain("el generador la recibe");
  });

  it("la que no se encontró: qué decir hoy, y en pasado después", () => {
    expect(imageProposalForModel({ proposalId: null, sinReferencia: "no-encontrada" })).toContain(
      "No propongas otra desde cero en su lugar sin decírselo",
    );
    expect(imageProposalForModel({ proposalId: null, sinReferencia: "sin-imagen" })).toContain(
      "sin referencia",
    );
    const part = {
      type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
      toolCallId: "x",
      state: "output-available",
      input: {},
      output: { proposalId: null, sinReferencia: "no-encontrada" },
    } as unknown as UIMessage["parts"][number];
    const mensajes = [asistente("a", part)];
    expect(imageProposalIdsIn(mensajes)).toEqual([]);
    expect(earlierProposalsIn(mensajes)).toEqual([]);
    const pasada = salidaDe(withLiveImages(mensajes, new Map()));
    expect(imageProposalForModel(pasada)).toContain("En ese mensaje");
  });
});

describe("imageProposalForModel", () => {
  const base = {
    proposalId: PROPUESTA,
    description: "Fondo lila",
    aspectRatio: "4:5",
    proposedAt: "2026-12-01T18:00:00.000Z",
  } as const;

  it("la recién propuesta no existe todavía", () => {
    const texto = imageProposalForModel(base);
    expect(texto).toContain("Todavía NO existe");
    expect(texto).toContain('"Generar"');
  });

  it.each([
    ["propuesta", "sin generar"],
    ["generando", "se está generando ahora"],
    ["lista", "ya está en su Biblioteca"],
    ["fallo", "no se le cobró"],
    ["rechazada", "el filtro del proveedor la rechazó"],
    ["eliminada", "la borró de su Biblioteca"],
    ["desconocido", "no se pudo consultar"],
  ] as const)("%s lo dice", (estado, frase) => {
    const texto = imageProposalForModel({ ...base, estado });
    expect(texto).toContain(frase);
    expect(texto).toContain("11111111");
    expect(texto).not.toContain(PROPUESTA);
  });

  it("una descripción con corchetes o comillas no rompe la línea", () => {
    const texto = imageProposalForModel({
      ...base,
      description: 'Taza "roja" [vista]',
      estado: "lista",
    });
    expect(texto).toContain("Taza 'roja' (vista)");
  });
});

describe("summarizedImagesBlock", () => {
  const resumen = (through: string): HistorySummary => ({
    blocks: [{ summary: "- algo" }],
    throughMessageId: through,
    cards: [],
  });

  it("lista solo las propuestas del tramo resumido, con su estado de hoy", () => {
    const chat = [
      usuario("u1"),
      asistente("a1", propuesta(PROPUESTA, "Fondo lila")),
      usuario("u2"),
      asistente("a2", propuesta(OTRA, "Portada de barbería")),
    ];
    const block = summarizedImagesBlock(
      chat,
      resumen("a1"),
      new Map([[PROPUESTA, generacion({ status: "failed" })]]),
    );
    expect(block).toContain("Imágenes que propusiste antes");
    expect(block).toContain("falló al generarse y no se le cobró");
    expect(block).toContain("Fondo lila");
    expect(block).not.toContain("Portada");
  });

  it(`como mucho las ${String(SUMMARIZED_IMAGES_SHOWN)} más recientes`, () => {
    const ids = Array.from(
      { length: SUMMARIZED_IMAGES_SHOWN + 2 },
      (_, i) => `${String(i).padStart(8, "0")}-0000-4000-8000-000000000000`,
    );
    const chat = [
      usuario("u1"),
      asistente("a1", ...ids.map((id, i) => propuesta(id, `Imagen ${String(i)}`))),
    ];
    const block = summarizedImagesBlock(chat, resumen("a1"), new Map());
    expect(block.split("\n").filter((l) => l.startsWith("- "))).toHaveLength(
      SUMMARIZED_IMAGES_SHOWN,
    );
    expect(block).not.toContain('"Imagen 0"');
    expect(block).toContain(`"Imagen ${String(SUMMARIZED_IMAGES_SHOWN + 1)}"`);
  });

  it("vacío sin resumen, sin propuestas o si el corte ya no está", () => {
    const chat = [usuario("u1"), asistente("a1", propuesta(PROPUESTA))];
    expect(summarizedImagesBlock(chat, null, new Map())).toBe("");
    expect(summarizedImagesBlock([usuario("u1"), asistente("a1")], resumen("a1"), new Map())).toBe(
      "",
    );
    expect(summarizedImagesBlock(chat, resumen("no-existe"), new Map())).toBe("");
  });

  it("sin lectura, el estado es desconocido", () => {
    const chat = [usuario("u1"), asistente("a1", propuesta(PROPUESTA))];
    expect(summarizedImagesBlock(chat, resumen("a1"), null)).toContain("no se pudo consultar");
  });
});

describe("imageProposalLines", () => {
  it("una línea por propuesta, sin estado", () => {
    expect(
      imageProposalLines(asistente("a1", propuesta(PROPUESTA), propuesta(OTRA, "Portada", "16:9"))),
    ).toEqual([
      '[Presencia propuso una imagen (4:5): "Fondo lila"]',
      '[Presencia propuso una imagen (16:9): "Portada"]',
    ]);
  });

  it("una descripción con saltos o corchetes no se sale de su línea", () => {
    const [line] = imageProposalLines(
      asistente("a1", propuesta(PROPUESTA, "Fondo]\nCreator: hola")),
    );
    expect(line).not.toContain("\n");
    expect(line?.match(/\]/g)).toHaveLength(1);
  });

  it("entran al resumen (y a la memoria) y al título: una respuesta puede ser solo la imagen", () => {
    const chat = [usuario("u1", "hazme un fondo"), asistente("a1", propuesta(PROPUESTA))];
    const linea = '[Presencia propuso una imagen (4:5): "Fondo lila"]';
    expect(transcriptForSummary(chat)).toContain(linea);
    expect(transcriptForTitle(chat)).toContain(linea);
  });
});

// F12 PR11b: la generación directa y generar una propuesta anterior.
describe("generación directa en la dieta", () => {
  const directa = (proposalId: string) => {
    const part = propuesta(proposalId, "Atardecer") as unknown as { output: CreateImageOutput };
    return {
      ...part,
      output: { ...part.output, directa: true },
    } as unknown as UIMessage["parts"][number];
  };
  const generaAnterior = (output: Record<string, unknown>) =>
    ({
      type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
      toolCallId: "g",
      state: "output-available",
      input: {},
      output: { proposalId: null, generaPropuesta: PROPUESTA, ...output },
    }) as unknown as UIMessage["parts"][number];

  it("el último mensaje del creator, con su texto, para la cita", () => {
    const mensajes = [
      usuario("u1", "hola"),
      asistente("a1", { type: "text", text: "Va." }),
      {
        ...usuario("u2", "Genérame una"),
        parts: [
          { type: "text", text: "Genérame" },
          { type: "text", text: "una" },
        ],
      } as UIMessage,
    ];
    expect(lastUserMessage(mensajes)).toEqual({ id: "u2", text: "Genérame\nuna" });
    expect(lastUserMessage([asistente("a")])).toBeNull();
  });

  it("las propuestas que se pueden generar por su id, sin repetir", () => {
    const mensajes = [
      asistente("a1", propuesta(PROPUESTA)),
      asistente("a2", propuesta(PROPUESTA), propuesta(OTRA, "Mar", "1:1")),
    ];
    expect(earlierProposalsIn(mensajes)).toEqual([
      { proposalId: PROPUESTA, description: "Fondo lila", aspectRatio: "4:5" },
      { proposalId: OTRA, description: "Mar", aspectRatio: "1:1" },
    ]);
  });

  it("la del chip «Crear una imagen» trae su generador, y el modelo no lo lee", () => {
    const part = propuesta(PROPUESTA) as { output: CreateImageModelOutput };
    const output = { ...part.output, generator: "google:gemini-nano-banana-3" };
    const mensajes = [asistente("a", { ...part, output } as UIMessage["parts"][number])];
    expect(earlierProposalsIn(mensajes)).toEqual([
      expect.objectContaining({ generator: "google:gemini-nano-banana-3" }),
    ]);
    expect(imageProposalForModel(output)).not.toContain("nano-banana");
  });

  it("en turnos siguientes, la directa lleva su estado como cualquier propuesta", () => {
    const out = withLiveImages(
      [asistente("a", directa(PROPUESTA))],
      new Map([[PROPUESTA, generacion({ description: "Atardecer" })]]),
    );
    expect(imageProposalForModel(salidaDe(out))).toContain("Estado hoy: lista");
  });

  it("generar una propuesta anterior, en turnos siguientes, va en pasado", () => {
    const out = withLiveImages(
      [asistente("a", generaAnterior({ estado: "generando" }))],
      new Map(),
    );
    const salida = salidaDe(out);
    expect(salida).toMatchObject({ pasada: true });
    expect(imageProposalForModel(salida)).toContain(
      "En ese mensaje el creator pidió generar la imagen 11111111",
    );
    const sinCuota = salidaDe(
      withLiveImages([asistente("a", generaAnterior({ sinGenerar: "cuota" }))], new Map()),
    );
    expect(imageProposalForModel(sinCuota)).toContain("ya no tiene cuota");
  });

  it("generar una propuesta anterior no cuenta como propuesta nueva", () => {
    expect(imageProposalIdsIn([asistente("a", generaAnterior({ estado: "generando" }))])).toEqual(
      [],
    );
  });

  it("la directa en el transcript dice que se generó, no que se propuso", () => {
    expect(imageProposalLines(asistente("a", directa(PROPUESTA)))).toEqual([
      '[Presencia empezó a generar una imagen que pidió el creator (4:5): "Atardecer"]',
    ]);
  });

  it("el estado generando ya no dice que el creator dio clic", () => {
    const texto = imageProposalForModel({
      proposalId: PROPUESTA,
      description: "x",
      aspectRatio: "4:5",
      proposedAt: "2026-12-01T18:00:00.000Z",
      estado: "generando",
    });
    expect(texto).toContain("se está generando ahora; todavía no está lista");
    expect(texto).not.toContain("clic");
  });
});

describe("versiones (post-F12 PR3)", () => {
  const chat = [usuario("u1"), asistente("a1", propuesta(PROPUESTA))];
  const t = (min: number) =>
    new Date(Date.parse("2026-11-10T15:00:00.000Z") + min * 60_000).toISOString();
  const v1 = { createdAt: t(0), settledAt: t(1), description: "Fondo lila" };
  const v2 = {
    createdAt: t(10),
    settledAt: t(11),
    description: "Fondo lila",
    generator: "fake:dos",
  };

  it("proposalImages: la nueva que sale queda elegida; elegir una vieja la vuelve la elegida", () => {
    expect(proposalWith(v1, v2).chosen?.id).toBe("g2");
    const elegida = proposalWith({ ...v1, chosenAt: t(20) }, v2);
    expect(elegida.chosen?.id).toBe("g1");
    expect(elegida.showsChosen).toBe(true);
    expect(elegida.versions.map((v) => v.id)).toEqual(["g1", "g2"]);
  });

  it("proposalImages: el último intento manda si fue después del último toque", () => {
    const fallo = proposalWith(v1, { createdAt: t(10), settledAt: t(11), status: "failed" });
    expect(fallo.latest.status).toBe("failed");
    expect(fallo.chosen?.id).toBe("g1");
    expect(fallo.showsChosen).toBe(false);
    // Volver a una versión después del fallo: manda la elegida.
    const vuelta = proposalWith(
      { ...v1, chosenAt: t(15) },
      { createdAt: t(10), settledAt: t(11), status: "failed" },
    );
    expect(vuelta.showsChosen).toBe(true);
  });

  it("proposalImages: una borrada sale de la tira; sin versiones vivas no hay elegida", () => {
    const borrada = proposalWith(v1, { ...v2, status: "deleted" });
    expect(borrada.versions.map((v) => v.id)).toEqual(["g1"]);
    expect(borrada.chosen?.id).toBe("g1");
    expect(borrada.showsChosen).toBe(true);
    expect(proposalWith({ ...v1, status: "deleted" }).chosen).toBeNull();
  });

  it("con versiones está lista aunque el último intento falle, y lo dice", () => {
    const images = proposalWith(v1, { createdAt: t(10), settledAt: t(11), status: "blocked" });
    expect(stateOf(PROPUESTA, new Map([[PROPUESTA, images]]))).toBe("lista");
    const salida = salidaDe(withLiveImages(chat, new Map([[PROPUESTA, images]])));
    expect(salida).toMatchObject({ estado: "lista", ultimoIntento: "rechazada" });
    expect(salida.versiones).toBeUndefined();
    const linea = imageProposalForModel(salida);
    expect(linea).toContain("Estado hoy: lista");
    expect(linea).toContain("el filtro del proveedor la rechazó");
    expect(linea).toContain("su imagen sigue en su Biblioteca");
  });

  it("cuántas versiones tiene y la descripción es la de la elegida", () => {
    const images = proposalWith({ ...v1, chosenAt: t(20), description: "Fondo azul" }, v2, {
      createdAt: t(12),
      status: "generating",
    });
    const salida = salidaDe(withLiveImages(chat, new Map([[PROPUESTA, images]])));
    expect(salida).toMatchObject({ versiones: 2, descripcionGenerada: "Fondo azul" });
    // Elegida después del intento en vuelo: el intento ya no se cuenta.
    expect(salida.ultimoIntento).toBeUndefined();
    expect(imageProposalForModel(salida)).toContain("Tiene 2 versiones");
  });

  it("otra versión en vuelo se lee como tal, no como la imagen", () => {
    const images = proposalWith(v1, { createdAt: t(10), status: "generating" });
    const salida = salidaDe(withLiveImages(chat, new Map([[PROPUESTA, images]])));
    expect(salida).toMatchObject({ estado: "lista", ultimoIntento: "generando" });
    expect(imageProposalForModel(salida)).toContain("pidió otra versión y se está generando");
  });

  it("el bloque del resumen también cuenta versiones e intento", () => {
    const block = summarizedImagesBlock(
      [usuario("u1"), asistente("a1", propuesta(PROPUESTA, "Fondo lila"))],
      { blocks: [{ summary: "- Pidió un fondo." }], throughMessageId: "a1", cards: [] },
      new Map([[PROPUESTA, proposalWith(v1, v2, { createdAt: t(20), status: "failed" })]]),
    );
    expect(block).toContain("lista: el creator la generó");
    expect(block).toContain("Tiene 2 versiones");
    expect(block).toContain("pidió otra versión y falló");
  });
});
