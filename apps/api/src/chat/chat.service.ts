import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type ToolSet,
  type UIMessage,
} from "ai";
import {
  APP_ACTION_TOOL_NAME,
  MEMORY_TOOL_NAME,
  memorySearchInputSchema,
  readResponseStyle,
  type CardContent,
  type ChatSummary,
  type ChatTurnDto,
  type CreateChatBody,
  type CreateImageRequest,
  type ImageAspectRatio,
  type MemorySearchOutput,
  type MessageStatus,
  type ResponseStyle,
} from "@presencia/shared";
import { randomUUID } from "node:crypto";
import { AiUsageService } from "../ai/ai-usage.service.js";
import { RunTrace } from "../ai/run-trace.js";
import { AiService } from "../ai/ai.service.js";
import { actionIdsIn, proposedInLastReply } from "../assistant-actions/action-context.js";
import { buildAppActionTool, markOutsideReads } from "../assistant-actions/app-action.tool.js";
import { AssistantActionsService } from "../assistant-actions/assistant-actions.service.js";
import { AppViewsService } from "../app-views/app-views.service.js";
import { buildViewAppTool } from "../app-views/view-app.tool.js";
import { AttachmentDigestService } from "../attachments/attachment-digest.service.js";
import { digestDue } from "../attachments/attachment-digest.js";
import { AttachmentsService } from "../attachments/attachments.service.js";
import { isForwarded, markForwarded } from "./forwarded.js";
import { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import { CardsRepository } from "../cards/cards.repository.js";
import { CardMediaService } from "../cards/card-media.service.js";
import { imageJobFrom } from "../cards/cards.service.js";
import { imageStateOf } from "../cards/draft-target.js";
import { buildPublicationCardTools } from "../cards/publication-card.tools.js";
import { longDateTime } from "../cards/schedule-request.js";
import { CreditsService } from "../credits/credits.service.js";
import { chargeUsageOf, getRateCard } from "../credits/rate-card.js";
import { DbService, type Tx } from "../db/db.service.js";
import { isUniqueViolation } from "../db/pg-error.js";
import { env } from "../env.js";
import { FolderFileDigestService } from "../folder-files/folder-file-digest.service.js";
import { FolderFilesService } from "../folder-files/folder-files.service.js";
import { buildViewFolderFileTool } from "../folder-files/view-folder-file.tool.js";
import { FoldersService } from "../folders/folders.service.js";
import { buildHelpTool } from "../help/help.tool.js";
import { ImageGenerationService } from "../images/image-generation.service.js";
import { referenceFinder, type ReferenceSources } from "../images/find-reference.js";
import { forcedImageStep } from "../images/force-image.js";
import { buildCreateImageTool } from "../images/image.tool.js";
import { ChatEvents } from "./chat-events.js";
import { ChatTitleService } from "./chat-title.service.js";
import { toChatSummary, toUIMessage } from "./chat-summary.js";
import { blocksOf, contextTokensOf, textOf } from "./history-compaction.js";
import { HistoryCompactionService } from "./history-compaction.service.js";
import { memoryToolDescription } from "./memory.js";
import { MemoryDistillService } from "./memory-distill.service.js";
import { MemorySummaryService } from "./memory-summary.service.js";
import { buildUpdateMemoryTool, previousReplyText } from "./memory-update.tool.js";
import { MemoryService } from "./memory.service.js";
import { applySummary, pendingAfterSummary, type HistorySummary } from "./history-window.js";
import { markUnansweredTurns } from "./unanswered-turns.js";
import { webReadIdsToDescribe } from "./web-read-context.js";
import {
  earlierProposalsIn,
  imageProposalIdsIn,
  lastUserMessage,
  representativeOf,
  type ImageForContext,
} from "./image-context.js";
import { attachmentIdsIn, attachmentIdsToDescribe } from "./attachment-context.js";
import {
  assembleContext,
  attachmentIdsForContext,
  cardIdsForContext,
  webReadIdsForContext,
} from "./context-builder.js";
import {
  ChatRepository,
  extrasOf,
  type ChatSummaryRow,
  type MessageRow,
} from "./chat.repository.js";
import { cardIdsIn, type CompressedCardOutput, type LiveCard } from "./context-diet.js";
import { sanitizeInterruptedParts, withLateOutputs, type LateCall } from "./interrupted-turn.js";
import { lastTurnOf, storableMessageId } from "./last-user-message.js";
import { readPromptLayers, type ChatLayers } from "./prompt-layers.js";
import { assembleSystemPrompt, offersMemoryUpdate } from "./system-prompt.js";
import { TurnCards } from "./turn-cards.js";
import { buildReadLinkTool } from "../web/read-link.tool.js";
import { createViewBudget } from "../attachments/file-viewer.js";
import { buildViewAttachmentTool } from "../attachments/view-attachment.tool.js";
import { WebReadDigestService } from "../web/web-read-digest.service.js";
import { WebReadsService } from "../web/web-reads.service.js";
import { forcedSearchStep } from "../web/force-search.js";
import { buildWebSearchTool } from "../web/web-search.tool.js";
import { WebSearchService } from "../web/web-search.service.js";
import { DEFAULT_TIMEZONE, todayInstruction } from "./today.js";
import { BackgroundTurnSink, type TurnSink } from "./turn-sink.js";
import type { MessageChannel } from "./chat.repository.js";

// Margen para: tool call + reintento tras input inválido + texto de cierre.
// F10.10: buscar y leer también son pasos; el peor caso que los topes
// permiten es 2 búsquedas + 3 lecturas + la card + el texto de cierre = 7.
// Los topes por turno de cada tool (no este número) acotan el costo: un paso
// que no se usa no cuesta. F10.11: volver a ver adjuntos (hasta 3) no sube el
// número: en la práctica comparte paso (varias en paralelo) o va solo, sin
// búsquedas, y el tope de esa tool acota su costo igual que los otros. F12.7:
// abrir archivos de la carpeta tampoco: comparte ese mismo tope (file-viewer.ts).
// Si el modelo agota este presupuesto a mitad de una tool call, onEnd lo
// detecta (steps.length === MAX_AGENT_STEPS + finishReason "tool-calls") y
// lo loguea — el turno se persiste igual, truncado, sin bloquear al usuario.
const MAX_AGENT_STEPS = 7;
/** Cuánto espera la traza de un turno cortado a que termine la tool en curso. */
const ABORTED_TRACE_GRACE_MS = 3_000;
/**
 * Cuánto espera un turno cortado a que termine un cambio en la app que ya corría
 * (F12.9). Más que la traza, porque vencer aquí deja un cambio hecho que el chat
 * no cuenta; y menos que TURN_WAIT_MS, para que el turno siguiente ya lo vea.
 */
const APP_ACTION_GRACE_MS = 8_000;
/**
 * Cuánto espera un turno a que se termine de guardar el anterior del mismo
 * chat (F10.8.2). Guardar uno cortado tarda milisegundos; el tope es para no
 * colgar un turno si otro sigue respondiendo en otra pestaña.
 */
const TURN_WAIT_MS = 10_000;

/** Lo que un turno trae además del mensaje (F10.10). */
export interface TurnOptions {
  /** "Buscar en la web" del menú ＋. */
  webSearch?: boolean;
  /** «Crear una imagen» del menú ＋: el mensaje genera una, con ese generador. */
  createImage?: CreateImageRequest;
  /**
   * `users.timezone`: en la web ya viene en la sesión (sin otra consulta por
   * turno); un canal sin sesión (Telegram, F11) la lee de la base.
   */
  timezone?: string | null;
  /**
   * F11: por dónde entró el mensaje y por dónde sale su respuesta
   * (`messages.channel`). Default `web`.
   */
  channel?: MessageChannel;
  /**
   * F11: el mensaje llegó como nota de voz (de Telegram, o grabada en la web) y
   * su texto es la transcripción; cuánto duraba (`messages.voice_seconds`). Sin él, se escribió.
   */
  voiceSeconds?: number;
}

@Injectable()
export class ChatService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(ChatRepository) private readonly repo: ChatRepository,
    @Inject(AiService) private readonly aiService: AiService,
    @Inject(CardsRepository) private readonly cardsRepo: CardsRepository,
    @Inject(BrandVoiceService) private readonly brandVoiceService: BrandVoiceService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    @Inject(CreditsService) private readonly creditsService: CreditsService,
    @Inject(FoldersService) private readonly foldersService: FoldersService,
    @Inject(ChatTitleService) private readonly chatTitle: ChatTitleService,
    @Inject(HistoryCompactionService) private readonly compaction: HistoryCompactionService,
    @Inject(MemoryService) private readonly memory: MemoryService,
    @Inject(MemoryDistillService) private readonly memoryDistill: MemoryDistillService,
    @Inject(MemorySummaryService) private readonly memorySummary: MemorySummaryService,
    @Inject(AttachmentsService) private readonly attachments: AttachmentsService,
    @Inject(AttachmentDigestService) private readonly attachmentDigests: AttachmentDigestService,
    @Inject(WebReadsService) private readonly webReads: WebReadsService,
    @Inject(WebReadDigestService) private readonly webReadDigests: WebReadDigestService,
    @Inject(WebSearchService) private readonly webSearch: WebSearchService,
    @Inject(ImageGenerationService) private readonly images: ImageGenerationService,
    @Inject(FolderFilesService) private readonly folderFiles: FolderFilesService,
    @Inject(FolderFileDigestService) private readonly folderFileDigests: FolderFileDigestService,
    @Inject(ChatEvents) private readonly events: ChatEvents,
    @Inject(AssistantActionsService) private readonly actions: AssistantActionsService,
    @Inject(AppViewsService) private readonly appViews: AppViewsService,
    @Inject(CardMediaService) private readonly media: CardMediaService,
  ) {}

  /**
   * Los turnos que todavía se están guardando, por chat (F10.8.2). Un turno
   * cortado se guarda en `onEnd`, DESPUÉS de que el cliente ya cerró la
   * conexión: un "Reintentar" inmediato podía leer el historial antes y dejar
   * la respuesta cortada guardada después de la nueva. En memoria porque el
   * chat corre en una sola instancia (el contenedor `app`, ADR-020); con
   * varias, esto tendría que ir a la base.
   */
  private readonly turnsInFlight = new Map<string, TurnInFlight>();

  /** Espera a que termine de guardarse el turno en curso del chat, con tope. */
  private async afterTurnInFlight(chatId: string): Promise<void> {
    // Solo si su conexión ya cerró (se cortó, o terminó y se está guardando):
    // uno que sigue respondiendo en otra pestaña no frena a este.
    const turn = this.turnsInFlight.get(chatId);
    if (!turn?.closed()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      turn.done,
      new Promise((resolve) => {
        timer = setTimeout(resolve, TURN_WAIT_MS);
      }),
    ]);
    clearTimeout(timer);
  }

  /**
   * Registra un turno del chat desde que entra. El corte se escucha desde aquí
   * y no desde el pipe: un "close" mientras se arma el turno (la cuota, el
   * mensaje del creator) no se repite, y sin escucharlo el turno corría
   * completo para nadie y se guardaba como completo.
   */
  private trackTurn(chatId: string, sink: TurnSink): TurnInFlight {
    let resolve!: () => void;
    const done = new Promise<void>((r) => {
      resolve = r;
    });
    let closed = false;
    const abortController = new AbortController();
    const onClose = () => {
      closed = true;
      if (!sink.delivered) abortController.abort();
    };
    sink.onGone(onClose);
    // El "close" pudo pasar antes (mientras se revisaba la cuota): no se
    // repite. Es el mismo chequeo que hace el pipe del SDK.
    if (sink.gone) onClose();
    const turn: TurnInFlight = {
      done,
      stop: () => {
        closed = true;
        abortController.abort();
      },
      // También con el flag: "close" llega un tick después de "finish", y en
      // medio un turno que ya terminó y se está guardando se tiene que esperar.
      closed: () => closed || sink.delivered,
      abortController,
      release: () => {
        resolve();
        if (this.turnsInFlight.get(chatId) === turn) this.turnsInFlight.delete(chatId);
      },
    };
    this.turnsInFlight.set(chatId, turn);
    return turn;
  }

  createChat(userId: string, input: CreateChatBody = {}): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      // F12.7: «Nuevo chat en esta carpeta». El FK no basta (ver moveToFolder).
      if (input.folderId) await this.foldersService.assertOwnsFolder(tx, input.folderId);
      const chat = await this.repo.createChat(tx, userId, input);
      return toChatSummary({ ...chat, channels: [], shared: false });
    });
  }

  /** F12.9 PR5: un chat nuevo en una carpeta por su nombre, que se crea si no existe. */
  createChatInFolderNamed(userId: string, name: string, title?: string): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const folderId = await this.foldersService.findOrCreate(tx, userId, name);
      const chat = await this.repo.createChat(tx, userId, { title, folderId });
      return toChatSummary({ ...chat, channels: [], shared: false });
    });
  }

  /** Si no alcanza la cuota para otro turno. Se pregunta antes de crear el chat. */
  async lacksQuotaForTurn(userId: string): Promise<boolean> {
    const short = await this.creditsService.quotaIfShort(userId, getRateCard().minimumTurnUnits);
    return short !== null;
  }

  /**
   * F12.9 PR5: manda un mensaje en un chat sin nadie conectado. Vuelve en cuanto el
   * modelo empieza a contestar; falla si el mensaje no llegó a salir. Lo redactó el
   * asistente: va marcado para que no autorice nada (forwarded.ts).
   */
  async sendInBackground(
    userId: string,
    chatId: string,
    text: string,
    timezone?: string,
  ): Promise<void> {
    const sink = new BackgroundTurnSink();
    const message: UIMessage = {
      id: randomUUID(),
      role: "user",
      parts: markForwarded([{ type: "text", text }]),
    };
    const turn = this.streamChat(userId, chatId, message, sink, { channel: "web", timezone });
    // `streamChat` vuelve al empezar la entrega; si lo detienen antes, vuelve sin ella.
    await Promise.race([sink.started, turn]);
  }

  /** Si hay un turno en curso en el chat, lo haya pedido esta pestaña o no. */
  async turnState(userId: string, chatId: string): Promise<ChatTurnDto> {
    await this.assertOwnChat(userId, chatId);
    return { running: this.turnsInFlight.has(chatId) };
  }

  /** Detiene el turno en curso, como «Detener» en la pestaña que lo pidió. */
  async stopTurn(userId: string, chatId: string): Promise<void> {
    await this.assertOwnChat(userId, chatId);
    this.turnsInFlight.get(chatId)?.stop();
  }

  private async assertOwnChat(userId: string, chatId: string): Promise<void> {
    const chat = await this.dbService.runWithTenant(userId, (tx) => this.repo.getChat(tx, chatId));
    if (!chat) throw new NotFoundException("Ese chat no existe.");
  }

  listChats(userId: string): Promise<ChatSummary[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listChats(tx);
      return rows.map((chat) => toChatSummary(chat));
    });
  }

  getMessages(userId: string, chatId: string): Promise<UIMessage[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChat(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const rows = await this.repo.listMessages(tx, chatId);
      return rows.map((row) => toUIMessage(row));
    });
  }

  /**
   * F12 PR11b: una propuesta de imagen del chat, con lo que propuso el
   * asistente, para el botón "Generar" de Telegram (el callback solo trae el
   * chat y la propuesta). Null si el chat ya no existe o no es suyo, o si no
   * tiene esa propuesta.
   */
  async findImageProposal(
    userId: string,
    chatId: string,
    proposalId: string,
  ): Promise<{ proposalId: string; description: string; aspectRatio: ImageAspectRatio } | null> {
    const history = await this.getMessages(userId, chatId).catch((error: unknown) => {
      if (error instanceof NotFoundException) return [];
      throw error;
    });
    return earlierProposalsIn(history).find((p) => p.proposalId === proposalId) ?? null;
  }

  async renameChat(userId: string, chatId: string, title: string): Promise<ChatSummary> {
    const summary = await this.dbService.runWithTenant(userId, async (tx) => {
      // F11 PR7b: con sus canales. La web reemplaza la fila entera con lo que
      // vuelve: sin ellos, el ícono de Telegram se iría al renombrar.
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const updated = await this.repo.renameChat(tx, chatId, title);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
    // F11: ya guardado, a los canales (el tema de Telegram se renombra).
    this.events.titled({ userId, chatId, title: summary.title, source: "user" });
    return summary;
  }

  listArchivedChats(userId: string): Promise<ChatSummary[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listArchivedChats(tx);
      return rows.map((chat) => toChatSummary(chat));
    });
  }

  archiveChat(userId: string, chatId: string): Promise<ChatSummary> {
    return this.setArchived(userId, chatId, true);
  }

  unarchiveChat(userId: string, chatId: string): Promise<ChatSummary> {
    return this.setArchived(userId, chatId, false);
  }

  private setArchived(userId: string, chatId: string, archived: boolean): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const updated = await this.repo.setArchived(tx, chatId, archived);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
  }

  pinChat(userId: string, chatId: string): Promise<ChatSummary> {
    return this.setPinned(userId, chatId, true);
  }

  unpinChat(userId: string, chatId: string): Promise<ChatSummary> {
    return this.setPinned(userId, chatId, false);
  }

  // Un chat archivado no se puede fijar: el CHECK de la DB lo rechazaría
  // igual, pero como error 500 opaco en vez de un 409 que explique.
  private setPinned(userId: string, chatId: string, pinned: boolean): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      if (pinned && chat.archivedAt) {
        throw new ConflictException("No puedes fijar un chat archivado. Desarchívalo primero.");
      }
      const updated = await this.repo.setPinned(tx, chatId, pinned);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
  }

  /** F12.9 PR4: cómo contesta aquí el asistente, desde el siguiente mensaje. */
  setResponseStyle(
    userId: string,
    chatId: string,
    style: ResponseStyle | null,
  ): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const updated = await this.repo.setResponseStyle(tx, chatId, style);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
  }

  moveToFolder(
    userId: string,
    chatId: string,
    folderId: string | null,
    /** Solo si sigue en esta: una tarjeta que decía «sacar de Clientes» no lo saca de otra. */
    fromId?: string,
  ): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      if (fromId && chat.folderId !== fromId) {
        throw new ConflictException("El chat ya no está en esa carpeta.");
      }
      // Confirma que folderId es una carpeta del tenant actual, dentro de
      // la MISMA transacción (mismo RLS) — un FK por sí solo no basta,
      // valida existencia física de la fila, no visibilidad por tenant
      // (ADR-003). Ver FoldersService.assertOwnsFolder.
      if (folderId) await this.foldersService.assertOwnsFolder(tx, folderId);
      const updated = await this.repo.moveToFolder(tx, chatId, folderId);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
  }

  /**
   * Como `moveToFolder`, a una carpeta por su nombre; si no existe, la crea
   * (F12.9, la tarjeta del asistente). En una sola transacción: si el chat ya no
   * está, tampoco queda una carpeta vacía.
   */
  moveToFolderNamed(userId: string, chatId: string, name: string): Promise<ChatSummary> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.repo.getChatWithExtras(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const folderId = await this.foldersService.findOrCreate(tx, userId, name);
      const updated = await this.repo.moveToFolder(tx, chatId, folderId);
      return toChatSummary({ ...updated, ...extrasOf(chat) });
    });
  }

  // No cancela publicaciones "scheduled" solo — es un compromiso real en
  // postfa.st, cancelarlo sin que el usuario lo haya pedido explícitamente
  // sería un bug, no una feature. "draft"/"published"/"failed"/"canceled"
  // sobreviven huérfanas (chatId → null, ver schema.ts) — no se destruye
  // el historial de algo que ya se publicó por borrar la conversación que
  // lo originó.
  async deleteChat(userId: string, chatId: string): Promise<void> {
    const attachmentKeys = await this.dbService.runWithTenant(userId, async (tx) => {
      // Con la fila bloqueada: ver getChatForDelete (F10.9).
      const chat = await this.repo.getChatForDelete(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const hasScheduled = await this.cardsRepo.hasScheduledCards(tx, chatId);
      if (hasScheduled) {
        throw new BadRequestException(
          "Este chat tiene publicaciones programadas — cancélalas o espera a que se publiquen antes de eliminarlo.",
        );
      }
      // Antes del DELETE y en la misma transacción: el SET NULL del FK no avisa
      // a las otras pestañas (F8.6).
      await this.cardsRepo.detachFromChat(tx, chatId);
      // F10.9: los adjuntos se van con el chat (sus filas, por el cascade).
      // Sus llaves se leen antes, para borrar los bytes después del commit.
      const keys = await this.attachments.keysByChat(tx, chatId);
      await this.repo.deleteChat(tx, chatId);
      return keys;
    });
    // Al instante, no en un barrido (decisión de Jose, F10.9): borrar el chat
    // es borrar lo que adjuntaste en él.
    await this.attachments.deleteObjects(attachmentKeys);
  }

  /**
   * Turno normal: inserta el mensaje user, carga el historial canónico
   * desde la DB (se ignora lo demás del body) y corre el pipeline del
   * agente.
   *
   * F10.8.2: si el id ya existe como el último mensaje del creator, es ese
   * turno de nuevo, no un mensaje más: "Reintentar" de un turno que se quedó
   * sin respuesta guardada (o que nunca llegó a guardarse: un corte antes de
   * que el request llegara), o "Editar" el último mensaje. Su respuesta, si
   * la hay, se borra con sus cards, igual que al regenerar.
   */
  async streamChat(
    userId: string,
    chatId: string,
    userMessage: UIMessage,
    /** F11: quién recibe el turno (la web: `WebTurnSink`; Telegram, el suyo). */
    sink: TurnSink,
    /** F10.10: lo que trae el body además del mensaje, y la zona del creator (de la sesión). */
    options: TurnOptions = {},
  ): Promise<void> {
    const channel = options.channel ?? "web";
    // Bloqueo suave (F5, ADR-012): se rechaza antes de tocar la DB o quemar
    // tokens del proveedor — nunca deja un mensaje user huérfano sin respuesta.
    await this.assertQuotaForTurn(userId);
    const layersPromise = this.loadPromptLayers(userId, chatId);
    await this.afterTurnInFlight(chatId);
    // Un turno del chat que sigue respondiendo: un reenvío del mismo id no lo
    // reemplaza (sería una segunda respuesta en paralelo).
    const running = this.turnsInFlight.get(chatId);
    // Desde aquí, no desde el pipe: un corte mientras se arma el turno también
    // se tiene que esperar.
    const turn = this.trackTurn(chatId, sink);
    // Cortado antes de empezar: no hay a quién responder, y no se toca nada.
    if (turn.abortController.signal.aborted) {
      turn.release();
      return;
    }
    try {
      const { history, summary, retitle, responseStyle } = await this.dbService
        .runWithTenant(userId, async (tx) => {
          const chat = await this.repo.getChat(tx, chatId);
          if (!chat) throw new NotFoundException("Ese chat no existe.");
          const all = await this.repo.listMessages(tx, chatId);
          let previous = all;
          let retitle = false;
          // F11 PR6: la duración de la nota de voz que se vuelve a enviar, y
          // (PR7a) el canal por el que llegó el mensaje.
          let resentVoiceSeconds: number | null = null;
          let resentChannel: MessageRow["channel"] | null = null;
          let resentMemorySkipped = false;
          let resentForwarded = false;
          if (all.some((m) => m.id === userMessage.id)) {
            const last = lastTurnOf(all, userMessage.id);
            // Un mensaje viejo con el mismo id, o el turno sigue corriendo: un
            // reenvío por error (doble clic, reintento de la red).
            if (!last || (running && !running.closed())) {
              throw new ConflictException("Ese mensaje ya se envió.");
            }
            // F10.9: se rehace el PRIMER turno, editado o reintentado. El
            // título puede describir el texto viejo; y no basta comparar
            // textos, porque una edición que se cortó ya guardó el nuevo y su
            // reintento llega igual. Un título que no cambia es una llamada
            // utility de más, nada más.
            retitle = last.index === 0;
            // Una nota de voz reintentada desde la web llega con su mismo
            // texto: sigue siendo la nota. Editada, ya la escribió el creator
            // (revisión del PR6: el reenvío borraba la marca).
            // El canal también: lo escribió por Telegram aunque se reintente
            // desde la web.
            const old = all[last.index]!;
            if (textOf(toUIMessage(old)) === textOf(userMessage)) {
              resentVoiceSeconds = old.voiceSeconds;
              resentChannel = old.channel;
              // F12.7: lo que se olvidó al eliminar su carpeta, o se dijo con
              // la memoria apagada, sigue sin recordarse.
              resentMemorySkipped = old.memorySkipped;
              // Reenviado de otra persona: reintentarlo no lo vuelve suyo.
              resentForwarded = isForwarded(toUIMessage(old));
            }
            await this.dropStaleReply(tx, last.staleReply);
            await this.repo.deleteMessage(tx, userMessage.id);
            previous = all.slice(0, last.index);
          }
          // F10.9: los adjuntos se validan aquí, en la transacción del envío
          // (suyos, de este chat o de ninguno, del peso permitido), y el
          // mensaje se guarda con el tipo y el nombre que dicen sus filas.
          const messageId = storableMessageId(userMessage);
          const attached = await this.attachments.resolveForMessage(
            tx,
            chatId,
            messageId,
            userMessage,
          );
          // Con el id del cliente (F10.8.2): web y base nombran igual al mensaje,
          // y "Regenerar" lo encuentra sin recargar la página.
          const saved = await this.repo.insertMessage(tx, {
            id: messageId,
            chatId,
            userId,
            role: "user",
            parts: resentForwarded ? markForwarded(attached.parts) : attached.parts,
            channel: resentChannel ?? channel,
            voiceSeconds: options.voiceSeconds ?? resentVoiceSeconds,
            // Dicho con la memoria apagada: se marca aquí y no solo en el job
            // `memory.index`, que puede no correr, o correr cuando ya la
            // volvió a prender (revisión de la fase F12.7).
            memorySkipped: resentMemorySkipped || !(await this.repo.isMemoryEnabled(tx, userId)),
          });
          // Ya con el id guardado. Un reintento o una edición borraron el
          // mensaje arriba, y el SET NULL de la FK los dejó sueltos un instante.
          await this.attachments.linkToMessage(tx, attached.ids, chatId, saved.id);
          await this.repo.touchChat(tx, chatId);
          return {
            history: [...previous, saved].map((row) => toUIMessage(row)),
            summary: await this.repo.getSummary(tx, chatId),
            retitle,
            responseStyle: readResponseStyle(chat.responseStyle),
          };
        })
        .catch((error: unknown) => {
          // El id choca con un mensaje que RLS no deja ver (otra cuenta).
          if (isUniqueViolation(error, "messages_pkey")) {
            throw new ConflictException("Ese mensaje ya se envió.");
          }
          throw error;
        });

      await this.runAgentTurn(
        userId,
        chatId,
        history,
        toHistorySummary(summary),
        sink,
        layersPromise.then((layers) => ({ ...layers, responseStyle })),
        turn,
        retitle,
        options.webSearch === true,
        options.timezone ?? DEFAULT_TIMEZONE,
        channel,
        options.createImage ?? null,
      );
    } catch (error) {
      turn.release();
      throw error;
    }
  }

  // El 402 lo arma CreditsService, que es donde vive la traducción de
  // InsufficientQuotaError a HTTP para todas las puertas de cobro. Lo de acá
  // es el PISO: minimumTurnUnits es conservador a propósito, porque el costo
  // real del turno (charge(), en onEnd) casi siempre difiere y puede
  // superarlo — ese caso es sobregiro intencional, no bug de este gate.
  private async assertQuotaForTurn(userId: string): Promise<void> {
    await this.creditsService.assertQuotaOr402(userId, getRateCard().minimumTurnUnits);
  }

  /**
   * Borra la respuesta vieja de un turno que se vuelve a correr, con sus cards
   * (decisión de producto, F3 PR3: no quedan huérfanas). Si alguna ya salió a
   * la red, no: borrarla dejaría un post sin card que lo represente.
   */
  private async dropStaleReply(tx: Tx, staleReply: MessageRow | undefined): Promise<void> {
    if (!staleReply) return;
    if (await this.cardsRepo.hasSentCards(tx, staleReply.id)) {
      throw new ConflictException(
        "Esta respuesta tiene publicaciones programadas o publicadas. Cancela la programación antes de regenerarla.",
      );
    }
    // Cards antes que mensaje: el FK message_id es "set null", no cascade —
    // sin este orden quedarían huérfanas en vez de borradas.
    await this.cardsRepo.deleteCardsByMessageId(tx, staleReply.id);
    await this.repo.deleteMessage(tx, staleReply.id);
  }

  /**
   * El contenido y estado de hoy de las cards, por id. `null` si la lectura
   * falló (no es lo mismo que "no existen"): el turno sigue con la foto del
   * historial, peor contexto pero no un chat caído.
   */
  private async loadLiveCardsByIds(
    userId: string,
    ids: string[],
    timezone: string,
  ): Promise<Map<string, LiveCard> | null> {
    if (ids.length === 0) return new Map();
    try {
      const rows = await this.dbService.runWithTenant(userId, (tx) =>
        this.cardsRepo.findContentByIds(tx, ids),
      );
      return new Map(
        rows.map((row) => {
          const content = row.content as CardContent;
          return [
            row.id,
            {
              content,
              status: row.status,
              imagen: imageStateOf({
                content,
                network: row.network,
                imageJob: imageJobFrom(row.imageJob),
              }),
              // Sin ella, «muévela a las 8» no sabría qué día es.
              ...(row.status === "scheduled" && row.scheduledAt
                ? { programadaPara: longDateTime(row.scheduledAt, timezone) }
                : {}),
            },
          ];
        }),
      );
    } catch (error) {
      console.error("[chat] No se pudo leer el contenido vivo de las cards:", error);
      return null;
    }
  }

  // Nunca debe tumbar el turno: una voz de marca que no cargó cae al
  // prompt base, igual que una cuenta sin voz configurada. Se dispara en
  // paralelo con la carga del historial (no depende de ella) en vez de
  // encadenarse después, para no pagar dos round-trips secuenciales a la
  // DB en el hot path de cada turno.
  // F12.7: con la carpeta del chat, en la misma tx: su voz (o la default) y
  // sus instrucciones (ADR-006 addendum F12.7). Si falla, el turno sale sin
  // las dos, como sin voz: avisarlo en el log basta.
  private loadPromptLayers(userId: string, chatId: string): Promise<ChatLayers> {
    return this.dbService
      .runWithTenant(userId, (tx) =>
        readPromptLayers(
          tx,
          { folders: this.foldersService, voices: this.brandVoiceService },
          chatId,
        ),
      )
      .catch((error: unknown): ChatLayers => {
        console.error(
          `[chat] No se pudieron cargar la voz y la carpeta del chat ${chatId} para este turno:`,
          error,
        );
        return { voice: null, folder: null };
      });
  }

  /**
   * Reintento ("Reintentar" en UI, ADR-006 addendum F3 PR3): borra el
   * mensaje assistant a regenerar y sus cards vinculadas (decisión de
   * producto: no quedan huérfanas), y vuelve a correr el pipeline con el
   * historial que queda — el turno user ya estaba persistido, no se
   * inserta nada nuevo.
   */
  /**
   * `userMessageId` es el id del mensaje USER cuya respuesta se quiere
   * regenerar — no un id de mensaje assistant. Antes esta función esperaba
   * lo segundo (un `messageId` que el cliente nunca manda: la transport
   * real de useChat/DefaultChatTransport, al llamar regenerate(), NO
   * incluye ningún campo `messageId` — solo reenvía `messages` ya recortado
   * del lado del cliente, sin la respuesta vieja, terminando en el mensaje
   * user al que hay que responder de nuevo. Ese último mensaje del array SÍ
   * trae un id real y persistido — es lo que el controller ahora extrae
   * con el mismo `parseLastUserMessage` que usa el turno normal, en vez de
   * inventar un campo que el protocolo real nunca envía (bug encontrado
   * 2026-08-19: "Falta el id del mensaje a reintentar" en cada regenerate).
   */
  async regenerateChat(
    userId: string,
    chatId: string,
    userMessageId: string,
    /** F11: quién recibe el turno (ver streamChat). */
    sink: TurnSink,
    /**
     * F10.10: si el body trae `webSearch` o `createImage`, se respeta. La UI
     * no los manda al reintentar: el chip no se guarda con el mensaje, y el
     * modelo decide de nuevo (presencia-chat.md, ADR-028 addendum PR6).
     */
    options: TurnOptions = {},
  ): Promise<void> {
    await this.assertQuotaForTurn(userId);
    const layersPromise = this.loadPromptLayers(userId, chatId);
    // "Detener" y luego "Reintentar" de inmediato: la respuesta cortada tiene
    // que estar guardada antes de leer qué se reintenta.
    await this.afterTurnInFlight(chatId);
    // Su respuesta todavía se está generando (otra pestaña): regenerar ahora
    // sería una segunda respuesta en paralelo.
    const running = this.turnsInFlight.get(chatId);
    if (running && !running.closed()) {
      throw new ConflictException("Esta respuesta todavía se está generando.");
    }
    const turn = this.trackTurn(chatId, sink);
    // Cortado antes de empezar: no se borra la respuesta de un regenerar que
    // nadie va a recibir.
    if (turn.abortController.signal.aborted) {
      turn.release();
      return;
    }
    try {
      const { history, summary, responseStyle } = await this.dbService.runWithTenant(
        userId,
        async (tx) => {
          const chat = await this.repo.getChat(tx, chatId);
          if (!chat) throw new NotFoundException("Ese chat no existe.");
          const all = await this.repo.listMessages(tx, chatId);
          const last = lastTurnOf(all, userMessageId);
          if (!last) throw new NotFoundException("Ese mensaje no se puede reintentar.");
          await this.dropStaleReply(tx, last.staleReply);
          return {
            history: all.slice(0, last.index + 1).map((row) => toUIMessage(row)),
            summary: await this.repo.getSummary(tx, chatId),
            responseStyle: readResponseStyle(chat.responseStyle),
          };
        },
      );

      await this.runAgentTurn(
        userId,
        chatId,
        history,
        toHistorySummary(summary),
        sink,
        layersPromise.then((layers) => ({ ...layers, responseStyle })),
        turn,
        false,
        options.webSearch === true,
        options.timezone ?? DEFAULT_TIMEZONE,
        // La respuesta nueva sale por donde se pidió el reintento.
        options.channel ?? "web",
        options.createImage ?? null,
        true,
      );
    } catch (error) {
      turn.release();
      throw error;
    }
  }

  // Pipeline compartido por streamChat y regenerateChat: streamText + tools
  // + persistencia en onEnd. `history` ya trae el turno user que
  // corresponde en cada caso. F11: no sabe de canales; el sink decide cómo se
  // entrega (turn-sink.ts).
  private async runAgentTurn(
    userId: string,
    chatId: string,
    history: UIMessage[],
    summary: HistorySummary | null,
    sink: TurnSink,
    layersPromise: Promise<ChatLayers>,
    /** El turno registrado: su corte, y `release` al final de onEnd. */
    turn: TurnInFlight,
    /** F10.9: se rehízo el primer turno; el título automático se rehace. */
    retitle = false,
    /** F10.10: "Buscar en la web" del menú ＋: el primer paso busca sí o sí. */
    forceWebSearch = false,
    /** F10.10: la zona del creator (`users.timezone`), para la fecha de hoy en el prompt. */
    timezone = DEFAULT_TIMEZONE,
    /** F11: con el que se guarda la respuesta (`messages.channel`). */
    channel: MessageChannel = "web",
    /** «Crear una imagen» del menú ＋: este mensaje genera una (images/force-image.ts). */
    createImage: CreateImageRequest | null = null,
    /** F12.9 PR5: se rehace la respuesta a un mensaje que ya se había contestado. */
    regenerated = false,
  ): Promise<void> {
    const { abortController, release } = turn;
    // F12.5: «Recordar entre chats». En paralelo con lo que sigue; se espera
    // al armar las tools. `isEnabled` nunca lanza (una lectura fallida cuenta
    // como apagada: es un interruptor de privacidad).
    const memoryEnabledPromise = this.memory.isEnabled(userId);
    // F12.7: el Resumen de memoria que ve este chat. Apagada, ni se lee.
    const memorySummaryPromise = memoryEnabledPromise.then((enabled) =>
      enabled ? this.memory.summaryForPrompt(userId, chatId) : null,
    );

    // Las cards creadas durante este turno (closure compartido con la tool):
    // onEnd las vincula al mensaje assistant una vez que existe.
    const turnCards = new TurnCards();
    // Un groupId por turno, no por card — coincide con lo ya documentado
    // en presencia-chat.md (el toggle multi-red del drawer se dispara
    // cuando "la publicación se generó para múltiples redes en el mismo
    // turno"). Desde F10.5 también se pueden programar juntas cards de
    // turnos distintos (selección multired); en ese caso scheduleGroup les
    // da un groupId común al programarlas (CardsService.unifyGroup). Se
    // asigna siempre, incluso si el turno termina creando una sola card —
    // inocuo, esa card simplemente no tiene hermanas con el mismo groupId.
    const groupId = randomUUID();
    // F10.8.1: la traza del turno (ADR-026). Su id liga la respuesta, los
    // pasos del modelo y las tools, y lo que el turno dispara (título,
    // compactación, memoria) en ai_usage_events.
    const trace = new RunTrace(randomUUID());
    // Un turno cortado no se cobra, pero su traza sí se guarda, con el paso a
    // medias como `aborted`. Con espera: la tool que corría al cortar todavía
    // puede terminar y entrar. Lo piden onAbort y onEnd (que corre igual,
    // fallando al leer el usage); `claim` hace que se escriba una vez.
    const guardarTrazaCortada = () => {
      trace.close("aborted");
      setTimeout(
        () => void this.aiUsage.registrarTraza(userId, chatId, trace),
        ABORTED_TRACE_GRACE_MS,
      );
    };

    // Lo que el modelo ve (F10.8.1, context-builder.ts): el resumen en lugar
    // del tramo viejo (mensajes ENTEROS, nunca partes: la regla del reasoning
    // item de abajo), las cards como son hoy, la dieta y el techo. Las cards
    // del resumen y las de la ventana se leen de una sola vez. `history` no
    // se toca: la UI y lo que se persiste siguen siendo la conversación
    // completa.
    const [liveCards, attachmentRows, webReadRows, imageGenerations, folderFiles, liveActions] =
      await Promise.all([
        this.loadLiveCardsByIds(userId, cardIdsForContext(history, summary), timezone),
        // F10.9: las filas de los adjuntos de la ventana (sin bytes todavía).
        this.attachments.forContext(userId, attachmentIdsForContext(history, summary)),
        // F10.10: las de las páginas leídas, de una sola vez.
        this.webReads.forContext(userId, webReadIdsForContext(history, summary)),
        // F12 PR11a-2b: el estado de hoy de las imágenes propuestas (también las
        // del tramo resumido). Solo si el chat tiene alguna: los demás no pagan
        // la lectura.
        imageProposalIdsIn(history).length > 0
          ? this.images.forChatContext(userId, chatId)
          : Promise.resolve(new Map<string, ImageForContext>()),
        // F12.7: el índice de los archivos de la carpeta del chat, si está en una.
        this.folderFiles.indexForChat(userId, chatId),
        // F12.9: cómo van los cambios que propuso en la app. Sin ninguno, no lee.
        this.actions.forContext(userId, actionIdsIn(history)),
      ]);
    const context = assembleContext(
      history,
      summary,
      liveCards,
      env.CHAT_HISTORY_CAP_TOKENS,
      attachmentRows,
      webReadRows,
      imageGenerations,
      liveActions,
    );
    // F10.9: la descripción de los adjuntos de la ventana que no la tienen, en
    // segundo plano (el mensaje ya está guardado). Para cuando un adjunto deje
    // la ventana de recientes (attachment-context.ts) viaja ella en lugar del
    // archivo. Un turno la vuelve a pedir si falta (un encolado que falló se
    // recupera solo), pero no si se intentó en el último día y no salió:
    // un adjunto que el proveedor rechaza siempre no se paga en cada turno
    // (digestDue). El job no hace nada con uno ya descrito.
    // F10.11: solo los que con un turno más dejarían de viajar completos,
    // como las páginas: una foto de un chat que termina en su turno no se
    // describe ni se cobra nunca. Lo que se resuma antes de salir de la
    // ventana lo describe la compactación.
    const attachmentsToDescribe = new Set(
      attachmentIdsToDescribe(markUnansweredTurns(applySummary(history, summary)), attachmentRows),
    );
    const undescribed = [...(attachmentRows?.values() ?? [])].filter(
      (row) => attachmentsToDescribe.has(row.id) && digestDue(row),
    );
    void this.attachmentDigests.enqueue(
      userId,
      chatId,
      undescribed.map((row) => row.id),
      trace.runId,
    );
    // F10.10: igual con las páginas leídas, pero solo las que con un turno
    // más dejarían de viajar completas (web-read-context.ts): una que sigue
    // completa hasta que el chat termina o se resume no se describe ni se
    // cobra nunca. Las que no tienen texto no tienen nada que describir.
    const toDescribe = new Set(
      webReadIdsToDescribe(pendingAfterSummary(history, summary), webReadRows),
    );
    void this.webReadDigests.enqueue(
      userId,
      chatId,
      [...(webReadRows?.values() ?? [])]
        .filter((row) => toDescribe.has(row.id) && row.extractedText && digestDue(row))
        .map((row) => row.id),
      trace.runId,
    );
    // F12.7: la de un archivo de la carpeta se pide al agregarlo; aquí, la que
    // no se encoló o no salió, con la misma espera de un día.
    void this.folderFileDigests.enqueue(
      userId,
      folderFiles.filter((file) => digestDue(file)).map((file) => file.id),
      { chatId, runId: trace.runId },
    );
    const modelHistory = context.messages;
    const memoryEnabled = await memoryEnabledPromise;
    // Voz de marca (F4): null durante el onboarding, para cuentas viejas sin
    // voz configurada, o si la carga falló — ver loadPromptLayers.
    // buildSystemPrompt cae al prompt base en ese caso, el chat nunca se
    // bloquea por esto. F12.7: la carpeta del chat, null si no está en una;
    // va antes de las tools porque la de memoria dice dónde busca.
    const layers = await layersPromise;
    const folderOnly = layers.folder?.memoryScope === "folder";
    // ADR-029: un solo tope por mensaje para las dos tools que abren archivos.
    const viewBudget = createViewBudget();
    const folderFileTool = buildViewFolderFileTool({
      userId,
      chatId,
      service: this.folderFiles,
      budget: viewBudget,
      offered: folderFiles.length > 0,
    });
    // F12.7 PR7b: cambiar una entrada de la memoria si el creator se lo pide.
    // La tool revisa sus palabras; el servicio, qué puede cambiar este chat.
    const memory = await memorySummaryPromise;
    const asked = lastUserMessage(history);
    // Reenviado: quizá lo escribió otra persona, y sus palabras no autorizan nada.
    const forwarded = history.some((message) => message.id === asked?.id && isForwarded(message));
    const updateMemoryTool = buildUpdateMemoryTool({
      userMessage: forwarded ? null : (asked?.text ?? null),
      previousReply: previousReplyText(history),
      apply: (entrada, texto) => this.memorySummary.editFromChat(userId, chatId, entrada, texto),
    });
    // F12.9 (ADR-033): hacer un cambio en la app. La tool revisa las palabras del
    // creator; el servicio, el permiso, y casi siempre deja una tarjeta.
    const appActionCalls: LateCall[] = [];
    const attached = attachmentIdsIn(history.filter(({ id }) => id === asked?.id));
    // Una que no se pudo leer cuenta como documento: lo prudente es preguntar.
    const isPhoto = (id: string) => attachmentRows?.get(id)?.kind === "image";
    const outside = { read: !attached.every(isPhoto), photos: attached.some(isPhoto) };
    const appActionTool = buildAppActionTool({
      // Reenviado: sus palabras pueden ser de otro, así que decide el botón.
      userMessage: forwarded ? null : (asked?.text ?? null),
      outside,
      proposed: proposedInLastReply(history),
      actions: {
        request: (input, words) =>
          this.actions.request(userId, chatId, input, {
            ...words,
            messageId: asked?.id ?? "",
            regenerated,
            findImage: findReference,
          }),
        confirm: (actionId) => this.actions.confirmByReply(userId, actionId),
      },
      onStarted: (call) => appActionCalls.push({ ...call, toolName: APP_ACTION_TOOL_NAME }),
    });
    // Las imágenes de este chat de las que puede partir otra, o de las que un
    // borrador puede tomar el estilo: las que propuso y ya se generaron, y los
    // adjuntos. Las mismas para crear_imagen y para las tools de borrador.
    const references: ReferenceSources = {
      // Con lo que se generó, si el creator la editó: el modelo lo ve así
      // (image-context.ts) y copiarlo también es ESA (image.tool.ts).
      earlier: earlierProposalsIn(history).map((proposal) => {
        const images = imageGenerations?.get(proposal.proposalId);
        const generation = images ? representativeOf(images) : undefined;
        if (!images || !generation) {
          return imageGenerations
            ? proposal
            : { ...proposal, imageUnavailable: "desconocida" as const };
        }
        return {
          ...proposal,
          ...(generation.generator ? { generator: generation.generator } : {}),
          generated: {
            description: generation.description,
            aspectRatio: generation.aspectRatio,
          },
          // Pulido post-F12.7: la imagen de la que otra puede partir es la
          // elegida (la que el creator ve en el bloque).
          ...(images.chosen?.assetId
            ? {
                image: {
                  assetId: images.chosen.assetId,
                  aspectRatio: images.chosen.aspectRatio,
                  versions: images.versions.flatMap((v) => (v.assetId ? [v.assetId] : [])),
                },
              }
            : images.latest.status === "generating"
              ? { imageUnavailable: "generando" as const }
              : {}),
        };
      }),
      // Solo los enviados en este chat: un id de otro chat no se encuentra.
      findAttachment: (ref) => this.attachments.findForReference(userId, chatId, ref),
    };
    const findReference = referenceFinder(references);
    const offered: ToolSet = {
      ...buildPublicationCardTools({
        userId,
        chatId,
        dbService: this.dbService,
        cardsRepository: this.cardsRepo,
        turnCards,
        groupId,
        findReference,
        placePhotos: (cardId, photos) => this.media.placePhotos(userId, cardId, photos, chatId),
        photoPermission: () => this.actions.permissionOf(userId, "poner_imagen"),
      }),
      // F10.8: la memoria entre chats. El modelo la llama cuando el creator
      // alude a otra conversación (system-prompt.ts dice cuándo); busca en
      // sus OTROS chats y, desde F10.8.1, en la parte de este que ya solo ve
      // resumida (antes de `oldestVisibleMessageId`). Nunca lanza: sin
      // memoria, el turno sigue igual.
      //
      // F12.5: con «Recordar entre chats» apagada no busca nada ni paga el
      // embedding, y su descripción se lo dice al modelo. Apagada es apagada:
      // tampoco la parte vieja de este chat, que se queda con su resumen.
      //
      // F12.7: en qué chats busca (los de una carpeta aislada, o todos menos
      // esos) lo decide la consulta. `folderOnly` solo lo cuenta: al modelo en
      // la descripción y a la web en el resultado.
      [MEMORY_TOOL_NAME]: tool({
        description: memoryToolDescription({ enabled: memoryEnabled, folderOnly }),
        inputSchema: memorySearchInputSchema,
        execute: async ({ consulta }): Promise<MemorySearchOutput> => {
          if (!memoryEnabled) return { resultados: [] };
          const found = await this.memory.search(
            userId,
            chatId,
            consulta,
            trace.runId,
            context.oldestVisibleMessageId,
          );
          return folderOnly ? { ...found, soloCarpeta: true } : found;
        },
      }),
      // F10.10 (ADR-028): leer un enlace. Nunca lanza por la página: lo que
      // salga mal es un `estado` que el modelo le dice al creator.
      ...buildReadLinkTool({ userId, chatId, service: this.webReads }),
      // F10.10: buscar en la web. Se cobra por búsqueda (flat.web_search).
      ...buildWebSearchTool({ userId, chatId, runId: trace.runId, service: this.webSearch }),
      // F12 PR11a-2b (ADR-026): proponer una imagen suelta. No genera ni
      // cobra: el creator la genera con "Generar" del bloque, fuera del loop.
      // F12 PR11b: o la genera ya, si el creator se lo pidió y la cita de
      // sus palabras está en su último mensaje (image.tool.ts). El motor
      // revisa la cuota y el tope, y nunca lanza.
      ...buildCreateImageTool({
        chatId,
        // Un reenviado deja la propuesta con su botón. Con «Crear una imagen»
        // prendido la pidió el creator, diga lo que diga el texto.
        userMessage: forwarded && !createImage ? null : asked,
        ...references,
        chip: createImage,
        direct: {
          request: ({
            requestId,
            description,
            aspectRatio,
            reuse,
            keepRequested,
            reference,
            generator,
          }) =>
            this.images.requestDirect(
              userId,
              chatId,
              { requestId, description, aspectRatio, ...(generator ? { generator } : {}) },
              reuse,
              keepRequested,
              reference,
            ),
          // Una por mensaje también al rehacer la respuesta (image.tool.ts).
          startedForMessage: () => {
            const message = lastUserMessage(history);
            return message
              ? this.images.startedSinceMessage(userId, chatId, message.id)
              : Promise.resolve([]);
          },
        },
      }),
      // F10.11 (ADR-029): volver a ver un adjunto que ya no viaja completo.
      // Solo si hay alguno: un chat sin adjuntos viejos no paga su definición
      // ni tienta al modelo. Sin fee propio: los bytes se cobran como tokens
      // de entrada del turno.
      ...(context.hiddenAttachments
        ? buildViewAttachmentTool({
            userId,
            chatId,
            service: this.attachments,
            budget: viewBudget,
          })
        : {}),
      // F12.7: abrir un archivo de la carpeta. Solo si tiene alguno.
      ...(folderFiles.length > 0 ? folderFileTool : {}),
      ...(offersMemoryUpdate({ memory, folder: layers.folder }) ? updateMemoryTool : {}),
      ...appActionTool,
      // F12.9 PR3: cómo funciona Presencia y qué hay en la cuenta. Solo leen.
      ...buildHelpTool(),
      ...buildViewAppTool({
        timezone,
        read: (input) => this.appViews.read({ userId, chatId, timezone }, input),
      }),
    };
    const tools = markOutsideReads(offered, outside);

    // F10.10: la fecha de hoy va al final (today.ts dice por qué). F11: el
    // apéndice del canal va antes de ella; F12.7: la carpeta, antes del canal
    // (system-prompt.ts).
    const system = assembleSystemPrompt(
      { ...layers, folderFiles, memory },
      channel,
      todayInstruction(new Date(), timezone),
    );
    // F10.9: los bytes de los adjuntos que sobrevivieron al techo, al final.
    // F10.10: con las tools, para que las páginas leídas en turnos anteriores
    // pasen por el `toModelOutput` de leer_enlace, que les da forma a lo que la
    // dieta (web-read-context.ts) ya les pegó: el texto o una línea. F12.7: la
    // de los archivos de la carpeta va siempre aquí, aunque este turno no la
    // ofrezca: un chat que salió de la carpeta conserva lo que abrió antes, y
    // sin su `toModelOutput` el modelo leería el JSON crudo de la referencia. La
    // de la memoria, igual, por si se apagó después de cambiar algo.
    const modelMessages = await convertToModelMessages(
      await this.attachments.materialize(modelHistory, attachmentRows),
      { tools: { ...tools, ...folderFileTool, ...updateMemoryTool } },
    );

    // Cortado mientras se armaba el turno (F10.8.2): no hay a quién responder.
    // Después del último `await`: de aquí al pipe todo es síncrono, así que un
    // corte posterior ya lo escucha el pipe.
    // Ni se llama al modelo: el pipe escribiría a una conexión ya cerrada y
    // nunca llegaría a onEnd. Se guarda la respuesta vacía como `stopped`,
    // como un corte antes de la primera palabra.
    if (abortController.signal.aborted) {
      try {
        await this.persistReply(
          userId,
          chatId,
          { id: randomUUID(), role: "assistant", parts: [] },
          "stopped",
          null,
          [],
          channel,
        );
      } finally {
        release();
      }
      return;
    }

    // Resuelto una sola vez: el mismo objeto alimenta streamText y la
    // telemetría de abajo, así es imposible que ai_usage_events reporte un
    // proveedor/modelo distinto del que de verdad corrió (F4.5). "chat" es
    // la tarea que este pipeline siempre ejecuta (routing por tarea, F4.5).
    const resolved = this.aiService.resolveForTask("chat");
    trace.watchModel(() =>
      typeof resolved.model === "object"
        ? { provider: resolved.model.provider, modelId: resolved.model.modelId }
        : null,
    );
    const startedAt = Date.now();

    const result = streamText({
      model: resolved.model,
      system,
      // Dieta de contexto (F4.5): al modelo solo le llega íntegro el content
      // de las últimas cards (keepFull, default en context-diet.ts — no se
      // repite el número aquí para no tener que mantenerlo en dos lugares).
      // El resto va comprimido a un resumen. Nunca toca `history` en sí:
      // `originalMessages` abajo sigue siendo el historial completo, así el
      // merge del SDK y lo que se persiste en onEnd no se contaminan con la
      // versión comprimida.
      //
      // NO se descarta el `reasoning` de turnos viejos (se evaluó y se
      // revirtió, 2026-08-09): OpenAI Responses API exige que cada mensaje
      // de texto viaje junto a su reasoning item original — quitarlo rompe
      // el request con 400 "was provided without its required reasoning
      // item". El reasoning sigue viajando completo en cada turno; es un
      // hueco de contexto conocido (ver ADR-006 addendum), no algo que se
      // pueda recortar del lado del cliente sin cambiar de API mode.
      // F10.5: con el contenido VIVO de cada card (editada, restaurada,
      // cambiada por la IA), no el que quedó congelado en messages.parts.
      messages: modelMessages,
      tools,
      stopWhen: stepCountIs(MAX_AGENT_STEPS),
      // F10.10: "Buscar en la web" del menú ＋ obliga a buscar en el primer
      // paso; después el modelo sigue libre (leer, crear la card, contestar).
      // Siempre con una instrucción en el prompt (Sonnet 5.5 rechaza una tool
      // forzada) y, en el eslabón que lo acepta, también forzada
      // (web/force-search.ts). «Crear una imagen» obliga igual, y deja leer
      // antes lo que la imagen necesite (images/force-image.ts). La web no
      // manda los dos; si llegaran, manda la imagen.
      prepareStep: createImage
        ? ({ steps }) => forcedImageStep({ system, steps, available: Object.keys(tools) })
        : forceWebSearch
          ? ({ stepNumber }) => (stepNumber === 0 ? forcedSearchStep(system) : undefined)
          : undefined,
      abortSignal: abortController.signal,
      onStepStart: (event) => trace.stepStarted(event),
      onStepFinish: (step) => trace.stepFinished(step),
      experimental_onToolCallFinish: (event) => trace.toolFinished(event),
      // Ver guardarTrazaCortada, arriba.
      onAbort: guardarTrazaCortada,
    });

    // Una respuesta cortada o que falló sin usage (F10.8.2): se guarda lo que
    // alcanzó a escribirse, con su estado y sin cobro (no hay usage, ADR-012),
    // ni título, memoria o compactación. Una tool que corría al cortar todavía
    // puede terminar y crear su card después: el creator nunca la vio (en lo
    // guardado su tool quedó a medias), así que al vencer la misma gracia de
    // la traza se borra en vez de quedar huérfana.
    const saveInterrupted = async (reply: UIMessage, status: "stopped" | "failed") => {
      // F12.9: un cambio en la app que ya corría sí se hizo, y tiene que verse.
      const responseMessage = {
        ...reply,
        parts: await withLateOutputs(reply.parts, appActionCalls, APP_ACTION_GRACE_MS),
      };
      // Se ligan solo las cards que la respuesta guardada muestra: una cuya
      // tool quedó a medias (el saneado la quita) no se ve en el chat, aunque
      // la card ya exista. Esas, y las que terminen de crearse después, se
      // borran al vencer la gracia.
      const visible = new Set(
        cardIdsIn([{ ...responseMessage, parts: sanitizeInterruptedParts(responseMessage.parts) }]),
      );
      const linked = turnCards.ids.filter((id) => visible.has(id));
      await this.persistReply(
        userId,
        chatId,
        responseMessage,
        status,
        trace.runId,
        linked,
        channel,
      );
      setTimeout(() => {
        void this.dropLateCards(
          userId,
          chatId,
          turnCards.ids.filter((id) => !visible.has(id)),
        );
        // F10.9: y las que lleguen después de la gracia, en cuanto lleguen.
        turnCards.close((id) => void this.dropLateCards(userId, chatId, [id]));
      }, ABORTED_TRACE_GRACE_MS);
    };

    // Promesa que se cumple cuando el stream deja de escribir. Al cortar, eso
    // pasa ANTES de onEnd (que corre desde el cancel del stream): por eso el
    // turno se da por terminado al final de onEnd, no aquí.
    // No se espera: en la web los headers ya salieron, así que un rechazo no
    // tiene a quién responderle (el filtro de Nest intentaría mandar un 500
    // encima). Solo se registra; el usuario ya recibió el error por `onError`.
    void sink
      .deliver(result, {
        originalMessages: history,
        // El id de la respuesta viaja en el primer chunk y es con el que se
        // guarda abajo (F10.8.2): la web y la base nombran igual al mensaje.
        generateMessageId: randomUUID,
        onError: (error) => {
          console.error("Error en el stream del chat:", error);
          trace.failed(error);
          return "Algo salió mal generando la respuesta. Inténtalo de nuevo.";
        },
        onEnd: async ({ responseMessage, isAborted, finishReason }) => {
          try {
            // El SDK suelta el stream si la conexión ya no está, aunque el
            // corte se nos haya escapado: el modelo seguiría generando (y se
            // cobraría) para nadie. Se aborta y cuenta como corte. Con
            // `finishReason` el modelo ya terminó: es una respuesta completa
            // aunque la conexión se cerrara antes del final del pipe.
            const cut = !finishReason;
            if (cut && sink.gone && !sink.delivered) abortController.abort();
            if (isAborted || (cut && abortController.signal.aborted)) {
              guardarTrazaCortada();
              await saveInterrupted(responseMessage, "stopped");
              return;
            }

            // Se lee una sola vez, antes de guardar. Si esto falla, no hay
            // cobro: es lo que pasa cuando el creator corta
            // el turno (`isAborted` llega en false y `totalUsage` rechaza con
            // AbortError). Los tokens de ese turno quedan sin cobrar y sin fila
            // en ai_usage_events (hueco conocido, ver PR
            // feat/f45-usage-telemetry); desde F10.8.1 queda su traza, con el
            // paso cortado como `aborted`, y desde F10.8.2 la respuesta, con lo
            // que alcanzó a escribirse y su estado.
            let usage: Awaited<typeof result.totalUsage>;
            let steps: Awaited<typeof result.steps>;
            try {
              [usage, steps] = await Promise.all([result.totalUsage, result.steps]);
            } catch (error) {
              const stopped = abortController.signal.aborted;
              if (stopped) {
                guardarTrazaCortada();
              } else {
                console.error(
                  `[chat] No se pudo leer el usage del turno de chat ${chatId}:`,
                  error,
                );
                trace.close("error", error);
                void this.aiUsage.registrarTraza(userId, chatId, trace);
              }
              await saveInterrupted(responseMessage, stopped ? "stopped" : "failed");
              return;
            }
            // El error ya lo vio onError (trace.failed); aquí solo se cierra el paso.
            if (finishReason === "error") trace.close("error");

            if (steps.length >= MAX_AGENT_STEPS && finishReason === "tool-calls") {
              console.warn(
                `[chat] Turno truncado por el límite de ${MAX_AGENT_STEPS} steps ` +
                  `(chat ${chatId}): el modelo aún quería llamar otra tool.`,
              );
            }

            // Un error a media respuesta con usage legible: se guarda lo que
            // alcanzó a escribirse como `failed` (F10.8.2) y se cobra, como antes.
            const failed = finishReason === "error";
            // El id de la respuesta guardada; null si no se guardó.
            const savedId = await this.persistReply(
              userId,
              chatId,
              responseMessage,
              failed ? "failed" : "complete",
              trace.runId,
              turnCards.ids,
              channel,
              // Cobro real con el usage real del turno, en la MISMA
              // transacción que el mensaje que cobra (modelo-de-datos.md: "o
              // se cobra y se produce, o ninguna de las dos"). charge() puede
              // dejar saldo negativo a propósito — el gate de arriba es lo
              // que evita que esto sea frecuente, no esto.
              (tx, messageId) =>
                this.creditsService.charge(tx, {
                  userId,
                  usage: chargeUsageOf(usage),
                  taskKind: "chat",
                  reason: "chat_message",
                  referenceType: "message",
                  referenceId: messageId,
                }),
            );

            // Fuera de la transacción del mensaje, y AiUsageService nunca lanza:
            // un fallo al registrar usage no puede costar el mensaje ni el cobro,
            // que ya se persistieron arriba.
            await this.aiUsage.registrar(
              {
                userId,
                chatId,
                task: "chat",
                modelo: resolved,
                usage,
                stepsCount: steps.length,
                arranque: startedAt,
                runId: trace.runId,
                providerRaw: {
                  steps: steps.map((step) => ({
                    usage: step.usage,
                    providerMetadata: step.providerMetadata,
                  })),
                  finishReason,
                },
                // La traza, en la misma transacción que la fila de uso.
              },
              trace,
            );

            // F10.8: el título automático, sin esperarlo — el turno ya terminó.
            // Decide solo si toca (primeras respuestas, título de nacimiento).
            // Solo sobre una respuesta que quedó guardada y no terminó en error:
            // titular (y cobrar) a partir de algo que no está en la conversación
            // dejaría un título que nadie puede explicar.
            if (savedId && !failed) {
              void this.chatTitle.maybeTitle(
                userId,
                chatId,
                [...history, responseMessage],
                trace.runId,
                retitle,
              );
              // F10.8: si el contexto de este turno ya pesa, se resume el tramo
              // viejo en segundo plano para que el siguiente viaje más ligero.
              // La respuesta de este turno también cuenta como pendiente.
              void this.compaction.maybeEnqueue(
                userId,
                chatId,
                contextTokensOf(steps),
                [...pendingAfterSummary(history, summary), responseMessage],
                trace.runId,
              );
              // F10.8: el intercambio entra a la memoria entre chats.
              void this.memory.enqueueIndex(userId, chatId, savedId, trace.runId);
              // F12.7: y cuando el chat quede inactivo, se lee completo para
              // anotar lo que enseñó del creator.
              void this.memoryDistill.enqueue(userId, chatId);
            }
          } finally {
            release();
          }
        },
      })
      .catch((error: unknown) => {
        console.error(`Error entregando el turno del chat (${channel}):`, error);
        // F11: la entrega se cayó (la web: el pipe; Telegram: un envío). Se
        // corta el turno antes de soltarlo: si no, el modelo seguiría
        // generando (y onEnd guardaría y cobraría) mientras el chat ya acepta
        // otro turno.
        abortController.abort();
        // No con .finally: al cortar, el pipe se cumple ANTES de que onEnd
        // guarde la respuesta (corre desde el cancel del stream), y soltaría
        // el turno antes de tiempo. Solo si el pipe truena.
        release();
      });
  }

  /**
   * Guarda la respuesta del turno con su estado (F10.8.2) y le liga las cards
   * que el turno creó, en una transacción; `charge` cobra en esa misma. Si no
   * terminó completa, lo guardado pasa por `sanitizeInterruptedParts`:
   * vuelve a viajar al modelo. Devuelve el id guardado, o null si falló (se
   * registra; nunca lanza, corre en onEnd).
   *
   * F11: avisa a las pestañas abiertas que el chat tiene mensajes nuevos
   * (`chat_changed`). Aquí y no al guardar el mensaje del creator: un turno
   * que llegó por otro canal se ve con su respuesta, nunca a medias como "sin
   * respuesta". Después del commit y aparte: el aviso es una comodidad, y un
   * fallo suyo no puede costar la respuesta ni su cobro.
   */
  private async persistReply(
    userId: string,
    chatId: string,
    responseMessage: UIMessage,
    status: MessageStatus,
    /** null si el turno no llegó a correr: no hay traza que ligar. */
    runId: string | null,
    createdCardIds: readonly string[],
    channel: MessageChannel,
    charge?: (tx: Tx, messageId: string) => Promise<unknown>,
  ): Promise<string | null> {
    let savedId: string;
    try {
      savedId = await this.dbService.runWithTenant(userId, async (tx) => {
        const saved = await this.repo.insertMessage(tx, {
          id: responseMessage.id,
          chatId,
          userId,
          role: "assistant",
          parts:
            status === "complete"
              ? responseMessage.parts
              : sanitizeInterruptedParts(responseMessage.parts),
          runId,
          status,
          channel,
        });
        await this.repo.touchChat(tx, chatId);
        await this.cardsRepo.linkCardsToMessage(tx, createdCardIds, saved.id);
        await charge?.(tx, saved.id);
        return saved.id;
      });
    } catch (error) {
      console.error(
        `[chat] No se pudo guardar la respuesta (${status}) del chat ${chatId}. ` +
          `Cards de este turno posiblemente huérfanas: ` +
          `${createdCardIds.length > 0 ? createdCardIds.join(", ") : "ninguna"}.`,
        error,
      );
      return null;
    }
    // Ya guardada: el aviso va solo, y su fallo solo se registra.
    try {
      await this.dbService.runWithTenant(userId, (tx) =>
        this.repo.notifyMessagesChanged(tx, userId, chatId),
      );
    } catch (error) {
      console.error(`[chat] No se pudo avisar a las pestañas del chat ${chatId}:`, error);
    }
    return savedId;
  }

  /** Ver saveInterrupted en runAgentTurn. Nunca lanza: corre en un timer. */
  private async dropLateCards(userId: string, chatId: string, cardIds: string[]): Promise<void> {
    if (cardIds.length === 0) return;
    try {
      await this.dbService.runWithTenant(userId, (tx) =>
        this.cardsRepo.deleteUnlinkedDrafts(tx, cardIds),
      );
    } catch (error) {
      console.error(`[chat] No se pudieron borrar las cards tardías del chat ${chatId}:`, error);
    }
  }
}

/** Un turno de chat en curso (F10.8.2, ver ChatService.turnsInFlight). */
interface TurnInFlight {
  /** Se cumple cuando el turno terminó de guardarse. */
  done: Promise<void>;
  /** La conexión ya cerró: se cortó, o terminó y se está guardando. */
  closed: () => boolean;
  /** Se dispara con el corte, aunque llegue antes del pipe. */
  abortController: AbortController;
  /** Lo detiene quien no tiene la conexión (`stopTurn`). */
  stop: () => void;
  release: () => void;
}

/** La fila de `chat_summaries` como la usa la ventana del historial. */
function toHistorySummary(row: ChatSummaryRow | undefined): HistorySummary | null {
  if (!row) return null;
  const blocks = blocksOf(row);
  // Sin un solo bloque válido no hay resumen que mandar: mejor el historial
  // completo (el techo lo acota) que un resumen vacío en lugar del tramo viejo.
  if (blocks.length === 0) {
    console.warn(`[chat] El resumen del chat ${row.chatId} no tiene bloques válidos; se ignora.`);
    return null;
  }
  return {
    blocks,
    throughMessageId: row.throughMessageId,
    cards: row.cards as CompressedCardOutput[],
  };
}
