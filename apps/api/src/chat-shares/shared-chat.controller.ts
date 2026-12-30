import {
  Controller,
  Get,
  Header,
  Inject,
  NotFoundException,
  Param,
  Query,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { pipeline } from "node:stream/promises";
import type { SharedChatDto } from "@presencia/shared";
import { attachmentDisposition } from "../assets/asset-storage.js";
import { Public } from "../auth/public.decorator.js";
import { ChatSharesService } from "./chat-shares.service.js";

/** El mismo para uno inventado, mal escrito o revocado: no se dice cuál fue. */
const DEAD_LINK = "Este enlace ya no funciona.";

/** Lo que se sirve tal cual. Lo demás (.md, .csv, .json) va como texto, nunca como HTML. */
const SERVED_AS_IS: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

/** Sin avanzar en este tiempo, la descarga se corta. */
const STALLED_MS = 30_000;

/**
 * Un chat compartido, sin sesión (F12.9 PR7, ADR-034). Es de lo poco público de
 * la API: solo sabe leer la copia. `no-store` en todo, para que dejar de
 * compartir valga desde ese momento también en el navegador de quien lo abrió.
 */
@Public()
@Controller("compartido")
export class SharedChatController {
  constructor(@Inject(ChatSharesService) private readonly shares: ChatSharesService) {}

  @Get(":token")
  @Header("Cache-Control", "no-store")
  @Header("X-Robots-Tag", "noindex")
  @Header("Referrer-Policy", "no-referrer")
  async open(@Param("token") token: string): Promise<SharedChatDto> {
    const chat = await this.shares.open(token);
    if (!chat) throw new NotFoundException(DEAD_LINK);
    return chat;
  }

  @Get(":token/archivos/:fileId")
  @Header("Cache-Control", "no-store")
  @Header("X-Robots-Tag", "noindex")
  @Header("Referrer-Policy", "no-referrer")
  @Header("X-Content-Type-Options", "nosniff")
  async file(
    @Param("token") token: string,
    @Param("fileId") fileId: string,
    @Query("download") download: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.shares.openFile(token, fileId);
    if (!file) throw new NotFoundException(DEAD_LINK);
    if (download === "1") {
      res.setHeader("Content-Disposition", attachmentDisposition(file.name));
    }
    res.type(SERVED_AS_IS.has(file.mimeType) ? file.mimeType : "text/plain; charset=utf-8");
    // Quien deja de leer no se queda con una conexión del bucket.
    res.setTimeout(STALLED_MS, () => res.destroy());
    // Se cortó a medias (el visitante cerró la pestaña, o el bucket falló): la
    // respuesta ya empezó y `pipeline` ya la cerró, no hay a quién contestarle.
    await pipeline(file.data, res).catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code !== "ERR_STREAM_PREMATURE_CLOSE") {
        console.error("[compartido] No se pudo terminar de servir un archivo:", error);
      }
    });
  }
}
