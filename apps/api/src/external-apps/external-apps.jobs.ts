import { Inject, Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { BossService } from "../jobs/boss.service.js";
import { enProcesoWorker } from "../jobs/process-role.js";
import {
  APPS_RELEASE_EXPIRE_SECONDS,
  APPS_RELEASE_QUEUE,
  AppConnectionsService,
  type AppsReleaseJob,
} from "./app-connections.service.js";

/**
 * Termina las desconexiones que quedaron a medias y retira las conexiones que
 * nadie confirmó. Cinco reintentos, cada vez más espaciados; si se agotan, avisa
 * la alerta de operación (ADR-031) y la fila sigue en «Desconectando».
 */
@Injectable()
export class ExternalAppsJobs implements OnApplicationBootstrap {
  constructor(
    @Inject(BossService) private readonly boss: BossService,
    @Inject(AppConnectionsService) private readonly connections: AppConnectionsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.boss.registerOnDemand<AppsReleaseJob>({
        queue: APPS_RELEASE_QUEUE,
        retryLimit: 5,
        retryDelaySeconds: 2 * 60,
        expireInSeconds: APPS_RELEASE_EXPIRE_SECONDS,
        handler: (data) => this.connections.finishRelease(data),
      });
    } catch (error) {
      if (enProcesoWorker()) throw error;
      console.error(`[jobs] ${APPS_RELEASE_QUEUE} no quedó lista; la API sigue sin ella:`, error);
    }
  }
}
