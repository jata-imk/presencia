import type { LanguageModelUsage } from "ai";
import { creditReason, planTier } from "../db/schema.js";
import type {
  AiTaskKind,
  ImageTaskKind,
  MemoryTaskKind,
  NonLanguageTaskKind,
} from "../ai/provider-registry.js";

// F5 (ADR-012 addendum, 2026-08-09): la unidad normalizada del ledger.
// Nunca tokens directos (no expresan el costo de una imagen), nunca
// dólares directos (los precios de proveedor cambian bajo los pies).
// Enteros siempre — dinero en float es como nacen los bugs de contabilidad
// que nadie encuentra.

export type PlanTier = (typeof planTier.enumValues)[number];
export type CreditReason = (typeof creditReason.enumValues)[number];

/**
 * Las tareas que se cobran por tokens.
 *
 * Las dos de tendencias quedan fuera: el refresco periódico lo absorbe el
 * negocio, y adelantarlo se cobra con tarifa fija (`flat.trend_refresh`)
 * porque el grueso de su costo es el fee por consulta, no los tokens. Que
 * tengan fila en `ai_usage_events` (F9.8) es telemetría de gasto, no cobro.
 *
 * Las de imagen (F10) tampoco: una imagen cuesta lo mismo siempre
 * (`flat.image_generation`, por imagen), sin importar los tokens que el
 * proveedor reporte por ella.
 *
 * Anotar el Resumen de memoria (F12.7) tampoco: nadie lo pidió, corre solo
 * cuando un chat queda inactivo, y lo absorbe el negocio. Ni corregirlo desde
 * su pantalla: se arregla algo que Presencia anotó sola (tiene tope diario).
 * Ni redactarlo para leerlo: solo corre si algo cambió.
 *
 * Ni la búsqueda web ni la transcripción (F11): no son modelos de texto, y
 * cobran con tarifa fija (`flat.web_search`, `flat.audio_transcription`).
 */
export type TokenBilledTaskKind = Exclude<
  AiTaskKind,
  | "trends_search"
  | "trends_structure"
  | "memory_distill"
  | "memory_ask"
  | "memory_summary"
  | NonLanguageTaskKind
  | ImageTaskKind
  | MemoryTaskKind
>;

export interface TokenRate {
  /** Unidades por cada 1,000 tokens de este tipo. */
  input: number;
  output: number;
  cachedInput: number;
}

export interface RateCard {
  version: number;
  /**
   * Traducción a objeto contable: cuántas unidades "gasta" una publicación
   * típica. Es el denominador de "te alcanza para ~N publicaciones más" —
   * nunca se muestra el número crudo de unidades al usuario.
   */
  unitsPerPublication: number;
  /** Gate antes de arrancar un turno de chat (bloqueo suave, no cobro). */
  minimumTurnUnits: number;
  /**
   * Qué salida se cobra. "total" (v1) incluye los tokens de razonamiento, que
   * el creator no ve; "visible" (v2, F10.7) los descuenta: el esfuerzo lo
   * elegimos nosotros por calidad, y el mismo pedido no debe gastar más % de
   * cuota porque un turno pensó el doble. El costo promedio de pensar va en
   * la tarifa, no en la variación de cada turno.
   */
  outputBasis: "total" | "visible";
  perThousandTokens: Record<TokenBilledTaskKind, TokenRate>;
  /** Costo fijo para acciones que no se miden en tokens del turno de chat. */
  flat: Partial<Record<CreditReason, number>>;
}

// Todos los valores numéricos de aquí abajo son PROVISIONALES — se calibran
// con datos reales de ai_usage_events en "Backlog · Calibrar rate card con
// datos reales de consumo" (bloqueada por falta de consumo real, no F5).
// F5 entrega el mecanismo: versionado, para que recalibrar no rompa los
// asientos viejos (ADR-012).

export const CURRENT_RATE_CARD_VERSION = 3;

const UTILITY_RATE: TokenRate = { input: 2, output: 6, cachedInput: 1 };
const ADAPT_RATE: TokenRate = { input: 5, output: 15, cachedInput: 2 };
const CHAT_RATE: TokenRate = { input: 8, output: 24, cachedInput: 2 };

const PER_THOUSAND_TOKENS: Record<TokenBilledTaskKind, TokenRate> = {
  chat: CHAT_RATE,
  chat_title: UTILITY_RATE,
  history_compaction: UTILITY_RATE,
  analytics_narration: UTILITY_RATE,
  content_digest: UTILITY_RATE,
  post_adapt: ADAPT_RATE,
  voice_distill: ADAPT_RATE,
  // Mismo modelo que el chat (MODEL_BY_TASK), misma tarifa.
  voice_preview: CHAT_RATE,
};

