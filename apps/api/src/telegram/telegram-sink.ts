import type { UIMessage, UIMessageStreamOptions } from "ai";
import type { Api } from "grammy";
import type { InlineKeyboardButton, InlineKeyboardMarkup } from "grammy/types";
import {
  NETWORK_LABELS,
  buildPostText,
  generateButtonLabel,
  webSources,
  type AppActionOutput,
} from "@presencia/shared";
import type { TurnSink, TurnStream } from "../chat/turn-sink.js";
import { copy } from "./telegram.copy.js";
import {
  actionMessage,
  actionOf,
  doneLineWithLink,
  drawingCardOf,
  type ActionView,
} from "./telegram-actions.js";
import {
  escapeAttr,
  escapeHtml,
  safeHref,
  stripTags,
  toTelegramDraft,
  toTelegramMessages,
  TELEGRAM_MESSAGE_LIMIT,
} from "./telegram-html.js";
import { imageCallbackData } from "./telegram-image-callback.js";
import type { TelegramPlace } from "./telegram-threads.repository.js";
import { TurnProgress, type TurnCard, type TurnImage } from "./telegram-turn.js";

// El turno del chat entregado en Telegram (F11 PR4, ADR-030): el `TurnSink`
// del canal (chat/turn-sink.ts). Lee el mismo stream que la web
// (`toUIMessageStream`, con el mismo `onEnd`, que guarda y cobra) y lo pinta:
//
// - mientras corre: un draft (`sendMessageDraft`) con el texto o, si todavía
//   no hay, la línea del paso ("Buscando…"), con el botón de detener
//   (`can_stop`). Uno por segundo como mucho, y nunca con una etiqueta
//   abierta (telegram-html.ts arma el HTML desde tokens);
// - al terminar: la respuesta en mensajes HTML (un draft desaparece solo), las
//   fuentes, un mensaje por card con el botón para abrirla en Presencia, uno
//   por imagen propuesta (F12 PR11a-2b; desde el PR11b con "Generar", que la
//   genera aquí), y si se detuvo o falló, una nota con "Reintentar". Una
//   imagen que se pidió sin clic (F12 PR11b) no lleva mensaje: su foto llega
//   sola al terminar (telegram-images.service.ts). Un cambio en la app que
//   espera al creator lleva su mensaje con botones, y uno ya hecho, su línea
//   (F12.9 PR2, telegram-actions.ts).
//
// Detener: el botón del draft manda el update `stopped_message_generation`, y
// TelegramConversationService llama a `stop()`. Para el turno es lo mismo que
// la pestaña web que se cierra: `gone`, y aborta.

/** Lo que el sink usa del cliente de grammY. */
export type TelegramApi = Pick<Api, "sendMessage" | "sendMessageDraft">;

export interface TelegramSinkOptions {
  api: TelegramApi;
  place: TelegramPlace;
  /** El chat de Presencia: el botón de las cards abre ese chat. */
  chatId: string;
  /** El mensaje del creator que contesta este turno: "Reintentar" lo regenera. */
  userMessageId: string;
  draftId: number;
  webUrl: string;
  /** Cada cuánto se refresca el draft. Telegram aguanta más, pero así no se agota el límite. */
  draftIntervalMs?: number;
  /**
   * F12 PR11b: las imágenes del turno. Sin esto la propuesta sale sin
   * "Generar" y nadie espera la foto.
   */
  images?: {
    /** El porcentaje de cuota que anuncia "Generar"; null si no se pudo leer. */
    price: () => Promise<number | null>;
    /** Espera la foto de esa propuesta en este tema. Nunca lanza. */
    expect: (proposalId: string) => void;
    /** Lo mismo con la imagen de un borrador. */
    expectDraft: (cardId: string) => void;
  };
  /**
   * F12.9 PR2: los cambios en la app de la respuesta ya guardada. Se piden solo
   * si el turno se cortó con uno en curso: ese termina de todos modos, y su
   * resultado no llega al stream (`withLateOutputs`).
   */
  savedActions?: () => Promise<AppActionOutput[]>;
}

/** Un draft que no se refresca desaparece a los 30 s: se vuelve a mandar antes. */
const DRAFT_KEEPALIVE_MS = 20_000;
const SOURCES_SHOWN = 5;
const CARD_PREVIEW_CHARS = 600;

/** Telegram rechaza un botón de URL a localhost o a una IP (BUTTON_URL_INVALID). */
export function buttonUrlAllowed(url: string): boolean {
  try {
    const { hostname, protocol } = new URL(url);
    if (protocol !== "https:" && protocol !== "http:") return false;
    if (hostname === "localhost" || !hostname.includes(".")) return false;
    return !/^\d+\.\d+\.\d+\.\d+$/.test(hostname) && !hostname.startsWith("[");
  } catch {
    return false;
  }
}

