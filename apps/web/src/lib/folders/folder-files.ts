import {
  ATTACHMENT_IMAGE_MIME_TYPES,
  ATTACHMENT_MAX_BYTES,
  FOLDER_FILES_MAX,
  attachmentKindFor,
  type AttachmentKind,
  type FolderFileDto,
} from "@presencia/shared";
import { formatSize } from "../attachments/attachments.js";
import { surelyRejected, type DropVerdict } from "../attachments/use-file-drop.js";

// Lo puro de los archivos de una carpeta (F12.7 PR5b): qué se acepta antes de
// subir, cuántos caben y qué dice cada fila. La API vuelve a validar al
// recibir, por contenido: esto solo avisa en el acto.

export const IMAGES_FROM_LIBRARY = "Las imágenes se agregan con «Elegir de Biblioteca».";
const TYPE_NOT_ACCEPTED =
  "Este tipo de archivo no se puede guardar en una carpeta. Prueba con un PDF o un archivo .md, .txt, .csv o .json.";
export const RETRYABLE_ERROR = "No se pudo subir. Revisa tu conexión e inténtalo de nuevo.";

/** Algo que todavía no está en la carpeta: un documento o una imagen que va subiendo. */
export interface FolderUpload {
  key: string;
  name: string;
  size: number;
  kind: AttachmentKind | null;
  /**
   * `reading`: ya subió completo y falta que conteste la API. De un documento
   * es cuando se lee; de una imagen, cuando entra a la carpeta.
   */
  status: "queued" | "uploading" | "reading" | "error";
  percent: number;
  error: string | null;
  /** Falló la red o el servidor: el mismo archivo puede subir al reintentar. */
  retryable: boolean;
}

/** Por qué un documento no se puede subir, o null si pasa. */
export function documentProblem(file: Pick<File, "name" | "type" | "size">): string | null {
  const kind = attachmentKindFor(file);
  if (kind === "image") return IMAGES_FROM_LIBRARY;
  if (!kind) return TYPE_NOT_ACCEPTED;
  if (file.size === 0) return "Este archivo está vacío.";
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return `Muy grande: el límite es ${formatSize(ATTACHMENT_MAX_BYTES)}.`;
  }
  return null;
}

/**
 * El documento de un intento que falló sin respuesta, si la API sí lo guardó:
 * la red se puede cortar cuando ya solo faltaba contestar. Es uno que no estaba
 * al empezar (`known`), con el mismo nombre y peso. La API limpia el nombre y
 * lo corta a 200 caracteres (`cleanFilename`).
 */
export function savedDocument(
  files: readonly FolderFileDto[],
  known: ReadonlySet<string>,
  sent: Pick<File, "name" | "size">,
): FolderFileDto | undefined {
  const name = sent.name.trim().slice(0, 200);
  return files.find(
    (file) =>
      file.assetId === null &&
      !known.has(file.id) &&
      file.filename === name &&
      file.sizeBytes === sent.size,
  );
}

/** Cuántos caben todavía, contando lo que va subiendo. */
export function folderRoom(taken: number): number {
  return Math.max(FOLDER_FILES_MAX - taken, 0);
}

const IMAGE_TYPES: readonly string[] = ATTACHMENT_IMAGE_MIME_TYPES;

/** Si lo que se arrastra se puede soltar, con lo que el navegador deja ver (solo los tipos). */
export function folderDropVerdict(types: readonly string[], room: number): DropVerdict {
  if (room === 0) return "limit";
  return types.length > 0 && types.every((t) => IMAGE_TYPES.includes(t) || surelyRejected(t))
    ? "type"
    : "accept";
}

/** "1 archivo", "3 archivos". */
export function filesLabel(count: number): string {
  return count === 1 ? "1 archivo" : `${String(count)} archivos`;
}

/** Los que son de la carpeta y se borran con ella; las imágenes son de Biblioteca. */
export function documentCount(files: readonly Pick<FolderFileDto, "assetId">[]): number {
  return files.filter((file) => file.assetId === null).length;
}

/** "PDF · 4 páginas · 1.2 MB": qué es, en una línea. */
export function fileMeta(file: Pick<FolderFileDto, "kind" | "pages" | "sizeBytes">): string {
  const what =
    file.kind === "image"
      ? "Imagen de Biblioteca"
      : file.kind === "pdf"
        ? "PDF"
        : "Archivo de texto";
  const pages = file.pages
    ? `${String(file.pages)} ${file.pages === 1 ? "página" : "páginas"}`
    : null;
  return [what, pages, formatSize(file.sizeBytes)].filter(Boolean).join(" · ");
}

/** Lo que conviene saber de cómo se leyó, o null. */
export function fileNote(file: Pick<FolderFileDto, "scanned" | "truncated">): string | null {
  if (file.scanned) return "PDF escaneado: abrirlo consume más de tu cuota.";
  if (file.truncated) return "Archivo largo: el asistente solo lee una parte.";
  return null;
}

/** La línea de una fila que todavía sube. */
export function uploadLine(upload: Pick<FolderUpload, "status" | "percent" | "kind">): string {
  switch (upload.status) {
    case "queued":
      return "En espera";
    case "uploading":
      return `Subiendo ${String(upload.percent)}%`;
    case "reading":
      return upload.kind === "image" ? "Agregando…" : "Leyendo…";
    case "error":
      return "";
  }
}
