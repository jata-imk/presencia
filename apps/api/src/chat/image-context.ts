import type { UIMessage } from "ai";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  type CreateImageOutput,
  type ImageAspectRatio,
  type LibraryGenerationDto,
} from "@presencia/shared";
import { safeName } from "./attachment-context.js";
import type { HistorySummary } from "./history-window.js";

// F12 PR11a-2b (ADR-006, ADR-026): cómo ve el modelo las imágenes que
// propuso. Funciones puras, como web-read-context.ts.
//
// La parte de `crear_imagen` guarda la propuesta como nació (la ve la UI).
// Lo que pasó después vive en `image_generations`: el creator la generó, se
// está dibujando, falló, el filtro la rechazó o la borró de Biblioteca. Antes
// del techo, esta dieta le pega a cada parte su estado de hoy, y
// `toModelOutput` de la tool (images/image.tool.ts) le da forma de una línea.
// Sin esto, el modelo creería que una propuesta sigue sin generar para
// siempre, o diría "ya está lista" de una que falló.
//
// Lo que quedó en el tramo resumido ya no tiene parte: va como un bloque al
// final del resumen (`summarizedImagesBlock`), con su estado vivo.

/** Lo que la dieta necesita de una generación: la más nueva de su propuesta. */
export type ImageForContext = Pick<
  LibraryGenerationDto,
  "status" | "description" | "aspectRatio" | "assetId"
>;

/** El estado de una propuesta, como lo lee el modelo. */
export type ImageState =
  "propuesta" | "generando" | "lista" | "fallo" | "rechazada" | "eliminada" | "desconocido";

/**
 * El output de la parte después de la dieta. Solo existe del lado del modelo:
 * lo que se guarda y lo que ve la UI sigue siendo `CreateImageOutput`. Las
 * llaves van en español como las del contrato de la tool (`descripcion`,
 * `limite`) y las de `leer_enlace` (`contexto`): son lo que el modelo lee.
 */
export type CreateImageModelOutput = CreateImageOutput & {
  estado?: ImageState;
  /** La propuesta que pasó el tope en un turno anterior (no en el de ahora). */
  pasada?: true;
  /** Con lo que se generó, si el creator la editó antes del clic. */
  descripcionGenerada?: string;
  proporcionGenerada?: ImageAspectRatio;
};

type Proposal = Extract<CreateImageOutput, { proposalId: string }>;

const PART_TYPE = `tool-${CREATE_IMAGE_TOOL_NAME}`;

/** Cuántas propuestas del tramo resumido se listan, las más recientes. */
export const SUMMARIZED_IMAGES_SHOWN = 10;

type ProposalPart = {
  type: string;
  state: "output-available";
  output: CreateImageModelOutput & { proposalId: string };
};

function isProposalPart(
  part: UIMessage["parts"][number],
): part is UIMessage["parts"][number] & ProposalPart {
  if (part.type !== PART_TYPE) return false;
  const p = part as Partial<ProposalPart>;
  return p.state === "output-available" && typeof p.output?.proposalId === "string";
}

/** Una propuesta que pasó el tope del turno: la tool no la registró. */
function isLimitPart(part: UIMessage["parts"][number]): boolean {
  if (part.type !== PART_TYPE) return false;
  const p = part as { state?: unknown; output?: { proposalId?: unknown; limite?: unknown } };
  return (
    p.state === "output-available" && p.output?.proposalId === null && p.output.limite === true
  );
}

function proposalsIn(messages: UIMessage[]): Proposal[] {
  return messages.flatMap((message) =>
    message.parts.flatMap((part) => (isProposalPart(part) ? [part.output] : [])),
  );
}

/** Las propuestas que citan los mensajes (su `proposalId`), sin repetir. */
export function imageProposalIdsIn(messages: UIMessage[]): string[] {
  return [...new Set(proposalsIn(messages).map((p) => p.proposalId))];
}

/** El estado de una propuesta: sin generación es una propuesta; sin lectura, desconocido. */
export function stateOf(
  proposalId: string,
  generations: ReadonlyMap<string, ImageForContext> | null,
): ImageState {
  if (!generations) return "desconocido";
  const generation = generations.get(proposalId);
  if (!generation) return "propuesta";
  switch (generation.status) {
    case "generating":
      return "generando";
    case "done":
      return "lista";
    case "failed":
      return "fallo";
    case "blocked":
      return "rechazada";
    case "deleted":
      return "eliminada";
  }
}

/**
 * Cada propuesta con su estado de hoy. `generations` es `null` si la lectura
 * falló: el turno sigue, y el modelo sabe que no conoce el estado en vez de
 * suponer que sigue sin generar. La que pasó el tope en un turno anterior se
 * marca `pasada`: su línea va en pasado, no como una orden de este turno
 * (review del PR 11a-2b).
 */
