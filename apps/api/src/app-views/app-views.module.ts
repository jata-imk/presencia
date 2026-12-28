import { Module } from "@nestjs/common";
import { AnaliticasModule } from "../analiticas/analiticas.module.js";
import { CardsModule } from "../cards/cards.module.js";
import { ChannelsModule } from "../channels/channels.module.js";
import { ChatRepository } from "../chat/chat.repository.js";
import { CreditsModule } from "../credits/credits.module.js";
import { FoldersModule } from "../folders/folders.module.js";
import { RitmoModule } from "../ritmo/ritmo.module.js";
import { TelegramLinksRepository } from "../telegram/telegram-links.repository.js";
import { TelegramLinksService } from "../telegram/telegram-links.service.js";
import { AppViewsService } from "./app-views.service.js";

// Lo que el asistente ve de la cuenta (F12.9 PR3). ChatModule lo importa, así que
// este no puede importar a ChatModule ni a TelegramModule (que importa al del chat):
// de los dos usa solo lecturas sin estado propio, declaradas aquí directo, igual que
// ChannelsModule con CardsRepository.
@Module({
  imports: [
    AnaliticasModule,
    CardsModule,
    ChannelsModule,
    CreditsModule,
    FoldersModule,
    RitmoModule,
  ],
  providers: [AppViewsService, ChatRepository, TelegramLinksRepository, TelegramLinksService],
  exports: [AppViewsService],
})
export class AppViewsModule {}
