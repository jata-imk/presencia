import { BadRequestException, Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import {
  cardIdParamSchema,
  editCardImageBodySchema,
  generateCardImageBodySchema,
  generateLibraryImageBodySchema,
  type CurrentLibraryGenerationDto,
  type ImagesConfigDto,
  type LibraryGenerationDto,
  type PublicationCardDto,
} from "@presencia/shared";
import type { SessionUser } from "../auth/auth.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { ImageGenerationService } from "./image-generation.service.js";

// Sin prefijo de clase: una ruta cuelga de la card (`/cards/:id/images`), otra
// es de la app (`/images/config`), igual que CardsController, y la imagen
// suelta (F12 PR10) cuelga de Biblioteca (`/library/generations`). Esa vive
// aquí y no en LibraryController porque la lógica es de este servicio, y sin
// "images" en la ruta: Biblioteca guardará más que imágenes (F12.7).
@Controller()
export class ImagesController {
  constructor(@Inject(ImageGenerationService) private readonly service: ImageGenerationService) {}

  /** El precio que anuncia "Generar imagen" (en %) y si hay otro generador. */
  @Get("images/config")
  config(@CurrentUser() user: SessionUser): Promise<ImagesConfigDto> {
    return this.service.config(user.id);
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
}
