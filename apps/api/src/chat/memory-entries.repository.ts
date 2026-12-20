import { Injectable } from "@nestjs/common";
import { and, arrayOverlaps, asc, eq, inArray, isNull, lt, ne, sql, type SQL } from "drizzle-orm";
import { MEMORY_HISTORY_DAYS, type MemoryProseSection } from "@presencia/shared";
import type { Tx } from "../db/db.service.js";
import { chats, folders, memoryEntries, memorySummaries } from "../db/schema.js";

// Todo acceso a `memory_entries` y al resumen redactado que sale de ellas
// (`memory_summaries`) vive aquí, salvo olvidar las de una carpeta
// (forget-folder-memory.ts) y mover las de un chat (ChatRepository.moveToFolder).
// Las queries no filtran por user_id: el RLS de la transacción es el filtro.

export type MemoryEntryRow = typeof memoryEntries.$inferSelect;
export type MemorySummaryRow = typeof memorySummaries.$inferSelect;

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

/**
 * Lo que muestra una pantalla del resumen (F12.7 PR7): la de una carpeta
 * aislada, lo suyo; la del creator, todo lo que no es de una aislada. La misma
 * regla que `visibleFrom`, partida en capas. Cuenta con el leftJoin a `folders`.
 */
function shownIn(folderId: string | null): SQL {
  return folderId
    ? sql`(${isolated} and ${memoryEntries.folderId} = ${folderId})`
    : sql`${isolated} is not true`;
}

/** Una entrada con el chat de donde salió, si todavía existe. */
export type MemoryEntryWithChat = MemoryEntryRow & { chatTitle: string | null };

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

  /** Todo lo de una pantalla del resumen, también el historial. De la más vieja a la más nueva. */
  async listShown(tx: Tx, folderId: string | null): Promise<MemoryEntryWithChat[]> {
    const rows = await tx
      .select({ entry: memoryEntries, chatTitle: chats.title })
      .from(memoryEntries)
      .leftJoin(folders, eq(folders.id, memoryEntries.folderId))
      .leftJoin(chats, eq(chats.id, memoryEntries.sourceChatId))
      .where(shownIn(folderId))
      .orderBy(asc(memoryEntries.createdAt), asc(memoryEntries.id));
    return rows.map((row) => ({ ...row.entry, chatTitle: row.chatTitle }));
  }

  async findById(tx: Tx, id: string): Promise<MemoryEntryRow | undefined> {
    const [row] = await tx.select().from(memoryEntries).where(eq(memoryEntries.id, id));
    return row;
  }

  /** Como están ahora, sin bloquear: para saber qué carpetas y chats bloquear antes. */
  listByIds(tx: Tx, ids: string[]): Promise<MemoryEntryRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return tx.select().from(memoryEntries).where(inArray(memoryEntries.id, ids));
  }

  /** Bloquea las carpetas de unas entradas. Antes que ellas, como quien elimina una carpeta. */
  async lockFolders(tx: Tx, folderIds: (string | null)[]): Promise<void> {
    const ids = [...new Set(folderIds.filter((id) => id !== null))];
    if (ids.length === 0) return;
    await tx
      .select({ id: folders.id })
      .from(folders)
      .where(inArray(folders.id, ids))
      .orderBy(asc(folders.id))
      .for("share");
  }

  /**
   * Bloquea los chats de donde salieron unas entradas, antes que ellas: una que
   * las reemplaza apunta al mismo chat, y borrarlo a la vez toma los candados
   * en ese orden. `share` y no `key share`, que deja pasar un cambio de carpeta:
   * mover el chat no vería la entrada nueva y la dejaría en la carpeta de antes.
   */
  async lockSourceChats(tx: Tx, chatIds: (string | null)[]): Promise<void> {
    const ids = [...new Set(chatIds.filter((id) => id !== null))];
    if (ids.length === 0) return;
    await tx
      .select({ id: chats.id })
      .from(chats)
      .where(inArray(chats.id, ids))
      .orderBy(asc(chats.id))
      .for("share");
  }

  /** Bloquea las que el creator quiere cambiar, si siguen vigentes. Las suyas también valen. */
  lockActive(tx: Tx, ids: string[]): Promise<MemoryEntryRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return tx
      .select()
      .from(memoryEntries)
      .where(and(inArray(memoryEntries.id, ids), eq(memoryEntries.status, "active")))
      .orderBy(asc(memoryEntries.id))
      .for("update");
  }

  /** Las quitó el creator: no vuelven a anotarse mientras sigan en el historial. */
  async remove(tx: Tx, ids: string[]): Promise<number> {
    if (ids.length === 0) return 0;
    const rows = await tx
      .update(memoryEntries)
      .set({ status: "removed", endedAt: sql`now()` })
      .where(and(inArray(memoryEntries.id, ids), eq(memoryEntries.status, "active")))
      .returning({ id: memoryEntries.id });
    await this.dropSummariesOf(tx, ids);
    return rows.length;
  }

  /** «Deshacer» y «Restaurar»: una quitada vuelve a estar vigente. `false` si ya no está quitada. */
  async restore(tx: Tx, id: string): Promise<boolean> {
    const rows = await tx
      .update(memoryEntries)
      .set({ status: "active", endedAt: null })
      .where(and(eq(memoryEntries.id, id), eq(memoryEntries.status, "removed")))
      .returning({ id: memoryEntries.id });
    return rows.length > 0;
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
    await this.dropSummariesOf(tx, ids);
  }

  /** El resumen redactado de una pantalla, vigente o no. */
  async findSummary(tx: Tx, folderId: string | null): Promise<MemorySummaryRow | undefined> {
    const [row] = await tx
      .select()
      .from(memorySummaries)
      .where(folderId ? eq(memorySummaries.folderId, folderId) : isNull(memorySummaries.folderId));
    return row;
  }

  /** Uno por pantalla: el nuevo ocupa el lugar del anterior. */
  async saveSummary(
    tx: Tx,
    row: {
      userId: string;
      folderId: string | null;
      sections: MemoryProseSection[];
      entryIds: string[];
    },
  ): Promise<MemorySummaryRow> {
    const { sections, entryIds } = row;
    const [saved] = await tx
      .insert(memorySummaries)
      .values(row)
      .onConflictDoUpdate({
        target: [memorySummaries.userId, memorySummaries.folderId],
        set: { sections, entryIds, writtenAt: sql`now()` },
      })
      .returning();
    if (!saved) throw new Error("No se pudo guardar el resumen de memoria");
    return saved;
  }

  /**
   * Lo que dejó de ser vigente no se queda escrito en un resumen. Ya no se
   * enseñaría (memory-summary.service.ts), pero quitar es quitar.
   */
  private async dropSummariesOf(tx: Tx, entryIds: string[]): Promise<void> {
    await tx.delete(memorySummaries).where(arrayOverlaps(memorySummaries.entryIds, entryIds));
  }

  /** «Borrar todo lo que recuerdo»: también el historial y lo redactado. RLS acota al usuario. */
  async deleteAll(tx: Tx): Promise<number> {
    const rows = await tx.delete(memoryEntries).returning({ id: memoryEntries.id });
    await tx.delete(memorySummaries);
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
