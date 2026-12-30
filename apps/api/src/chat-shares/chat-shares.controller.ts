import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Put,
} from "@nestjs/common";
import {
  chatIdParamSchema,
  shareChatBodySchema,
  type ChatShareDto,
  type ChatSharePreviewDto,
} from "@presencia/shared";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { ChatSharesService } from "./chat-shares.service.js";

// Compartir un chat, del lado de su dueño (F12.9 PR7, ADR-034). Lo público
// vive aparte, en shared-chat.controller.ts.
@Controller()
export class ChatSharesController {
  constructor(@Inject(ChatSharesService) private readonly shares: ChatSharesService) {}

  /** Configuración › Enlaces compartidos. */
  @Get("chat-shares")
  async list(@CurrentUser() user: SessionUser): Promise<{ shares: ChatShareDto[] }> {
    return { shares: await this.shares.list(user.id) };
  }

  @Get("chats/:id/share")
  async find(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
  ): Promise<{ share: ChatShareDto | null }> {
    return { share: await this.shares.find(user.id, this.parseId(id)) };
  }

  @Get("chats/:id/share/preview")
  preview(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatSharePreviewDto> {
    return this.shares.preview(user.id, this.parseId(id));
  }

  @Put("chats/:id/share")
  share(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<ChatShareDto> {
    const parsed = shareChatBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Revisa el chat antes de compartirlo.");
    return this.shares.share(user.id, this.parseId(id), parsed.data.fingerprint);
  }

  @Delete("chats/:id/share")
  @HttpCode(204)
  async stop(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<void> {
    await this.shares.stop(user.id, this.parseId(id));
  }

  private parseId(id: string): string {
    const parsed = chatIdParamSchema.safeParse({ id });
    if (!parsed.success) throw new BadRequestException("El id del chat no es válido.");
    return parsed.data.id;
  }
}
