import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  cardIdParamSchema,
  chatIdParamSchema,
  editCardImageBodySchema,
  restyleCarouselBodySchema,
  generateCardImageBodySchema,
  generateChatImageBodySchema,
  generateLibraryImageBodySchema,
  imageQuoteQuerySchema,
  setImageGeneratorBodySchema,
  type ChatImageGenerationsDto,
  type CurrentLibraryGenerationDto,
  type ImageQuoteDto,
  type ImagesConfigDto,
  type LibraryGenerationDto,
  type PublicationCardDto,
  type SetImageGeneratorBody,
} from "@presencia/shared";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { ImageGenerationService } from "./image-generation.service.js";

// Sin prefijo de clase: una ruta cuelga de la card (`/cards/:id/images`), otra
// es de la app (`/images/config`), igual que CardsController, y la imagen
// suelta (F12 PR10) cuelga de Biblioteca (`/library/generations`). Esa vive
// aquí y no en LibraryController porque la lógica es de este servicio, y sin
// "images" en la ruta: Biblioteca guardará más que imágenes (F12.7). La que
// se pide desde una propuesta del chat (F12 PR11) cuelga del chat
// (`/chats/:chatId/image-generations`), por la misma razón: es este servicio.
@Controller()
export class ImagesController {
  constructor(@Inject(ImageGenerationService) private readonly service: ImageGenerationService) {}

  /**
   * El precio que anuncia "Generar imagen" (en %) y los generadores. Con
   * `?chatId=` (F12.7), el estilo por defecto es el de la voz de ese chat: el
   * chip arranca en él y lo manda al generar.
   */
  @Get("images/config")
  config(
    @CurrentUser() user: SessionUser,
    @Query("chatId") chatId?: string,
  ): Promise<ImagesConfigDto> {
    if (chatId === undefined) return this.service.config(user.id);
    const parsed = chatIdParamSchema.safeParse({ id: chatId });
    if (!parsed.success) throw new BadRequestException("El id del chat no es válido.");
    return this.service.config(user.id, parsed.data.id);
  }

  /** El generador predeterminado del creator: vale en todos sus chats y en Biblioteca. */
  @Put("images/generator")
  async setGenerator(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<SetImageGeneratorBody> {
    const parsed = setImageGeneratorBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Elige un generador de imágenes.");
    return { generator: await this.service.setDefaultGenerator(user.id, parsed.data.generator) };
  }

  /**
   * El precio de N imágenes juntas, aunque sean de varias cards, y si la cuota
   * alcanza para todas: lo que anuncia «Generar y programar».
   */
  @Get("images/quote")
  quote(@CurrentUser() user: SessionUser, @Query() query: unknown): Promise<ImageQuoteDto> {
    const parsed = imageQuoteQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException("La cantidad de imágenes no es válida.");
    return this.service.quote(user.id, parsed.data.count);
  }

  /** "Generar imagen": encola y devuelve la card en "generando". */
  @Post("cards/:id/images")
  generate(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = cardIdParamSchema.safeParse({ id });
    if (!cardId.success) throw new BadRequestException("El id de la publicación no es válido.");
    const parsed = generateCardImageBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Describe la imagen que quieres generar.");
    return this.service.request(user.id, cardId.data.id, parsed.data);
  }

  /** "Más cálida", "sin gente": edita la imagen elegida. Encola igual que generar. */
  @Post("cards/:id/images/edit")
  edit(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = cardIdParamSchema.safeParse({ id });
    if (!cardId.success) throw new BadRequestException("El id de la publicación no es válido.");
    const parsed = editCardImageBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Escribe qué quieres cambiar de la imagen.");
    return this.service.requestEdit(user.id, cardId.data.id, parsed.data);
  }

  /**
   * Pulido post-F12.7, PR C: «Aplicar a las N imágenes» del carrusel. Pasa
   * cada slide con imagen al estilo elegido, conservándola. Encola igual que
   * generar.
   */
  @Post("cards/:id/images/restyle")
  restyle(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ): Promise<PublicationCardDto> {
    const cardId = cardIdParamSchema.safeParse({ id });
    if (!cardId.success) throw new BadRequestException("El id de la publicación no es válido.");
    const parsed = restyleCarouselBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException("Elige un estilo para el carrusel.");
    return this.service.requestRestyle(user.id, cardId.data.id, parsed.data);
  }

  /**
   * F12 PR10: "Generar imagen" en Biblioteca. Encola y devuelve la imagen en
   * "generando"; si ya había una en vuelo, devuelve esa (una a la vez).
   */
  @Post("library/generations")
  generateLoose(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<LibraryGenerationDto> {
    const parsed = generateLibraryImageBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        "Describe la imagen que quieres (de 3 a 2,000 caracteres) y elige una proporción.",
      );
    }
    return this.service.requestLoose(user.id, parsed.data);
  }

  /** F12 PR10: la imagen suelta que va en vuelo (recargar, otra pestaña, resync). */
  @Get("library/generations/current")
  async currentLoose(@CurrentUser() user: SessionUser): Promise<CurrentLibraryGenerationDto> {
    return { generation: await this.service.currentLoose(user.id) };
  }

  /**
   * F12 PR11: "Generar" en una propuesta de imagen del asistente. Encola y
   * devuelve la imagen en "generando"; si esa propuesta ya iba en vuelo,
   * devuelve esa.
   */
  @Post("chats/:chatId/image-generations")
  generateFromChat(
    @CurrentUser() user: SessionUser,
    @Param("chatId") chatId: string,
    @Body() body: unknown,
  ): Promise<LibraryGenerationDto> {
    const chat = chatIdParamSchema.safeParse({ id: chatId });
    if (!chat.success) throw new BadRequestException("El id del chat no es válido.");
    const parsed = generateChatImageBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        "Describe la imagen que quieres (de 3 a 2,000 caracteres) y elige una proporción.",
      );
    }
    return this.service.requestFromChat(user.id, chat.data.id, parsed.data);
  }

  /** F12 PR11: cómo va cada propuesta de imagen del chat (al abrirlo y en el resync). */
  @Get("chats/:chatId/image-generations")
  async chatGenerations(
    @CurrentUser() user: SessionUser,
    @Param("chatId") chatId: string,
  ): Promise<ChatImageGenerationsDto> {
    const chat = chatIdParamSchema.safeParse({ id: chatId });
    if (!chat.success) throw new BadRequestException("El id del chat no es válido.");
    return { generations: await this.service.chatGenerations(user.id, chat.data.id) };
  }

  /**
   * Post-F12 PR3: tocar una versión en la tira del bloque del chat la vuelve
   * "la imagen" de esa propuesta (se guarda: sobrevive a recargar).
   */
  @Post("chats/:chatId/image-generations/:generationId/choose")
  async chooseChatVersion(
    @CurrentUser() user: SessionUser,
    @Param("chatId") chatId: string,
    @Param("generationId") generationId: string,
  ): Promise<LibraryGenerationDto> {
    const chat = chatIdParamSchema.safeParse({ id: chatId });
    const generation = chatIdParamSchema.safeParse({ id: generationId });
    if (!chat.success || !generation.success) {
      throw new BadRequestException("El id no es válido.");
    }
    return this.service.chooseChatVersion(user.id, chat.data.id, generation.data.id);
  }
}
