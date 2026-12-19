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

export interface MemorySearchOutput {
  resultados: MemoryHit[];
  /** F12.7: el chat está en una carpeta aislada y solo se buscó en los chats de ella. */
  soloCarpeta?: boolean;
}
