import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import {
  assistantActionIdParamSchema,
  chatIdParamSchema,
  confirmAssistantActionBodySchema,
  updateToolPermissionsBodySchema,
  type AssistantActionDto,
  type AssistantActionsDto,
  type ToolPermissionsDto,
} from "@presencia/shared";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import { AssistantActionsService } from "./assistant-actions.service.js";

// La tarjeta de permiso (F12.9, ADR-033): el creator confirma o descarta lo que
// el asistente propuso. Es la única puerta que ejecuta con un clic, y no pasa
// por el modelo.
@Controller()
export class AssistantActionsController {
  constructor(@Inject(AssistantActionsService) private readonly actions: AssistantActionsService) {}

  @Get("chats/:chatId/assistant-actions")
  async list(
    @CurrentUser() user: SessionUser,
    @Param("chatId") chatId: string,
  ): Promise<AssistantActionsDto> {
    const parsed = chatIdParamSchema.safeParse({ id: chatId });
    if (!parsed.success) throw new BadRequestException("El id del chat no es válido.");
    return { actions: await this.actions.list(user.id, parsed.data.id) };
  }

  // Repetirlo no la hace dos veces: contesta cómo quedó.
  @Post("assistant-actions/:id/confirm")
  confirm(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<AssistantActionDto> {
    const actionId = this.parseId(id);
    const parsed = confirmAssistantActionBodySchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("La solicitud no es válida.");
    return this.actions.confirm(user.id, actionId, parsed.data.always);
  }

  @Post("assistant-actions/:id/decline")
  decline(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<AssistantActionDto> {
    return this.actions.decline(user.id, this.parseId(id));
  }

  // Configuración › Herramientas (F12.9 PR2).
  @Get("tool-permissions")
  permissions(@CurrentUser() user: SessionUser): Promise<ToolPermissionsDto> {
    return this.actions.permissions(user.id);
  }

  @Patch("tool-permissions")
  updatePermissions(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<ToolPermissionsDto> {
    const parsed = updateToolPermissionsBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Ese permiso no es válido.");
    return this.actions.updatePermissions(user.id, parsed.data);
  }

  private parseId(id: string): string {
    const parsed = assistantActionIdParamSchema.safeParse({ id });
    if (!parsed.success) throw new BadRequestException("El id de la acción no es válido.");
    return parsed.data.id;
  }
}
