import { Injectable } from "@nestjs/common";
import { and, asc, count, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { Tx } from "../db/db.service.js";
import { assets, chats, folderFiles, folders } from "../db/schema.js";

// Todo acceso a `folder_files` vive aquí (F12.7). Sin filtro por user_id: el
// RLS de la transacción es el filtro (ADR-003), también en `folders`, `chats` y
// `assets`.

export type FolderFileRow = typeof folderFiles.$inferSelect;
export type InsertFolderFileInput = typeof folderFiles.$inferInsert;

/** Un archivo con dónde están sus bytes: los suyos o los de la imagen que cita. */
export type FolderFileWithBytes = FolderFileRow & { bytesKey: string };

/** Lo que la pantalla muestra de cada uno: sin el texto, que puede ser de 100k caracteres. */
export type FolderFileListRow = Omit<FolderFileRow, "extractedText">;

/** Lo que viaja en el índice del prompt, en cada turno. */
export interface FolderFileIndexRow {
  id: string;
  kind: FolderFileRow["kind"];
  filename: string;
  pages: number | null;
  description: string | null;
  describedAt: Date | null;
  excerpt: string | null;
}

/** Cuánto del texto viaja mientras no haya descripción (system-prompt.ts lo corta). */
const EXCERPT_CHARS = 400;

const LIST_COLUMNS = {
  id: folderFiles.id,
  userId: folderFiles.userId,
  folderId: folderFiles.folderId,
  assetId: folderFiles.assetId,
  kind: folderFiles.kind,
  filename: folderFiles.filename,
  mimeType: folderFiles.mimeType,
  sizeBytes: folderFiles.sizeBytes,
  storageKey: folderFiles.storageKey,
  pages: folderFiles.pages,
  scanned: folderFiles.scanned,
  truncated: folderFiles.truncated,
  description: folderFiles.description,
  describedAt: folderFiles.describedAt,
  createdAt: folderFiles.createdAt,
};

const WITH_BYTES = {
  file: folderFiles,
  // El CHECK de la tabla garantiza que hay exactamente uno de los dos.
  bytesKey: sql<string>`coalesce(${folderFiles.storageKey}, ${assets.storageKey})`,
};

@Injectable()
export class FolderFilesRepository {
  /** Si la carpeta existe y es suya (RLS). Sin pasar por FoldersModule: él depende de este. */
  async folderExists(tx: Tx, folderId: string): Promise<boolean> {
    const [row] = await tx.select({ id: folders.id }).from(folders).where(eq(folders.id, folderId));
    return row !== undefined;
  }

  /**
   * La carpeta, bloqueada hasta el final de la transacción: dos archivos que
   * llegan a la vez se cuentan uno después del otro y no pasan el tope juntos,
   * y eliminar la carpeta espera (o ya la borró, y aquí da false).
   */
  async lockFolder(tx: Tx, folderId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: folders.id })
      .from(folders)
      .where(eq(folders.id, folderId))
      .for("update");
    return row !== undefined;
  }

  async countInFolder(tx: Tx, folderId: string): Promise<number> {
    const [row] = await tx
      .select({ n: count() })
      .from(folderFiles)
      .where(eq(folderFiles.folderId, folderId));
    return row?.n ?? 0;
  }

  async insert(tx: Tx, input: InsertFolderFileInput): Promise<FolderFileRow> {
    const [row] = await tx.insert(folderFiles).values(input).returning();
    if (!row) throw new Error("No se pudo registrar el archivo de la carpeta");
    return row;
  }

  /** Los de una carpeta, en el orden en que se agregaron. */
  list(tx: Tx, folderId: string): Promise<FolderFileListRow[]> {
    return tx
      .select(LIST_COLUMNS)
      .from(folderFiles)
      .where(eq(folderFiles.folderId, folderId))
      .orderBy(asc(folderFiles.createdAt), asc(folderFiles.id));
  }

  async findByAsset(tx: Tx, folderId: string, assetId: string): Promise<FolderFileRow | undefined> {
    const [row] = await tx
      .select()
      .from(folderFiles)
      .where(and(eq(folderFiles.folderId, folderId), eq(folderFiles.assetId, assetId)));
    return row;
  }

  /** Uno de esta carpeta; con el id de otra, no existe. */
  async findInFolder(
    tx: Tx,
    folderId: string,
    id: string,
  ): Promise<FolderFileWithBytes | undefined> {
    const [row] = await tx
      .select(WITH_BYTES)
      .from(folderFiles)
      .leftJoin(assets, eq(assets.id, folderFiles.assetId))
      .where(and(eq(folderFiles.id, id), eq(folderFiles.folderId, folderId)));
    return row && { ...row.file, bytesKey: row.bytesKey };
  }

  /** Para describirlo: por id, esté en la carpeta que esté. */
  async findById(tx: Tx, id: string): Promise<FolderFileWithBytes | undefined> {
    const [row] = await tx
      .select(WITH_BYTES)
      .from(folderFiles)
      .leftJoin(assets, eq(assets.id, folderFiles.assetId))
      .where(eq(folderFiles.id, id));
    return row && { ...row.file, bytesKey: row.bytesKey };
  }

  /**
   * El índice de la carpeta del chat, como está ahora. Sale de
   * `chats.folder_id` y no de un id que traiga quien llama: un chat que se
   * movió ve los archivos de la carpeta en la que está.
   */
  indexForChat(tx: Tx, chatId: string): Promise<FolderFileIndexRow[]> {
    return tx
      .select({
        id: folderFiles.id,
        kind: folderFiles.kind,
        filename: folderFiles.filename,
        pages: folderFiles.pages,
        description: folderFiles.description,
        describedAt: folderFiles.describedAt,
        // Se corta en la base: traer el texto de 20 archivos en cada turno son megas.
        excerpt: sql<
          string | null
        >`case when ${folderFiles.description} is null then left(${folderFiles.extractedText}, ${EXCERPT_CHARS}) end`,
      })
      .from(folderFiles)
      .innerJoin(chats, eq(chats.folderId, folderFiles.folderId))
      .where(eq(chats.id, chatId))
      .orderBy(asc(folderFiles.createdAt), asc(folderFiles.id));
  }

  /** Los nombres de la carpeta del chat, del más nuevo al más viejo, para buscar uno por nombre. */
  namesForChat(tx: Tx, chatId: string): Promise<{ id: string; filename: string }[]> {
    return tx
      .select({ id: folderFiles.id, filename: folderFiles.filename })
      .from(folderFiles)
      .innerJoin(chats, eq(chats.folderId, folderFiles.folderId))
      .where(eq(chats.id, chatId))
      .orderBy(desc(folderFiles.createdAt), desc(folderFiles.id));
  }

  /** Uno de la carpeta en la que está el chat ahora; con el id de otra, no existe. */
  async findForChat(tx: Tx, chatId: string, id: string): Promise<FolderFileWithBytes | undefined> {
    const [row] = await tx
      .select(WITH_BYTES)
      .from(folderFiles)
      .innerJoin(chats, eq(chats.folderId, folderFiles.folderId))
      .leftJoin(assets, eq(assets.id, folderFiles.assetId))
      .where(and(eq(chats.id, chatId), eq(folderFiles.id, id)));
    return row && { ...row.file, bytesKey: row.bytesKey };
  }

  /** Las llaves de los documentos de una carpeta: para borrar sus bytes al eliminarla. */
  async documentKeys(tx: Tx, folderId: string): Promise<string[]> {
    const rows = await tx
      .select({ key: folderFiles.storageKey })
      .from(folderFiles)
      .where(and(eq(folderFiles.folderId, folderId), isNotNull(folderFiles.storageKey)));
    return rows.flatMap((row) => (row.key ? [row.key] : []));
  }

  /** Lo quita de la carpeta. Devuelve la fila borrada, o undefined si ya no estaba. */
  async delete(
    tx: Tx,
    folderId: string,
    id: string,
  ): Promise<{ storageKey: string | null } | undefined> {
    const [row] = await tx
      .delete(folderFiles)
      .where(and(eq(folderFiles.id, id), eq(folderFiles.folderId, folderId)))
      .returning({ storageKey: folderFiles.storageKey });
    return row;
  }

  /** Guarda la descripción si todavía no la tiene; devuelve si la escribió. */
  async setDescription(tx: Tx, id: string, description: string): Promise<boolean> {
    const updated = await tx
      .update(folderFiles)
      .set({ description, describedAt: new Date() })
      .where(and(eq(folderFiles.id, id), isNull(folderFiles.description)))
      .returning({ id: folderFiles.id });
    return updated.length > 0;
  }

  /** Un intento de descripción que no salió (`digestDue` la vuelve a pedir un día después). */
  async markDescribeAttempt(tx: Tx, id: string): Promise<void> {
    await tx
      .update(folderFiles)
      .set({ describedAt: new Date() })
      .where(and(eq(folderFiles.id, id), isNull(folderFiles.description)));
  }
}
