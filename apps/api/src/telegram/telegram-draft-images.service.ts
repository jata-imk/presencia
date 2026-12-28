import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { InputFile, InputMediaBuilder, type Api } from "grammy";
import {
  IMAGE_JOB_STALE_MS,
  NETWORK_LABELS,
  slidesOf,
  type CardImageJob,
  type PublicationCardDto,
} from "@presencia/shared";
import { AssetsService } from "../assets/assets.service.js";
import { CardsService } from "../cards/cards.service.js";
import { DbService } from "../db/db.service.js";
import { env } from "../env.js";
import { CardChangeEvents } from "../realtime/change-events.js";
import { copy } from "./telegram.copy.js";
import { escapeHtml } from "./telegram-html.js";
import { sendHtml, withOpenButton } from "./telegram-sink.js";
import type { TelegramPlace } from "./telegram-threads.repository.js";

// F12.9 PR6 (ADR-030): la imagen de un borrador que se pidió desde Telegram
// (`generar_imagenes`) llega a ese tema al terminar: una foto, o el álbum de su
// carrusel. Es lo mismo que telegram-images.service.ts hace con la imagen suelta,
// pero el trabajo vive en la publicación. Con el mismo respaldo: un barrido cada
// minuto por si se pierde el aviso.

type DraftImageApi = Pick<Api, "sendMessage" | "sendPhoto" | "sendMediaGroup">;

const WAIT_MS = IMAGE_JOB_STALE_MS + 5 * 60_000;
export const DRAFT_IMAGE_SWEEP_MS = 60_000;

interface Wait {
  userId: string;
  chatId: string;
  cardId: string;
  place: TelegramPlace;
  expiresAt: number;
}

@Injectable()
export class TelegramDraftImagesService implements OnModuleInit, OnModuleDestroy {
  private readonly waits = new Map<string, Wait>();
  /** La última tanda entregada de cada borrador: un botón viejo no la manda otra vez. */
  private readonly delivered = new Map<string, string>();
  private api: DraftImageApi | null = null;
  private off: (() => void) | null = null;
  private sweeper: ReturnType<typeof setInterval> | null = null;

  constructor(
    @Inject(CardChangeEvents) private readonly events: CardChangeEvents,
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(DbService) private readonly db: DbService,
  ) {}

  onModuleInit(): void {
    this.off = this.events.onChanged(({ cardId }) => this.check(cardId));
  }

  onModuleDestroy(): void {
    this.off?.();
    this.stopSweeper();
  }

  /** El cliente del bot. Sin él (canal apagado) no se espera nada. */
  attach(api: DraftImageApi): void {
    this.api = api;
  }

  /** Espera la imagen de ese borrador en ese tema. Si ya terminó, la manda ahora. Nunca lanza. */
  expect(wait: Omit<Wait, "expiresAt">): void {
    if (!this.api) return;
    this.waits.set(wait.cardId, { ...wait, expiresAt: Date.now() + WAIT_MS });
    if (!this.sweeper) {
      this.sweeper = setInterval(() => void this.sweep(), DRAFT_IMAGE_SWEEP_MS);
      this.sweeper.unref?.();
    }
    void this.check(wait.cardId);
  }

  async sweep(): Promise<void> {
    const now = Date.now();
    await Promise.all(
      [...this.waits.values()].map(async (wait) => {
        await this.check(wait.cardId);
        if (wait.expiresAt <= now && this.waits.get(wait.cardId) === wait) {
          this.waits.delete(wait.cardId);
        }
      }),
    );
    if (this.waits.size === 0) this.stopSweeper();
  }

  private stopSweeper(): void {
    if (this.sweeper) clearInterval(this.sweeper);
    this.sweeper = null;
  }

