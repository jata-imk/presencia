import type { UIMessage } from "ai";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  type ChatProposalImages,
  type CreateImageOutput,
  type ImageAspectRatio,
  type ImageNotGeneratedReason,
  type ImageReference,
  type ImageReferenceProblem,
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
//
// F12 PR11b: la generación directa. En su propio turno, la línea dice que se
// está generando (nunca "lista"), o por qué quedó como propuesta
// (`sinGenerar`); después, la dieta le pega el estado de hoy como a cualquier
// propuesta.
//
// Post-F12 PR3: una propuesta puede tener varias versiones («Otra versión»).
// Decisión de Jose: el modelo la lee "lista" si alguna salió y sigue en
// Biblioteca, sabe cuántas hay, y si el último intento va, falló o lo
// rechazaron después de la elegida, también lo sabe (el bloque del chat sí
// muestra ese estado; el modelo no debe decir "falló" de una imagen que el
// creator tiene).

/** Lo que la dieta sabe de una propuesta: su último intento y sus versiones (shared `proposalImages`). */
export type ImageForContext = ChatProposalImages;

/**
 * La generación que representa a la propuesta: la elegida si hay versiones
 * (es la imagen que el creator tiene), si no el último intento. De aquí salen
 * la descripción y la proporción con que "se generó", y el generador pedido.
 */
export function representativeOf(
  images: ImageForContext,
): Pick<LibraryGenerationDto, "description" | "aspectRatio" | "generator"> {
  return images.chosen ?? images.latest;
}

/** El último intento, si va o terminó mal DESPUÉS de la elegida (con versiones). */
type LatestAttempt = "generando" | "fallo" | "rechazada";

function latestAttemptOf(images: ImageForContext): LatestAttempt | null {
  if (images.versions.length === 0 || images.showsChosen) return null;
  switch (images.latest.status) {
    case "generating":
      return "generando";
    case "failed":
      return "fallo";
    case "blocked":
      return "rechazada";
    default:
      return null;
  }
}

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
  /** Post-F12 PR3: cuántas versiones tiene, si son 2 o más. */
  versiones?: number;
  /** Post-F12 PR3: el último intento de otra versión, si va o terminó mal después de la elegida. */
  ultimoIntento?: LatestAttempt;
};

type Proposal = Extract<CreateImageOutput, { proposalId: string }>;
/** F12 PR11b: generar una propuesta anterior (el bloque es el de esa propuesta). */
type EarlierGeneration = Extract<CreateImageOutput, { generaPropuesta: string }>;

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

/**
 * Una que la tool no registró: pasó el tope del turno, o pedía partir de una
 * imagen que no estaba.
 */
function isUnregisteredPart(part: UIMessage["parts"][number]): boolean {
  if (part.type !== PART_TYPE) return false;
  const p = part as {
    state?: unknown;
    output?: { proposalId?: unknown; limite?: unknown; sinReferencia?: unknown };
  };
  return (
    p.state === "output-available" &&
    p.output?.proposalId === null &&
    (p.output.limite === true || typeof p.output.sinReferencia === "string")
  );
}

/** F12 PR11b: un part que generó (o intentó generar) una propuesta anterior. */
function isEarlierGenerationPart(part: UIMessage["parts"][number]): boolean {
  if (part.type !== PART_TYPE) return false;
  const p = part as {
    state?: unknown;
    output?: { proposalId?: unknown; generaPropuesta?: unknown };
  };
  return (
    p.state === "output-available" &&
    p.output?.proposalId === null &&
    typeof p.output.generaPropuesta === "string"
  );
}

function proposalsIn(messages: UIMessage[]): Proposal[] {
  return messages.flatMap((message) =>
    message.parts.flatMap((part) => (isProposalPart(part) ? [part.output] : [])),
  );
}

/**
 * F12 PR11b: el mensaje del creator que contesta el turno (el último `user`
 * del historial), con su texto: de ahí sale la cita de la directa. En
 * Telegram es el caption o la transcripción de la nota de voz. Null si no
 * hay ninguno: sin mensaje no hay cita, y la tool solo propone.
 */
export function lastUserMessage(messages: UIMessage[]): { id: string; text: string } | null {
  const message = [...messages].reverse().find((m) => m.role === "user");
  if (!message) return null;
  const text = message.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n");
  return { id: message.id, text };
}

/**
 * F12 PR11b: las propuestas que la tool puede generar por su id
 * (`propuestaAnterior`), con lo que propuso. Sin repetir: la misma llave en
 * dos mensajes (una directa rehecha) es la misma propuesta.
 */
