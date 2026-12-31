import { Injectable } from "@nestjs/common";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { AppConnectionStatus } from "@presencia/shared";
import type { Tx } from "../db/db.service.js";
import { appConnections } from "../db/schema.js";

// Todo acceso a `app_connections`. Sin filtro por user_id: el RLS de la
// transacción es el filtro (ADR-003).
//
// Cada cambio de estado dice desde cuál: una conexión que se está desconectando
// no puede volver a quedar activa porque otra petición iba a medias.

export type AppConnectionRow = typeof appConnections.$inferSelect;

@Injectable()
export class AppConnectionsRepository {
  list(tx: Tx): Promise<AppConnectionRow[]> {
    return tx.select().from(appConnections).orderBy(appConnections.createdAt);
  }

  async findById(tx: Tx, id: string): Promise<AppConnectionRow | undefined> {
    const [row] = await tx.select().from(appConnections).where(eq(appConnections.id, id));
    return row;
  }

  async findByApp(tx: Tx, app: string): Promise<AppConnectionRow | undefined> {
    const [row] = await tx.select().from(appConnections).where(eq(appConnections.app, app));
    return row;
  }

  async findByRef(tx: Tx, providerRef: string): Promise<AppConnectionRow | undefined> {
    const [row] = await tx
      .select()
      .from(appConnections)
      .where(eq(appConnections.providerRef, providerRef));
    return row;
  }

  async insertPending(
    tx: Tx,
    input: Pick<
      AppConnectionRow,
      "id" | "userId" | "app" | "providerRef" | "leftoverPermission" | "accountLabel"
    >,
  ): Promise<void> {
    await tx.insert(appConnections).values(input);
  }

  /**
   * Da por buena una que esperaba el permiso. Si una anterior dejó el suyo, este lo
   * reemplaza solo si es la misma cuenta; con otra, o si la app no lo dice, sigue
   * pendiente avisar.
   */
  async activate(
    tx: Tx,
    id: string,
    accountLabel: string | null,
  ): Promise<AppConnectionRow | undefined> {
    const [row] = await tx
      .update(appConnections)
      .set({
        status: "active",
        accountLabel,
        leftoverPermission: sql`${appConnections.leftoverPermission} and (${appConnections.accountLabel} = ${accountLabel}::text) is not true`,
        connectedAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(appConnections.id, id), eq(appConnections.status, "pending")))
      .returning();
    return row;
  }

  /** Lo que dice el proveedor de una ya conectada: sigue viva o venció. */
  async setLive(tx: Tx, id: string, live: boolean): Promise<void> {
    await tx
      .update(appConnections)
      .set({ status: live ? "active" : "expired", updatedAt: sql`now()` })
      .where(and(eq(appConnections.id, id), inArray(appConnections.status, ["active", "expired"])));
  }

  /**
   * Desde aquí Presencia ya no la usa. Repetirlo no mueve `updated_at`, que así
   * dice desde cuándo se intenta.
   */
  async startRelease(
    tx: Tx,
    id: string,
    from: readonly AppConnectionStatus[],
  ): Promise<AppConnectionRow | undefined> {
    const [row] = await tx
      .update(appConnections)
      .set({
        status: "disconnecting",
        updatedAt: sql`case when ${appConnections.status} = 'disconnecting' then ${appConnections.updatedAt} else now() end`,
      })
      .where(and(eq(appConnections.id, id), inArray(appConnections.status, [...from])))
      .returning();
    return row;
  }

  /** Ya no existe allá, y el permiso se quita a mano en la app. */
  async markCheckApp(tx: Tx, id: string): Promise<void> {
    await tx
      .update(appConnections)
      .set({ status: "check_app", updatedAt: sql`now()` })
      .where(and(eq(appConnections.id, id), eq(appConnections.status, "disconnecting")));
  }

  /** Solo cuando el proveedor confirmó que ya no existe. `false` si no había qué borrar. */
  async remove(
    tx: Tx,
    id: string,
    from: readonly ("disconnecting" | "check_app")[],
  ): Promise<boolean> {
    const rows = await tx
      .delete(appConnections)
      .where(and(eq(appConnections.id, id), inArray(appConnections.status, [...from])))
      .returning({ id: appConnections.id });
    return rows.length > 0;
  }
}
