import { Injectable } from "@nestjs/common";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { chats, folders } from "../db/schema.js";
import type { Tx } from "../db/db.service.js";

// Todo acceso a folders vive aquí (patrón de ChatRepository/CardsRepository).
// Las queries no filtran por user_id: el RLS de la transacción es el filtro
// (tenant_isolation, migración 0001).

export type FolderRow = typeof folders.$inferSelect;
export type FolderWithCount = FolderRow & { chatCount: number; fileCount: number };
export type FolderPatch = Partial<
  Pick<FolderRow, "name" | "icon" | "instructions" | "memoryScope" | "brandVoiceId">
>;

// INVARIANTE: chatCount cuenta exactamente lo mismo que devuelve
// GET /chats — no archivados. Si esa lista cambia de criterio (o se
// pagina), este conteo tiene que seguirla, o el badge de la carpeta va a
// decir 7 al lado de una lista de 3, que es un reporte de bug garantizado.
const chatCount = sql<number>`count(${chats.id})::int`;

// F12.7: una subconsulta y no otro LEFT JOIN: con dos, cada chat se repetiría
// por cada archivo y los dos conteos saldrían multiplicados. Con los nombres
// de tabla a mano: dentro de `sql`, drizzle puede escribir la columna sin ella.
const fileCount = sql<number>`(
  select count(*)::int from folder_files where folder_files.folder_id = folders.id
)`;

// El filtro de archivados va en el ON del LEFT JOIN y NO en un WHERE: un
// WHERE degradaría el LEFT JOIN a INNER y las carpetas vacías
// desaparecerían de la lista.
const joinActiveChats = and(eq(chats.folderId, folders.id), isNull(chats.archivedAt));

@Injectable()
export class FoldersRepository {
  // Una sola query, sin N+1. Tres detalles que parecen cosméticos y no lo
  // son: count(chats.id) y no count(*) —con count(*) una carpeta vacía
  // devuelve 1, por la fila null-extended del LEFT JOIN—; ::int porque
  // count() es bigint y node-postgres lo entrega como *string*, o sea que
  // sql<number> mentiría y `chatCount > 0` sería true para "0"; y el
  // groupBy por PK, que Postgres acepta con las demás columnas por
  // dependencia funcional.
  list(tx: Tx): Promise<FolderWithCount[]> {
    return tx
      .select({
        id: folders.id,
        userId: folders.userId,
        name: folders.name,
        icon: folders.icon,
        brandVoiceId: folders.brandVoiceId,
        instructions: folders.instructions,
        memoryScope: folders.memoryScope,
        position: folders.position,
        createdAt: folders.createdAt,
        updatedAt: folders.updatedAt,
        chatCount,
        fileCount,
      })
      .from(folders)
      .leftJoin(chats, joinActiveChats)
      .groupBy(folders.id)
      .orderBy(asc(folders.position), asc(folders.createdAt));
  }

  async findById(tx: Tx, id: string): Promise<FolderRow | undefined> {
    const [row] = await tx.select().from(folders).where(eq(folders.id, id));
    return row;
  }

  /** F12.7: con candado, para que dos «Voz propia» a la vez no creen dos voces. */
  async lockById(tx: Tx, id: string): Promise<FolderRow | undefined> {
    const [row] = await tx.select().from(folders).where(eq(folders.id, id)).for("update");
    return row;
  }

  // Necesario porque folders-store.ts reemplaza la fila entera con la
  // respuesta del PATCH: sin el conteo acá, el badge desaparecía de la UI
  // al renombrar una carpeta.
  async findByIdWithCount(tx: Tx, id: string): Promise<FolderWithCount | undefined> {
    const [row] = await tx
      .select({
        id: folders.id,
        userId: folders.userId,
        name: folders.name,
        icon: folders.icon,
        brandVoiceId: folders.brandVoiceId,
        instructions: folders.instructions,
        memoryScope: folders.memoryScope,
        position: folders.position,
        createdAt: folders.createdAt,
        updatedAt: folders.updatedAt,
        chatCount,
        fileCount,
      })
      .from(folders)
      .leftJoin(chats, joinActiveChats)
      .where(eq(folders.id, id))
      .groupBy(folders.id);
    return row;
  }

  async create(
    tx: Tx,
    input: { userId: string; name: string; icon: string | null },
  ): Promise<FolderRow> {
    const [row] = await tx.insert(folders).values(input).returning();
    if (!row) throw new Error("No se pudo crear la carpeta");
    return row;
  }

  async update(tx: Tx, id: string, patch: FolderPatch): Promise<FolderRow> {
    const [row] = await tx
      .update(folders)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(folders.id, id))
      .returning();
    if (!row) throw new Error("No se pudo actualizar la carpeta");
    return row;
  }

  /**
   * F12.7: la carpeta del chat, con lo que su turno necesita para el prompt.
   * undefined si el chat no está en una carpeta (o no es de este tenant: el
   * RLS filtra las dos tablas).
   */
  async findForChat(tx: Tx, chatId: string): Promise<FolderRow | undefined> {
    const [row] = await tx
      .select({ folder: folders })
      .from(chats)
      .innerJoin(folders, eq(folders.id, chats.folderId))
      .where(eq(chats.id, chatId));
    return row?.folder;
  }

  async delete(tx: Tx, id: string): Promise<void> {
    await tx.delete(folders).where(eq(folders.id, id));
  }
}
