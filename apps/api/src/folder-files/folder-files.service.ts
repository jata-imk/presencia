import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import {
  FOLDER_FILES_MAX,
  assetContentUrl,
  folderFileContentUrl,
  normalizeAttachmentRef,
  type FolderFileDto,
} from "@presencia/shared";
import { z } from "zod";
import { ASSET_STORAGE, type AssetDelivery, type AssetStorage } from "../assets/asset-storage.js";
import type { AssetMetadata, AssetRow } from "../assets/assets.repository.js";
import { AssetsService } from "../assets/assets.service.js";
import { downloadNameFor } from "../assets/download-name.js";
import { extensionFor } from "../assets/image-inspect.js";
import {
  RejectedAttachmentError,
  UnsupportedAttachmentError,
  cleanFilename,
  processAttachment,
  type ProcessedAttachment,
} from "../attachments/attachment-content.js";
import { sliceText } from "../attachments/attachment-digest.js";
import { sameAttachmentName } from "../attachments/attachment-view.js";
import { DbService, type Tx } from "../db/db.service.js";
import { FolderFileDigestService } from "./folder-file-digest.service.js";
import {
  FolderFilesRepository,
  type FolderFileIndexRow,
  type FolderFileListRow,
  type FolderFileWithBytes,
} from "./folder-files.repository.js";
import { readModelBytes } from "./model-bytes.js";

// Los archivos de una carpeta (F12.7, ADR-029 addendum): documentos que se
// suben a ella e imágenes de Biblioteca que cita. Guardar un documento es de
// dos pasos, como los adjuntos: los bytes primero, la fila después.
//
// No importa FoldersModule ni ChatModule: los dos dependen de este.

/**
 * Cuánto se dice que una descripción viene en camino. Pasado eso no llegó (sin
 * cuota, o la cola estaba caída) y la pantalla no se queda en «Preparando…».
 */
const DESCRIBING_MS = 10 * 60 * 1000;

const NO_FOLDER = "Esa carpeta no existe.";
const FULL = `Esta carpeta ya tiene ${String(FOLDER_FILES_MAX)} archivos, que es el máximo. Quita alguno para agregar otro.`;

