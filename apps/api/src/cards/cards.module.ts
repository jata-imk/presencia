import { Module } from "@nestjs/common";
import { AssistantActionsModule } from "../assistant-actions/assistant-actions.module.js";
import { AssetsModule } from "../assets/assets.module.js";
import { AttachmentsModule } from "../attachments/attachments.module.js";
import { ChannelsModule } from "../channels/channels.module.js";
import { ProfileModule } from "../profile/profile.module.js";
import { PublishingModule } from "../publishing/publishing.module.js";
import { CardContentService } from "./card-content.service.js";
import { CardMediaService } from "./card-media.service.js";
import { CardVersionsRepository } from "./card-versions.repository.js";
import { CardsController } from "./cards.controller.js";
import { CardsRepository } from "./cards.repository.js";
import { CardsService } from "./cards.service.js";
import { DraftPhotoAction } from "./draft-photo-action.js";
import { ScheduleAction } from "./schedule-action.js";

@Module({
  imports: [
    PublishingModule,
    ChannelsModule,
    AssetsModule,
    AttachmentsModule,
    ProfileModule,
    AssistantActionsModule,
  ],
  controllers: [CardsController],
  providers: [
    CardsRepository,
    CardsService,
    CardMediaService,
    CardVersionsRepository,
    CardContentService,
    ScheduleAction,
    DraftPhotoAction,
  ],
  exports: [CardsRepository, CardsService, CardContentService, CardMediaService],
})
export class CardsModule {}
