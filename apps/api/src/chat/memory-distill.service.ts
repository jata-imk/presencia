import { Inject, Injectable } from "@nestjs/common";
import { generateObject, NoObjectGeneratedError, type LanguageModelUsage } from "ai";
import { eq } from "drizzle-orm";
import { AiService } from "../ai/ai.service.js";
import { AiUsageService } from "../ai/ai-usage.service.js";
import { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import { DbService } from "../db/db.service.js";
import { users } from "../db/schema.js";
import { env } from "../env.js";
import { FoldersService } from "../folders/folders.service.js";
import { BossService } from "../jobs/boss.service.js";
import { toUIMessage } from "./chat-summary.js";
import { ChatRepository } from "./chat.repository.js";
import {
  cleanOperations,
  DISTILL_MEMORY_SYSTEM,
  distillMemoryPrompt,
  distillOutputSchema,
  exchangesThatFit,
  type DistillExchange,
  type DistillInput,
  type DistillOutput,
} from "./memory-entries.js";
import { MemoryEntriesRepository } from "./memory-entries.repository.js";
import { MemoryService } from "./memory.service.js";
import { readPromptLayers } from "./prompt-layers.js";
import { DEFAULT_TIMEZONE } from "./today.js";

// El Resumen de memoria (F12.7 PR6, ADR-006 addendum F12.7 PR6): cuando un chat
// queda inactivo, un job lee lo que se dijo desde la última vez y anota lo que
// se aprendió del creator. En silencio, sin cobrarle: nadie lo pidió.
//
// Se espera a que el chat quede inactivo, y no se anota en cada turno, porque
// una conversación se entiende completa: el precio que dio en el primer mensaje
// lo pudo corregir en el quinto.

const TASK_KIND = "memory_distill" as const;

export const MEMORY_DISTILL_QUEUE = "memory.distill";
export const MEMORY_DISTILL_EXPIRE_SECONDS = 5 * 60;

/** Lo que viaja en el job. Declarado como tipo: `enqueue<T>` infiere T del literal. */
export interface MemoryDistillJob {
  userId: string;
  chatId: string;
}

/**
 * Cómo terminó una corrida. `more`: queda conversación por leer. `active`: el
 * chat volvió a moverse, y faltan `waitSeconds` para que cuente como inactivo.
 */
export type DistillResult =
  { status: "done" | "more"; changes: number } | { status: "active"; waitSeconds: number };

/** Algo cambió mientras el modelo pensaba: no se escribe nada y se vuelve a intentar. */
class StaleDistillError extends Error {}

@Injectable()
export class MemoryDistillService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(ChatRepository) private readonly chats: ChatRepository,
    @Inject(MemoryEntriesRepository) private readonly entries: MemoryEntriesRepository,
    @Inject(MemoryService) private readonly memory: MemoryService,
    @Inject(FoldersService) private readonly folders: FoldersService,
    @Inject(BrandVoiceService) private readonly voices: BrandVoiceService,
    @Inject(AiService) private readonly ai: AiService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    @Inject(BossService) private readonly boss: BossService,
  ) {}

  /**
   * Al cerrar un turno guardado. Nunca lanza (`enqueue` tampoco). La cola deja
   * uno esperando por chat: los turnos siguientes no lo posponen, y es el job
   * quien revisa si el chat ya se quedó quieto (`handle`).
   */
  async enqueue(
    userId: string,
    chatId: string,
    waitSeconds = env.MEMORY_IDLE_MINUTES * 60,
  ): Promise<void> {
    const job: MemoryDistillJob = { userId, chatId };
    await this.boss.enqueue(MEMORY_DISTILL_QUEUE, job, {
      singletonKey: chatId,
      expireInSeconds: MEMORY_DISTILL_EXPIRE_SECONDS,
      startAfterSeconds: Math.ceil(waitSeconds),
    });
  }

  /** El handler del job. */
  async handle({ userId, chatId }: MemoryDistillJob): Promise<void> {
    const result = await this.distill(userId, chatId);
    if (result.status === "active") await this.enqueue(userId, chatId, result.waitSeconds);
    if (result.status === "more") await this.enqueue(userId, chatId, 0);
  }

  /**
   * Lee un tramo del chat y anota. Idempotente: lo ya leído no se vuelve a leer
   * (`chats.memory_distilled_through`). `ignoreIdle` es para `memoria:destilar`,
   * que lee chats que ya existían.
   */
  async distill(
    userId: string,
    chatId: string,
    options: { ignoreIdle?: boolean } = {},
  ): Promise<DistillResult> {
    const nothing: DistillResult = { status: "done", changes: 0 };
    const prefs = await this.memory.preferences(userId);
    // Apagada no se lee ni se avanza: al prenderla, lo dicho antes de apagarla
    // sigue pendiente, y lo de mientras estuvo apagada ya quedó marcado.
    if (!prefs.enabled) return nothing;

    const read = await this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.chats.chatForDistill(tx, chatId);
      if (!chat) return null;
      const waitSeconds = env.MEMORY_IDLE_MINUTES * 60 - chat.idleSeconds;
      if (!options.ignoreIdle && waitSeconds > 0) return { kind: "active" as const, waitSeconds };
      return {
        kind: "read" as const,
        chat,
        rows: await this.chats.listForDistill(tx, chatId),
        active: await this.entries.activeForChat(tx, chatId),
        removed: await this.entries.removedForChat(tx, chatId),
        layers: await readPromptLayers(tx, { folders: this.folders, voices: this.voices }, chatId),
      };
    });
    if (!read) return nothing;
    if (read.kind === "active") return { status: "active", waitSeconds: read.waitSeconds };

    const { chat, rows, layers } = read;
    // Solo intercambios completos, con la misma regla que `memory.index`: es
    // quien marca lo que se dijo con la memoria apagada, y a un mensaje sin
    // respuesta completa nadie lo revisó.
    const pending = rows.flatMap(({ message: reply, pending: isPending }, i) =>
      isPending && reply.role === "assistant" && reply.status === "complete"
        ? [{ reply, said: rows[i - 1]?.message }]
        : [],
    );
    const last = pending[pending.length - 1];
    if (!last) return nothing;
    const readable = pending.flatMap(({ reply, said }): DistillExchange[] => {
      if (said?.role !== "user" || said.memorySkipped || reply.memorySkipped) return [];
      if (prefs.forgottenAt && reply.createdAt <= prefs.forgottenAt) return [];
      return [{ user: toUIMessage(said), reply: toUIMessage(reply), at: reply.createdAt }];
    });
    const exchanges = exchangesThatFit(readable);
    // Si no se leyó todo, hasta el último intercambio leído; si sí, hasta el
    // final, para no volver a revisar lo que no se debe recordar.
    const all = exchanges.length === readable.length;
    const throughId = all ? last.reply.id : exchanges[exchanges.length - 1]!.reply.id;

    // En una carpeta aislada se anota en la suya; si no, en la del creator.
    const target = layers.folder?.memoryScope === "folder" ? "folder" : "creator";
    const input: DistillInput = {
      exchanges,
      timezone: (await this.timezoneOf(userId)) ?? DEFAULT_TIMEZONE,
      folder: layers.folder,
      businessFacts: layers.voice?.businessFacts ?? null,
      entries: read.active.filter((entry) => entry.layer === target),
      removed: read.removed,
      known: read.active.filter((entry) => entry.layer !== target),
    };
    const changes =
      exchanges.length > 0
        ? cleanOperations(await this.ask(userId, chatId, input), input)
        : { add: [], end: [] };

    const messageIds = new Set(exchanges.flatMap(({ user, reply }) => [user.id, reply.id]));
    const saved = await this.dbService.runWithTenant(userId, async (tx) => {
      // Todo otra vez, ya con las filas bloqueadas: el modelo tarda, y lo que
      // el creator haya hecho mientras tanto manda. El orden de los candados es
      // el de quien elimina una carpeta (carpeta → chat → mensajes → entradas).
      const now = await this.chats.lockMemoryPreferences(tx, userId);
      if (!now?.enabled) return false;
      if (now.forgottenAt?.getTime() !== prefs.forgottenAt?.getTime()) return false;
      if (chat.folderId && !(await this.chats.lockFolderScope(tx, chat.folderId, target))) {
        throw new StaleDistillError("la carpeta cambió");
      }
      if (!(await this.chats.lockChatInFolder(tx, chatId, chat.folderId))) {
        throw new StaleDistillError("el chat se movió o se borró");
      }
      if (await this.chats.lockMemorySkipped(tx, [...messageIds])) {
        throw new StaleDistillError("se pidió olvidar parte de la conversación");
      }
      const touched = [...changes.end, ...changes.add.flatMap((entry) => entry.replaces)];
      if (!(await this.entries.lockEditable(tx, touched))) {
        throw new StaleDistillError("una entrada cambió");
      }
      if (!(await this.chats.advanceDistilled(tx, chatId, throughId))) {
        throw new StaleDistillError("otra corrida ya leyó el chat, o la respuesta se rehízo");
      }
      // La fecha de la conversación, no la de hoy: `memoria:destilar` lee hoy
      // chats de hace meses, y la fecha es la que dice qué dato es más nuevo.
      const createdAt = exchanges[exchanges.length - 1]?.at;
      for (const { section, text, replaces } of changes.add) {
        const id = await this.entries.insert(tx, {
          userId,
          folderId: chat.folderId,
          section,
          text,
          source: "inferred",
          sourceChatId: chatId,
          createdAt,
        });
        await this.entries.supersede(tx, replaces, id);
      }
      await this.entries.supersede(tx, changes.end, null);
      return true;
    });
    if (!saved) return nothing;
    return {
      status: all ? "done" : "more",
      changes: changes.add.length + changes.end.length,
    };
  }

  /** El cron `memory.cleanup`: borra el historial vencido, usuario por usuario. */
  async cleanup(): Promise<number> {
    const userIds = await this.dbService.runWorkerScan((tx) => this.entries.usersWithExpired(tx));
    let deleted = 0;
    for (const userId of userIds) {
      deleted += await this.dbService.runWithTenant(userId, (tx) => this.entries.deleteExpired(tx));
    }
    return deleted;
  }

  private async ask(userId: string, chatId: string, input: DistillInput): Promise<DistillOutput> {
    const modelo = this.ai.resolveForTask(TASK_KIND);
    const arranque = Date.now();
    const registrar = (usage: LanguageModelUsage, finishReason: unknown) =>
      this.aiUsage.registrar({
        userId,
        chatId,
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
        system: DISTILL_MEMORY_SYSTEM,
        schema: distillOutputSchema,
        prompt: distillMemoryPrompt(input),
      });
      await registrar(result.usage, result.finishReason);
      return result.object;
    } catch (error) {
      // Un objeto que no pasa el schema se pagó igual: el usage viene en el error.
      if (NoObjectGeneratedError.isInstance(error) && error.usage) {
        await registrar(error.usage, error.finishReason);
      }
      throw error;
    }
  }

  /** `users` no tiene RLS (Better Auth): se filtra por id. */
  private async timezoneOf(userId: string): Promise<string | undefined> {
    const [row] = await this.dbService.db
      .select({ timezone: users.timezone })
      .from(users)
      .where(eq(users.id, userId));
    return row?.timezone;
  }
}
