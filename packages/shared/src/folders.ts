import { z } from "zod";

// Contratos de Carpetas (F6 PR8, Chat Part 3.html: ModalNewFolder,
// ModalMoveToFolder, FolderView). La tabla folders existe desde F0/F4, pero
// nunca tuvo rutas hasta ese PR.

/**
 * F12.7: con quién comparte memoria una carpeta. `shared` (el default): sus
 * chats recuerdan y se recuerdan como cualquier otro. `folder`: lo del creator
 * entra y lo de la carpeta no sale (presencia-chat.md, ADR-006 addendum F12.7).
 */
export const FOLDER_MEMORY_SCOPES = ["shared", "folder"] as const;
export type FolderMemoryScope = (typeof FOLDER_MEMORY_SCOPES)[number];

/**
 * F12.7: el tope de las instrucciones de una carpeta. Viajan en el prompt de
 * cada turno de sus chats, como «Datos fijos de tu marca» (que topa en 2000):
 * más largas costarían en cada mensaje y diluirían lo que piden.
 */
export const FOLDER_INSTRUCTIONS_MAX = 4000;

export interface FolderDto {
  id: string;
  name: string;
  icon: string | null;
  /** F12.7: lo que el creator le pide al asistente en los chats de esta carpeta; null si nada. */
  instructions: string | null;
  memoryScope: FolderMemoryScope;
  /**
   * F12.7: su voz propia, que se edita en `/brand-voices/:id`; null si sus
   * chats escriben con la Voz de marca del creator.
   */
  brandVoiceId: string | null;
  /**
   * Chats NO archivados en la carpeta (F6.5). Cuenta exactamente lo mismo
   * que devuelve `GET /chats`: el badge tiene que coincidir con la lista
   * que el acordeón muestra al expandirla.
   */
  chatCount: number;
  createdAt: string;
}

export const createFolderBodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  icon: z.string().trim().min(1).max(8).optional(),
});
export type CreateFolderBody = z.infer<typeof createFolderBodySchema>;

/**
 * PATCH /folders/:id. Desde F12.7 es parcial: el nombre (con su ícono), las
 * instrucciones o el alcance de la memoria, cada uno por su lado (la pantalla
 * de la carpeta autoguarda las instrucciones solas). Vaciar las instrucciones
 * es borrarlas: "" y null se guardan igual.
 */
export const updateFolderBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    icon: z.string().trim().min(1).max(8).optional(),
    instructions: z.string().trim().max(FOLDER_INSTRUCTIONS_MAX).nullable().optional(),
    memoryScope: z.enum(FOLDER_MEMORY_SCOPES).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "No hay nada que cambiar.",
  });
export type UpdateFolderBody = z.infer<typeof updateFolderBodySchema>;

export const folderIdParamSchema = z.object({ id: z.uuid() });

export const moveChatBodySchema = z.object({
  // null = sacar el chat de cualquier carpeta ("Sin carpeta").
  folderId: z.uuid().nullable(),
});
export type MoveChatBody = z.infer<typeof moveChatBodySchema>;
