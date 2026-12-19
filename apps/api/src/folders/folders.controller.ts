import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  createFolderBodySchema,
  deleteFolderQuerySchema,
  FOLDER_INSTRUCTIONS_MAX,
  folderIdParamSchema,
  updateFolderBodySchema,
  type FolderDto,
} from "@presencia/shared";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import type { ZodError } from "zod";
import { FoldersService } from "./folders.service.js";

/** Qué campo falló, en palabras del creator (las instrucciones tienen tope). */
function folderBodyError(error: ZodError): string {
  const field = error.issues[0]?.path[0];
  if (field === "instructions") {
    return `Las instrucciones pueden tener hasta ${FOLDER_INSTRUCTIONS_MAX.toLocaleString("es-MX")} caracteres.`;
  }
  if (field === "memoryScope") return "Esa opción de memoria no existe.";
  if (field === "name" || field === "icon") return "El nombre de la carpeta no es válido.";
  return "No hay nada que cambiar en la carpeta.";
}

@Controller("folders")
export class FoldersController {
  constructor(@Inject(FoldersService) private readonly service: FoldersService) {}

  @Get()
  list(@CurrentUser() user: SessionUser): Promise<FolderDto[]> {
    return this.service.listFolders(user.id);
  }

  @Post()
  create(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<FolderDto> {
    const parsed = createFolderBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El nombre de la carpeta no es válido.");
    return this.service.createFolder(user.id, parsed.data.name, parsed.data.icon);
  }

  // F12.7: parcial (nombre e ícono, instrucciones, alcance de la memoria).
  @Patch(":id")
  update(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<FolderDto> {
    const folderId = this.parseFolderId(id);
    const parsed = updateFolderBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(folderBodyError(parsed.error));
    return this.service.updateFolder(user.id, folderId, parsed.data);
  }

  // F12.7: `?memory=forget|share`, para una carpeta con memoria propia.
  @Delete(":id")
  @HttpCode(204)
  async delete(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Query() query: unknown,
  ): Promise<void> {
    const folderId = this.parseFolderId(id);
    const parsed = deleteFolderQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException("Esa opción de memoria no existe.");
    await this.service.deleteFolder(user.id, folderId, parsed.data.memory);
  }

  // F12.7: la voz propia de la carpeta. Aquí se crea y se quita; se edita en
  // `/brand-voices/:voiceId`. Las dos son idempotentes y devuelven la carpeta,
  // como el PATCH: por eso 200 y no 201.
  @Post(":id/voz")
  @HttpCode(200)
  createVoice(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<FolderDto> {
    return this.service.createVoice(user.id, this.parseFolderId(id));
  }

  @Delete(":id/voz")
  removeVoice(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<FolderDto> {
    return this.service.removeVoice(user.id, this.parseFolderId(id));
  }

  private parseFolderId(id: string): string {
    const parsed = folderIdParamSchema.safeParse({ id });
    if (!parsed.success) throw new BadRequestException("El id de la carpeta no es válido.");
    return parsed.data.id;
  }
}
