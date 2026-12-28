import { Module } from "@nestjs/common";
import { CardsModule } from "../cards/cards.module.js";
import { ChatRepository } from "../chat/chat.repository.js";
import { ImageGenerationsRepository } from "../images/image-generations.repository.js";
import { CardListener } from "./card-listener.service.js";
import { CardChangeEvents } from "./change-events.js";
import { ImageBatchEvents } from "./image-batch-events.js";
import { StreamController } from "./stream.controller.js";
import { StreamRegistry } from "./stream-registry.service.js";

// Stream de eventos al navegador (F8.6). Solo en AppModule: el worker no
// tiene HTTP ni conexiones que atender. El worker sí EMITE (sus escrituras
// pasan por cards.repository.ts), y este módulo lo escucha desde la API.
@Module({
  imports: [CardsModule],
  controllers: [StreamController],
  // ChatRepository y no ChatService (F10.8): el listener solo lee una fila de
  // chats, y el servicio arrastra la IA, los créditos y la voz de marca. Lo
  // mismo ImageGenerationsRepository (F12 PR10): el listener lee el lote de una
  // imagen suelta, no necesita al generador.
  providers: [
    StreamRegistry,
    CardListener,
    ChatRepository,
    ImageGenerationsRepository,
    ImageBatchEvents,
    CardChangeEvents,
  ],
  // F12 PR11b: los avisos en proceso, para Telegram.
  exports: [ImageBatchEvents, CardChangeEvents],
})
export class RealtimeModule {}
