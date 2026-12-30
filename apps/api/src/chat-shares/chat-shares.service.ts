import { randomBytes } from "node:crypto";
import type { Readable } from "node:stream";
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  SHARE_TOKEN,
  sharedChatContentSchema,
  sharedFileIdSchema,
  type CardContent,
  type ChatShareDto,
  type ChatSharePreviewDto,
  type SharedChatDto,
} from "@presencia/shared";
import { ASSET_STORAGE, isMissingObject, type AssetStorage } from "../assets/asset-storage.js";
import { AssetsService } from "../assets/assets.service.js";
import { AttachmentsService } from "../attachments/attachments.service.js";
import { CardsRepository } from "../cards/cards.repository.js";
import { ChatRepository } from "../chat/chat.repository.js";
import { DbService } from "../db/db.service.js";
import { ImageGenerationService } from "../images/image-generation.service.js";
import { ChatSharesRepository, type ChatShareLink } from "./chat-shares.repository.js";
import {
  assetIdsToShare,
  buildSharedChat,
  fingerprintOf,
  type SharedCopy,
  type SharedFileRef,
} from "./shared-chat.js";

const toDto = ({ chatId, title, token, updatedAt }: ChatShareLink): ChatShareDto => ({
  chatId,
  title,
  token,
  updatedAt: updatedAt.toISOString(),
});

const CHANGED = "El chat cambió mientras lo revisabas. Revisa cómo quedó antes de compartirlo.";

// Compartir un chat por enlace (F12.9 PR7, ADR-034). Dos mitades que no se
// mezclan: su dueño lee el chat y guarda una copia; quien abre el enlace lee
// solo esa copia, en una transacción que no alcanza nada más.
@Injectable()
export class ChatSharesService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(ChatSharesRepository) private readonly shares: ChatSharesRepository,
    @Inject(ChatRepository) private readonly chats: ChatRepository,
    @Inject(CardsRepository) private readonly cards: CardsRepository,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(AttachmentsService) private readonly attachments: AttachmentsService,
    @Inject(ImageGenerationService) private readonly images: ImageGenerationService,
    @Inject(ASSET_STORAGE) private readonly storage: AssetStorage,
  ) {}

  // ── Su dueño ──────────────────────────────────────────────────────────

  list(userId: string): Promise<ChatShareDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) =>
      (await this.shares.list(tx)).map(toDto),
    );
  }

  async find(userId: string, chatId: string): Promise<ChatShareDto | null> {
    const row = await this.dbService.runWithTenant(userId, (tx) => this.shares.find(tx, chatId));
    return row ? toDto(row) : null;
  }

  async preview(userId: string, chatId: string): Promise<ChatSharePreviewDto> {
    const copy = await this.copyOf(userId, chatId);
    return {
      content: copy.content,
      fileUrls: copy.fileUrls,
      fingerprint: fingerprintOf(copy),
    };
  }

  /** Crea el enlace o lo actualiza, solo con la copia que su dueño acaba de revisar. */
  async share(userId: string, chatId: string, fingerprint: string): Promise<ChatShareDto> {
    const copy = await this.copyOf(userId, chatId);
    if (fingerprintOf(copy) !== fingerprint) throw new ConflictException(CHANGED);
    if (copy.content.messages.length === 0) {
      throw new ConflictException("Este chat todavía no tiene nada que compartir.");
    }
    return this.dbService.runWithTenant(userId, async (tx) => {
      // Con la fila bloqueada: si el chat se está borrando, espera y ya no lo encuentra.
      const chat = await this.chats.getChatForDelete(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      // Las imágenes también: una que se borró después de armar la copia ya no
      // la encontró en `files` para quitarla (`AssetsRepository.deleteByIds`).
      const images = await this.assets.findManyForUse(tx, copy.assetIds);
      if (images.length < copy.assetIds.length) throw new ConflictException(CHANGED);
      const saved = await this.shares.save(tx, {
        chatId,
        userId,
        token: randomBytes(32).toString("base64url"),
        content: copy.content,
        files: copy.files,
      });
      await this.chats.notifyMessagesChanged(tx, userId, chatId);
      return toDto({ chatId, title: chat.title, ...saved });
    });
  }

  /** Repetirlo no falla: lo que importa es que el enlace ya no abra. */
  async stop(userId: string, chatId: string): Promise<void> {
    await this.dbService.runWithTenant(userId, async (tx) => {
      if (await this.shares.remove(tx, chatId)) {
        await this.chats.notifyMessagesChanged(tx, userId, chatId);
      }
    });
  }

  private async copyOf(userId: string, chatId: string): Promise<SharedCopy> {
    const generations = await this.images.forChatContext(userId, chatId);
    // Sin ellas la copia saldría incompleta y sin avisar.
    if (!generations) {
      throw new ServiceUnavailableException("No se pudo leer el chat. Inténtalo de nuevo.");
    }
    const chosenImages = new Map(
      [...generations].flatMap(([requestId, { chosen }]) =>
        chosen?.assetId ? [[requestId, chosen.assetId] as const] : [],
      ),
    );
    return this.dbService.runWithTenant(userId, async (tx) => {
      const chat = await this.chats.getChat(tx, chatId);
      if (!chat) throw new NotFoundException("Ese chat no existe.");
      const messages = await this.chats.listMessages(tx, chatId);
      const cards = new Map(
        (await this.cards.listByChat(tx, chatId)).map(
          ({ id, network, content }) => [id, { network, content: content as CardContent }] as const,
        ),
      );
      const assets = await this.assets.findMany(tx, assetIdsToShare(cards, chosenImages));
      const attachments = await this.attachments.sentInChat(tx, chatId);
      return buildSharedChat({
        title: chat.title,
        messages,
        cards,
        chosenImages,
        assets: new Map(assets.map((asset) => [asset.id, asset])),
        attachments: new Map(attachments.map((file) => [file.id, file])),
      });
    });
  }

  // ── Quien abre el enlace ──────────────────────────────────────────────

  /** Null si el token no existe, no tiene su forma o se dejó de compartir: se contesta igual. */
  async open(token: string): Promise<SharedChatDto | null> {
    if (!SHARE_TOKEN.test(token)) return null;
    const row = await this.dbService.runWithShareToken(token, (tx) =>
      this.shares.findPublic(tx, token),
    );
    if (!row) return null;
    // Otra vez por el schema: una llave de más en la fila tampoco sale.
    const { title, messages } = sharedChatContentSchema.parse(row.content);
    return { title, messages, updatedAt: row.updatedAt.toISOString() };
  }

  /**
   * Un archivo de la copia. Pasa por la API y no redirige al bucket: una URL
   * firmada seguiría abriendo minutos después de dejar de compartir. En stream,
   * porque cualquiera con el enlace puede pedir muchos a la vez.
   */
  async openFile(
    token: string,
    fileId: string,
  ): Promise<{ data: Readable; mimeType: string; name: string } | null> {
    if (!SHARE_TOKEN.test(token) || !sharedFileIdSchema.safeParse(fileId).success) return null;
    const file = (await this.dbService.runWithShareToken(token, (tx) =>
      this.shares.findPublicFile(tx, token, fileId),
    )) as SharedFileRef | null;
    if (!file) return null;
    try {
      const data = await this.storage.stream(file.storageKey);
      return { data, mimeType: file.mimeType, name: file.name };
    } catch (error) {
      // La fila sigue y los bytes no: para quien mira es un archivo que ya no está.
      if (isMissingObject(error)) return null;
      throw error;
    }
  }
}
