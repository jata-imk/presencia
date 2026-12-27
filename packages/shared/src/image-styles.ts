import { z } from "zod";

// F10.6: el estilo visual con que Presencia genera imágenes. Una sola fuente
// para las tres partes que lo usan: la galería de Configuración (nombre,
// descripción, "funciona bien para"), el chip del panel y la API, que manda
// `prompt` al generador en lugar del estilo por defecto.
//
// El chat NO elige estilo: describe qué dibujar (sujeto, escena, composición)
// y el estilo sale de aquí — el de la Voz de marca, o el que el usuario eligió
// para esa imagen. Si en la conversación pide uno explícito ("estilo
// acuarela"), su descripción manda sobre este (ver image-prompt.ts).
//
// Los ejemplos de la galería son imágenes fijas, generadas una vez con estos
// mismos textos (scripts/image-bakeoff, `--estilos`): si un texto cambia, se
// regeneran, o la galería mostraría algo que el generador ya no hace.

export const IMAGE_STYLE_IDS = [
  "foto",
  "ilus",
  "neo",
  "material",
  "voxel",
  "pixel",
  "iso",
  "comic",
  "cartoon",
  "lowpoly",
  "pop",
  "acuarela",
  // "3d" estuvo en el diseño y se sacó de V1 (2026-09-30): con Gemini Flash
  // las escenas de comida o de lugar salían como foto en 3 intentos de texto,
  // y hasta con texto dentro. Vuelve cuando un generador lo entregue: la
  // galería no puede prometer lo que no sale. Un "3d" guardado se lee como null.
  // Los que se fueron después están en RETIRED_IMAGE_STYLES.
] as const;
/** Solo los del catálogo de hoy. Para lo que llega de fuera, `imageStyleSchema`. */
export const catalogImageStyleSchema = z.enum(IMAGE_STYLE_IDS);
export type ImageStyle = z.infer<typeof catalogImageStyleSchema>;

/**
 * Los que salieron del catálogo (2026-12-26) y el más parecido de los que
 * quedan. Sus ids siguen guardados en voces, cards y generaciones: se traducen
 * al leer, sin migrar nada. Sin esto, «Regenerar» en una card vieja mandaría un
 * estilo que la API rechaza.
 */
export const RETIRED_IMAGE_STYLES = {
  mini: { name: "Minimalista", now: "material" },
  bento: { name: "Bento grid", now: "material" },
  glass: { name: "Glassmorfismo", now: "material" },
} as const satisfies Record<string, { name: string; now: ImageStyle }>;
type RetiredImageStyle = keyof typeof RETIRED_IMAGE_STYLES;

/** El estilo retirado de ese id, o null si no es uno. */
export function retiredImageStyle(
  id: string | null | undefined,
): { name: string; now: ImageStyle } | null {
  return id && Object.hasOwn(RETIRED_IMAGE_STYLES, id)
    ? RETIRED_IMAGE_STYLES[id as RetiredImageStyle]
    : null;
}

/**
 * El estilo que llega de fuera o de la base: uno retirado se lee como su
 * reemplazo. El tipo de entrada es solo el catálogo, a propósito: el código de
 * hoy no puede mandar uno retirado; una pestaña abierta o una card vieja, sí.
 */
export const imageStyleSchema: z.ZodType<ImageStyle, ImageStyle> = z.union([
  catalogImageStyleSchema,
  z
    .enum(Object.keys(RETIRED_IMAGE_STYLES) as [RetiredImageStyle, ...RetiredImageStyle[]])
    .transform((id): ImageStyle => RETIRED_IMAGE_STYLES[id].now),
]) as unknown as z.ZodType<ImageStyle, ImageStyle>;

/** El estilo de quien nunca eligió uno. */
export const DEFAULT_IMAGE_STYLE_ID: ImageStyle = "foto";

export interface ImageStyleDef {
  id: ImageStyle;
  name: string;
  /** Una línea: cómo se ve. */
  desc: string;
  /** Completa "Funciona bien para…". */
  goodFor: string;
  /** Lo que se le pide al generador. Sin encuadre ni reglas de texto: eso va aparte (image-prompt.ts). */
  prompt: string;
}

