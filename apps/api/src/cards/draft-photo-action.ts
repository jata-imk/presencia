import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { NETWORK_LABELS } from "@presencia/shared";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import { CardMediaService } from "./card-media.service.js";
import { CardsService } from "./cards.service.js";
import { pickCard, refOf } from "./draft-target.js";
import { photoProposal, type PhotoData } from "./photo-placement.js";

// `poner_imagen` (F12.9 PR6): las fotos que el creator mandó en el chat, tal cual, en
// un borrador que ya existe. En uno nuevo las pone la tool que lo crea
// (publication-card.tools.ts). No gasta cuota ni publica nada, y se cambia en el
// mismo borrador, así que de fábrica no pregunta.

@Injectable()
export class DraftPhotoAction implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(CardMediaService) private readonly media: CardMediaService,
  ) {}

  onModuleInit(): void {
    this.registry.register<PhotoData>("poner_imagen", {
      prepare: async ({ userId, chatId, findImage }, input) => {
        const card = pickCard(
          await this.cards.candidates(userId, chatId, refOf(input.borrador)),
          input.borrador,
        );
        if ("kind" in card) return card;
        return photoProposal({
          card,
          refs: input.imagenes ?? [],
          slide: input.slide,
          findImage,
          alreadyHas: (photos) => this.media.alreadyHas(userId, card.content, photos),
        });
      },
      run: async ({ userId, chatId }, { cardId, photos, slots }) => {
        const { card, placed, error } = await this.media.placePhotos(
          userId,
          cardId,
          photos.map((photo, i) => ({ photo, slot: slots[i] ?? null })),
          chatId,
        );
        if (error) {
          if (placed === 0) throw error;
          // Hecha a medias, y lo dice: con «Reintentar» pondría otra vez las que ya entraron.
          console.error("[cards] No se pudieron poner todas las fotos:", error);
          return {
            result: `Puse ${String(placed)} de ${String(photos.length)} imágenes. Las demás no se pudieron: ponlas tú en el borrador.`,
            chatIds: [],
          };
        }
        const network = card ? ` de ${NETWORK_LABELS[card.network]}` : "";
        return {
          result:
            photos.length === 1
              ? `Puse tu imagen en el borrador${network}.`
              : `Puse tus ${String(photos.length)} imágenes en el borrador${network}, en ese orden.`,
          chatIds: [],
        };
      },
    });
  }
}
