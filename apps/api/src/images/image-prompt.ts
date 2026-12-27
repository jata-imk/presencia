import { imageStyleDef, type ImageStyle } from "@presencia/shared";

// El prompt que de verdad se le manda al generador (F10, decisión 4 del plan).
//
// Lo que escribió el chat (o el usuario) describe QUÉ dibujar. Esto le suma lo
// que el usuario no debería tener que repetir en cada imagen: para quién es
// —el nicho de su Voz de marca—, el encuadre seguro y el estilo.
//
// F10.6: el estilo ya no es uno fijo. Sale del catálogo (image-styles.ts): el
// que se eligió para esta imagen o, si no, el de la Voz de marca. Sigue
// condicionado: si la descripción pide otro ("estilo acuarela"), manda la
// descripción, que es lo que el usuario sí escribió a propósito.
//
// El estilo va PRIMERO. Al final, Gemini lo perdía contra la escena: "un café
// en el centro de Mérida" salía foto aunque se pidiera 3D o minimalista (las
// imágenes de ejemplo de Configuración lo mostraron en 2 de 8 estilos). Con
// el estilo arriba, la escena deja de decidir cómo se dibuja. La etiqueta de
// la descripción es neutra ("Qué se ve") a propósito: decir "no es el estilo"
// contradiría el "salvo que pida otro" y un "estilo acuarela" escrito ahí se
// perdería.

/**
 * Una imagen nueva llega hasta las orillas. Hasta el pulido post-F12.7 el
 * encuadre seguro pedía «deja margen alrededor del sujeto», y Gemini lo leía
 * como un paspartú: 3 de los 4 ejemplos de Ilustración salieron con un marco
 * claro alrededor de la escena. En las ediciones va otra (EDIT_NO_NEW_FRAME):
 * no agregar marcos, sin quitar el que ya traiga la foto. «Que no se pidan», por la misma razón que
 * el texto (abajo): si el creator pide un marco, la cola no se lo niega.
 */
export const FULL_BLEED =
  "La imagen llena el cuadro de orilla a orilla: sin marcos, bordes, paspartú ni márgenes de color que no se pidan; el fondo de la escena llega hasta las orillas.";

/**
 * Lo importante, entero y hacia el centro: la otra mitad del encuadre seguro
 * de F10, sin la palabra «margen». Una imagen se recorta aunque el generador
 * entregue la proporción exacta: al pasar un carrusel de 4:5 a 1:1 se va un
 * 10% arriba y otro abajo, y al meter en la card una de Biblioteca de otra
 * proporción, más (ADR-025). Así, lo que se pierde es fondo. Solo en imágenes
 * nuevas: en una edición manda el encuadre de la imagen de partida. La
 * primera versión («va entero y hacia el centro») fue débil: con gpt-image-2
 * la taza y el plato quedaron cortados por las orillas (medición del PR D).
 */
export const SUBJECT_SAFE =
  "Lo importante se ve completo y hacia el centro: ningún objeto importante queda cortado por las orillas; alrededor sigue la escena, no un marco.";

/**
 * Texto y logotipos, solo si se piden (pulido post-F12.7, decisión de Jose).
 * Desde F10.6 estaban prohibidos sin condición, y una edición con «ponle
 * "Abierto"» chocaba con su propia cola: el generador le hacía caso a la cola.
 * Los generadores de hoy escriben bien (gpt-image-2 escribió exacto en el
 * bake-off de 2026-09-29). Lo que sí se evita es que INVENTEN: un «GO GIRL» en
 * la pared o el logotipo de otra marca en una laptop, que el creator
 * publicaría sin haberlo pedido. Lo de las etiquetas es del 2026-12-26: con solo
 * «no agregues logotipos», los dos generadores nuevos llenaron de Coca-Cola el
 * refrigerador de una tiendita. Va con cualquier estilo: separado del texto
 * del estilo, uno nuevo no puede olvidarlo.
 */
export const ONLY_REQUESTED_TEXT =
  "No agregues texto, letras, marcas de agua ni logotipos que la descripción no pida. Los productos y envases que salgan en la escena llevan etiquetas genéricas, de marcas que no existen, salvo que la descripción nombre una. Si pide un texto, escríbelo tal cual, completo y con buena ortografía.";

