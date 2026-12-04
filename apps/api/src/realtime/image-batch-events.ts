import { Injectable } from "@nestjs/common";
import type { ImageBatchChanged } from "./card-events.js";

// F12 PR11b (ADR-030): el aviso en proceso de que un lote de imagen suelta
// cambió, para los canales. El NOTIFY `image_batch_changed` lo escucha
// CardListener en el proceso `app` (la imagen se dibuja en el worker), y antes
// solo lo reenviaba a las pestañas abiertas de ese usuario. Telegram necesita
// enterarse aunque el creator no tenga la web abierta: entrega la foto cuando
// termina (telegram/telegram-images.service.ts).
//
// En memoria y en el mismo proceso, como ChatEvents. Si `app` se reinicia
// mientras se dibuja, el aviso se pierde (el NOTIFY tampoco es durable): está
// aceptado en ADR-030.

type Listener = (event: ImageBatchChanged) => void | Promise<void>;

@Injectable()
export class ImageBatchEvents {
  private readonly listeners = new Set<Listener>();

  /** Escucha los lotes que cambian. Devuelve cómo dejar de escuchar. */
  onChanged(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Nunca lanza ni espera: un canal que falla no frena el stream de la web. */
  changed(event: ImageBatchChanged): void {
    for (const listener of this.listeners) {
      try {
        void Promise.resolve(listener(event)).catch((error: unknown) => {
          console.error("[realtime] Un oyente de image-batch falló:", error);
        });
      } catch (error) {
        console.error("[realtime] Un oyente de image-batch falló:", error);
      }
    }
  }
}
