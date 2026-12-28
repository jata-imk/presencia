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
import { isForwarded } from "./forwarded.js";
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
import { MemoryEntriesRepository, type LayeredMemoryEntry } from "./memory-entries.repository.js";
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
   * Al cerrar un turno guardado. No lanza, salvo que se pida. La cola deja uno
   * esperando por chat: los turnos siguientes no lo posponen, y es el job
   * quien revisa si el chat ya se quedó quieto (`handle`).
   */
  async enqueue(
    userId: string,
    chatId: string,
    waitSeconds = env.MEMORY_IDLE_MINUTES * 60,
    { throwOnError = false } = {},
  ): Promise<void> {
    const job: MemoryDistillJob = { userId, chatId };
    await this.boss.enqueue(MEMORY_DISTILL_QUEUE, job, {
      singletonKey: chatId,
      expireInSeconds: MEMORY_DISTILL_EXPIRE_SECONDS,
      startAfterSeconds: Math.ceil(waitSeconds),
      throwOnError,
    });
  }

  /** El handler del job. */
  async handle({ userId, chatId }: MemoryDistillJob): Promise<void> {
    const result = await this.distill(userId, chatId);
    if (result.status === "done") return;
    // Si no se pudo encolar lo que falta, este job falla y se reintenta: nadie
    // más lo va a volver a pedir si el creator ya no escribe en ese chat.
    const wait = result.status === "active" ? result.waitSeconds : 0;
    await this.enqueue(userId, chatId, wait, { throwOnError: true });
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
    const prefs = await this.memory.readPreferences(userId);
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
    // Solo intercambios completos, con la misma regla que `memory.index`. Lo
    // que se dijo con la memoria apagada lo marca el envío en el mensaje del
    // creator, y ese job en la respuesta si la apagó mientras le contestaban.
    const pending = rows.flatMap(({ message: reply, pending: isPending }, i) =>
      isPending && reply.role === "assistant" && reply.status === "complete"
        ? [{ reply, said: rows[i - 1]?.message }]
        : [],
    );
    const last = pending[pending.length - 1];
    if (!last) return nothing;
    const readable = pending.flatMap(({ reply, said }): DistillExchange[] => {
      if (said?.role !== "user" || said.memorySkipped || reply.memorySkipped) return [];
      // Lo reenviado quizá lo escribió otra persona: no se anota como suyo.
      const user = toUIMessage(said);
      if (isForwarded(user)) return [];
      // Por lo que dijo él y no por la respuesta, que se guarda después.
      if (prefs.forgottenAt && said.createdAt <= prefs.forgottenAt) return [];
      return [{ user, reply: toUIMessage(reply), at: reply.createdAt }];
    });
    const exchanges = exchangesThatFit(readable);
    // Si no se leyó todo, hasta el último intercambio leído; si sí, hasta el
    // final, para no volver a revisar lo que no se debe recordar.
    const all = exchanges.length === readable.length;
    const throughId = all ? last.reply.id : exchanges[exchanges.length - 1]!.reply.id;

    // En una carpeta aislada se anota en la suya; si no, en la del creator.
    const target = layers.folder?.memoryScope === "folder" ? "folder" : "creator";
    // Desde una carpeta compartida no se cambia lo aprendido en otra: la entrada
    // nueva sería de esta, y aislar la otra ya no se la llevaría. Desde un chat
    // sin carpeta sí, porque la nueva se queda en la carpeta de la vieja.
    const own = (entry: LayeredMemoryEntry) =>
      entry.layer === target &&
      (entry.source === "creator" ||
        chat.folderId === null ||
        entry.folderId === null ||
        entry.folderId === chat.folderId);
    const input: DistillInput = {
      exchanges,
      timezone: (await this.timezoneOf(userId)) ?? DEFAULT_TIMEZONE,
      folderId: chat.folderId,
      folder: layers.folder,
      businessFacts: layers.voice?.businessFacts ?? null,
      entries: read.active.filter(own),
      removed: read.removed,
      known: read.active.filter((entry) => !own(entry)),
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
      const folderIds = [chat.folderId, ...changes.add.map((entry) => entry.folderId)];
      if (!(await this.chats.lockFoldersScope(tx, folderIds, target))) {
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
      // Si reemplaza una más nueva, la de esa: juntar dos no las hace viejas.
      const saidAt = exchanges[exchanges.length - 1]?.at.getTime() ?? 0;
      for (const { section, text, folderId, replaces } of changes.add) {
        const old = read.active.filter((entry) => replaces.includes(entry.id));
        const id = await this.entries.insert(tx, {
          userId,
          folderId,
          section,
          text,
          source: "inferred",
          sourceChatId: chatId,
          mixedSources: old.some((entry) => entry.mixedSources || entry.sourceChatId !== chatId),
          createdAt: new Date(Math.max(saidAt, ...old.map((entry) => entry.createdAt.getTime()))),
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
