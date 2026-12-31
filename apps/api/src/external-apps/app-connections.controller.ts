import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import {
  confirmAppConnectionSchema,
  disconnectAppSchema,
  startAppConnectionSchema,
  type AppConnectionsDto,
  type ConfirmAppConnectionDto,
  type DisconnectAppDto,
  type StartAppConnectionDto,
} from "@presencia/shared";
import { z } from "zod";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { AppConnectionsService } from "./app-connections.service.js";

/** Configuración › Apps conectadas (F12.9 PR8, ADR-035). */
@Controller("app-connections")
export class AppConnectionsController {
  constructor(@Inject(AppConnectionsService) private readonly connections: AppConnectionsService) {}

  @Get()
  list(@CurrentUser() user: SessionUser): Promise<AppConnectionsDto> {
    return this.connections.list(user.id);
  }

  @Post()
  start(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<StartAppConnectionDto> {
    const parsed = startAppConnectionSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Esa app no se puede conectar.");
    return this.connections.start(user.id, parsed.data.app);
  }

  @Post("confirm")
  @HttpCode(200)
  confirm(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<ConfirmAppConnectionDto> {
    const parsed = confirmAppConnectionSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Este regreso no es válido.");
    return this.connections.confirm(user.id, parsed.data);
  }

  @Delete(":id")
  disconnect(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Query() query: unknown,
  ): Promise<DisconnectAppDto> {
    const parsed = z.uuid().safeParse(id);
    if (!parsed.success) throw new BadRequestException("El id de la conexión no es válido.");
    const shown = disconnectAppSchema.safeParse(query);
    if (!shown.success) throw new BadRequestException("Falta decir cómo se veía la conexión.");
    return this.connections.disconnect(user.id, parsed.data, shown.data.seen);
  }
}