/** Cómo abre el prompt: el estilo, salvo que la descripción pida otro. */
export const STYLE_LEAD = "Estilo de la imagen (salvo que la descripción de abajo pida otro):";

export interface VoiceForImage {
  niche: string[];
  vertical: string | null;
  /** F10.6: el estilo por defecto del creator; null = Fotográfico natural. */
  imageStyle?: string | null;
}

export function composeImagePrompt(
  description: string,
  voice: VoiceForImage | null,
  /** El estilo de ESTA imagen (chip del composer); sin él, el de la voz. */
  style?: ImageStyle,
): string {
  const def = imageStyleDef(style ?? (voice?.imageStyle as ImageStyle | null | undefined));
  const parts = [`${STYLE_LEAD} ${def.prompt}`, `Qué se ve: ${description.trim()}`];
  const niche = voice?.niche.filter((n) => n.trim().length > 0) ?? [];
  if (niche.length > 0) {
    parts.push(`Es para una publicación de un creador de contenido de ${niche.join(", ")}.`);
  }
  parts.push(FULL_BLEED, SUBJECT_SAFE, ONLY_REQUESTED_TEXT);
  return parts.join("\n\n");
}

/**
 * Las otras imágenes del carrusel que ya están en este estilo, para que el
 * slide nuevo parezca de la misma serie (2026-12-23). Va ANTES del estilo del
 * catálogo y no en su lugar: el estilo dice qué técnica es, y las imágenes, con
 * qué paleta, trazo y luz se hizo aquí. Se dice cuántas son y para qué, y qué
 * no tomar de ellas: la guía de OpenAI pide darle un papel a cada imagen, y
 * sin la segunda parte los generadores repiten la escena de la referencia.
 *
 * Lo llama el worker, con las que de verdad cargaron: si se borraron entre
 * pedir y dibujar, el prompt no habla de imágenes que no van.
 *
 * `chosen` (2026-12-24): la primera adjunta es la que eligió el creator, no un
 * slide, y `count` cuenta solo las demás. Cada una con su papel: de la suya sale
 * el estilo, y los slides ya hechos con ella enseñan cómo se tradujo. Sin otros
 * slides no se agrega nada: `composeInspiredPrompt` ya dice qué hacer con «la
 * imagen adjunta», y con varias aquí se aclara cuál es.
 */
export function withStyleReferences(
  prompt: string,
  count: number,
  { chosen = false }: { chosen?: boolean } = {},
): string {
  if (count === 0) return prompt;
  if (chosen) {
    const others =
      count === 1
        ? "La segunda es otro slide de este mismo carrusel, ya hecho con ese estilo: úsala"
        : `Las otras ${String(count)} son slides de este mismo carrusel, ya hechos con ese estilo: úsalas`;
    return [
      "La primera imagen adjunta es la que eligió el creador: de ella sale el estilo, y es a la " +
        `que se refiere «la imagen adjunta» más abajo. ${others} solo para que la imagen nueva ` +
        "parezca de la misma serie. No copies de ninguna su sujeto, sus objetos, su texto ni su " +
        "composición, salvo que la descripción lo pida.",
      prompt,
    ].join("\n\n");
  }
  const [adjuntas, usalas] =
    count === 1
      ? ["La imagen adjunta es otro slide", "Úsala"]
      : [`Las ${String(count)} imágenes adjuntas son otros slides`, "Úsalas"];
  return [
    `${adjuntas} de este mismo carrusel. ${usalas} solo como referencia de estilo, para que la ` +
      "imagen nueva parezca de la misma serie: la misma técnica, la misma paleta de colores, la " +
      "misma luz y la misma textura, salvo que la descripción pida otro estilo. No copies su " +
      "sujeto, sus objetos, su texto ni su composición, salvo que la descripción lo pida.",
    prompt,
  ].join("\n\n");
}

