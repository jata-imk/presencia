import {
  CARD_ARCHETYPE_TOOLS,
  NETWORKS_BY_ARCHETYPE,
  type CardContent,
  type CardStatus,
  type ImageAuthorDto,
  type ImagesConfigDto,
  type PublicationArchetype,
  type PublicationCardDto,
  type SocialNetwork,
} from "@presencia/shared";
import type { GeneratorControl } from "../../components/images/GeneratorPicker.js";
import type { CardToolPart } from "../../lib/chat-types.js";

// Cards de ejemplo para las historias (F10.8.3). La card viva va al store
// (`useCardsStore`), y el tool part del mensaje solo la nombra.

/** La imagen de ejemplo: el preview la sirve en /api/assets/<id>/content (staticDirs). */
export const IMAGEN_DEMO = "5b3f2c1e-8d4a-4f6b-9c2e-1a7d0e9b3f11";

const AHORA = "2026-10-11T18:00:00.000Z";

export const CONTENIDO = {
  instagram: {
    archetype: "visual_first",
    caption:
      "¿Queso de bola solo o con Nutella? En Mérida esta pregunta divide familias 🍫🧀 Cuéntanos tu combinación favorita.",
    hashtags: ["marquesitas", "merida", "yucatan"],
    assetIds: [],
  },
  linkedin: {
    archetype: "text_first",
    body: "Organizar una semana de contenido no es tener más ideas: es decidir cuándo grabas, cuándo editas y cuándo publicas.",
    hashtags: ["contenido", "productividad"],
    assetIds: [],
  },
  tiktok: {
    archetype: "video_script",
    hook: "Si nunca has probado una marquesita, este video es tu señal.",
    script: "Escena 1: la plancha caliente…",
    caption: "La marquesita perfecta existe y está en Mérida.",
    hashtags: ["marquesitas"],
    assetIds: [],
  },
} satisfies Record<string, CardContent>;

/** Una card viva; por default, borrador de Instagram sin imagen. */
export function card(id: string, over: Partial<PublicationCardDto> = {}): PublicationCardDto {
  const content = over.content ?? CONTENIDO.instagram;
  return {
    id,
    chatId: "chat-demo",
    archetype: content.archetype,
    network: "instagram",
    status: "draft",
    content,
    groupId: "grupo-demo",
    scheduledAt: null,
    publishedAt: null,
    socialAccountId: null,
    postUrl: null,
    errorMessage: null,
    updatedAt: AHORA,
    imageJob: null,
    assetStyles: {},
    styleReferenceState: null,
    ...over,
  };
}

/** La tool real de cada arquetipo: la misma que emite el chat (crear_borrador_*). */
function toolType(archetype: PublicationArchetype): CardToolPart["type"] {
  const def = CARD_ARCHETYPE_TOOLS.find((d) => d.archetype === archetype);
  if (!def) throw new Error(`Sin tool para el arquetipo ${archetype}`);
  return `tool-${def.toolName}`;
}

function archetypeOf(network: SocialNetwork): PublicationArchetype {
  const entry = Object.entries(NETWORKS_BY_ARCHETYPE).find(([, redes]) =>
    (redes as readonly string[]).includes(network),
  );
  if (!entry) throw new Error(`Sin arquetipo para ${network}`);
  return entry[0] as PublicationArchetype;
}

// Ids distintos por llamada: dos tools iguales en un mensaje no comparten key.
let siguiente = 0;
const toolCallId = (prefijo: string) => `t-${prefijo}-${String(++siguiente)}`;

/** El tool part con que el chat nombra una card ya creada. */
export function cardPart(
  cardId: string,
  network: SocialNetwork,
  content: CardContent,
  status: CardStatus = "draft",
): CardToolPart {
  return {
    type: toolType(content.archetype),
    toolCallId: toolCallId(cardId),
    state: "output-available",
    input: { network },
    output: { cardId, network, status, content },
  };
}

/** Una tool que todavía escribe su borrador (la card "naciendo"). */
export function cardPartNaciendo(network: SocialNetwork): CardToolPart {
  return {
    type: toolType(archetypeOf(network)),
    toolCallId: toolCallId(`naciendo-${network}`),
    state: "input-streaming",
    input: { network },
  };
}

/** Una tool que falló al crear la card. */
export function cardPartConError(network: SocialNetwork = "instagram"): CardToolPart {
  return {
    type: toolType(archetypeOf(network)),
    toolCallId: toolCallId("error"),
    state: "output-error",
    input: { network },
    errorText: "El texto pasa de 2,200 caracteres.",
  };
}

