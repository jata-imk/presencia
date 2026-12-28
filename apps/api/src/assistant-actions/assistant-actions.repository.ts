import { Injectable } from "@nestjs/common";
import type {
  AssistantActionAuthorization,
  AssistantActionStatus,
  ToolPermissionMode,
} from "@presencia/shared";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Tx } from "../db/db.service.js";
import { assistantActions, toolPermissions } from "../db/schema.js";
import { CHAT_CHANGED_CHANNEL, encodeChatChanged } from "../realtime/card-events.js";

// Todo acceso a assistant_actions y tool_permissions vive aquí. Las queries no
// filtran por user_id: el RLS de la transacción es el filtro (migración 0086).

/**
 * Cuánto puede tardar una acción antes de darla por cortada (el proceso se
 * reinició a la mitad). Se decide al leer, no con un cron: solo importa cuando
 * alguien la mira.
 */
const RUNNING_FOR = sql`interval '2 minutes'`;

const status = sql<AssistantActionStatus>`case
  when ${assistantActions.status} = 'running' and ${assistantActions.startedAt} < now() - ${RUNNING_FOR}
  then 'unknown' else ${assistantActions.status} end`;

const columns = {
  id: assistantActions.id,
  chatId: assistantActions.chatId,
  action: assistantActions.action,
  data: assistantActions.data,
  title: assistantActions.title,
  status: status.as("live_status"),
  result: assistantActions.result,
  link: assistantActions.link,
  createdAt: assistantActions.createdAt,
};

export interface ActionRow {
  id: string;
  chatId: string;
  action: string;
  data: unknown;
  title: string;
  status: AssistantActionStatus;
  result: string | null;
  link: string | null;
  createdAt: Date;
}

@Injectable()
export class AssistantActionsRepository {
  listByChat(tx: Tx, chatId: string): Promise<ActionRow[]> {
    return tx
      .select(columns)
      .from(assistantActions)
      .where(eq(assistantActions.chatId, chatId))
      .orderBy(asc(assistantActions.createdAt));
  }

  findByIds(tx: Tx, ids: readonly string[]): Promise<ActionRow[]> {
    return tx
      .select(columns)
      .from(assistantActions)
      .where(inArray(assistantActions.id, [...ids]));
  }

  async findById(tx: Tx, id: string): Promise<ActionRow | undefined> {
    const [row] = await this.findByIds(tx, [id]);
    return row;
  }

  /** La misma acción que ya espera al creator en este chat, aunque se pidiera en otro mensaje. */
  async findPending(
    tx: Tx,
    input: { chatId: string; action: string; data: unknown },
  ): Promise<ActionRow | undefined> {
    const [row] = await tx
      .select(columns)
      .from(assistantActions)
      .where(
        and(
          eq(assistantActions.chatId, input.chatId),
          eq(assistantActions.action, input.action),
          eq(assistantActions.status, "pending"),
          isNull(assistantActions.app),
          sql`${assistantActions.data} = ${JSON.stringify(input.data)}::jsonb`,
        ),
      )
      .limit(1);
    return row;
  }

  /** Lo que dice la tarjeta puede cambiar aunque pida lo mismo: el texto del borrador, un aviso. */
  async retitle(tx: Tx, id: string, title: string): Promise<ActionRow | undefined> {
    const [row] = await tx
      .update(assistantActions)
      .set({ title })
      .where(and(eq(assistantActions.id, id), eq(assistantActions.status, "pending")))
      .returning(columns);
    return row;
  }