  private async check(cardId: string): Promise<void> {
    const wait = this.waits.get(cardId);
    if (!wait) return;
    let card: PublicationCardDto | null;
    try {
      card = await this.cards.findDto(wait.userId, cardId);
    } catch (error) {
      console.warn("[telegram] No se pudo leer cómo va la imagen del borrador:", error);
      return;
    }
    if (card?.imageJob?.status === "generating") return;
    // Dos avisos que llegan juntos: entrega el primero que vuelve.
    if (this.waits.get(cardId) !== wait) return;
    this.waits.delete(cardId);
    // Lo borraron, o le pusieron otra imagen mientras tanto: no hay qué mandar.
    if (!card?.imageJob || this.delivered.get(cardId) === card.imageJob.id) return;
    this.delivered.set(cardId, card.imageJob.id);
    try {
      // Si la foto no salió, tocar el botón otra vez la vuelve a mandar.
      if (!(await this.deliver(wait, card, card.imageJob))) this.delivered.delete(cardId);
    } catch (error) {
      this.delivered.delete(cardId);
      console.error("[telegram] No se pudo entregar la imagen del borrador:", error);
    }
  }

  /** Si llegó: la foto, o que no se pudo generar. */
  private async deliver(wait: Wait, card: PublicationCardDto, job: CardImageJob): Promise<boolean> {
    const network = NETWORK_LABELS[card.network];
    if (job.status !== "done") {
      await this.say(
        wait,
        job.status === "blocked" ? copy.draftImageBlocked(network) : copy.draftImageFailed(network),
      );
      return true;
    }
    // En el orden de sus slides, no en el que terminaron de dibujarse.
    const placed = slidesOf(card.content).flatMap(({ id, assetId }, i) =>
      assetId && (!job.slideIds || job.slideIds.includes(id)) ? [{ assetId, slide: i + 1 }] : [],
    );
    const missing = job.slideIds ? job.slideIds.length - placed.length : 0;
    const lines = [
      copy.draftImageReady(network, placed.length),
      ...(missing > 0 ? [copy.draftImagesMissing(missing)] : []),
    ];
    try {
      const files = await this.filesOf(
        wait.userId,
        placed.map(({ assetId }) => assetId),
      );
      if (files.length === 0) return true;
      const { api, place } = { api: this.api!, place: wait.place };
      const thread = place.threadId !== null ? { message_thread_id: place.threadId } : {};
      if (files.length === 1) {
        const { text, keyboard } = this.message(wait, lines);
        await api.sendPhoto(place.telegramChatId, files[0]!, {
          ...thread,
          caption: text,
          parse_mode: "HTML",
          ...(keyboard ? { reply_markup: keyboard } : {}),
        });
        return true;
      }
      await api.sendMediaGroup(
        place.telegramChatId,
        files.map((file) => InputMediaBuilder.photo(file)),
        thread,
      );
    } catch (error) {
      console.error("[telegram] No se pudo mandar la imagen del borrador:", error);
      await this.say(wait, copy.draftImageNoPhoto(network));
      return false;
    }
    // Un álbum no lleva botones: van en el mensaje que le sigue.
    await this.say(wait, ...lines);
    return true;
  }

  private async filesOf(userId: string, ids: readonly string[]): Promise<InputFile[]> {
    const rows = await this.db.runWithTenant(userId, (tx) =>
      Promise.all(ids.map((id) => this.assets.find(tx, id))),
    );
    return Promise.all(
      rows
        .filter((row) => row !== undefined)
        .map(async (row, i) => {
          const extension = row.mimeType.split("/")[1] ?? "png";
          return new InputFile(
            await this.assets.readBytes(row),
            `imagen-${String(i + 1)}.${extension}`,
          );
        }),
    );
  }

  private message(wait: Wait, lines: readonly string[]) {
    return withOpenButton(lines.map(escapeHtml), [], env.WEB_URL, wait.chatId);
  }

  private async say(wait: Wait, ...lines: string[]): Promise<void> {
    if (!this.api) return;
    const { text, keyboard } = this.message(wait, lines);
    await sendHtml(this.api, wait.place, text, keyboard);
  }
}
