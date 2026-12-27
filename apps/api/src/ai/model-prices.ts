// Cuánto cuesta cada modelo que usamos, en dólares. Fuente única: el reporte
// de gasto (`pnpm --filter @presencia/api gasto`) lo lee para convertir
// `ai_usage_events` (tokens, imágenes, búsquedas) en dinero. Antes los precios
// vivían sueltos en los ADR y sumar el gasto era cuenta a mano.
//
// NO es el cobro al creator: eso es el rate card en unidades (ADR-012), que a
// propósito no tiene precio en dólares. Esto es lo que NOS cuesta a nosotros.
//
// Cómo mantenerla:
// - Un modelo que no está aquí sale "sin precio" en el reporte (con sus
//   tokens), no con un precio inventado. Agregar la fila es lo que lo arregla.
// - Cada fila dice de dónde salió y cuándo se revisó: los precios cambian.
// - Cuando un precio cambia, la fila no se pisa: se vuelve una lista de tramos
//   en orden, cada uno con `until` (el instante en que deja de regir), y el
//   último sin `until`. Así un reporte que cruza el cambio cobra cada uso con
//   la tarifa de su fecha (los Gemini 3.x Flash duplican el 2027-01-01).
// - Los niveles gratis (las 5,000 búsquedas al mes de Gemini) no se restan:
//   el reporte es el techo, no la factura.
// - Un modelo que cobra distinto según el largo del prompt (Haiku 5.5 arriba
//   de 100k, Grok desde 200k) lleva `longContext`. El tramo es por request,
//   pero `ai_usage_events` suma los steps del turno: `costOf` decide con el
//   promedio por step (`stepsCount`). Es una aproximación: un turno con un
//   step de 30k y otro de 180k promedia 105k y cobra los dos arriba. Los
//   turnos reales del chat andan en 10–25k por step, lejos de los dos cortes.

export interface ModelPrice {
  /** Dólares por millón de tokens de entrada (sin caché). */
  inputPerM: number;
  /** Dólares por millón de tokens de entrada servidos desde caché. */
  cachedInputPerM?: number;
  /**
   * Dólares por millón de tokens de salida. En los de imagen es la imagen
   * misma, salvo que la fila traiga `imageOutput`: entonces es solo el texto y
   * el razonamiento.
   */
  outputPerM: number;
  /** Para los generadores que cobran la imagen a una tarifa y el resto de la salida a otra. */
  imageOutput?: ImageOutputPrice;
  /** Dólares por imagen, para los que cobran plano y no por token. */
  perImage?: number;
  /** Dólares por búsqueda (grounding, web search). */
  perSearch?: number;
  /** Dólares por minuto de audio, para los de transcripción (F11). */
  perAudioMinute?: number;
  /** Segundos mínimos que se cobran por llamada (Groq cobra 10 aunque el audio dure menos). */
  minBilledAudioSeconds?: number;
  /** Las tarifas para un prompt largo, que reemplazan a las de arriba en toda la request. */
  longContext?: LongContextPrice;
  /**
   * En un modelo con tramos (ver el encabezado): el instante, en ISO con su
   * zona, en que este precio deja de regir. Exclusivo. El último tramo no lo
   * lleva.
   */
  until?: string;
  /** De dónde salió el precio y cuándo se revisó. */
  source: string;
}

/**
 * Google suma en la salida la imagen y lo que el modelo razonó, y cobra cada
 * cosa a su precio. `ai_usage_events` guarda la suma, así que se parte con lo
 * que ocupa una imagen: a 1K, que es lo único que pedimos (image-models.ts),
 * son 1,120 tokens fijos en cualquier proporción. Si algún día se pide otra
 * resolución, este número cambia con ella.
 */
export interface ImageOutputPrice {
  tokensPerImage: number;
  /** Dólares por millón de tokens de imagen. */
  perM: number;
}

export interface LongContextPrice {
  /**
   * Desde cuántos tokens de entrada por request (caché incluida) rige el
   * tramo. Inclusivo: Anthropic dice "over 100,000" (100_001) y xAI "reaches
   * 200k" (200_000).
   */
  fromInputTokens: number;
  inputPerM: number;
  cachedInputPerM: number;
  outputPerM: number;
}

// Google dice "starting January 1, 2027" sin zona; se toma la medianoche del
// Pacífico, la zona en que factura. Si no es esa, el error es de unas horas
// del 31 de diciembre.
const GEMINI_2027 = "2027-01-01T00:00:00-08:00";

