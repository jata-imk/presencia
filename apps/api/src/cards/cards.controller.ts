import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import {
  addSlideBodySchema,
  ASSET_UPLOAD_MAX_BYTES,
  cardIdParamSchema,
  cardImageFromAttachmentBodySchema,
  cardImageFromLibraryBodySchema,
  cardVersionParamSchema,
  chatIdParamSchema,
  conflictsQuerySchema,
  listCardsQuerySchema,
  dropEmptySlidesBodySchema,
  reorderSlidesBodySchema,
  scheduleCardBodySchema,
  scheduleGroupBodySchema,
  selectCardImageBodySchema,
  setSlidesAspectBodySchema,
  setStyleReferenceBodySchema,
  slideParamSchema,
  updateCardContentBodySchema,
  updateSlideBodySchema,
  type CardContentChangeDto,
  type CardImageVersionDto,
  type CardVersionDto,
  type PublicationCardDto,
  type ScheduleGroupResultItem,
} from "@presencia/shared";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import { fileNameFrom, readRawBody } from "../assets/read-body.js";
import { CardContentService } from "./card-content.service.js";
import { CardMediaService } from "./card-media.service.js";
import { CardsService } from "./cards.service.js";

// Sin prefijo de clase: las rutas viven en dos namespaces distintos
// (/chats/:chatId/cards, propiedad de ChatController en su dominio; y
// /cards/..., el ciclo de vida propio). Cada método declara su path completo.
@Controller()
export class CardsController {
  constructor(
    @Inject(CardsService) private readonly service: CardsService,
    @Inject(CardMediaService) private readonly media: CardMediaService,
    @Inject(CardContentService) private readonly content: CardContentService,
  ) {}

  @Get("chats/:chatId/cards")
  listByChat(
    @CurrentUser() user: SessionUser,
    @Param("chatId") chatId: string,
  ): Promise<PublicationCardDto[]> {
    const parsed = chatIdParamSchema.safeParse({ id: chatId });
    if (!parsed.success) throw new BadRequestException("El id del chat no es válido.");
    return this.service.listByChat(user.id, parsed.data.id);
  }

  @Get("cards/conflicts")
  conflicts(
    @CurrentUser() user: SessionUser,
    @Query() query: unknown,
  ): Promise<PublicationCardDto[]> {
    const parsed = conflictsQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException("El rango de fechas no es válido.");
    return this.service.findConflicts(
      user.id,
      new Date(parsed.data.from),
      new Date(parsed.data.to),
    );
  }

  // F7 (Calendario). Va ANTES de las rutas con parámetro por prolijidad, no
  // por necesidad: "cards/drafts" y "cards/conflicts" son literales y Nest ya
  // los prioriza sobre un ":id" del mismo verbo. Si algún día aparece un
  // GET cards/:id, el orden pasa a importar de verdad.
  @Get("cards/drafts")
  drafts(@CurrentUser() user: SessionUser): Promise<PublicationCardDto[]> {
    return this.service.listDrafts(user.id);
  }

  @Get("cards")
  list(@CurrentUser() user: SessionUser, @Query() query: unknown): Promise<PublicationCardDto[]> {
    const parsed = listCardsQuerySchema.safeParse(query);
    if (!parsed.success) {
      // Solo los issues `custom` son nuestros refine (rango invertido /
      // demasiado amplio) y ya vienen redactados en español. Los demás son
      // mensajes de Zod en inglés ("Invalid ISO datetime"): no se le
      // muestran al usuario, caen al genérico.
      const issue = parsed.error.issues[0];
      throw new BadRequestException(
        issue?.code === "custom" ? issue.message : "Los filtros del calendario no son válidos.",
      );
    }
    const { from, to, ...filters } = parsed.data;
    return this.service.listByRange(user.id, new Date(from), new Date(to), filters);
  }

  @Post("cards/:id/schedule")
  schedule(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsedBody = scheduleCardBodySchema.safeParse(body);
    if (!parsedBody.success)
      throw new BadRequestException("Los datos de programación no son válidos.");
    return this.service.schedule(user.id, cardId, parsedBody.data);
  }

