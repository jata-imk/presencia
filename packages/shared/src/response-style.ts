import { z } from "zod";

// «Estilo de respuesta» (F12.9 PR4): cómo le contesta el asistente al creator en
// UN chat, hasta que lo quite. No es la Voz de marca: los borradores salen siempre
// con la voz (decisión de Jose, 2026-12-27).
//
// Las llaves en español: son las que elige el modelo en `hacer_en_presencia`.

export const RESPONSE_STYLES = {
  conciso: { name: "Conciso", description: "Respuestas directas y al punto" },
  explicativo: { name: "Explicativo", description: "Con contexto y razonamiento" },
  creativo: { name: "Creativo", description: "Ideas fuera de la caja" },
  profesional: { name: "Profesional", description: "Tono formal y estructurado" },
} as const satisfies Record<string, { name: string; description: string }>;

export type ResponseStyle = keyof typeof RESPONSE_STYLES;
export const RESPONSE_STYLE_NAMES = Object.keys(RESPONSE_STYLES) as [
  ResponseStyle,
  ...ResponseStyle[],
];

/** Sin estilo (`null`): como contesta siempre. */
export const DEFAULT_RESPONSE_STYLE = {
  name: "Predeterminado",
  description: "Como Presencia te conoce",
} as const;

export const responseStyleSchema = z.enum(RESPONSE_STYLE_NAMES);

/** Lo guardado en `chats.response_style`. Un valor que ya no existe se lee como ninguno. */
export function readResponseStyle(stored: string | null): ResponseStyle | null {
  return responseStyleSchema.nullable().catch(null).parse(stored);
}

/** PATCH /chats/:id/response-style. `null` vuelve al predeterminado. */
export const responseStyleBodySchema = z.object({ responseStyle: responseStyleSchema.nullable() });
export type ResponseStyleBody = z.infer<typeof responseStyleBodySchema>;
