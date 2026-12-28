import { z } from "zod";
import type { ImageStyle } from "./image-styles.js";
import {
  imageAspectRatioSchema,
  styleReferenceSchema,
  type CardImageJob,
  type ImageReferenceProblem,
  type StyleReferenceState,
} from "./images.js";

// Contratos núcleo de publication_cards (docs/reference/modelo-de-datos.md).
// El backend valida el JSONB `content` con el schema del arquetipo; el
// frontend renderiza la card según el mismo contrato (ADR-005).

export const publicationArchetypeSchema = z.enum(["visual_first", "video_script", "text_first"]);
export type PublicationArchetype = z.infer<typeof publicationArchetypeSchema>;

export const cardStatusSchema = z.enum(["draft", "scheduled", "published", "canceled", "failed"]);
export type CardStatus = z.infer<typeof cardStatusSchema>;

// Fuente única del mapeo red↔arquetipo (antes triplicado: enum completo,
// 3 enums restringidos por tool y el pgEnum de la DB). El `satisfies`
// obliga a cubrir los 3 arquetipos si se agrega uno nuevo.
export const NETWORKS_BY_ARCHETYPE = {
  visual_first: ["instagram", "facebook"],
  video_script: ["tiktok", "youtube"],
  text_first: ["linkedin", "threads", "x"],
} as const satisfies Record<PublicationArchetype, readonly string[]>;

const ALL_NETWORKS = [
  ...NETWORKS_BY_ARCHETYPE.visual_first,
  ...NETWORKS_BY_ARCHETYPE.video_script,
  ...NETWORKS_BY_ARCHETYPE.text_first,
] as const;

export const socialNetworkSchema = z.enum(ALL_NETWORKS);
export type SocialNetwork = z.infer<typeof socialNetworkSchema>;

/**
 * Las redes que no aceptan una publicación sin imagen ni video: es límite de la
 * plataforma, no nuestro. La API no deja programar ahí sin media, y el drawer
 * no ofrece «Publicar con las que hay» si no hay ninguna.
 */
export const NETWORKS_REQUIRING_MEDIA: ReadonlySet<SocialNetwork> = new Set([
  "instagram",
  "tiktok",
  "youtube",
]);

// Contenido por arquetipo. Versión mínima de F0; los campos finos se
// afinan en F3 cuando las tools de crear borrador cobran vida.

/**
 * F10.6: un slide del carrusel (ver carousel.ts). `imagePrompt` es el de SU
 * imagen; `assetId`, la imagen si ya tiene. El id es estable: los trabajos de
 * imagen y el reordenar lo usan para saber de qué slide hablan.
 */
export const carouselSlideSchema = z.object({
  id: z.uuid(),
  imagePrompt: z.string().max(2000).optional(),
  assetId: z.uuid().optional(),
});
export type CarouselSlide = z.infer<typeof carouselSlideSchema>;

/** Hasta 10: el tope más alto de las redes (NETWORK_MAX_IMAGES). */
const slidesSchema = z.array(carouselSlideSchema).min(2).max(10).optional();

/**
 * La proporción de TODO el carrusel: Instagram recorta cada slide a la del
 * primero, así que se elige una para todos. Sin ella, la primera de la red.
 */
const slidesAspectSchema = imageAspectRatioSchema.optional();

/**
 * Cuántos hashtags puede llevar una publicación: lo que se acepta de la tool del
 * chat, del editor y de «Pide un cambio». Es el tope de Instagram desde el
 * 2025-12-19, y vale para todas las redes: ninguna gana nada con más (ADR-005).
 */
export const MAXIMO_HASHTAGS = 5;

/**
 * Cuántos se conservan al LEER una card. Es otro número a propósito: hay cards
 * guardadas de cuando el tope era 30, y `cardContentSchema` se vuelve a parsear
 * al cambiar la imagen, al editar el texto, al restaurar una versión y en
 * Analíticas. Con el tope de 5 aquí, esas cards perderían hashtags sin que nadie
 * los tocara, y Analíticas enseñaría un texto que no es el que se publicó.
 */
export const MAXIMO_HASHTAGS_GUARDADOS = 30;

/**
 * El tope de una card que ya existe. Una vieja con más de 5 puede quedarse como
 * está o bajar de a uno, nunca subir: si solo aceptara 5, quitar uno de ocho
 * daría error.
 */
export function topeDeHashtags(actuales: number): number {
  return Math.max(MAXIMO_HASHTAGS, actuales);
}

