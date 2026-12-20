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
  askMemoryBodySchema,
  MEMORY_ENTRY_TEXT_MAX,
  MEMORY_QUESTION_MAX,
  memoryEntryParamSchema,
  memoryScopeQuerySchema,
  updateMemoryEntryBodySchema,
  type MemoryAnswerDto,
  type MemoryEntryDto,
  type MemoryHistoryItem,
  type MemoryProseDto,
  type MemorySummaryDto,
} from "@presencia/shared";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import { MemoryService } from "./memory.service.js";
import { MemorySummaryService } from "./memory-summary.service.js";

// F12.5: «Borrar todo lo que recuerdo» (Configuración › Voz de marca ›
// Memoria). Borra los fragmentos de la memoria entre chats y el Resumen de
// memoria (F12.7); los chats no se tocan. Prender o apagar la memoria va por PATCH /api/me (`memoryEnabled`):
// es una preferencia del usuario, no de la memoria.
//
// F12.7 PR7: y la pantalla del resumen. `?folderId=` es la de una carpeta con
// memoria propia; sin él, la del creator.
@Controller("memoria")
export class MemoryController {
  constructor(
    @Inject(MemoryService) private readonly memory: MemoryService,
    @Inject(MemorySummaryService) private readonly summaries: MemorySummaryService,
  ) {}

  @Get()
  summary(@CurrentUser() user: SessionUser, @Query() query: unknown): Promise<MemorySummaryDto> {
    return this.summaries.summary(user.id, parseScope(query));
  }

  /** El resumen redactado: lo escribe solo si algo cambió. null si no hay nada que contar. */
  @Post("resumen")
  @HttpCode(200)
  async write(
    @CurrentUser() user: SessionUser,
    @Query() query: unknown,
  ): Promise<{ prose: MemoryProseDto | null }> {
    return { prose: await this.summaries.write(user.id, parseScope(query)) };
  }

  @Get("historial")
  history(@CurrentUser() user: SessionUser, @Query() query: unknown): Promise<MemoryHistoryItem[]> {
    return this.summaries.history(user.id, parseScope(query));
  }

  @Post("pregunta")
  @HttpCode(200)
  ask(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<MemoryAnswerDto> {
    const parsed = askMemoryBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        `Escribe tu pregunta o tu cambio en máximo ${String(MEMORY_QUESTION_MAX)} caracteres.`,
      );
    }
    return this.summaries.ask(user.id, parsed.data);
  }

  @Patch("entradas/:id")
  edit(
    @CurrentUser() user: SessionUser,
    @Param() params: unknown,
    @Body() body: unknown,
  ): Promise<MemoryEntryDto> {
    const id = parseEntryId(params);
    const parsed = updateMemoryEntryBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        `Cada entrada lleva entre 1 y ${String(MEMORY_ENTRY_TEXT_MAX)} caracteres.`,
      );
    }
    return this.summaries.edit(user.id, id, parsed.data.text);
  }

  @Delete("entradas/:id")
  @HttpCode(204)
  remove(@CurrentUser() user: SessionUser, @Param() params: unknown): Promise<void> {
    return this.summaries.remove(user.id, parseEntryId(params));
  }

  @Post("entradas/:id/restaurar")
  @HttpCode(204)
  restore(@CurrentUser() user: SessionUser, @Param() params: unknown): Promise<void> {
    return this.summaries.restore(user.id, parseEntryId(params));
  }

  @Delete()
  @HttpCode(200)
  async forgetAll(@CurrentUser() user: SessionUser): Promise<{ borrados: number }> {
    return { borrados: await this.memory.forgetAll(user.id) };
  }
}

function parseScope(query: unknown): string | null {
  const parsed = memoryScopeQuerySchema.safeParse(query);
  if (!parsed.success) throw new BadRequestException("El id de la carpeta no es válido.");
  return parsed.data.folderId ?? null;
}

function parseEntryId(params: unknown): string {
  const parsed = memoryEntryParamSchema.safeParse(params);
  if (!parsed.success) throw new BadRequestException("El id de la entrada no es válido.");
  return parsed.data.id;
}