const V1: RateCard = {
  version: 1,
  unitsPerPublication: 1000,
  minimumTurnUnits: 50,
  outputBasis: "total",
  perThousandTokens: PER_THOUSAND_TOKENS,
  flat: {
    idea_generation: 300,
    multi_adapt: 900,
    image_generation: 700,
    weekly_calendar: 1800,
    // Adelantar el refresco de tendencias (F9.6). Tarifa fija y no por
    // tokens porque el grueso del costo NO son tokens: el fee del grounding
    // se cobra por consulta de búsqueda —4 por refresco en F9.6; desde v3,
    // 3,200 con las ~11 de Helium— y los dos
    // modelos que intervienen aportan unos pocos miles de tokens entre los
    // dos. Cobrarlo por tokens subestimaría justo la parte cara.
    //
    // El refresco PERIÓDICO no pasa por acá: lo absorbe el negocio
    // (ADR-024). Esto solo cobra adelantarlo.
    trend_refresh: 800,
    // F10.10: una búsqueda de `buscar_en_web` (ADR-028). Brave cobra $0.005
    // por consulta; con la misma relación unidades/dólar que una imagen y el
    // refresco de tendencias (~14-16k unidades por dólar de costo), 75. Una
    // cuota creator alcanza para ~400 búsquedas al mes si no hiciera nada más.
    // Los resultados que el modelo lee ya se cobran como tokens del turno.
    // Entró a la tabla v1 (y v2, que la extiende) sin subir versión: es una
    // razón nueva, ningún asiento viejo la usa.
    web_search: 75,
    // F11: un minuto iniciado de nota de voz transcrita (ADR-030), cobrado con
    // `spend({ count: minutos })`. Sale de Groq, el principal ($0.00067 por
    // minuto): la misma relación de ~15k unidades por dólar da 10. El
    // respaldo (OpenAI; gpt-transcribe desde el 2026-12-21, ~6.7× más caro)
    // cobra igual, como los dos generadores de imagen: cuando cae, el
    // negocio absorbe la diferencia. Por minuto
    // iniciado, una nota de 12 s paga 60: ese es el margen (decisión de Jose,
    // 2026-11-03). Un creator con 20 notas de un minuto al día gasta ~20% de
    // su cuota en transcribir. Sin subir versión, igual que `web_search`.
    audio_transcription: 10,
    // `ritmo_narration` NO está acá, y no es un olvido: se cobra por tokens
    // (perThousandTokens.analytics_narration), no con tarifa fija, porque su
    // costo depende del texto que produce.
  },
};

export const RATE_CARDS: Record<number, RateCard> = {
  1: V1,
  // F10.7: misma tarifa, la salida se cobra sin el razonamiento. Las unidades
  // no suben para cubrirlo: con gpt-6-luna@high un turno cuesta ~25× menos que con
  // gpt-5.6-terra, con el que se fijaron las de v1 (suite cultural del
  // 2026-10-06 en docs/reference/suite-cultural/).
  2: { ...V1, version: 2, outputBasis: "visible" },
  // Bake-off de Ritmo (2026-12-21, ADR-004): Gemini Helium busca las
  // tendencias, y adelantar el refresco cobra lo que cuesta, ya no las 4
  // consultas que se suponían. Medido en 9 refrescos: 11.3 consultas de
  // grounding ($14 por 1,000) más los tokens de Helium y la estructura,
  // ~$0.21 por refresco (docs/reference/bakeoff-ritmo/). Con la relación de
  // ~15k unidades por dólar de `image_generation` y `web_search`, 3,200.
  // Las consultas se cobran aunque caigan en la capa gratuita de Google: la
  // capa es del negocio, no de un creator (Jose, 2026-12-21: se cobra lo que
  // consume, y las cuotas por plan se ajustan después). Si Helium cae a 3.8
  // Flash, el refresco cuesta la mitad y cobra igual, como los dos
  // generadores de imagen.
  3: {
    ...V1,
    version: 3,
    outputBasis: "visible",
    flat: { ...V1.flat, trend_refresh: 3200 },
  },
};

// Cuota mensual por tier (unidades). Vive en código, no en la DB —
// cambiarla no debe requerir migración.
export const PLAN_QUOTAS: Record<PlanTier, number> = {
  creator: 30_000,
  pro: 90_000,
  agencia: 300_000,
};

