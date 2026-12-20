import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { generateObject, NoObjectGeneratedError, type LanguageModelUsage } from "ai";
import { eq } from "drizzle-orm";
import {
  MEMORY_QUESTIONS_PER_DAY,
  type AskMemoryBody,
  type MemoryAnswerDto,
  type MemoryChangeDto,
  type MemoryEntryDto,
  type MemoryHistoryItem,
  type MemorySummaryDto,
  normalizeExpression,
} from "@presencia/shared";
import { AiService } from "../ai/ai.service.js";
import { AiUsageRepository } from "../ai/ai-usage.repository.js";
import { AiUsageService } from "../ai/ai-usage.service.js";
import { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import { DbService, type Tx } from "../db/db.service.js";
import { users } from "../db/schema.js";
import { FoldersService } from "../folders/folders.service.js";
import { ChatRepository } from "./chat.repository.js";
import {
  answerFor,
  ASK_MEMORY_SYSTEM,
  askChanges,
  askMemoryPrompt,
  askOutputSchema,
  type AskInput,
  type AskOutput,
} from "./memory-ask.js";
import { looksSecret } from "./memory-entries.js";
import { MemoryEntriesRepository, type MemoryEntryRow } from "./memory-entries.repository.js";
import { memoryHistory } from "./memory-history.js";
import { sectionRank } from "./system-prompt.js";
import { DEFAULT_TIMEZONE } from "./today.js";

// La pantalla del Resumen de memoria (F12.7 PR7, ADR-006 addendum F12.7 PR7a):
// el creator ve lo que Presencia recuerda de él, lo corrige, lo quita o lo
// cambia escribiendo. Lo que sale de aquí queda con `source = creator`, y el
// job que anota (memory-distill.service.ts) nunca lo toca.
//
// El texto de una entrada no se edita: se crea otra y la vieja pasa al
// historial. Los candados van en el orden del job y de quien elimina una
// carpeta: usuario, carpeta, chat, entradas.

const TASK_KIND = "memory_ask" as const;

const OFF = "Tienes apagada «Recordar entre chats». Préndela para cambiar lo que recuerdo.";
const ALREADY = "Eso ya está en lo que recuerdo.";
const STALE = "Esa entrada ya cambió. Actualizamos la lista para que la revises.";
const GONE = "Esta carpeta ya no tiene memoria propia.";
const SECRET = "Por seguridad no guardo contraseñas ni números de tarjetas o cuentas.";

@Injectable()
export class MemorySummaryService {
  private readonly logger = new Logger(MemorySummaryService.name);

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(ChatRepository) private readonly chats: ChatRepository,
    @Inject(MemoryEntriesRepository) private readonly entries: MemoryEntriesRepository,
    @Inject(FoldersService) private readonly folders: FoldersService,
    @Inject(BrandVoiceService) private readonly voices: BrandVoiceService,
    @Inject(AiService) private readonly ai: AiService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    @Inject(AiUsageRepository) private readonly usageRepo: AiUsageRepository,
  ) {}

  async summary(userId: string, folderId: string | null): Promise<MemorySummaryDto> {
    const user = await this.user(userId);
    return this.dbService.runWithTenant(userId, async (tx) => {
      await this.assertOwnMemory(tx, folderId);
      const rows = await this.entries.listShown(tx, folderId);
      const times = rows.flatMap((row) => [row.notedAt, ...(row.endedAt ? [row.endedAt] : [])]);
      const last = Math.max(...times.map((time) => time.getTime()));
      return {
        enabled: user.memoryEnabled,
        entries: rows
          .filter((row) => row.status === "active")
          .sort((a, b) => sectionRank(a.section) - sectionRank(b.section))
          .map(toDto),
        updatedAt: times.length > 0 ? new Date(last).toISOString() : null,
        questionsLeft: await this.questionsLeft(tx, user.timezone),
      };
    });
  }

  history(userId: string, folderId: string | null): Promise<MemoryHistoryItem[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      await this.assertOwnMemory(tx, folderId);
      return memoryHistory(await this.entries.listShown(tx, folderId));
    });
  }

  /** «Editar»: la corrección es una entrada nueva suya, en el lugar de la vieja. */
  async edit(userId: string, id: string, text: string): Promise<MemoryEntryDto> {
    if (looksSecret(text)) throw new BadRequestException(SECRET);
    return this.dbService.runWithTenant(userId, async (tx) => {
      await this.lockEnabled(tx, userId);
      const before = await this.entries.findById(tx, id);
      if (!before) throw new NotFoundException(STALE);
      const [old] = await this.lockEntries(tx, [before]);
      if (old!.text === text) return toDto(old!);
      const newId = await this.entries.insert(tx, {
        userId,
        folderId: old!.folderId,
        section: old!.section,
        text,
        source: "creator",
        // De dónde salió no cambia: si su chat se mueve, la corrección va con él.
        sourceChatId: old!.sourceChatId,
        mixedSources: old!.mixedSources,
      });
      await this.entries.supersede(tx, [id], newId);
      return { id: newId, section: old!.section, text, source: "creator" };
    });
  }

  /** «Quitar»: también con la memoria apagada. Quitarla dos veces no es un error. */
  remove(userId: string, id: string): Promise<void> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      if ((await this.entries.remove(tx, [id])) > 0) return;
      const row = await this.entries.findById(tx, id);
      if (row?.status !== "removed") throw new ConflictException(STALE);
    });
  }

  /**
   * «Deshacer» y «Restaurar» del historial. Si mientras tanto volvió a anotarse
   * lo mismo, no: viajaría dos veces en cada chat.
   */
  restore(userId: string, id: string): Promise<void> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      await this.lockEnabled(tx, userId);
      const row = await this.entries.findById(tx, id);
      if (row?.status === "active") return;
      if (row?.status !== "removed") throw new ConflictException(STALE);
      const folder = row.folderId ? await this.folders.find(tx, row.folderId) : null;
      const layer = folder?.memoryScope === "folder" ? folder.id : null;
      const text = normalizeExpression(row.text);
      const shown = await this.entries.listShown(tx, layer);
      if (shown.some((e) => e.status === "active" && normalizeExpression(e.text) === text)) {
        throw new ConflictException(ALREADY);
      }
      if (!(await this.entries.restore(tx, id))) throw new ConflictException(STALE);
    });
  }

  /**
   * «Pregunta o actualiza». No se cobra, y por eso tiene tope. Se cuenta con las
   * filas de uso, que se escriben al terminar: dos a la vez podrían pasarse por
   * una, y no vale un candado que dure lo que tarda el modelo.
   */
  async ask(userId: string, body: AskMemoryBody): Promise<MemoryAnswerDto> {
    const folderId = body.folderId ?? null;
    const user = await this.user(userId);
    if (!user.memoryEnabled) throw new ConflictException(OFF);
    const { input, left } = await this.dbService.runWithTenant(userId, async (tx) => {
      const folder = await this.assertOwnMemory(tx, folderId);
      const active = async (shown: string | null) =>
        (await this.entries.listShown(tx, shown)).filter((row) => row.status === "active");
      const voice = await this.voices.findForPrompt(tx, folder?.brandVoiceId ?? null);
      const read: AskInput = {
        text: body.text,
        now: new Date(),
        timezone: user.timezone,
        folder,
        businessFacts: voice?.businessFacts ?? null,
        entries: await active(folderId),
        known: folderId ? await active(null) : [],
      };
      return { input: read, left: await this.questionsLeft(tx, user.timezone) };
    });
    if (left <= 0) {
      throw new HttpException(
        `Llegaste al tope de ${String(MEMORY_QUESTIONS_PER_DAY)} por hoy. Mañana puedes seguir, o ` +
          "corrige las entradas una por una.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const output = await this.askModel(userId, input);
    const changes = askChanges(output, input);
    const textOf = new Map(input.entries.map((entry) => [entry.id, entry.text]));
    const before = (ids: string[]) => ids.flatMap((id) => textOf.get(id) ?? []);
    if (changes.add.length + changes.end.length > 0) {
      await this.save(userId, folderId, user.memoryForgottenAt, changes);
    }
    return {
      answer: answerFor(output, changes),
      changes: [
        ...changes.add.map(({ text, replaces }): MemoryChangeDto => ({
          kind: replaces.length > 0 ? "changed" : "added",
          text,
          before: before(replaces),
        })),
        ...before(changes.end).map((text): MemoryChangeDto => ({
          kind: "removed",
          text,
          before: [],
        })),
      ],
      questionsLeft: left - 1,
    };
  }

  /** Todo otra vez y con candado: el modelo tarda, y lo que cambió mientras tanto manda. */
  private async save(
    userId: string,
    folderId: string | null,
    forgottenAt: Date | null,
    changes: ReturnType<typeof askChanges>,
  ): Promise<void> {
    await this.dbService.runWithTenant(userId, async (tx) => {
      const now = await this.lockEnabled(tx, userId);
      if (now.forgottenAt?.getTime() !== forgottenAt?.getTime()) throw new ConflictException(STALE);
      const ids = [...changes.end, ...changes.add.flatMap((entry) => entry.replaces)];
      const rows = await this.entries.listByIds(tx, ids);
      if (rows.length !== ids.length) throw new ConflictException(STALE);
      const locked = await this.lockEntries(tx, rows, { folderId });
      const byId = new Map(locked.map((row) => [row.id, row]));
      for (const { section, text, folderId: target, replaces } of changes.add) {
        const old = replaces.flatMap((id) => byId.get(id) ?? []);
        const sources = new Set(old.map((row) => row.sourceChatId));
        const id = await this.entries.insert(tx, {
          userId,
          folderId: target,
          section,
          text,
          source: "creator",
          sourceChatId: old.find((row) => row.sourceChatId)?.sourceChatId ?? null,
          mixedSources: sources.size > 1 || old.some((row) => row.mixedSources),
        });
        await this.entries.supersede(tx, replaces, id);
      }
      // Quitadas y no reemplazadas por nada: así el job no las vuelve a anotar.
      await this.entries.remove(tx, changes.end);
    });
  }

  private async askModel(userId: string, input: AskInput): Promise<AskOutput> {
    const modelo = this.ai.resolveForTask(TASK_KIND);
    const arranque = Date.now();
    const registrar = (usage: LanguageModelUsage, finishReason: unknown) =>
      this.aiUsage.registrar({
        userId,
        task: TASK_KIND,
        modelo,
        usage,
        stepsCount: 1,
        arranque,
        providerRaw: { usage, finishReason },
      });
    try {
      const result = await generateObject({
        model: modelo.model,
        system: ASK_MEMORY_SYSTEM,
        schema: askOutputSchema,
        prompt: askMemoryPrompt(input),
      });
      await registrar(result.usage, result.finishReason);
      return result.object;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error) && error.usage) {
        await registrar(error.usage, error.finishReason);
      } else {
        this.logger.warn(`«Pregunta o actualiza» falló sin salida del modelo: ${String(error)}`);
      }
      throw new ServiceUnavailableException("No pudimos contestarte. Inténtalo de nuevo.");
    }
  }

  /**
   * Bloquea las carpetas y los chats de unas entradas, y luego las entradas.
   * Conflicto si algo ya no está como se leyó. `screen` es la memoria desde la
   * que se preguntó: sus carpetas tienen que seguir en ella, porque una que se
   * aisló mientras el modelo contestaba se llevaría el cambio.
   */
  private async lockEntries(
    tx: Tx,
    rows: MemoryEntryRow[],
    screen?: { folderId: string | null },
  ): Promise<MemoryEntryRow[]> {
    const folderIds = rows.map((row) => row.folderId);
    if (screen) {
      const layer = screen.folderId ? "folder" : "creator";
      if (!(await this.chats.lockFoldersScope(tx, [screen.folderId, ...folderIds], layer))) {
        await this.assertOwnMemory(tx, screen.folderId);
        throw new ConflictException(STALE);
      }
    } else {
      await this.entries.lockFolders(tx, folderIds);
    }
    await this.entries.lockSourceChats(
      tx,
      rows.map((row) => row.sourceChatId),
    );
    const locked = await this.entries.lockActive(
      tx,
      rows.map((row) => row.id),
    );
    const read = new Map(rows.map((row) => [row.id, row]));
    const same = locked.every((row) => {
      const was = read.get(row.id);
      return was?.folderId === row.folderId && was.sourceChatId === row.sourceChatId;
    });
    if (locked.length !== rows.length || !same) throw new ConflictException(STALE);
    return locked;
  }

  private async lockEnabled(tx: Tx, userId: string): Promise<{ forgottenAt: Date | null }> {
    const prefs = await this.chats.lockMemoryPreferences(tx, userId);
    if (!prefs?.enabled) throw new ConflictException(OFF);
    return prefs;
  }

  /** La carpeta de esta pantalla. 404 si no existe, es de otro o comparte su memoria. */
  private async assertOwnMemory(tx: Tx, folderId: string | null) {
    if (!folderId) return null;
    const folder = await this.folders.find(tx, folderId);
    if (folder?.memoryScope !== "folder") throw new NotFoundException(GONE);
    return folder;
  }

  private async questionsLeft(tx: Tx, timezone: string): Promise<number> {
    const used = await this.usageRepo.countToday(tx, TASK_KIND, timezone);
    return Math.max(0, MEMORY_QUESTIONS_PER_DAY - used);
  }

  /** `users` no tiene RLS (Better Auth): se filtra por id. */
  private async user(userId: string) {
    const [row] = await this.dbService.db
      .select({
        timezone: users.timezone,
        memoryEnabled: users.memoryEnabled,
        memoryForgottenAt: users.memoryForgottenAt,
      })
      .from(users)
      .where(eq(users.id, userId));
    if (!row) throw new NotFoundException("No encontramos tu cuenta.");
    return { ...row, timezone: row.timezone || DEFAULT_TIMEZONE };
  }
}

const toDto = ({ id, section, text, source }: MemoryEntryRow): MemoryEntryDto => ({
  id,
  section,
  text,
  source,
});
