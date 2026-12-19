// F12.7: de qué voz se habla. La API tiene las mismas acciones en las dos
// rutas (`/ejemplo`, `/propuestas`, `/aprender`…); quien edita una voz recibe
// su ruta y no sabe cuál es.

/** La Voz de marca del creator, o la voz propia de una carpeta. */
export type RutaDeVoz = "/api/brand-voice" | `/api/brand-voices/${string}`;

export const RUTA_DE_MI_VOZ: RutaDeVoz = "/api/brand-voice";

export function rutaDeVozDeCarpeta(voiceId: string): RutaDeVoz {
  return `/api/brand-voices/${voiceId}`;
}