@Injectable()
export class FolderFilesService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(FolderFilesRepository) private readonly repo: FolderFilesRepository,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(FolderFileDigestService) private readonly digests: FolderFileDigestService,
    @Inject(ASSET_STORAGE) private readonly storage: AssetStorage,
  ) {}

  list(userId: string, folderId: string): Promise<FolderFileDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      if (!(await this.repo.folderExists(tx, folderId))) throw new NotFoundException(NO_FOLDER);
      return (await this.repo.list(tx, folderId)).map(toFolderFileDto);
    });
  }

  /**
   * Sube un documento. Queda listo para usarse al responder; su descripción se
   * prepara después, en segundo plano. Si no se puede leer, lanza con el
   * motivo para el creator y no guarda nada.
   */
  async upload(input: {
    userId: string;
    folderId: string;
    data: Uint8Array;
    filename: string | undefined;
  }): Promise<FolderFileDto> {
    const { userId, folderId, data } = input;
    // Antes de leer el PDF y de subir nada. El conteo que manda es el de
    // abajo, con la carpeta bloqueada.
    await this.dbService.runWithTenant(userId, async (tx) => {
      if (!(await this.repo.folderExists(tx, folderId))) throw new NotFoundException(NO_FOLDER);
      await this.assertRoom(tx, folderId);
    });

    const processed = await readDocument(data, input.filename ?? "");
    const id = randomUUID();
    const storageKey = `${userId}/carpetas/${id}.${processed.extension}`;
    await this.storage.put(storageKey, processed.data, processed.mimeType);
    let row: FolderFileListRow;
    try {
      row = await this.dbService.runWithTenant(userId, async (tx) => {
        // La carpeta se pudo eliminar mientras subía (otra pestaña).
        if (!(await this.repo.lockFolder(tx, folderId))) throw new NotFoundException(NO_FOLDER);
        await this.assertRoom(tx, folderId);
        return this.repo.insert(tx, {
          id,
          userId,
          folderId,
          kind: processed.kind,
          filename: cleanFilename(input.filename, `documento.${processed.extension}`),
          mimeType: processed.mimeType,
          sizeBytes: processed.data.byteLength,
          storageKey,
          pages: processed.pages,
          scanned: processed.scanned,
          extractedText: processed.extractedText,
          truncated: processed.truncated,
        });
      });
    } catch (error) {
      // Sin fila, los bytes no los encontraría nadie.
      await this.deleteObjects([storageKey]);
      throw error;
    }
    await this.digests.enqueueAdded(userId, id);
    return toFolderFileDto(row);
  }

  /**
   * «Elegir de Biblioteca»: la carpeta cita la imagen, no la copia. Elegir una
   * que ya está devuelve la misma fila.
   */
  async addFromLibrary(userId: string, folderId: string, assetId: string): Promise<FolderFileDto> {
    const { row, added } = await this.dbService.runWithTenant(userId, async (tx) => {
      if (!(await this.repo.lockFolder(tx, folderId))) throw new NotFoundException(NO_FOLDER);
      const existing = await this.repo.findByAsset(tx, folderId, assetId);
      if (existing) return { row: existing, added: false };
      // Con candado contra eliminarla de Biblioteca a la vez (AssetsRepository.findForUse).
      const asset = await this.assets.findForUse(tx, assetId);
      if (!asset) throw new NotFoundException("Esa imagen ya no está en tu Biblioteca.");
      // Un recorte de carrusel no es una imagen de Biblioteca: se va con su original.
      if ((asset.metadata as AssetMetadata).croppedFrom) {
        throw new BadRequestException("Elige la imagen original desde Biblioteca.");
      }
      await this.assertRoom(tx, folderId);
      const created = await this.repo.insert(tx, {
        userId,
        folderId,
        assetId,
        kind: "image",
        filename: nameOfAsset(asset),
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
      });
      return { row: created, added: true };
    });
    if (added) await this.digests.enqueueAdded(userId, row.id);
    return toFolderFileDto(row);
  }

  /** Quita un archivo. Un documento se borra; una imagen se queda en Biblioteca. */
  async remove(userId: string, folderId: string, id: string): Promise<void> {
    const removed = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.delete(tx, folderId, id),
    );
    // Si ya no estaba, el resultado que se pidió ya es cierto.
    if (removed?.storageKey) await this.deleteObjects([removed.storageKey]);
  }

  /** Cómo entregarle el archivo al navegador, o null si no existe o no es suyo. */
  async deliver(
    userId: string,
    folderId: string,
    id: string,
    download = false,
  ): Promise<{ delivery: AssetDelivery; mimeType: string; filename: string } | null> {
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.findInFolder(tx, folderId, id),
    );
    if (!row) return null;
    return {
      delivery: await this.storage.deliver(
        row.bytesKey,
        row.mimeType,
        download ? row.filename : undefined,
      ),
      mimeType: row.mimeType,
      filename: row.filename,
    };
  }

  /** El texto extraído, para verlo en la web; null si no tiene (una imagen, un escaneado). */
  async readText(
    userId: string,
    folderId: string,
    id: string,
  ): Promise<{ text: string; truncated: boolean; filename: string } | null> {
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.findInFolder(tx, folderId, id),
    );
    if (!row || row.extractedText === null) return null;
    return { text: row.extractedText, truncated: row.truncated, filename: row.filename };
  }

  /**
   * El índice para el prompt de un turno. Vacío si el chat no está en una
   * carpeta, si no tiene archivos o si la lectura falla: el turno sigue sin
   * ellos, como con las cards vivas (context-builder.ts).
   */
  async indexForChat(userId: string, chatId: string): Promise<FolderFileIndexRow[]> {
    try {
      return await this.dbService.runWithTenant(userId, (tx) => this.repo.indexForChat(tx, chatId));
    } catch (error) {
      console.error("[carpetas] No se pudieron leer los archivos de la carpeta:", error);
      return [];
    }
  }

  /**
   * El archivo que `ver_archivo_de_carpeta` quiere abrir, por su id o por su
   * nombre (el más nuevo con ese nombre). Solo de la carpeta en la que está el
   * chat en este momento: uno de otra carpeta del mismo creator no se abre
   * aunque el modelo traiga su id.
   */
  findForView(userId: string, chatId: string, ref: string): Promise<FolderFileWithBytes | null> {
    const wanted = normalizeAttachmentRef(ref);
    return this.dbService.runWithTenant(userId, async (tx) => {
      const id = z.uuid().safeParse(wanted).success
        ? wanted.toLowerCase()
        : (await this.repo.namesForChat(tx, chatId)).find((file) =>
            sameAttachmentName(wanted, file.filename),
          )?.id;
      return id ? ((await this.repo.findForChat(tx, chatId, id)) ?? null) : null;
    });
  }

  /** Los bytes que ve el modelo, en base64: una imagen, o un PDF escaneado. */
  async modelData(row: FolderFileWithBytes): Promise<{ data: string; mediaType: string }> {
    const { data, mediaType } = await readModelBytes(this.storage, row);
    return { data: Buffer.from(data).toString("base64"), mediaType };
  }

  /** Las llaves de los documentos de una carpeta, en la transacción de quien la elimina. */
  documentKeys(tx: Tx, folderId: string): Promise<string[]> {
    return this.repo.documentKeys(tx, folderId);
  }

  /**
   * Borra los bytes de documentos cuyas filas ya no existen. Nunca lanza: se
   * llama después del commit. Uno que no se pudo borrar queda como bytes sin
   * fila, invisibles (ADR-011).
   */
  async deleteObjects(keys: readonly string[]): Promise<void> {
    const results = await Promise.allSettled(keys.map((key) => this.storage.delete(key)));
    const reasons = results.flatMap((r) => (r.status === "rejected" ? [r.reason as unknown] : []));
    if (reasons.length > 0) {
      console.error(
        `[carpetas] No se pudieron borrar ${String(reasons.length)} de ${String(keys.length)} archivos:`,
        reasons,
      );
    }
  }

  private async assertRoom(tx: Tx, folderId: string): Promise<void> {
    if ((await this.repo.countInFolder(tx, folderId)) >= FOLDER_FILES_MAX) {
      throw new ConflictException(FULL);
    }
  }
}