export function earlierProposalsIn(messages: UIMessage[]): {
  proposalId: string;
  description: string;
  aspectRatio: ImageAspectRatio;
  /** La imagen de la que parte, si alguna (pulido post-F12.7). */
  reference?: ImageReference;
  /** El generador del chip «Crear una imagen» con que nació, si alguno. */
  generator?: string;
}[] {
  const byId = new Map<string, Proposal>();
  for (const p of proposalsIn(messages)) if (!byId.has(p.proposalId)) byId.set(p.proposalId, p);
  return [...byId.values()].map(
    ({ proposalId, description, aspectRatio, reference, generator }) => ({
      proposalId,
      description,
      aspectRatio,
      ...(reference ? { reference } : {}),
      ...(generator ? { generator } : {}),
    }),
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
  const images = generations.get(proposalId);
  if (!images) return "propuesta";
  // Con una versión viva, está lista aunque el último intento vaya o fallara.
  if (images.versions.length > 0) return "lista";
  switch (images.latest.status) {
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
    if (
      !message.parts.some(
        (part) => isProposalPart(part) || isUnregisteredPart(part) || isEarlierGenerationPart(part),
      )
    ) {
      return message;
    }
    return {
      ...message,
      parts: message.parts.map((part) => {
        // F12 PR11b: generar una propuesta anterior se lee en pasado; su
        // estado de hoy va en la línea de esa propuesta.
        if (isUnregisteredPart(part) || isEarlierGenerationPart(part)) {
          const past = part as UIMessage["parts"][number] & { output: CreateImageModelOutput };
          return { ...past, output: { ...past.output, pasada: true } };
        }
        if (!isProposalPart(part)) return part;
        const { output } = part;
        const images = generations?.get(output.proposalId);
        const generation = images ? representativeOf(images) : undefined;
        const latestAttempt = images ? latestAttemptOf(images) : null;
        const next: CreateImageModelOutput = {
          ...output,
          estado: stateOf(output.proposalId, generations),
          ...(generation && generation.description !== output.description
            ? { descripcionGenerada: generation.description }
            : {}),
          ...(generation && generation.aspectRatio !== output.aspectRatio
            ? { proporcionGenerada: generation.aspectRatio }
            : {}),
          ...(images && images.versions.length > 1 ? { versiones: images.versions.length } : {}),
          ...(latestAttempt ? { ultimoIntento: latestAttempt } : {}),
        };
        return { ...part, output: next };
      }),
    };
  });
}

/** Post-F12 PR3: el último intento de otra versión, cuando la propuesta ya tiene una lista. */
const LATEST_ATTEMPT_TEXT: Record<LatestAttempt, string> = {
  generando: "el creator pidió otra versión y se está generando ahora; todavía no está lista",
  fallo:
    "el creator pidió otra versión y falló (no se le cobró); su imagen sigue en su Biblioteca y puede reintentar desde el chat",
  rechazada:
    "el creator pidió otra versión y el filtro del proveedor la rechazó (no se le cobró); su imagen sigue en su Biblioteca",
};

/** Lo que se suma a la línea de una propuesta con versiones (vacío si no tiene). */
function versionsText(versions: number | undefined, latestAttempt: LatestAttempt | undefined) {
  return [
    versions
      ? ` Tiene ${String(versions)} versiones (el creator sacó otras desde el chat); la que se ve es la que él eligió, y la descripción es la de esa.`
      : "",
    latestAttempt ? ` Además, ${LATEST_ATTEMPT_TEXT[latestAttempt]}.` : "",
  ].join("");
}

const STATE_TEXT: Record<ImageState, string> = {
  propuesta: 'propuesta, sin generar: el creator todavía no le da clic a "Generar"',
  generando: "se está generando ahora; todavía no está lista",
  lista: "lista: el creator la generó y ya está en su Biblioteca",
  fallo: "falló al generarse y no se le cobró; puede reintentarla desde el chat",
  // QA de F12 en prod: sin la causa, el creator no sabía qué cambiar. El
  // proveedor casi nunca dice por qué; esta es la causa probable.
  rechazada:
    "el filtro del proveedor la rechazó y no se le cobró. Casi siempre es por personajes conocidos con derechos de autor, personas reales o contenido sensible; si quiere seguir, explícale la causa probable y proponle otra descripción sin eso, como imagen nueva",
  eliminada:
    "se generó, pero el creator la borró de su Biblioteca; puede generarla otra vez desde el chat",
  desconocido:
    "no se pudo consultar ahora; si el creator pregunta, dile que lo vea en el bloque de la imagen en el chat",
};

/** Las primeras letras del id: suficiente para distinguirlas, sin gastar un uuid entero. */
const shortId = (proposalId: string) => proposalId.slice(0, 8);

/**
 * F12 PR11b: por qué no se generó lo que se pidió generar ya. Quedó como
 * propuesta (con "Generar", también en Telegram) y el modelo se lo dice.
 */
