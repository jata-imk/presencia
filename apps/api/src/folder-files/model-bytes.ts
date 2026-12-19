import type { AssetStorage } from "../assets/asset-storage.js";
import { normalizeImage } from "../assets/image-normalize.js";
import { MODEL_IMAGE_MAX_EDGE } from "../attachments/attachment-content.js";
import type { FolderFileWithBytes } from "./folder-files.repository.js";

/**
 * Los bytes de un archivo de carpeta para el modelo: un PDF escaneado tal cual,
 * y una imagen de Biblioteca al mismo tamaño que un adjunto del chat. Se
 * reduce al leerla y no se guarda la copia: se abre de vez en cuando, y solo
 * una vez por turno.
 */
export async function readModelBytes(
  storage: AssetStorage,
  row: Pick<FolderFileWithBytes, "bytesKey" | "kind" | "mimeType">,
): Promise<{ data: Uint8Array; mediaType: string }> {
  const bytes = await storage.get(row.bytesKey);
  if (row.kind !== "image") return { data: bytes, mediaType: row.mimeType };
  const image = await normalizeImage(bytes, { maxEdge: MODEL_IMAGE_MAX_EDGE });
  return { data: image.data, mediaType: image.mimeType };
}
