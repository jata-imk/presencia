import { Injectable } from "@nestjs/common";
import type { CardChanged } from "./card-events.js";

type Listener<E> = (event: E) => void | Promise<void>;

/**
 * Un aviso dentro del proceso `app`, para los canales. CardListener escucha el NOTIFY
 * (quien dibuja es el worker, en otro contenedor) y lo pasa por aquí aunque el creator
 * no tenga la web abierta. En memoria: si `app` se reinicia, el aviso se pierde
 * (aceptado en ADR-030).
 */
export abstract class ChangeEvents<E> {
  private readonly listeners = new Set<Listener<E>>();

  /** Devuelve cómo dejar de escuchar. */
  onChanged(listener: Listener<E>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Nunca lanza ni espera: un canal que falla no frena el stream de la web. */
  changed(event: E): void {
    for (const listener of this.listeners) {
      try {
        void Promise.resolve(listener(event)).catch((error: unknown) => {
          console.error("[realtime] Falló quien escuchaba un cambio:", error);
        });
      } catch (error) {
        console.error("[realtime] Falló quien escuchaba un cambio:", error);
      }
    }
  }
}

/** Una publicación cambió (F12.9 PR6): Telegram entrega la imagen que se pidió ahí. */
@Injectable()
export class CardChangeEvents extends ChangeEvents<CardChanged> {}
