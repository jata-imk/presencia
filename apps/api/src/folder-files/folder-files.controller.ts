import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import {
  ATTACHMENT_MAX_BYTES,
  addFolderFileFromLibraryBodySchema,
  folderFileParamsSchema,
  folderIdParamSchema,
  type FolderFileDto,
} from "@presencia/shared";
import type { Request, Response } from "express";
import { attachmentDisposition } from "../assets/asset-storage.js";
import { fileNameFrom, readRawBody } from "../assets/read-body.js";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { FolderFilesService } from "./folder-files.service.js";

/** Los archivos de una carpeta (F12.7). La subida viaja como la de los adjuntos del chat. */
@Controller("folders/:id/files")
export class FolderFilesController {
  constructor(@Inject(FolderFilesService) private readonly service: FolderFilesService) {}

  @Get()
  list(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<FolderFileDto[]> {
    return this.service.list(user.id, parseFolderId(id));
  }

  /** Un documento: el archivo como body crudo y su nombre en `X-File-Name` (URI-encoded). */
  @Post()
  async upload(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Req() req: Request,
  ): Promise<FolderFileDto> {
    // El cuerpo primero: rechazar antes de leerlo corta la subida en el proxy
    // y el navegador ve un error de red en vez del motivo (read-body.ts).
    const data = await readRawBody(req, ATTACHMENT_MAX_BYTES);
    const folderId = parseFolderId(id);
    if (data.byteLength === 0) throw new BadRequestException("No llegó ningún archivo.");
    return this.service.upload({ userId: user.id, folderId, data, filename: fileNameFrom(req) });
  }

  /** «Elegir de Biblioteca». Idempotente: por eso 200 y no 201. */
  @Post("from-library")
  @HttpCode(200)
  addFromLibrary(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<FolderFileDto> {
    const folderId = parseFolderId(id);
    const parsed = addFolderFileFromLibraryBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El id de la imagen no es válido.");
    return this.service.addFromLibrary(user.id, folderId, parsed.data.assetId);
  }

  @Delete(":fileId")
  @HttpCode(204)
  async remove(@CurrentUser() user: SessionUser, @Param() params: unknown): Promise<void> {
    const { id, fileId } = parseParams(params);
    await this.service.remove(user.id, id, fileId);
  }

  /** El texto extraído, para verlo en la web (ver AttachmentsController.text). */
  @Get(":fileId/text")
  async text(
    @CurrentUser() user: SessionUser,
    @Param() params: unknown,
  ): Promise<{ text: string; truncated: boolean; filename: string }> {
    const { id, fileId } = parseParams(params);
    const found = await this.service.readText(user.id, id, fileId);
    if (!found) throw new NotFoundException("No encontramos el texto de ese archivo.");
    return found;
  }

  /** El archivo, para abrirlo o, con `?download=1`, guardarlo (ver AttachmentsController.content). */
  @Get(":fileId/content")
  async content(
    @CurrentUser() user: SessionUser,
    @Param() params: unknown,
    @Query("download") download: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const { id, fileId } = parseParams(params);
    const toSave = download === "1";
    const found = await this.service.deliver(user.id, id, fileId, toSave);
    if (!found) throw new NotFoundException("No encontramos ese archivo.");

    const { delivery, mimeType, filename } = found;
    if (toSave && delivery.kind === "bytes") {
      res.setHeader("Content-Disposition", attachmentDisposition(filename));
    }
    if (delivery.kind === "redirect") {
      // Menos que lo que dura la URL firmada (10 min), como en assets.
      res.setHeader("Cache-Control", "private, max-age=300");
      res.redirect(302, delivery.url);
      return;
    }
    res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
    // Un .md o un .json se muestran como texto, nunca se interpretan como HTML.
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.type(mimeType).send(Buffer.from(delivery.data));
  }
}

function parseFolderId(id: string): string {
  const parsed = folderIdParamSchema.safeParse({ id });
  if (!parsed.success) throw new BadRequestException("El id de la carpeta no es válido.");
  return parsed.data.id;
}

function parseParams(params: unknown): { id: string; fileId: string } {
  const parsed = folderFileParamsSchema.safeParse(params);
  if (!parsed.success) throw new BadRequestException("El id del archivo no es válido.");
  return parsed.data;
}
