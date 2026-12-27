import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  IMAGE_ASPECT_OPTIONS,
  IMAGE_ASPECT_RATIOS,
  IMAGE_JOB_STALE_MS,
  IMAGES_PER_GENERATION,
  NETWORK_MAX_IMAGES,
  RESTYLE_CONCURRENCY,
  assetIdsOfSlides,
  carouselAspect,
  editChangesStyle,
  FIRST_SLIDE_ID,
  imageStyleDef,
  placeImage,
  proposalImages,
  sameStyleReference,
  STYLE_REFERENCE_GONE,
  styleReferenceOf,
  styleReferencesFor,
  type ChatProposalImages,
  type CardContent,
  type CarouselSlide,
  type CardImageJob,
  type EditCardImageBody,
  type GenerateCardImageBody,
  type GenerateChatImageBody,
  type GenerateLibraryImageBody,
  type ImageAspectRatio,
  type ImageStyle,
  type ImageQuoteDto,
  type ImagesConfigDto,
  type LibraryGenerationDto,
  type LibraryGenerationStatus,
  type PublicationCardDto,
  type ImageReference,
  type RestyleCarouselBody,
  type SameStyle,
  type StyleReference,
  jobGenerator,
} from "@presencia/shared";
import { AiUsageService } from "../ai/ai-usage.service.js";
import type { DirectImageResult } from "./image.tool.js";
import type { AssetMetadata } from "../assets/assets.repository.js";
import { AssetsService } from "../assets/assets.service.js";
import { AttachmentsService } from "../attachments/attachments.service.js";
import { BrandVoiceRepository } from "../brand-voice/brand-voice.repository.js";
import { NOT_EDITABLE_MESSAGE } from "../cards/card-media.service.js";
import {
  CardsRepository,
  EDITABLE_CARD_STATUSES,
  type CardRow,
} from "../cards/cards.repository.js";
import { toDto } from "../cards/cards.service.js";
import { CreditsService } from "../credits/credits.service.js";
import {
  flatActionPercentOfQuota,
  flatActionsPercentOfQuota,
  quoteFlatAction,
} from "../credits/rate-card.js";
import { DbService, type Tx } from "../db/db.service.js";
import { BossService } from "../jobs/boss.service.js";
import { ProfileRepository } from "../profile/profile.repository.js";
import { fitToAspect, nearestAspect, shrinkReference } from "./image-fit.js";
import {
  ImageGenerationsRepository,
  type ImageGenerationRow,
  type LooseOrigin,
} from "./image-generations.repository.js";
import { generatorOfSlot, isStale, toLibraryGeneration } from "./library-generation.js";
import { CHAT_ORIGIN, LIBRARY_ORIGIN, isLooseOrigin } from "./origins.js";
import {
  composeEditPrompt,
  composeImagePrompt,
  composeInspiredPrompt,
  composeStyleConvertPrompt,
  withStyleReferences,
} from "./image-prompt.js";
import { knownGenerator, sameGenerator } from "./image-models.js";
import {
  ImageReferenceGoneException,
  referenceOfOutput,
  referenceOfRow,
} from "./image-reference.js";
import {
  IMAGE_PROVIDERS,
  type ImageGenerator,
  type ImageProvider,
  type ImageProviders,
  type ReferenceImage,
} from "./image-provider.js";

// Generar la imagen de una card (F10 PR3, ADR-025), y desde F12 la imagen
// suelta, sin card: la de Biblioteca (PR 10) y la que se pide desde una
// propuesta del asistente en el chat (PR 11).
//
// El request no dibuja: una imagen tarda de 10 a 60 segundos, y un request
// abierto ese rato queda a merced del timeout del nginx de enfrente. El POST
// valida, anuncia el cobro, deja el trabajo "generando" y encola; el worker
// dibuja, guarda, cobra y cierra el trabajo. Las dos puntas avisan al stream
// (F8.6), así que el navegador ve el cambio solo.
//
// Lo que cambia entre las dos es dónde vive el trabajo:
//  - En una card, en su `image_job`: es el candado contra el doble click, el
//    estado que ve el panel y la puerta del cobro (`isImageJobCurrent`).
//  - En la suelta no hay card. El trabajo son sus filas de `image_generations`
//    (`origin` 'library' o 'chat'): un índice parcial es el candado (uno por
//    usuario en Biblioteca, uno por propuesta en el chat), la fila pendiente
//    y viva es la puerta del cobro, y el aviso sale por lote (`image-batch`).
// Lo que dibuja y cobra (`generateOne`) es el mismo para las dos.

const REASON = "image_generation" as const;

/** El tope más alto de imágenes de un trabajo: el carrusel más largo de las redes. */
const MAX_BATCH_IMAGES = Math.max(...Object.values(NETWORK_MAX_IMAGES));

/**
 * F12 PR11: cuántas imágenes del chat puede tener un usuario en vuelo a la
 * vez. El diseño trae dos opciones por respuesta ("genera las dos"); uno más
 * de holgura. Biblioteca no cuenta aquí: tiene su propio candado de una.
 */
export const MAX_CHAT_IN_FLIGHT = 3;

/**
 * El 409 del tope de `MAX_CHAT_IN_FLIGHT`, aparte de los demás 409 (la
 * propuesta "acaba de terminar"): la directa le dice al modelo "tope" solo
 * con este, y no cuando es otra cosa.
 */
export class ChatImageCapException extends ConflictException {
  constructor() {
    super(`Ya tienes ${MAX_CHAT_IN_FLIGHT} imágenes generándose. Espera a que termine una.`);
  }
}

/** La cola. La registra ImagesJobs (worker o WORKER_INLINE); la API solo encola. */
export const IMAGE_QUEUE = "images.generate";

/**
 * Techo del job: las imágenes de un trabajo van en paralelo (los slides de un
 * carrusel; «Aplicar a todo» va de 3 en 3 y renueva su corte con cada imagen), y gpt-image tarda hasta ~2 min en los prompts pesados. pg-boss no mata al handler al expirar; esto solo acota
 * cuánto tapa la cola un job colgado. Menor que IMAGE_JOB_STALE_MS (5 min):
 * cuando la card da el trabajo por muerto, la cola ya lo soltó.
 */
export const IMAGE_JOB_EXPIRE_SECONDS = 4 * 60;

/**
 * Lo que viaja en el job. Declarado como tipo y usado al encolar, no armado
 * como literal: `enqueue<T>` infiere T del literal y una llave mal escrita
 * compilaría (la cicatriz de ManualRefreshJob, F9.6).
 */
export interface ImageGenerationJob {
  userId: string;
  /**
   * Null en la imagen suelta (F12 PR10). El worker no se guía por esto sino
   * por el `origin` de las filas del lote; va igual para leer la cola a ojo.
   */
  cardId: string | null;
  batchId: string;
}

/**
 * A dónde va una imagen que se dibuja: lo que `generateOne` necesita saber de
 * la card, o de su ausencia. Así el dibujo y el cobro son una sola ruta para
 * la card y la suelta.
 */
interface ImageTarget {
  /** Dónde nace el asset; null en la suelta. */
  cardId: string | null;
  chatId: string | null;
  /**
   * F12 PR11: el chat con que nace el asset, resuelto dentro de su
   * transacción y antes de la puerta del cobro: bloquea el chat para que no
   * se borre mientras se guarda, y da null si ya se borró (la imagen se
   * queda sin chat en vez de tronar contra la FK). Solo la suelta del chat;
   * sin esto se usa `chatId` tal cual.
   */
  lockChat?(tx: Tx): Promise<string | null>;
  /** La proporción ya resuelta (la del carrusel ahora, o la que se pidió). */
  aspectRatio: ImageAspectRatio;
  /** El texto alternativo con que nace el asset. */
  alt: string | undefined;
  /**
   * La puerta del cobro, dentro de la transacción del asset: si este trabajo
   * sigue siendo el que el usuario espera. Si no (se dio por muerto mientras
   * dibujaba), la imagen se guarda pero no se cobra.
   */
  isCurrent(tx: Tx, row: ImageGenerationRow): Promise<boolean>;
}

type ImageOutcome = { status: "succeeded"; assetId: string } | { status: "failed" | "blocked" };

/**
 * Una imagen que sale del lote de una card y a dónde va: un slide, o la
 * imagen sola de una card que no es carrusel (null). No confundir con la
 * imagen suelta de Biblioteca (F12 PR10), que no tiene card ni slide.
 */
export interface ImagePlacement {
  assetId: string;
  slideId: string | null;
}

/** Una fila que se va a pedir: su prompt compuesto y su slide. */
interface RequestedImage {
  prompt: string;
  /** F12: lo que pidió el creator, sin componer. Null en una edición. */
  description: string | null;
  slideId: string | null;
  /**
   * La imagen de partida de una edición. Por imagen y no por trabajo (PR C
   * del pulido post-F12.7): «Aplicar a todo» edita cada slide desde SU imagen.
   */
  parentAssetId?: string | null;
}

/** La imagen de partida de una fila, leída, con el alt que hereda una edición. */
interface LoadedReference {
  image: ReferenceImage;
  alt: string | undefined;
}

/** Lo que comparten las imágenes de un lote de card, además de su propia imagen de partida. */
interface BatchReferences {
  /**
   * La imagen que eligió el creator para la card. Perezosa y una sola vez: un
   * carrusel de 10 la leía diez veces. Lanza si ya no está.
   */
  chosen?: () => Promise<LoadedReference>;
  /** Los otros slides del mismo estilo. */
  style: ReferenceImage[];
}

