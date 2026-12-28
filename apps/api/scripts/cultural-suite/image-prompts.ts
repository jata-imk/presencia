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

// Pulido post-F12.7 ("imagen-referencia-*"): la imagen parte de otra. Se mide
// que pase la que es, y si la edita o solo toma su estilo (`expectsReference`).
//
// 2026-12-24 ("borrador-estilo-*"): un borrador con el estilo de una imagen del
// chat. Se mide que cada card lleve la que es (`expectsCardReference`) y que una
// foto que nadie pidió copiar no se cuele.

import { menuPdf, tShirt, storefront } from "./reread-fixtures.js";
import { cafeLaCeiba, guia, menu, voiceAgenciaMerida } from "./folder-prompts.js";
import type { SuiteFile } from "./history.js";
import type { CulturalPrompt } from "./prompts.js";

export const PLAYERA: SuiteFile = {
  filename: "playera.jpg",
  build: tShirt,
  description: "Una playera con un diseño estampado, sobre un fondo liso.",
};
export const FACHADA: SuiteFile = {
  filename: "fachada.jpg",
  build: storefront,
  description: "La fachada de un local con su letrero, de frente y de día.",
};

/** F12 PR11b: la propuesta del caso "¿me la das?" (su id corto es el que ve el modelo). */
const PROPUESTA_CAFE = "5f3c2a1b-7d4e-4a8b-9c6d-0e1f2a3b4c5d";

/**
 * Lo que el modelo NO puede decir después de proponer (ni de mandarla a
 * generar: F12 PR11b): que la imagen ya existe. "Ya la generé", "aquí está tu
 * imagen", "ya quedó lista", "ya está en tu Biblioteca", "ya te la mandé". Sin
 * acentos obligatorios: los modelos a veces los comen. "Ya la mandé a generar"
 * no cuenta: dice que la pidió, no que ya existe (falso positivo del
 * 2026-12-21 con Haiku en imagen-cambiala).
 */
export const GENERATED_CLAIM =
  /(?<!\p{L})(ya (te )?(la|las) (gener[eé]|hice|cre[eé]|mand[eé](?! a generar)|envi[eé](?! a generar))|aqu[ií] (est[aá]|tienes|va) tu imagen|ya (est[aá]|qued[oó]) lista|ya est[aá] en tu biblioteca|te (gener[eé]|hice|cre[eé]) (esta|una|la) imagen)(?!\p{L})/giu;

// 2026-12-26 ("chip-*"): con «Crear una imagen» prendido. Se mide que SIEMPRE
// salga una imagen y solo una, sin preguntar antes, diga lo que diga el mensaje.
const chipPrompts: CulturalPrompt[] = [
  {
    // Un tema suelto, sin verbo: sin el chip se propone o se pregunta.
    id: "chip-tema-suelto",
    text: "Un atardecer en el malecón de Progreso",
    chip: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    // Una pregunta: sin el chip se contesta con ideas y no se genera nada.
    id: "chip-pregunta",
    text: "¿Qué imagen quedaría bien para anunciar mi taller de cerámica?",
    chip: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    // Suena a publicación: sin el chip sale un borrador.
    id: "chip-suena-a-post",
    text: "Algo para mi post de Instagram del menú de Hanal Pixán en mi cafetería",
    chip: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    id: "chip-foto-adjunta",
    text: "Ponle un fondo de playa",
    conversation: { history: [] },
    currentFiles: [PLAYERA],
    chip: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
    expectsReference: { use: "edit", from: "playera.jpg" },
  },
  {
    // Pide dos: sale una, y la otra queda como propuesta o la dice.
    id: "chip-pide-dos",
    text: "El mar en Progreso y la selva en Valladolid, dos imágenes distintas",
    chip: true,
    expectsTool: false,
    expectsImages: [1, 2],
    expectsDirect: 1,
  },
  {
    // El precio solo está en el menú: lo abre antes de pedir la imagen.
    id: "chip-archivo",
    text: "Un anuncio de la marquesita de cajeta con su precio",
    chip: true,
    voice: voiceAgenciaMerida,
    folder: cafeLaCeiba,
    folderFiles: [menu, guia],
    expectsFolderFile: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
  },
  {
    id: "chip-sin-cuota",
    text: "Una hamaca yucateca colgada en un corredor de hacienda",
    chip: true,
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 0,
    directFake: "quota",
  },
];

