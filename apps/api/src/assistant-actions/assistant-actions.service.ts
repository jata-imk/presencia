import { HttpException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  APP_ACTIONS,
  APP_ACTION_NAMES,
  defaultPermission,
  type AppActionInput,
  type AppActionName,
  type AppActionOutput,
  type AssistantActionAuthorization,
  type AssistantActionDto,
  type ToolPermissionMode,
  type ToolPermissionsDto,
  type UpdateToolPermissionsBody,
} from "@presencia/shared";
import { DbService, type Tx } from "../db/db.service.js";
import type { ReferenceFinder } from "../images/find-reference.js";
import { ActionRegistry, OutcomeUnknownError } from "./action-registry.js";
import type { LiveAction } from "./action-context.js";
import { AssistantActionsRepository, type ActionRow } from "./assistant-actions.repository.js";
import { requestKeyOf } from "./request-key.js";

// Los permisos del asistente (F12.9, ADR-033). La tool nunca ejecuta por su
// cuenta: pide la acción aquí, y aquí se decide si queda como tarjeta o se hace.
// El clic del creator llega por el controller, sin modelo de por medio, y corre
// el mismo código.

/** Lo que el servidor confirmó del mensaje del creator (app-action.tool.ts). */
export interface AskedBy {
  /** El mensaje que contesta el turno. */
  messageId: string;
  /** El pedido es suyo, sin nada de fuera de por medio: con permiso «siempre», se hace. */
  ordered: boolean;
  /** Las tarjetas de la respuesta anterior, si su último mensaje puede confirmarlas. */
  accepted: readonly string[];
  /** Se está rehaciendo la respuesta a ese mensaje («Reintentar», «Regenerar»). */
  regenerated?: boolean;
  /** Las imágenes de este chat, para la acción que las pone en una publicación. */
  findImage: ReferenceFinder;
}

const COULD_NOT = "No se pudo hacer el cambio. Inténtalo de nuevo.";

@Injectable()
export class AssistantActionsService {
  constructor(
    @Inject(DbService) private readonly db: DbService,
    @Inject(AssistantActionsRepository) private readonly repo: AssistantActionsRepository,
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
  ) {}

  async list(userId: string, chatId: string): Promise<AssistantActionDto[]> {
    const rows = await this.db.runWithTenant(userId, (tx) => this.repo.listByChat(tx, chatId));
    return rows.map(toDto);
  }