// Las mismas tarifas para 3.6 y 3.8 Flash (Gemini API, no Vertex). El
// almacenamiento del caché explícito ($0.50 → $1.00 por millón por hora) no
// se cuenta: usamos el implícito.
const GEMINI_3X_FLASH = (revisado: string): ModelPrice[] => [
  {
    inputPerM: 0.75,
    cachedInputPerM: 0.075,
    outputPerM: 3.75,
    perSearch: 14 / 1000,
    until: GEMINI_2027,
    source: `aistudio.google.com/docs/pricing, ${revisado} (hasta 2026-12-31)`,
  },
  {
    inputPerM: 1.5,
    cachedInputPerM: 0.15,
    outputPerM: 7.5,
    perSearch: 14 / 1000,
    source: "aistudio.google.com/docs/pricing, 2026-12-21 (desde 2027-01-01)",
  },
];

// Los Gemini 4 que se evalúan para Ritmo y de respaldo; no están en ninguna
// cadena. Solo caché implícito, más barato que el de los 3.x desde enero.
// Desde el 2027-01-12 Google cobra la escritura al caché a 1.25× la entrada, y
// sí aplica al implícito: aistudio.google.com/docs/caching (2026-12-21) dice
// que, sin cambiar la request, "eligible context is written to the cache with
// a 5-minute TTL at the 1.25x write rate". Se apaga por request con
// `cache_control: {mode: "off"}`. `ai_usage_events` no guarda los tokens
// escritos (Google tampoco los reporta en el usage), así que el reporte no la
// ve: subestima hasta un 25% de la entrada de un prompt que nunca se relee.
const GEMINI_4: ModelPrice = {
  inputPerM: 1.5,
  cachedInputPerM: 0.075,
  outputPerM: 7.5,
  perSearch: 14 / 1000,
  source: "aistudio.google.com/docs/pricing, 2026-12-21",
};

const GPT_IMAGE_2_6: ModelPrice = {
  inputPerM: 5,
  outputPerM: 30,
  source: "developers.openai.com/api/docs/pricing, 2026-12-26",
};

/**
 * Por `proveedor:modelo`, el mismo id que `provider-registry` y
 * `ai_usage_events`. Una lista es un modelo cuyo precio cambió: sus tramos en
 * orden, leídos con `priceAt`.
 */
