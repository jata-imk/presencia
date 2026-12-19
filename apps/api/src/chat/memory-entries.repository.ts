import { Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, lt, ne, sql, type SQL } from "drizzle-orm";
import { MEMORY_HISTORY_DAYS } from "@presencia/shared";
import type { Tx } from "../db/db.service.js";
import { folders, memoryEntries } from "../db/schema.js";

// Todo acceso a `memory_entries` vive aquí, salvo olvidar las de una carpeta
// (forget-folder-memory.ts) y mover las de un chat (ChatRepository.moveToFolder).
// Las queries no filtran por user_id: el RLS de la transacción es el filtro.

export type MemoryEntryRow = typeof memoryEntries.$inferSelect;

/** De quién es una entrada para un chat: del creator en general, o de la carpeta aislada del chat. */
export type MemoryLayer = "creator" | "folder";
export type LayeredMemoryEntry = MemoryEntryRow & { layer: MemoryLayer };

const isolated = sql`${folders.memoryScope} = 'folder'`;

/**
 * La regla de alcance (la de `sameMemorySpace`, ChatRepository, con una
 * diferencia: lo del creator SÍ entra a una carpeta aislada). Un chat ve lo que
 * no es de una carpeta aislada, más lo de la suya. Se deriva del
 * `memory_scope` de ese momento y en la misma consulta. Cuenta con el leftJoin
 * a `folders`.
 */
function visibleFrom(chatId: string): SQL {
  return sql`(
    ${isolated} is not true
    or ${memoryEntries.folderId} = (select c.folder_id from chats c where c.id = ${chatId})
  )`;
}

@Injectable()
export class MemoryEntriesRepository {
  /** Las vigentes que ve un chat, de la más vieja a la más nueva. */
  activeForChat(tx: Tx, chatId: string): Promise<LayeredMemoryEntry[]> {
    return this.list(tx, chatId, eq(memoryEntries.status, "active"));
  }

  /** Las que el creator quitó, de lo que ve un chat, mientras siguen en el historial. */
  removedForChat(tx: Tx, chatId: string): Promise<LayeredMemoryEntry[]> {
    return this.list(tx, chatId, eq(memoryEntries.status, "removed"));
  }

  private async list(tx: Tx, chatId: string, status: SQL): Promise<LayeredMemoryEntry[]> {
    const rows = await tx
      .select({ entry: memoryEntries, isolated: sql<boolean>`${isolated} is true` })
      .from(memoryEntries)
      .leftJoin(folders, eq(folders.id, memoryEntries.folderId))
      .where(and(status, visibleFrom(chatId)))
      .orderBy(asc(memoryEntries.createdAt), asc(memoryEntries.id));
    return rows.map((row) => ({ ...row.entry, layer: row.isolated ? "folder" : "creator" }));
  }

  /**
   * Bloquea las que el job quiere cambiar y dice si todas siguen como las leyó:
   * vigentes e inferidas. Si el creator corrigió o quitó una mientras el modelo
   * pensaba, manda él.
   */
  async lockEditable(tx: Tx, ids: string[]): Promise<boolean> {
    if (ids.length === 0) return true;
    const rows = await tx
      .select({ id: memoryEntries.id })
      .from(memoryEntries)
      .where(
        and(
          inArray(memoryEntries.id, ids),
          eq(memoryEntries.status, "active"),
          eq(memoryEntries.source, "inferred"),
        ),
      )
      .for("update");
    return rows.length === ids.length;
  }

  async insert(
    tx: Tx,
    row: Omit<typeof memoryEntries.$inferInsert, "id" | "status" | "endedAt" | "replacedBy">,
  ): Promise<string> {
    const [entry] = await tx.insert(memoryEntries).values(row).returning({ id: memoryEntries.id });
    if (!entry) throw new Error("No se pudo guardar la entrada de memoria");
    return entry.id;
  }

  /** Dejan de ser vigentes: las reemplazó `replacedBy`, o ya no son ciertas (null). */
  async supersede(tx: Tx, ids: string[], replacedBy: string | null): Promise<void> {
    if (ids.length === 0) return;
    await tx
      .update(memoryEntries)
      .set({ status: "superseded", endedAt: sql`now()`, replacedBy })
      .where(inArray(memoryEntries.id, ids));
  }

  /** «Borrar todo lo que recuerdo»: también el historial. RLS acota al usuario. */
  async deleteAll(tx: Tx): Promise<number> {
    const rows = await tx.delete(memoryEntries).returning({ id: memoryEntries.id });
    return rows.length;
  }

  /**
   * Barrido (sin tenant, `runWorkerScan`): quién tiene historial vencido. La
   * policy `worker_scan` solo deja ver esas filas.
   */
  async usersWithExpired(tx: Tx): Promise<string[]> {
    const rows = await tx
      .selectDistinct({ userId: memoryEntries.userId })
      .from(memoryEntries)
      .where(expired);
    return rows.map((row) => row.userId);
  }

  async deleteExpired(tx: Tx): Promise<number> {
    const rows = await tx
      .delete(memoryEntries)
      .where(and(ne(memoryEntries.status, "active"), expired))
      .returning({ id: memoryEntries.id });
    return rows.length;
  }
}

/** El mismo plazo que la policy de 0079. */
const expired = lt(
  memoryEntries.endedAt,
  sql`now() - make_interval(days => ${MEMORY_HISTORY_DAYS})`,
);