// Los mismos que `\s` de JS (ver normalizeHashtags).
const HASHTAG_SPACES =
  /[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+/g;

/**
 * F10.8.4: un hashtag se guarda sin "#" y sin espacios; el "#" lo pone quien
 * lo pinta o lo publica (buildPostText). El modelo casi siempre lo manda con
 * "#", y la card salía con "##tacos". Vive aquí para que todos los caminos
 * (la tool del chat, "Pide un cambio", el editor) guarden lo mismo. La
 * migración 0052 limpió con esta misma regla las cards guardadas antes.
 *
 * - Un "#" o una coma a media cadena separan etiquetas: el modelo a veces
 *   manda varias juntas ("#tacos #merida"), y fundirlas daría "#tacos#merida".
 * - Dentro de cada una se quitan los espacios ("Café Xtabay" → "CaféXtabay").
 *   Son los mismos que `\s` de JS, escritos a mano: la migración los repite
 *   tal cual, porque `[[:space:]]` de Postgres depende del locale.
 * - Las vacías (un "#" suelto) y las repetidas se descartan; el chip del
 *   editor usa la etiqueta como key y la quita por valor.
 */
export function normalizeHashtags(tags: readonly string[]): string[] {
  const clean = tags
    .flatMap((tag) => tag.split(/[#,]/))
    .map((tag) => tag.replace(HASHTAG_SPACES, ""))
    .filter((tag) => tag.length > 0);
  return [...new Set(clean)];
}

/**
 * Un hashtag escrito dentro del texto, además de los del campo aparte. Con al
 * menos una letra: «la cafetería #1» no es un hashtag para ninguna red.
 */
export const HASHTAG_EN_TEXTO = /(?:^|\s)#(?=[\p{N}_]*\p{L})[\p{L}\p{N}_]+/gu;

/** Los del texto, sin "#", sin repetir y en minúsculas: para compararlos con el campo. */
export const hashtagsDelTexto = (texto: string): Set<string> =>
  new Set(normalizeHashtags(texto.match(HASHTAG_EN_TEXTO) ?? []).map((tag) => tag.toLowerCase()));

/**
 * Los del campo que caben: sin los que ya van escritos en el texto (se
 * publicarían dos veces) y contando esos para el tope, que para la red son
 * hashtags igual.
 */
export function recortarHashtags(tags: readonly string[], texto: string, tope: number): string[] {
  const enTexto = hashtagsDelTexto(texto);
  return tags
    .filter((tag) => !enTexto.has(tag.toLowerCase()))
    .slice(0, Math.max(0, tope - enTexto.size));
}

// Un transform dentro de un pipe: el JSON Schema de la tool (zodSchema del AI
// SDK, io "input") describe el array de strings de entrada, y el parse guarda
// la versión normalizada.
const hashtagsSchema = z
  .array(z.string())
  .transform((tags) => normalizeHashtags(tags).slice(0, MAXIMO_HASHTAGS_GUARDADOS))
  .default([]);

/**
 * Cuántos hashtags y cuáles (2026-12-26, ADR-005). La misma para las tools del
 * chat y para «Pide un cambio», que suma su propio tope: el de una card vieja
 * puede ser mayor, y ahí el modelo no tiene cómo hablarle al creator.
 */
export const COMO_ELEGIR_HASHTAGS =
  "Pon 2 o 3 hashtags específicos: del nicho, del tema o de la ciudad. Nunca genéricos " +
  "(#viral, #fyp, #parati). Si el creator, su Voz de marca o las instrucciones de la carpeta " +
  "piden un hashtag, ese va siempre, de los primeros; si piden otra cantidad, respétala, " +
  `hasta ${String(MAXIMO_HASHTAGS)}; si piden que no lleve, deja la lista vacía. ` +
  'Van sin "#" y solo en este campo, no repetidos en el texto.';

/** La guía completa, para las tools del chat. */
export const GUIA_DE_HASHTAGS =
  `${COMO_ELEGIR_HASHTAGS} ` +
  `${String(MAXIMO_HASHTAGS)} es el máximo por publicación: si te piden más, pon ` +
  `${String(MAXIMO_HASHTAGS)} y dile al creator que es el tope.`;

// El de las tools del chat. El tope no va aquí sino en `buildContent`: si el
// input ya llegara recortado, la tool no sabría que quitó algunos y no podría
// decírselo al modelo (`hashtagsQuitados`).
const toolHashtagsSchema = hashtagsSchema.describe(GUIA_DE_HASHTAGS);

export const visualFirstContentSchema = z.object({
  archetype: z.literal("visual_first"),
  caption: z.string(),
  hashtags: hashtagsSchema,
  // Siempre UNA imagen por prompt. Antes del carrusel (F10.6 PR5) el modelo
  // metía "carrusel de 5 diapositivas" en este campo y el generador dibujaba
  // una tira de paneles cortada que igual se cobraba; ahora las varias
  // imágenes van en `carouselImagePrompts` (solo en la tool), una por slide.
  //
  // F10.6: el prompt describe QUÉ se ve, no CÓMO se dibuja. El estilo sale de
  // la Voz de marca o del chip de la imagen (image-styles.ts); cuando el chat
  // lo escribía ("paleta oscura, acentos neón") pisaba lo que el creator
  // eligió.
  imagePrompt: z
    .string()
    .optional()
    .describe(
      "Describe UNA sola imagen, nunca una tira de paneles ni un collage: el " +
        "sujeto, la escena, dónde ocurre y la composición. Si el post es un " +
        "carrusel, repite aquí el primer prompt de carouselImagePrompts (la " +
        "portada). NO describas el estilo, la técnica, la " +
        "paleta de colores ni la iluminación: eso lo pone el estilo visual del creator. " +
        "Escríbelo en español: el creator lo lee y lo edita.",
    ),
  assetIds: z.array(z.uuid()).default([]),
  slides: slidesSchema,
  slidesAspect: slidesAspectSchema,
  styleReference: styleReferenceSchema.optional(),
});

export const videoScriptContentSchema = z.object({
  archetype: z.literal("video_script"),
  hook: z.string(),
  script: z.string(),
  caption: z.string(),
  hashtags: hashtagsSchema,
  recordingNotes: z.string().optional(),
  // Faltaba (code review 2026-08-20): assertHasMedia (cards.service.ts)
  // exige `"assetIds" in content` para tiktok/youtube igual que para
  // instagram — sin este campo la propiedad nunca existe en video_script,
  // así que el check siempre falla por ausencia en vez de por lista vacía.
  // Mismo resultado hoy (bloqueado, F10/F11 sin construir), pero
  // estructuralmente honesto y a prueba de que F10/F11 agregue el upload
  // de video sin que alguien tenga que acordarse de este campo.
  assetIds: z.array(z.uuid()).default([]),
});

export const textFirstContentSchema = z.object({
  archetype: z.literal("text_first"),
  body: z.string(),
  hashtags: hashtagsSchema,
  // F10: la imagen acompañante de LinkedIn/X/Threads es opcional (overview
  // §3). El modelo la sugiere solo cuando suma: la mayoría de estos posts no
  // la llevan, y un prompt de relleno invitaría a gastar en algo que nadie
  // pidió.
  imagePrompt: z
    .string()
    .optional()
    .describe(
      "Opcional. Solo si una imagen acompañante suma de verdad al post: " +
        "describe el sujeto y la escena, sin estilo, técnica, paleta ni " +
        "iluminación (eso lo pone el estilo visual del creator). Sin texto " +
        "dentro, salvo que el creator lo pida: entonces el texto exacto entre comillas. " +
        "En español. Omítelo en la mayoría de los posts de texto.",
    ),
  assetIds: z.array(z.uuid()).default([]),
  slides: slidesSchema,
  slidesAspect: slidesAspectSchema,
  styleReference: styleReferenceSchema.optional(),
});

export const cardContentSchema = z.discriminatedUnion("archetype", [
  visualFirstContentSchema,
  videoScriptContentSchema,
  textFirstContentSchema,
]);
export type CardContent = z.infer<typeof cardContentSchema>;

/**
 * F10.6 PR5: el chat propone carruseles. La tool NO recibe `slides` (ids,
 * imágenes: cosas de la app) sino una lista de prompts, uno por slide; la
 * forma más simple de llenar para un modelo. `buildContent` la vuelve slides.
 */
const carouselImagePromptsSchema = z
  .array(z.string())
  .optional()
  .describe(
    "Solo si el tema se cuenta mejor en varias imágenes (pasos, una lista de " +
      "tips, antes y después, varios productos): un prompt por slide, en orden; " +
      "el primero es la portada. Cada prompt describe UNA imagen (sujeto, escena " +
      "y composición), sin estilo, técnica, paleta ni iluminación, y sin texto " +
      "dentro salvo que el creator lo pida (entonces, el texto exacto entre comillas). En español. Normalmente de 3 a 5, portada incluida, salvo que el " +
      "usuario pida otro número (máximo 10; en X, 4). Omítelo si basta una imagen.",
  );

/**
 * 2026-12-24: la imagen del chat de la que las del borrador toman el estilo.
 * El modelo la nombra por su id y el servidor la busca en ese chat
 * (publication-card.tools.ts): aquí nunca llega como `styleReference`. No pone
 * la foto en la publicación: eso lo sigue haciendo el creator (ADR-005).
 */
const styleReferenceInputSchema = z
  .string()
  .optional()
  .describe(
    "Solo si el creator pide que las imágenes de este borrador copien el ESTILO de una " +
      "imagen de este chat («con el estilo de esta imagen», «que se vean como esta»): el id " +
      "de esa imagen, el de una que adjuntó o el de una que ya se generó aquí. Pásalo en " +
      "cada borrador al que aplique, y escribe también imagePrompt. No la pone en la " +
      "publicación: solo se copia cómo se ve. Omítelo si no habla de copiar el estilo de una " +
      "imagen, aunque haya fotos en el chat.",
  );

/**
 * F12.9 PR6: las fotos del chat que van EN la publicación, tal cual. El modelo
 * las nombra por su id y el servidor las encuentra y las copia
 * (publication-card.tools.ts): `assetIds` sigue fuera del input.
 */
const chatImagesInputSchema = z
  .array(z.string())
  .optional()
  .describe(
    "Solo si el creator dice que uses una imagen de este chat tal cual en la publicación («usa " +
      "esta foto», «con estas tres haz un carrusel»): los ids de esas imágenes, en el orden en " +
      "que las mandó o en el que diga. Una es la imagen de la publicación; dos o más, un " +
      "carrusel que empieza por la portada. Si además quiere slides generados, escribe " +
      "carouselImagePrompts con TODOS los slides, los de las fotos primero. Omítelo si mandó " +
      "una foto sin decir para qué, o si solo quiere copiar su estilo.",
  );

/**
 * Los prompts del carrusel vueltos slides, con el tope de la red. Uno solo (o
 * ninguno) no es carrusel: queda como la imagen suelta de siempre.
 */
function withCarousel<C extends { imagePrompt?: string; assetIds: string[] }>(
  content: C,
  prompts: string[] | undefined,
  network: SocialNetwork,
  /** Cuántas fotos del chat van en los primeros slides: tienen el suyo aunque no lo describa. */
  photos = 0,
): C {
  // Cada slide acepta hasta 2000 caracteres: un prompt más largo se recorta
  // en vez de tumbar la card entera (el caption incluido).
  const clean = (prompts ?? [])
    .map((p) => p.trim().slice(0, 2000))
    .filter((p, i) => p.length > 0 || i < photos);
  while (clean.length < photos) clean.push("");
  // El primero de la lista ES la portada, siempre; `imagePrompt` no se
  // antepone. Se probó anteponerlo cuando difería (review de PR5) y salía
  // peor: los modelos reescriben la portada con otras palabras, y eso metía
  // una portada casi duplicada, corría todos los slides y, en el tope de la
  // red, tiraba el último (review de la fase). En el peor caso de esta regla
  // (el modelo separó la portada y listó solo los pasos) el paso 1 queda de
  // portada: sin slides de más ni cuota de más.
  const capped = clean.slice(0, CAROUSEL_MAX_BY_NETWORK[network]);
  if (capped.length < 2) {
    return capped[0] && !content.imagePrompt ? { ...content, imagePrompt: capped[0] } : content;
  }
  return {
    ...content,
    ...(capped[0] ? { imagePrompt: capped[0] } : {}),
    slides: capped.map((imagePrompt) => ({
      id: globalThis.crypto.randomUUID(),
      ...(imagePrompt ? { imagePrompt } : {}),
    })),
  };
}

/**
 * Cuántas imágenes acepta cada red en una publicación. Vive aquí porque las
 * tools lo necesitan y carousel.ts importa de este archivo (al revés sería un
 * ciclo); `NETWORK_MAX_IMAGES` de carousel.ts es este mismo objeto.
 */
export const CAROUSEL_MAX_BY_NETWORK: Record<SocialNetwork, number> = {
  instagram: 10,
  facebook: 10,
  x: 4,
  threads: 10,
  linkedin: 9,
  tiktok: 0,
  youtube: 0,
};

interface InputConHashtags {
  hashtags: string[];
  hook?: string;
  script?: string;
  caption?: string;
  body?: string;
}
const cabenEnLaCard = (input: InputConHashtags, tope: number) =>
  recortarHashtags(
    input.hashtags,
    [input.hook, input.script, input.caption, input.body].join("\n"),
    tope,
  );

/** Recorta y no rechaza: un sexto hashtag no debe tumbar la card. */
const withHashtagCap = <T extends InputConHashtags>(input: T): T => ({
  ...input,
  hashtags: cabenEnLaCard(input, MAXIMO_HASHTAGS),
});

/** Cuántos se quedaron fuera por el tope. Uno repetido en el texto no cuenta: sí va. */
export const contarHashtagsQuitados = (input: InputConHashtags): number =>
  cabenEnLaCard(input, Infinity).length - cabenEnLaCard(input, MAXIMO_HASHTAGS).length;

const visualFirstToolInputSchema = visualFirstContentSchema
  .omit({
    archetype: true,
    assetIds: true,
    slides: true,
    slidesAspect: true,
    styleReference: true,
  })
  .extend({
    network: z.enum(NETWORKS_BY_ARCHETYPE.visual_first),
    hashtags: toolHashtagsSchema,
    carouselImagePrompts: carouselImagePromptsSchema,
    referenciaEstilo: styleReferenceInputSchema,
    imagenesDelChat: chatImagesInputSchema,
  });
type VisualFirstToolInput = z.infer<typeof visualFirstToolInputSchema>;

const videoScriptToolInputSchema = videoScriptContentSchema
  .omit({ archetype: true, assetIds: true })
  .extend({
    network: z.enum(NETWORKS_BY_ARCHETYPE.video_script),
    hashtags: toolHashtagsSchema,
  });
type VideoScriptToolInput = z.infer<typeof videoScriptToolInputSchema>;

const textFirstToolInputSchema = textFirstContentSchema
  .omit({
    archetype: true,
    assetIds: true,
    slides: true,
    slidesAspect: true,
    styleReference: true,
  })
  .extend({
    network: z.enum(NETWORKS_BY_ARCHETYPE.text_first),
    hashtags: toolHashtagsSchema,
    carouselImagePrompts: carouselImagePromptsSchema,
    referenciaEstilo: styleReferenceInputSchema,
    imagenesDelChat: chatImagesInputSchema,
  });
type TextFirstToolInput = z.infer<typeof textFirstToolInputSchema>;

/** Lo que toda tool de borrador recibe, sin importar su arquetipo. */
export interface CardToolInput {
  network: SocialNetwork;
  /** Todos los que mandó el modelo; `buildContent` deja hasta MAXIMO_HASHTAGS. */
  hashtags: string[];
  /** Solo las que llevan imagen (visual y texto). */
  referenciaEstilo?: string;
  /** Igual. A `buildContent` llegan solo las que se encontraron. */
  imagenesDelChat?: string[];
  carouselImagePrompts?: string[];
}

export interface CardArchetypeToolDefinition<
  TInput extends CardToolInput = CardToolInput,
  TName extends string = string,
> {
  archetype: PublicationArchetype;
  toolName: TName;
  description: string;
  networks: readonly SocialNetwork[];
  inputSchema: z.ZodType<TInput>;
  buildContent: (input: TInput) => CardContent;
}

// Construye la definición con TInput inferido del schema/builder de cada
// entrada (full type-safety al declarar cada fila), luego la erasiona al
// shape base para que el array sea heterogéneo — cada arquetipo tiene su
// propio input, pero todas comparten CardToolInput, que es lo único que el
// consumidor genérico (la factory de tools) necesita leer directamente.
// TName se preserva literal (no se erasiona) para que CardArchetypeToolName
// abajo se derive del array en vez de duplicarse a mano en cada consumidor.
function defineCardArchetypeTool<TInput extends CardToolInput, TName extends string>(
  def: CardArchetypeToolDefinition<TInput, TName>,
): CardArchetypeToolDefinition<CardToolInput, TName> {
  return def as unknown as CardArchetypeToolDefinition<CardToolInput, TName>;
}

// Fuente única de las 3 tools de crear borrador (ADR-005). NO usamos
// cardContentSchema (discriminatedUnion) como inputSchema de tool: medido
// contra Gemini 3.5 Flash, Claude Haiku 4.5 y DeepSeek V4 Flash con keys
// reales, los 3 proveedores generan tool calls con input inválido en la
// mayoría de los intentos (docs/reference/suite-cultural/2026-07-22-reporte.md).
// En vez de una tool con schema aplanado + reconciliación posterior, 3 tools
// separadas — una por arquetipo — reusando el schema de contenido tal cual.
// El modelo no llena un objeto con reglas condicionales: elige cuál tool
// llamar, y esa elección es la inferencia del arquetipo.
//
// Tanto el backend (apps/api/src/cards/publication-card.tools.ts) como la
// suite cultural (apps/api/scripts/cultural-suite/run.ts) iteran este array
// para construir sus tools — nombre, descripción y schema viven en un solo
// lugar, nunca duplicados a mano.
export const CARD_ARCHETYPE_TOOLS = [
  defineCardArchetypeTool<VisualFirstToolInput, "crear_borrador_visual">({
    archetype: "visual_first",
    toolName: "crear_borrador_visual",
    description:
      "Crea un borrador de publicación visual (una imagen o un carrusel) para " +
      "Instagram o Facebook. Úsala solo cuando el usuario pida explícitamente " +
      "un post listo para esas redes — no para lluvia de ideas.",
    networks: NETWORKS_BY_ARCHETYPE.visual_first,
    inputSchema: visualFirstToolInputSchema,
    buildContent: ({ carouselImagePrompts, imagenesDelChat, ...input }) =>
      visualFirstContentSchema.parse(
        withCarousel(
          { ...withHashtagCap(input), archetype: "visual_first" as const, assetIds: [] },
          carouselImagePrompts,
          input.network,
          imagenesDelChat?.length,
        ),
      ),
  }),
  defineCardArchetypeTool<VideoScriptToolInput, "crear_borrador_video">({
    archetype: "video_script",
    toolName: "crear_borrador_video",
    description:
      "Crea un borrador de guion de video para TikTok o YouTube. Úsala " +
      "solo cuando el usuario pida explícitamente un guion listo para esas " +
      "redes — no para lluvia de ideas.",
    networks: NETWORKS_BY_ARCHETYPE.video_script,
    inputSchema: videoScriptToolInputSchema,
    buildContent: (input) =>
      videoScriptContentSchema.parse({
        ...withHashtagCap(input),
        archetype: "video_script",
        assetIds: [],
      }),
  }),
  defineCardArchetypeTool<TextFirstToolInput, "crear_borrador_texto">({
    archetype: "text_first",
    toolName: "crear_borrador_texto",
    description:
      "Crea un borrador de publicación de texto para LinkedIn, Threads o X. " +
      "Úsala solo cuando el usuario pida explícitamente un post listo para " +
      "esas redes — no para lluvia de ideas.",
    networks: NETWORKS_BY_ARCHETYPE.text_first,
    inputSchema: textFirstToolInputSchema,
    buildContent: ({ carouselImagePrompts, imagenesDelChat, ...input }) =>
      textFirstContentSchema.parse(
        withCarousel(
          { ...withHashtagCap(input), archetype: "text_first" as const, assetIds: [] },
          carouselImagePrompts,
          input.network,
          imagenesDelChat?.length,
        ),
      ),
  }),
] as const;

// Nombres de tool derivados del array — fuente única para tipar el lado
// frontend (apps/web/src/lib/chat-types.ts) sin duplicarlos a mano.
export type CardArchetypeToolName = (typeof CARD_ARCHETYPE_TOOLS)[number]["toolName"];

// Output de las 3 tools (F3 PR3): el content completo viaja en el output de
// la tool call, no solo {cardId, network, status} — ya se persiste gratis
// dentro de messages.parts, así que el frontend lo pinta directo desde el
// tool part sin round-trip/endpoint nuevo.
export interface CardToolOutput {
  cardId: string;
  network: SocialNetwork;
  status: CardStatus;
  content: CardContent;
  /**
   * El modelo pidió copiar el estilo de una imagen y no se encontró: la card se
   * creó sin ella. Es para el modelo, que se lo dice al creator; la web no lo
   * pinta.
   */
  sinReferencia?: ImageReferenceProblem;
  /**
   * Cuántos hashtags quitó el tope. También es para el modelo: sin decírselo, veía
   * 5 de los 10 que mandó y creaba la card otra vez, hasta siete en un turno.
   */
  hashtagsQuitados?: number;
  /**
   * F12.9 PR6: qué pasó con las fotos del chat que pidió poner. Para el modelo, y
   * solo si alguna no quedó: las que sí están ya se ven en `content`.
   */
  fotosQueFaltaron?: {
    /** Por qué, una por foto. `error`: se encontró y no se pudo poner. */
    motivos: (ImageReferenceProblem | "error" | "apagada" | "preguntar")[];
    /** Las que no cupieron en el tope de la red. */
    sobraron: number;
  };
  /** Solo en lo que lee el modelo: cómo va hoy su imagen y para cuándo está programada. */
  imagen?: string;
  programadaPara?: string;
}

// F6: ciclo de vida de la card (ADR-009 addendum) — programar, reprogramar,
// cancelar. El DTO de card persistida (outbound, nunca se parsea desde el
// cliente) vive como interfaz simple, mismo criterio que QuotaStatusDto en
// credits.ts; los bodies que SÍ llegan del cliente son los únicos con
// z.object.

export interface PublicationCardDto {
  id: string;
  /** null si el chat que la originó se eliminó (F6 PR8) — la card sobrevive huérfana. */
  chatId: string | null;
  archetype: PublicationArchetype;
  network: SocialNetwork;
  status: CardStatus;
  content: CardContent;
  /**
   * Parentesco — todas las cards creadas en el mismo turno de chat
   * comparten un groupId (asignado en publication-card.tools.ts). Desde
   * F10.5, cards de turnos distintos que se programan juntas (selección
   * multired) reciben uno común al programarse (CardsService.unifyGroup),
   * para que el calendario las muestre como grupo. Es "propiedad
   * emergente", no tabla propia (docs/reference/modelo-de-datos.md §grupo).
   * El frontend lo usa para ofrecer "programar juntas" con el toggle de
   * horario compartido (ScheduleDrawer, modo batch).
   * Null en cards huérfanas.
   * Dos cards del MISMO groupId apuntando a la MISMA red son válidas; la
   * selección multired avisa antes de programarlas ("se publicarían en la
   * misma cuenta").
   */
  groupId: string | null;
  /** ISO 8601 UTC, o null si nunca se programó. */
  scheduledAt: string | null;
  publishedAt: string | null;
  socialAccountId: string | null;
  /**
   * Enlace al post ya publicado en la red (F7.5). Null mientras no se haya
   * publicado — y también DESPUÉS, si el proveedor no da la URL: PostFast no
   * la devuelve nunca. El frontend trata null como "no hay a dónde llevar al
   * usuario" y deja el botón apagado con su tooltip, sin preguntar qué
   * proveedor está activo.
   */
  postUrl: string | null;
  /** Mensaje en español, listo para mostrar, cuando status es "failed". Null si no hay. */
  errorMessage: string | null;
  /**
   * ISO 8601 UTC de la última escritura (F8.6). El store normalizado del
   * frontend lo usa como guardia de orden: la misma card llega por varios
   * caminos (respuesta de una mutación, recarga de una lista, evento SSE) y
   * una versión vieja que llega tarde no debe pisar a una más nueva. Toda
   * escritura de cards.repository.ts lo fija.
   */
  updatedAt: string;
  /**
   * F10: el último trabajo de imagen de la card (generar o editar), o null si
   * nunca tuvo uno. Viaja en la card y no aparte para que el stream de cards
   * (F8.6) lo actualice solo: el worker termina y la card cambia.
   */
  imageJob: CardImageJob | null;
  /**
   * En qué estilo se hizo cada imagen del carrusel (id del asset → estilo). Con
   * esto la web enseña las referencias de estilo que mandará la API
   * (`styleReferencesFor`). Solo trae las que tienen estilo: una foto subida no
   * aparece. Vacío si la card no es carrusel o ya no se puede editar.
   */
  assetStyles: Record<string, ImageStyle>;
  /**
   * De `content.styleReference`: si la imagen sigue ahí y cuáles del carrusel
   * se hicieron con ella. Null si la card no tiene referencia o ya no se puede
   * editar.
   */
  styleReferenceState: StyleReferenceState | null;
}

export const cardIdParamSchema = z.object({ id: z.uuid() });

export const scheduleCardBodySchema = z.object({
  socialAccountId: z.uuid(),
  scheduledAt: z.iso.datetime({ offset: true }),
});
export type ScheduleCardBody = z.infer<typeof scheduleCardBodySchema>;

// Toggle "mismo horario para todas / personalizar por red" del drawer
// (presencia-chat.md): cada item o trae fecha/hora + cuenta (se programa) o
// se marca keepDraft (se deja como estaba, sin tocarla). Un grupo puede
// programar unas redes y dejar otras en borrador en la misma llamada —
// variante "d3b" del drawer diseñado en Claude Design.
const scheduleGroupItemSchema = z.union([
  z.object({
    cardId: z.uuid(),
    socialAccountId: z.uuid(),
    scheduledAt: z.iso.datetime({ offset: true }),
    keepDraft: z.literal(false).optional(),
  }),
  z.object({ cardId: z.uuid(), keepDraft: z.literal(true) }),
]);
export const scheduleGroupBodySchema = z.object({
  items: z.array(scheduleGroupItemSchema).min(1),
});
export type ScheduleGroupBody = z.infer<typeof scheduleGroupBodySchema>;

export const conflictsQuerySchema = z.object({
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
});
export type ConflictsQuery = z.infer<typeof conflictsQuerySchema>;

// F7 (Calendario): listado por rango. `conflictsQuerySchema` de arriba no
// sirve para esto y no se toca — su endpoint devuelve SOLO `scheduled` y lo
// consume el ScheduleDrawer para pintar sus markers. El Calendario necesita
// todos los estados y filtros; son dos preguntas distintas a la misma tabla.
//
// Los filtros de lista llegan por query string, donde `?status=draft` y
// `?status=draft&status=scheduled` son el mismo parámetro con cardinalidad
// distinta: Express entrega string en el primer caso y string[] en el
// segundo. El preprocess normaliza ambos (y la forma separada por comas,
// que es la que arma el frontend) a array antes de validar.
const queryList = <T extends z.ZodType>(item: T) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === "") return undefined;
    const raw = Array.isArray(value) ? value : [value];
    // Si llega algo que no es string (un objeto por `?status[a]=b`), se
    // devuelve tal cual para que el array de abajo lo rechace con un 400. Un
    // filtro mal formado que se ignora en silencio es peor que uno que falla:
    // el usuario vería una lista que cree filtrada y no lo está.
    if (!raw.every((entry) => typeof entry === "string")) return value;
    return raw
      .flatMap((entry) => entry.split(","))
      .map((part) => part.trim())
      .filter(Boolean);
  }, z.array(item).min(1).optional());

/**
 * Techo del rango pedible de una sola vez. La vista más ancha es la grilla
 * del mes (6 semanas = 42 días) y el frontend prefetchea el mes contiguo, así
 * que ~100 días cubre todo con aire. Existe para que un `from` de 1970 no se
 * traduzca en un scan de la tabla entera.
 */
export const MAX_CALENDAR_RANGE_DAYS = 100;

export const listCardsQuerySchema = z
  .object({
    from: z.iso.datetime({ offset: true }),
    to: z.iso.datetime({ offset: true }),
    status: queryList(cardStatusSchema),
    network: queryList(socialNetworkSchema),
    /**
     * Carpeta del chat que originó la card. Las cards huérfanas (`chatId:
     * null`, el chat se eliminó) nunca matchean un filtro de carpeta: ya no
     * hay de dónde derivarla.
     */
    folderId: z.uuid().optional(),
  })
  .refine(({ from, to }) => new Date(to) > new Date(from), {
    message: "El rango de fechas está invertido.",
  })
  .refine(
    ({ from, to }) =>
      new Date(to).getTime() - new Date(from).getTime() <=
      MAX_CALENDAR_RANGE_DAYS * 24 * 60 * 60 * 1000,
    { message: "El rango de fechas es demasiado amplio." },
  );
export type ListCardsQuery = z.infer<typeof listCardsQuerySchema>;

// Resultado por card de un schedule-group: cada red del grupo actúa
// independiente (una puede programarse y otra fallar sin abortar el resto,
// mismo criterio que el modo "personalizar por red, mixto" del drawer).
export interface ScheduleGroupResultItem {
  cardId: string;
  ok: boolean;
  card: PublicationCardDto | null;
  /** Mensaje en español, listo para mostrar, cuando ok es false. */
  error: string | null;
}

// F4.5 (dieta de contexto, chat.service.ts): resumen compacto de una card ya
// creada, para el historial que viaja al MODELO en turnos siguientes — la UI
// sigue leyendo el `content` completo del tool output (ver arriba), esto
// nunca se persiste ni se manda al navegador.
export function summarizeCardContent(content: CardContent): string {
  // Corta en el límite de palabra más cercano, no a la mitad (ej. "cuidarlo"
  // → "c"). Si no hay espacio razonable antes de `max` (texto sin espacios,
  // o el primer espacio cae muy temprano), cae al corte duro — mejor perder
  // el límite de palabra que devolver un resumen ridículamente corto.
  //
  // Se cuenta por code point ([...text]), no por índice UTF-16 (text.slice):
  // las captions reales usan emojis (🐱💛 al final de frase es el patrón más
  // común) y slice() por índice puede partir un par subrogado a la mitad,
  // dejando un carácter suelto que se corrompe al codificar a UTF-8.
  const truncate = (text: string, max = 80) => {
    const codePoints = [...text];
    if (codePoints.length <= max) return text;
    const slice = codePoints.slice(0, max);
    const lastSpace = Math.max(slice.lastIndexOf(" "), slice.lastIndexOf("\n"));
    const cut = lastSpace >= max * 0.5 ? slice.slice(0, lastSpace) : slice;
    return `${cut.join("").trimEnd()}…`;
  };
  switch (content.archetype) {
    case "visual_first":
      return `post visual — ${truncate(content.caption)}`;
    case "video_script":
      return `guion de video — ${truncate(content.hook)}`;
    case "text_first":
      return `post de texto — ${truncate(content.body)}`;
  }
}