/** Los slides si la card es carrusel; null si es imagen suelta. */
function slidesIn(content: CardContent): CarouselSlide[] | null {
  return content.archetype !== "video_script" && content.slides ? content.slides : null;
}

/** Las cards que llevan imagen. El guion de video espera un video, no una foto. */
function acceptsImage(content: CardContent): boolean {
  return content.archetype === "visual_first" || content.archetype === "text_first";
}

@Injectable()
export class ImageGenerationService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(CardsRepository) private readonly cards: CardsRepository,
    @Inject(ImageGenerationsRepository) private readonly generations: ImageGenerationsRepository,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(AttachmentsService) private readonly attachments: AttachmentsService,
    @Inject(CreditsService) private readonly credits: CreditsService,
    @Inject(AiUsageService) private readonly aiUsage: AiUsageService,
    @Inject(BrandVoiceRepository) private readonly brandVoice: BrandVoiceRepository,
    @Inject(ProfileRepository) private readonly profile: ProfileRepository,
    @Inject(BossService) private readonly boss: BossService,
    @Inject(IMAGE_PROVIDERS) private readonly providers: ImageProviders,
  ) {}

  /** El precio que anuncia el botón (siempre en %, nunca en unidades) y los generadores. */
  async config(userId: string, chatId: string | null = null): Promise<ImagesConfigDto> {
    const { tier } = await this.credits.getQuotaStatusDto(userId);
    const voice = await this.dbService.runWithTenant(userId, (tx) =>
      this.brandVoice.findForChat(tx, chatId),
    );
    const { generator, chosen, retired } = await this.defaultGenerator(userId);
    return {
      generatePercent: flatActionsPercentOfQuota(REASON, IMAGES_PER_GENERATION, tier),
      editPercent: flatActionPercentOfQuota(REASON, tier),
      generators: this.providers.generators.map(({ id, name, strength }) => ({
        id,
        name,
        strength,
      })),
      defaultGenerator: generator.id,
      generatorChosen: chosen,
      retiredGenerator: retired,
      // "Generar las n que faltan", redondeado una vez sobre el total.
      batchPercents: Array.from({ length: MAX_BATCH_IMAGES }, (_, i) =>
        flatActionsPercentOfQuota(REASON, i + 1, tier),
      ),
      // El mismo que usa `request` cuando el body no trae estilo. Por chat
      // (F12.7): el de la voz de su carpeta, si tiene una propia.
      defaultStyle: imageStyleDef(voice?.imageStyle as ImageStyle | null).id,
    };
  }

  /** Configuración: con cuál se hacen las imágenes cuando no se pide otro. */
  async setDefaultGenerator(userId: string, id: string): Promise<string> {
    const generator = this.requireGenerator(id);
    await this.profile.update(userId, { imageGenerator: generator.id });
    return generator.id;
  }

  /**
   * Lo que cuestan `count` imágenes de un golpe y si la cuota alcanza para
   * todas (2026-12-24, programar un lote con imágenes pendientes). No aparta
   * nada: el cobro sigue siendo por imagen entregada, y el gate de `startJob`
   * vuelve a mirar al pedir cada card.
   */
  async quote(userId: string, count: number): Promise<ImageQuoteDto> {
    const { tier } = await this.credits.getQuotaStatusDto(userId);
    return {
      count,
      percent: flatActionsPercentOfQuota(REASON, count, tier),
      quota: await this.credits.quotaIfShort(userId, quoteFlatAction(REASON) * count),
    };
  }

  /**
   * "Generar imagen": deja la card generando y encola. Idempotente contra el
   * doble click: si ya hay un trabajo corriendo, contesta la card tal como
   * está en vez de un error — volver a apretar un botón que trabaja no es una
   * falla del usuario.
   */
  async request(
    userId: string,
    cardId: string,
    body: GenerateCardImageBody,
  ): Promise<PublicationCardDto> {
    const generator = await this.requestedGenerator(userId, body.generator);
    const card = await this.loadEditableCard(userId, cardId);
    if (!IMAGE_ASPECT_OPTIONS[card.network].includes(body.aspectRatio)) {
      throw new BadRequestException("Esa proporción no se usa en esta red.");
    }
    const content = card.content as CardContent;
    // F10.6: un carrusel tiene UNA proporción para todos sus slides (la que
    // eligió en "Recorte"); la del body solo aplica a la imagen suelta.
    const aspectRatio = slidesIn(content)
      ? carouselAspect(content, card.network)
      : body.aspectRatio;

    const slides = slidesIn(content);
    const reference = styleReferenceOf(content);
    const { voice, assetStyles, referenceState } = await this.dbService.runWithTenant(
      userId,
      async (tx) => ({
        voice: await this.brandVoice.findForChat(tx, card.chatId),
        assetStyles:
          slides && !reference ? await this.cards.assetStyles(tx, assetIdsOfSlides(slides)) : {},
        referenceState: (await this.cards.styleReferenceStates(tx, [card])).get(card.id),
      }),
    );
    // La imagen que eligió ya no está: se dice, y no se dibuja con otro estilo
    // en su lugar. `startJob` lo vuelve a revisar, con la imagen bloqueada.
    if (reference && !referenceState?.available) {
      throw new ImageReferenceGoneException(STYLE_REFERENCE_GONE);
    }
    // F10.6: el de esta imagen (chip del composer) o, si no, el de la voz del
    // chat donde nació la card (la de su carpeta o la default, F12.7). Se guarda
    // en el trabajo: el chip arranca en él, así "Regenerar" repite el estilo de
    // la imagen aunque el default haya cambiado.
    //
    // 2026-12-24: con una imagen de referencia en la card manda ella, también
    // sobre el `style` del body: el chip dice «Estilo de tu imagen», y elegir
    // otro la quita antes de llegar aquí.
    const style = reference
      ? null
      : (body.style ?? imageStyleDef(voice?.imageStyle as ImageStyle | null).id);
    const compose = (described: string) =>
      style
        ? composeImagePrompt(described, voice ?? null, style)
        : composeInspiredPrompt(described, voice ?? null);

    let images: RequestedImage[];
    let editedPrompt: string | undefined;
    // Los slides que ya están en este estilo, para que el nuevo parezca de la
    // misma serie. Los mismos para todo el lote.
    let styleReferenceAssetIds: string[] = [];
    if (slides) {
      // F10.6: un carrusel genera por slide, cada uno con SU prompt (se edita
      // con PATCH del slide antes de generar). F10.7: una imagen por slide,
      // también la portada (antes llevaba dos variantes).
      if (!body.slideIds) throw new BadRequestException("Elige qué slides generar.");
      const ids = [...new Set(body.slideIds)];
      const same: SameStyle = reference
        ? { reference, madeWith: referenceState?.assetIds ?? [] }
        : { style: style!, assetStyles };
      styleReferenceAssetIds = styleReferencesFor(slides, same, ids);
      images = ids.flatMap((id) => {
        const index = slides.findIndex((s) => s.id === id);
        if (index === -1) throw new NotFoundException("Ese slide ya no está en el carrusel.");
        const described = slides[index]!.imagePrompt?.trim() ?? "";
        if (described.length < 3) {
          throw new BadRequestException(
            `El slide ${String(index + 1)} todavía no dice qué imagen lleva.`,
          );
        }
        const prompt = compose(described);
        return Array.from({ length: IMAGES_PER_GENERATION }, () => ({
          prompt,
          description: described,
          slideId: id,
        }));
      });
    } else {
      if (body.slideIds) throw new BadRequestException("Esta publicación no es un carrusel.");
      if (!body.prompt) throw new BadRequestException("Escribe qué imagen quieres.");
      const prompt = compose(body.prompt);
      // FIRST_SLIDE_ID y no null: si la card se vuelve carrusel mientras
      // genera, la imagen sigue yendo a ESTE slide aunque ya no sea la portada.
      const description = body.prompt.trim();
      images = Array.from({ length: IMAGES_PER_GENERATION }, () => ({
        prompt,
        description,
        slideId: FIRST_SLIDE_ID,
      }));
      // El prompt editado se guarda en la card: la próxima vez la card muestra
      // lo que de verdad se generó, no la sugerencia original del chat.
      editedPrompt =
        "imagePrompt" in content && content.imagePrompt === body.prompt ? undefined : body.prompt;
    }

    return this.startJob(userId, cardId, {
      kind: "generate",
      generator,
      aspectRatio,
      style: style ?? undefined,
      drawnStyle: style,
      cardReference: reference,
      ...(reference ? { reference: { image: reference, chatId: card.chatId } } : {}),
      styleReferenceAssetIds,
      images,
      slideIds: [...new Set(images.map((i) => i.slideId!))],
      instruction: null,
      editedPrompt,
    });
  }

  /**
   * "Más cálida", "sin gente": edita la imagen elegida, con ella como
   * referencia. Una imagen, no dos: la instrucción ya dice qué cambiar.
   * Queda como hija de la elegida (`parent_asset_id`): el historial de
   * versiones y Biblioteca muestran de dónde salió.
   */
  async requestEdit(
    userId: string,
    cardId: string,
    body: EditCardImageBody,
  ): Promise<PublicationCardDto> {
    const generator = await this.requestedGenerator(userId, body.generator);
    const card = await this.loadEditableCard(userId, cardId);
    const content = card.content as CardContent;
    const slides = slidesIn(content);
    if (!slides && body.slideId) {
      throw new BadRequestException("Esta publicación no es un carrusel.");
    }
    // En un carrusel se ajusta la imagen de un slide (la portada si no dice
    // cuál), y la edición vuelve a ESE slide.
    const slide = slides ? slides.find((s) => s.id === (body.slideId ?? slides[0]!.id)) : null;
    if (slides && !slide) throw new NotFoundException("Ese slide ya no está en el carrusel.");
    const parentId = slide ? slide.assetId : content.assetIds[0];
    if (!parentId) {
      throw new BadRequestException("Primero genera o sube una imagen para poder ajustarla.");
    }
    // El padre sale del contenido de la card: que esté puesta basta, nazca
    // donde haya nacido (F12 PR5: una traída de Biblioteca también se ajusta,
    // y la edición nace en esta card con su padre en otra).
    const { parent, parentStyle } = await this.dbService.runWithTenant(userId, async (tx) => ({
      parent: await this.assets.find(tx, parentId),
      parentStyle: (await this.cards.assetStyles(tx, [parentId]))[parentId] ?? null,
    }));
    if (!parent) {
      throw new NotFoundException("No encontramos la imagen que quieres ajustar.");
    }
    const { width, height } = parent.metadata as AssetMetadata;
    // La proporción de la imagen que se edita, llevada a la más cercana que
    // usa la red: una foto subida en 3:2 se edita como 16:9 o 1:1, lo que
    // quede más cerca, y no se deforma a 4:5.
    const aspectRatio = slides
      ? carouselAspect(content, card.network)
      : nearestAspect(width, height, IMAGE_ASPECT_OPTIONS[card.network]);

    return this.startJob(userId, cardId, {
      kind: "edit",
      generator,
      aspectRatio,
      // La edición no aplica estilo (conserva el de su imagen), pero hereda el
      // del trabajo anterior: sin esto el chip de la card caía al default de
      // la voz y "Regenerar" después de ajustar cambiaba de estilo.
      style: (card.imageJob as CardImageJob | null)?.style,
      fromReference: (card.imageJob as CardImageJob | null)?.fromReference,
      // En su fila va el de la imagen que se ajusta, no el del trabajo: una
      // portada «más cálida» sigue siendo referencia de su estilo.
      drawnStyle: editChangesStyle(body.instruction) ? null : parentStyle,
      images: [
        {
          prompt: composeEditPrompt(body.instruction),
          // Lo que pidió ya está en `instruction`.
          description: null,
          slideId: slide?.id ?? FIRST_SLIDE_ID,
          parentAssetId: parentId,
        },
      ],
      slideIds: [slide?.id ?? FIRST_SLIDE_ID],
      instruction: body.instruction,
      editedPrompt: undefined,
    });
  }

  /**
   * Pulido post-F12.7, PR C: «Aplicar a las N imágenes». Pasa el carrusel
   * entero al estilo elegido CONSERVANDO cada imagen (decisión de Jose): cada
   * slide con imagen se edita con ella como referencia, también una foto
   * subida o traída de Biblioteca. Un trabajo para todos, con el cobro de
   * siempre por imagen que sale; cada una queda como versión de la anterior
   * (`parent_asset_id`, `kind` edit), así que Biblioteca la muestra en su
   * historial y no como imagen nueva.
   */
  async requestRestyle(
    userId: string,
    cardId: string,
    body: RestyleCarouselBody,
  ): Promise<PublicationCardDto> {
    const generator = await this.requestedGenerator(userId, body.generator);
    const card = await this.loadEditableCard(userId, cardId);
    const content = card.content as CardContent;
    const slides = slidesIn(content);
    if (!slides) throw new BadRequestException("Esta publicación no es un carrusel.");
    const asked = body.slideIds ? new Set(body.slideIds) : null;
    if (asked && [...asked].some((id) => !slides.some((s) => s.id === id))) {
      throw new NotFoundException("Ese slide ya no está en el carrusel.");
    }
    const withImage = slides.filter((s) => s.assetId && (!asked || asked.has(s.id)));
    if (withImage.length === 0) {
      throw new BadRequestException(
        "Este carrusel todavía no tiene imágenes a las que cambiarles el estilo.",
      );
    }
    const prompt = composeStyleConvertPrompt(body.style);
    return this.startJob(userId, cardId, {
      kind: "restyle",
      generator,
      aspectRatio: carouselAspect(content, card.network),
      // El chip del carrusel queda en el estilo nuevo, como tras «Generar».
      style: body.style,
      drawnStyle: body.style,
      images: withImage.map((slide) => ({
        prompt,
        description: null,
        slideId: slide.id,
        parentAssetId: slide.assetId!,
      })),
      slideIds: withImage.map((s) => s.id),
      // Lo que lee la tira de versiones y Biblioteca de dónde salió esta.
      instruction: `Estilo: ${imageStyleDef(body.style).name}`,
      editedPrompt: undefined,
    });
  }

  /**
   * F12 PR10: "Generar imagen" en Biblioteca. Una imagen sin card, que se
   * cobra igual que la de una card (mismo asiento, solo si se entrega).
   *
   * Una en vuelo por usuario (decisión con Jose): si ya hay una, se contesta
   * esa y no un error — el doble click, la segunda pestaña y la recarga ven
   * la que ya va, sin segundo cobro.
   */
  async requestLoose(
    userId: string,
    body: GenerateLibraryImageBody,
  ): Promise<LibraryGenerationDto> {
    return this.startLoose(userId, body, { kind: LIBRARY_ORIGIN });
  }

  /**
   * F12 PR11: "Generar" en una propuesta de imagen del asistente. La misma
   * suelta que la de Biblioteca (mismo asiento, solo si se entrega), con su
   * chat y su propuesta. El candado es por propuesta: el doble click y la
   * otra pestaña reciben la que ya va; otra propuesta del mismo chat (o la de
   * Biblioteca) puede ir a la vez.
   *
   * Pulido post-F12.7: si la propuesta parte de otra imagen, cada camino que
   * la genera («Generar», «Reintentar», «Otra versión», el botón de Telegram)
   * la repite, y la busca este servicio (`storedReference`), no quien llama.
   * Solo la directa nueva la pasa en `reference` (null = de cero): su mensaje todavía no se guarda.
   */
  async requestFromChat(
    userId: string,
    chatId: string,
    body: GenerateChatImageBody,
    reference?: ImageReference | null,
  ): Promise<LibraryGenerationDto> {
    await this.assertChatOwned(userId, chatId);
    // Sin estilo: en el chat no hay selector, va el de la voz (spec §4).
    return this.startLoose(
      userId,
      { description: body.description, aspectRatio: body.aspectRatio, generator: body.generator },
      { kind: CHAT_ORIGIN, chatId, requestId: body.requestId },
      {
        newVersion: body.newVersion === true,
        reference:
          reference === undefined
            ? () => this.storedReference(userId, chatId, body)
            : () => Promise.resolve(reference),
      },
    );
  }

  /**
   * Pulido post-F12.7: la imagen de la que parte una propuesta del chat; null
   * si se dibuja de cero. Primero lo que guardó el part, que es lo que el
   * bloque enseña; si su mensaje aún no se guarda, la última generación. Si el
   * bloque dice que parte de otra y aquí no aparece, no se adivina: 409. Una
   * que se borró es un 410.
   */
  private async storedReference(
    userId: string,
    chatId: string,
    body: GenerateChatImageBody,
  ): Promise<ImageReference | null> {
    const { output, latest } = await this.dbService.runWithTenant(userId, async (tx) => ({
      output: await this.generations.proposalOutput(tx, chatId, body.requestId),
      latest: await this.generations.latestForRequest(tx, chatId, body.requestId),
    }));
    const generated = latest ? referenceOfRow(latest) : "none";
    const proposed = output ? referenceOfOutput(output) : generated;
    // Una directa reusada cuya imagen de partida ya se había borrado guarda su
    // part sin ella: la fila es la que sabe que no era de cero.
    const stored = proposed === "none" && generated === "gone" ? "gone" : proposed;
    if (stored === "gone") throw new ImageReferenceGoneException();
    if (stored !== "none") return stored;
    if (body.withReference) {
      throw new ConflictException(
        "Espera a que termine la respuesta y vuelve a intentarlo: todavía no encontramos la imagen de la que parte.",
      );
    }
    return null;
  }

  /**
   * F12 PR11b: la generación que hoy representa a una propuesta (o null si
   * nunca se pidió). La directa y el botón "Generar" de Telegram la leen para
   * no cobrar dos veces una imagen que ya va o ya salió.
   *
   * Post-F12 PR3 (review): con versiones, no basta el último intento. Si va
   * en vuelo, es esa; si no, la elegida, si alguna sigue viva (es la que el
   * modelo lee como "lista", y la foto que se manda); si no, el último
   * intento. Sin esto, una versión nueva que falló o se borró hacía cobrar
   * otra imagen a quien el asistente le acababa de decir que ya la tenía.
   */
  async currentForProposal(
    userId: string,
    chatId: string,
    requestId: string,
  ): Promise<LibraryGenerationDto | null> {
    return (await this.currentWithReference(userId, chatId, requestId))?.generation ?? null;
  }

  /** `currentForProposal`, con la imagen de la que partió esa generación (null = de cero, o ya se borró). */
  private async currentWithReference(
    userId: string,
    chatId: string,
    requestId: string,
  ): Promise<{ generation: LibraryGenerationDto; reference: ImageReference | null } | null> {
    const rows = await this.dbService.runWithTenant(userId, (tx) =>
      this.generations.forRequest(tx, chatId, requestId),
    );
    const now = Date.now();
    const images = proposalImages(rows.map((row) => toLibraryGeneration(row, now)));
    if (!images) return null;
    const generation =
      images.latest.status === "generating" ? images.latest : (images.chosen ?? images.latest);
    const row = rows.find((r) => r.id === generation.id);
    const stored = row ? referenceOfRow(row) : "none";
    return { generation, reference: typeof stored === "string" ? null : stored };
  }

  /**
   * F12 PR11b (ADR-025): la generación directa del chat, la que pide la tool
   * sin clic. Es `requestFromChat` (candado por propuesta, cuota, tope de 3),
   * pero NUNCA lanza: lo que no sale es un motivo que la tool le dice al
   * modelo, y la propuesta queda con su "Generar".
   *
   * `reuse`: si la propuesta ya tiene una generación en esos estados, se
   * contesta esa y no se pide otra (no se cobra dos veces la misma imagen al
   * rehacer la respuesta). Si tiene una en otro estado (falló, la rechazaron,
   * la borraron), se pide otra: con lo que se pidió esa vez si
   * `keepRequested` (una propuesta anterior: el creator pudo editarla en la
   * web antes del clic, o elegir otro generador), o con `body` si no (la
   * directa de un mensaje que se rehace: reenviar el texto que el filtro ya
   * rechazó no sirve). El `generator` de `body` manda en los dos casos: es el
   * del chip «Crear una imagen».
   *
   * `reference`: la imagen de la que parte una directa nueva. Una propuesta
   * anterior (`keepRequested`) usa la suya, que ya está guardada.
   */
  async requestDirect(
    userId: string,
    chatId: string,
    body: GenerateChatImageBody,
    reuse: readonly LibraryGenerationStatus[],
    keepRequested: boolean,
    reference: ImageReference | null = null,
  ): Promise<DirectImageResult> {
    try {
      const found = await this.currentWithReference(userId, chatId, body.requestId);
      // Con la imagen de la que partió ELLA: al rehacer la respuesta el modelo
      // pudo nombrar otra, o ninguna, y el bloque no puede decir que salió de ahí.
      if (found && reuse.includes(found.generation.status)) return { kind: "reused", ...found };
      const current = found?.generation;
      // Uno que ya no está en la lista (o no se sabe cuál fue) es el
      // predeterminado, no un 400: aquí no hay quien elija otro, y el mensaje
      // del creator se quedaría sin su imagen.
      const asked = this.findGenerator(body.generator ?? null)?.id;
      const generation = await this.requestFromChat(
        userId,
        chatId,
        current && keepRequested
          ? {
              requestId: body.requestId,
              description: current.description,
              aspectRatio: current.aspectRatio,
              generator: asked ?? this.findGenerator(current.generator)?.id,
            }
          : { ...body, generator: asked },
        keepRequested ? undefined : reference,
      );
      return { kind: "started", generation };
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 402) {
        return { kind: "quota" };
      }
      if (error instanceof ChatImageCapException) return { kind: "full" };
      if (error instanceof ImageReferenceGoneException) return { kind: "reference-gone" };
      if (error instanceof ConflictException) {
        // "Acaba de terminar": otro pedido de la misma propuesta ganó. Si va
        // o ya salió, es esa; si terminó mal, no hay tope que decir.
        const won = await this.currentWithReference(userId, chatId, body.requestId).catch(
          () => null,
        );
        if (won && (won.generation.status === "generating" || won.generation.status === "done")) {
          return { kind: "reused", ...won };
        }
        return { kind: "error" };
      }
      console.error("[images] no se pudo pedir la imagen directa del chat:", error);
      return { kind: "error" };
    }
  }

  /**
   * F12 PR11b: las propuestas del chat que se mandaron a generar (van o
   * salieron) desde ese mensaje del creator: la regla de una directa por
   * mensaje al rehacer la respuesta (image.tool.ts `startedForMessage`).
   */
  async startedSinceMessage(userId: string, chatId: string, messageId: string): Promise<string[]> {
    return this.dbService.runWithTenant(userId, (tx) =>
      this.generations.requestIdsSinceMessage(
        tx,
        chatId,
        messageId,
        new Date(Date.now() - IMAGE_JOB_STALE_MS),
      ),
    );
  }

  /**
   * F12 PR11: lo que pinta el bloque de cada propuesta del chat al cargar (o
   * al resync): el último intento y las versiones vivas de cada una.
   */
  async chatGenerations(userId: string, chatId: string): Promise<LibraryGenerationDto[]> {
    await this.assertChatOwned(userId, chatId);
    const rows = await this.dbService.runWithTenant(userId, (tx) =>
      this.generations.forChat(tx, chatId),
    );
    const now = Date.now();
    return rows.map((row) => toLibraryGeneration(row, now));
  }

  /**
   * Post-F12 PR3: elegir una versión en la tira del bloque del chat. Avisa
   * al stream con su lote, así las otras pestañas la ven elegida.
   */
  async chooseChatVersion(
    userId: string,
    chatId: string,
    generationId: string,
  ): Promise<LibraryGenerationDto> {
    await this.assertChatOwned(userId, chatId);
    const row = await this.dbService.runWithTenant(userId, async (tx) => {
      const chosen = await this.generations.setChosen(tx, chatId, generationId);
      if (chosen) await this.generations.notifyBatch(tx, userId, chosen.batchId);
      return chosen;
    });
    if (!row) throw new NotFoundException("No encontramos esa versión de la imagen.");
    return toLibraryGeneration(row);
  }

  /**
   * F12 PR11a-2b: lo mismo que `chatGenerations`, por propuesta, para lo que
   * ve el modelo en cada turno (chat/image-context.ts). Sin chequeo de dueño:
   * el turno ya es del dueño del chat, y el RLS filtra. Nunca lanza: si la
   * lectura falla, `null`, y el modelo sabe que no conoce el estado.
   */
  async forChatContext(
    userId: string,
    chatId: string,
  ): Promise<Map<string, ChatProposalImages> | null> {
    try {
      const rows = await this.dbService.runWithTenant(userId, (tx) =>
        this.generations.forChat(tx, chatId),
      );
      const now = Date.now();
      const byRequest = new Map<string, LibraryGenerationDto[]>();
      for (const row of rows) {
        if (!row.requestId) continue;
        const list = byRequest.get(row.requestId) ?? [];
        list.push(toLibraryGeneration(row, now));
        byRequest.set(row.requestId, list);
      }
      return new Map(
        [...byRequest].flatMap(([requestId, generations]) => {
          const images = proposalImages(generations);
          return images ? [[requestId, images] as const] : [];
        }),
      );
    } catch (error) {
      console.warn("[images] No se pudieron leer las imágenes del chat para el contexto:", error);
      return null;
    }
  }

  private async assertChatOwned(userId: string, chatId: string): Promise<void> {
    const owned = await this.dbService.runWithTenant(userId, (tx) =>
      this.generations.chatIsOwned(tx, chatId),
    );
    if (!owned) throw new NotFoundException("No encontramos ese chat.");
  }

  /**
   * Lo común de las dos sueltas: componer el prompt, contestar la que ya va,
   * el gate de cuota, la fila con su candado y el encolado. Lo único que
   * cambia por origen es qué candado aplica (`LooseOrigin`).
   */
  private async startLoose(
    userId: string,
    body: GenerateLibraryImageBody,
    origin: LooseOrigin,
    {
      newVersion = false,
      reference: findReference,
    }: {
      newVersion?: boolean;
      /** La imagen de la que parte, si alguna. Se busca solo si de verdad se va a pedir otra. */
      reference?: () => Promise<ImageReference | null>;
    } = {},
  ): Promise<LibraryGenerationDto> {
    const generator = await this.requestedGenerator(userId, body.generator);
    // Sin red no hay qué acote la proporción: valen las tres. El schema ya lo
    // valida; esto cubre a quien llame al servicio sin pasar por el schema.
    if (!(IMAGE_ASPECT_RATIOS as readonly string[]).includes(body.aspectRatio)) {
      throw new BadRequestException("Esa proporción no está disponible.");
    }
    // La voz del chat de la propuesta (F12.7); en Biblioteca, la default.
    const voice = await this.dbService.runWithTenant(userId, (tx) =>
      this.brandVoice.findForChat(tx, origin.kind === CHAT_ORIGIN ? origin.chatId : null),
    );
    const description = body.description.trim();
    const findPending = (tx: Tx) =>
      origin.kind === CHAT_ORIGIN
        ? this.generations.findChatPending(tx, origin.chatId, origin.requestId)
        : this.generations.findLoosePending(tx);
    // La que ya hay y se contesta en vez de pedir otra: la que va en vuelo y,
    // en el chat, también la propuesta que ya salió (una pestaña vieja o sin
    // stream todavía muestra "Generar": sin esto se dibujaba y cobraba otra
    // vez la misma propuesta). Borrada, falló o rechazada sí piden otra.
    // Post-F12 PR3: «Otra versión» con la imagen lista (`newVersion`) sí quiere
    // otra: solo se contesta la que va en vuelo.
    const answerable = async (tx: Tx): Promise<ImageGenerationRow | null> => {
      if (origin.kind === CHAT_ORIGIN && !newVersion) {
        const latest = await this.generations.latestForRequest(tx, origin.chatId, origin.requestId);
        if (latest?.status === "succeeded" && latest.assetId) return latest;
      }
      const pending = await findPending(tx);
      return pending && !isStale(pending, Date.now()) ? pending : null;
    };

    // Si ya va una, se contesta esa ANTES del gate de cuota: el segundo click
    // de alguien que quedó justo de cuota debe ver su imagen en camino, no un
    // 402 (review del PR 10a). La carrera entre dos que llegan a la vez la
    // resuelve el índice, más abajo.
    const existing = await this.dbService.runWithTenant(userId, answerable);
    if (existing) return toLibraryGeneration(existing);

    const reference = (await findReference?.()) ?? null;
    const isEdit = reference?.use === "edit";
    // Con una imagen de partida, el estilo es el de ella y no el de la voz: no
    // se guarda ninguno, como en una edición de card.
    const style = reference
      ? null
      : (body.style ?? imageStyleDef(voice?.imageStyle as ImageStyle | null).id);
    const prompt = isEdit
      ? composeEditPrompt(description)
      : reference
        ? composeInspiredPrompt(description, voice ?? null)
        : composeImagePrompt(description, voice ?? null, style ?? undefined);

    // El gate ANTES de escribir nada, como en la card: contesta 402 sin dejar
    // fila. Si al final gana otro request, no se cobró nada de más: `spend`
    // corre solo al entregar.
    await this.credits.assertQuotaOr402(userId, quoteFlatAction(REASON) * IMAGES_PER_GENERATION);

    const batchId = randomUUID();
    const started = await this.dbService.runWithTenant(userId, async (tx) => {
      // El chat, bloqueado contra su borrado hasta que la fila exista: sin
      // esto, un chat borrado entre el chequeo de dueño y el insert daba un
      // 500 por la FK. Va PRIMERO, antes de tocar cualquier fila de
      // generación (el orden del borrado del chat: chat, luego su SET NULL en
      // esta tabla); después de `expireStaleLoose` se trababa con él.
      if (origin.kind === CHAT_ORIGIN && !(await this.generations.lockChat(tx, origin.chatId))) {
        return "gone" as const;
      }
      // La imagen de partida, bloqueada contra su borrado hasta que la fila la
      // apunte. Después del chat (borrarlo se lleva sus adjuntos) y antes de
      // tocar filas de generación (borrar de Biblioteca bloquea la imagen y
      // luego les pone el SET NULL): los dos órdenes de los borrados.
      if (reference && origin.kind === CHAT_ORIGIN) {
        const there = reference.attachmentId
          ? await this.attachments.lockSentImage(tx, reference.attachmentId, origin.chatId)
          : Boolean(await this.assets.findForUse(tx, reference.assetId!));
        if (!there) return "no-reference" as const;
      }
      // Una pendiente muerta (el worker se reinició a la mitad) ocuparía el
      // candado para siempre: se da por fallida antes de intentar la nueva.
      const expired = await this.generations.expireStaleLoose(
        tx,
        new Date(Date.now() - IMAGE_JOB_STALE_MS),
      );
      for (const row of expired) await this.generations.notifyBatch(tx, userId, row.batchId);
      // El candado del chat es por propuesta, y la llave la manda el
      // navegador: sin un tope por usuario, un cliente podría pedir decenas a
      // la vez y pasarse de su cuota (el gate no cuenta las que van en vuelo
      // y el cobro sobregira al entregar). Review del 11a-1.
      if (origin.kind === CHAT_ORIGIN) {
        const inFlight = await this.generations.lockAndCountChatInFlight(tx, userId);
        // Ya con el candado: un doble clic cuyo primer pedido acaba de
        // insertar su fila no es el tope; es la misma propuesta, y se
        // contesta esa (antes se contaba primero y daba el 409 del tope).
        const won = await answerable(tx);
        if (won) return { existing: won };
        if (inFlight >= MAX_CHAT_IN_FLIGHT) return "full" as const;
      }
      const row = await this.generations.insertLoose(
        tx,
        {
          userId,
          batchId,
          // Editar una imagen del chat es una edición como la de una card:
          // Biblioteca la une al historial de la imagen de la que salió. Una
          // inspirada es otra escena y no es versión de nada (Jose, 2026-12-20).
          kind: isEdit ? "edit" : "generate",
          providerSlot: generator.id,
          provider: generator.provider.provider,
          model: generator.provider.modelName,
          prompt,
          // También en una edición: es lo que el bloque del chat muestra y repite.
          description,
          style,
          slideId: null,
          instruction: isEdit ? description : null,
          parentAssetId: reference?.assetId ?? null,
          referenceUse: reference?.use ?? null,
          referenceAttachmentId: reference?.attachmentId ?? null,
          aspectRatio: body.aspectRatio,
        },
        origin,
      );
      if (row) await this.generations.notifyBatch(tx, userId, batchId);
      return row;
    });

    if (started === "gone") throw new NotFoundException("No encontramos ese chat.");
    if (started === "no-reference") throw new ImageReferenceGoneException();
    if (started === "full") throw new ChatImageCapException();
    if (started && "existing" in started) return toLibraryGeneration(started.existing);
    if (!started) {
      // Otro request ganó el candado: se contesta la que ya va (o, en el
      // chat, la que ya salió). Si entre el choque y esta lectura terminó
      // mal, no hay cuál contestar: 409, y el siguiente click pide una nueva.
      const current = await this.dbService.runWithTenant(userId, answerable);
      if (current) return toLibraryGeneration(current);
      throw new ConflictException("Tu imagen anterior acaba de terminar. Inténtalo de nuevo.");
    }

    const payload: ImageGenerationJob = { userId, cardId: null, batchId };
    const encolado = await this.boss.enqueue(IMAGE_QUEUE, payload, {
      singletonKey: batchId,
      expireInSeconds: IMAGE_JOB_EXPIRE_SECONDS,
    });
    if (!encolado) {
      // Sin cola no va a pasar nada, y la fila pendiente ocuparía el candado
      // hasta darse por muerta.
      await this.settleBatch(userId, batchId, "no se pudo encolar", { notify: true });
      throw new ServiceUnavailableException(
        "No pudimos poner tu imagen en cola. Inténtalo en un momento.",
      );
    }
    return toLibraryGeneration(started);
  }

  /** F12 PR10: la imagen suelta de Biblioteca que va en vuelo, para la recarga y la otra pestaña. */
  async currentLoose(userId: string): Promise<LibraryGenerationDto | null> {
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.generations.findLoosePending(tx),
    );
    // Una pendiente ya vencida no va "en vuelo": la liquida el siguiente
    // pedido o el worker; aquí solo deja de mostrarse como generando.
    return row && !isStale(row, Date.now()) ? toLibraryGeneration(row) : null;
  }

  /** El de ese id; si no está, el que sea el mismo modelo con otro id (su snapshot). */
  private findGenerator(id: string | null): ImageGenerator | undefined {
    if (id === null) return undefined;
    const { generators } = this.providers;
    return (
      generators.find((generator) => generator.id === id) ??
      generators.find((generator) => sameGenerator(generator.id, id))
    );
  }

  private requireGenerator(id: string): ImageGenerator {
    const generator = this.findGenerator(id);
    if (!generator)
      throw new BadRequestException("Ese generador ya no está disponible. Inténtalo de nuevo.");
    return generator;
  }

  /**
   * El predeterminado del creator: el que eligió en Configuración, o el
   * principal si nunca eligió (`chosen` los distingue). Si el suyo ya no está
   * en la lista, también el principal, y `retired` dice cuál era.
   */
  private async defaultGenerator(
    userId: string,
  ): Promise<{ generator: ImageGenerator; chosen: boolean; retired: string | null }> {
    const stored = (await this.profile.findById(userId))?.imageGenerator ?? null;
    const generator = this.findGenerator(stored);
    if (generator) return { generator, chosen: true, retired: null };
    return {
      generator: this.providers.generators[0]!,
      chosen: false,
      retired: stored && (knownGenerator(stored)?.name ?? "El generador que elegiste"),
    };
  }

  /**
   * El generador de un pedido: el que trae o, sin él, el predeterminado del
   * creator. El único lugar que lo decide: la card, Biblioteca, el chat y
   * Telegram pasan por aquí.
   */
  private async requestedGenerator(
    userId: string,
    asked: string | undefined,
  ): Promise<ImageGenerator> {
    return asked === undefined
      ? (await this.defaultGenerator(userId)).generator
      : this.requireGenerator(asked);
  }

  /**
   * El generador con que el worker dibuja una fila. Si lo que guardó ya no
   * dice cuál (salió de la lista mientras esperaba en la cola), el
   * predeterminado: es mejor que perder la imagen.
   */
  private async generatorOfRow(row: ImageGenerationRow): Promise<ImageGenerator> {
    return (
      this.findGenerator(generatorOfSlot(row.providerSlot)) ??
      (await this.defaultGenerator(row.userId)).generator
    );
  }

  /** La card, si existe, es suya, lleva imagen y todavía se puede editar. */
  private async loadEditableCard(userId: string, cardId: string): Promise<CardRow> {
    const card = await this.dbService.runWithTenant(userId, (tx) =>
      this.cards.findById(tx, cardId),
    );
    if (!card) throw new NotFoundException("No encontramos esa publicación.");
    if (!acceptsImage(card.content as CardContent)) {
      throw new BadRequestException("Esta publicación es un guion de video: no lleva imagen.");
    }
    if (!EDITABLE_CARD_STATUSES.includes(card.status)) {
      throw new ConflictException(NOT_EDITABLE_MESSAGE);
    }
    return card;
  }

  /**
   * Lo común a generar y editar: el gate de cuota por las imágenes que se
   * piden, el candado en la card, las filas de `image_generations` y el job.
   */
  private async startJob(
    userId: string,
    cardId: string,
    spec: {
      /** `restyle` (PR C) guarda sus filas como ediciones: ver CardImageJob. */
      kind: CardImageJob["kind"];
      generator: ImageGenerator;
      aspectRatio: ImageAspectRatio;
      /** El estilo del trabajo: en el que arranca el chip de la card. */
      style: ImageStyle | undefined;
      /** El estilo en que quedan dibujadas las imágenes; null si no se sabe. */
      drawnStyle: ImageStyle | null;
      /**
       * La imagen de la que toman el estilo todas las del lote (2026-12-24), con
       * el chat de la card: un adjunto solo vale si se envió en él.
       */
      reference?: { image: StyleReference; chatId: string | null };
      /**
       * La referencia que tenía la card al armar los prompts, null si ninguna. Si
       * ya es otra cuando el trabajo arranca, no se dibuja: se cobraría una
       * imagen con un estilo que la card ya no enseña. Sin el campo (un ajuste,
       * «Aplicar a todo») no se revisa: ahí no cuenta.
       */
      cardReference?: StyleReference | null;
      /** Lo hereda un ajuste, igual que `style` (ver CardImageJob). */
      fromReference?: true | undefined;
      /** Otras imágenes del carrusel que van como referencia de estilo. */
      styleReferenceAssetIds?: string[];
      /** Una fila por imagen pedida; se cobra por cada una. */
      images: RequestedImage[];
      slideIds: string[] | undefined;
      instruction: string | null;
      editedPrompt: string | undefined;
    },
  ): Promise<PublicationCardDto> {
    // El gate ANTES de encolar: `spend` corre cuando el proveedor ya cobró.
    // Esto contesta 402 sin gastar nada.
    await this.credits.assertQuotaOr402(userId, quoteFlatAction(REASON) * spec.images.length);

    const batchId = randomUUID();
    const job: CardImageJob = {
      id: batchId,
      status: "generating",
      generator: spec.generator.id,
      kind: spec.kind,
      aspectRatio: spec.aspectRatio,
      ...(spec.style ? { style: spec.style } : {}),
      ...(spec.reference || spec.fromReference ? { fromReference: true as const } : {}),
      ...(spec.slideIds ? { slideIds: spec.slideIds } : {}),
      assetIds: [],
      startedAt: new Date().toISOString(),
    };

    const chosen = spec.reference?.image;
    const chosenAssetId = chosen && "assetId" in chosen ? chosen.assetId : null;
    const chosenAttachmentId = chosen && "attachmentId" in chosen ? chosen.attachmentId : null;

    const started = await this.dbService.runWithTenant(userId, async (tx) => {
      // La foto del chat de la que se toma el estilo, bloqueada hasta que las
      // filas la apunten. Antes su chat: borrarlo suelta sus cards y se lleva
      // sus adjuntos, y sin este orden (chat, adjunto, card) se trababa con él.
      if (chosenAttachmentId) {
        const chatId = spec.reference?.chatId;
        const there =
          chatId &&
          (await this.generations.lockChat(tx, chatId)) &&
          (await this.attachments.lockSentImage(tx, chosenAttachmentId, chatId));
        if (!there) throw new ImageReferenceGoneException(STYLE_REFERENCE_GONE);
      }
      // F12: la imagen que se ajusta, bloqueada contra un borrado de
      // Biblioteca (`findForUse`, ver CardMediaService.selectImage). Antes que
      // la card, en el mismo orden que el borrado. Si ya se eliminó, se dice
      // eso y no un error de llave foránea. PR C: con varias (una por slide),
      // en orden fijo por id, para que dos pedidos no se crucen esperando
      // cada uno el candado del otro.
      // La de Biblioteca de la que se toma el estilo es otra de estas, con su
      // propio error.
      const parents = [
        ...new Set([
          ...spec.images.flatMap((i) => (i.parentAssetId ? [i.parentAssetId] : [])),
          ...(chosenAssetId ? [chosenAssetId] : []),
        ]),
      ].sort();
      for (const parentId of parents) {
        if (!(await this.assets.findForUse(tx, parentId))) {
          throw parentId === chosenAssetId
            ? new ImageReferenceGoneException(STYLE_REFERENCE_GONE)
            : new NotFoundException("No encontramos la imagen que quieres ajustar.");
        }
      }
      const row = await this.cards.startImageJob(tx, cardId, job, spec.editedPrompt);
      if (!row) return null;
      if (
        spec.cardReference !== undefined &&
        !sameStyleReference(styleReferenceOf(row.content as CardContent), spec.cardReference)
      ) {
        throw new ConflictException(
          "La imagen de la que toma el estilo cambió. Vuelve a generarla.",
        );
      }
      await this.generations.insertMany(
        tx,
        spec.images.map((image) => ({
          userId,
          cardId,
          batchId,
          kind: spec.kind === "restyle" ? "edit" : spec.kind,
          providerSlot: spec.generator.id,
          provider: spec.generator.provider.provider,
          model: spec.generator.provider.modelName,
          prompt: image.prompt,
          description: image.description,
          slideId: image.slideId,
          instruction: spec.instruction,
          parentAssetId: image.parentAssetId ?? chosenAssetId,
          ...(chosen
            ? { referenceUse: "inspire" as const, referenceAttachmentId: chosenAttachmentId }
            : {}),
          aspectRatio: spec.aspectRatio,
          style: spec.drawnStyle,
          styleReferenceAssetIds: spec.styleReferenceAssetIds ?? [],
        })),
      );
      return toDto(tx, this.cards, row);
    });

    if (!started) {
      // Otro request ganó (doble click) o la card dejó de ser editable
      // entre la lectura y la escritura.
      const current = await this.dbService.runWithTenant(userId, async (tx) => {
        const row = await this.cards.findById(tx, cardId);
        return row && EDITABLE_CARD_STATUSES.includes(row.status)
          ? toDto(tx, this.cards, row)
          : null;
      });
      if (current) return current;
      throw new ConflictException(NOT_EDITABLE_MESSAGE);
    }

    const payload: ImageGenerationJob = { userId, cardId, batchId };
    const encolado = await this.boss.enqueue(IMAGE_QUEUE, payload, {
      singletonKey: batchId,
      expireInSeconds: IMAGE_JOB_EXPIRE_SECONDS,
    });
    if (!encolado) {
      // Sin cola no va a pasar nada, y dejar la card "generando" apagaría el
      // botón hasta que el trabajo se diera por muerto.
      await this.close(userId, cardId, { ...job, status: "failed" });
      await this.settleBatch(userId, batchId, "no se pudo encolar");
      throw new ServiceUnavailableException(
        "No pudimos poner tu imagen en cola. Inténtalo en un momento.",
      );
    }
    return started;
  }

  /**
   * El handler del worker: dibuja las imágenes del lote, cobra lo que salió y
   * cierra el trabajo. El camino lo deciden las filas (`origin`), no el
   * payload: las filas son la verdad de dónde se pidió.
   */
  async run(job: ImageGenerationJob): Promise<void> {
    const { userId, batchId } = job;
    const rows = await this.dbService.runWithTenant(userId, (tx) =>
      this.generations.listBatch(tx, batchId),
    );
    const pending = rows.filter((row) => row.status === "pending");
    if (pending.length === 0) return;
    if (isLooseOrigin(pending[0]!.origin)) {
      await this.runLoose(userId, batchId, pending);
      return;
    }

    const cardId = pending[0]!.cardId;
    const card = cardId
      ? await this.dbService.runWithTenant(userId, (tx) => this.cards.findById(tx, cardId))
      : null;
    // Sin card (se borró mientras esperaba en la cola) no hay a dónde
    // ponerla: no se dibuja, y las filas se liquidan para no quedar
    // pendientes para siempre.
    if (!card) {
      await this.settleBatch(userId, batchId, "la card ya no existe");
      return;
    }

    // El trabajo de la card ya no es este: la cola se atrasó más que el corte
    // de "generando" y el usuario, que lo vio fallido, pidió otro. Dibujarlo
    // ahora cobraría imágenes que nunca va a ver en la card.
    const current = card.imageJob as CardImageJob | null;
    const stale =
      current !== null && Date.now() - Date.parse(current.startedAt) > IMAGE_JOB_STALE_MS;
    if (current?.id !== batchId || current.status !== "generating" || stale) {
      await this.settleBatch(userId, batchId, "reemplazado por otro intento");
      return;
    }

    const { provider } = await this.generatorOfRow(pending[0]!);
    // PR C: «Aplicar a todo» va de 3 en 3 (RESTYLE_CONCURRENCY), no las 10 de
    // golpe. Los demás trabajos siguen como siempre: todas a la vez. Cada
    // imagen de 3 en 3 renueva el trabajo al empezar: con 4 tandas lentas el
    // total pasaría del corte de "generando" y las últimas ni se cobrarían ni
    // se verían (renewImageJob).
    const restyle = current.kind === "restyle";
    // Una vez para todo el lote: todas sus filas llevan las mismas. Los otros
    // slides que falten se saltan; la imagen que eligió el creator, no.
    const first = pending[0]!;
    let chosen: Promise<LoadedReference> | undefined;
    const references: BatchReferences = {
      style: await this.loadStyleReferences(userId, first.styleReferenceAssetIds),
      ...(first.referenceUse
        ? { chosen: () => (chosen ??= this.loadChosenReference(userId, first, card.chatId)) }
        : {}),
    };
    const outcomes = await inPool(
      pending.map((row) => async () => {
        if (restyle) {
          // Renovar es una ayuda, no una condición: si falla (un corte de la
          // base), la imagen se dibuja igual. Sin este catch, el rechazo
          // tumbaba el inPool entero sin cerrar el trabajo, mientras las
          // imágenes que ya iban en vuelo se cobraban sin colocarse (review
          // del rango del pulido).
          try {
            await this.dbService.runWithTenant(userId, (tx) =>
              this.cards.renewImageJob(tx, card.id, batchId),
            );
          } catch (error) {
            console.warn(`[images] no se pudo renovar el trabajo ${batchId}:`, error);
          }
        }
        return this.generateOne(userId, row, provider, this.cardTarget(card, row), references);
      }),
      restyle ? RESTYLE_CONCURRENCY : pending.length,
    );

    const assetIds = outcomes.flatMap((o) => (o.status === "succeeded" ? [o.assetId] : []));
    // La primera imagen que salió para cada destino (cada slide, o la imagen
    // suelta) queda elegida; las demás (trabajos de antes de F10.7), en las versiones.
    const placements: ImagePlacement[] = [];
    const placed = new Set<string>();
    pending.forEach((row, i) => {
      const outcome = outcomes[i]!;
      const key = row.slideId ?? "";
      if (outcome.status !== "succeeded" || placed.has(key)) return;
      placed.add(key);
      placements.push({ assetId: outcome.assetId, slideId: row.slideId });
    });
    const status: CardImageJob["status"] =
      assetIds.length > 0
        ? "done"
        : outcomes.every((o) => o.status === "blocked")
          ? "blocked"
          : "failed";
    const previous = card.imageJob as CardImageJob | null;
    const generator = previous && jobGenerator(previous);
    // PR C: los slides que no salieron conservan su imagen; la web los ofrece de nuevo.
    const failedSlideIds = restyle
      ? [
          ...new Set(
            pending.flatMap((row) =>
              row.slideId && !placed.has(row.slideId) ? [row.slideId] : [],
            ),
          ),
        ]
      : [];
    await this.close(
      userId,
      card.id,
      {
        id: batchId,
        status,
        ...(generator ? { generator } : {}),
        kind: previous?.kind ?? "generate",
        aspectRatio: previous?.aspectRatio ?? (pending[0]!.aspectRatio as ImageAspectRatio),
        // F10.6: sin esto el estilo se perdía al terminar cualquier trabajo, y
        // el chip de la card caía al default de la voz.
        ...(previous?.style ? { style: previous.style } : {}),
        ...(previous?.fromReference ? { fromReference: true as const } : {}),
        ...(previous?.slideIds ? { slideIds: previous.slideIds } : {}),
        ...(failedSlideIds.length > 0 ? { failedSlideIds } : {}),
        assetIds,
        startedAt: previous?.startedAt ?? new Date().toISOString(),
      },
      placements,
    );
  }

  /**
   * F12 PR10: el lote de una imagen suelta. Sin card que cerrar: cada fila se
   * liquida (y avisa al stream) en `generateOne`, y eso es todo el cierre.
   */
  private async runLoose(
    userId: string,
    batchId: string,
    pending: ImageGenerationRow[],
  ): Promise<void> {
    // La cola se atrasó más que el corte: el modal ya la mostró fallida ("no
    // se cobró"). Dibujarla ahora cobraría una imagen que dimos por perdida.
    if (pending.some((row) => isStale(row, Date.now()))) {
      await this.settleBatch(userId, batchId, "se dio por muerta", { notify: true });
      return;
    }
    const { provider } = await this.generatorOfRow(pending[0]!);
    await Promise.all(
      pending.map((row) => this.generateOne(userId, row, provider, this.looseTarget(row))),
    );
  }

  /** El destino de una imagen de card: la proporción, el alt y la puerta del cobro salen de ella. */
  private cardTarget(card: CardRow, row: ImageGenerationRow): ImageTarget {
    // F10.6: un slide sale en la proporción que el carrusel tenga AHORA, no la
    // de cuando se pidió: el recorte pudo cambiar entre el pedido y el worker.
    const content = card.content as CardContent;
    const aspectRatio =
      row.slideId && slidesIn(content)
        ? carouselAspect(content, card.network)
        : (row.aspectRatio as ImageAspectRatio);
    const { chatId } = card;
    return {
      cardId: card.id,
      chatId,
      // Como en la suelta: el chat de la card se pudo borrar mientras se
      // dibujaba. Sin el lock, el asset se insertaba con un chat que ya no
      // existe, la FK tumbaba la transacción y la imagen pagada se perdía.
      ...(chatId
        ? {
            lockChat: async (tx: Tx) =>
              (await this.generations.lockChat(tx, chatId)) ? chatId : null,
          }
        : {}),
      aspectRatio,
      alt: altFor(row, card),
      // Se vuelve a preguntar AQUÍ, con la card bloqueada, y no solo al
      // arrancar el job: una imagen puede tardar hasta que la card lo dé por
      // muerto y le diga al usuario "no se cobró". Va después del chat y
      // antes del insert del asset (chat, card, asset: el orden del borrado
      // del chat, que suelta su card con SET NULL), el mismo en todas las
      // imágenes del lote.
      isCurrent: (tx, r) => this.cards.isImageJobCurrent(tx, card.id, r.batchId),
    };
  }

  /**
   * F12 PR10: el destino de una imagen suelta. Sin card: todo sale de su
   * fila. La del chat (PR 11) nace con su chat: Biblioteca la muestra con el
   * título del chat y "Abrir en el chat", y el uso queda atribuido a él.
   */
  private looseTarget(row: ImageGenerationRow): ImageTarget {
    const { chatId } = row;
    return {
      cardId: null,
      chatId,
      ...(chatId
        ? {
            lockChat: async (tx: Tx) =>
              (await this.generations.lockChat(tx, chatId)) ? chatId : null,
          }
        : {}),
      aspectRatio: row.aspectRatio as ImageAspectRatio,
      // Lo que pidió el creator, igual que en una card.
      alt: row.description ?? undefined,
      // La fila bloqueada, todavía pendiente y viva: si el siguiente pedido ya
      // la dio por muerta (y el modal dijo "no se cobró"), no se cobra.
      isCurrent: async (tx, r) => {
        const locked = await this.generations.lockForCharge(tx, r.id);
        return locked?.status === "pending" && !isStale(locked, Date.now());
      },
    };
  }

  /**
   * Una imagen del lote. Nunca lanza: una imagen que falla no se lleva a
   * las otras, y el lote siempre termina cerrando el trabajo. En la suelta,
   * cada liquidación avisa al stream (en la card avisa la card al cerrar).
   */
  private async generateOne(
    userId: string,
    row: ImageGenerationRow,
    provider: ImageProvider,
    target: ImageTarget,
    batch: BatchReferences = { style: [] },
  ): Promise<ImageOutcome> {
    const loose = isLooseOrigin(row.origin);
    const settleRow = (result: Parameters<ImageGenerationService["settle"]>[2]) =>
      this.settle(userId, row.id, result, loose ? row.batchId : null);
    const { aspectRatio } = target;
    const task = row.kind === "edit" ? "image_edit" : "image_generate";

    // Una edición manda la imagen de partida, y también la que se inspira en
    // otra (en el chat o en una card). Sin ella no hay nada que editar ni estilo
    // que copiar, y se falla antes de pagarle al generador: dibujar de cero
    // sería entregar (y cobrar) otra imagen de la que se pidió.
    let reference: ReferenceImage | undefined;
    let parentAlt: string | undefined;
    if (row.parentAssetId || row.referenceUse) {
      try {
        const loaded = await (batch.chosen
          ? batch.chosen()
          : this.loadReference(userId, row, row.chatId));
        reference = loaded.image;
        parentAlt = loaded.alt;
      } catch (error) {
        console.error(`[images] no se pudo leer la imagen de referencia de ${row.id}:`, error);
        await settleRow({ status: "failed", errorMessage: messageOf(error) });
        return { status: "failed" };
      }
    }

    // La de partida primero: es la que edita el proveedor, o la que eligió el
    // creator, y el prompt habla de ella como la primera.
    const references = [...(reference ? [reference] : []), ...batch.style];

    const arranque = Date.now();
    let result;
    try {
      result = await provider.generate({
        prompt: withStyleReferences(row.prompt, batch.style.length, {
          chosen: batch.chosen !== undefined,
        }),
        aspectRatio,
        ...(references.length > 0 ? { references } : {}),
      });
    } catch (error) {
      console.error(`[images] ${provider.provider} falló en ${row.id}:`, error);
      await settleRow({ status: "failed", errorMessage: messageOf(error) });
      return { status: "failed" };
    }

    // F10.7: el que dibujó de verdad. Con la cadena de respaldo puede no ser
    // el pedido, y la telemetría y la fila tienen que decir quién fue.
    const modelo = result.ran
      ? {
          provider: result.ran.provider,
          modelName: result.ran.modelName,
          fallbackFrom: result.ran.fallbackFrom,
          attempts: result.ran.attempts,
        }
      : { provider: provider.provider, modelName: provider.modelName };
    const ran = { provider: modelo.provider, model: modelo.modelName };

    if (result.kind === "blocked") {
      // Se registra aunque no haya imagen: Gemini cobra la entrada igual.
      await this.aiUsage.registrar({
        userId,
        chatId: target.chatId,
        task,
        modelo,
        usage: result.usage ?? {
          inputTokens: undefined,
          outputTokens: undefined,
          totalTokens: undefined,
        },
        stepsCount: 1,
        arranque,
        imagesCount: 0,
        providerRaw: result.providerRaw,
      });
      await settleRow({ status: "blocked", ran });
      return { status: "blocked" };
    }

    await this.aiUsage.registrar({
      userId,
      chatId: target.chatId,
      task,
      modelo,
      usage: result.usage,
      stepsCount: 1,
      arranque,
      imagesCount: 1,
      providerRaw: result.providerRaw,
    });

    try {
      const data = await fitToAspect(result.data, aspectRatio);
      // El texto alternativo nace de lo que se pidió: la descripción al
      // generar; al editar, el de la imagen de partida, que la edición no
      // cambia de tema. En el chat, sin ese alt no hay ninguno: la descripción
      // de una edición es la orden («quita el fondo»), no lo que se ve.
      const alt =
        row.kind === "edit" ? (parentAlt ?? (loose ? undefined : target.alt)) : target.alt;
      const stored = await this.assets.storeImage({
        userId,
        cardId: target.cardId,
        chatId: target.chatId,
        data,
        source: "generated",
        metadata: alt ? { alt: alt.slice(0, 500) } : {},
        slideId: row.slideId,
      });
      // Asset, liquidación y cobro juntos: o la imagen existe y está cobrada,
      // o ninguna de las dos. Sobregiro permitido: el proveedor ya cobró, y
      // negarse solo tiraría la imagen sin devolver ese dinero (ADR-012).
      await this.dbService.runWithTenant(userId, async (tx) => {
        // La puerta del cobro, primero en la transacción (ver ImageTarget).
        // Si el trabajo se dio por muerto mientras dibujaba, la imagen se
        // guarda (queda en sus versiones, o en Biblioteca) pero no se cobra.
        // La fila pasa a `succeeded` aunque ya dijera `failed`: Biblioteca
        // lee el prompt y el origen por `asset_id`, y sin él la imagen
        // quedaría sin descripción ni "Generada en Biblioteca". En la suelta
        // eso avisa `done` de un lote que el modal ya dio por fallido: el
        // navegador solo aplica el lote que sigue, y los demás solo refrescan
        // la cuadrícula (PR 10b).
        // La suelta del chat bloquea antes su chat (el mismo orden que el
        // borrado del chat: chat, luego la fila), y si ya no existe la imagen
        // nace sin chat (review del 11a-1).
        const chatId = target.lockChat ? await target.lockChat(tx) : stored.chatId;
        const current = await target.isCurrent(tx, row);
        await this.assets.record(tx, { ...stored, chatId });
        await this.generations.settle(tx, row.id, { status: "succeeded", assetId: stored.id, ran });
        if (loose) await this.generations.notifyBatch(tx, userId, row.batchId);
        if (current) {
          await this.credits.spend(tx, {
            userId,
            reason: REASON,
            referenceType: "image_generation",
            referenceId: row.id,
            allowOverdraft: true,
          });
        }
      });
      return { status: "succeeded", assetId: stored.id };
    } catch (error) {
      // El proveedor dibujó pero no la pudimos guardar: falla nuestra, no se
      // cobra. El gasto queda en ai_usage_events.
      console.error(`[images] no se pudo guardar la imagen de ${row.id}:`, error);
      // Ya se dibujó: aunque no se pudo guardar, la fila dice quién lo hizo.
      await settleRow({ status: "failed", errorMessage: messageOf(error), ran });
      return { status: "failed" };
    }
  }

  /**
   * La imagen que eligió el creator para la card, reducida como los otros
   * slides: aquí solo importa cómo se ve, y va con cada imagen del lote. La del
   * chat (`startLoose`) va entera. Lanza si ya no está.
   */
  private async loadChosenReference(
    userId: string,
    row: ImageGenerationRow,
    chatId: string | null,
  ): Promise<LoadedReference> {
    const { image, alt } = await this.loadReference(userId, row, chatId);
    return { image: await shrinkReference(image.data), alt };
  }

  /**
   * La imagen de partida de una fila, con el alt que hereda una edición. Lanza
   * si ya no está: quien llama liquida la fila sin cobro. `chatId` es el chat
   * del adjunto: el de la fila en una suelta, y el de la card en una de card (su
   * fila no lo guarda).
   */
  private async loadReference(
    userId: string,
    row: ImageGenerationRow,
    chatId: string | null,
  ): Promise<LoadedReference> {
    if (row.referenceAttachmentId && chatId) {
      const sent = await this.attachments.sentImage(userId, row.referenceAttachmentId, chatId);
      if (!sent) throw new Error(`no existe el adjunto ${row.referenceAttachmentId}`);
      return {
        image: { data: sent.data, mediaType: sent.mediaType },
        alt: sent.description ?? undefined,
      };
    }
    if (!row.parentAssetId) throw new Error("la imagen de partida se borró");
    const parent = await this.dbService.runWithTenant(userId, (tx) =>
      this.assets.find(tx, row.parentAssetId!),
    );
    if (!parent) throw new Error(`no existe el asset ${row.parentAssetId}`);
    return {
      image: { data: await this.assets.readBytes(parent), mediaType: parent.mimeType },
      alt: (parent.metadata as AssetMetadata).alt,
    };
  }

  /**
   * Las referencias de estilo de un lote, reducidas. A diferencia de la imagen
   * de partida (`loadReference`), sin ellas sí se puede dibujar: la que se borró
   * o no se pudo leer se salta, y el slide sale con las que haya, o solo con su
   * texto. Nunca lanza.
   */
  private async loadStyleReferences(
    userId: string,
    assetIds: readonly string[],
  ): Promise<ReferenceImage[]> {
    const loaded = await Promise.all(
      assetIds.map(async (id) => {
        try {
          const asset = await this.dbService.runWithTenant(userId, (tx) =>
            this.assets.find(tx, id),
          );
          return asset ? await shrinkReference(await this.assets.readBytes(asset)) : null;
        } catch (error) {
          console.warn(`[images] no se pudo leer la referencia de estilo ${id}:`, error);
          return null;
        }
      }),
    );
    return loaded.filter((reference) => reference !== null);
  }

  /**
   * Liquida una fila sin imagen. Nunca lanza: el lote tiene que poder cerrar.
   * Con `notifyBatchId` (la suelta) avisa al stream en la misma transacción.
   */
  private async settle(
    userId: string,
    id: string,
    result: {
      status: "failed" | "blocked";
      errorMessage?: string;
      ran?: { provider: string; model: string };
    },
    notifyBatchId: string | null = null,
  ): Promise<void> {
    try {
      await this.dbService.runWithTenant(userId, async (tx) => {
        await this.generations.settle(tx, id, result);
        if (notifyBatchId) await this.generations.notifyBatch(tx, userId, notifyBatchId);
      });
    } catch (error) {
      console.error(`[images] no se pudo liquidar ${id}:`, error);
    }
  }

  /**
   * Liquida como fallidas las filas que sigan pendientes de un lote. Nunca
   * lanza. `notify`: la suelta avisa por lote (la card avisa al cerrarse).
   */
  private async settleBatch(
    userId: string,
    batchId: string,
    errorMessage: string,
    { notify = false }: { notify?: boolean } = {},
  ): Promise<void> {
    try {
      await this.dbService.runWithTenant(userId, async (tx) => {
        const rows = await this.generations.listBatch(tx, batchId);
        for (const row of rows.filter((r) => r.status === "pending")) {
          await this.generations.settle(tx, row.id, { status: "failed", errorMessage });
        }
        if (notify) await this.generations.notifyBatch(tx, userId, batchId);
      });
    } catch (error) {
      console.error(`[images] no se pudo liquidar el lote ${batchId}:`, error);
    }
  }

  /** Cierra el trabajo en la card (y avisa al stream). Nunca lanza. */
  private async close(
    userId: string,
    cardId: string,
    job: CardImageJob,
    placements: ImagePlacement[] = [],
  ): Promise<void> {
    try {
      await this.dbService.runWithTenant(userId, (tx) =>
        this.cards.finishImageJob(tx, cardId, job, (content) =>
          placements.reduce((c, p) => placeImage(c, p.assetId, p.slideId), content),
        ),
      );
    } catch (error) {
      console.error(`[images] no se pudo cerrar el trabajo ${job.id} de ${cardId}:`, error);
    }
  }
}

/** Lo que la card dice que lleva la imagen: el alt con que nace (la edición lo hereda de su padre). */
function altFor(row: ImageGenerationRow, card: CardRow): string | undefined {
  const content = card.content as CardContent;
  // F10.6: la imagen de un slide se describe con el prompt de ESE slide.
  const slide = row.slideId ? slidesIn(content)?.find((s) => s.id === row.slideId) : undefined;
  return slide
    ? slide.imagePrompt
    : (content as CardContent & { imagePrompt?: string }).imagePrompt;
}

/** Corre las tareas con a lo más `size` a la vez; los resultados, en el orden de las tareas. */
async function inPool<T>(tasks: (() => Promise<T>)[], size: number): Promise<T[]> {
  const results = new Array<T>(tasks.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]!();
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(size, tasks.length)) }, worker));
  return results;
}

function messageOf(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 500);
}
