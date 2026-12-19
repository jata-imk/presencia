import { Module } from "@nestjs/common";
import { BrandVoiceModule } from "../brand-voice/brand-voice.module.js";
import { FolderFilesModule } from "../folder-files/folder-files.module.js";
import { FoldersController } from "./folders.controller.js";
import { FoldersRepository } from "./folders.repository.js";
import { FoldersService } from "./folders.service.js";

// BrandVoiceModule desde F12.7: una carpeta crea y borra su voz propia. No
// importa este módulo, así que no hay ciclo. FolderFilesModule tampoco: de él
// sale borrar los documentos de una carpeta que se elimina.
@Module({
  imports: [BrandVoiceModule, FolderFilesModule],
  controllers: [FoldersController],
  providers: [FoldersRepository, FoldersService],
  // ChatModule lo importa para validar folderId al mover un chat de
  // carpeta (ChatService.moveToFolder → FoldersService.assertOwnsFolder).
  exports: [FoldersService],
})
export class FoldersModule {}
