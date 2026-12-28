import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import { ChatService } from "../chat/chat.service.js";
import { findChat, nameOf } from "../chat/chat-target.js";
import { TelegramBotService } from "./telegram-bot.service.js";
import { TelegramLinksService } from "./telegram-links.service.js";

// «Continuar en Telegram», pedido en el chat (F12.9 PR5, ADR-033): lo mismo que el
// menú ··· del chat (TelegramChatsController).

@Injectable()
export class TelegramChatAction implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(ChatService) private readonly chats: ChatService,
    @Inject(TelegramLinksService) private readonly links: TelegramLinksService,
    @Inject(TelegramBotService) private readonly bot: TelegramBotService,
  ) {}

  onModuleInit(): void {
    this.registry.register<{ chatId: string; here: boolean }>("continuar_en_telegram", {
      once: true,
      prepare: async (context, input) => {
        if (!(await this.links.activeExternalId(context.userId))) {
          return {
            kind: "invalid",
            reason:
              "no tiene Telegram conectado. Lo conecta en " +
              "[Canales conectados](/configuracion/canales), en «Chatear desde».",
          };
        }
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        const what = nameOf(target);
        if (target.chat.archivedAt) {
          return { kind: "invalid", reason: "está archivado: primero hay que desarchivarlo." };
        }
        return {
          kind: "ready",
          data: { chatId: target.chat.id, here: target.here },
          title: `Seguir ${what} en tu Telegram`,
        };
      },
      run: async ({ userId }, { chatId, here }) => {
        const { url } = await this.bot.continueChat(userId, chatId);
        return {
          result: `${here ? "Este chat" : "El chat"} ya está en tu Telegram: el bot te escribió ahí.`,
          chatIds: [chatId],
          link: url,
        };
      },
    });
  }
}
