import { Module } from "@nestjs/common";
import { AssetsModule } from "../assets/assets.module.js";
import { AttachmentsModule } from "../attachments/attachments.module.js";
import { CardsModule } from "../cards/cards.module.js";
import { ChatModule } from "../chat/chat.module.js";
import { ImagesModule } from "../images/images.module.js";
import { ChatSharesController } from "./chat-shares.controller.js";
import { ChatSharesRepository } from "./chat-shares.repository.js";
import { ChatSharesService } from "./chat-shares.service.js";
import { SharedChatController } from "./shared-chat.controller.js";

// Compartir un chat por enlace (F12.9 PR7, ADR-034).
@Module({
  imports: [AssetsModule, AttachmentsModule, CardsModule, ChatModule, ImagesModule],
  controllers: [ChatSharesController, SharedChatController],
  providers: [ChatSharesRepository, ChatSharesService],
})
export class ChatSharesModule {}
