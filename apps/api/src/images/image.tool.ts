import { randomUUID } from "node:crypto";
import { tool, type ToolSet } from "ai";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  createImageInputSchema,
  type CreateImageOutput,
  type ImageAspectRatio,
  type ImageNotGeneratedReason,
  type LibraryGenerationDto,
  type LibraryGenerationStatus,
} from "@presencia/shared";
import { imageProposalForModel, type CreateImageModelOutput } from "../chat/image-context.js";
import { directRequestId, quoteAppearsIn } from "./direct-quote.js";

// F12 PR11a-2b (ADR-026, addendum "proponer no es ejecutar"): la tool
// `crear_imagen`. Por defecto PROPONE una imagen suelta: lo que devuelve
// `execute` es la propuesta que guarda la parte del mensaje y que la web pinta
// como un bloque con "Generar" (ImageProposalBlock). La imagen se genera fuera
// del loop del modelo, cuando el creator da clic (POST
// chats/:chatId/image-generations), aunque sea días después.
//
// Por qué no la aprobación del AI SDK (`toolApproval`): `convertToModelMessages`
// descarta las partes en `approval-requested` anteriores al último mensaje del
// creator, así que una propuesta sin clic desaparecería para el modelo en
// cuanto él escribe otra cosa; y aprobar ejecuta dentro de un turno nuevo del
// modelo. La propuesta tiene que vivir días y generarse sin turno.
//
// F12 PR11b (ADR-026, addendum "generar sin aprobar, con la cita"): la
// generación DIRECTA. Si el creator le pidió generarla, el modelo manda
// `generarAhora` y copia sus palabras en `pedido`. El modelo decide si es una
// orden (decisión de Jose: sin tabla de frases ni clasificador); aquí solo se
// revisa lo que no interpreta lenguaje:
// - la cita aparece en el último mensaje del creator (direct-quote.ts);
// - una directa por mensaje, también si se rehace la respuesta (la llave de la
//   directa sale del id del mensaje);
// - la cuota y el tope de 3 en vuelo los revisa el motor (`direct`).
// Lo que no pasa queda como propuesta, con `sinGenerar`, y el modelo lo dice.
//
// Sin Nest ni `env`: la suite cultural la importa tal cual, con un `direct`
// falso. Los topes se cuentan en el closure: un build por turno, como
// leer_enlace.
//
// `toModelOutput` corre en este turno y en los siguientes
// (convertToModelMessages con estas tools). En este, la parte no trae estado:
// es lo recién hecho. En los siguientes, la dieta (chat/image-context.ts
// `withLiveImages`) ya le pegó el estado de hoy.

/** Lo que contesta el motor al pedir una directa. Nunca un error lanzado. */
export type DirectImageResult =
  | { kind: "started" | "reused"; generation: Pick<LibraryGenerationDto, "status"> }
  | { kind: "quota" | "full" | "error" };

/** Quien genera la directa: el motor en producción, un falso en la suite. */
export interface DirectImageRequester {
  request(input: {
    requestId: string;
    description: string;
    aspectRatio: ImageAspectRatio;
    /** Si ya hay una generación de esta propuesta en estos estados, se reusa sin cobrar otra. */
    reuse: readonly LibraryGenerationStatus[];
    /**
     * Si la propuesta ya se pidió antes y falló o la rechazaron: true pide
     * otra con lo que se pidió esa vez (pudo editarse en la web: generar una
     * propuesta anterior); false, con esta descripción (la directa de un
     * mensaje que se rehace: el modelo pudo escribirla distinta).
     */
    keepRequested: boolean;
  }): Promise<DirectImageResult>;
  /**
   * Las propuestas del chat que ya se mandaron a generar (van o salieron)
   * desde el mensaje del creator que se contesta. Una por mensaje también al
   * rehacer la respuesta, aunque esta vez vaya por el otro camino (una
   * anterior en vez de una nueva, o al revés). Sin él, no se revisa.
   */
  startedForMessage?(): Promise<readonly string[]>;
}

/** Una propuesta de un mensaje anterior de este chat (image-context.ts `earlierProposalsIn`). */
export interface EarlierProposal {
  proposalId: string;
  description: string;
  aspectRatio: ImageAspectRatio;
  /**
   * Con lo que se generó la última vez, si el creator la editó en la web
   * antes de darle "Generar". Es lo que el modelo ve como "se generó con
   * otra descripción" (image-context.ts), así que copiarlo también es ESA.
   */
  generated?: { description: string; aspectRatio: ImageAspectRatio };
}