export function withLiveImages(
  messages: UIMessage[],
  generations: ReadonlyMap<string, ImageForContext> | null,
): UIMessage[] {
  return messages.map((message) => {
    if (!message.parts.some((part) => isProposalPart(part) || isLimitPart(part))) return message;
    return {
      ...message,
      parts: message.parts.map((part) => {
        if (isLimitPart(part)) {
          const limit = part as UIMessage["parts"][number] & { output: CreateImageModelOutput };
          return { ...limit, output: { ...limit.output, pasada: true } };
        }
        if (!isProposalPart(part)) return part;
        const { output } = part;
        const generation = generations?.get(output.proposalId);
        const next: CreateImageModelOutput = {
          ...output,
          estado: stateOf(output.proposalId, generations),
          ...(generation && generation.description !== output.description
            ? { descripcionGenerada: generation.description }
            : {}),
          ...(generation && generation.aspectRatio !== output.aspectRatio
            ? { proporcionGenerada: generation.aspectRatio }
            : {}),
        };
        return { ...part, output: next };
      }),
    };
  });
}

const STATE_TEXT: Record<ImageState, string> = {
  propuesta: 'propuesta, sin generar: el creator todavía no le da clic a "Generar"',
  generando: "se está generando ahora (el creator le dio clic); todavía no está lista",
  lista: "lista: el creator la generó y ya está en su Biblioteca",
  fallo: "falló al generarse y no se le cobró; puede reintentarla desde el chat",
  rechazada:
    "el filtro del proveedor la rechazó y no se le cobró; puede cambiar la descripción y volver a generarla",
  eliminada:
    "se generó, pero el creator la borró de su Biblioteca; puede generarla otra vez desde el chat",
  desconocido:
    "no se pudo consultar ahora; si el creator pregunta, dile que lo vea en el bloque de la imagen en el chat",
};

/** Las primeras letras del id: suficiente para distinguirlas, sin gastar un uuid entero. */
const shortId = (proposalId: string) => proposalId.slice(0, 8);

/**
 * Lo que lee el modelo de una parte de `crear_imagen` (su `toModelOutput`).
 * Sin `estado` es la propuesta que acaba de hacer en este turno.
 */
export function imageProposalForModel(output: CreateImageModelOutput): string {
  if (output.proposalId === null) {
    if (output.pasada) {
      return (
        `[En ese mensaje pediste más imágenes que el tope (${String(IMAGE_PROPOSALS_PER_TURN)} por mensaje): ` +
        "esta no se registró y no existe.]"
      );
    }
    return (
      `No se registró esta propuesta: ya propusiste ${String(IMAGE_PROPOSALS_PER_TURN)} imágenes ` +
      "en este mensaje, el máximo. No digas que la propusiste; si el creator la quiere, que te " +
      "la pida en su siguiente mensaje."
    );
  }
  const description = safeName(output.description, 2000);
  if (!output.estado) {
    return (
      `Propuesta de imagen ${shortId(output.proposalId)} registrada (${output.aspectRatio}): ` +
      `"${description}". Todavía NO existe: el creator la ve en el chat con su descripción y ` +
      'el botón "Generar", y solo se genera (y se cobra de su cuota) si él le da clic. No digas ' +
      "que ya la generaste, que ya está lista ni que ya está en su Biblioteca. Él ya ve la " +
      "descripción: no la repitas completa."
    );
  }
  const edited = [
    output.descripcionGenerada
      ? `se generó con otra descripción, que escribió el creator: "${safeName(output.descripcionGenerada, 2000)}"`
      : null,
    output.proporcionGenerada ? `en ${output.proporcionGenerada}` : null,
  ].filter(Boolean);
  return (
    `[Imagen que propusiste (id ${shortId(output.proposalId)}, ${output.aspectRatio}): ` +
    `"${description}". Estado hoy: ${STATE_TEXT[output.estado]}.` +
    `${edited.length > 0 ? ` Ojo: ${edited.join(", ")}.` : ""}]`
  );
}

/**
 * Las propuestas que quedaron en el tramo resumido, con su estado de hoy, para
 * el final del resumen (history-window.ts `applySummary`). Las más recientes,
 * hasta SUMMARIZED_IMAGES_SHOWN. Vacío si no hay resumen o no hubo propuestas.
 */
export function summarizedImagesBlock(
  history: UIMessage[],
  summary: HistorySummary | null,
  generations: ReadonlyMap<string, ImageForContext> | null,
): string {
  if (!summary) return "";
  const through = history.findIndex((m) => m.id === summary.throughMessageId);
  if (through === -1) return "";
  const proposals = proposalsIn(history.slice(0, through + 1)).slice(-SUMMARIZED_IMAGES_SHOWN);
  if (proposals.length === 0) return "";
  const lines = proposals.map((proposal) => {
    const generation = generations?.get(proposal.proposalId);
    const description = safeName(generation?.description ?? proposal.description, 300);
    const ratio = generation?.aspectRatio ?? proposal.aspectRatio;
    return `- ${shortId(proposal.proposalId)} (${ratio}), ${STATE_TEXT[stateOf(proposal.proposalId, generations)]}: "${description}"`;
  });
  return `Imágenes que propusiste antes en esta conversación, con su estado de hoy:\n${lines.join("\n")}`;
}

/**
 * Las propuestas de un mensaje como líneas de transcript (título del chat,
 * resumen de la compactación y memoria entre chats). Sin estado: el estado
 * cambia, y el que vale lo agrega la dieta en cada turno.
 */
export function imageProposalLines(message: UIMessage): string[] {
  return proposalsIn([message]).map(
    (p) => `[Presencia propuso una imagen (${p.aspectRatio}): "${safeName(p.description, 200)}"]`,
  );
}