export const MODEL_PRICES: Record<string, ModelPrice | ModelPrice[]> = {
  "google:gemini-3.6-flash": GEMINI_3X_FLASH("2026-09-30"),
  "google:gemini-3.8-flash": GEMINI_3X_FLASH("2026-10-06"),
  "google:gemini-helium": GEMINI_4,
  "google:gemini-4-hydrogen": GEMINI_4,
  "openai:gpt-6-luna": {
    inputPerM: 0.1,
    cachedInputPerM: 0.01,
    outputPerM: 0.5,
    // F10.10: su web_search nativa, solo en el bake-off de búsqueda.
    perSearch: 10 / 1000,
    source:
      "developers.openai.com/api/docs/models/gpt-6-luna, 2026-10-06; web_search de fuentes secundarias, 2026-10-25",
  },
  "anthropic:claude-sonnet-5-5": {
    inputPerM: 2,
    // 0.05× la entrada desde su lanzamiento; la fila decía $0.20 (corregido
    // 2026-12-21 contra la misma página).
    cachedInputPerM: 0.1,
    outputPerM: 10,
    // F10.10: su web_search nativa, solo en el bake-off de búsqueda.
    perSearch: 10 / 1000,
    source: "platform.claude.com/docs/en/about-claude/pricing, 2026-10-06 (caché, 2026-12-21)",
  },
  // Post-F12.7: candidatos a tercer respaldo de chat y adapt (ADR-004). La
  // escritura al caché de Anthropic (1.25× a 5 minutos) no se cuenta, como en
  // Sonnet: el AI SDK la suma a la entrada fresca.
  "anthropic:claude-haiku-5-5": {
    inputPerM: 0.1,
    cachedInputPerM: 0.01,
    outputPerM: 0.5,
    longContext: {
      fromInputTokens: 100_001,
      inputPerM: 0.5,
      cachedInputPerM: 0.05,
      outputPerM: 2.5,
    },
    source: "platform.claude.com/docs/en/about-claude/pricing, 2026-12-21",
  },
  "xai:grok-4.3": {
    inputPerM: 1.25,
    cachedInputPerM: 0.2,
    outputPerM: 2.5,
    longContext: { fromInputTokens: 200_000, inputPerM: 2.5, cachedInputPerM: 0.4, outputPerM: 5 },
    source: "docs.grok.com/developers/models/grok-4.3, 2026-12-21",
  },
  "xai:grok-4.7": {
    inputPerM: 2,
    cachedInputPerM: 0.5,
    outputPerM: 6,
    longContext: { fromInputTokens: 200_000, inputPerM: 4, cachedInputPerM: 1, outputPerM: 12 },
    source: "docs.grok.com/developers/models/grok-4.7, 2026-12-21",
  },
  // F10.8: la memoria entre chats. Solo entrada; el SDK no reporta sus tokens
  // y se estiman por caracteres (chat/memory.ts).
  "google:gemini-embedding-001": {
    inputPerM: 0.15,
    outputPerM: 0,
    source: "ai.google.dev/gemini-api/docs/pricing, 2026-10-08",
  },
  "google:gemini-3.1-flash-image": {
    inputPerM: 0.5,
    // $0.067 la imagen más ~$0.001 de razonamiento. Hasta el 2026-12-26 toda la
    // salida se cobraba a $60, y el reporte decía ~$0.095.
    outputPerM: 3,
    imageOutput: { tokensPerImage: 1120, perM: 60 },
    source: "ai.google.dev/gemini-api/docs/pricing, 2026-12-26",
  },
  "google:gemini-nano-banana-3": {
    inputPerM: 1.5,
    outputPerM: 7.5,
    imageOutput: { tokensPerImage: 1120, perM: 30 },
    source: "ai.google.dev/gemini-api/docs/pricing, 2026-12-26 ($0.0336 por imagen 1K)",
  },
  "google:gemini-3.1-flash-lite-image": {
    inputPerM: 0.25,
    outputPerM: 30,
    source: "ai.google.dev/gemini-api/docs/pricing, 2026-09-30 ($0.0336 por imagen 1K)",
  },
  "openai:gpt-5.6-terra": {
    inputPerM: 2,
    cachedInputPerM: 0.2,
    outputPerM: 12,
    perSearch: 10 / 1000,
    source: "openrouter.ai/openai/gpt-5.6-terra, 2026-09-30",
  },
  "openai:gpt-image-2": {
    // La entrada mezcla texto ($5/M) e imagen de referencia ($8/M), y aquí se
    // cuenta toda como texto: el reporte queda corto en las ediciones y en los
    // slides que llevan referencias de estilo (~$0.0025 por referencia). No toca
    // el cobro, que es por imagen. Los tokens de imagen de cada llamada están en
    // provider_raw.providerMetadata.openai.images[].imageTokens.
    inputPerM: 5,
    outputPerM: 30,
    source: "developers.openai.com/api/docs/pricing, 2026-12-26 (se apaga el 2027-02-10)",
  },
  // Las mismas tarifas que gpt-image-2, con la misma salvedad de la entrada.
  // Gastan menos tokens en calidad media (1,132 contra 1,372 en 2:3).
  "openai:gpt-image-2.6-sunburst": GPT_IMAGE_2_6,
  "openai:gpt-image-2.6-flare": GPT_IMAGE_2_6,
  "xai:grok-imagine-image-2.0": {
    inputPerM: 0,
    outputPerM: 0,
    perImage: 0.04,
    source: "docs.x.ai/developers/pricing, 2026-09-30",
  },
  "openrouter:meta/muse-image": {
    inputPerM: 0,
    outputPerM: 0,
    perImage: 0.01,
    source:
      "openrouter.ai/meta/muse-image y dev.meta.ai, 2026-10-06 (plano por imagen; OpenRouter reporta el costo real en provider_raw)",
  },
  "openrouter:microsoft/mai-image-2.6": {
    // Por tokens: $5/M de texto y $38/M de salida; ~$0.039 una imagen 1K. La
    // imagen de partida de una edición es $8/M y aquí se cuenta como texto:
    // el reporte subestima las ediciones. El costo exacto de cada llamada
    // queda en provider_raw.providerMetadata.openrouter.cost. No toca el cobro
    // al creator, que es tarifa fija por imagen (ADR-012).
    inputPerM: 5,
    outputPerM: 38,
    source: "openrouter.ai/microsoft/mai-image-2.6, 2026-10-06",
  },
  // F10.10: las APIs de búsqueda del bake-off (ADR-028). No son modelos: no
  // tienen tokens, solo un precio por búsqueda. El "modelo" es el endpoint.
  // Fuentes secundarias (las páginas oficiales no se leyeron completas): se
  // confirman en la consola de cada proveedor antes de elegir.
  "brave:web-search": {
    inputPerM: 0,
    outputPerM: 0,
    perSearch: 5 / 1000,
    source: "plan Search de Brave, fuentes secundarias 2026-10-25",
  },
  "tavily:search-basic": {
    inputPerM: 0,
    outputPerM: 0,
    perSearch: 8 / 1000,
    source: "1 crédito a $0.008 (pago por uso), docs.tavily.com y fuentes secundarias 2026-10-25",
  },
  "exa:search-auto": {
    inputPerM: 0,
    outputPerM: 0,
    perSearch: 7 / 1000,
    source:
      "exa.ai/docs/changelog/pricing-update (2026-03-03), con contents; la respuesta trae costDollars",
  },
  "serper:search": {
    inputPerM: 0,
    outputPerM: 0,
    perSearch: 1 / 1000,
    source: "paquete de $50 (50k consultas), fuentes secundarias 2026-10-25",
  },
  // F11: transcripción de notas de voz (ADR-030). No tienen tokens: cobran
  // por minuto de audio.
  "groq:whisper-large-v3-turbo": {
    inputPerM: 0,
    outputPerM: 0,
    perAudioMinute: 0.04 / 60,
    minBilledAudioSeconds: 10,
    source: "groq.com/pricing ($0.04 por hora, mínimo 10 s por llamada), 2026-11-01",
  },
  // OpenAI lo apaga el 2027-02-26 (developers.openai.com/api/docs/deprecations,
  // 2026-12-21; no entra en el apagado de gpt-4o del 2027-01-14). Sugiere
  // gpt-transcribe o gpt-live-transcribe.
  "openai:gpt-4o-mini-transcribe": {
    inputPerM: 0,
    outputPerM: 0,
    perAudioMinute: 0.003,
    source: "developers.openai.com/api/docs/pricing (estimado por minuto), 2026-11-01",
  },
  "openai:gpt-transcribe": {
    inputPerM: 0,
    outputPerM: 0,
    perAudioMinute: 0.0045,
    source: "developers.openai.com/api/docs/models/gpt-transcribe y /pricing, 2026-12-21",
  },
  "fake:solid-png": { inputPerM: 0, outputPerM: 0, source: "generador de mentira de dev" },
  // F10.10: el buscador de mentira de dev (WEB_SEARCH_PROVIDER=fake).
  "fake:web-search": {
    inputPerM: 0,
    outputPerM: 0,
    perSearch: 0,
    source: "buscador de mentira de dev",
  },
};

