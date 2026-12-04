import { BRAND_VOICE_EXAMPLE_MAX, type CardContent } from "@presencia/shared";

// F12 PR13, "Elegir de tus publicadas": qué texto de una publicación se
// vuelve ejemplo de voz (decidido con Jose, 2026-12-03).
//
// - Sin hashtags: el ejemplo enseña ritmo y vocabulario, y los hashtags se
//   comerían parte del tope. Por eso no es `buildPostText`.
// - En un guion, el hook y el guion: es lo que se dice. El caption del video
//   es la descripción, otra voz.
// - El tope es el del schema (BRAND_VOICE_EXAMPLE_MAX): cada ejemplo viaja en
//   cada generación. Uno más largo (LinkedIn llega a 3,000) se corta en el
//   último fin de oración antes del tope, y la fila del selector lo avisa.

export interface EjemploDePublicada {
  text: string;
  /** Pasaba del tope y se cortó. */
  recortado: boolean;
}

/** El cuerpo de una publicación, sin hashtags. */
function cuerpo(content: CardContent): string {
  switch (content.archetype) {
    case "visual_first":
      return content.caption;
    case "text_first":
      return content.body;
    case "video_script":
      return [content.hook, content.script].filter((parte) => parte.trim()).join("\n\n");
  }
}

// Fin de oración seguido de espacio o salto (o de cierre de comillas o
// paréntesis antes del espacio). Un párrafo también cuenta como corte.
const FIN_DE_ORACION = /[.!?…]["»”')]*(?=\s)|\n\s*\n/g;

/** Lo que entra al ejemplo, o `null` si la publicación no tiene texto. */
export function textoDeEjemplo(
  content: CardContent,
  max = BRAND_VOICE_EXAMPLE_MAX,
): EjemploDePublicada | null {
  const text = cuerpo(content).trim();
  if (!text) return null;
  if (text.length <= max) return { text, recortado: false };
  return { text: recortar(text, max), recortado: true };
}

function recortar(text: string, max: number): string {
  // Se busca el corte en lo que cabe más un carácter: si el punto cae justo en
  // el tope, el espacio que lo sigue está en max.
  const ventana = text.slice(0, max + 1);
  let corte = -1;
  for (const match of ventana.matchAll(FIN_DE_ORACION)) {
    const fin = match.index + (match[0].startsWith("\n") ? 0 : match[0].length);
    if (fin <= max) corte = fin;
  }
  // Una oración que ocupa casi todo el tope dejaría un ejemplo de una línea:
  // ahí sirve más cortar en el último espacio.
  if (corte < max / 2) corte = ventana.lastIndexOf(" ", max);
  if (corte <= 0) corte = max;
  // El corte duro cuenta en UTF-16: puede caer a media pareja de un emoji, y
  // Postgres rechaza un jsonb con un surrogate suelto (revisión del PR13).
  const previo = text.charCodeAt(corte - 1);
  if (previo >= 0xd800 && previo <= 0xdbff) corte -= 1;
  return text.slice(0, corte).trim();
}