const NOT_GENERATED_TEXT: Record<ImageNotGeneratedReason, string> = {
  cita:
    "no se generó: generar ya exige copiar en pedido la frase con que el creator te lo " +
    "pidió en su último mensaje, y esa frase no está ahí (o es una palabra suelta). No la " +
    'vuelvas a pedir en este mensaje; si la quiere, que le dé "Generar"',
  "no-encontrada":
    "no se generó: el id que pasaste en propuestaAnterior no es de ninguna propuesta de esta " +
    'conversación, así que quedó como propuesta nueva. Si es la que quería, que le dé "Generar"',
  "una-por-mensaje":
    'no se generó: ya generaste una imagen en este mensaje, y es una por mensaje. Si también quiere esta, que le dé "Generar"',
  cuota:
    "no se generó: el creator ya no tiene cuota este mes. Díselo con naturalidad; la propuesta queda para cuando tenga",
  tope: 'no se generó: el creator ya tiene el máximo de imágenes generándose a la vez. Cuando termine una, que le dé "Generar"',
  error:
    'no se pudo empezar a generar por una falla nuestra. Que lo intente en un momento con "Generar"',
  referencia:
    "no se generó ni se cobró: la imagen de la que partía ya no está en este chat. Dile que la adjunte de nuevo",
};

/** Pulido post-F12.7: pedía partir de una imagen que no se encontró. */
const NO_REFERENCE_TEXT: Record<ImageReferenceProblem, string> = {
  "no-encontrada":
    "No se registró ni se generó nada: no hay en este chat ninguna imagen con lo que pasaste en " +
    "referencia (o no es una imagen, o ya se borró). Si sabes cuál es, llama otra vez con el id " +
    "exacto que trae su línea. Si no, dile que no la encontraste y pídele que la adjunte de " +
    "nuevo. No propongas otra desde cero en su lugar sin decírselo.",
  ambigua:
    "No se registró ni se generó nada: en este chat hay varias fotos con ese nombre. Pasa en " +
    "referencia el id de la que es, si lo trae su línea. Si no lo ves, no escojas una: pregúntale " +
    "cuál es y pídele que la adjunte de nuevo.",
  "sin-imagen":
    "No se registró ni se generó nada: la propuesta que pasaste en referencia no tiene una " +
    "imagen lista de la cual partir. Si el creator quiere cambiarla, escribe la descripción " +
    "nueva completa, sin referencia.",
  generando:
    "No se registró ni se generó nada: la imagen que pasaste en referencia todavía se está " +
    "generando. Dile que en cuanto salga te lo pida otra vez y partes de ella. No propongas otra " +
    "desde cero en su lugar.",
  desconocida:
    "No se registró ni se generó nada: por una falla nuestra no se pudo consultar esa imagen. Dile " +
    "que te lo pida otra vez en un momento. No propongas otra desde cero en su lugar.",
  "sin-uso":
    "No se registró ni se generó nada: falta usoReferencia. Llama otra vez igual y agrégalo: " +
    "editar si le cambias algo a esa imagen, inspirar si es otra escena con su estilo.",
  proporcion:
    "No se registró ni se generó nada: la proporción que pasaste no es la de esa imagen. Llama " +
    "otra vez: si el creator pidió otra proporción, igual y con cambiarProporcion; si no, con la " +
    "de la imagen (la trae su línea).",
};

/** De qué imagen parte una propuesta, para su línea (vacío si es de cero). */
function referenceText(reference: ImageReference | undefined): string {
  if (!reference) return "";
  const which = reference.attachmentId
    ? `la imagen que adjuntó el creator (id: ${reference.attachmentId})`
    : "una imagen que ya se había generado aquí";
  return reference.use === "edit"
    ? ` Es una edición de ${which}: el generador la recibe y conserva lo que no se pidió cambiar.`
    : ` Toma el estilo de ${which}: el generador la recibe como referencia.`;
}

/** F12 PR11b: lo que lee el modelo de generar una propuesta anterior. */
function earlierGenerationForModel(output: EarlierGeneration & { pasada?: true }): string {
  const id = shortId(output.generaPropuesta);
  if (output.pasada) {
    return (
      `[En ese mensaje el creator pidió generar la imagen ${id} que habías propuesto` +
      `${output.sinGenerar ? `, y ${NOT_GENERATED_TEXT[output.sinGenerar]}` : ""}. Su estado de hoy va en la línea de esa propuesta.]`
    );
  }
  if (output.sinGenerar) {
    return `La imagen ${id} que propusiste sigue sin generarse: ${NOT_GENERATED_TEXT[output.sinGenerar]}.`;
  }
  if (output.estado === "lista") {
    return `La imagen ${id} que propusiste ya estaba lista: está en su Biblioteca. No se generó otra.`;
  }
  return (
    `Se está generando ahora la imagen ${id} que propusiste (se cobra de su cuota solo si ` +
    "sale bien). Todavía NO está lista: tarda un poco y aparece sola en la conversación cuando " +
    "termine. No digas que ya está lista ni que ya está en su Biblioteca."
  );
}

