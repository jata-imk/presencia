import { Inject, Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { BossService } from "../jobs/boss.service.js";
import { enProcesoWorker } from "../jobs/process-role.js";
import {
  COMPACTION_EXPIRE_SECONDS,
  COMPACTION_QUEUE,
  HistoryCompactionService,
  type CompactionJob,
} from "./history-compaction.service.js";
import {
  MEMORY_DISTILL_EXPIRE_SECONDS,
  MEMORY_DISTILL_QUEUE,
  MemoryDistillService,
  type MemoryDistillJob,
} from "./memory-distill.service.js";
import {
  MEMORY_INDEX_EXPIRE_SECONDS,
  MEMORY_INDEX_QUEUE,
  MemoryService,
  type MemoryIndexJob,
} from "./memory.service.js";

export const MEMORY_CLEANUP_QUEUE = "memory.cleanup";

/**
 * Los consumidores de las colas del chat (F10.8): la compactación, el
 * indexado de la memoria y, desde F12.7, el Resumen de memoria (anotar al
 * quedar inactivo un chat, y borrar el historial vencido). La lógica vive en
 * HistoryCompactionService, MemoryService y MemoryDistillService; esto solo las
 * registra.
 *
 * `retryLimit` implícito en 0, salvo el Resumen de memoria. Una compactación
 * que falla se vuelve a encolar en el siguiente turno que pase del umbral, y
 * mientras tanto el techo mecánico (history-window.ts) acota lo que viaja al
 * modelo.
 */
@Injectable()
export class ChatJobs implements OnApplicationBootstrap {
  constructor(
    @Inject(BossService) private readonly boss: BossService,
    @Inject(HistoryCompactionService) private readonly compaction: HistoryCompactionService,
    @Inject(MemoryService) private readonly memory: MemoryService,
    @Inject(MemoryDistillService) private readonly distill: MemoryDistillService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Mismo criterio que ImagesJobs: fatal en el worker, tolerado en la API.
    try {
      await this.boss.registerOnDemand<CompactionJob>({
        queue: COMPACTION_QUEUE,
        expireInSeconds: COMPACTION_EXPIRE_SECONDS,
        handler: (data) => this.compaction.compact(data),
      });
      // Sin reintentos, como el resto: un intercambio que no se indexó solo
      // falta en la memoria, y `memoria:reindexar` lo recupera.
      await this.boss.registerOnDemand<MemoryIndexJob>({
        queue: MEMORY_INDEX_QUEUE,
        expireInSeconds: MEMORY_INDEX_EXPIRE_SECONDS,
        handler: (data) => this.memory.index(data),
      });
      // Dos reintentos: si algo cambió mientras el modelo pensaba, la corrida se
      // descarta para repetirla, y un chat que ya no recibe mensajes no tendría
      // otra oportunidad.
      await this.boss.registerOnDemand<MemoryDistillJob>({
        queue: MEMORY_DISTILL_QUEUE,
        retryLimit: 2,
        // Y con espera: los proveedores caídos dos minutos se comían los tres
        // intentos de golpe.
        retryDelaySeconds: 5 * 60,
        expireInSeconds: MEMORY_DISTILL_EXPIRE_SECONDS,
        handler: (data) => this.distill.handle(data),
      });
      // De madrugada en México. Sin reintentos: el reintento es el de mañana.
      await this.boss.registerRecurring({
        queue: MEMORY_CLEANUP_QUEUE,
        cron: "40 9 * * *",
        expireInSeconds: 10 * 60,
        handler: async () => {
          const deleted = await this.distill.cleanup();
          if (deleted > 0) console.log(`[memoria] ${deleted} entradas del historial borradas.`);
        },
      });
    } catch (error) {
      if (enProcesoWorker()) throw error;
      console.error(
        `[jobs] ${COMPACTION_QUEUE}/${MEMORY_INDEX_QUEUE}/${MEMORY_DISTILL_QUEUE}/${MEMORY_CLEANUP_QUEUE} ` +
          "no quedaron todas escuchando; la API sigue sin ellas:",
        error,
      );
    }
  }
}
