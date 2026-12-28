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
  Res,
} from "@nestjs/common";
import type { UIMessage } from "ai";
import {
  chatIdParamSchema,
  chatStreamBodySchema,
  createChatBodySchema,
  moveChatBodySchema,
  renameChatBodySchema,
  responseStyleBodySchema,
  type ChatSummary,
  type ChatTurnDto,
} from "@presencia/shared";
import type { Response } from "express";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import { ChatService } from "./chat.service.js";
import { parseLastUserMessage, voiceSecondsOf } from "./last-user-message.js";
import { WebTurnSink } from "./turn-sink.js";

@Controller("chats")
export class ChatController {
  constructor(@Inject(ChatService) private readonly chatService: ChatService) {}

  @Post()
  create(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<ChatSummary> {
    const parsed = createChatBodySchema.safeParse(body ?? {});
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      throw new BadRequestException(
        field === "folderId"
          ? "El id de la carpeta no es válido."
          : field === "responseStyle"
            ? "Ese estilo de respuesta no existe."
            : "El título no es válido.",
      );
    }
    return this.chatService.createChat(user.id, parsed.data);
  }

  @Get()
  list(@CurrentUser() user: SessionUser): Promise<ChatSummary[]> {
    return this.chatService.listChats(user.id);
  }

  // Ruta estática, sin colisión con ":id/messages" (distinto número de
  // segmentos) — ver ArchivedView en Chat Part 3.html: pantalla aparte, no
  // un filtro sobre la misma lista.
  @Get("archived")
  listArchived(@CurrentUser() user: SessionUser): Promise<ChatSummary[]> {
    return this.chatService.listArchivedChats(user.id);
  }

  @Get(":id/messages")
  messages(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<UIMessage[]> {
    return this.chatService.getMessages(user.id, this.parseChatId(id));
  }

  @Patch(":id")
  rename(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<ChatSummary> {
    const chatId = this.parseChatId(id);
    const parsed = renameChatBodySchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("El título no es válido.");
    return this.chatService.renameChat(user.id, chatId, parsed.data.title);
  }

  @Patch(":id/folder")
  moveToFolder(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<ChatSummary> {
    const chatId = this.parseChatId(id);
    const parsed = moveChatBodySchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("El id de la carpeta no es válido.");
    return this.chatService.moveToFolder(user.id, chatId, parsed.data.folderId);
  }

  @Post(":id/archive")
  archive(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatSummary> {
    return this.chatService.archiveChat(user.id, this.parseChatId(id));
  }

  @Post(":id/unarchive")
  unarchive(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatSummary> {
    return this.chatService.unarchiveChat(user.id, this.parseChatId(id));
  }

  // POST y no PATCH: el PATCH de acá es solo-título, y el precedente del
  // repo para estos toggles es el par archive/unarchive.
  @Post(":id/pin")
  pin(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatSummary> {
    return this.chatService.pinChat(user.id, this.parseChatId(id));
  }

  @Post(":id/unpin")
  unpin(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatSummary> {
    return this.chatService.unpinChat(user.id, this.parseChatId(id));
  }

  @Patch(":id/response-style")
  setResponseStyle(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<ChatSummary> {
    const parsed = responseStyleBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Ese estilo de respuesta no existe.");
    return this.chatService.setResponseStyle(
      user.id,
      this.parseChatId(id),
      parsed.data.responseStyle,
    );
  }

  @Delete(":id")
  @HttpCode(204)
  async delete(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<void> {
    await this.chatService.deleteChat(user.id, this.parseChatId(id));
  }

  // Streaming SSE (ADR-006): con @Res() Nest no toca la respuesta; el
  // AI SDK escribe el stream directo sobre el ServerResponse. `trigger`
  // distingue turno nuevo (submit-message) de reintento (regenerate-message,
  // ADR-006 addendum F3 PR3) — mismo endpoint, mismo protocolo de useChat.
  @Post(":id/stream")
  async stream(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
    @Res() res: Response,
  ): Promise<void> {
    const chatId = this.parseChatId(id);
    const trigger = chatStreamBodySchema.safeParse(body ?? {});
    if (!trigger.success) throw new BadRequestException("La solicitud no es válida.");

    // El body trae UN solo mensaje: el user al que hay que responder, para un
    // turno normal o para un regenerate (desde F10.8.1 la web ya no manda el
    // historial: lib/chat-transport.ts; regenerate() recorta la respuesta
    // vieja antes de mandar). El historial sale de la base. No hay un campo
    // `messageId` separado que el protocolo real envíe.
    const userMessage = await parseLastUserMessage(body);
    // F11: el turno no sabe de HTTP; la web lo recibe como stream SSE.
    const sink = new WebTurnSink(res);
    const options = {
      webSearch: trigger.data.webSearch,
      createImage: trigger.data.createImage,
      timezone: user.timezone,
      channel: "web" as const,
      voiceSeconds: voiceSecondsOf(userMessage),
    };

    if (trigger.data.trigger === "regenerate-message") {
      await this.chatService.regenerateChat(user.id, chatId, userMessage.id, sink, options);
      return;
    }

    await this.chatService.streamChat(user.id, chatId, userMessage, sink, options);
  }

  /** F12.9 PR5: para abrir un chat al que se le está contestando desde otro lado. */
  @Get(":id/turn")
  turn(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<ChatTurnDto> {
    return this.chatService.turnState(user.id, this.parseChatId(id));
  }

  @Post(":id/turn/stop")
  @HttpCode(204)
  stopTurn(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<void> {
    return this.chatService.stopTurn(user.id, this.parseChatId(id));
  }

  private parseChatId(id: string): string {
    const parsed = chatIdParamSchema.safeParse({ id });
    if (!parsed.success) throw new BadRequestException("El id del chat no es válido.");
    return parsed.data.id;
  }
}