/**
 * Lo que lee el modelo de una parte de `crear_imagen` (su `toModelOutput`).
 * Sin `estado` es lo que acaba de hacer en este turno.
 */
export function imageProposalForModel(output: CreateImageModelOutput): string {
  if (output.proposalId === null && "generaPropuesta" in output) {
    return earlierGenerationForModel(output);
  }
  if (output.proposalId === null && "sinReferencia" in output) {
    return output.pasada
      ? "[En ese mensaje pediste una imagen a partir de otra y no se pudo: no se registró ni se generó.]"
      : NO_REFERENCE_TEXT[output.sinReferencia];
  }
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
  const from = referenceText(output.reference);
  if (!output.estado && output.directa && output.reusada) {
    // F12 PR11b: rehiciste la respuesta y la de este mensaje ya había salido.
    return (
      `Imagen ${shortId(output.proposalId)}: el creator ya la había pedido con este mismo ` +
      "mensaje y ya se generó; al rehacer tu respuesta no se pidió otra ni se cobró otra vez. " +
      (output.reusada === "lista"
        ? "Está lista y ya la ve en la conversación y en su Biblioteca. Si quiere otra " +
          "distinta, que te la pida en su siguiente mensaje."
        : "Después la borró de su Biblioteca: ya no existe. Si la quiere de nuevo, que te la " +
          "pida en su siguiente mensaje.")
    );
  }
  if (!output.estado && output.directa) {
    // F12 PR11b: la directa de este turno. Nunca "lista": todavía se dibuja.
    return (
      `Imagen ${shortId(output.proposalId)} pedida por el creator y generándose ahora ` +
      `(${output.aspectRatio}): "${description}".${from} Todavía NO está lista: tarda un poco y ` +
      "aparece sola en la conversación cuando termine; se cobra de su cuota solo si sale " +
      "bien. No digas que ya la generaste, que ya está lista ni que ya está en su Biblioteca. " +
      "Él ya ve la descripción: no la repitas completa."
    );
  }
  if (!output.estado && output.sinGenerar) {
    return (
      `Propuesta de imagen ${shortId(output.proposalId)} registrada (${output.aspectRatio}): ` +
      `"${description}".${from} Pidió generarla, pero ${NOT_GENERATED_TEXT[output.sinGenerar]}. ` +
      'Quedó como propuesta con el botón "Generar". No digas que ya la generaste ni que ya ' +
      "está lista. Él ya ve la descripción: no la repitas completa."
    );
  }
  if (!output.estado) {
    return (
      `Propuesta de imagen ${shortId(output.proposalId)} registrada (${output.aspectRatio}): ` +
      `"${description}".${from} Todavía NO existe: el creator la ve en el chat con su descripción y ` +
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
    `"${description}".${from} Estado hoy: ${STATE_TEXT[output.estado]}.` +
    versionsText(output.versiones, output.ultimoIntento) +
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
    const images = generations?.get(proposal.proposalId);
    const generation = images ? representativeOf(images) : undefined;
    const description = safeName(generation?.description ?? proposal.description, 300);
    const ratio = generation?.aspectRatio ?? proposal.aspectRatio;
    const versions = images && images.versions.length > 1 ? images.versions.length : undefined;
    const latestAttempt = images ? (latestAttemptOf(images) ?? undefined) : undefined;
    return `- ${shortId(proposal.proposalId)} (${ratio}), ${STATE_TEXT[stateOf(proposal.proposalId, generations)]}: "${description}"${versionsText(versions, latestAttempt) ? `.${versionsText(versions, latestAttempt)}` : ""}`;
  });
  return `Imágenes que propusiste antes en esta conversación, con su estado de hoy:\n${lines.join("\n")}`;
}

/**
 * Las propuestas de un mensaje como líneas de transcript (título del chat,
 * resumen de la compactación y memoria entre chats). Sin estado: el estado
 * cambia, y el que vale lo agrega la dieta en cada turno.
 */
export function imageProposalLines(message: UIMessage): string[] {
  return proposalsIn([message]).map((p) =>
    // F12 PR11b: la directa no es una propuesta: el creator la pidió y se generó.
    p.directa
      ? `[Presencia empezó a generar una imagen que pidió el creator (${p.aspectRatio}): "${safeName(p.description, 200)}"]`
      : `[Presencia propuso una imagen (${p.aspectRatio}): "${safeName(p.description, 200)}"]`,
  );
}
