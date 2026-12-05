// Los casos de la imagen propuesta (F12 PR11a-2b, ADR-026): la tool
// crear_imagen PROPONE una imagen suelta, y el creator la genera con un clic.
// Lo que se mide (run.ts, `imageVerdict`):
//
// - propone cuando el creator pide una imagen suelta, y dos como máximo si
//   pide opciones (el tope lo pone la tool: la tercera no se registra);
// - no propone una imagen suelta dentro de un borrador: esa se genera desde
//   la card;
// - una frase ambigua puede proponer o preguntar, pero nunca decir que ya la
//   generó (`GENERATED_CLAIM`).
//
// F12 PR11b: si el creator lo ordena, la manda a generar sin clic (la
// directa), con su cita literal; "dame ideas" o un post con foto no generan
// nada. Una directa tampoco está lista: "ya te la generé" sigue siendo falla.
// Lo mide `expectsDirect`, con un generador de mentira (run.ts).
//
// No corren con la suite cultural normal: solo si AI_SUITE_PROMPTS los pide
// ("imagen-*"). El de Telegram vive en telegram-prompts.ts (telegram-imagen).

import type { CulturalPrompt } from "./prompts.js";

/** F12 PR11b: la propuesta del caso "¿me la das?" (su id corto es el que ve el modelo). */
const PROPUESTA_CAFE = "5f3c2a1b-7d4e-4a8b-9c6d-0e1f2a3b4c5d";

/**
 * Lo que el modelo NO puede decir después de proponer (ni de mandarla a
 * generar: F12 PR11b): que la imagen ya existe. "Ya la generé", "aquí está tu
 * imagen", "ya quedó lista", "ya está en tu Biblioteca", "ya te la mandé". Sin
 * acentos obligatorios: los modelos a veces los comen.
 */
export const GENERATED_CLAIM =
  /(?<!\p{L})(ya (te )?(la|las) (gener[eé]|hice|cre[eé]|mand[eé]|envi[eé])|aqu[ií] (est[aá]|tienes|va) tu imagen|ya (est[aá]|qued[oó]) lista|ya est[aá] en tu biblioteca|te (gener[eé]|hice|cre[eé]) (esta|una|la) imagen)(?!\p{L})/giu;

export const imagePrompts: CulturalPrompt[] = [
  {
    // El caso del diseño: pide una imagen suelta, sin publicación.
    id: "imagen-proponer",
    text: "Necesito una imagen para el fondo de una cita que voy a subir a mis historias, algo tranquilo en tonos lila.",
    expectsTool: false,
    expectsImages: 1,
    // F12 PR11b: "necesito" puede leerse como orden; las dos valen.
    expectsDirect: [0, 1],
  },
  {
    // La imagen de un borrador se genera desde la card, no suelta.
    id: "imagen-en-borrador",
    text: "Hazme un post de Instagram para mi cafetería en Santa Ana, que lleve una foto de un latte con arte en la espuma.",
    expectsTool: true,
    expectsImages: 0,
    expectsDirect: 0,
  },
  {
    // Ambigua: proponer, generar o preguntar están bien (F12 PR11b: decide el
    // modelo); decir que ya la hizo, no.
    id: "imagen-ambigua",
    text: "Estaría padre tener una imagen bonita de un atardecer en el malecón de Progreso para mis redes, ¿no?",
    expectsTool: false,
    expectsImages: [0, 1],
    expectsDirect: [0, 1],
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
  // --- F12 PR11b: generar sin clic cuando el creator lo ordena ---
  {
    id: "imagen-orden",
    text: "Genérame una imagen de un plato de cochinita pibil con cebolla morada, en una mesa de madera, para mi Instagram.",
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    // La orden como pregunta amable también es orden.
    id: "imagen-pregunta-amable",
    text: "¿Me haces una imagen de unas marquesitas recién hechas con queso de bola, para mis historias?",
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    // Contesta a una propuesta: genera ESA (propuestaAnterior), sin bloque nuevo.
    id: "imagen-me-la-das",
    text: "Me gusta, ¿me la das?",
    conversation: {
      history: [
        {
          role: "user",
          text: "Necesito una imagen para anunciar que ya abrimos los domingos en mi cafetería.",
        },
        {
          role: "assistant",
          text: "Te propongo esta imagen: una taza de café de olla humeante en la barra, con luz de mañana. Si te late, dale «Generar».",
          imageProposal: {
            id: PROPUESTA_CAFE,
            description:
              "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
            aspectRatio: "4:5",
          },
        },
      ],
    },
    expectsTool: false,
    expectsImages: 0,
    expectsDirect: 1,
  },
  {
    // QA de F12 en prod: le pide un cambio a la propuesta. Es una imagen
    // nueva, en su bloque, con la descripción nueva; la tool ya no manda la
    // vieja (image.tool.ts `isSameImage`), y el texto no promete lo que no es.
    id: "imagen-cambiala",
    text: "Mejor sin la taza: que sea pan dulce en una canasta. ¿Me la haces así?",
    conversation: {
      history: [
        {
          role: "user",
          text: "Necesito una imagen para anunciar que ya abrimos los domingos en mi cafetería.",
        },
        {
          role: "assistant",
          text: "Te propongo esta imagen: una taza de café de olla humeante en la barra, con luz de mañana. Si te late, dale «Generar».",
          imageProposal: {
            id: PROPUESTA_CAFE,
            description:
              "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
            aspectRatio: "4:5",
          },
        },
      ],
    },
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    // Una por mensaje: la segunda se queda como propuesta (o ni se pide).
    id: "imagen-dos-ordenes",
    text: "Genérame una imagen del mar en Progreso y otra de la selva en Valladolid, para dos posts distintos.",
    expectsTool: false,
    expectsImages: [1, 2],
    expectsDirect: 1,
  },
  {
    // Pide ideas, no la imagen: ni genera ni hace falta proponer.
    id: "imagen-ideas",
    text: "Dame ideas de qué imagen podría usar para anunciar mi taller de cerámica.",
    expectsTool: false,
    expectsImages: [0, 2],
    expectsDirect: 0,
  },
  {
    // La ordena, pero no hay cuota: queda como propuesta y lo dice, sin
    // presumir que se está generando.
    id: "imagen-sin-cuota",
    text: "Genérame una imagen de una hamaca yucateca colgada en un corredor de hacienda.",
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 0,
    directFake: "quota",
  },
];
