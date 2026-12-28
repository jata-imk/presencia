// Los borradores de un caso (F12.9 PR6), vivos mientras corre: el que crea el modelo
// en un paso lo programa en el siguiente. Las respuestas salen de la lógica de
// producción (schedule-request.ts, draft-images-request.ts, photo-placement.ts); de
// mentira solo son la base, la red y el generador.

import { randomUUID } from "node:crypto";
import {
  imageStyleDef,
  placeImage,
  slidesOf,
  withSlides,
  type AppActionInput,
  type CardContent,
  type CardStatus,
  type ChannelAccountDto,
  type PublicationCardDto,
  type SocialNetwork,
  type StyleReference,
} from "@presencia/shared";
import type { PreparedAction } from "../../src/assistant-actions/action-registry.js";
import { pickCard, refOf } from "../../src/cards/draft-target.js";
import { photoProposal, type PhotoData } from "../../src/cards/photo-placement.js";
import { NEARBY_MS, scheduleProposal } from "../../src/cards/schedule-request.js";
import { draftImagesProposal } from "../../src/images/draft-images-request.js";
import type { ReferenceFinder } from "../../src/images/find-reference.js";

/** Un borrador que ya estaba en la conversación. */
export interface SuiteDraft {
  id: string;
  network: SocialNetwork;
  content: CardContent;
  status?: CardStatus;
  /** ISO 8601 UTC. */
  scheduledAt?: string;
}

const account = (network: SocialNetwork): ChannelAccountDto => ({
  id: `cuenta-${network}`,
  network,
  displayName: "Taller Nube",
  status: "active",
});
const ACCOUNTS = (["instagram", "facebook", "linkedin", "x", "threads"] as const).map(account);

export const cardOf = (draft: SuiteDraft): PublicationCardDto => ({
  id: draft.id,
  chatId: "chat",
  archetype: draft.content.archetype,
  network: draft.network,
  status: draft.status ?? "draft",
  content: draft.content,
  groupId: null,
  scheduledAt: draft.scheduledAt ?? null,
  publishedAt: null,
  socialAccountId: draft.scheduledAt ? `cuenta-${draft.network}` : null,
  postUrl: null,
  errorMessage: null,
  updatedAt: "2026-01-01T00:00:00.000Z",
  imageJob: null,
  assetStyles: {},
  styleReferenceState: null,
});

export class DraftWorld {
  readonly cards: PublicationCardDto[];
  /** Las fotos que quedaron puestas, en orden: el id del adjunto o de la propuesta. */
  readonly placed: string[] = [];
  findImage: ReferenceFinder = () => Promise.resolve("no-encontrada");

  constructor(
    drafts: readonly SuiteDraft[],
    private readonly now: Date,
    private readonly timezone: string,
  ) {
    this.cards = drafts.map(cardOf);
  }

  add(network: SocialNetwork, content: CardContent): PublicationCardDto {
    const card = cardOf({ id: randomUUID(), network, content });
    this.cards.push(card);
    return card;
  }

  place(cardId: string, photos: readonly { photo: StyleReference; slot: string | null }[]) {
    const card = this.cards.find(({ id }) => id === cardId)!;
    for (const { photo, slot } of photos) {
      const assetId = randomUUID();
      const slide = slot ?? randomUUID();
      if (!slot)
        card.content = withSlides(card.content, [...slidesOf(card.content), { id: slide }]);
      card.content = placeImage(card.content, assetId, slide);
      this.placed.push("attachmentId" in photo ? photo.attachmentId : photo.assetId);
    }
    return { card, placed: photos.length, error: null };
  }

  async prepare(input: AppActionInput): Promise<PreparedAction<unknown>> {
    const ref = refOf(input.borrador);
    const card = pickCard(
      ref ? this.cards.filter(({ id }) => id.startsWith(ref.toLowerCase())) : this.cards,
      input.borrador,
      input.accion === "programar_borrador",
    );
    if ("kind" in card) return card;
    switch (input.accion) {
      case "programar_borrador":
        return scheduleProposal({
          input,
          card,
          accounts: ACCOUNTS,
          now: this.now,
          timezone: this.timezone,
          nearby: (at) =>
            Promise.resolve(
              this.cards.filter(
                ({ status, scheduledAt }) =>
                  status === "scheduled" &&
                  Math.abs(Date.parse(scheduledAt!) - at.getTime()) < NEARBY_MS,
              ),
            ),
          imageNote: () => Promise.resolve("Con la imagen del borrador"),
        });
      case "generar_imagenes":
        return draftImagesProposal({
          card,
          descripcion: input.descripcion,
          config: { generators: [], defaultGenerator: "suite" },
          percentOf: (count) => Promise.resolve(count * 2),
        });
      default:
        return photoProposal({
          card,
          refs: input.imagenes ?? [],
          slide: input.slide,
          findImage: this.findImage,
          alreadyHas: () => Promise.resolve(false),
        });
    }
  }

  /** Lo que pasa cuando se hace sin preguntar. */
  run(input: AppActionInput, data: unknown): void {
    const { cardId, photos, slots } = data as PhotoData;
    if (input.accion === "poner_imagen") {
      this.place(
        cardId,
        photos.map((photo, i) => ({ photo, slot: slots[i] ?? null })),
      );
    }
    if (input.accion === "generar_imagenes") {
      this.cards.find(({ id }) => id === cardId)!.imageJob = {
        id: randomUUID(),
        status: "generating",
        kind: "generate",
        aspectRatio: "4:5",
        style: imageStyleDef(null).id,
        assetIds: [],
        startedAt: new Date().toISOString(),
      };
    }
  }
}
