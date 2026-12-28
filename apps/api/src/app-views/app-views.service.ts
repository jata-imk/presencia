import { Inject, Injectable } from "@nestjs/common";
import type { AppView, PeriodoAnaliticas, SocialNetwork, ViewAppInput } from "@presencia/shared";
import { AnaliticasService } from "../analiticas/analiticas.service.js";
import { CardsService } from "../cards/cards.service.js";
import { ChannelsService } from "../channels/channels.service.js";
import { toChatSummary } from "../chat/chat-summary.js";
import { ChatRepository } from "../chat/chat.repository.js";
import { CreditsService } from "../credits/credits.service.js";
import { DbService } from "../db/db.service.js";
import { FoldersService } from "../folders/folders.service.js";
import { RitmoService } from "../ritmo/ritmo.service.js";
import { TelegramLinksService } from "../telegram/telegram-links.service.js";
import {
  FAILED_DAYS_BACK,
  SCHEDULED_DAYS_AHEAD,
  accountText,
  chatsText,
  draftsText,
  resultsText,
  rhythmText,
  scheduledText,
  type FolderNames,
} from "./view-texts.js";

// Lo que el asistente ve de la cuenta (F12.9 PR3, ADR-033). Cada vista llama a los
// mismos servicios que su pantalla (regla dura #5): mismo RLS, mismos números. Aquí
// solo se juntan; cómo se dicen, en view-texts.ts.

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ViewContext {
  userId: string;
  /** El chat donde se pregunta. */
  chatId: string;
  timezone: string;
}

@Injectable()
export class AppViewsService {
  constructor(
    @Inject(DbService) private readonly db: DbService,
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(AnaliticasService) private readonly analiticas: AnaliticasService,
    @Inject(RitmoService) private readonly ritmo: RitmoService,
    @Inject(CreditsService) private readonly credits: CreditsService,
    @Inject(ChannelsService) private readonly channels: ChannelsService,
    @Inject(FoldersService) private readonly folders: FoldersService,
    @Inject(TelegramLinksService) private readonly telegram: TelegramLinksService,
    @Inject(ChatRepository) private readonly chats: ChatRepository,
  ) {}

  /** El texto de una vista. Lanza si una lectura falla: la tool lo vuelve `no_disponible`. */
  read(context: ViewContext, { que, red, periodo }: ViewAppInput): Promise<string> {
    const views: Record<AppView, () => Promise<string>> = {
      cuenta: () => this.account(context),
      programadas: () => this.scheduled(context, red),
      borradores: () => this.drafts(context, red),
      resultados: () =>
        this.results(context, Number(periodo ?? "30") as PeriodoAnaliticas, red ?? null),
      ritmo: () => this.rhythm(context, red),
      chats: () => this.chatList(context),
    };
    return views[que]();
  }

  private async account({ userId, timezone }: ViewContext): Promise<string> {
    const [quota, accounts, disconnected, telegram] = await Promise.all([
      this.credits.getQuotaStatusDto(userId),
      this.channels.listAccounts(userId),
      this.channels.listDisconnectedAccounts(userId),
      this.telegram.status(userId, null),
    ]);
    return accountText({ quota, accounts, disconnected, telegram, timezone });
  }

  private async scheduled(
    { userId, timezone }: ViewContext,
    network: SocialNetwork | undefined,
  ): Promise<string> {
    const now = new Date();
    const since = new Date(now.getTime() - FAILED_DAYS_BACK * DAY_MS);
    const [scheduled, folders] = await Promise.all([
      this.cards.listByRange(
        userId,
        since,
        new Date(now.getTime() + SCHEDULED_DAYS_AHEAD * DAY_MS),
        { status: ["scheduled"], ...(network ? { network: [network] } : {}) },
      ),
      this.folderNames(userId),
    ]);
    // Después y no a la vez: leer el rango confirma con la red lo que quedó pendiente, y
    // de ahí puede salir una que falló.
    const failed = await this.cards.listFailedSince(userId, since, network);
    return scheduledText({ scheduled, failed, folders, network, now, timezone });
  }

  private async drafts(
    { userId }: ViewContext,
    network: SocialNetwork | undefined,
  ): Promise<string> {
    const [drafts, folders] = await Promise.all([
      this.cards.listDrafts(userId),
      this.folderNames(userId),
    ]);
    return draftsText({ drafts, folders, network });
  }

  private async results(
    { userId, timezone }: ViewContext,
    period: PeriodoAnaliticas,
    network: SocialNetwork | null,
  ): Promise<string> {
    const [summary, posts, findings] = await Promise.all([
      this.analiticas.resumen(userId, period, network),
      this.analiticas.publicaciones(userId, period, network),
      this.analiticas.hallazgos(userId, network),
    ]);
    return resultsText({ summary, posts, findings, timezone });
  }

  private async rhythm(
    { userId }: ViewContext,
    network: SocialNetwork | undefined,
  ): Promise<string> {
    const [summary, slots] = await Promise.all([
      this.ritmo.resumen(userId),
      this.ritmo.horariosDeConectadas(userId),
    ]);
    return rhythmText({
      summary,
      slots: slots.filter((slot) => !network || slot.network === network),
      network,
    });
  }

  private async chatList({ userId, chatId, timezone }: ViewContext): Promise<string> {
    const [{ chats, archived }, folders] = await Promise.all([
      this.allChats(userId),
      this.folders.listFolders(userId),
    ]);
    return chatsText({
      chats: chats.map(toChatSummary),
      archived: archived.length,
      folders,
      timezone,
      currentId: chatId,
    });
  }

  private allChats(userId: string) {
    return this.db.runWithTenant(userId, async (tx) => ({
      chats: await this.chats.listChats(tx),
      archived: await this.chats.listArchivedChats(tx),
    }));
  }

  /** La carpeta vive en el chat que creó la publicación, no en ella. */
  private async folderNames(userId: string): Promise<FolderNames> {
    const [{ chats, archived }, folders] = await Promise.all([
      this.allChats(userId),
      this.folders.listFolders(userId),
    ]);
    const names = new Map(folders.map((folder) => [folder.id, folder.name]));
    return new Map(
      [...chats, ...archived].flatMap((chat) => {
        const name = chat.folderId ? names.get(chat.folderId) : undefined;
        return name ? [[chat.id, name] as const] : [];
      }),
    );
  }
}