export interface UsageForCost {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number | null;
  imagesCount?: number | null;
  searchQueries?: number | null;
  /** Segundos de audio transcritos (F11). */
  audioSeconds?: number | null;
  /**
   * Cuántas requests al modelo suman los tokens (los steps del turno). Solo
   * importa en un modelo con `longContext`: el tramo se decide con el promedio
   * por step. Sin él, se toma como una sola request.
   */
  stepsCount?: number | null;
  /**
   * Cuándo ocurrió el uso: elige el tramo de precio. Sin él, ahora. Un reporte
   * sobre filas viejas lo pasa siempre (su `created_at`).
   */
  at?: Date;
}

/** El precio que regía para `proveedor:modelo` en `at`, o undefined si no tiene fila. */
export function priceAt(id: string, at: Date): ModelPrice | undefined {
  const row = MODEL_PRICES[id];
  if (!Array.isArray(row)) return row;
  const t = at.getTime();
  return row.find((p) => p.until === undefined || t < Date.parse(p.until));
}

/** Dólares de un uso, o null si el modelo no tiene precio en la tabla. */
export function costOf(usage: UsageForCost): number | null {
  const row = priceAt(`${usage.provider}:${usage.model}`, usage.at ?? new Date());
  if (!row) return null;
  const price = tierFor(row, usage);
  const cached = Math.min(usage.cachedInputTokens ?? 0, usage.inputTokens);
  const fresh = usage.inputTokens - cached;
  return (
    (fresh * price.inputPerM) / 1e6 +
    (cached * (price.cachedInputPerM ?? price.inputPerM)) / 1e6 +
    outputCost(usage, price) +
    (usage.imagesCount ?? 0) * (price.perImage ?? 0) +
    (usage.searchQueries ?? 0) * (price.perSearch ?? 0) +
    audioCost(usage.audioSeconds, price)
  );
}

/** La salida: con `imageOutput`, los tokens de las imágenes a su tarifa y el resto a la de texto. */
function outputCost(usage: UsageForCost, price: ModelPrice): number {
  const { imageOutput } = price;
  if (!imageOutput) return (usage.outputTokens * price.outputPerM) / 1e6;
  const image = Math.min(usage.outputTokens, (usage.imagesCount ?? 0) * imageOutput.tokensPerImage);
  return (image * imageOutput.perM + (usage.outputTokens - image) * price.outputPerM) / 1e6;
}

/** El precio de la request: el de prompt largo si su promedio por step llega al corte. */
function tierFor(price: ModelPrice, usage: UsageForCost): ModelPrice {
  const long = price.longContext;
  if (!long) return price;
  const steps = Math.max(1, usage.stepsCount ?? 1);
  if (usage.inputTokens / steps < long.fromInputTokens) return price;
  return { ...price, ...long };
}

function audioCost(seconds: number | null | undefined, price: ModelPrice): number {
  if (!seconds || !price.perAudioMinute) return 0;
  const billed = Math.max(seconds, price.minBilledAudioSeconds ?? 0);
  return (billed / 60) * price.perAudioMinute;
}
