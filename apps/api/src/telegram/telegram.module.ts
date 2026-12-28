import { Module } from "@nestjs/common";
import { AssetsModule } from "../assets/assets.module.js";
import { AssistantActionsModule } from "../assistant-actions/assistant-actions.module.js";
import { AttachmentsModule } from "../attachments/attachments.module.js";
import { CardsModule } from "../cards/cards.module.js";
import { ChatModule } from "../chat/chat.module.js";
import { ImagesModule } from "../images/images.module.js";
import { ProfileModule } from "../profile/profile.module.js";
import { RealtimeModule } from "../realtime/realtime.module.js";
import { TranscriptionModule } from "../transcription/transcription.module.js";
import { TelegramChatAction } from "./telegram-chat-action.js";
import { TelegramBotService } from "./telegram-bot.service.js";
import { TelegramChatsController } from "./telegram-chats.controller.js";
import { TelegramCommandsService } from "./telegram-commands.service.js";
import { TelegramDraftImagesService } from "./telegram-draft-images.service.js";
import { TelegramImagesService } from "./telegram-images.service.js";
import { TelegramConversationService } from "./telegram-conversation.service.js";
import { TelegramLinksController } from "./telegram-links.controller.js";
import { TelegramLinksRepository } from "./telegram-links.repository.js";
import { TelegramLinksService } from "./telegram-links.service.js";
import { TelegramThreadsRepository } from "./telegram-threads.repository.js";
import { TelegramWebhookController } from "./telegram-webhook.controller.js";

// El canal Telegram (F11, ADR-030). Solo en AppModule, nunca en el worker: el
// bot atiende en el mismo proceso que el turno del chat (ver TelegramBotService).
@Module({
  // F11 PR4: el turno del chat (ChatService) y la zona del creator (ProfileRepository).
  // F11 PR5: las fotos y los archivos entran como adjuntos (AttachmentsService).
  // F11 PR6: las notas de voz se transcriben (TranscriptionService).
  // F12 PR11b: "Generar" y la foto al terminar (ImageGenerationService, los
  // bytes del asset y el aviso en proceso de que el lote cambió).
  // F12.9 PR2: los botones de un cambio en la app (AssistantActionsService).
  imports: [
    ChatModule,
    CardsModule,
    AssistantActionsModule,
    ProfileModule,
    AttachmentsModule,
    TranscriptionModule,
    ImagesModule,
    AssetsModule,
    RealtimeModule,
  ],
  // F11 PR7b: "Continuar en Telegram" (TelegramChatsController).
  controllers: [TelegramWebhookController, TelegramLinksController, TelegramChatsController],
  providers: [
    TelegramLinksRepository,
    TelegramLinksService,
    TelegramCommandsService,
    TelegramThreadsRepository,
    TelegramConversationService,
    TelegramImagesService,
    TelegramDraftImagesService,
    TelegramBotService,
    // F12.9 PR5: «continúa este chat en Telegram», pedido en el chat.
    TelegramChatAction,
  ],
})
export class TelegramModule {}
