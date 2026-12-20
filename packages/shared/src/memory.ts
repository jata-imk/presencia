import { z } from "zod";

// Memoria entre chats (F10.8): la tool con la que el chat busca en las
// conversaciones anteriores del creator, y desde F10.8.1 también en la parte
// vieja de la conversación actual que ya solo ve resumida. Vive aquí porque la
// usan los dos lados: la API la declara y la web reconoce su part para no
// pintarla como una card de publicación.

export const MEMORY_TOOL_NAME = "buscar_en_memoria";

export const memorySearchInputSchema = z.object({
  /** Qué buscar, en palabras del creator: "la promo del 2x1", "lo del aniversario". */
  consulta: z.string().trim().min(3).max(200),
});
export type MemorySearchInput = z.infer<typeof memorySearchInputSchema>;

export interface MemoryHit {
  /** El intercambio recordado, como texto (creator y Presencia). */
  fragmento: string;
  /** Título del chat donde pasó. */
  chat: string;
  /** ISO 8601. */
  fecha: string;
  /**
   * F10.8.1: el recuerdo es de esta misma conversación, de la parte que el
   * modelo ya no ve completa (quedó resumida). Si no, es de otro chat.
   * Opcional: los resultados guardados antes de F10.8.1 no lo traen.
   */
  mismoChat?: boolean;
}

// El aviso de choque (F12.7 PR7b): si lo que dice el creator en un chat no
// coincide con lo que él escribió en su memoria, Presencia se lo avisa y lo
// cambia solo si él se lo pide.

export const UPDATE_MEMORY_TOOL_NAME = "actualizar_memoria";

/** Cuántas entradas puede cambiar el asistente en un mensaje. */
export const MEMORY_UPDATES_PER_TURN = 3;

/**
 * Por qué no cambió una entrada. `sin_permiso`: la cita del creator no aparece,
 * o no nombra la memoria ni contesta a la pregunta de cambiarla. `general`: es
 * de la memoria general, y el chat está en una carpeta con memoria propia.
 * `larga`: pasa de `MEMORY_ENTRY_TEXT_MAX`.
 */
export type MemoryNotUpdatedReason =
  | "sin_permiso"
  | "no_encontrada"
  | "general"
  | "secreto"
  | "apagada"
  | "larga"
  | "limite"
  | "error";

/**
 * `igual`: la entrada ya decía eso (se rehízo la respuesta a un «sí»).
 * `ya_cambiada`: este mismo mensaje ya la cambió y ahora tiene otro id.
 * `entrada`: el id corto que le tocó al cambiarla.
 */
export type UpdateMemoryOutput =
  | { estado: "cambiada" | "ya_cambiada"; ahora: string; entrada?: string }
  | { estado: "igual"; ahora: string }
  | { estado: MemoryNotUpdatedReason };

/** Si se le muestra al creator. Las demás son avisos para que el modelo pregunte o corrija. */
export const memoryUpdateShown = ({ estado }: UpdateMemoryOutput): boolean =>
  estado !== "sin_permiso" && estado !== "larga" && estado !== "ya_cambiada";

// El Resumen de memoria (F12.7 PR6): lo que el asistente sabe del creator,
// anotado en silencio cuando un chat queda inactivo. Por dentro son entradas
// cortas (`memory_entries`), que son lo que viaja al chat; por fuera, un resumen
// redactado a partir de ellas (`memory_summaries`), que solo se lee.

/** `inferred`: la anotó el job al leer un chat. `creator`: la escribió o corrigió él; la inferencia nunca la cambia. */
export const MEMORY_ENTRY_SOURCES = ["inferred", "creator"] as const;
export type MemoryEntrySource = (typeof MEMORY_ENTRY_SOURCES)[number];

/**
 * `active`: vigente, viaja en el prompt. `superseded`: dejó de serlo porque
 * otra la reemplazó o porque ya no es cierta. `removed`: la quitó el creator.
 */
export const MEMORY_ENTRY_STATUSES = ["active", "superseded", "removed"] as const;
export type MemoryEntryStatus = (typeof MEMORY_ENTRY_STATUSES)[number];

/** Una entrada es un hecho en una línea. */
export const MEMORY_ENTRY_TEXT_MAX = 200;
export const MEMORY_ENTRY_SECTION_MAX = 40;

