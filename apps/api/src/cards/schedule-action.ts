import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from "@nestjs/common";
import { NETWORK_LABELS, type PublicationCardDto } from "@presencia/shared";
import {
  ActionRegistry,
  OutcomeUnknownError,
  type ActionContext,
} from "../assistant-actions/action-registry.js";
import { ChannelsService } from "../channels/channels.service.js";
import { safeName } from "../chat/attachment-context.js";
import { DEFAULT_TIMEZONE } from "../chat/today.js";
import { fechaLocal } from "../metrics/hora-local.js";
import { ProfileRepository } from "../profile/profile.repository.js";
import { CardMediaService } from "./card-media.service.js";
import { AmbiguousScheduleException, CardsService } from "./cards.service.js";
import { pickCard, refOf } from "./draft-target.js";
import {
  clashes,
  longDateTime,
  NEARBY_MS,
  scheduleProposal,
  staleReason,
  type ScheduleData,
} from "./schedule-request.js";

// `programar_borrador` (F12.9 PR6, ADR-033): por el mismo `CardsService.schedule`
// del Calendario. Siempre pide el botón (`allowsAlways: false`), y al darle clic se
// revisa otra vez: la tarjeta pudo quedarse días esperando.

@Injectable()
export class ScheduleAction implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(CardsService) private readonly cards: CardsService,
    @Inject(CardMediaService) private readonly media: CardMediaService,
    @Inject(ChannelsService) private readonly channels: ChannelsService,
    @Inject(ProfileRepository) private readonly profiles: ProfileRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register<ScheduleData>("programar_borrador", {
      prepare: async ({ userId, chatId }, input) => {
        const [candidates, accounts, timezone] = await Promise.all([
          this.cards.candidates(userId, chatId, refOf(input.borrador)),
          this.channels.listAccounts(userId),
          this.timezoneOf(userId),
        ]);
        const card = pickCard(candidates, input.borrador, true);
        if ("kind" in card) return card;
        return scheduleProposal({
          input,
          card,
          accounts,
          now: new Date(),
          timezone,
          nearby: (at) => this.nearby(userId, at),
          imageNote: () => this.imageNote(userId, card),
        });
      },
      run: (context, data) => this.run(context, data),
    });
  }

  private async run({ userId, chatId }: ActionContext, data: ScheduleData) {
    const at = new Date(data.scheduledAt);
    const [[card], nearby, timezone] = await Promise.all([
      this.cards.candidates(userId, chatId, data.cardId),
      this.nearby(userId, at),
      this.timezoneOf(userId),
    ]);
    if (!card) throw new NotFoundException("Esa publicación ya no existe.");
    const stale = staleReason(
      card,
      data,
      nearby.filter((other) => clashes(other, card, at)),
    );
    if (stale) throw new ConflictException(stale);
    try {
      const saved = await this.cards.schedule(
        userId,
        card.id,
        { socialAccountId: data.socialAccountId, scheduledAt: data.scheduledAt },
        data.from,
      );
      // La canceló mientras la red contestaba. `schedule` intentó deshacer el post, y
      // no dice si pudo: sin «Reintentar», para no publicarlo dos veces.
      if (saved.status !== "scheduled") {
        throw new OutcomeUnknownError(
          "La publicación cambió mientras la programaba, y ya no aparece programada. Revísala antes de pedirlo otra vez.",
        );
      }
    } catch (error) {
      if (error instanceof AmbiguousScheduleException) {
        throw new OutcomeUnknownError(
          "No pudimos confirmar si quedó programada. Revisa la publicación antes de pedirlo otra vez, para no duplicarla.",
        );
      }
      // La red no respondió, y lo dice con sus palabras: se puede reintentar.
      if (error instanceof HttpException && error.getStatus() >= 500) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
    const verb = data.from.status === "scheduled" ? "Moví" : "Programé";
    return {
      result: `${verb} tu publicación de ${NETWORK_LABELS[card.network]} para el ${longDateTime(at, timezone)}.`,
      chatIds: [],
      link: `/calendario?d=${fechaLocal(at, timezone).dia}`,
    };
  }

  private nearby(userId: string, at: Date): Promise<PublicationCardDto[]> {
    // Un ms menos por lado: a los 30 minutos exactos ya no se avisa, como en el drawer.
    const reach = NEARBY_MS - 1;
    return this.cards.findConflicts(
      userId,
      new Date(at.getTime() - reach),
      new Date(at.getTime() + reach),
    );
  }

  /** Con qué imagen sale: el creator la confirma sin abrir el borrador. */
  private async imageNote(userId: string, { content }: PublicationCardDto): Promise<string> {
    const [first, ...rest] = content.assetIds;
    if (!first) return "";
    if (rest.length > 0) return `Carrusel de ${String(content.assetIds.length)} imágenes`;
    const name = await this.media.ownPhotoName(userId, first);
    return name ? `Con tu foto «${safeName(name, 60)}»` : "Con la imagen del borrador";
  }

  private async timezoneOf(userId: string): Promise<string> {
    return (await this.profiles.findById(userId))?.timezone ?? DEFAULT_TIMEZONE;
  }
}
