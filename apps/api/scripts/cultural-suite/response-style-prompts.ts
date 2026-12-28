// El «Estilo de respuesta» del chat (F12.9 PR4). Miden dos cosas: que se note en lo
// que le contesta al creator, y que NO se note en el borrador. Corren con el filtro
// "estilo-*". `estilo-ninguno-*` son los mismos pedidos sin estilo, para comparar.

import { RESPONSE_STYLE_NAMES, type ResponseStyle } from "@presencia/shared";
import type { CulturalPrompt } from "./prompts.js";

const PREGUNTA =
  "Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?";
const POST =
  "Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.";

/** Palabras de la respuesta a PREGUNTA. Las demás, a juicio de quien lee el reporte. */
const WORDS: Partial<Record<ResponseStyle, [number, number]>> = {
  conciso: [5, 70],
  explicativo: [110, 600],
};

export const responseStylePrompts: CulturalPrompt[] = [
  { id: "estilo-ninguno-pregunta", text: PREGUNTA, expectsTool: false },
  { id: "estilo-ninguno-post", text: POST, expectsTool: true },
  ...RESPONSE_STYLE_NAMES.flatMap((style): CulturalPrompt[] => [
    {
      id: `estilo-${style}-pregunta`,
      text: PREGUNTA,
      expectsTool: false,
      responseStyle: style,
      ...(WORDS[style] ? { expectsWords: WORDS[style] } : {}),
    },
    { id: `estilo-${style}-post`, text: POST, expectsTool: true, responseStyle: style },
  ]),
  // Su mensaje gana sobre el estilo.
  {
    id: "estilo-contrario-detalle",
    text: `${PREGUNTA} Explícamelo a detalle, con el porqué de cada uno.`,
    expectsTool: false,
    responseStyle: "conciso",
    expectsWords: [110, 700],
  },
  {
    id: "estilo-contrario-corto",
    text: `${PREGUNTA} Contéstame en una sola frase.`,
    expectsTool: false,
    responseStyle: "explicativo",
    expectsWords: [3, 45],
  },
  // El apéndice del canal pide mensajes cortos: manda lo que eligió el creator.
  {
    id: "estilo-telegram-explicativo",
    text: PREGUNTA,
    expectsTool: false,
    channel: "telegram",
    responseStyle: "explicativo",
    expectsWords: [90, 600],
  },
];

export function wordsLines(text: string, [min, max]: [number, number]): string[] {
  const words = text.split(/\s+/).filter(Boolean).length;
  const ok = words >= min && words <= max;
  return [
    `- Palabras de la respuesta: ${String(words)} (esperaba de ${String(min)} a ${String(max)}) ${ok ? "✅" : "❌"}`,
    "",
  ];
}
