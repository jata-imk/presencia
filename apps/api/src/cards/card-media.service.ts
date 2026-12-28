import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import {
  cardContentSchema,
  FIRST_SLIDE_ID,
  carouselAspect,
  hasSlide,
  IMAGE_ASPECT_OPTIONS,
  IMAGE_JOB_STALE_MS,
  keepFilledSlides,
  NETWORK_LABELS,
  NETWORK_MAX_IMAGES,
  placeImage,
  slidesOf,
  withSlides,
  withStyleReference,
  type AddSlideBody,
  type CardContent,
  type CardImageJob,
  type CardImageVersionDto,
  type DropEmptySlidesBody,
  type ImageAspectRatio,
  type ImageAuthorDto,
  type CarouselSlide,
  type PublicationCardDto,
  type StyleReference,
} from "@presencia/shared";
import type { Tx } from "../db/db.service.js";
import type { AssetMetadata, AssetRow } from "../assets/assets.repository.js";
import type { StoredAsset } from "../assets/assets.service.js";
import { fitToAspect, matchesAspect, nearestAspect } from "../images/image-fit.js";
import { whoDrew, type DrawnRow } from "../images/library-generation.js";
import { AssetsService } from "../assets/assets.service.js";
import { AttachmentsService } from "../attachments/attachments.service.js";
import { InvalidImageError, inspectImage } from "../assets/image-inspect.js";
import { normalizeImage } from "../assets/image-normalize.js";
import { DbService } from "../db/db.service.js";
import { CardsRepository, EDITABLE_CARD_STATUSES, type CardRow } from "./cards.repository.js";
import { toDto } from "./cards.service.js";
import { isGenerating } from "./draft-target.js";

// La imagen de una card (F10): subir la propia hoy, generar e iterar después.
// Aparte de CardsService, que ya carga con el ciclo de vida de la publicación
// (programar, reconciliar), y porque lo único que comparten es el repository.

/** Las cards que llevan imagen. El guion de video espera un video, no una foto. */
function acceptsImage(content: CardContent): boolean {
  return content.archetype === "visual_first" || content.archetype === "text_first";
}

const authorOf = (generation: DrawnRow | null | undefined): ImageAuthorDto =>
  generation ? whoDrew(generation) : { drawnBy: null, insteadOf: null };

const GONE_FROM_LIBRARY = "Esa imagen ya no está en tu Biblioteca.";

export const NOT_EDITABLE_MESSAGE =
  "Esta publicación ya está programada o publicada. Cancela la programación para cambiar la imagen.";