export interface CreateImageToolOptions {
  chatId: string;
  /** El mensaje del creator que contesta este turno: de él sale la cita y la llave. */
  userMessage: { id: string; text: string } | null;
  earlier: readonly EarlierProposal[];
  /** Sin él, la tool solo propone. */
  direct: DirectImageRequester | null;
}

/**
 * La directa nueva de un mensaje que se rehace reusa la suya si va, ya salió
 * o el creator la borró (ya se cobró); si falló o la rechazaron, se pide otra.
 */
const REUSE_NEW: readonly LibraryGenerationStatus[] = ["generating", "done", "deleted"];
/** Generar una propuesta anterior: borrada sí se vuelve a generar (el creator la pide otra vez). */
const REUSE_EARLIER: readonly LibraryGenerationStatus[] = ["generating", "done"];

const notStarted: Record<"quota" | "full" | "error", ImageNotGeneratedReason> = {
  quota: "cuota",
  full: "tope",
  error: "error",
};

/** La propuesta anterior que cita el modelo: su id corto (o entero), sin ambigüedad. */
function findEarlier(earlier: readonly EarlierProposal[], ref: string): EarlierProposal | null {
  const key = ref.trim().toLowerCase();
  if (key.length < 8) return null;
  const matches = earlier.filter((p) => p.proposalId.startsWith(key));
  return matches.length === 1 ? matches[0]! : null;
}

/**
 * Para comparar dos descripciones: sin mayúsculas, acentos ni puntuación. El
 * modelo ve la de la propuesta pasada por `safeName` (cambia comillas y
 * corchetes), así que copiarla tal cual tiene que empatar.
 */