const LARGO_DE_LINKEDIN = [
  "Hace un año dejé de publicar todos los días. No fue por falta de ideas: fue porque cada post salía a las carreras y ninguno decía lo que yo quería decir.",
  "Lo que cambió fue separar los momentos. Los lunes pienso, los martes escribo y los miércoles grabo. El resto de la semana respondo, mido y ajusto.",
  "Publico menos, pero cada publicación tiene un motivo. Y la gente lo nota: las preguntas en los comentarios ahora son de quien de verdad quiere comprar.",
  "Si estás empezando, no te compares con quien publica tres veces al día. Compárate con tu versión de hace tres meses. ¿Escribes mejor? ¿Te tardas menos? ¿Te da menos miedo darle publicar?",
  "Eso es avance. Lo demás es ruido.",
  "Tres cosas que me sirvieron: un día fijo para cada tarea, una lista de ideas que crece toda la semana y una regla simple, nada sale si no lo leería yo.",
  "La constancia no es publicar diario. Es volver cada semana con algo que valga la pena leer, aunque sea una sola vez.",
  "También aprendí a soltar. Hay ideas que se ven increíbles el lunes y el miércoles ya no dicen nada. Esas se quedan en la lista, y está bien: no todo lo que se te ocurre tiene que salir.",
  "Y la más difícil: dejar de revisar los números cada hora. Los miro una vez por semana, con calma, y decido qué repetir y qué no.",
  "¿Tú cómo organizas tu semana de contenido?",
].join("\n\n");

/** Publicadas para "Elegir de tus publicadas" (F12 PR13): una de cada arquetipo y dos redes de un concepto. */
export const PUBLICADAS: PublicationCardDto[] = [
  card("pub-ig", {
    status: "published",
    publishedAt: "2026-10-09T16:00:00.000Z",
    scheduledAt: "2026-10-09T16:00:00.000Z",
    content: { ...CONTENIDO.instagram, assetIds: [IMAGEN_DEMO] },
  }),
  card("pub-fb", {
    network: "facebook",
    status: "published",
    publishedAt: "2026-10-09T16:00:00.000Z",
    scheduledAt: "2026-10-09T16:00:00.000Z",
    content: {
      ...CONTENIDO.instagram,
      caption:
        "En Mérida esta pregunta divide familias: ¿queso de bola solo o con Nutella? Te leemos en los comentarios.",
    },
  }),
  card("pub-li", {
    network: "linkedin",
    status: "published",
    publishedAt: "2026-10-02T14:30:00.000Z",
    scheduledAt: "2026-10-02T14:30:00.000Z",
    content: { ...CONTENIDO.linkedin, body: LARGO_DE_LINKEDIN },
  }),
  card("pub-carrusel", {
    status: "published",
    publishedAt: "2026-09-24T18:00:00.000Z",
    scheduledAt: "2026-09-24T18:00:00.000Z",
    content: {
      archetype: "visual_first",
      caption:
        "Cinco antojos del centro que no te puedes perder este fin. Desliza y guarda para el sábado.",
      hashtags: ["merida"],
      assetIds: [IMAGEN_DEMO, IMAGEN_DEMO, IMAGEN_DEMO],
      slides: [
        { id: "0b6f4c2e-1a3d-4e5f-8a9b-0c1d2e3f4a51", assetId: IMAGEN_DEMO },
        { id: "0b6f4c2e-1a3d-4e5f-8a9b-0c1d2e3f4a52", assetId: IMAGEN_DEMO },
        { id: "0b6f4c2e-1a3d-4e5f-8a9b-0c1d2e3f4a53", assetId: IMAGEN_DEMO },
      ],
    },
  }),
  card("pub-tiktok", {
    network: "tiktok",
    status: "published",
    publishedAt: "2026-09-18T01:00:00.000Z",
    scheduledAt: "2026-09-18T01:00:00.000Z",
    content: CONTENIDO.tiktok,
  }),
];

/** Lo que responde GET /api/images/config en las historias. */
export const IMAGES_CONFIG: ImagesConfigDto = {
  generatePercent: 4.7,
  editPercent: 4.7,
  batchPercents: [4.7, 9.4, 14.1, 18.8, 23.5],
  generators: [
    {
      id: "openai:gpt-image-2.6-sunburst",
      name: "Sunburst",
      strength: "Dibujo y colores vivos",
    },
    { id: "google:gemini-nano-banana-3", name: "Nano Banana 3", strength: "Fotos y ediciones" },
  ],
  defaultGenerator: "openai:gpt-image-2.6-sunburst",
  generatorChosen: false,
  retiredGenerator: null,
  defaultStyle: "foto",
};

/** La dibujó un respaldo: el que se pidió no respondió. */
export const RESPALDO: ImageAuthorDto = { drawnBy: "Nano Banana 3", insteadOf: "Sunburst" };

/** El selector de generador de las historias; con `over`, otra lista u otro predeterminado. */
export const generatorControl = (
  value: string = IMAGES_CONFIG.defaultGenerator,
  over: Partial<GeneratorControl["config"]> = {},
): GeneratorControl => ({
  value,
  onChange: () => undefined,
  config: { ...IMAGES_CONFIG, ...over },
});

/** Con un tercero sin nombre ni fuerte medido. */
export const TRES_GENERADORES: ImagesConfigDto["generators"] = [
  ...IMAGES_CONFIG.generators,
  { id: "xai:grok-imagine-image-2.0", name: "Generador 3", strength: null },
];