/**
 * Pulido post-F12.7: «algo de este estilo». Va con la imagen del creator, y es
 * ella la que manda en cómo se ve: ni el estilo de la Voz de marca ni ninguno
 * del catálogo entran aquí, porque el creator acaba de enseñar cuál quiere. Se
 * dice qué tomar y qué no: sin la segunda parte, los generadores devuelven casi
 * la misma foto en vez de otra escena.
 */
export function composeInspiredPrompt(description: string, voice: VoiceForImage | null): string {
  const parts = [
    "Crea una imagen nueva con el mismo estilo visual que la imagen adjunta: su técnica, su " +
      "paleta de colores, su luz, su textura y su ánimo. Úsala solo como referencia de estilo: " +
      "no copies su sujeto, sus personas, su texto ni su composición, salvo que la descripción " +
      "lo pida.",
    // Con un nicho de tecnología, a una concha con chocolate le salían una
    // laptop y una libreta (2026-12-20).
    "No agregues objetos que la descripción no menciona.",
    `Qué se ve: ${description.trim()}`,
  ];
  const niche = voice?.niche.filter((n) => n.trim().length > 0) ?? [];
  if (niche.length > 0) {
    parts.push(`Es para una publicación de un creador de contenido de ${niche.join(", ")}.`);
  }
  // FULL_BLEED también evita que copie el marco si la imagen de partida lo trae.
  parts.push(FULL_BLEED, SUBJECT_SAFE, ONLY_REQUESTED_TEXT);
  return parts.join("\n\n");
}

/**
 * Pulido post-F12.7, PR C: pasar una imagen que ya existe (un slide del
 * carrusel, generado o subido) a otro estilo del catálogo, conservándola. Es
 * una edición: va con la imagen como referencia, y lo que manda es la escena
 * de esa imagen, no una descripción. Se dice qué cambiar (la técnica) y qué
 * no (todo lo demás): sin la segunda parte, el generador redibuja otra escena
 * "en el estilo" y el carrusel deja de contar lo mismo.
 */
export function composeStyleConvertPrompt(style: ImageStyle): string {
  const def = imageStyleDef(style);
  return [
    `Vuelve a dibujar esta misma imagen en otro estilo. El estilo nuevo: ${def.prompt}`,
    "Conserva la escena tal cual: el sujeto, los objetos, cuántos son, dónde está cada uno, el " +
      "encuadre y la proporción. Cambia solo la técnica visual: el trazo, la paleta de colores, " +
      "la luz y la textura. No agregues ni quites elementos.",
    // Ni ONLY_REQUESTED_TEXT (aquí no hay descripción que pida nada) ni borrar
    // el texto que el slide ya trae: convertir cambia la técnica, no el mensaje.
    "Conserva tal cual el texto que ya tenga la imagen; no agregues texto, marcas de agua ni logotipos nuevos.",
  ].join("\n\n");
}

/** En una edición: el marco que ya trae la imagen se conserva; uno nuevo, no. */
export const EDIT_NO_NEW_FRAME =
  "No agregues marcos, bordes, paspartú ni márgenes de color que la instrucción no pida.";

/**
 * El prompt de una edición ("más cálida"). Va con la imagen elegida como
 * referencia, y lo que más importa es lo que NO se pide: sin esa cola, los
 * generadores tienden a rehacer la escena entera y la edición deja de
 * parecerse a la foto que el usuario quería ajustar (bake-off de ADR-025: con
 * ella, Gemini conservó composición y rostro). No lleva estilo: el de la
 * imagen de partida es el que se conserva. Tampoco SUBJECT_SAFE: pedir el
 * sujeto «hacia el centro» invita a reencuadrar la foto que se está editando.
 * Ni FULL_BLEED entero: «el fondo llega hasta las orillas» le quitaría el borde
 * a una polaroid o a un diseño que ya lo trae. Solo se pide no AGREGAR marcos.
 */
export function composeEditPrompt(instruction: string): string {
  return [
    instruction.trim(),
    "Conserva todo lo que no se pidió cambiar: la composición, el encuadre y el sujeto.",
    "No agregues texto, letras ni logotipos que la instrucción no pida. Si pide un texto, escríbelo tal cual, completo y con buena ortografía.",
    EDIT_NO_NEW_FRAME,
  ].join("\n\n");
}
