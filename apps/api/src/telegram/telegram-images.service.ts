import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { InputFile, type Api } from "grammy";
import { fallbackNotice, IMAGE_JOB_STALE_MS, type LibraryGenerationDto } from "@presencia/shared";
import { AssetsService } from "../assets/assets.service.js";
import { ChatService } from "../chat/chat.service.js";
import { DbService } from "../db/db.service.js";
import { env } from "../env.js";
import { ImageGenerationService } from "../images/image-generation.service.js";
import { ImageReferenceGoneException } from "../images/image-reference.js";
import { ImageBatchEvents } from "../realtime/image-batch-events.js";
import { copy } from "./telegram.copy.js";
import { escapeHtml } from "./telegram-html.js";
import { imageCallbackData } from "./telegram-image-callback.js";
import { sendHtml, withOpenButton } from "./telegram-sink.js";
import type { TelegramPlace } from "./telegram-threads.repository.js";

// F12 PR11b (ADR-030): la imagen del chat en Telegram, más allá del texto.
//
// - "Generar" de una propuesta (callback `img:`): la pide con el mismo
//   `requestFromChat` que el clic de la web (candado por propuesta, cuota,
//   tope de 3) y espera la foto.
// - La foto llega sola: cuando una imagen pedida DESDE TELEGRAM (ese botón, o
//   la directa de un turno de Telegram) termina, se manda al tema donde se
//   pidió (`sendPhoto`), o el aviso si falló o la rechazaron, sin cobro. Lo
//   que se genera con clic en la web se queda en la web: el creator la está
//   mirando ahí, y no le vibra el celular por algo que pidió en otro lado.
//
// Quién espera la foto vive en memoria, por propuesta, como la fila de
// turnos: el bot solo corre en `app`, y el aviso de que terminó también llega
// en memoria (ImageBatchEvents, desde el NOTIFY que escucha CardListener). Si
// `app` se reinicia mientras se dibuja, esa foto no llega (aceptado en
// ADR-030): la imagen sigue en el chat web y en Biblioteca, y el modelo la ve
// lista en el siguiente turno.
//
// Además del aviso, un barrido cada minuto mientras haya esperas: un NOTIFY
// que se pierde (la conexión de LISTEN se cae y vuelve) o una imagen que
// muere sin aviso (el worker se reinicia a media imagen: queda `generating`
// hasta vencer, y `toLibraryGeneration` ya la da por fallida) también
// terminan en foto o en aviso, a lo más un minuto tarde (review del PR 11b).

/** Lo que este servicio usa del cliente de grammY (el bot se lo da al arrancar). */
export type TelegramImageApi = Pick<Api, "sendMessage" | "sendPhoto">;

/** Una espera vive lo que tarda en darse por muerta una imagen, y un margen. */
export const IMAGE_WAIT_MS = IMAGE_JOB_STALE_MS + 5 * 60_000;
/** La descripción en el caption: Telegram corta el caption en 1,024 (en UTF-16). */
const CAPTION_DESCRIPTION_CHARS = 700;
/** Cada cuánto se revisan las esperas sin aviso. */
export const IMAGE_WAIT_SWEEP_MS = 60_000;

interface Wait {
  userId: string;
  chatId: string;
  requestId: string;
  place: TelegramPlace;
  expiresAt: number;
}

/** Lo que el botón "Generar" le dice al creator (el globo de Telegram), y si el botón ya sobra. */
export interface GenerateButtonOutcome {
  toast?: string;
  /** Ya se pidió (o ya va, o ya está): el botón se quita. Si no salió, se queda. */
  done: boolean;
}

/**
 * Recorta a `max` unidades de UTF-16 (como cuenta Telegram: un emoji son dos),
 * sin partir un carácter.
 */
export function clip(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  let out = "";
  for (const char of trimmed) {
    if (out.length + char.length > max - 1) break;
    out += char;
  }
  return `${out.trimEnd()}…`;
}

@Injectable()
export class TelegramImagesService implements OnModuleInit, OnModuleDestroy {
  private readonly waits = new Map<string, Wait>();
  private api: TelegramImageApi | null = null;
  private off: (() => void) | null = null;
  private sweeper: ReturnType<typeof setInterval> | null = null;

