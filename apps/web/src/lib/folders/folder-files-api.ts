import type { FolderFileDto } from "@presencia/shared";
import { apiFetch } from "../api.js";
import { uploadRaw, type Upload } from "../attachments/upload.js";

// Los archivos de una carpeta (F12.7 PR5). Un documento se sube a ella; una
// imagen se elige de Biblioteca y la carpeta solo la cita.

export function folderFilesPath(folderId: string): string {
  return `/api/folders/${encodeURIComponent(folderId)}/files`;
}

export function fetchFolderFiles(folderId: string): Promise<FolderFileDto[]> {
  return apiFetch<FolderFileDto[]>(folderFilesPath(folderId));
}

/** Los rechazos (409 llena, 415, 422) llegan como `UploadError` con su motivo. */
export function uploadFolderFile(
  folderId: string,
  file: File,
  onProgress: (percent: number) => void,
): Upload<FolderFileDto> {
  return uploadRaw<FolderFileDto>(folderFilesPath(folderId), file, onProgress);
}

/** Idempotente: una que ya está devuelve la misma fila. */
export function addFolderFileFromLibrary(
  folderId: string,
  assetId: string,
): Promise<FolderFileDto> {
  return apiFetch<FolderFileDto>(`${folderFilesPath(folderId)}/from-library`, {
    method: "POST",
    body: { assetId },
  });
}

export function removeFolderFile(folderId: string, fileId: string): Promise<void> {
  return apiFetch<void>(`${folderFilesPath(folderId)}/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
  });
}
