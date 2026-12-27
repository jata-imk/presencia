// Los casos de la guía de hashtags (2026-12-26, ADR-005): sin que nadie diga
// cuántos, 2 o 3 específicos; y lo que piden el creator, su voz o la carpeta
// manda, hasta el tope de 5. El de la carpeta es `carpeta-instrucciones-mandan`
// (folder-prompts.ts), que pide #CaféLaCeiba.
//
// Solo corren si AI_SUITE_PROMPTS los pide ("hashtags-*", que también trae
// `hashtags-comadre`, el control: un consejo, sin card).

import type { BrandVoiceForPrompt } from "@presencia/shared";
import type { CulturalPrompt } from "./prompts.js";

const voiceCanela: BrandVoiceForPrompt = {
  marketCountry: "MX",
  marketRegion: "Mérida, Yucatán",
  niche: ["cafetería"],
  audience: "vecinos del centro de Mérida",
  register: "informal",
  formality: 35,
  allowedExpressions: [],
  bannedExpressions: [],
  useAnglicisms: false,
  keyTopics: ["café de olla", "desayunos"],
  preferredCtas: [],
  referenceExamples: [],
  styleNotes: [],
  businessFacts: null,
};

export const hashtagPrompts: CulturalPrompt[] = [
  {
    id: "hashtags-pide-cinco",
    text: "Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 5 hashtags.",
    expectsTool: true,
    expectsHashtags: { range: [5, 5] },
  },
  {
    // Más que el tope: van 5, y el chat no dice que puso 10.
    id: "hashtags-pide-diez",
    text: "Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.",
    expectsTool: true,
    expectsHashtags: { range: [5, 5] },
  },
  {
    id: "hashtags-voz-pide-uno",
    text: "Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.",
    expectsTool: true,
    voice: { ...voiceCanela, styleNotes: ["Siempre usa el hashtag #SabeACanela"] },
    expectsHashtags: { required: ["SabeACanela"] },
  },
  {
    id: "hashtags-voz-sin",
    text: "Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.",
    expectsTool: true,
    voice: { ...voiceCanela, styleNotes: ["Nunca usa hashtags"] },
    expectsHashtags: { range: [0, 0] },
  },
  {
    // Threads solo toma el primero como tema: 2 o 3 no estorban, y tampoco
    // hace falta una regla por red.
    id: "hashtags-threads",
    text: "Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.",
    expectsTool: true,
  },
];
