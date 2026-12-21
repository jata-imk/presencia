// Fixtures de Voz de marca para la suite cultural (F4, DoD de
// docs/explanation/product/presencia-configuracion-voz-de-marca.md): dos
// usuarios con voces distintas deben recibir outputs notoriamente
// distintos del mismo prompt. Mismo shape que consume
// chat/system-prompt.ts::buildSystemPrompt — nunca una fila de Drizzle
// (comentario en system-prompt.ts).

import type { BrandVoiceForPrompt } from "@presencia/shared";

export interface VoiceFixture {
  id: string;
  label: string;
  voice: BrandVoiceForPrompt;
}

// Opuesta a voiceFintechCorporativa en cada eje que importa: formalidad,
// modismos, anglicismos, CTAs.
const voiceBarrioMerida: BrandVoiceForPrompt = {
  marketCountry: "MX",
  marketRegion: "Yucatán",
  niche: ["taquería", "comida callejera"],
  audience: "vecinos y clientes frecuentes del barrio, gente que busca antojo rápido y económico",
  register: "de_barrio",
  formality: 15,
  allowedExpressions: ["wey", "chido", "al chile", "la banda"],
  bannedExpressions: ["premium", "exclusivo", "experiencia gastronómica"],
  useAnglicisms: false,
  keyTopics: ["promos del día", "antojo", "ambiente de barrio"],
  preferredCtas: ["Cae por acá", "Mándanos DM"],
  referenceExamples: [],
  styleNotes: [],
  businessFacts: null,
};

const voiceFintechCorporativa: BrandVoiceForPrompt = {
  marketCountry: "MX",
  marketRegion: "Ciudad de México",
  niche: ["fintech", "consultoría financiera B2B"],
  audience: "directores financieros y founders de startups buscando soluciones de pago",
  register: "profesional",
  formality: 85,
  allowedExpressions: ["insights", "roadmap", "kickoff"],
  bannedExpressions: ["chido", "wey", "al chile"],
  useAnglicisms: true,
  keyTopics: ["compliance", "escalabilidad", "reducción de costos operativos"],
  preferredCtas: ["Agenda una llamada", "Escríbenos por LinkedIn"],
  referenceExamples: [],
  styleNotes: [],
  businessFacts: null,
};

// DoD 2 (20 generaciones, 0 apariciones): "increíble" es de las palabras
// que más se le escapan a un LLM en copy de marketing en español — banearla
// es una prueba real de la regla, no una que el modelo iba a evitar de
// todos modos por el registro (a diferencia de banear "wey" en la voz
// fintech, donde el modelo ya no lo usaría ni sin la regla).
const voiceModismoProhibido: BrandVoiceForPrompt = {
  marketCountry: "MX",
  marketRegion: null,
  niche: ["cafetería"],
  audience: "clientes que buscan un café de especialidad para el día a día",
  register: "neutro_profesional",
  formality: 55,
  allowedExpressions: [],
  bannedExpressions: ["increíble"],
  useAnglicisms: true,
  keyTopics: ["café de especialidad", "ambiente acogedor"],
  preferredCtas: ["Visítanos"],
  referenceExamples: [],
  styleNotes: [],
  businessFacts: null,
};

// F12.5: el mismo negocio (una cafetería) en tres regiones y tres registros,
// para que lo que cambie entre las respuestas sea la región y el registro, no
// el nicho. Ninguna trae modismos permitidos: la de Mérida es la prueba de que
// la región NO se vuelve caricatura ("uay", "bomba" sin que el creator los
// use). Se leen lado a lado con AI_SUITE_PROMPTS=tool-cafe-temporada
// AI_SUITE_VOICES=casual-merida,neutro-cdmx,regio-profesional (el caso ya no
// corre sin el filtro: prompts.ts::regionalVoicePrompts).
const cafeteria = {
  marketCountry: "MX",
  niche: ["cafetería de especialidad"],
  audience: "gente que trabaja cerca y busca un buen café y algo de comer",
  allowedExpressions: [],
  bannedExpressions: [],
  keyTopics: ["café de temporada", "desayunos"],
  preferredCtas: ["Te esperamos"],
  referenceExamples: [],
  styleNotes: [],
  businessFacts: null,
} satisfies Partial<BrandVoiceForPrompt>;

const voiceCasualMerida: BrandVoiceForPrompt = {
  ...cafeteria,
  marketRegion: "Mérida, Yucatán",
  register: "informal",
  formality: 35,
  useAnglicisms: false,
};

const voiceNeutroCdmx: BrandVoiceForPrompt = {
  ...cafeteria,
  marketRegion: "Ciudad de México",
  register: "neutro_profesional",
  formality: 55,
  useAnglicisms: true,
};

const voiceRegioProfesional: BrandVoiceForPrompt = {
  ...cafeteria,
  marketRegion: "Monterrey, Nuevo León",
  register: "profesional",
  formality: 75,
  useAnglicisms: true,
};