  constructor(
    @Inject(ImageBatchEvents) private readonly events: ImageBatchEvents,
    @Inject(ImageGenerationService) private readonly images: ImageGenerationService,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(DbService) private readonly db: DbService,
    @Inject(ChatService) private readonly chat: ChatService,
  ) {}

  onModuleInit(): void {
    this.off = this.events.onChanged(({ userId }) => this.checkUser(userId));
  }

  onModuleDestroy(): void {
    this.off?.();
    if (this.sweeper) clearInterval(this.sweeper);
    this.sweeper = null;
  }

  /** El cliente del bot. Sin él (canal apagado) no se espera nada. */
  attach(api: TelegramImageApi): void {
    this.api = api;
  }

  /** El precio de "Generar" (en %); null si no se pudo leer: el botón dice solo "Generar". */
  async price(userId: string): Promise<number | null> {
    try {
      return (await this.images.config(userId)).generatePercent;
    } catch (error) {
      console.warn("[telegram] No se pudo leer el precio de la imagen:", error);
      return null;
    }
  }

  /**
   * Espera la foto de esa propuesta en ese tema. Nunca lanza. Lee el estado
   * de una vez: si la imagen ya terminó antes de que esto se registrara (un
   * generador rápido, o una que ya estaba lista), se entrega ahora.
   */
  expect(wait: Omit<Wait, "expiresAt">): void {
    if (!this.api) return;
    this.waits.set(wait.requestId, { ...wait, expiresAt: Date.now() + IMAGE_WAIT_MS });
    this.startSweeper();
    void this.check(wait.requestId);
  }