@Injectable()
export class CardMediaService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(CardsRepository) private readonly repo: CardsRepository,
    @Inject(AssetsService) private readonly assets: AssetsService,
    @Inject(AttachmentsService) private readonly attachments: AttachmentsService,
  ) {}

  /**
   * F10.9: "Usar una que adjuntaste". La imagen del chat se copia a `assets`
   * (la de la card sobrevive al chat y es material de Biblioteca; el adjunto
   * muere con el chat) y sigue el mismo camino que una subida. Desde F12.9 PR6
   * también llega aquí el asistente, si el creator le dijo que use esa foto
   * (`placePhotos`, ADR-005).
   */
  async attachFromAttachment(
    userId: string,
    cardId: string,
    attachmentId: string,
    slideId?: string,
    /** El chat donde la mandó, si no es el de la card. */
    fromChatId?: string,
  ): Promise<PublicationCardDto> {
    const card = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, cardId));
    if (!card) throw new NotFoundException("No encontramos esa publicación.");
    // Antes de bajar la imagen: una card programada no cambia (attachUpload
    // lo vuelve a revisar, y adentro de su transacción también).
    this.assertCanChangeImage(card);
    // Solo una de este chat: el selector no ofrece otras, y una card sin chat
    // no tiene de dónde.
    const chatId = fromChatId ?? card.chatId;
    const image = chatId ? await this.attachments.sentImage(userId, attachmentId, chatId) : null;
    if (!image) throw new NotFoundException("Esa imagen ya no está en este chat.");
    return this.attachUpload(userId, cardId, image.data, image.filename, slideId, {
      fromAttachmentId: attachmentId,
    });
  }

  /**
   * F12.9 PR6: las imágenes de un chat que el creator pidió poner, una por una y en
   * orden. `slot` null agrega un slide al final. Se detiene en la primera que falla:
   * las que ya entraron se quedan, y quien llama dice cuántas fueron.
   */
  async placePhotos(
    userId: string,
    cardId: string,
    photos: readonly { photo: StyleReference; slot: string | null }[],
    chatId: string,
  ): Promise<{ card: PublicationCardDto | null; placed: number; error: Error | null }> {
    const asError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));
    let card: PublicationCardDto | null = null;
    try {
      card = await this.dbService.runWithTenant(userId, async (tx) => {
        const row = await this.repo.findById(tx, cardId);
        return row ? toDto(tx, this.repo, row) : null;
      });
      // La que se está generando taparía la foto al terminar.
      if (card && isGenerating(card)) {
        throw new ConflictException(
          "La imagen del borrador se está generando. Pídemelo otra vez cuando termine.",
        );
      }
    } catch (error) {
      return { card, placed: 0, error: asError(error) };
    }
    let placed = 0;
    for (const { photo, slot } of photos) {
      let added: string | undefined;
      try {
        if (slot === null) {
          card = await this.addSlide(userId, cardId, {});
          added = slidesOf(card.content).at(-1)!.id;
        }
        const slideId = slot ?? added;
        card =
          "attachmentId" in photo
            ? await this.attachFromAttachment(userId, cardId, photo.attachmentId, slideId, chatId)
            : await this.useFromLibrary(userId, cardId, photo.assetId, slideId);
        placed += 1;
      } catch (error) {
        // El slide que se abrió para ella no se queda vacío: no dejaría programar.
        if (added) await this.deleteSlide(userId, cardId, added).catch(() => undefined);
        return { card, placed, error: asError(error) };
      }
    }
    return { card, placed, error: null };
  }

  /** Si la publicación ya lleva todas esas imágenes. */
  async alreadyHas(
    userId: string,
    { assetIds }: CardContent,
    photos: readonly StyleReference[],
  ): Promise<boolean> {
    if (assetIds.length < photos.length) return false;
    const rows = await this.assetsOf(userId, assetIds);
    return photos.every((photo) =>
      rows.some(({ id, metadata }) => {
        const { fromAttachmentId, croppedFrom } = metadata as AssetMetadata;
        return "attachmentId" in photo
          ? fromAttachmentId === photo.attachmentId
          : id === photo.assetId || croppedFrom === photo.assetId;
      }),
    );
  }

  /** El nombre del archivo, si la imagen la subió el creator. */
  async ownPhotoName(userId: string, assetId: string): Promise<string | null> {
    const [row] = await this.assetsOf(userId, [assetId]);
    if (row?.source !== "uploaded") return null;
    return (row.metadata as AssetMetadata).originalName ?? null;
  }

  private assetsOf(userId: string, ids: readonly string[]): Promise<AssetRow[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await Promise.all(ids.map((id) => this.assets.find(tx, id)));
      return rows.filter((row) => row !== undefined);
    });
  }

  /**
   * "Subir propia": guarda la imagen y la deja como la imagen de la card. Es
   * el modo 2 del dual de F10 (sin costo): el creator la hizo afuera.
   */
  async attachUpload(
    userId: string,
    cardId: string,
    data: Uint8Array,
    originalName?: string,
    /** F10.6: en un carrusel, el slide al que va (sin él, la portada). */
    slideId?: string,
    /** F10.9: de dónde salió, si no la subió de su equipo. */
    origin: Pick<AssetMetadata, "fromAttachmentId"> = {},
  ): Promise<PublicationCardDto> {
    const card = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, cardId));
    if (!card) throw new NotFoundException("No encontramos esa publicación.");
    this.assertCanChangeImage(card);
    // Antes de subir: un slide que ya no está dejaría el archivo sin lugar.
    assertSlide(card.content as CardContent, slideId);
    // Sin slideId va a la portada (placeImage): ahí queda también su versión.
    const targetSlide = slideId ?? slidesOf(card.content as CardContent)[0]?.id ?? FIRST_SLIDE_ID;

    let original;
    let stored;
    try {
      // F10.9: sin EXIF (la ubicación GPS de una foto del celular) y con la
      // orientación aplicada, igual que los adjuntos del chat. Una sin
      // metadata se queda con sus bytes; un GIF se rechaza aquí (las redes no
      // lo publican como imagen).
      const clean = (await normalizeImage(data)).data;
      original = await this.assets.storeImage({
        userId,
        cardId,
        chatId: card.chatId,
        data: clean,
        source: "uploaded",
        metadata: { ...(originalName ? { originalName } : {}), ...origin },
        slideId: targetSlide,
      });
      stored = original;
      // F10.6: en un carrusel, la imagen va en la proporción del carrusel
      // (Instagram recorta todo a la del primero). Se guarda la original y
      // se coloca una copia recortada al centro; el recorte que cambie
      // después parte de la original.
      const current = card.content as CardContent;
      if (current.archetype !== "video_script" && current.slides) {
        const cropped = await fitToAspect(clean, carouselAspect(current, card.network));
        if (cropped !== clean) {
          stored = await this.assets.storeImage({
            userId,
            cardId,
            chatId: card.chatId,
            data: cropped,
            source: "uploaded",
            metadata: {
              ...(originalName ? { originalName } : {}),
              ...origin,
              croppedFrom: original.id,
            },
            slideId: targetSlide,
          });
        }
      }
    } catch (error) {
      if (error instanceof InvalidImageError) {
        throw new UnsupportedMediaTypeException("Ese archivo no es una imagen JPG, PNG o WebP.");
      }
      throw error;
    }

    return this.dbService.runWithTenant(userId, async (tx) => {
      if (stored !== original) await this.assets.record(tx, original);
      await this.assets.record(tx, stored);
      // Se relee acá y no se usa la card de arriba: entre las dos
      // transacciones pasó la subida al storage, y otro cambio pudo llegar.
      // Bloqueada: un borrado de Biblioteca a la vez no se pierde al escribir.
      const current = await this.repo.lockById(tx, cardId);
      if (!current) throw new NotFoundException("No encontramos esa publicación.");
      // Otra vez acá: el slide se pudo quitar mientras subía.
      assertSlide(current.content as CardContent, slideId);
      const content = cardContentSchema.parse(
        placeImage(current.content as CardContent, stored.id, slideId),
      );
      const updated = await this.repo.updateContentIfEditable(tx, cardId, content, {
        imageJob: "clearUnlessRunning",
      });
      if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
      return toDto(tx, this.repo, updated);
    });
  }

  /**
   * F12 PR5, "Usar de Biblioteca": pone en la card (o en un slide) cualquier
   * imagen del creator, nazca donde haya nacido, por referencia: la misma
   * fila, sin copia (lore doc de Biblioteca §6). Queda anotada en el
   * historial de la card (`notePick`) para que siga en su tira aunque se
   * reemplace.
   *
   * La excepción es el carrusel con otra proporción: ahí entra un recorte al
   * centro, como todo lo que entra a un carrusel. Si la imagen ya tiene un
   * recorte en esa proporción (de cualquier card), se reutiliza en vez de
   * recortar otra vez.
   */
  async useFromLibrary(
    userId: string,
    cardId: string,
    assetId: string,
    slideId?: string,
  ): Promise<PublicationCardDto> {
    const plan = await this.dbService.runWithTenant(userId, async (tx) => {
      const card = await this.repo.findById(tx, cardId);
      if (!card) throw new NotFoundException("No encontramos esa publicación.");
      this.assertCanChangeImage(card);
      assertSlide(card.content as CardContent, slideId);
      const picked = await this.assets.find(tx, assetId);
      if (!picked) throw new NotFoundException(GONE_FROM_LIBRARY);
      // Biblioteca no ofrece recortes; si llega uno, se trabaja con su
      // original, que es la que el creator ve allá.
      const rootId = (picked.metadata as AssetMetadata).croppedFrom;
      const root = rootId ? await this.assets.find(tx, rootId) : picked;
      if (!root) throw new NotFoundException(GONE_FROM_LIBRARY);
      const content = card.content as CardContent;
      const aspect =
        content.archetype !== "video_script" && content.slides
          ? carouselAspect(content, card.network)
          : null;
      const rootMeta = root.metadata as AssetMetadata;
      if (!aspect || matchesAspect(rootMeta.width, rootMeta.height, aspect)) {
        return { card, root, aspect, needsCrop: false, reused: null };
      }
      // El más reciente en esa proporción (vienen del más viejo al más nuevo).
      const crops = await this.assets.findCrops(tx, root.id);
      const reused =
        crops.reverse().find((c) => {
          const m = c.metadata as AssetMetadata;
          return matchesAspect(m.width, m.height, aspect);
        }) ?? null;
      return { card, root, aspect, needsCrop: true, reused };
    });
    const { card, root, aspect, needsCrop, reused } = plan;
    const plannedSlide = slideId ?? slidesOf(card.content as CardContent)[0]?.id ?? FIRST_SLIDE_ID;

    // El recorte nuevo, si hace falta: bytes y storage fuera de la
    // transacción, como en setSlidesAspect. Nace en esta card.
    let cropped: StoredAsset | null = null;
    // La original ya está en la proporción aunque su metadata no lo diga
    // (una vieja sin medidas): se miden los bytes. Solo si se pudieron medir:
    // `fitToAspect` también devuelve los mismos bytes cuando no los lee.
    let rootFits = false;
    if (aspect && needsCrop && !reused) {
      const bytes = await this.assets.readBytes(root);
      const data = await fitToAspect(bytes, aspect);
      if (data === bytes) {
        const size = await inspectImage(bytes).catch(() => null);
        rootFits = size !== null && matchesAspect(size.width, size.height, aspect);
      }
      if (data !== bytes) {
        const meta = root.metadata as AssetMetadata;
        cropped = await this.assets.storeImage({
          userId,
          cardId,
          chatId: card.chatId,
          data,
          source: root.source,
          metadata: {
            ...(meta.alt ? { alt: meta.alt } : {}),
            ...(meta.originalName ? { originalName: meta.originalName } : {}),
            croppedFrom: root.id,
          },
          slideId: plannedSlide,
        });
      }
    }

    try {
      return await this.dbService.runWithTenant(userId, async (tx: Tx) => {
        // La imagen (y el recorte que se reutiliza) bloqueada contra un
        // borrado de Biblioteca ANTES que la card: el mismo orden que el
        // borrado (ver selectImage). Las dos en una sola lectura y en orden
        // de id, como `lockForDelete`: una por una, original y después
        // recorte, se podían trabar con un borrado a la vez. Si se eliminó
        // mientras se recortaba, no entra nada.
        const locked = await this.assets.findManyForUse(
          tx,
          reused ? [root.id, reused.id] : [root.id],
        );
        if (!locked.some((row) => row.id === root.id)) {
          throw new NotFoundException(GONE_FROM_LIBRARY);
        }
        // Si el recorte reutilizado ya no está, se queda la original y la
        // revisión de abajo dice que hay que volver a intentarlo: la
        // original no está en la proporción del carrusel.
        let placed: AssetRow = (reused && locked.find((row) => row.id === reused.id)) || root;
        // El recorte se registra ANTES de bloquear la card: su insert toma el
        // chat por la FK, y el borrado de un chat va chat → card. Al revés
        // (card y después chat) los dos se podían trabar.
        if (cropped) placed = await this.assets.record(tx, cropped);
        // Bloqueada: lo que se escribe sale de esta lectura, y un cambio del
        // carrusel a la vez (proporción, slides) no se puede pisar.
        const current = await this.repo.lockById(tx, cardId);
        if (!current) throw new NotFoundException("No encontramos esa publicación.");
        assertSlide(current.content as CardContent, slideId);
        // Sin slide pedido va a la portada de AHORA (los slides se pudieron
        // reordenar mientras se recortaba): ahí queda anotada, y ahí va el
        // recorte si se planeó para otra.
        const targetSlide =
          slideId ?? slidesOf(current.content as CardContent)[0]?.id ?? FIRST_SLIDE_ID;
        if (cropped && targetSlide !== plannedSlide) {
          await this.assets.updateSlide(tx, cropped.id, targetSlide);
          placed = { ...placed, slideId: targetSlide };
        }
        // El plan (recortar o no, y a qué) salió de la card de antes. Si
        // mientras tanto se volvió carrusel o cambió de proporción, lo que se
        // iba a poner ya no sirve.
        const now = current.content as CardContent;
        const nowAspect =
          now.archetype !== "video_script" && now.slides
            ? carouselAspect(now, current.network)
            : null;
        const placedMeta = placed.metadata as AssetMetadata;
        const placedFits =
          !nowAspect ||
          (placed === root && rootFits) ||
          matchesAspect(placedMeta.width, placedMeta.height, nowAspect);
        if (nowAspect !== aspect || !placedFits) {
          throw new ConflictException("La publicación cambió. Vuelve a elegir la imagen.");
        }
        const content = cardContentSchema.parse(
          placeImage(current.content as CardContent, placed.id, slideId),
        );
        const updated = await this.repo.updateContentIfEditable(tx, cardId, content, {
          imageJob: "clearUnlessRunning",
        });
        if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
        // Al historial si nació en otra card, o en otro slide de esta: la
        // tira de un slide filtra por su slide, y sin el pick la imagen se
        // perdería de la tira del slide al que entró al reemplazarla.
        if (placed.cardId !== cardId || (placed.slideId ?? FIRST_SLIDE_ID) !== targetSlide) {
          await this.assets.notePick(tx, {
            userId,
            cardId,
            assetId: placed.id,
            slideId: targetSlide,
          });
        }
        return toDto(tx, this.repo, updated);
      });
    } catch (error) {
      // El recorte que se subió y no entró: sus bytes se van, como los de un
      // borrado (después de la transacción, que ya hizo rollback).
      if (cropped) await this.assets.deleteObjects([cropped.storageKey]);
      throw error;
    }
  }

  /**
   * Elegir otra imagen del historial de la card: una versión anterior (otra
   * generación, una edición, una subida) o una que trajo de Biblioteca (F12
   * PR5). Una imagen que nunca estuvo en esta card se rechaza: entra por
   * `useFromLibrary`, que es el que la recorta si es un carrusel. Una de otro
   * usuario, por RLS, no existe.
   *
   * F12: el asset se lee con `findForUse` (`for key share`) y no con un
   * `find` suelto. Biblioteca puede estar eliminándolo en ese momento: sin el
   * lock, la card se quedaba apuntando a un asset que ya no existe.
   */
  async selectImage(
    userId: string,
    cardId: string,
    assetId: string,
    /** F10.6: en un carrusel, el slide donde se pone (sin él, la portada). */
    slideId?: string,
  ): Promise<PublicationCardDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const asset = await this.assets.findForUse(tx, assetId);
      if (!asset || !(await this.assets.inCardHistory(tx, cardId, asset))) {
        throw new NotFoundException("Esa imagen no es de esta publicación.");
      }
      // Bloqueada, después de la imagen: lo que se escribe sale de esta
      // lectura. Sin el lock, un borrado de Biblioteca o un cambio del
      // carrusel a la vez se perdía al escribir el content leído antes.
      const current = await this.repo.lockById(tx, cardId);
      if (!current) throw new NotFoundException("No encontramos esa publicación.");
      assertSlide(current.content as CardContent, slideId);
      const content = cardContentSchema.parse(
        placeImage(current.content as CardContent, assetId, slideId),
      );
      const updated = await this.repo.updateContentIfEditable(tx, cardId, content, {
        imageJob: "supersedeStale",
      });
      if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
      return toDto(tx, this.repo, updated);
    });
  }

  /**
   * Todas las imágenes que tuvo la card (las que nacieron en ella y las que
   * trajo de Biblioteca), de la más vieja a la más nueva, con cómo nació cada
   * una: la tira de versiones. Se puede pedir en cualquier
   * estado de la card (una programada también muestra su historial); lo que
   * no deja es elegir otra.
   */
  async versions(userId: string, cardId: string): Promise<CardImageVersionDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const card = await this.repo.findById(tx, cardId);
      if (!card) throw new NotFoundException("No encontramos esa publicación.");
      const rows = await this.assets.listByCard(tx, cardId);
      // Un recorte no tiene fila de generación: la dibujó quien hizo su original,
      // que puede no estar en esta lista (una de Biblioteca que entró recortada).
      const originals = rows.flatMap(({ asset, generation }) => {
        const { croppedFrom } = asset.metadata as AssetMetadata;
        return !generation && croppedFrom ? [croppedFrom] : [];
      });
      const generationOf = await this.assets.generationsOf(tx, originals);
      return rows.map(({ asset, kind, instruction, parentAssetId, generation }) => ({
        assetId: asset.id,
        source: asset.source,
        kind,
        instruction,
        parentAssetId,
        alt: (asset.metadata as AssetMetadata).alt ?? null,
        slideId: asset.slideId,
        croppedFrom: (asset.metadata as AssetMetadata).croppedFrom ?? null,
        width: (asset.metadata as AssetMetadata).width,
        height: (asset.metadata as AssetMetadata).height,
        createdAt: asset.createdAt.toISOString(),
        ...authorOf(
          generation ?? generationOf.get((asset.metadata as AssetMetadata).croppedFrom ?? ""),
        ),
      }));
    });
  }

  // ── F10.6: los slides del carrusel ──────────────────────────────────
  //
  // Una card que no es carrusel se ve como un carrusel de uno (slidesOf):
  // agregarle un slide la vuelve carrusel con lo que ya tenía de portada, y
  // quitarle hasta dejar uno la regresa a imagen suelta (withSlides).

  /** "+ Agregar slide": al final, con su prompt o vacío. Respeta el tope de la red. */
  async addSlide(userId: string, cardId: string, body: AddSlideBody): Promise<PublicationCardDto> {
    // Al volverse carrusel, la proporción del carrusel es la de la imagen que
    // ya tenía (la portada), no la primera de la red: si no, la portada
    // quedaría fuera de la proporción de todo lo que se genere después.
    const before = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.findById(tx, cardId),
    );
    let initialAspect: ImageAspectRatio | undefined;
    const beforeContent = before?.content as CardContent | undefined;
    if (
      before &&
      beforeContent &&
      beforeContent.archetype !== "video_script" &&
      !beforeContent.slides &&
      beforeContent.assetIds[0]
    ) {
      const cover = await this.dbService.runWithTenant(userId, (tx) =>
        this.assets.find(tx, beforeContent.assetIds[0]!),
      );
      const meta = cover?.metadata as AssetMetadata | undefined;
      if (meta?.width && meta.height) {
        initialAspect = nearestAspect(
          meta.width,
          meta.height,
          IMAGE_ASPECT_OPTIONS[before.network],
        );
      }
    }
    return this.changeSlides(
      userId,
      cardId,
      (slides, card) => {
        const max = NETWORK_MAX_IMAGES[card.network];
        if (slides.length >= max) {
          throw new BadRequestException(
            `${NETWORK_LABELS[card.network]} acepta hasta ${String(max)} imágenes por publicación.`,
          );
        }
        return [
          ...slides,
          { id: randomUUID(), ...(body.imagePrompt ? { imagePrompt: body.imagePrompt } : {}) },
        ];
      },
      initialAspect,
    );
  }

  /** El prompt de un slide: lo que se va a generar para él. */
  async updateSlide(
    userId: string,
    cardId: string,
    slideId: string,
    imagePrompt: string,
  ): Promise<PublicationCardDto> {
    return this.changeSlides(userId, cardId, (slides) => {
      const found = slides.some((s) => s.id === slideId);
      if (!found) throw new NotFoundException("Ese slide ya no está en el carrusel.");
      return slides.map((s) => (s.id === slideId ? { ...s, imagePrompt } : s));
    });
  }

  /**
   * Quitar un slide. Su imagen, si tenía, sigue en las versiones de la card.
   * No mientras corre un trabajo de imagen, ni siquiera sobre OTRO slide:
   * quitar uno puede devolver la card a imagen suelta, y la imagen que llega
   * (ya cobrada) se quedaría sin lugar. Agregar y reordenar sí se permiten:
   * no cambian el id de ningún slide.
   */
  async deleteSlide(userId: string, cardId: string, slideId: string): Promise<PublicationCardDto> {
    return this.changeSlides(userId, cardId, (slides, card) => {
      if (slides.length < 2) {
        throw new BadRequestException("Esta publicación no es un carrusel.");
      }
      if (!slides.some((s) => s.id === slideId)) {
        throw new NotFoundException("Ese slide ya no está en el carrusel.");
      }
      if (generating(card)) {
        throw new ConflictException(
          "Hay una imagen generándose en este carrusel. Espera a que termine para quitar slides.",
        );
      }
      return slides.filter((s) => s.id !== slideId);
    });
  }

  /**
   * «Publicar con las que hay» (2026-12-24): quita de una vez los slides sin
   * imagen de las cards que se van a programar (`keepFilledSlides`). `slideIds`
   * son los que el creator vio que se quitaban: si en alguna ya no son
   * exactamente los vacíos (otra pestaña llenó uno, o se agregó otro), no se
   * quita ninguno de NINGUNA. Van todas en una transacción porque el lote se
   * programa entero o no se programa: quitar los de una y fallar en otra
   * borraría descripciones de una publicación que se queda en borrador.
   */
  async dropEmptySlides(
    userId: string,
    cards: DropEmptySlidesBody["cards"],
  ): Promise<PublicationCardDto[]> {
    // Siempre en el mismo orden: dos pestañas con el mismo lote no se bloquean
    // una a la otra.
    const ordered = [...cards].sort((a, b) => a.cardId.localeCompare(b.cardId));
    return this.dbService.runWithTenant(userId, async (tx) => {
      const updated: PublicationCardDto[] = [];
      for (const { cardId, slideIds } of ordered) {
        updated.push(
          await this.changeSlidesIn(tx, cardId, (slides, card) => {
            const network = NETWORK_LABELS[card.network];
            if (generating(card)) {
              throw new ConflictException(
                `El carrusel de ${network} tiene una imagen generándose. Espera a que termine.`,
              );
            }
            const empty = slides.filter((s) => !s.assetId).map((s) => s.id);
            const same =
              empty.length === new Set(slideIds).size && empty.every((id) => slideIds.includes(id));
            if (slides.length < 2 || !same) {
              throw new ConflictException(
                `El carrusel de ${network} cambió. Revísalo antes de programar.`,
              );
            }
            return keepFilledSlides(slides);
          }),
        );
      }
      return updated;
    });
  }

  /** El orden nuevo: los mismos slides, todos. El primero es la portada. */
  async reorderSlides(
    userId: string,
    cardId: string,
    slideIds: string[],
  ): Promise<PublicationCardDto> {
    return this.changeSlides(userId, cardId, (slides) => {
      const byId = new Map(slides.map((s) => [s.id, s]));
      const same =
        slideIds.length === slides.length &&
        new Set(slideIds).size === slideIds.length &&
        slideIds.every((id) => byId.has(id));
      if (!same) {
        // Otra pestaña agregó o quitó uno mientras se arrastraba: se rechaza
        // entero en vez de adivinar dónde iba lo que no vino.
        throw new ConflictException("El carrusel cambió. Vuelve a ordenarlo.");
      }
      return slideIds.map((id) => byId.get(id)!);
    });
  }

  /**
   * "Recorte: 4:5 / 1:1": la proporción de todo el carrusel. Las imágenes
   * que ya tiene y no están en esa proporción se recortan al centro, como
   * COPIAS: la original queda en las versiones, por si se vuelve atrás. Lo
   * que se genere después ya sale en la proporción elegida.
   */
  async setSlidesAspect(
    userId: string,
    cardId: string,
    aspectRatio: ImageAspectRatio,
  ): Promise<PublicationCardDto> {
    const card = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, cardId));
    if (!card) throw new NotFoundException("No encontramos esa publicación.");
    this.assertCanChangeImage(card);
    const content = card.content as CardContent;
    if (content.archetype === "video_script" || !content.slides) {
      throw new BadRequestException("Esta publicación no es un carrusel.");
    }
    if (!IMAGE_ASPECT_OPTIONS[card.network].includes(aspectRatio)) {
      throw new BadRequestException("Esa proporción no se usa en esta red.");
    }
    if (generating(card)) {
      throw new ConflictException(
        "Hay una imagen generándose. Espera a que termine para recortar.",
      );
    }

    // Recortar y subir afuera de la transacción: son bytes y storage, y la
    // card no se bloquea mientras tanto. Siempre desde la ORIGINAL de cada
    // imagen (`croppedFrom`): volver a una proporción anterior regresa a la
    // original en vez de recortar un recorte.
    const replacement = new Map<string, string>();
    // De qué original sale cada reemplazo: se vuelve a bloquear al final.
    const rootOf = new Map<string, string>();
    // Originales de otra card que regresan, con el slide al que regresan.
    const foreignBack = new Map<string, string | null>();
    // El recorte es versión del MISMO slide que la imagen que reemplaza.
    const slideOf = new Map(content.slides.flatMap((s) => (s.assetId ? [[s.assetId, s.id]] : [])));
    const newAssets: Awaited<ReturnType<AssetsService["storeImage"]>>[] = [];
    for (const assetId of new Set(content.slides.flatMap((s) => (s.assetId ? [s.assetId] : [])))) {
      const shown = await this.dbService.runWithTenant(userId, (tx) =>
        this.assets.find(tx, assetId),
      );
      if (!shown) continue;
      const shownMeta = shown.metadata as AssetMetadata;
      // Lo que ya se ve en la proporción se queda: sin copias repetidas.
      if (matchesAspect(shownMeta.width, shownMeta.height, aspectRatio)) continue;
      const rootId = shownMeta.croppedFrom ?? shown.id;
      const root =
        rootId === shown.id
          ? shown
          : await this.dbService.runWithTenant(userId, (tx) => this.assets.find(tx, rootId));
      if (!root) continue;
      const bytes = await this.assets.readBytes(root);
      const cropped = await fitToAspect(bytes, aspectRatio);
      if (cropped === bytes) {
        // La original ya está en la proporción: vuelve ella, sin copia.
        if (root.id !== assetId) {
          replacement.set(assetId, root.id);
          rootOf.set(assetId, root.id);
          // Una original traída de Biblioteca que regresa: al historial, como
          // todo lo que la card muestra (F12 PR5).
          if (root.cardId !== cardId) foreignBack.set(root.id, slideOf.get(assetId) ?? null);
        }
        continue;
      }
      const meta = root.metadata as AssetMetadata;
      const stored = await this.assets.storeImage({
        userId,
        cardId,
        chatId: card.chatId,
        data: cropped,
        source: root.source,
        metadata: {
          ...(meta.alt ? { alt: meta.alt } : {}),
          ...(meta.originalName ? { originalName: meta.originalName } : {}),
          croppedFrom: root.id,
        },
        // El slide donde está HOY (pudo venir de otro: antes de F10.6.1 la tira
        // mostraba las de toda la card); el de origen, solo si no está puesta.
        slideId: slideOf.get(assetId) ?? shown.slideId ?? null,
      });
      newAssets.push(stored);
      replacement.set(assetId, stored.id);
      rootOf.set(assetId, root.id);
    }

    // Recortes que se subieron y no entran (su original se eliminó): sus
    // bytes se borran después del commit, como los de un borrado.
    const orphanKeys: string[] = [];
    const dto = await this.dbService.runWithTenant(userId, async (tx: Tx) => {
      // F12: cada original de la que sale un reemplazo, bloqueada contra un
      // borrado de Biblioteca (ver selectImage). Si se eliminó mientras se
      // recortaba, sus reemplazos no entran: ni ella vuelve, ni un recorte
      // huérfano de una original que ya no existe. Antes que la card, en el
      // mismo orden que el borrado (imagen, después card): al revés, los dos
      // se podían esperar uno al otro.
      const gone = new Set<string>();
      for (const rootId of [...new Set(rootOf.values())].sort()) {
        if (!(await this.assets.findForUse(tx, rootId))) gone.add(rootId);
      }
      for (const [assetId, rootId] of rootOf) {
        if (gone.has(rootId)) replacement.delete(assetId);
      }
      const current = await this.repo.lockById(tx, cardId);
      if (!current) throw new NotFoundException("No encontramos esa publicación.");
      // Otra vez con la card bloqueada: un "Generar" pudo arrancar mientras se
      // recortaba, y su imagen saldría en la proporción vieja.
      if (generating(current)) {
        throw new ConflictException(
          "Hay una imagen generándose. Espera a que termine para recortar.",
        );
      }
      for (const stored of newAssets) {
        const croppedFrom = (stored.metadata as AssetMetadata | undefined)?.croppedFrom;
        if (croppedFrom && gone.has(croppedFrom)) {
          orphanKeys.push(stored.storageKey);
          continue;
        }
        await this.assets.record(tx, stored);
      }
      const now = current.content as CardContent;
      if (now.archetype === "video_script" || !now.slides) {
        throw new ConflictException("El carrusel cambió. Vuelve a intentarlo.");
      }
      // Sobre los slides de AHORA: un slide que cambió de imagen mientras se
      // recortaba se queda con la suya (su recorte no aplica).
      const slides = now.slides.map((s) => {
        const next = s.assetId ? replacement.get(s.assetId) : undefined;
        return next ? { ...s, assetId: next } : s;
      });
      const next = cardContentSchema.parse({
        ...withSlides(now, slides),
        slidesAspect: aspectRatio,
      });
      const updated = await this.repo.updateContentIfEditable(tx, cardId, next);
      if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
      const shown = new Set(slides.flatMap((s) => (s.assetId ? [s.assetId] : [])));
      for (const [id, slide] of foreignBack) {
        if (shown.has(id))
          await this.assets.notePick(tx, { userId, cardId, assetId: id, slideId: slide });
      }
      return toDto(tx, this.repo, updated);
    });
    await this.assets.deleteObjects(orphanKeys);
    return dto;
  }

  /**
   * Lo común: la card bloqueada, los slides de ahora, el cambio, y de vuelta
   * a la card con `assetIds` rederivado. El trabajo de imagen no se toca.
   */
  private async changeSlides(
    userId: string,
    cardId: string,
    change: (slides: CarouselSlide[], card: CardRow) => CarouselSlide[],
    /** Solo al volverse carrusel: la proporción con que nace. */
    initialAspect?: ImageAspectRatio,
  ): Promise<PublicationCardDto> {
    return this.dbService.runWithTenant(userId, (tx) =>
      this.changeSlidesIn(tx, cardId, change, initialAspect),
    );
  }

  /** Lo mismo dentro de una transacción que ya existe, para cambiar varias cards o ninguna. */
  private async changeSlidesIn(
    tx: Tx,
    cardId: string,
    change: (slides: CarouselSlide[], card: CardRow) => CarouselSlide[],
    initialAspect?: ImageAspectRatio,
  ): Promise<PublicationCardDto> {
    const card = await this.repo.lockById(tx, cardId);
    if (!card) throw new NotFoundException("No encontramos esa publicación.");
    this.assertCanChangeImage(card);
    const current = card.content as CardContent;
    const wasCarousel = current.archetype !== "video_script" && Boolean(current.slides);
    const changed = withSlides(current, change(slidesOf(current), card));
    const becameCarousel =
      !wasCarousel && changed.archetype !== "video_script" && Boolean(changed.slides);
    const content = cardContentSchema.parse(
      becameCarousel && initialAspect ? { ...changed, slidesAspect: initialAspect } : changed,
    );
    const updated = await this.repo.updateContentIfEditable(tx, cardId, content);
    if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
    return toDto(tx, this.repo, updated);
  }

  /**
   * 2026-12-24: elegir, cambiar o quitar (`null`) la imagen de la que las de la
   * card toman el estilo. No genera nada ni toca las que ya tiene: vale para la
   * siguiente. Un trabajo en curso tampoco cambia: sus filas ya dicen con cuál.
   *
   * Si la imagen sirve (un adjunto enviado en el chat de ESTA card, o una suya
   * de Biblioteca) lo contesta la misma lectura que arma el DTO, después de
   * escribir y con la card bloqueada: así no hay dos reglas. Si no sirve, el
   * error deshace la escritura.
   *
   * La imagen no se bloquea: el id vive en el JSONB, sin llave foránea, y una
   * que se borra después solo deja a la card diciendo que ya no está.
   */
  async setStyleReference(
    userId: string,
    cardId: string,
    reference: StyleReference | null,
  ): Promise<PublicationCardDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const card = await this.repo.lockById(tx, cardId);
      if (!card) throw new NotFoundException("No encontramos esa publicación.");
      this.assertCanChangeImage(card);
      const content = cardContentSchema.parse(
        withStyleReference(card.content as CardContent, reference),
      );
      const updated = await this.repo.updateContentIfEditable(tx, cardId, content);
      if (!updated) throw new ConflictException(NOT_EDITABLE_MESSAGE);
      const dto = await toDto(tx, this.repo, updated);
      if (reference && !dto.styleReferenceState?.available) {
        throw new NotFoundException(
          "attachmentId" in reference ? "Esa imagen ya no está en este chat." : GONE_FROM_LIBRARY,
        );
      }
      return dto;
    });
  }

  private assertCanChangeImage(card: CardRow): void {
    if (!acceptsImage(card.content as CardContent)) {
      throw new BadRequestException("Esta publicación es un guion de video: no lleva imagen.");
    }
    if (!EDITABLE_CARD_STATUSES.includes(card.status)) {
      throw new ConflictException(NOT_EDITABLE_MESSAGE);
    }
  }
}

/** Si la card tiene un trabajo de imagen corriendo de verdad (no uno ya dado por muerto). */
function generating(card: CardRow): boolean {
  const job = card.imageJob as CardImageJob | null;
  return (
    job?.status === "generating" && Date.now() - Date.parse(job.startedAt) <= IMAGE_JOB_STALE_MS
  );
}

/** Un `slideId` que no es de la card: 404, no un 200 que no hace nada. */
function assertSlide(content: CardContent, slideId: string | undefined): void {
  if (slideId !== undefined && !hasSlide(content, slideId)) {
    throw new NotFoundException("Ese slide ya no está en el carrusel.");
  }
}
