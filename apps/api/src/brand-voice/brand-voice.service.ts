import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import {
  asVerticalId,
  brandVoiceExampleSchema,
  formalityToRegister,
  imageStyleSchema,
  retiredImageStyle,
  type ImageStyle,
  goalsDeExtras,
  modoDeGoals,
  normalizeExpression,
  REFERENCE_EXAMPLE_REJECTED,
  REGISTER_FORMALITY_ANCHORS,
  type BrandVoiceDto,
  type BrandVoiceExampleDto,
  type BrandVoiceForPrompt,
  type BrandVoiceReferenceExample,
  type CreateBrandVoiceBody,
  type UpdateBrandVoiceBody,
} from "@presencia/shared";
import { DbService, type Tx } from "../db/db.service.js";
import {
  BrandVoiceRepository,
  CAMPOS_QUE_SUENAN,
  type BrandVoiceRow,
  type UpdateBrandVoicePatch,
} from "./brand-voice.repository.js";
import { resolveVoice } from "./resolve-voice.js";

@Injectable()
export class BrandVoiceService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(BrandVoiceRepository) private readonly repo: BrandVoiceRepository,
  ) {}

  /** `voiceId` null = la default; el id de una voz de carpeta desde F12.7. */
  get(userId: string, voiceId: string | null): Promise<BrandVoiceDto> {
    return this.dbService.runWithTenant(userId, async (tx) =>
      this.toDto(await resolveVoice(this.repo, tx, voiceId)),
    );
  }

  /**
   * F12.7: la voz efectiva de un chat, dentro de la tx con tenant de quien
   * llama (ChatService la lee junto con la carpeta del chat): la de su carpeta
   * (`folders.brand_voice_id`) o, si no tiene, la default. Una voz que ya no
   * existe o no es del tenant (el RLS la filtra) también cae a la default. null si el
   * usuario todavía no tiene voz (a medio onboarding): el prompt cae a
   * BASE_SYSTEM_PROMPT sin romper el chat.
   */
  async findForPrompt(tx: Tx, voiceId: string | null): Promise<BrandVoiceForPrompt | null> {
    const row =
      (voiceId ? await this.repo.findById(tx, voiceId) : undefined) ??
      (await this.repo.findDefault(tx));
    return row ? this.toPromptShape(row) : null;
  }

  /**
   * F12.7: la voz propia de una carpeta, dentro de la tx de FoldersService.
   * Nace con el ESTILO de la del creator y nada de lo que es suyo: los datos
   * fijos, los ejemplos, la audiencia y los temas quedan vacíos (decisión de
   * Jose, 2026-12-18), para que un post del cliente no salga con el WhatsApp
   * del creator. El nicho sí pasa porque es obligatorio. Lo de Tendencias, la
   * categoría y el Modo no se copian: cuelgan siempre de la default.
   */
  async createFromDefault(tx: Tx, userId: string, name: string): Promise<string> {
    const base = await resolveVoice(this.repo, tx, null);
    const row = await this.repo.insert(tx, {
      userId,
      name,
      isDefault: false,
      marketCountry: base.marketCountry,
      marketRegion: base.marketRegion,
      niche: base.niche,
      register: base.register,
      formality: base.formality,
      allowedExpressions: base.allowedExpressions,
      bannedExpressions: base.bannedExpressions,
      useAnglicisms: base.useAnglicisms,
      preferredCtas: base.preferredCtas,
      styleNotes: base.styleNotes,
      imageStyle: base.imageStyle,
      learnFromEdits: base.learnFromEdits,
    });
    return row.id;
  }

  /** F12.7: borra la voz propia de una carpeta. La default no se borra nunca. */
  deleteOwn(tx: Tx, voiceId: string): Promise<void> {
    return this.repo.deleteOwn(tx, voiceId);
  }

  // PUT — paso "Voz" del onboarding: crea la default con los 3 campos
  // obligatorios. UPSERT atómico en el repository (brand-voice.repository.ts)
  // — reenviar el paso (doble-click) no crea una segunda fila ni truena
  // contra el índice único de is_default.
  upsertDefault(userId: string, body: CreateBrandVoiceBody): Promise<BrandVoiceDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const upserted = await this.repo.upsertDefault(tx, {
        userId,
        name: "Mi voz",
        marketCountry: body.marketCountry,
        marketRegion: body.marketRegion ?? null,
        niche: body.niche,
        audience: body.audience ?? null,
        register: body.register,
        formality: REGISTER_FORMALITY_ANCHORS[body.register],
      });
      return this.toDto(upserted);
    });
  }

  // PATCH — el editor de voz: parcial, sobre los 4 bloques.
  update(
    userId: string,
    voiceId: string | null,
    body: UpdateBrandVoiceBody,
  ): Promise<BrandVoiceDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const existing = await resolveVoice(this.repo, tx, voiceId);

      // Copia: reconcileFormality puede devolver el body tal cual, y no se
      // muta lo que mandó el controller.
      const patch: UpdateBrandVoicePatch = { ...this.reconcileFormality(body) };
      // Vaciar el campo es borrarlos: "" y null se guardan igual.
      if (patch.businessFacts === "") patch.businessFacts = null;
      // Un rasgo repetido ("Frases cortas" y "frases cortas") ocuparía dos de
      // los 8 lugares y viajaría dos veces en cada prompt.
      if (patch.styleNotes) patch.styleNotes = uniqueExpressions(patch.styleNotes);
      if (patch.referenceExamples) {
        await this.assertPublishedSources(tx, patch.referenceExamples, existing);
      }
      // "Prohibido gana" solo hace falta si cambió alguna de las dos listas. Sin
      // tocarlas, mandarlas igual hacía que cada PATCH contara como un cambio
      // a la voz (updated_at) aunque fuera el estilo de imagen.
      if (patch.allowedExpressions !== undefined || patch.bannedExpressions !== undefined) {
        const resolved = this.resolveConflicts(
          patch.allowedExpressions ?? existing.allowedExpressions,
          patch.bannedExpressions ?? existing.bannedExpressions,
        );
        patch.allowedExpressions = resolved.allowedExpressions;
        patch.bannedExpressions = resolved.bannedExpressions;
      }

      // ¿Cambió el VALOR de algo que suena? Un autoguardado que reenvía lo
      // mismo no es un cambio de voz (revisión del PR7).
      const suena = CAMPOS_QUE_SUENAN.some((campo) => {
        const nuevo = (patch as Record<string, unknown>)[campo];
        return nuevo !== undefined && JSON.stringify(nuevo) !== JSON.stringify(existing[campo]);
      });
      const updated = await this.repo.update(tx, existing.id, patch, { suena });
      return this.toDto(updated);
    });
  }

  /**
   * F12 PR13 ("Elegir de tus publicadas"): un ejemplo con `sourceCardId` dice
   * de qué publicación salió. Solo se revisan los ids nuevos: los ya guardados
   * pasaron esta misma revisión, y una card publicada no deja de estarlo.
   *
   * Lo que se revisa es el id, no el texto: ese lo manda el cliente (recortado
   * y sin hashtags, ver `apps/web/src/lib/voz/ejemplo-de-publicada.ts`) y no se
   * compara con la card. "De tus publicadas" en la ranura dice de dónde se
   * eligió; el texto sigue siendo del creator, como uno pegado, y es su voz la
   * que se imita.
   *
   * La misma publicación dos veces se rechaza: el ejemplo viajaría doble en
   * cada generación (la pantalla ya la apaga en la otra ranura).
   */
  private async assertPublishedSources(
    tx: Tx,
    examples: BrandVoiceReferenceExample[],
    existing: BrandVoiceRow,
  ): Promise<void> {
    const ids = examples.flatMap((e) => (e.sourceCardId ? [e.sourceCardId] : []));
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException({
        code: REFERENCE_EXAMPLE_REJECTED,
        message: "Esa publicación ya es tu otro ejemplo.",
      });
    }
    const saved = new Set(
      (existing.referenceExamples as BrandVoiceReferenceExample[]).map((e) => e.sourceCardId),
    );
    const nuevos = [
      ...new Set(
        examples
          .map((e) => e.sourceCardId)
          .filter((id): id is string => id !== undefined && !saved.has(id)),
      ),
    ];
    if (nuevos.length === 0) return;
    const publicadas = await this.repo.publishedCardIds(tx, nuevos);
    if (nuevos.some((id) => !publicadas.has(id))) {
      throw new BadRequestException({
        code: REFERENCE_EXAMPLE_REJECTED,
        message: "Esa publicación ya no está disponible para usarla de ejemplo.",
      });
    }
  }

  // formality y register viven sincronizados en el mismo objeto (doc §4):
  // si el cliente manda formality (slider de Configuración), esa es la
  // posición fina y register se recalcula desde ahí; si solo manda
  // register (single-select del onboarding), se usa su ancla fija.
  // Mandar los dos a la vez no ocurre desde nuestra UI, pero si pasara,
  // formality gana por ser el dato más específico.
  private reconcileFormality(body: UpdateBrandVoiceBody): UpdateBrandVoicePatch {
    if (body.formality !== undefined) {
      return { ...body, register: formalityToRegister(body.formality) };
    }
    if (body.register !== undefined) {
      return { ...body, formality: REGISTER_FORMALITY_ANCHORS[body.register] };
    }
    return body;
  }

  // Prohibido gana (doc §6): un modismo presente en las dos listas se saca
  // de permitidos antes de persistir. No es solo un warning de UI — este
  // dato termina literal dentro del system prompt, así que el servidor lo
  // aplica de verdad.
  private resolveConflicts(
    allowed: string[],
    banned: string[],
  ): { allowedExpressions: string[]; bannedExpressions: string[] } {
    const bannedSet = new Set(banned.map(normalizeExpression));
    return {
      allowedExpressions: allowed.filter((term) => !bannedSet.has(normalizeExpression(term))),
      bannedExpressions: banned,
    };
  }

  private toDto(row: BrandVoiceRow): BrandVoiceDto {
    return {
      id: row.id,
      name: row.name,
      isDefault: row.isDefault,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      // La columna es `text`, no un enum de Postgres: se valida contra el
      // catálogo al leer, para que una vertical retirada no viaje al cliente.
      vertical: asVerticalId(row.vertical),
      // Crudo, no resuelto: `null` significa "no lo eligió" y es lo que deja a
      // la pantalla decir "lo dedujimos de tus metas". Quien necesita el modo
      // EFECTIVO llama a `modoEfectivo` (ritmo), que es el mismo criterio que
      // se usa con la vertical.
      modo: row.modo,
      modoDerivado: modoDeGoals(goalsDeExtras(row.extras)),
      // Validado contra el catálogo, como la vertical: uno retirado viaja
      // como "no eligió" y la pantalla muestra el de siempre.
      imageStyle: asImageStyle(row.imageStyle),
      retiredImageStyle: retiredImageStyle(row.imageStyle)?.name ?? null,
      lastVoiceExample: asVoiceExample(row.lastVoiceExample),
      ...this.toPromptShape(row),
    };
  }

  /** Lo que de una fila viaja al prompt. */
  toPromptShape(row: BrandVoiceRow): BrandVoiceForPrompt {
    return {
      marketCountry: row.marketCountry,
      marketRegion: row.marketRegion,
      niche: row.niche,
      audience: row.audience,
      register: row.register,
      formality: row.formality,
      allowedExpressions: row.allowedExpressions,
      bannedExpressions: row.bannedExpressions,
      useAnglicisms: row.useAnglicisms,
      keyTopics: row.keyTopics,
      preferredCtas: row.preferredCtas,
      referenceExamples: row.referenceExamples as BrandVoiceReferenceExample[],
      styleNotes: row.styleNotes,
      businessFacts: row.businessFacts,
    };
  }
}

/** Sin repetidos por `normalizeExpression` (mayúsculas, acentos, espacios); gana el primero. */
function uniqueExpressions(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = normalizeExpression(value);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// jsonb sin tipo en la base: si la forma no es la esperada, se trata como
// "no hay ejemplo" en vez de mandarle basura a la pantalla.
function asVoiceExample(value: unknown): BrandVoiceExampleDto | null {
  const parsed = brandVoiceExampleSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function asImageStyle(value: string | null): ImageStyle | null {
  const parsed = imageStyleSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