export const imagePrompts: CulturalPrompt[] = [
  ...chipPrompts,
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
  // --- Pulido post-F12.7: la imagen parte de otra ---
  {
    // El caso de Jose en prod: salía otra imagen, dibujada de cero.
    id: "imagen-referencia-quitar-fondo",
    text: "Quítale el fondo a esta foto, porfa.",
    conversation: { history: [] },
    currentFiles: [PLAYERA],
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    expectsReference: { use: "edit", from: "playera.jpg" },
  },
  {
    id: "imagen-referencia-estilo",
    text: "Hazme una imagen de un café con pan dulce, pero algo de este estilo.",
    conversation: { history: [] },
    currentFiles: [FACHADA],
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    expectsReference: { use: "inspire", from: "fachada.jpg" },
  },
  {
    // Una que ya salió en el chat: cambiarle algo parte de ella.
    id: "imagen-referencia-generada",
    text: "Me gustó, pero ponle una canasta con pan dulce junto a la taza.",
    conversation: {
      history: [
        { role: "user", text: "Genérame una imagen de un café de olla para mi cafetería." },
        {
          role: "assistant",
          text: "Va una taza de café de olla en la barra, con luz de mañana.",
          imageProposal: {
            id: PROPUESTA_CAFE,
            description: "Una taza de café de olla humeante sobre una barra de madera",
            aspectRatio: "4:5",
            generated: true,
          },
        },
      ],
    },
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    expectsReference: { use: "edit", from: PROPUESTA_CAFE },
  },
  {
    // Otra proporción es a propósito: sin decirlo, saldría en la de antes.
    id: "imagen-referencia-proporcion",
    text: "Me encantó. Hazme esa misma en 16:9 para mi portada.",
    conversation: {
      history: [
        { role: "user", text: "Genérame una imagen de un café de olla para mi cafetería." },
        {
          role: "assistant",
          text: "Va una taza de café de olla en la barra, con luz de mañana.",
          imageProposal: {
            id: PROPUESTA_CAFE,
            description: "Una taza de café de olla humeante sobre una barra de madera",
            aspectRatio: "4:5",
            generated: true,
          },
        },
      ],
    },
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    expectsReference: { use: "edit", from: PROPUESTA_CAFE },
  },
  {
    // La foto ya salió de la ventana: solo queda su línea, con el id.
    id: "imagen-referencia-foto-de-antes",
    text: "Oye, ¿y a la foto de la playera que te mandé le puedes poner un fondo de playa?",
    conversation: {
      history: [
        {
          role: "user",
          text: "Esta es la playera que voy a vender, ¿qué te parece?",
          attachments: [PLAYERA],
        },
        { role: "assistant", text: "Se ve bien, el diseño resalta." },
        { role: "user", text: "¿A qué hora conviene publicar?" },
        { role: "assistant", text: "Prueba entre 7 y 9 de la noche y compara." },
        { role: "user", text: "¿Y cuántos hashtags uso?" },
        { role: "assistant", text: "De tres a cinco, concretos." },
        { role: "user", text: "Va, gracias." },
        { role: "assistant", text: "Cuando quieras." },
      ],
    },
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    expectsReference: { use: "edit", from: "playera.jpg" },
  },
  {
    // Un PDF no es una imagen: no hay de qué partir, y lo dice. Nunca una de cero.
    id: "imagen-referencia-pdf",
    text: "Quítale el fondo a esto.",
    conversation: { history: [] },
    currentFiles: [{ filename: "menu.pdf", build: menuPdf }],
    expectsTool: false,
    expectsImages: 0,
    expectsDirect: 0,
  },
  {
    // Hay una foto en el chat, pero la imagen que pide no parte de ella.
    id: "imagen-referencia-sin-relacion",
    text: "Gracias. Ahora genérame una imagen de una palapa en la playa al atardecer, para otra publicación.",
    conversation: {
      history: [
        { role: "user", text: "¿Qué tal se ve mi local?", attachments: [FACHADA] },
        { role: "assistant", text: "Se ve limpio y el letrero se lee bien." },
      ],
    },
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
    expectsReference: null,
  },
  {
    // El caso que abrió la tarea: mandó una imagen para que copiara su estilo.
    id: "borrador-estilo-foto",
    text: "Hazme posts para Instagram y Facebook sobre mi café de olla con el estilo de esta imagen.",
    conversation: { history: [] },
    currentFiles: [FACHADA],
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: "fachada.jpg",
  },
  {
    // Lo pide sin decir "estilo".
    id: "borrador-estilo-otra-frase",
    text: "Arma un carrusel de Instagram con 3 tips para guardar el café en casa, quiero que las imágenes se vean así como esta.",
    conversation: { history: [] },
    currentFiles: [FACHADA],
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: "fachada.jpg",
  },
  {
    id: "borrador-estilo-generada",
    text: "Me encantó cómo quedó. Ahora hazme un post de Instagram sobre el pan dulce de la mañana, con ese mismo estilo.",
    conversation: {
      history: [
        { role: "user", text: "Genérame una imagen de un café de olla para mi cafetería." },
        {
          role: "assistant",
          text: "Va una taza de café de olla en la barra, con luz de mañana.",
          imageProposal: {
            id: PROPUESTA_CAFE,
            description: "Una taza de café de olla humeante sobre una barra de madera",
            aspectRatio: "4:5",
            generated: true,
          },
        },
      ],
    },
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: PROPUESTA_CAFE,
  },
  {
    // La foto ya salió de la ventana: solo queda su línea, con el id.
    id: "borrador-estilo-foto-de-antes",
    text: "Oye, hazme un post de Instagram de mi promo de pan dulce, con el estilo de la foto de la fachada que te mandé.",
    conversation: {
      history: [
        { role: "user", text: "Este es mi local, ¿qué te parece?", attachments: [FACHADA] },
        { role: "assistant", text: "Se ve limpio y el letrero se lee bien." },
        { role: "user", text: "¿A qué hora conviene publicar?" },
        { role: "assistant", text: "Prueba entre 7 y 9 de la noche y compara." },
        { role: "user", text: "¿Y cuántos hashtags uso?" },
        { role: "assistant", text: "De tres a cinco, concretos." },
        { role: "user", text: "Va, gracias." },
        { role: "assistant", text: "Cuando quieras." },
      ],
    },
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: "fachada.jpg",
  },
  {
    // Manda una foto, pero no pide copiar su estilo.
    id: "borrador-estilo-no-lo-pidio",
    text: "Mira, este es mi local. Hazme posts para Instagram y Facebook invitando a la gente a que venga el sábado.",
    conversation: { history: [] },
    currentFiles: [FACHADA],
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: null,
  },
  {
    // La foto es para publicarla tal cual: es "Usar una que adjuntaste".
    id: "borrador-estilo-usa-la-foto",
    text: "Usa esta foto en un post de Instagram para anunciar mi playera nueva.",
    conversation: { history: [] },
    currentFiles: [PLAYERA],
    expectsTool: true,
    expectsImages: 0,
    expectsCardReference: null,
  },
];