  @Post("cards/schedule-group")
  scheduleGroup(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<ScheduleGroupResultItem[]> {
    const parsed = scheduleGroupBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Los datos de programación no son válidos.");
    return this.service.scheduleGroup(user.id, parsed.data);
  }

  @Post("cards/:id/cancel")
  cancel(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<PublicationCardDto> {
    return this.service.cancelSchedule(user.id, this.parseCardId(id));
  }

  /**
   * "Subir propia" (F10): el archivo viaja como body crudo, con su tipo en
   * Content-Type y el nombre original en X-File-Name (URI-encoded, porque un
   * header no admite acentos). El tipo declarado no se usa para decidir nada:
   * sharp mira los bytes.
   */
  @Post("cards/:id/assets")
  async uploadImage(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Query("slideId") slideId: string | undefined,
    @Req() req: Request,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    // F10.6: `?slideId=` sube a ese slide del carrusel.
    const slide = slideId === undefined ? undefined : this.parseSlideId(id, slideId);
    const data = await readRawBody(req, ASSET_UPLOAD_MAX_BYTES);
    if (data.byteLength === 0) throw new BadRequestException("No llegó ningún archivo.");
    return this.media.attachUpload(user.id, cardId, data, fileNameFrom(req), slide);
  }

  /** El historial de imágenes de la card (F10): generadas, editadas y subidas. */
  @Get("cards/:id/images")
  imageVersions(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
  ): Promise<CardImageVersionDto[]> {
    return this.media.versions(user.id, this.parseCardId(id));
  }

  /** Elegir otra de las imágenes de la card (F10): una versión anterior. */
  @Patch("cards/:id/image")
  selectImage(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = selectCardImageBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El id de la imagen no es válido.");
    return this.media.selectImage(user.id, cardId, parsed.data.assetId, parsed.data.slideId);
  }

  /**
   * F10.9: "Usar una que adjuntaste": copia una imagen enviada en el chat de
   * la card y la deja como su imagen (o la del slide). Sin costo de cuota.
   */
  @Post("cards/:id/image/from-attachment")
  imageFromAttachment(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = cardImageFromAttachmentBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El id de la imagen no es válido.");
    return this.media.attachFromAttachment(
      user.id,
      cardId,
      parsed.data.attachmentId,
      parsed.data.slideId,
    );
  }

  /**
   * F12 PR5, "Usar de Biblioteca": pone cualquier imagen del creator en la
   * card (o en el slide), por referencia. En un carrusel con otra proporción
   * entra recortada. Sin costo de cuota.
   */
  @Post("cards/:id/image/from-library")
  imageFromLibrary(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = cardImageFromLibraryBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El id de la imagen no es válido.");
    return this.media.useFromLibrary(user.id, cardId, parsed.data.assetId, parsed.data.slideId);
  }

  /**
   * 2026-12-24: la imagen de la que las de la card toman el estilo. Ponerla,
   * cambiarla o quitarla (`reference: null`). No genera nada: sin costo.
   */
  @Patch("cards/:id/style-reference")
  setStyleReference(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = setStyleReferenceBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El id de la imagen no es válido.");
    return this.media.setStyleReference(user.id, cardId, parsed.data.reference);
  }

  // ── F10.6: slides del carrusel ─────────────────────────────────────

  @Post("cards/:id/slides")
  addSlide(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = addSlideBodySchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("El slide no es válido.");
    return this.media.addSlide(user.id, cardId, parsed.data);
  }

  /** «Publicar con las que hay»: quita los slides sin imagen de todo el lote, o de ninguna. */
  @Post("cards/slides/drop-empty")
  dropEmptySlides(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<PublicationCardDto[]> {
    const parsed = dropEmptySlidesBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Los slides no son válidos.");
    return this.media.dropEmptySlides(user.id, parsed.data.cards);
  }

  /** El orden nuevo del carrusel. Antes que `:slideId` para que "order" no se lea como id. */
  @Patch("cards/:id/slides/order")
  reorderSlides(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = reorderSlidesBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El orden no es válido.");
    return this.media.reorderSlides(user.id, cardId, parsed.data.slideIds);
  }

  /** "Recorte" del carrusel. También antes que `:slideId`. */
  @Patch("cards/:id/slides/aspect")
  setSlidesAspect(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = this.parseCardId(id);
    const parsed = setSlidesAspectBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("La proporción no es válida.");
    return this.media.setSlidesAspect(user.id, cardId, parsed.data.aspectRatio);
  }

  @Patch("cards/:id/slides/:slideId")
  updateSlide(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("slideId") slideId: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const slide = this.parseSlideId(id, slideId);
    const parsed = updateSlideBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El prompt del slide no es válido.");
    return this.media.updateSlide(user.id, id, slide, parsed.data.imagePrompt);
  }

  @Delete("cards/:id/slides/:slideId")
  deleteSlide(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("slideId") slideId: string,
  ): Promise<PublicationCardDto> {
    return this.media.deleteSlide(user.id, id, this.parseSlideId(id, slideId));
  }

  /**
   * Editar a mano el texto de la card (F10.5). Autoguardado: llega cada vez
   * que el usuario deja de escribir, y la API decide si es una versión nueva
   * o la misma sesión de edición.
   */
  @Patch("cards/:id/content")
  editContent(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<CardContentChangeDto> {
    const cardId = this.parseCardId(id);
    const parsed = updateCardContentBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("El contenido no es válido.");
    return this.content.edit(user.id, cardId, parsed.data.fields, parsed.data.editSessionId);
  }

  /** El historial del texto de la card (F10.5), de la más vieja a la más nueva. */
  @Get("cards/:id/versions")
  contentVersions(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
  ): Promise<CardVersionDto[]> {
    return this.content.list(user.id, this.parseCardId(id));
  }

  /** Restaurar una versión: vuelve como una versión nueva, no se borra ninguna. */
  @Post("cards/:id/versions/:n/restore")
  restoreVersion(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("n") n: string,
  ): Promise<CardContentChangeDto> {
    const parsed = cardVersionParamSchema.safeParse({ id, n });
    if (!parsed.success) throw new BadRequestException("Esa versión no es válida.");
    return this.content.restore(user.id, parsed.data.id, parsed.data.n);
  }

  private parseCardId(id: string): string {
    const parsed = cardIdParamSchema.safeParse({ id });
    if (!parsed.success) throw new BadRequestException("El id de la publicación no es válido.");
    return parsed.data.id;
  }

  /** Valida el id de la card y el del slide juntos; devuelve el del slide. */
  private parseSlideId(id: string, slideId: string): string {
    const parsed = slideParamSchema.safeParse({ id, slideId });
    if (!parsed.success) throw new BadRequestException("El id del slide no es válido.");
    return parsed.data.slideId;
  }
}
