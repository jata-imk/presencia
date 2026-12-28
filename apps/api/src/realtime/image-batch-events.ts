import { Injectable } from "@nestjs/common";
import type { ImageBatchChanged } from "./card-events.js";
import { ChangeEvents } from "./change-events.js";

// F12 PR11b (ADR-030): un lote de imagen suelta cambió. Telegram entrega la foto
// cuando termina (telegram/telegram-images.service.ts).

@Injectable()
export class ImageBatchEvents extends ChangeEvents<ImageBatchChanged> {}