export const updateMemoryInputSchema = z.object({
  /** El id corto de la línea, como viene en el prompt (`memoryRef`). */
  entrada: z.string().trim().min(1).max(40),
  /** Con espacio para la marca del prompt, que el modelo a veces copia: el tope lo revisa la tool. */
  texto: z
    .string()
    .trim()
    .min(1)
    .max(MEMORY_ENTRY_TEXT_MAX * 2),
  /** Las palabras del creator con que lo pidió o dijo que sí. */
  pedido: z.string().trim().min(1).max(500),
  /** La pregunta de Presencia a la que contestó; sin ella, fue una orden directa. */
  pregunta: z.string().trim().max(500).optional(),
});
export type UpdateMemoryInput = z.infer<typeof updateMemoryInputSchema>;

/** Cuántos días queda en el historial lo que dejó de ser vigente o se quitó. */
export const MEMORY_HISTORY_DAYS = 30;

/** Quién es el creator en general. Las demás secciones son una por negocio o cliente. */
export const MEMORY_GENERAL_SECTION = "Panorama";
/** Lo suyo que no toca su contenido: va al final, y es lo primero que cede lugar. */
export const MEMORY_PERSONAL_SECTION = "Personal";

// La pantalla del resumen (F12.7 PR7). Hay una por capa: la del creator
// (Configuración › Voz de marca › Memoria) y la de cada carpeta con memoria
// propia.

/** Cuántas veces al día se puede usar «Pregunta o actualiza». No se cobra: este es su freno. */
export const MEMORY_QUESTIONS_PER_DAY = 20;
export const MEMORY_QUESTION_MAX = 500;

/** `folderId`: el resumen de esa carpeta. Sin él, el del creator. */
export const memoryScopeQuerySchema = z.object({ folderId: z.uuid().optional() });
export const memoryEntryParamSchema = z.object({ id: z.uuid() });

export const updateMemoryEntryBodySchema = z.object({
  text: z
    .string()
    .transform((text) => text.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(MEMORY_ENTRY_TEXT_MAX)),
});
export type UpdateMemoryEntryBody = z.infer<typeof updateMemoryEntryBodySchema>;

export const askMemoryBodySchema = z.object({
  text: z.string().trim().min(1).max(MEMORY_QUESTION_MAX),
  folderId: z.uuid().optional(),
});
export type AskMemoryBody = z.infer<typeof askMemoryBodySchema>;

export interface MemoryEntryDto {
  id: string;
  section: string;
  text: string;
  source: MemoryEntrySource;
}

/** Una sección del resumen redactado. El texto puede traer más de un párrafo. */
export interface MemoryProseSection {
  title: string;
  text: string;
}

/** El resumen redactado (F12.7 PR7a-2): se deriva de las entradas y solo se lee. */
export interface MemoryProseDto {
  sections: MemoryProseSection[];
  /** ISO 8601. */
  writtenAt: string;
}

export interface MemorySummaryDto {
  /** «Recordar entre chats». Apagada, el resumen se ve y se puede quitar, pero no cambiar. */
  enabled: boolean;
  /** Ya en orden: quién es, sus negocios y lo personal. */
  entries: MemoryEntryDto[];
  /** null: no hay uno que diga lo que dicen hoy las entradas. Se pide con POST /memoria/resumen. */
  prose: MemoryProseDto | null;
  /** Cuándo cambió por última vez. ISO 8601; null si nunca se ha anotado nada. */
  updatedAt: string | null;
  /** Cuántas «Pregunta o actualiza» le quedan hoy. */
  questionsLeft: number;
}

/**
 * Qué pasó en un renglón del historial. `ended`: dejó de ser cierto y no hay
 * otra que la reemplace. `removed`: la quitó el creator.
 */
export type MemoryHistoryKind = "added" | "changed" | "ended" | "removed";

export interface MemoryHistoryItem {
  entryId: string;
  kind: MemoryHistoryKind;
  /** ISO 8601. */
  at: string;
  /** Quién lo hizo: el creator, o Presencia al leer un chat. */
  by: MemoryEntrySource;
  section: string;
  text: string;
  /** Lo que decía antes, en un cambio. Más de una si se juntaron varias. */
  before: string[];
  /** De qué chat salió, si se sabe y todavía existe. */
  chat: { id: string; title: string } | null;
}

/** Un cambio que sí se guardó con «Pregunta o actualiza». */
export interface MemoryChangeDto {
  kind: "added" | "changed" | "removed";
  text: string;
  before: string[];
}

export interface MemoryAnswerDto {
  answer: string;
  /** Vacío si era una pregunta. */
  changes: MemoryChangeDto[];
  questionsLeft: number;
}

export interface MemorySearchOutput {
  resultados: MemoryHit[];
  /** F12.7: el chat está en una carpeta aislada y solo se buscó en los chats de ella. */
  soloCarpeta?: boolean;
}