/** Un enlace, si su URL es de las que Telegram abre; si no, el texto solo. */
function link(url: string, inner: string): string {
  const href = safeHref(url);
  return href ? `<a href="${escapeAttr(href)}">${inner}</a>` : inner;
}

/** El error de grammY cuando el HTML no le gustó a Telegram. */
function isParseError(error: unknown): boolean {
  return error instanceof Error && /can't parse entities/i.test(error.message);
}

/** El HTML como texto plano, para reintentar sin formato. */
function toPlain(html: string): string {
  return stripTags(html)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

export class TelegramSink implements TurnSink {
  private goneFlag = false;
  private deliveredFlag = false;
  private readonly listeners: (() => void)[] = [];
  private resolveFinished!: () => void;
  /** Se cumple cuando el turno se entregó entero (o la entrega se cayó). */
  readonly finished = new Promise<void>((resolve) => {
    this.resolveFinished = resolve;
  });
  /** El turno llegó a entregarse (un turno rechazado antes, no). */
  started = false;

  private readonly progress = new TurnProgress();
  private drafted = -1;
  private lastDraftAt = 0;
  private draftInFlight: Promise<void> | null = null;
  private draftWarned = false;

  constructor(private readonly options: TelegramSinkOptions) {}

  get gone(): boolean {
    return this.goneFlag;
  }

  get delivered(): boolean {
    return this.deliveredFlag;
  }

  onGone(listener: () => void): void {
    this.listeners.push(listener);
  }

  /** El creator apretó detener en el draft. */
  stop(): void {
    if (this.goneFlag || this.deliveredFlag) return;
    this.goneFlag = true;
    for (const listener of this.listeners) listener();
  }

  async deliver(
    stream: TurnStream,
    streamOptions: UIMessageStreamOptions<UIMessage>,
  ): Promise<void> {
    this.started = true;
    const interval = this.options.draftIntervalMs ?? 1_000;
    // "Pensando…" en cuanto empieza el turno. Con texto vacío Telegram pone su
    // propio indicador, pero en iOS es un globo sin texto que dura todo lo que
    // el modelo tarda en arrancar (prueba en vivo del PR4).
    this.sendDraft(`<i>${copy.thinking}</i>`);
    const timer = setInterval(() => this.tick(), interval);
    try {
      for await (const chunk of stream.toUIMessageStream(streamOptions)) {
        this.progress.apply(chunk);
      }
      // Aquí el turno ya se guardó: el `onEnd` del stream corre antes de que
      // la lectura termine.
      this.deliveredFlag = true;
      clearInterval(timer);
      await this.draftInFlight;
      await this.sendFinal();
    } catch (error) {
      // La lectura del stream se cayó: el creator no se queda sin saber.
      await this.send(copy.turnFailed, this.retryKeyboard());
      throw error;
    } finally {
      clearInterval(timer);
      this.resolveFinished();
    }
  }

  // --- El draft ---

  private tick(): void {
    // Detenido: ni un draft más (cada uno sale con el botón de detener).
    if (this.goneFlag) return;
    const stale = Date.now() - this.lastDraftAt > DRAFT_KEEPALIVE_MS;
    if (this.progress.version === this.drafted && !stale) return;
    const text = this.progress.text;
    const step = this.progress.currentStep;
    const body = text
      ? toTelegramDraft(text, this.options.webUrl, TELEGRAM_MESSAGE_LIMIT - 200)
      : "";
    const html = step ? `${body ? `${body}\n\n` : ""}<i>${escapeHtml(step)}</i>` : body;
    // Solo cuenta como mandada si salió: uno que se saltó se intenta en el
    // siguiente tick, aunque el turno no cambie (una tool larga).
    if (this.sendDraft(html)) this.drafted = this.progress.version;
  }

  /** Sin esperar ni encimar: si el anterior sigue en camino, este se salta (false). */
  private sendDraft(html: string): boolean {
    if (this.draftInFlight || this.deliveredFlag) return false;
    const { api, place, draftId } = this.options;
    this.lastDraftAt = Date.now();
    const other = {
      ...(place.threadId !== null ? { message_thread_id: place.threadId } : {}),
      can_stop: true,
    };
    this.draftInFlight = api
      .sendMessageDraft(place.telegramChatId, draftId, html, { ...other, parse_mode: "HTML" })
      .catch((error: unknown) =>
        // El HTML a medias no le gustó: el mismo draft, sin formato.
        isParseError(error)
          ? api.sendMessageDraft(place.telegramChatId, draftId, toPlain(html), other)
          : Promise.reject(error instanceof Error ? error : new Error(String(error))),
      )
      .then(
        () => undefined,
        (error: unknown) => {
          // Un draft que no salió no es grave (el mensaje final sí importa);
          // se avisa una vez por turno, no en cada segundo.
          if (!this.draftWarned) console.warn("[telegram] Un draft no salió:", error);
          this.draftWarned = true;
        },
      )
      .finally(() => {
        this.draftInFlight = null;
      });
    return true;
  }

  // --- Lo que se queda en el chat ---

  private async sendFinal(): Promise<void> {
    const { progress } = this;
    // Lo mismo que decide el turno al guardarla: detenida si el stream se
    // abortó, o si se fue sin terminar. Un "detener" que llegó con la
    // respuesta ya completa no la vuelve detenida.
    const stopped = progress.aborted || (this.goneFlag && progress.finishReason === null);
    const failed = progress.error !== null;
    const messages = progress.text ? toTelegramMessages(progress.text, this.options.webUrl) : [];

    const sources = webSources({ parts: progress.sourceParts }).slice(0, SOURCES_SHOWN);
    if (sources.length > 0) {
      const list = sources
        .map((s) => `• ${link(s.url, escapeHtml(s.titulo))} · ${escapeHtml(s.dominio)}`)
        .join("\n");
      appendBlock(messages, `<b>${copy.sourcesTitle}</b>\n${list}`);
    }
    // F12.7 PR7b: los pasos se van con el draft, y que su memoria cambió no se
    // puede ir con ellos: lo dice el servidor, no solo el modelo.
    const updates = progress.memoryUpdates;
    if (updates.length > 0) {
      const lines = updates.map((text) => `<i>${escapeHtml(copy.memoryUpdated(text))}</i>`);
      appendBlock(messages, lines.join("\n"));
    }
    // F12.9 PR2: igual con un cambio en la app que ya se hizo.
    const actions = await this.appActions();
    const done = actions.filter((action) => action.status === "done");
    if (done.length > 0) {
      appendBlock(
        messages,
        done.map((action) => `<i>${doneLineWithLink(action, this.options.webUrl)}</i>`).join("\n"),
      );
    }

    for (const html of messages) await this.send(html);
    for (const action of actions) {
      if (action.status === "done") continue;
      const { text, keyboard } = actionMessage(action, this.options.webUrl, this.options.chatId);
      await this.send(text, keyboard);
    }
    for (const card of progress.cards) await this.sendCard(card);
    for (const action of actions) {
      const cardId = drawingCardOf(action);
      if (cardId) this.options.images?.expectDraft(cardId);
    }
    const images = progress.images;
    let price: number | null | undefined;
    for (const image of images) {
      if (image.kind === "generating") {
        this.options.images?.expect(image.proposalId);
        continue;
      }
      // Una sola lectura del precio por turno, y solo si hay propuesta.
      if (price === undefined) price = (await this.options.images?.price()) ?? null;
      await this.sendImageProposal(image, price);
    }

    // Detenida o fallida: la nota, con "Reintentar" (como en la web).
    const note = stopped
      ? `<i>${copy.stoppedNote}</i>`
      : failed
        ? copy.turnFailed
        : messages.length === 0 &&
            actions.length === 0 &&
            progress.cards.length === 0 &&
            images.length === 0
          ? copy.emptyReply
          : null;
    if (note) await this.send(note, this.retryKeyboard());
  }

  /** Una por acción, como quedó: si el modelo la pidió dos veces, cuenta la última. */
  private async appActions(): Promise<ActionView[]> {
    let outputs = this.progress.appActions;
    if (this.progress.appActionCut && this.options.savedActions) {
      try {
        // Encima de lo que sí llegó: si la respuesta no se guardó, esto viene vacío.
        outputs = [...outputs, ...(await this.options.savedActions())];
      } catch (error) {
        console.error("[telegram] No se pudo leer cómo quedó un cambio en la app:", error);
      }
    }
    const byId = new Map<string, ActionView>();
    for (const output of outputs) {
      const action = actionOf(output);
      if (action) byId.set(action.id, action);
    }
    return [...byId.values()];
  }

  private retryKeyboard(): InlineKeyboardMarkup {
    return {
      inline_keyboard: [
        [{ text: copy.retryButton, callback_data: `retry:${this.options.userMessageId}` }],
      ],
    };
  }

  private async sendCard(card: TurnCard): Promise<void> {
    const red = NETWORK_LABELS[card.network];
    const hook = card.content.archetype === "video_script" ? card.content.hook.trim() : "";
    let text = buildPostText(card.content).trim();
    if ([...text].length > CARD_PREVIEW_CHARS) {
      text = `${[...text].slice(0, CARD_PREVIEW_CHARS).join("").trimEnd()}…`;
    }
    const lines = [
      `📝 <b>${escapeHtml(copy.cardTitle(red))}</b>`,
      hook ? `<i>${escapeHtml(hook)}</i>` : null,
      text ? escapeHtml(text) : null,
    ].filter((l): l is string => l !== null);
    await this.sendWithOpenButton(lines);
  }

  /**
   * F12 PR11a-2b (diseño 2.4 de rd-telegram.jsx): la propuesta como texto
   * plano, con el botón al chat. F12 PR11b: arriba, "Generar · X% de tu
   * cuota" (un callback: la genera aquí, y la foto llega al terminar).
   */
  private async sendImageProposal(
    image: Extract<TurnImage, { kind: "proposal" }>,
    price: number | null,
  ): Promise<void> {
    const generate: InlineKeyboardButton[] | null = this.options.images
      ? [
          {
            text: generateButtonLabel(price),
            callback_data: imageCallbackData(this.options.chatId, image.proposalId),
          },
        ]
      : null;
    await this.sendWithOpenButton(
      [
        escapeHtml(copy.imageProposalIntro),
        escapeHtml(image.description),
        ...(image.reference
          ? [
              escapeHtml(
                image.reference === "edit" ? copy.imageProposalEdit : copy.imageProposalInspire,
              ),
            ]
          : []),
        escapeHtml(copy.imageProposalRatio(image.aspectRatio)),
      ],
      generate ? [generate] : [],
    );
  }

  /**
   * Párrafos (HTML ya escapado) con "Abrir en Presencia", que abre el chat en
   * la web, debajo de los botones que traiga `rows`.
   */
  private async sendWithOpenButton(
    lines: string[],
    rows: InlineKeyboardButton[][] = [],
  ): Promise<void> {
    const { text, keyboard } = withOpenButton(
      lines,
      rows,
      this.options.webUrl,
      this.options.chatId,
    );
    await this.send(text, keyboard);
  }

  /** Un mensaje que se queda. Nunca lanza: lo que no salió se registra. */
  private async send(html: string, keyboard?: InlineKeyboardMarkup): Promise<void> {
    await sendHtml(this.options.api, this.options.place, html, keyboard);
  }
}

/**
 * Párrafos (HTML ya escapado) con "Abrir en Presencia" debajo de `rows`. En
 * dev (localhost) Telegram no acepta ese botón: el enlace va en el texto, y
 * los demás botones (callbacks) se quedan. También lo usa la entrega de la
 * imagen (F12 PR11b).
 */
export function withOpenButton(
  lines: string[],
  rows: InlineKeyboardButton[][],
  webUrl: string,
  chatId: string,
): { text: string; keyboard: InlineKeyboardMarkup | undefined } {
  const url = `${webUrl}/chats/${chatId}`;
  if (buttonUrlAllowed(url)) {
    return {
      text: lines.join("\n\n"),
      keyboard: { inline_keyboard: [...rows, [{ text: copy.openButton, url }]] },
    };
  }
  return {
    text: [...lines, escapeHtml(copy.openInWeb(url))].join("\n\n"),
    keyboard: rows.length > 0 ? { inline_keyboard: rows } : undefined,
  };
}

/**
 * Un mensaje HTML en el tema. Si Telegram no acepta el HTML (no debería: sale
 * de tokens o de `escapeHtml`), el mismo texto sin formato. Nunca lanza.
 * También lo usa el eco de una nota de voz (F11 PR6).
 */
export async function sendHtml(
  api: Pick<Api, "sendMessage">,
  place: TelegramPlace,
  html: string,
  keyboard?: InlineKeyboardMarkup,
): Promise<void> {
  const other = {
    ...(place.threadId !== null ? { message_thread_id: place.threadId } : {}),
    ...(keyboard ? { reply_markup: keyboard } : {}),
    link_preview_options: { is_disabled: true },
  };
  try {
    await api.sendMessage(place.telegramChatId, html, { ...other, parse_mode: "HTML" });
  } catch (error) {
    if (!isParseError(error)) {
      console.error("[telegram] No se pudo mandar la respuesta:", error);
      return;
    }
    console.warn("[telegram] Telegram no aceptó el HTML; va sin formato:", error);
    try {
      await api.sendMessage(place.telegramChatId, toPlain(html), other);
    } catch (plainError) {
      console.error("[telegram] No se pudo mandar la respuesta:", plainError);
    }
  }
}

/** Al final del último mensaje si cabe; si no, en uno propio. */
function appendBlock(messages: string[], block: string): void {
  const last = messages.at(-1);
  if (last && last.length + block.length + 2 <= TELEGRAM_MESSAGE_LIMIT) {
    messages[messages.length - 1] = `${last}\n\n${block}`;
  } else {
    messages.push(block);
  }
}