export function getRateCard(version: number = CURRENT_RATE_CARD_VERSION): RateCard {
  const card = RATE_CARDS[version];
  if (!card) throw new Error(`No hay rate card registrada para la versión ${version}.`);
  return card;
}

export interface ChatTurnUsage {
  inputTokens: number;
  /** Total de salida, razonamiento incluido: lo que reporta el proveedor. */
  outputTokens: number;
  cachedInputTokens: number | null;
  /** La parte de `outputTokens` que el modelo pensó; null si no la reporta. */
  reasoningTokens?: number | null;
}

/** El usage del SDK en la forma que cobra `charge()`. Un solo lugar, para que ningún call site olvide el razonamiento. */
export function chargeUsageOf(usage: LanguageModelUsage): ChatTurnUsage {
  return {
    inputTokens: usage.inputTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    cachedInputTokens: usage.inputTokenDetails.cacheReadTokens ?? null,
    reasoningTokens: usage.outputTokenDetails.reasoningTokens ?? null,
  };
}

/**
 * Normaliza el usage crudo de un turno (misma forma que
 * AiUsageRepository.insertEvent) a unidades enteras. Nunca retorna 0: el
 * CHECK (delta <> 0) de credit_ledger prohíbe asientos nulos, y todo turno
 * real con respuesta cuesta al menos 1 unidad.
 */
export function quoteChatTurn(
  usage: ChatTurnUsage,
  taskKind: TokenBilledTaskKind,
  version: number = CURRENT_RATE_CARD_VERSION,
): number {
  const card = getRateCard(version);
  const rate = card.perThousandTokens[taskKind];
  const cached = usage.cachedInputTokens ?? 0;
  const billableInput = Math.max(usage.inputTokens - cached, 0);
  const billableOutput =
    card.outputBasis === "visible"
      ? Math.max(usage.outputTokens - (usage.reasoningTokens ?? 0), 0)
      : usage.outputTokens;
  const units =
    (billableInput / 1000) * rate.input +
    (cached / 1000) * rate.cachedInput +
    (billableOutput / 1000) * rate.output;
  return Math.max(Math.ceil(units), 1);
}

/** Costo fijo de una acción no medida en tokens. Lanza si el reason no tiene tarifa fija. */
export function quoteFlatAction(
  reason: CreditReason,
  version: number = CURRENT_RATE_CARD_VERSION,
): number {
  const units = getRateCard(version).flat[reason];
  if (units === undefined) {
    throw new Error(`El rate card v${version} no tiene tarifa fija para "${reason}".`);
  }
  return units;
}

/**
 * Qué porción de la cuota del mes se lleva una acción de tarifa fija.
 *
 * El otro objeto contable, además de "publicaciones": `unitsToPublications`
 * redondea hacia abajo contra 1.000 unidades, así que todo lo que cuesta menos
 * de una publicación se muestra como "0" — inservible justo para anunciar el
 * precio de un botón. El porcentaje sí distingue.
 *
 * Con un decimal, y nunca 0 si la acción cuesta algo: "0%" en un botón que
 * cobra es mentira, aunque sea una mentira de redondeo.
 */
export function flatActionPercentOfQuota(
  reason: CreditReason,
  tier: PlanTier,
  version: number = CURRENT_RATE_CARD_VERSION,
): number {
  return flatActionsPercentOfQuota(reason, 1, tier, version);
}

/**
 * Lo mismo para `count` acciones de un golpe: "Generar las 3 que faltan" de
 * un carrusel (F10.7: una imagen por slide). Se redondea UNA vez sobre el
 * total: sumar porcentajes ya redondeados daría 6.9% por algo que cuesta
 * 7.0%. La web recibe estos totales ya calculados (`batchPercents`).
 */
export function flatActionsPercentOfQuota(
  reason: CreditReason,
  count: number,
  tier: PlanTier,
  version: number = CURRENT_RATE_CARD_VERSION,
): number {
  const units = quoteFlatAction(reason, version) * count;
  const quota = PLAN_QUOTAS[tier];
  if (quota <= 0) return 0;
  return Math.max(Math.round((units / quota) * 1000) / 10, 0.1);
}

/** El objeto contable que ve el usuario: cuántas publicaciones más le alcanzan. */
export function unitsToPublications(
  units: number,
  version: number = CURRENT_RATE_CARD_VERSION,
): number {
  return Math.max(Math.floor(units / getRateCard(version).unitsPerPublication), 0);
}
