import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module.js";
import { AssetsModule } from "../assets/assets.module.js";
import { CreditsModule } from "../credits/credits.module.js";
import { JobsModule } from "../jobs/jobs.module.js";
import { FolderFileDigestService } from "./folder-file-digest.service.js";
import { FolderFilesController } from "./folder-files.controller.js";
import { FolderFilesRepository } from "./folder-files.repository.js";
import { FolderFilesService } from "./folder-files.service.js";

// Los archivos de las carpetas (F12.7). Comparten el storage de Biblioteca.
// FoldersModule lo importa para borrar los documentos con la carpeta, y
// ChatModule para el índice y la tool.
@Module({
  imports: [AssetsModule, AiModule, CreditsModule, JobsModule],
  controllers: [FolderFilesController],
  providers: [FolderFilesRepository, FolderFilesService, FolderFileDigestService],
  exports: [FolderFilesService, FolderFileDigestService],
})
export class FolderFilesModule {}