  /**
   * La acción pedida, esperando al creator. Si la respuesta se rehizo y ya había
   * una, vuelve a esperarlo: `prepare` acaba de ver que todavía hace falta. La
   * que se está haciendo no se toca, ni la que ya se hizo si es de una sola vez.
   */
  async propose(
    tx: Tx,
    input: {
      userId: string;
      chatId: string;
      requestKey: string;
      action: string;
      data: unknown;
      title: string;
      once: boolean;
    },
  ): Promise<ActionRow> {
    const { once, ...values } = input;
    // De una sola vez y cortada a la mitad: tampoco se repite, quizá sí quedó.
    const keep = once
      ? sql`${assistantActions.status} in ('running', 'done')`
      : sql`${assistantActions.status} = 'running' and ${assistantActions.startedAt} >= now() - ${RUNNING_FOR}`;
    const [row] = await tx
      .insert(assistantActions)
      .values(values)
      .onConflictDoUpdate({
        target: [assistantActions.chatId, assistantActions.requestKey],
        set: {
          title: input.title,
          status: sql`case when ${keep} then ${assistantActions.status} else 'pending' end`,
          result: sql`case when ${keep} then ${assistantActions.result} end`,
          link: sql`case when ${keep} then ${assistantActions.link} end`,
        },
      })
      .returning({ id: assistantActions.id });
    const saved = row && (await this.findById(tx, row.id));
    if (!saved) throw new Error("No se pudo guardar la acción del asistente");
    return saved;
  }

  /**
   * Aparta la acción para hacerla. `undefined` si otro clic ya la tomó o ya
   * terminó: la condición va en el mismo UPDATE, así que un doble clic no la
   * hace dos veces. Una que falló se puede volver a intentar.
   */
  async claim(
    tx: Tx,
    id: string,
    authorizedBy: AssistantActionAuthorization,
  ): Promise<ActionRow | undefined> {
    const [row] = await tx
      .update(assistantActions)
      .set({ status: "running", authorizedBy, startedAt: sql`now()`, result: null, link: null })
      .where(
        and(eq(assistantActions.id, id), inArray(assistantActions.status, ["pending", "failed"])),
      )
      .returning({ id: assistantActions.id });
    return row && this.findById(tx, row.id);
  }

  async settle(
    tx: Tx,
    id: string,
    outcome: { status: "done" | "failed" | "unknown"; result: string; link: string | null },
  ): Promise<ActionRow | undefined> {
    await tx
      .update(assistantActions)
      .set({ ...outcome, settledAt: sql`now()` })
      .where(eq(assistantActions.id, id));
    return this.findById(tx, id);
  }

  async decline(tx: Tx, id: string): Promise<void> {
    await tx
      .update(assistantActions)
      .set({ status: "declined", settledAt: sql`now()` })
      .where(
        and(eq(assistantActions.id, id), inArray(assistantActions.status, ["pending", "failed"])),
      );
  }

  /** El permiso guardado, si eligió alguno. */
  async permission(tx: Tx, toolKey: string): Promise<ToolPermissionMode | undefined> {
    const [row] = await tx
      .select({ mode: toolPermissions.mode })
      .from(toolPermissions)
      .where(eq(toolPermissions.toolKey, toolKey));
    return row?.mode as ToolPermissionMode | undefined;
  }

  /** Todos los que guardó. Uno de una acción que ya no existe también sale. */
  async permissions(tx: Tx): Promise<{ toolKey: string; mode: ToolPermissionMode }[]> {
    const rows = await tx
      .select({ toolKey: toolPermissions.toolKey, mode: toolPermissions.mode })
      .from(toolPermissions);
    return rows.map(({ toolKey, mode }) => ({ toolKey, mode: mode as ToolPermissionMode }));
  }

  async setPermission(
    tx: Tx,
    userId: string,
    toolKey: string,
    mode: ToolPermissionMode,
  ): Promise<void> {
    await tx
      .insert(toolPermissions)
      .values({ userId, toolKey, mode })
      .onConflictDoUpdate({
        target: [toolPermissions.userId, toolPermissions.toolKey],
        set: { mode, updatedAt: sql`now()` },
      });
  }

  /**
   * Avisa a las pestañas abiertas (F8.6, F10.8): el chat donde está la tarjeta
   * vuelve a leer su estado, y los que cambiaron se acomodan en el sidebar.
   */
  async notifyChats(tx: Tx, userId: string, chatIds: readonly string[]): Promise<void> {
    for (const chatId of new Set(chatIds)) {
      const payload = encodeChatChanged({ userId, chatId });
      await tx.execute(sql`select pg_notify(${CHAT_CHANGED_CHANNEL}, ${payload})`);
    }
  }
}