/** Lo que se lee de un documento al subirlo, o el motivo para el creator si no se puede. */
async function readDocument(data: Uint8Array, filename: string): Promise<ProcessedAttachment> {
  let processed: ProcessedAttachment;
  try {
    processed = await processAttachment(data, filename);
  } catch (error) {
    if (error instanceof UnsupportedAttachmentError) {
      throw new UnsupportedMediaTypeException(
        "Este tipo de archivo no se puede guardar en una carpeta. Prueba con un PDF o un archivo .md, .txt, .csv o .json.",
      );
    }
    if (error instanceof RejectedAttachmentError) {
      throw new UnprocessableEntityException(error.message);
    }
    throw error;
  }
  if (processed.kind === "image") {
    throw new UnsupportedMediaTypeException(
      "Las imágenes se agregan con «Elegir de Biblioteca». Si todavía no está ahí, súbela primero.",
    );
  }
  return processed;
}

/**
 * El nombre con el que el modelo y el creator reconocen una imagen. Una
 * generada no tiene archivo: su texto alternativo dice más que su id.
 */
function nameOfAsset(asset: AssetRow): string {
  const { originalName, alt } = asset.metadata as AssetMetadata;
  if (originalName?.trim() || !alt?.trim()) return cleanFilename(downloadNameFor(asset), "imagen");
  const extension = extensionFor(asset.mimeType as Parameters<typeof extensionFor>[0]);
  // Las diagonales de un texto no son carpetas (cleanFilename las quita).
  const name = sliceText(alt.trim().replace(/[\\/]/g, "-"), 80).replace(/[.\s]+$/, "");
  return cleanFilename(`${name}.${extension}`, "imagen");
}

export function toFolderFileDto(row: FolderFileListRow): FolderFileDto {
  return {
    id: row.id,
    kind: row.kind,
    filename: row.filename,
    mediaType: row.mimeType,
    sizeBytes: row.sizeBytes,
    // La de Biblioteca con su URL de siempre: el navegador ya la tiene en caché.
    url: row.assetId ? assetContentUrl(row.assetId) : folderFileContentUrl(row.folderId, row.id),
    assetId: row.assetId,
    pages: row.pages,
    scanned: row.scanned,
    truncated: row.truncated,
    description: row.description,
    describing:
      row.description === null &&
      row.describedAt === null &&
      Date.now() - row.createdAt.getTime() < DESCRIBING_MS,
    createdAt: row.createdAt.toISOString(),
  };
}
