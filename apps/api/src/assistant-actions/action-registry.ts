import { Injectable } from "@nestjs/common";
import type { AppActionInput, AppActionName } from "@presencia/shared";

// El registro de lo que el asistente puede hacer (F12.9, ADR-033). Cada módulo
// (hoy el chat; luego publicaciones, ritmo, Telegram) registra sus acciones al
// arrancar, y este módulo no importa a ninguno: así el chat puede usar una
// acción de Telegram sin que los dos módulos se importen entre sí.

export interface ActionContext {
  userId: string;
  /** El chat donde se pidió. */
  chatId: string;
}

/** De qué es el cambio, con las palabras que pudo usar el creator (creator-consent.ts). */
export interface ActionSubject {
  /** Es sobre la conversación abierta. */
  here: boolean;
  /** Si es otra: su título, o como la nombró. Basta con uno. */
  chat: readonly string[];
  /** La carpeta de la que habla, si el cambio es de carpeta. Basta con uno. */
  folder?: readonly string[];
}

export type PreparedAction<D> =
  | { kind: "ready"; data: D; /** Lo que dice la tarjeta. */ title: string; subject: ActionSubject }
  /** Ya estaba así: no hay nada que confirmar. */
  | { kind: "unchanged"; reason: string }
  /** Falta un dato o no existe. `reason` es para el modelo. */
  | { kind: "invalid"; reason: string };

export interface ActionResult {
  /** Lo que pasó, para el creator y para el modelo: «Archivé este chat.» */
  result: string;
  /** Los chats que cambiaron, para avisar a las pestañas abiertas. */
  chatIds: string[];
}

export interface ActionHandler<D = unknown> {
  /**
   * Convierte lo que pidió el modelo en los datos con que se ejecutará. Solo
   * lee: nunca cambia nada.
   */
  prepare(context: ActionContext, input: AppActionInput): Promise<PreparedAction<D>>;
  /**
   * Lo hace, con el mismo servicio que usa la pantalla. Puede correr días
   * después de `prepare`: lo que ya no existe se lanza como HttpException, y su
   * mensaje es el que ve el creator.
   */
  run(context: ActionContext, data: D): Promise<ActionResult>;
}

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
