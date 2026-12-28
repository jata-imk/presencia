import { Injectable } from "@nestjs/common";
import type { AppActionInput, AppActionName } from "@presencia/shared";
import type { ReferenceFinder } from "../images/find-reference.js";

// El registro de lo que el asistente puede hacer (F12.9, ADR-033). Cada módulo
// (el chat, Ritmo, Telegram) registra sus acciones al
// arrancar, y este módulo no importa a ninguno: así el chat puede usar una
// acción de Telegram sin que los dos módulos se importen entre sí.

export interface ActionContext {
  userId: string;
  /** El chat donde se pidió. */
  chatId: string;
}

/** Lo que además hay al prepararla: el turno del chat. */
export interface PrepareContext extends ActionContext {
  /** Encuentra una imagen de este chat por su id: una que mandó el creator o una generada aquí. */
  findImage: ReferenceFinder;
}

export type PreparedAction<D> =
  | { kind: "ready"; data: D; /** Lo que dice la tarjeta. */ title: string }
  /** Ya estaba así: no hay nada que confirmar. */
  | { kind: "unchanged"; reason: string }
  /** Falta un dato o no existe. `reason` es para el modelo. */
  | { kind: "invalid"; reason: string };

export interface ActionResult {
  /** Lo que pasó, para el creator y para el modelo: «Archivé este chat.» */
  result: string;
  /** Los chats que cambiaron, para avisar a las pestañas abiertas. */
  chatIds: string[];
  /** A dónde llevó, para el botón de la tarjeta: una ruta de la web («/chats/…») o una URL. */
  link?: string;
}

export interface ActionHandler<D = unknown> {
  /**
   * `prepare` no puede ver si ya se hizo (abrir un chat, mandar un mensaje):
   * repetirla la haría otra vez. Rehacer la respuesta no la vuelve a hacer.
   */
  once?: boolean;
  /**
   * Convierte lo que pidió el modelo en los datos con que se ejecutará. Solo
   * lee: nunca cambia nada.
   */
  prepare(context: PrepareContext, input: AppActionInput): Promise<PreparedAction<D>>;
  /**
   * Lo hace, con el mismo servicio que usa la pantalla. Puede correr días
   * después de `prepare`: lo que ya no existe se lanza como HttpException, y su
   * mensaje es el que ve el creator.
   */
  run(context: ActionContext, data: D): Promise<ActionResult>;
}

/**
 * Lo pidió a alguien de fuera y no se sabe si quedó (la red contestó a medias).
 * La tarjeta queda en `unknown`, sin «Reintentar»: repetirla podría duplicarla. Su
 * mensaje es el que ve el creator.
 */
export class OutcomeUnknownError extends Error {}

@Injectable()
export class ActionRegistry {
  private readonly handlers = new Map<AppActionName, ActionHandler>();

  register<D>(name: AppActionName, handler: ActionHandler<D>): void {
    if (this.handlers.has(name)) throw new Error(`La acción ${name} ya está registrada.`);
    // `data` sale de su propio `prepare`: el tipo se borra solo dentro del registro.
    this.handlers.set(name, handler);
  }

  get(name: string): ActionHandler | undefined {
    return this.handlers.get(name as AppActionName);
  }
}