export const IMAGE_STYLES: readonly ImageStyleDef[] = [
  {
    id: "foto",
    name: "Fotográfico natural",
    desc: "Luz real y texturas reales. Parece tomada con tu cámara.",
    goodFor: "comida, lifestyle y detrás de cámaras.",
    prompt:
      "Fotografía natural y realista, con luz cálida y texturas reales, ambientada en México. Que parezca tomada con cámara, no generada.",
  },
  {
    id: "ilus",
    // «Ilustración» hasta el 2026-12-26: con Acuarela en el catálogo, ya no decía cuál.
    name: "Dibujo a mano",
    desc: "Trazo dibujado, color plano y mucha personalidad.",
    goodFor: "tips, explicaciones y contenido educativo.",
    prompt:
      "Ilustración digital de trazo dibujado a mano, colores planos y cálidos, formas simples con mucha personalidad. Nada fotográfico.",
  },
  {
    id: "neo",
    name: "Neobrutalismo",
    desc: "Bordes gruesos, colores planos y sombras duras.",
    goodFor: "promos y lanzamientos que deben frenar el scroll.",
    prompt:
      "Estilo neobrutalista: formas con contorno negro grueso, colores planos saturados (amarillo, rosa, azul), sombras duras desplazadas sin difuminar y fondo liso.",
  },
  {
    id: "material",
    name: "Material",
    desc: "Superficies limpias, sombras suaves y jerarquía clara.",
    goodFor: "tutoriales, interfaces y contenido de servicio.",
    prompt:
      "Ilustración vectorial plana estilo Material Design: superficies limpias en capas, sombras suaves de elevación, esquinas redondeadas y colores sólidos con jerarquía clara. Nada fotográfico.",
  },
  {
    id: "voxel",
    name: "Voxel",
    desc: "Todo hecho de cubitos, como un videojuego de bloques.",
    goodFor: "gaming, tecnología y contenido juguetón.",
    prompt:
      "Arte voxel en 3D: todo está construido con cubos pequeños del mismo tamaño, como en un videojuego de bloques, con aristas visibles, colores vivos y sombras suaves. También la comida, las personas y el fondo son de cubos. Nada fotográfico.",
  },
  {
    id: "pixel",
    name: "Pixel art",
    desc: "Píxeles grandes y paleta corta, como un juego de 16 bits.",
    goodFor: "nostalgia, gaming y anuncios divertidos.",
    prompt:
      "Pixel art de videojuego de 16 bits: píxeles cuadrados grandes y bien visibles, paleta limitada, contornos definidos y sombreado por bloques de color, sin degradados suaves ni desenfoque. Nada fotográfico.",
  },
  {
    id: "iso",
    name: "Isométrico",
    desc: "La escena desde arriba y en ángulo, como una maqueta.",
    goodFor: "procesos, espacios y explicar cómo funciona algo.",
    prompt:
      "Ilustración isométrica en proyección paralela, sin perspectiva ni puntos de fuga: la escena es una maqueta en miniatura recortada, vista desde arriba en ángulo, que flota sobre un fondo liso de un solo color, sin cielo ni horizonte. Volúmenes geométricos limpios, colores planos y una cara más clara que la otra en cada objeto. Nada fotográfico.",
  },
  {
    id: "comic",
    name: "Cómic",
    desc: "Tinta negra, sombras fuertes y mucho drama.",
    goodFor: "historias, opiniones y ganchos con tensión.",
    prompt:
      "Ilustración de cómic: contornos de tinta negra de grosor variable, sombras en negro pleno, achurado, colores intensos y composición dramática. Una sola escena, sin viñetas, sin globos de diálogo y sin onomatopeyas. Nada fotográfico.",
  },
  {
    id: "cartoon",
    name: "Caricatura",
    desc: "Formas redondas y exageradas, como de serie animada.",
    goodFor: "humor, mascotas y contenido ligero.",
    prompt:
      "Caricatura de serie animada: formas redondas y exageradas, contornos gruesos y limpios, colores alegres y planos con una sombra simple, y personajes y objetos expresivos. Nada fotográfico.",
  },
  {
    id: "lowpoly",
    name: "Low poly",
    desc: "Figuras 3D de pocas caras, como de papel doblado.",
    goodFor: "tecnología, paisajes y portadas llamativas.",
    prompt:
      "Escena 3D low poly: todo está hecho de pocos polígonos triangulares grandes, con caras planas y aristas marcadas, un color sólido por cara, sin texturas y con luz suave. Nada fotográfico.",
  },
  {
    id: "pop",
    name: "Pop art",
    desc: "Puntos de impresión y colores que gritan.",
    goodFor: "promos, frases y lanzamientos.",
    prompt:
      "Pop art de los años sesenta: colores planos muy saturados y contrastados, trama de puntos de semitono, contornos negros y fondo de un color sólido. Una sola escena, sin repetirla en cuadros y sin onomatopeyas. Nada fotográfico.",
  },
  {
    id: "acuarela",
    name: "Acuarela",
    desc: "Manchas de agua y color sobre papel.",
    goodFor: "bienestar, recetas y mensajes tranquilos.",
    prompt:
      "Acuarela pintada a mano: manchas transparentes de color con bordes irregulares, textura de papel visible, luces hechas con el blanco del papel y un trazo mínimo de lápiz. La pintura cubre todo el cuadro. Nada fotográfico.",
  },
];

/**
 * Los que tienen su propio ejemplo de comida (tacos) en la galería de Estilo
 * visual. En los que entraron el 2026-12-26, la comida es la misma imagen de la
 * tarjeta, un café y un pan: la galería enseña esa, y `estilos.ts` no paga otra.
 */
export const STYLES_WITH_FOOD_EXAMPLE: ReadonlySet<ImageStyle> = new Set<ImageStyle>([
  "foto",
  "ilus",
  "neo",
  "material",
]);

export function imageStyleDef(id: ImageStyle | null | undefined): ImageStyleDef {
  // Quien llama con lo que hay en la base puede traer uno retirado.
  const live = retiredImageStyle(id)?.now ?? id;
  return IMAGE_STYLES.find((s) => s.id === live) ?? IMAGE_STYLES[0]!;
}