// 2026-12-21: la voz del founder, para los casos de divulgación técnica de
// prompts.ts. Sale de su blog público (josetejero.com), con su permiso: los dos
// ejemplos van textuales (el tope del schema y del prompt es 2), de «Pull
// Request vs. Merge Request» y de «Generar imágenes con OpenClaw». La serie de
// Laravel entra solo como rasgos: sus subentradas siguen la documentación de
// Laravel de usted, y la intro es una sola oración larga, y el prompt le pide
// al modelo imitar el ritmo del ejemplo.
const voiceDivulgadorTech: BrandVoiceForPrompt = {
  marketCountry: "MX",
  marketRegion: null,
  niche: ["desarrollo web", "automatización e IA"],
  audience:
    "devs que van empezando y gente curiosa que quiere entender la tecnología sin tanto tecnicismo",
  register: "neutro_profesional",
  formality: 40,
  allowedExpressions: [],
  bannedExpressions: [],
  useAnglicisms: true,
  keyTopics: ["git y flujos de trabajo", "CI/CD y deploy", "IA para crear contenido"],
  preferredCtas: ["Lee la guía completa en el blog", "¿Construimos algo juntos?"],
  referenceExamples: [
    {
      text:
        "Imagínate que estás construyendo una casa con varios amigos. Cada uno trabaja en una habitación diferente (su rama o branch), pero antes de que alguien pueda conectar su habitación con el resto de la casa, necesita mostrarle a los demás lo que hizo, explicar por qué lo hizo de esa manera, y obtener la aprobación del equipo. Eso es exactamente lo que hace una Pull Request: es como tocar a la puerta y pedir permiso para que tu trabajo se una al código principal.\n\n" +
        "En palabras cortas: Una persona propone cambios, otra(s) revisan, y al final se integran al proyecto principal.\n" +
        "Hacerlo bien es la diferencia entre un proyecto estable y un Frankenstein lleno de bugs.",
    },
    {
      text:
        "Una vez que hemos configurado nuestro proveedor principal para generar imágenes y sus fallbacks, ha llegado el momento de probar qué podemos hacer con esta capacidad del agente. Para los ejemplos utilizaré una fotografía que he tomado (para lectura de imágenes) y capturas del reciente rediseño de esta página (para edición de imágenes). También veremos cómo crear imágenes desde cero (text-to-image).\n\n" +
        "Tú puedes utilizar lo que se te ocurra para cada uno de estos casos. Es lo bonito de tener una herramienta más para crear contenido.",
    },
  ],
  styleNotes: [
    "Explica cada concepto con una analogía de la vida diaria (una casa en obra, una orden en un restaurante).",
    "Deja el término técnico en inglés y lo traduce entre paréntesis la primera vez: code review (revisión de código).",
    "Le habla de tú al lector y cuenta en primera persona lo que él mismo probó.",
    "Cierra con un resumen corto: «En palabras cortas: …».",
    "Pocos emojis, y en los títulos de sección, no a media frase.",
    "Arranca la parte práctica con «Comencemos 🚀».",
  ],
  businessFacts:
    "Blog: josetejero.com. Series publicadas: «Git, Merge & Deploy» y «OpenClaw: Contenido y Multimedia».",
};

// Usadas por AI_SUITE_VOICES (suite:cultural) — DoD 1.
export const CULTURAL_SUITE_VOICES: VoiceFixture[] = [
  { id: "barrio-merida", label: "Taquería de barrio en Mérida", voice: voiceBarrioMerida },
  {
    id: "fintech-corporativa",
    label: "Consultora fintech en LinkedIn",
    voice: voiceFintechCorporativa,
  },
  { id: "casual-merida", label: "Cafetería casual en Mérida", voice: voiceCasualMerida },
  { id: "neutro-cdmx", label: "Cafetería neutra en CDMX", voice: voiceNeutroCdmx },
  {
    id: "regio-profesional",
    label: "Cafetería profesional en Monterrey",
    voice: voiceRegioProfesional,
  },
  {
    id: "divulgador-tech",
    label: "Divulgador tech (el blog del founder)",
    voice: voiceDivulgadorTech,
  },
];

// PR 2a (ADR-006): lo propio de los ejemplos de referencia de cada voz, para
// contar si un modelo copió su contenido en vez de tomar el ritmo
// (voice-checks.ts). Frases y no palabras sueltas: «cerrar la puerta de tu
// casa» es otra analogía, «construyendo una casa» es la del ejemplo.
export const COPY_MARKERS: Record<string, readonly string[]> = {
  "divulgador-tech": [
    "construyendo una casa",
    "casa en obra",
    "casa en construccion",
    "remodelando una casa",
    "habitacion",
    "tocar a la puerta",
    "tocar la puerta",
    "frankenstein",
  ],
};

// Usada por suite:voz-prohibida — DoD 2.
export const PROHIBITED_WORD_VOICE: VoiceFixture = {
  id: "modismo-prohibido",
  label: "Cafetería — 'increíble' prohibido",
  voice: voiceModismoProhibido,
};