function comparable(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Desde qué largo un prefijo de la descripción cuenta como la copia recortada del resumen. */
const MIN_TRUNCATED = 180;

/**
 * Si lo que pide el modelo es ESA propuesta tal cual. Si cambió lo que se
 * debe ver o la proporción, es otra imagen (QA de F12 en prod: "quítale los
 * personajes" con `propuestaAnterior` volvía a mandar la descripción vieja, la
 * rechazaban otra vez y el asistente decía que generaba la nueva).
 */
function isSameImage(
  previous: EarlierProposal,
  descripcion: string,
  proporcion: ImageAspectRatio,
): boolean {
  const asked = comparable(descripcion);
  // La que propuso y, si se editó en la web, la que se generó: el modelo pudo
  // copiar cualquiera de las dos (review del PR).
  const versions = [previous, ...(previous.generated ? [previous.generated] : [])];
  return versions.some(({ description, aspectRatio }) => {
    if (aspectRatio !== proporcion) return false;
    const stored = comparable(description);
    // En el resumen la ve recortada (a 200 o 300 caracteres): copiar ese
    // pedazo largo también es ESA. Uno corto no, que "quítale el final" sí
    // es un cambio.
    return stored === asked || (asked.length >= MIN_TRUNCATED && stored.startsWith(asked));
  });
}

export function buildCreateImageTool(
  options: CreateImageToolOptions = { chatId: "", userMessage: null, earlier: [], direct: null },
): ToolSet {
  const { chatId, userMessage, earlier, direct } = options;
  let proposals = 0;
  let directs = 0;

  /** Lo que impide generar ya `target`, antes de llamar al motor. */
  const blockedBy = async (
    pedido: string | undefined,
    target: string,
  ): Promise<ImageNotGeneratedReason | null> => {
    if (!pedido || !userMessage || !quoteAppearsIn(pedido, userMessage.text)) return "cita";
    if (directs >= 1) return "una-por-mensaje";
    // Rehecha: otra imagen ya salió de este mensaje. La misma no cuenta (se reusa).
    const started = (await direct?.startedForMessage?.().catch(() => [])) ?? [];
    if (started.some((id) => id !== target)) return "una-por-mensaje";
    return null;
  };

  return {
    [CREATE_IMAGE_TOOL_NAME]: tool({
      description:
        "Propone una imagen suelta, sin publicación: un fondo, una portada, una ilustración o " +
        "una idea visual que el creator te pida. Por defecto no la genera: el creator ve tu " +
        'descripción y la proporción en el chat, puede editarlas, y la genera él con "Generar" ' +
        "si quiere (gasta su cuota). No la uses para la imagen de un borrador: esa se genera " +
        "desde el borrador. Escribe la descripción como lo que se debe ver (tema, composición, " +
        "colores, luz), sin estilo de artista. Como máximo " +
        `${String(IMAGE_PROPOSALS_PER_TURN)} por mensaje, solo si te pide opciones. ` +
        "Si el creator te pide que la generes (una orden, o una pregunta amable como «¿me la " +
        "haces?», también contestando a una propuesta tuya), pon generarAhora y copia en pedido, " +
        "letra por letra, la frase de su último mensaje con que te lo pidió. Para generar " +
        "una imagen que ya propusiste tal cual, pasa su id en propuestaAnterior y copia su " +
        "descripción y su proporción. Si te pide cambiarle algo, es una imagen nueva: escribe " +
        "la descripción nueva y no pases propuestaAnterior. Una por mensaje. Si solo " +
        "la menciona o te pide ideas, propón sin generarAhora.",
      inputSchema: createImageInputSchema,
      execute: async (
        { descripcion, proporcion, generarAhora, pedido, propuestaAnterior },
        { abortSignal },
      ): Promise<CreateImageOutput> => {
        abortSignal?.throwIfAborted();
        const wantsNow = generarAhora === true && direct !== null;

        // Generar una propuesta que ya hizo: el bloque es el de esa propuesta,
        // y este part no abre otro. Solo si es ESA tal cual: con otra
        // descripción u otra proporción es una imagen nueva, en su bloque, y
        // el de antes queda como estaba.
        const named =
          wantsNow && propuestaAnterior ? findEarlier(earlier, propuestaAnterior) : null;
        const previous = named && isSameImage(named, descripcion, proporcion) ? named : null;
        if (previous) {
          const reason = await blockedBy(pedido, previous.proposalId);
          if (reason)
            return { proposalId: null, generaPropuesta: previous.proposalId, sinGenerar: reason };
          directs += 1;
          const result = await direct!.request({
            requestId: previous.proposalId,
            description: previous.description,
            aspectRatio: previous.aspectRatio,
            reuse: REUSE_EARLIER,
            keepRequested: true,
          });
          if (result.kind === "started" || result.kind === "reused") {
            return {
              proposalId: null,
              generaPropuesta: previous.proposalId,
              estado: result.generation.status === "done" ? "lista" : "generando",
            };
          }
          return {
            proposalId: null,
            generaPropuesta: previous.proposalId,
            sinGenerar: notStarted[result.kind],
          };
        }

        if (proposals >= IMAGE_PROPOSALS_PER_TURN) return { proposalId: null, limite: true };
        proposals += 1;
        const proposal = (proposalId: string) => ({
          proposalId,
          description: descripcion,
          aspectRatio: proporcion,
          proposedAt: new Date().toISOString(),
        });
        if (!wantsNow) return proposal(randomUUID());
        // Nombró una propuesta que no existe (o no se distingue): no se
        // adivina; queda como propuesta nueva y el modelo se entera. Si existe
        // pero pidió otra cosa, sigue como nueva (arriba).
        if (propuestaAnterior && !named) {
          return { ...proposal(randomUUID()), sinGenerar: "no-encontrada" as const };
        }

        const requestId = userMessage ? directRequestId(chatId, userMessage.id) : randomUUID();
        const reason = await blockedBy(pedido, requestId);
        if (reason) return { ...proposal(randomUUID()), sinGenerar: reason };
        directs += 1;
        const result = await direct.request({
          requestId,
          description: descripcion,
          aspectRatio: proporcion,
          reuse: REUSE_NEW,
          keepRequested: false,
        });
        if (result.kind === "started" || result.kind === "reused") {
          // Rehecha: la de este mensaje ya terminó. Si no, decir "generando"
          // de una que ya estaba lista.
          // `started` también puede traer una que ya salió (otra petición
          // de la misma propuesta terminó en medio): se lee su estado.
          const status = result.generation.status;
          const reusada =
            status === "done" ? "lista" : status === "deleted" ? "eliminada" : undefined;
          return { ...proposal(requestId), directa: true, ...(reusada ? { reusada } : {}) };
        }
        // Quedó como propuesta con la misma llave: su "Generar" pide esta.
        return { ...proposal(requestId), sinGenerar: notStarted[result.kind] };
      },
      toModelOutput: ({ output }) => ({
        type: "text",
        value: imageProposalForModel(output as CreateImageModelOutput),
      }),
    }),
  };
}
