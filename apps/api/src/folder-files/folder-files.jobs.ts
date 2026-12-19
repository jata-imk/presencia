import { Inject, Injectable, type OnApplicationBootstrap } from "@nestjs/common";
import { BossService } from "../jobs/boss.service.js";
import { enProcesoWorker } from "../jobs/process-role.js";
import {
  FOLDER_FILE_DIGEST_EXPIRE_SECONDS,
  FOLDER_FILE_DIGEST_QUEUE,
  FolderFileDigestService,
  type FolderFileDigestJob,
} from "./folder-file-digest.service.js";

/** La cola que describe los archivos de una carpeta (F12.7): dos reintentos, como los adjuntos. */
@Injectable()
export class FolderFilesJobs implements OnApplicationBootstrap {
  constructor(
    @Inject(BossService) private readonly boss: BossService,
    @Inject(FolderFileDigestService) private readonly digests: FolderFileDigestService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.boss.registerOnDemand<FolderFileDigestJob>({
        queue: FOLDER_FILE_DIGEST_QUEUE,
        retryLimit: 2,
        expireInSeconds: FOLDER_FILE_DIGEST_EXPIRE_SECONDS,
        handler: (data) => this.digests.describe(data),
      });
    } catch (error) {
      if (enProcesoWorker()) throw error;
      console.error(
        `[jobs] ${FOLDER_FILE_DIGEST_QUEUE} no quedó lista; la API sigue sin ella:`,
        error,
      );
    }
  }
}
