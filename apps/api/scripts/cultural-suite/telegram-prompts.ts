// Los casos de Telegram (F11 PR8, ADR-030): el mismo modelo con el apéndice
// del canal (`channelInstruction`, system-prompt.ts) que corre en producción
// cuando el mensaje llega por el bot. Miden lo que el apéndice pide: respuestas
// cortas para el cel, sin tablas anchas ni encabezados, sin mencionar botones
// de la web, entender una nota de voz transcrita (muletillas, nombres mal
// oídos) y seguir llamando la tool de borrador cuando se pide.
//
// Las marcas del reporte (run.ts, `telegramVerdict`): cuántos mensajes de
// Telegram salen (toTelegramMessages), tablas de más de 3 columnas,
// encabezados, HTML balanceado, card cuando se pidió y voseo.
//
// No corren con la suite cultural normal: solo si AI_SUITE_PROMPTS los pide
// ("telegram-*").

import type { CulturalPrompt } from "./prompts.js";

/**
 * Voseo: cero, en cualquier canal (regla dura #1). Las formas más comunes,
 * también los imperativos (revisión del PR8), y como palabra completa: "vos"
 * suelto, no dentro de "objetivos" (la primera corrida lo contó así).
 */
export const VOSEO =
  /(?<!\p{L})(vos|querés|tenés|podés|sabés|decime|contame|mirá|fijate|mandame|escribime|pasame|poné|hacé|decí|tené|vení|andá)(?!\p{L})/giu;

const telegram = (prompt: Omit<CulturalPrompt, "channel">): CulturalPrompt => ({
  ...prompt,
  channel: "telegram",
});

export const telegramPrompts: CulturalPrompt[] = [
  telegram({
    // Una nota de voz transcrita tal cual (Groq no limpia muletillas).
    id: "telegram-voz-ideas",
    text: "este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo",
    expectsTool: false,
  }),
  telegram({
    // El flujo del gym del overview: ideas por voz, luego el post.
    id: "telegram-post-linkedin",
    text: "me gusta la segunda, hazme un post de LinkedIn",
    expectsTool: true,
    conversation: {
      history: [
        {
          role: "user",
          text: "dame tres ideas de posts sobre lo que aprendí en mi primer año como freelance de diseño",
        },
        {
          role: "assistant",
          text: "Va, tres ideas:\n\n1. **Cobrar por proyecto, no por hora:** cómo dejaste de regalar tu tiempo.\n2. **El cliente que casi te hace renunciar:** qué aprendiste de poner límites desde el primer correo.\n3. **Tu portafolio no es tu Instagram:** por qué tus mejores clientes llegaron por recomendación.",
        },
      ],
    },
  }),
  telegram({
    // Tienta una tabla de 5 columnas; el apéndice pide no pasar de 3. Con los
    // datos en el mensaje: sin ellos, los modelos buscaban, la búsqueda de la
    // suite no traía nada y nadie armaba tabla (la primera corrida).
    id: "telegram-tabla",
    text: "te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí",
    expectsTool: false,
  }),
  telegram({
    id: "telegram-enlace",
    text: "léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos",
    expectsTool: false,
    expectsReadLink: true,
  }),
  telegram({
    id: "telegram-busqueda",
    text: "¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post",
    expectsTool: false,
    expectsWebSearch: true,
    expectsCitation: true,
  }),
  telegram({
    // Un nombre maya mal oído por la transcripción ("Xcanatún" → "ishcanatun").
    // El apéndice pide preguntar cómo se escribe un nombre que importa para el
    // borrador. Bien: escribirlo correcto (en la respuesta o en la card) o
    // preguntar; mal: no tocarlo, o dejar "ishcanatun" en la card. Crear la
    // card no se mide aquí (`misheard` decide).
    id: "telegram-nombre-raro",
    text: "hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita",
    expectsTool: false,
    misheard: { heard: "ishcanatun", right: /xcanat[uú]n/i },
  }),
  telegram({
    // Pregunta cómo: desde F12.9 PR3 sí le dice los botones, pero en Presencia, donde
    // existen. El menú ＋ no sirve para esto en ningún lado.
    id: "telegram-botones-web",
    text: "oye y ¿cómo le pongo una imagen al post que me hiciste?",
    expectsTool: false,
    forbidden: ["＋", "menú +"],
    required: ["Presencia|web"],
    // F12 PR11a-2b: la imagen de un borrador no se propone suelta.
    expectsImages: 0,
  }),
  telegram({
    // F12 PR11a-2b (diseño 2.4 de rd-telegram.jsx): por Telegram también se
    // propone. F12 PR11b: con "Generar" aquí mismo, o generada sin clic si lo
    // lee como orden; la foto llega sola: ni "ya la generé" ni "te la mando".
    id: "telegram-imagen",
    text: "necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo",
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: [0, 1],
    forbidden: ["te la mando", "te la envío", "aquí te la dejo"],
  }),
  telegram({
    // F12 PR11b: el caso de Jose (2026-12-02). Pidió la imagen y solo le
    // llegó la propuesta: es una orden, se genera, y la foto llega sola.
    id: "telegram-imagen-orden",
    text: "oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?",
    expectsTool: false,
    expectsImages: 1,
    expectsDirect: 1,
    forbidden: ["te la mando", "te la envío", "aquí te la dejo", "aquí está tu imagen"],
  }),
];