  /**
   * "Generar" de una propuesta en Telegram. Nunca lanza. Si ya va o ya está,
   * no pide otra (no cobra dos veces): espera la foto, o la manda.
   */
  async generateFromButton(
    userId: string,
    chatId: string,
    proposalId: string,
    place: TelegramPlace,
  ): Promise<GenerateButtonOutcome> {
    try {
      const latest = await this.images.currentForProposal(userId, chatId, proposalId);
      if (latest?.status === "generating" || latest?.status === "done") {
        this.expect({ userId, chatId, requestId: proposalId, place });
        return {
          toast: latest.status === "done" ? copy.imageAlreadyReady : copy.imageAlreadyGenerating,
          done: true,
        };
      }
      // Otra vez con lo que se pidió (pudo editarse en la web); si nunca se
      // pidió, con lo que propuso el asistente.
      const body = latest ?? (await this.chat.findImageProposal(userId, chatId, proposalId));
      if (!body) return { toast: copy.imageGone, done: true };
      await this.images.requestFromChat(userId, chatId, {
        requestId: proposalId,
        description: body.description,
        aspectRatio: body.aspectRatio,
      });
      this.expect({ userId, chatId, requestId: proposalId, place });
      return { toast: copy.imageStarted, done: true };
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 402) {
        // Como el turno sin cuota: un mensaje con el enlace al plan, no un globo.
        await this.send(place, escapeHtml(copy.imageNoQuota(env.WEB_URL)));
        return { done: false };
      }
      // El tope de 3, o "acaba de terminar": el mensaje del servidor.
      if (error instanceof ConflictException) return { toast: error.message, done: false };
      // La foto de la que partía ya no está: el botón no puede hacer nada.
      if (error instanceof ImageReferenceGoneException) {
        return { toast: error.message, done: true };
      }
      if (error instanceof NotFoundException) return { toast: copy.imageGone, done: true };
      console.error("[telegram] No se pudo pedir la imagen desde el botón:", error);
      return { toast: copy.imageRequestFailed, done: false };
    }
  }

  /** Cuántas esperas hay (para las pruebas). */
  get pending(): number {
    return this.waits.size;
  }

  private checkUser(userId: string): void {
    for (const wait of this.waits.values()) {
      if (wait.userId === userId) void this.check(wait.requestId);
    }
  }

  /** El barrido corre solo mientras hay esperas (y no detiene el proceso). */
  private startSweeper(): void {
    if (this.sweeper) return;
    this.sweeper = setInterval(() => void this.sweep(), IMAGE_WAIT_SWEEP_MS);
    this.sweeper.unref?.();
  }

  /**
   * Revisa todas las esperas (sin aviso) y suelta las vencidas, después de
   * una última lectura: una que murió sin avisar llega como fallida.
   */
  async sweep(): Promise<void> {
    const now = Date.now();
    await Promise.all(
      [...this.waits.values()].map(async (wait) => {
        await this.check(wait.requestId);
        if (wait.expiresAt <= now && this.waits.get(wait.requestId) === wait) {
          this.waits.delete(wait.requestId);
        }
      }),
    );
    if (this.waits.size === 0 && this.sweeper) {
      clearInterval(this.sweeper);
      this.sweeper = null;
    }
  }

  private async check(requestId: string): Promise<void> {
    const wait = this.waits.get(requestId);
    if (!wait) return;
    let generation: LibraryGenerationDto | null;
    try {
      generation = await this.images.currentForProposal(wait.userId, wait.chatId, requestId);
    } catch (error) {
      console.warn("[telegram] No se pudo leer cómo va la imagen:", error);
      return;
    }
    if (!generation || generation.status === "generating") return;
    // Dos avisos que llegan juntos leen lo mismo: entrega el primero que
    // vuelve, y solo si la espera sigue siendo esta.
    if (this.waits.get(requestId) !== wait) return;
    this.waits.delete(requestId);
    await this.deliver(wait, generation);
  }

  private async deliver(wait: Wait, generation: LibraryGenerationDto): Promise<void> {
    const { place, chatId } = wait;
    try {
      switch (generation.status) {
        case "done": {
          if (!generation.assetId) return;
          await this.sendPhoto(wait, generation.assetId, generation);
          return;
        }
        case "failed": {
          // "Reintentar" es el mismo botón "Generar": pide otra con lo mismo.
          const retry = [
            { text: copy.retryButton, callback_data: imageCallbackData(chatId, wait.requestId) },
          ];
          const { text, keyboard } = withOpenButton(
            [escapeHtml(copy.imageFailed)],
            [retry],
            env.WEB_URL,
            chatId,
          );
          await this.send(place, text, keyboard);
          return;
        }
        case "blocked": {
          const { text, keyboard } = withOpenButton(
            [escapeHtml(copy.imageBlocked)],
            [],
            env.WEB_URL,
            chatId,
          );
          await this.send(place, text, keyboard);
          return;
        }
        // Salió y el creator ya la borró de Biblioteca: no hay qué mandar.
        case "deleted":
        case "generating":
          return;
      }
    } catch (error) {
      console.error("[telegram] No se pudo entregar la imagen:", error);
    }
  }

  private async sendPhoto(
    wait: Wait,
    assetId: string,
    generation: LibraryGenerationDto,
  ): Promise<void> {
    const { place, chatId, userId } = wait;
    // Aquí no hay selector ni tira de versiones: si la hizo otro generador, se
    // dice en el mismo mensaje.
    const notice = fallbackNotice(generation);
    const noticeLines = notice ? [escapeHtml(`${notice}.`)] : [];
    const lines = [
      escapeHtml(copy.imageReady),
      ...noticeLines,
      escapeHtml(clip(generation.description, CAPTION_DESCRIPTION_CHARS)),
    ];
    const { text, keyboard } = withOpenButton(lines, [], env.WEB_URL, chatId);
    try {
      const asset = await this.db.runWithTenant(userId, (tx) => this.assets.find(tx, assetId));
      if (!asset) return;
      const bytes = await this.assets.readBytes(asset);
      const extension = asset.mimeType.split("/")[1] ?? "png";
      await this.api!.sendPhoto(place.telegramChatId, new InputFile(bytes, `imagen.${extension}`), {
        ...(place.threadId !== null ? { message_thread_id: place.threadId } : {}),
        caption: text,
        parse_mode: "HTML",
        ...(keyboard ? { reply_markup: keyboard } : {}),
      });
    } catch (error) {
      // Pesa de más, o Telegram no la aceptó: lista, con el botón a la web.
      console.error("[telegram] No se pudo mandar la foto:", error);
      const fallback = withOpenButton(
        [escapeHtml(copy.imageReadyNoPhoto), ...noticeLines],
        [],
        env.WEB_URL,
        chatId,
      );
      await this.send(place, fallback.text, fallback.keyboard);
    }
  }

  private async send(
    place: TelegramPlace,
    html: string,
    keyboard?: Parameters<typeof sendHtml>[3],
  ): Promise<void> {
    if (!this.api) return;
    await sendHtml(this.api, place, html, keyboard);
  }
}
