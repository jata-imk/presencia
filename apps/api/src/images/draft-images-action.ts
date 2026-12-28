import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from "@nestjs/common";
import { NETWORK_LABELS, requestedImages } from "@presencia/shared";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import { CardsService } from "../cards/cards.service.js";
import { isGenerating, pickCard, refOf } from "../cards/draft-target.js";
import {
  draftImagesProposal,
  draftImagesRequest,
  type DraftImagesData,
} from "./draft-images-request.js";
import { ImageGenerationService } from "./image-generation.service.js";

// `generar_imagenes` (F12.9 PR6, ADR-026): las imágenes que le faltan a un borrador,
// por el mismo motor que su botón: misma cuota, mismo estilo y misma referencia.
// Rehacer la respuesta no las vuelve a generar (`once`).

@Injectable()
export class DraftImagesAction implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(ImageGenerationService) private readonly images: ImageGenerationService,
  ) {}

  onModuleInit(): void {
    this.registry.register<DraftImagesData>("generar_imagenes", {
      once: true,
      prepare: async ({ userId, chatId }, input) => {
        const card = pickCard(
          await this.cards.candidates(userId, chatId, refOf(input.borrador)),
          input.borrador,
        );
        if ("kind" in card) return card;
        return draftImagesProposal({
          card,
          descripcion: input.descripcion,
          config: await this.images.config(userId, card.chatId),
          percentOf: async (count) => {
            const { percent, quota } = await this.images.quote(userId, count);
            return quota ? null : percent;
          },
        });
      },
      run: async ({ userId, chatId }, { cardId, descripcion, count }) => {
        const [card] = await this.cards.candidates(userId, chatId, cardId);
        if (!card) throw new NotFoundException("Esa publicación ya no existe.");
        const network = NETWORK_LABELS[card.network];
        if (isGenerating(card)) {
          throw new ConflictException("Ya se está generando una imagen en ese borrador.");
        }
        const request = draftImagesRequest(
          card,
          descripcion,
          await this.images.config(userId, card.chatId),
        );
        if (!request) throw new ConflictException("Ese borrador ya no tiene imágenes por generar.");
        const now = requestedImages(request);
        if (now > count) {
          throw new ConflictException(
            `Ahora le faltan ${String(now)} imágenes y la tarjeta decía ${String(count)}. Pídemelo otra vez.`,
          );
        }
        await this.images.request(userId, card.id, request);
        return {
          result: `Estoy generando ${now === 1 ? "la imagen" : `las ${String(now)} imágenes`} de tu borrador de ${network}. ${now === 1 ? "Aparece" : "Aparecen"} ahí en cuanto ${now === 1 ? "esté lista" : "estén listas"}.`,
          chatIds: [],
        };
      },
    });
  }
}
