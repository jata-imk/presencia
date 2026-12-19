import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
} from "@nestjs/common";
import {
  aprenderDeEdicionesBodySchema,
  createBrandVoiceBodySchema,
  decisionDeVozBodySchema,
  destilarVozBodySchema,
  idDePropuestaDeVozSchema,
  updateBrandVoiceBodySchema,
  type BrandVoiceDto,
  type BrandVoiceExampleDto,
  type PropuestasDeVozDto,
  type RevisionDeEdicionesDto,
  type VozDestiladaDto,
} from "@presencia/shared";
import { z } from "zod";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { SessionUser } from "../auth/auth.js";
import { BrandVoiceService } from "./brand-voice.service.js";
import { DestilarVozService } from "./destilar.service.js";
import { EjemploDeVozService } from "./ejemplo.service.js";
import { VozVivaService } from "./voz-viva.service.js";

/**
 * La voz de la ruta: `undefined` en `/brand-voice` (la default). El id se
 * valida aquí porque Postgres rechaza un uuid mal formado con un 500.
 */
function parseVoiceId(voiceId: string | undefined): string | null {
  if (voiceId === undefined) return null;
  const parsed = z.uuid().safeParse(voiceId);
  if (!parsed.success) throw new BadRequestException("El id de la voz no es válido.");
  return parsed.data;
}

// F12.7: las mismas acciones en dos rutas. `/brand-voice` es la Voz de marca
// del creator (la default) y `/brand-voices/:voiceId`, la voz propia de una
// carpeta. El onboarding (PUT) y destilar solo existen en la default. Una voz
// de carpeta se crea y se borra desde la carpeta (`/folders/:id/voz`).
@Controller()
export class BrandVoiceController {
  constructor(
    @Inject(BrandVoiceService) private readonly service: BrandVoiceService,
    @Inject(EjemploDeVozService) private readonly ejemplos: EjemploDeVozService,
    @Inject(DestilarVozService) private readonly destilados: DestilarVozService,
    @Inject(VozVivaService) private readonly vozViva: VozVivaService,
  ) {}

  @Get(["brand-voice", "brand-voices/:voiceId"])
  get(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
  ): Promise<BrandVoiceDto> {
    return this.service.get(user.id, parseVoiceId(voiceId));
  }

  // Onboarding paso "Voz": crea la default con los 3 obligatorios.
  // Idempotente — reenviar el paso actualiza en vez de tronar.
  @Put("brand-voice")
  put(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<BrandVoiceDto> {
    const parsed = createBrandVoiceBodySchema.safeParse(body ?? {});
    if (!parsed.success) {
      throw new BadRequestException("Los datos de tu voz de marca no son válidos.");
    }
    return this.service.upsertDefault(user.id, parsed.data);
  }

  // El editor de voz: parcial, cualquier subconjunto de campos.
  @Patch(["brand-voice", "brand-voices/:voiceId"])
  patch(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
    @Body() body: unknown,
  ): Promise<BrandVoiceDto> {
    const parsed = updateBrandVoiceBodySchema.safeParse(body ?? {});
    if (!parsed.success) {
      throw new BadRequestException("Los datos de tu voz de marca no son válidos.");
    }
    return this.service.update(user.id, parseVoiceId(voiceId), parsed.data);
  }

  // "Ver ejemplo de tu voz" (F9.7). POST porque llama al modelo y cobra: un
  // GET que cobra lo puede disparar un prefetch. 200 y no 201: no crea un
  // recurso nuevo (desde F12.5 reemplaza el último ejemplo de la voz).
  @Post(["brand-voice/ejemplo", "brand-voices/:voiceId/ejemplo"])
  @HttpCode(200)
  ejemplo(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
  ): Promise<BrandVoiceExampleDto> {
    return this.ejemplos.generar(user.id, parseVoiceId(voiceId));
  }

  // F12.5: destilar la voz desde 1-3 publicaciones. Devuelve una propuesta y
  // no guarda nada: la guarda el creator con el PATCH, después de verla.
  @Post("brand-voice/destilar")
  @HttpCode(200)
  destilar(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<VozDestiladaDto> {
    const parsed = destilarVozBodySchema.safeParse(body ?? {});
    if (!parsed.success) {
      throw new BadRequestException("Pega de 1 a 3 publicaciones tuyas de al menos 20 caracteres.");
    }
    return this.destilados.destilar(user.id, parsed.data);
  }

  // F12.5 «Aprender de mis ediciones». Las propuestas de las reglas se
  // calculan al leer; ninguna de estas rutas cambia cómo suena la voz (el
  // rasgo aceptado llega por el PATCH de «Así escribes»).
  @Get(["brand-voice/propuestas", "brand-voices/:voiceId/propuestas"])
  propuestas(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
  ): Promise<PropuestasDeVozDto> {
    return this.vozViva.propuestas(user.id, parseVoiceId(voiceId));
  }

  @Put(["brand-voice/aprender", "brand-voices/:voiceId/aprender"])
  aprender(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
    @Body() body: unknown,
  ): Promise<PropuestasDeVozDto> {
    const parsed = aprenderDeEdicionesBodySchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException("Falta decir si prendes o apagas esto.");
    return this.vozViva.aprender(user.id, parseVoiceId(voiceId), parsed.data.aprender);
  }

  // `:id` es una regla de «Aprender de mis ediciones» o la llave de un
  // hallazgo de voz de Analíticas (`m-emojis-sin-instagram`): la misma
  // pregunta con otra evidencia, en la misma columna.
  @Post(["brand-voice/propuestas/:id/decision", "brand-voices/:voiceId/propuestas/:id/decision"])
  @HttpCode(204)
  async decidir(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
    @Param("id") llave: string,
    @Body() body: unknown,
  ): Promise<void> {
    const id = idDePropuestaDeVozSchema.safeParse(llave);
    const parsed = decisionDeVozBodySchema.safeParse(body ?? {});
    if (!id.success || !parsed.success) {
      throw new BadRequestException("Esa propuesta no existe.");
    }
    await this.vozViva.decidir(user.id, parseVoiceId(voiceId), id.data, parsed.data.decision);
  }

  // Llama al modelo y cobra: POST, como el ejemplo y destilar.
  @Post(["brand-voice/revisar-ediciones", "brand-voices/:voiceId/revisar-ediciones"])
  @HttpCode(200)
  revisarEdiciones(
    @CurrentUser() user: SessionUser,
    @Param("voiceId") voiceId: string | undefined,
  ): Promise<RevisionDeEdicionesDto> {
    return this.vozViva.revisar(user.id, parseVoiceId(voiceId));
  }
}