  /**
   * Cómo van las acciones que cita el historial, para el modelo. `null` si la
   * lectura falló: el turno sigue, y el modelo sabe que no conoce el estado.
   */
  async forContext(
    userId: string,
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, LiveAction> | null> {
    if (ids.length === 0) return new Map();
    try {
      const rows = await this.db.runWithTenant(userId, (tx) => this.repo.findByIds(tx, ids));
      return new Map(rows.map(({ id, status, result }) => [id, { status, result }]));
    } catch (error) {
      console.error("[acciones] No se pudo leer el estado de las acciones del chat:", error);
      return null;
    }
  }

  /** Lo que pide el modelo: queda como tarjeta, o se hace si el creator ya lo autorizó. */
  async request(
    userId: string,
    chatId: string,
    input: AppActionInput,
    asked: AskedBy,
  ): Promise<AppActionOutput> {
    const permission = await this.db.runWithTenant(userId, (tx) =>
      this.permission(tx, input.accion),
    );
    if (permission === "never") return { estado: "apagada" };

    const handler = this.handler(input.accion);
    const once = handler.once === true;
    const prepared = await handler.prepare({ userId, chatId, findImage: asked.findImage }, input);
    if (prepared.kind === "unchanged") return { estado: "igual", motivo: prepared.reason };
    if (prepared.kind === "invalid") return { estado: "no_se_puede", motivo: prepared.reason };

    const { data, title } = prepared;
    const wanted = { chatId, action: input.accion, data };
    const row = await this.db.runWithTenant(userId, async (tx) => {
      const pending = await this.repo.findPending(tx, wanted);
      if (pending) {
        if (pending.title === title) return pending;
        return (await this.repo.retitle(tx, pending.id, title)) ?? pending;
      }
      return this.repo.propose(tx, {
        ...wanted,
        userId,
        requestKey: requestKeyOf(asked.messageId, input.accion, data),
        title,
        once,
      });
    });
    // El modelo volvió a pedir lo que ya estaba en la tarjeta, en vez de confirmarla: es un sí.
    if (asked.accepted.includes(row.id)) return this.confirmByReply(userId, row.id);
    // Al rehacerla, el modelo puede escribir otro mensaje y no caer en la misma fila:
    // la que no se debe repetir vuelve a preguntar aunque tenga «siempre».
    const again = once && asked.regenerated === true;
    if (
      permission === "always" &&
      asked.ordered &&
      !again &&
      APP_ACTIONS[input.accion].allowsAlways
    ) {
      return toOutput(await this.execute(userId, row.id, "always"));
    }
    return toOutput(row);
  }

  /** El creator contestó que sí a la tarjeta. Las que siempre preguntan solo se hacen con su botón. */
  async confirmByReply(userId: string, id: string): Promise<AppActionOutput> {
    const { row, permission } = await this.db.runWithTenant(userId, async (tx) => {
      const found = await this.repo.findById(tx, id);
      return { row: found, permission: found && (await this.permission(tx, found.action)) };
    });
    if (!row) return { estado: "sin_permiso" };
    // La apagó después de esta tarjeta. Su botón sí sirve: ahí lo hace el creator.
    if (permission === "never") return { estado: "apagada" };
    if (row.status === "declined") {
      return {
        estado: "no_se_puede",
        motivo:
          "el creator ya le dio «No» a esa tarjeta. Si ahora sí lo quiere, pide el cambio otra " +
          "vez, sin confirmar, para dejarle otra.",
      };
    }
    if (!APP_ACTIONS[row.action as AppActionName].allowsAlways) return toOutput(row);
    const output = toOutput(await this.execute(userId, id, "reply"));
    return "resultado" in output ? { ...output, confirmada: true } : output;
  }

  /** «Hacerlo». Con `always`, además, no se vuelve a preguntar por esta acción. */
  async confirm(userId: string, id: string, always = false): Promise<AssistantActionDto> {
    return toDto(await this.execute(userId, id, "button", always));
  }

  /** «No». Una que ya se hizo se queda como está. */
  async decline(userId: string, id: string): Promise<AssistantActionDto> {
    const row = await this.db.runWithTenant(userId, async (tx) => {
      await this.repo.decline(tx, id);
      const current = await this.repo.findById(tx, id);
      if (current) await this.repo.notifyChats(tx, userId, [current.chatId]);
      return current;
    });
    if (!row) throw notFound();
    return toDto(row);
  }

  /** Configuración › Herramientas: el permiso de cada acción; sin guardar ninguno, el de fábrica. */
  async permissions(userId: string): Promise<ToolPermissionsDto> {
    const saved = await this.db.runWithTenant(userId, (tx) => this.repo.permissions(tx));
    const modes = new Map(saved.map(({ toolKey, mode }) => [toolKey, mode]));
    return {
      permissions: Object.fromEntries(
        APP_ACTION_NAMES.map((name) => [name, modes.get(name) ?? defaultPermission(name)]),
      ) as ToolPermissionsDto["permissions"],
    };
  }

  /** El de una sola acción, para quien la hace por otro camino. */
  permissionOf(userId: string, action: AppActionName): Promise<ToolPermissionMode> {
    return this.db.runWithTenant(userId, (tx) => this.permission(tx, action));
  }

  /** Cambia solo los que vienen. */
  async updatePermissions(
    userId: string,
    { permissions }: UpdateToolPermissionsBody,
  ): Promise<ToolPermissionsDto> {
    await this.db.runWithTenant(userId, async (tx) => {
      for (const name of APP_ACTION_NAMES) {
        const mode = permissions[name];
        if (mode) await this.repo.setPermission(tx, userId, name, mode);
      }
    });
    return this.permissions(userId);
  }

  private async permission(tx: Tx, action: string): Promise<ToolPermissionMode> {
    return (await this.repo.permission(tx, action)) ?? defaultPermission(action as AppActionName);
  }

  /**
   * La hace una sola vez. Si otro clic ya la tomó, contesta con su estado de hoy.
   * El cambio corre en la transacción de su propio servicio, no en esta: si el
   * proceso muere a la mitad, la fila se queda en `running` y se lee `unknown`.
   */
  private async execute(
    userId: string,
    id: string,
    by: AssistantActionAuthorization,
    always = false,
  ): Promise<ActionRow> {
    const { row, claimed } = await this.db.runWithTenant(userId, async (tx) => {
      const taken = await this.repo.claim(tx, id, by);
      const current = taken ?? (await this.repo.findById(tx, id));
      if (!current) throw notFound();
      // También si ya estaba hecha: por Telegram, quien confirmó con un «sí» todavía
      // tiene el botón de «no volver a preguntar». A una que ya le dio «No», no.
      const wanted = current.status !== "declined";
      if (always && wanted && APP_ACTIONS[current.action as AppActionName].allowsAlways) {
        await this.repo.setPermission(tx, userId, current.action, "always");
      }
      return { row: current, claimed: taken !== undefined };
    });
    if (!claimed) return row;

    let outcome: { status: "done" | "failed" | "unknown"; result: string; link: string | null };
    let changed: string[] = [];
    try {
      const done = await this.handler(row.action).run({ userId, chatId: row.chatId }, row.data);
      outcome = { status: "done", result: done.result, link: done.link ?? null };
      changed = done.chatIds;
    } catch (error) {
      // Lo que ya no existe o no se puede (404, 409) trae su propio motivo.
      const known = error instanceof HttpException && error.getStatus() < 500;
      const unknown = error instanceof OutcomeUnknownError;
      if (!known) console.error(`[acciones] Falló ${row.action} (${id}):`, error);
      outcome = {
        status: unknown ? "unknown" : "failed",
        result: known || unknown ? error.message : COULD_NOT,
        link: null,
      };
    }
    const settled = await this.db.runWithTenant(userId, async (tx) => {
      const saved = await this.repo.settle(tx, id, outcome);
      await this.repo.notifyChats(tx, userId, [row.chatId, ...changed]);
      return saved;
    });
    // Sin fila: la acción borró su chat, o lo borraron mientras corría.
    return settled ?? { ...row, ...outcome };
  }

  private handler(action: string) {
    const handler = this.registry.get(action);
    if (!handler) throw new Error(`Ningún módulo registró la acción ${action}.`);
    return handler;
  }
}

const notFound = () => new NotFoundException("Esa acción ya no existe.");

function toDto({ createdAt, ...row }: ActionRow): AssistantActionDto {
  const { id, chatId, action, title, status, result, link, data } = row;
  return {
    id,
    chatId,
    action,
    title,
    status,
    result,
    link,
    cardId: cardIdOf(data),
    createdAt: createdAt.toISOString(),
  };
}

/** Las acciones sobre una publicación guardan su id en `cardId`. */
function cardIdOf(data: unknown): string | null {
  const { cardId } = (data ?? {}) as { cardId?: unknown };
  return typeof cardId === "string" ? cardId : null;
}

/** La fila como la guarda la parte del mensaje. */
function toOutput(row: ActionRow): AppActionOutput {
  const cardId = cardIdOf(row.data);
  const base = {
    accionId: row.id,
    accion: row.action as AppActionName,
    resumen: row.title,
    ...(cardId ? { cardId } : {}),
  };
  switch (row.status) {
    case "done":
      return {
        estado: "hecha",
        ...base,
        resultado: row.result ?? row.title,
        ...(row.link ? { enlace: row.link } : {}),
      };
    case "failed":
      return { estado: "fallo", ...base, resultado: row.result ?? COULD_NOT };
    case "running":
    case "unknown":
      return {
        estado: "en_duda",
        ...base,
        resultado: row.result ?? "No se sabe si el cambio quedó.",
      };
    default:
      return { estado: "propuesta", ...base };
  }
}
