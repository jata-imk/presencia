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

// El Resumen de memoria (F12.7 PR6): lo que el asistente sabe del creator,
// anotado en silencio cuando un chat queda inactivo. Por dentro son entradas
// cortas (`memory_entries`); por fuera, un resumen por secciones.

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

/** Cuántos días queda en el historial lo que dejó de ser vigente o se quitó. */
export const MEMORY_HISTORY_DAYS = 30;

/** Quién es el creator en general. Las demás secciones son una por negocio o cliente. */
export const MEMORY_GENERAL_SECTION = "Panorama";
/** Lo suyo que no toca su contenido: va al final, y es lo primero que cede lugar. */
export const MEMORY_PERSONAL_SECTION = "Personal";

export interface MemorySearchOutput {
  resultados: MemoryHit[];
  /** F12.7: el chat está en una carpeta aislada y solo se buscó en los chats de ella. */
  soloCarpeta?: boolean;
}
