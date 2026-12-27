import type { BrandVoiceDto, FolderDto, PropuestasDeVozDto } from "@presencia/shared";

// La voz propia de una carpeta (F12.7): la del café, como la siembra
// seed-carpetas.ts. La usan la pantalla de la carpeta y la de su voz.

export const VOZ_ID = "voz-ceiba";
export const RUTA_VOZ = `/api/brand-voices/${VOZ_ID}`;

export const CARPETA_CON_VOZ: FolderDto = {
  id: "carpeta-ceiba",
  name: "Café La Ceiba",
  icon: "☕",
  instructions: "Cierra cada post con #CaféLaCeiba.",
  memoryScope: "shared",
  brandVoiceId: VOZ_ID,
  chatCount: 3,
  fileCount: 0,
  createdAt: "2026-12-15T17:00:00.000Z",
};

/** Recién creada: el estilo del creator, sin ninguno de sus datos. */
export const VOZ_RECIEN_CREADA: BrandVoiceDto = {
  id: VOZ_ID,
  name: "Café La Ceiba",
  isDefault: false,
  marketCountry: "MX",
  marketRegion: "Yucatán",
  niche: ["marketing digital"],
  vertical: null,
  modo: null,
  modoDerivado: "mantener",
  audience: null,
  register: "neutro_profesional",
  formality: 50,
  allowedExpressions: ["qué padre"],
  bannedExpressions: ["naco"],
  useAnglicisms: true,
  keyTopics: [],
  preferredCtas: ["Escríbeme"],
  referenceExamples: [],
  styleNotes: ["Frases cortas. Una idea por línea", "Abres con una pregunta"],
  businessFacts: null,
  lastVoiceExample: null,
  imageStyle: null,
  retiredImageStyle: null,
  createdAt: "2026-12-18T17:00:00.000Z",
  updatedAt: "2026-12-18T17:00:00.000Z",
};

export const VOZ_COMPLETA: BrandVoiceDto = {
  ...VOZ_RECIEN_CREADA,
  niche: ["cafetería de especialidad", "café"],
  audience: "Vecinos de Santa Ana y quien trabaja desde un café en el centro",
  register: "informal",
  formality: 25,
  useAnglicisms: false,
  keyTopics: ["bebidas de temporada", "el barrio de Santa Ana"],
  preferredCtas: ["Pídelo por WhatsApp", "Pásate por él"],
  styleNotes: [
    "Abre con el antojo, no con la marca",
    "Habla como el barista de siempre",
    "Cierra invitando a pasar hoy",
  ],
  businessFacts: "Abre todos los días de 7 a 21 h. WhatsApp de pedidos: 999 555 0101.",
  referenceExamples: [{ text: "Hoy molimos café de Chiapas.\nHuele desde la esquina." }],
  lastVoiceExample: {
    text: "Con este calor, el frappé de horchata se pide solo.\n\nYa está en la barra. Pásate por él, abrimos hasta las 9.",
    generatedAt: "2026-12-18T18:00:00.000Z",
  },
  imageStyle: "ilus",
};

export const SIN_PROPUESTAS: PropuestasDeVozDto = {
  aprender: true,
  propuestas: [],
  edicionesParaRevisar: 0,
};

export const CON_PROPUESTA: PropuestasDeVozDto = {
  aprender: true,
  edicionesParaRevisar: 4,
  propuestas: [
    {
      id: "exclamaciones",
      origen: "regla",
      mensaje: "Quitaste signos de exclamación en 4 de tus últimas 4 publicaciones.",
      rasgo: "Casi sin signos de exclamación",
      evidencia: [
        { antes: "¡Hoy molimos café de Chiapas!", despues: "Hoy molimos café de Chiapas." },
      ],
    },
  ],
};
