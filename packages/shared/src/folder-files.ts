import { z } from "zod";
import type { AttachmentKind, ViewAttachmentStatus } from "./attachments.js";

// F12.7: los archivos de una carpeta (ADR-029, addendum). Dos clases: un
// documento que se sube a la carpeta y es de ella, o una imagen de Biblioteca,
// que solo se cita. Sus chats ven en cada turno la lista con una descripción
// corta, y el modelo abre el que necesita con una tool.
//
// El peso por archivo y lo que se lee de él son los de un adjunto del chat
// (ATTACHMENT_MAX_BYTES, ATTACHMENT_TEXT_MAX_CHARS).

/** Cuántos archivos tiene una carpeta, documentos e imágenes juntos. */
export const FOLDER_FILES_MAX = 20;

/**
 * Lo más largo de la descripción de un archivo. Viaja en cada turno de cada
 * chat de la carpeta: con la lista llena son ~2,400 tokens estimados.
 */
export const FOLDER_FILE_DESCRIPTION_CHARS = 300;

/** Lo que se puede subir a una carpeta. Las imágenes entran desde Biblioteca. */
export const FOLDER_FILE_EXTENSIONS = [".pdf", ".md", ".txt", ".csv", ".json"] as const;

export interface FolderFileDto {
  id: string;
  kind: AttachmentKind;
  filename: string;
  mediaType: string;
  sizeBytes: number;
  /** Para verlo o bajarlo: la imagen de Biblioteca o el documento. */
  url: string;
  /** La imagen de Biblioteca que cita; null si es un documento de la carpeta. */
  assetId: string | null;
  pages: number | null;
  /** PDF sin texto: abrirlo cuesta por página. */
  scanned: boolean;
  /** Se leyó solo una parte del texto. */
  truncated: boolean;
  /** null mientras se prepara, o si no salió. */
  description: string | null;
  /** Todavía no hay descripción ni un intento: «Preparando la descripción…». */
  describing: boolean;
  createdAt: string;
}

/** El documento de una carpeta, para verlo o bajarlo (`?download=1`). */
export function folderFileContentUrl(folderId: string, fileId: string): string {
  return `/api/folders/${folderId}/files/${fileId}/content`;
}

export const addFolderFileFromLibraryBodySchema = z.object({ assetId: z.uuid() });
export type AddFolderFileFromLibraryBody = z.infer<typeof addFolderFileFromLibraryBodySchema>;

export const folderFileParamsSchema = z.object({ id: z.uuid(), fileId: z.uuid() });

/** La tool con la que el chat abre un archivo de su carpeta. */
export const VIEW_FOLDER_FILE_TOOL_NAME = "ver_archivo_de_carpeta";

export const viewFolderFileInputSchema = z.object({
  /** El id que trae la lista de archivos, o su nombre. */
  archivo: z.string().trim().min(1).max(300),
  /** Un PDF con texto: una página ("4") o un rango ("3-5"). Un texto largo: la parte ("2"). */
  paginas: z.string().trim().max(20).optional(),
});
export type ViewFolderFileInput = z.infer<typeof viewFolderFileInputSchema>;

/**
 * Lo que guarda la parte del mensaje y ve la UI: como `ViewAttachmentOutput`,
 * una referencia y nunca el contenido.
 */
export interface ViewFolderFileOutput {
  /** null si no se encontró o si ni se intentó (el tope del turno). */
  fileId: string | null;
  nombre: string;
  tipo: AttachmentKind | null;
  paginas: string | null;
  totalPaginas: number | null;
  estado: ViewAttachmentStatus;
  recortado: boolean;
}
