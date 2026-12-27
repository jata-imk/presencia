import {
  CREATE_IMAGE_TOOL_NAME,
  MEMORY_TOOL_NAME,
  READ_LINK_TOOL_NAME,
  VIEW_ATTACHMENT_TOOL_NAME,
  VIEW_FOLDER_FILE_TOOL_NAME,
} from "@presencia/shared";
import { forceTool } from "../ai/fallback.js";

// 2026-12-26 (ADR-026, addendum "el chip como permiso"): cómo obliga «Crear una
// imagen» del menú ＋ a que el mensaje termine en una imagen. Puro, para
// probarlo sin el turno; hermano de web/force-search.ts.
//
// - La instrucción va en el prompt de sistema mientras la imagen no se pide:
//   un eslabón que razona siempre recibe la tool en `auto` (ai/fallback.ts
//   `acceptsForcedToolChoice`), y ahí es lo único que obliga.
// - La tool forzada encima (`forceTool`). No desde el primer paso: lo que la imagen necesita
//   puede estar en un archivo de la carpeta, un adjunto viejo, un enlace o la
//   memoria, así que los primeros pasos obligan a ALGO de esa lista, y luego a
//   la imagen. Los borradores quedan fuera hasta entonces, o el modelo cumplía
//   con uno.
// - En cuanto la pide, el turno queda libre: con la tool todavía forzada, el
//   modelo volvería a llamarla hasta agotar los pasos.
// - Se midió contra forzar la imagen desde el primer paso: empatan en todo,
//   menos en que esa no puede abrir el archivo donde está el precio.

/** Las tools que solo leen. La búsqueda web no: se cobra aparte y tiene su propio chip. */
const READING_TOOLS: readonly string[] = [
  VIEW_FOLDER_FILE_TOOL_NAME,
  VIEW_ATTACHMENT_TOOL_NAME,
  MEMORY_TOOL_NAME,
  READ_LINK_TOOL_NAME,
];

/** Cuántos pasos puede leer antes de que solo quede pedir la imagen. */
export const READING_STEPS = 2;
/** Hasta qué paso se obliga: si el input sale inválido una y otra vez, no se gastan todos. */
export const FORCED_STEPS = 4;

export const FORCE_IMAGE_NOTE =
  "El usuario activó «Crear una imagen» para este mensaje: con lo que escribió, " +
  `genera una imagen llamando ${CREATE_IMAGE_TOOL_NAME}, aunque no lo diga como orden, ` +
  "lo pregunte o suene a una publicación. Activarlo ya es su permiso: no hacen falta " +
  "generarAhora ni pedido, y no le preguntes antes: la composición, la proporción y el " +
  "estilo que falten, decídelos tú. Si pide un dato que no tienes a la vista y está en un " +
  "adjunto, un enlace o su memoria, léelo antes; si no hace falta ninguno, llámala de una " +
  "vez. No crees un borrador, salvo que también lo pida.";

/**
 * Solo si la carpeta del chat tiene archivos. Va aparte y al final porque, dicho
 * de paso, Luna dejaba en blanco el precio que estaba en el menú (5 de 12 veces
 * lo abría; ADR-026).
 */
export const FOLDER_FILES_NOTE =
  "Esta carpeta tiene archivos. Antes de pedir la imagen, compara el mensaje con " +
  "<archivos_de_la_carpeta>: si nombra un producto, un precio, una fecha u otro dato que " +
  `uno de ellos pueda tener, tu primera llamada es ${VIEW_FOLDER_FILE_TOOL_NAME} con ese ` +
  "archivo, no la memoria ni la imagen. Una imagen con el espacio del precio vacío, " +
  "cuando el precio estaba en el archivo, no le sirve.";

/**
 * Ya pedida: sin decirlo, "algo para mi post" traía además un borrador que nadie
 * pidió.
 */
export const IMAGE_ASKED_NOTE =
  "La imagen de «Crear una imagen» ya está pedida en este mensaje. Contesta con lo que " +
  "te devolvió la herramienta: no pidas otra ni crees un borrador, salvo que el mensaje " +
  "también lo pida.";

/** Lo que se mira de los pasos anteriores del turno. */
interface PastStep {
  toolCalls: readonly { toolName: string; invalid?: boolean }[];
  toolResults: readonly { toolName: string; output: unknown }[];
}

/**
 * Si la tool dejó una imagen o una propuesta. Con la imagen de partida que no
 * está (`sinReferencia`) no deja nada, y con una falla no hay resultado.
 */
function leftImage({ toolName, output }: PastStep["toolResults"][number]): boolean {
  const { sinReferencia } = (output ?? {}) as { sinReferencia?: unknown };
  return toolName === CREATE_IMAGE_TOOL_NAME && sinReferencia === undefined;
}

/**
 * Lo que `prepareStep` le cambia a cada paso de un mensaje con «Crear una
 * imagen». Las instrucciones van siempre: el AI SDK conserva las del paso
 * anterior, y sin cambiarlas la nota seguiría pidiendo otra imagen.
 */
export function forcedImageStep({
  system,
  steps,
  available,
}: {
  system: string;
  steps: readonly PastStep[];
  /** Las tools de este turno: solo se ofrecen las que existen. */
  available: readonly string[];
}) {
  if (steps.some((step) => step.toolResults.some(leftImage))) {
    return { instructions: `${system}\n\n${IMAGE_ASKED_NOTE}` };
  }
  // La llamó y no quedó nada: lo que sigue lo dice la tool (corregir la imagen de
  // partida, o explicarle al creator que no está). Obligarla haría otra desde cero.
  const tried = steps.some((step) =>
    step.toolCalls.some((call) => call.toolName === CREATE_IMAGE_TOOL_NAME && !call.invalid),
  );
  if (tried || steps.length >= FORCED_STEPS) return { instructions: system };
  const instructions = [
    system,
    FORCE_IMAGE_NOTE,
    ...(available.includes(VIEW_FOLDER_FILE_TOOL_NAME) ? [FOLDER_FILES_NOTE] : []),
  ].join("\n\n");
  if (steps.length >= READING_STEPS) {
    return {
      instructions,
      ...forceTool({ type: "tool", toolName: CREATE_IMAGE_TOOL_NAME }),
    };
  }
  return {
    instructions,
    ...forceTool({ type: "required" }),
    activeTools: available.filter(
      (name) => name === CREATE_IMAGE_TOOL_NAME || READING_TOOLS.includes(name),
    ),
  };
}
