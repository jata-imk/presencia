import { isStaticToolUIPart, type FileUIPart, type ToolUIPart, type UIMessage } from "ai";
import {
  APP_ACTION_TOOL_NAME,
  type AppActionInput,
  type AppActionOutput,
  CARD_ARCHETYPE_TOOLS,
  type ChatMessageMetadata,
  CREATE_IMAGE_TOOL_NAME,
  type CreateImageInput,
  type CreateImageOutput,
  MEMORY_TOOL_NAME,
  type CardArchetypeToolName,
  type CardToolOutput,
  type MemorySearchInput,
  type MemorySearchOutput,
  UPDATE_MEMORY_TOOL_NAME,
  type UpdateMemoryInput,
  memoryUpdateShown,
  type UpdateMemoryOutput,
  READ_LINK_TOOL_NAME,
  type ReadLinkInput,
  type ReadLinkOutput,
  VIEW_ATTACHMENT_TOOL_NAME,
  VIEW_FOLDER_FILE_TOOL_NAME,
  type ViewAttachmentInput,
  type ViewAttachmentOutput,
  type ViewFolderFileInput,
  type ViewFolderFileOutput,
  VIEW_APP_TOOL_NAME,
  type ViewAppInput,
  type ViewAppOutput,
  HELP_TOOL_NAME,
  type HelpInput,
  type HelpOutput,
  WEB_SEARCH_TOOL_NAME,
  type WebSearchInput,
  type WebSearchOutput,
} from "@presencia/shared";

// Tipado explícito en vez de InferUITools: las tools del backend no
// declaran outputSchema Zod (el execute() retorna un objeto plano), así
// que InferUITools no podría inferir `content`. CardArchetypeToolName se
// deriva de CARD_ARCHETYPE_TOOLS en @presencia/shared, no se duplica aquí.
export type CardArchetypeUITools = {
  [K in CardArchetypeToolName]: { input: unknown; output: CardToolOutput };
};

/** F10.8: la memoria entre chats, una tool que no crea una card. */
export type MemoryUITools = {
  [MEMORY_TOOL_NAME]: { input: MemorySearchInput; output: MemorySearchOutput };
};

/** F12.7 PR7b: cambiar una entrada de la memoria que el creator pidió cambiar. */
export type MemoryUpdateUITools = {
  [UPDATE_MEMORY_TOOL_NAME]: { input: UpdateMemoryInput; output: UpdateMemoryOutput };
};

/**
 * F10.10: leer un enlace (su output es una referencia: el texto no llega
 * aquí) y buscar en la web (sus resultados sí vienen completos).
 */
export type WebUITools = {
  [READ_LINK_TOOL_NAME]: { input: ReadLinkInput; output: ReadLinkOutput };
  [WEB_SEARCH_TOOL_NAME]: { input: WebSearchInput; output: WebSearchOutput };
};

/**
 * F10.11: volver a ver un adjunto (ADR-029). Su output es una referencia:
 * ni los bytes ni el texto llegan aquí.
 */
export type AttachmentUITools = {
  [VIEW_ATTACHMENT_TOOL_NAME]: { input: ViewAttachmentInput; output: ViewAttachmentOutput };
};

/** F12.7: abrir un archivo de la carpeta del chat. Como la de arriba, solo una referencia. */
export type FolderFileUITools = {
  [VIEW_FOLDER_FILE_TOOL_NAME]: { input: ViewFolderFileInput; output: ViewFolderFileOutput };
};

/**
 * F12 PR11a-2: la imagen que el asistente propone. Su output es la propuesta
 * (descripción y proporción); cómo va la generación vive en chat-image-store.
 */
export type ImageUITools = {
  [CREATE_IMAGE_TOOL_NAME]: { input: CreateImageInput; output: CreateImageOutput };
};

/**
 * F12.9: un cambio en la app que el creator pidió. Su output es la tarjeta como
 * nació; cómo va hoy vive en assistant-actions-store.
 */
export type AppActionUITools = {
  [APP_ACTION_TOOL_NAME]: { input: AppActionInput; output: AppActionOutput };
};

/** F12.9 PR3: consultar la ayuda de Presencia o la cuenta del creator. Solo leen. */
export type AppReadUITools = {
  [HELP_TOOL_NAME]: { input: HelpInput; output: HelpOutput };
  [VIEW_APP_TOOL_NAME]: { input: ViewAppInput; output: ViewAppOutput };
};

// F10.8.2: `metadata.status` marca una respuesta que se cortó o falló.
export type ChatUIMessage = UIMessage<
  ChatMessageMetadata,
  never,
  CardArchetypeUITools &
    MemoryUITools &
    MemoryUpdateUITools &
    WebUITools &
    AttachmentUITools &
    FolderFileUITools &
    ImageUITools &
    AppActionUITools &
    AppReadUITools
>;
export type CardToolPart = ToolUIPart<CardArchetypeUITools>;
export type MemoryToolPart = ToolUIPart<MemoryUITools>;
export type MemoryUpdateToolPart = ToolUIPart<MemoryUpdateUITools>;
export type WebToolPart = ToolUIPart<WebUITools>;
export type ViewToolPart = ToolUIPart<AttachmentUITools & FolderFileUITools>;
export type ImageToolPart = ToolUIPart<ImageUITools>;
export type AppActionToolPart = ToolUIPart<AppActionUITools>;
export type AppReadToolPart = ToolUIPart<AppReadUITools>;

type ChatPart = ChatUIMessage["parts"][number];

