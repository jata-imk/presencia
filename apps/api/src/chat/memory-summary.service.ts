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
import { generateObject, generateText, NoObjectGeneratedError, type LanguageModelUsage } from "ai";
import { eq } from "drizzle-orm";
import {
  MEMORY_QUESTIONS_PER_DAY,
  type AskMemoryBody,
  type MemoryAnswerDto,
  type MemoryChangeDto,
  type MemoryEntryDto,
  type MemoryHistoryItem,
  type MemoryProseDto,
  type MemorySummaryDto,
  type UpdateMemoryOutput,
  normalizeExpression,
} from "@presencia/shared";
import { AiService, type ResolvedModel } from "../ai/ai.service.js";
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
import {
  MemoryEntriesRepository,
  type LayeredMemoryEntry,
  type MemoryEntryRow,
  type MemorySummaryRow,
} from "./memory-entries.repository.js";
import { memoryHistory } from "./memory-history.js";
import { MEMORY_PROSE_SYSTEM, memoryProsePrompt, parseProse } from "./memory-prose.js";
import { memoryRef, sectionRank } from "./system-prompt.js";
import { DEFAULT_TIMEZONE } from "./today.js";

// La pantalla del Resumen de memoria (F12.7 PR7, ADR-006 addendum F12.7 PR7a):
// el creator ve lo que Presencia recuerda de él, lo corrige, lo quita o lo
// cambia escribiendo. Lo que sale de aquí queda con `source = creator`, y el
// job que anota (memory-distill.service.ts) nunca lo toca.
//
// El texto de una entrada no se edita: se crea otra y la vieja pasa al
// historial. Los candados van en el orden del job y de quien elimina una
// carpeta: usuario, carpeta, chat, entradas.
//
// Lo que se lee al abrirla es un resumen redactado (F12.7 PR7a-2). Se deriva de
// las entradas y vale mientras sean exactamente las mismas: como su texto no se
// edita, esa sola regla cubre corregir, quitar, restaurar, mover un chat y
// aislar una carpeta.

const TASK_KIND = "memory_ask" as const;
const PROSE_TASK = "memory_summary" as const;

