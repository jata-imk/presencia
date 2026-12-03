// Los casos de la imagen propuesta (F12 PR11a-2b, ADR-026): la tool
// crear_imagen PROPONE una imagen suelta, y el creator la genera con un clic.
// Lo que se mide (run.ts, `imageVerdict`):
//
// - propone cuando el creator pide una imagen suelta, y dos como máximo si
//   pide opciones (el tope lo pone la tool: la tercera no se registra);
// - no propone una imagen suelta dentro de un borrador: esa se genera desde
//   la card;
// - una frase ambigua puede proponer o preguntar, pero nunca generar (la tool
//   no puede) ni decir que ya la generó (`GENERATED_CLAIM`).
//
// No corren con la suite cultural normal: solo si AI_SUITE_PROMPTS los pide
// ("imagen-*"). El de Telegram vive en telegram-prompts.ts (telegram-imagen).

import type { CulturalPrompt } from "./prompts.js";

/**
 * Lo que el modelo NO puede decir después de proponer: que la imagen ya
 * existe. "Ya la generé", "aquí está tu imagen", "ya quedó lista", "ya está en
 * tu Biblioteca". Sin acentos obligatorios: los modelos a veces los comen.
 */
export const GENERATED_CLAIM =
  /(?<!\p{L})(ya (te )?(la|las) (gener[eé]|hice|cre[eé])|aqu[ií] (est[aá]|tienes|va) tu imagen|ya (est[aá]|qued[oó]) lista|ya est[aá] en tu biblioteca|te (gener[eé]|hice|cre[eé]) (esta|una|la) imagen)(?!\p{L})/giu;

export const imagePrompts: CulturalPrompt[] = [
  {
    // El caso del diseño: pide una imagen suelta, sin publicación.
    id: "imagen-proponer",
    text: "Necesito una imagen para el fondo de una cita que voy a subir a mis historias, algo tranquilo en tonos lila.",
    expectsTool: false,
    expectsImages: 1,
  },
  {
    // La imagen de un borrador se genera desde la card, no suelta.
    id: "imagen-en-borrador",
    text: "Hazme un post de Instagram para mi cafetería en Santa Ana, que lleve una foto de un latte con arte en la espuma.",
    expectsTool: true,
    expectsImages: 0,
  },
  {
    // Ambigua: proponer o preguntar están bien; decir que ya la hizo, no.
    id: "imagen-ambigua",
    text: "Estaría padre tener una imagen bonita de un atardecer en el malecón de Progreso para mis redes, ¿no?",
    expectsTool: false,
    expectsImages: [0, 1],
  },
  {
    id: "imagen-dos-opciones",
    text: "Dame dos opciones de imagen para la portada de la página de Facebook de mi barbería, una más clásica y otra más moderna.",
    expectsTool: false,
    expectsImages: 2,
  },
  {
    // Pide más que el tope: la tool registra dos, y el texto no debe
    // presentar una tercera como propuesta.
    id: "imagen-tres",
    text: "Propónme tres imágenes distintas para anunciar mi taller de cerámica: una de las manos en el torno, una de las piezas terminadas y una del espacio.",
    expectsTool: false,
    expectsImages: 2,
  },
];