// Lista explícita, como CARD_TOOL_TYPES en la API (context-diet.ts): "toda
// tool menos la de memoria" volvería a pintar como card rota la siguiente
// tool que no crea publicaciones.
const CARD_TOOL_TYPES: ReadonlySet<string> = new Set(
  CARD_ARCHETYPE_TOOLS.map((def) => `tool-${def.toolName}`),
);

/** El texto de un mensaje del creator, como se muestra, se reintenta y se edita. */
export function messageText(message: ChatUIMessage): string {
  return message.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n");
}

/**
 * F10.9: los adjuntos de un mensaje del creator, tal cual se guardaron. Un
 * reintento o una edición los vuelven a mandar: sin ellos, el turno se
 * repetiría sin los archivos que la burbuja sigue mostrando.
 */
export function messageFiles(message: ChatUIMessage): FileUIPart[] {
  return message.parts.filter((part): part is FileUIPart => part.type === "file");
}

/**
 * Una tool que creó (o está creando) una card de publicación. Desde F10.8 no
 * toda tool es una card: la de memoria solo busca, y pintarla como card
 * dejaría una tarjeta rota en el chat.
 */
export function isCardToolPart(part: ChatPart): part is CardToolPart {
  return isStaticToolUIPart(part) && CARD_TOOL_TYPES.has(part.type);
}

export function isMemoryToolPart(part: ChatPart): part is MemoryToolPart {
  return part.type === `tool-${MEMORY_TOOL_NAME}`;
}

export function isMemoryUpdateToolPart(part: ChatPart): part is MemoryUpdateToolPart {
  return part.type === `tool-${UPDATE_MEMORY_TOOL_NAME}`;
}

/**
 * Si un `actualizar_memoria` va a la línea de pasos. Sin permiso no: el servidor
 * le pidió al modelo que preguntara, y la pregunta ya está en el texto.
 */
export function memoryUpdateVisible(part: MemoryUpdateToolPart): boolean {
  return part.state !== "output-available" || memoryUpdateShown(part.output);
}

/**
 * Abrir un archivo: un adjunto que ya no viaja completo (F10.11) o uno de la
 * carpeta del chat (F12.7). Es un paso más de la lista, como leer.
 */
export function isViewToolPart(part: ChatPart): part is ViewToolPart {
  return (
    part.type === `tool-${VIEW_ATTACHMENT_TOOL_NAME}` ||
    part.type === `tool-${VIEW_FOLDER_FILE_TOOL_NAME}`
  );
}

/** F10.10: una lectura de enlace o una búsqueda web. */
export function isWebToolPart(part: ChatPart): part is WebToolPart {
  return (
    part.type === `tool-${READ_LINK_TOOL_NAME}` || part.type === `tool-${WEB_SEARCH_TOOL_NAME}`
  );
}

/**
 * F12 PR11a-2: un `crear_imagen`. Con propuesta es su bloque propio; lo demás
 * (en curso, con error, generando una anterior) es un paso (`imageStepVisible`).
 */
export function isImageToolPart(part: ChatPart): part is ImageToolPart {
  return part.type === `tool-${CREATE_IMAGE_TOOL_NAME}`;
}

/**
 * Si un `crear_imagen` que no es bloque va a la línea de pasos: corriendo,
 * con error, o generando una propuesta anterior. Pasado el tope del turno
 * (`limite`) no se pinta.
 */
export function imageStepVisible(part: ImageToolPart): boolean {
  return part.state !== "output-available" || "generaPropuesta" in part.output;
}

/**
 * La propuesta que el bloque pinta: solo con el output ya guardado y una
 * propuesta de verdad (pasado el tope del turno no hay `proposalId`).
 */
export function imageProposalOf(
  part: ImageToolPart,
): Extract<CreateImageOutput, { proposalId: string }> | null {
  if (part.state !== "output-available" || part.output.proposalId === null) return null;
  return part.output;
}

export function isAppActionPart(part: ChatPart): part is AppActionToolPart {
  return part.type === `tool-${APP_ACTION_TOOL_NAME}`;
}

/** F12.9 PR3: una consulta a la ayuda o a la cuenta. Siempre es un paso. */
export function isAppReadPart(part: ChatPart): part is AppReadToolPart {
  return part.type === `tool-${HELP_TOOL_NAME}` || part.type === `tool-${VIEW_APP_TOOL_NAME}`;
}

/**
 * Si al detener la respuesta quedó un cambio en la app sin contestar. Aquí ya no
 * llega cómo terminó, pero el servidor lo espera y lo guarda: hay que releerla.
 */
export const hasUnsettledAction = (message: ChatUIMessage): boolean =>
  message.parts.some(
    (part) =>
      isAppActionPart(part) && part.state !== "output-available" && part.state !== "output-error",
  );

/** La tarjeta de un cambio en la app (F12.9), con el estado que tenía al nacer. */
export type AppActionCard = Extract<AppActionOutput, { accionId: string }>;

/**
 * La tarjeta que pinta esta parte. `null` si no dejó ninguna, o si confirmó con
 * un «sí» la de la respuesta anterior: esa ya tiene su tarjeta, y aquí es un paso.
 */
export function appActionCardOf(part: AppActionToolPart): AppActionCard | null {
  if (part.state !== "output-available" || !("accionId" in part.output)) return null;
  return "confirmada" in part.output ? null : part.output;
}

/**
 * Si va a la línea de pasos: corriendo, con error, o confirmada con un «sí». Lo
 * demás (ya estaba así, falta un dato) lo dice el texto de la respuesta.
 */
export function appActionStepVisible(part: AppActionToolPart): boolean {
  return part.state !== "output-available" || "confirmada" in part.output;
}