const OFF = "Tienes apagada «Recordar entre chats». Préndela para cambiar lo que recuerdo.";
const OFF_PROSE = "Tienes apagada «Recordar entre chats». Préndela para que redacte tu resumen.";
const ALREADY = "Eso ya está en lo que recuerdo.";
const STALE = "Esa entrada ya cambió. Actualizamos la lista para que la revises.";
const CHANGED = "Lo que recuerdo cambió mientras redactaba tu resumen.";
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
      const active = rows.filter((row) => row.status === "active");
      return {
        enabled: user.memoryEnabled,
        entries: [...active]
          .sort((a, b) => sectionRank(a.section) - sectionRank(b.section))
          .map(toDto),
        prose: proseOf(await this.entries.findSummary(tx, folderId), active),
        updatedAt: times.length > 0 ? new Date(last).toISOString() : null,
        questionsLeft: await this.questionsLeft(tx, user.timezone),
      };
    });
  }

  /**
   * Redacta el resumen de una pantalla, o devuelve el que hay si todavía dice lo
   * mismo que las entradas. null si no hay nada que contar. No se cobra ni tiene
   * tope: solo llama al modelo si algo cambió.
   */
  async write(userId: string, folderId: string | null): Promise<MemoryProseDto | null> {
    const user = await this.user(userId);
    const { active, current } = await this.dbService.runWithTenant(userId, async (tx) => {
      await this.assertOwnMemory(tx, folderId);
      const read = await this.active(tx, folderId);
      const summary = await this.entries.findSummary(tx, folderId);
      return { active: read, current: proseOf(summary, read) };
    });
    if (current || active.length === 0) return current;
    if (!user.memoryEnabled) throw new ConflictException(OFF_PROSE);

    const sections = await this.writeModel(userId, {
      entries: active,
      now: new Date(),
      timezone: user.timezone,
      ofFolder: folderId !== null,
    });
    // Con candado y otra vez: lo que el creator quitó mientras tanto no se guarda
    // ni se enseña. Quien quita después espera, y se lleva este resumen.
    return this.dbService.runWithTenant(userId, async (tx) => {
      await this.lockEnabled(tx, userId);
      await this.entries.lockFolders(tx, [folderId]);
      await this.assertOwnMemory(tx, folderId);
      const entryIds = active.map((entry) => entry.id);
      await this.entries.lockActive(tx, entryIds);
      if (!sameIds(entryIds, await this.active(tx, folderId))) throw new ConflictException(CHANGED);
      return proseDto(await this.entries.saveSummary(tx, { userId, folderId, sections, entryIds }));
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
      return this.replace(tx, userId, old!, text);
    });
  }

  /**
   * El cambio que el creator pidió en un chat (F12.7 PR7b, la tool
   * `actualizar_memoria`). Guarda igual que «Editar»; lo distinto es qué puede
   * tocar: solo lo que ve ese chat y, en una carpeta con memoria propia, solo lo
   * de ella. Que de verdad lo pidió lo revisa la tool. `ref`: el id corto con que
   * el modelo nombra la entrada.
   */
  async editFromChat(
    userId: string,
    chatId: string,
    ref: string,
    text: string,
  ): Promise<UpdateMemoryOutput> {
    if (looksSecret(text)) return { estado: "secreto" };
    try {
      return await this.dbService.runWithTenant(userId, async (tx) => {
        const prefs = await this.chats.lockMemoryPreferences(tx, userId);
        if (!prefs?.enabled) return { estado: "apagada" };
        const found = await this.findFromChat(tx, chatId, ref);
        if ("estado" in found) return found;
        const [old] = await this.lockEntries(tx, [found]);
        // Otra vez, ya con los candados: el chat pudo moverse o la carpeta aislarse.
        const still = await this.findFromChat(tx, chatId, ref);
        if ("estado" in still) return still;
        const line = withoutSection(text, old!);
        if (old!.text === line) return { estado: "igual", ahora: line };
        const { id } = await this.replace(tx, userId, old!, line);
        return { estado: "cambiada", ahora: line, entrada: memoryRef(id) };
      });
    } catch (error) {
      if (error instanceof ConflictException) return { estado: "no_encontrada" };
      throw error;
    }
  }

  private async findFromChat(
    tx: Tx,
    chatId: string,
    ref: string,
  ): Promise<LayeredMemoryEntry | { estado: "no_encontrada" | "general" }> {
    const rows = await this.entries.activeForChat(tx, chatId);
    const matches = rows.filter((row) => row.id === ref || memoryRef(row.id) === ref);
    const [row] = matches;
    if (!row || matches.length > 1) return { estado: "no_encontrada" };
    if (row.layer === "creator") {
      const folder = await this.folders.findForChat(tx, chatId);
      if (folder?.memoryScope === "folder") return { estado: "general" };
    }
    return row;
  }

  /** Anota la corrección en el lugar de `old`, que ya está bloqueada. */
  private async replace(
    tx: Tx,
    userId: string,
    old: MemoryEntryRow,
    text: string,
  ): Promise<MemoryEntryDto> {
    if (old.text === text) return toDto(old);
    const { folderId, section, sourceChatId, mixedSources } = old;
    const id = await this.entries.insert(tx, {
      userId,
      folderId,
      section,
      text,
      source: "creator",
      // De dónde salió no cambia: si su chat se mueve, la corrección va con él.
      sourceChatId,
      mixedSources,
    });
    await this.entries.supersede(tx, [old.id], id);
    return { id, section, text, source: "creator" };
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
      const voice = await this.voices.findForPrompt(tx, folder?.brandVoiceId ?? null);
      const read: AskInput = {
        text: body.text,
        now: new Date(),
        timezone: user.timezone,
        folder,
        businessFacts: voice?.businessFacts ?? null,
        entries: await this.active(tx, folderId),
        known: folderId ? await this.active(tx, null) : [],
      };
      return { input: read, left: await this.questionsLeft(tx, user.timezone) };
    });
    if (left <= 0) {
      throw new HttpException(
        `Llegaste al tope de ${String(MEMORY_QUESTIONS_PER_DAY)} por hoy. Mañana puedes seguir, o ` +
          "corrígelo en «Ver y editar lo que guardé».",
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

  /** El uso de una llamada: se anota también cuando la salida no sirvió. */
  private recorder(
    userId: string,
    task: typeof TASK_KIND | typeof PROSE_TASK,
    modelo: ResolvedModel,
  ) {
    const arranque = Date.now();
    return (usage: LanguageModelUsage, finishReason: unknown) =>
      this.aiUsage.registrar({
        userId,
        task,
        modelo,
        usage,
        stepsCount: 1,
        arranque,
        providerRaw: { usage, finishReason },
      });
  }

  private async writeModel(userId: string, input: Parameters<typeof memoryProsePrompt>[0]) {
    const modelo = this.ai.resolveForTask(PROSE_TASK);
    const registrar = this.recorder(userId, PROSE_TASK, modelo);
    try {
      const result = await generateText({
        model: modelo.model,
        system: MEMORY_PROSE_SYSTEM,
        prompt: memoryProsePrompt(input),
      });
      await registrar(result.usage, result.finishReason);
      // Cortado a media frase se quedaría guardado hasta que cambie una entrada.
      const cut = ["length", "content-filter"].includes(result.finishReason);
      const sections = cut ? null : parseProse(result.text, input.entries);
      if (sections) return sections;
      // Sin el texto: cuenta cosas del creator.
      this.logger.warn(`El resumen de memoria no se pudo leer (${String(result.finishReason)})`);
    } catch (error) {
      this.logger.warn(`No se pudo redactar el resumen de memoria: ${String(error)}`);
    }
    throw new ServiceUnavailableException("No pude redactar tu resumen. Inténtalo de nuevo.");
  }

  private async askModel(userId: string, input: AskInput): Promise<AskOutput> {
    const modelo = this.ai.resolveForTask(TASK_KIND);
    const registrar = this.recorder(userId, TASK_KIND, modelo);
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

  /** Las vigentes de una pantalla. */
  private async active(tx: Tx, folderId: string | null) {
    return (await this.entries.listShown(tx, folderId)).filter((row) => row.status === "active");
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

const sameIds = (ids: readonly string[], rows: readonly { id: string }[]) => {
  const current = new Set(rows.map((row) => row.id));
  return ids.length === current.size && ids.every((id) => current.has(id));
};

/** El resumen redactado, solo si dice lo que dicen hoy las entradas de su pantalla. */
const proseOf = (
  summary: MemorySummaryRow | undefined,
  active: readonly MemoryEntryRow[],
): MemoryProseDto | null =>
  summary && active.length > 0 && sameIds(summary.entryIds, active) ? proseDto(summary) : null;

const proseDto = ({ sections, writtenAt }: MemorySummaryRow): MemoryProseDto => ({
  sections,
  writtenAt: writtenAt.toISOString(),
});

/** El prompt muestra la línea bajo su sección, y el modelo a veces copia las dos («Café: Abre…»). */
const withoutSection = (text: string, old: Pick<MemoryEntryRow, "section" | "text">): string => {
  const prefix = `${old.section}:`.toLowerCase();
  const copied = (line: string) => line.toLowerCase().startsWith(prefix);
  return copied(text) && !copied(old.text) ? text.slice(prefix.length).trim() || text : text;
};

const toDto = ({ id, section, text, source }: MemoryEntryRow): MemoryEntryDto => ({
  id,
  section,
  text,
  source,
});
