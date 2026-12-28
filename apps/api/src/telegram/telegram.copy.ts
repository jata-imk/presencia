// Lo que el bot dice (F11, ADR-030). Español mexicano, tuteo (regla dura #1).
// Los comandos van en inglés por convención (decisión de Jose, 2026-11-02);
// lo que el creator lee, siempre en español.

import {
  ATTACHMENT_TEXT_EXTENSIONS,
  MAX_VOICE_SECONDS,
  TELEGRAM_LINK_TTL_MINUTES,
} from "@presencia/shared";

const MAX_VOICE_MINUTES = MAX_VOICE_SECONDS / 60;

/** Los comandos del menú de Telegram (`setMyCommands`), con su descripción. */
export const TELEGRAM_COMMANDS = [
  { command: "start", description: "Empezar o conectar tu cuenta de Presencia" },
  { command: "help", description: "Qué puedo hacer por ti aquí" },
  { command: "new", description: "Empezar un chat nuevo (si tu Telegram no tiene temas)" },
  { command: "disconnect", description: "Desconectar este Telegram de tu cuenta" },
] as const;

const settings = (webUrl: string) => `${webUrl}/configuracion/canales`;

/**
 * Lo que entra por aquí (F11 PR5), con las extensiones de texto de
 * `packages/shared`: si se agrega una, el bot la anuncia sola. Las imágenes
 * mandadas como archivo también entran ("imágenes").
 */
const FORMATS = (() => {
  const ext = [...ATTACHMENT_TEXT_EXTENSIONS];
  const list = ext.length > 1 ? `${ext.slice(0, -1).join(", ")} y ${ext.at(-1)!}` : ext.join("");
  return `fotos e imágenes, PDF o archivos ${list}`;
})();

export const copy = {
  notLinked: (webUrl: string) =>
    "Hola, soy Presencia. Para trabajar conmigo desde aquí, conecta tu cuenta en " +
    `Configuración → Canales conectados:\n${settings(webUrl)}`,
  linked:
    "¡Listo! Tu cuenta de Presencia quedó conectada. Cada tema de este chat es un chat de " +
    "Presencia: lo que hablemos aquí también lo ves en la web.",
  alreadyLinked:
    "Este Telegram ya está conectado a tu cuenta de Presencia. Escribe /help para ver qué puedo hacer.",
  invalid: (webUrl: string) =>
    `Ese enlace ya no sirve. Genera uno nuevo en Configuración → Canales conectados:\n${settings(webUrl)}`,
  expired: (webUrl: string) =>
    `Ese enlace ya venció (dura ${String(TELEGRAM_LINK_TTL_MINUTES)} minutos). Genera uno nuevo en Configuración → Canales ` +
    `conectados:\n${settings(webUrl)}`,
  taken:
    "Este Telegram ya está conectado a otra cuenta de Presencia. Escribe /disconnect para " +
    "desconectarlo y vuelve a abrir el enlace.",
  help:
    "Puedo ayudarte a crear contenido desde aquí, igual que en la web. Mándame texto, " +
    `notas de voz y audios de hasta ${String(MAX_VOICE_MINUTES)} minutos, y ${FORMATS} (sueltos o en álbum).\n\n` +
    "Cada tema de este chat es un chat de Presencia: abre uno nuevo para empezar otra idea.\n\n" +
    "Si tu Telegram no muestra temas, todo va al mismo chat: escribe /new para empezar otro.\n\n" +
    "/help — esta ayuda\n/new — empezar un chat nuevo\n/disconnect — desconectar este Telegram de tu cuenta",
  disconnected:
    "Listo, desconecté este Telegram de tu cuenta. Tus chats siguen en Presencia. Para volver " +
    "a conectarte, genera un enlace en Configuración → Canales conectados.",
  notLinkedToDisconnect: "Este Telegram no está conectado a ninguna cuenta de Presencia.",
  unlinkedFromWeb:
    "Desconectaste este Telegram desde Presencia. Tus chats siguen en la web. Si fue un error, " +
    "vuelve a conectarte en Configuración → Canales conectados.",
  // --- Los adjuntos (F11 PR5) ---
  unsupported: `Eso todavía no lo leo por aquí. Mándame texto, notas de voz, ${FORMATS}.`,
  readingFiles: "Leyendo tus archivos…",
  /**
   * Un archivo que no entró: el resto del mensaje sigue. Sin nombre (un video
   * del carrete), lo que es, sin comillas: "No pude leer un video".
   */
  skipped: (filename: string | null, label: string | null, reason: string) =>
    `No pude leer ${filename ? `«${filename}»` : (label ?? "un archivo")}: ${reason}`,
  unsupportedFile: `por aquí entran ${FORMATS}.`,
  heicAsFile: "es una foto HEIC mandada como archivo. Mándala como foto y la leo.",
  fileTooBig: "pesa más de 20 MB y Telegram no me deja bajarlo. Súbelo desde la web.",
  fileFailed: "algo falló al bajarlo. Vuelve a mandarlo.",
  tooMuchToRead:
    "Esos archivos son demasiado largos para leerlos juntos. Mándamelos en mensajes separados.",
  stoppedBeforeStart: "Lo detuviste antes de que empezara. Mándamelo otra vez cuando quieras.",
  // --- Las notas de voz (F11 PR6) ---
  listening: "Escuchando tu nota…",
  /** El eco de lo que se transcribió, en un bloque plegable (HTML ya escapado). */
  heard: (escapedText: string) => `<blockquote expandable>🎤 Escuché: ${escapedText}</blockquote>`,
  voiceTooLong:
    `Tu nota dura más de ${String(MAX_VOICE_MINUTES)} minutos y no la puedo escuchar completa. ` +
    "Mándamela en partes más cortas.",
  voiceEmpty: "No alcancé a oír nada en tu nota. ¿Me la mandas otra vez?",
  voiceFailed: "No pude escuchar tu nota. ¿Me la mandas otra vez?",
  voiceTooBig:
    "Tu audio pesa más de 20 MB y Telegram no me deja bajarlo. Mándamelo más corto o como nota de voz.",
  audioInAlbum: "los audios mándamelos de uno en uno, fuera del álbum.",
  // --- La conversación (F11 PR4) ---
  newChat: "Listo: lo que escribas ahora empieza un chat nuevo.",
  newInTopic:
    "Aquí cada tema es un chat. Para empezar otro, abre un tema nuevo (o escribe fuera de los temas).",
  queueFull: "Voy con tus mensajes anteriores. Espera a que termine y me cuentas lo siguiente.",
  noQuota: (webUrl: string) =>
    `Se acabó tu cuota de este periodo, así que no puedo responder. Revisa tu plan:\n${webUrl}/configuracion/plan`,
  busy: "Estoy terminando otra respuesta en este chat. Escríbeme en cuanto acabe.",
  turnFailed: "Algo salió mal generando la respuesta. Inténtalo de nuevo.",
  cantRetry: "Esa respuesta ya no se puede reintentar: el chat siguió después.",
  chatGone: "Ese chat ya no existe en Presencia. Escribe algo para empezar uno nuevo.",
  thinking: "Pensando…",
  stoppedNote: "Detuviste la respuesta.",
  emptyReply: "No me salió una respuesta. Inténtalo de nuevo.",
  retryButton: "Reintentar",
  openButton: "Abrir en Presencia",
  openInWeb: (url: string) => `Ábrelo en Presencia: ${url}`,
  sourcesTitle: "Fuentes",
  /** F12.7 PR7b: el mismo texto que el paso de la web (turn-steps.ts). */
  memoryUpdated: (text: string) => `Actualicé tu memoria: ${text}`,
  // --- "Continuar en Telegram" desde la web (F11 PR7b) ---
  /** El primer mensaje del tema que el bot abre para un chat de la web. */
  continued: (title: string) =>
    `Seguimos con «${title}». Escríbeme aquí y retomo donde nos quedamos.`,
  /** El chat ya tenía tema: el aviso va ahí, y el tema sube. */
  continuedHere: (title: string) => `Seguimos aquí con «${title}».`,
  cardTitle: (red: string) => `Borrador para ${red}`,
  // --- Un cambio en la app (F12.9 PR2): las mismas palabras que la tarjeta de la web ---
  actionYes: "Hacerlo",
  actionNo: "No",
  actionAlways: "Hacerlo y no volver a preguntar",
  actionDone: (result: string) => `✓ ${result}`,
  actionDeclined: (title: string) =>
    `No se hizo: ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
  actionFailed: "No se pudo hacer el cambio.",
  actionUnknown:
    "Se cortó a la mitad y no sé si el cambio quedó. Revísalo antes de pedirlo otra vez.",
  /** También es el globo de un segundo toque. */
  actionRunning: "Ya se está haciendo…",
  /** Globos: el chat se borró, y una falla nuestra. */
  actionGone: "Ese cambio ya no existe en Presencia.",
  actionRequestFailed: "No pude hacerlo. Inténtalo en un momento.",
  // --- La imagen propuesta (F12 PR11a-2b; diseño 2.4 de rd-telegram.jsx) ---
  imageProposalIntro: "Te propongo esta imagen:",
  /** Pulido post-F12.7: las mismas palabras que el bloque de la web. */
  imageProposalEdit: "A partir de tu imagen",
  imageProposalInspire: "Inspirada en tu imagen",
  imageProposalRatio: (ratio: string) => `Proporción: ${ratio}`,
  // --- Generar y entregar la imagen aquí (F12 PR11b; el diseño no lo trae) ---
  /** El caption de la foto, antes de la descripción. */
  imageReady: "Tu imagen está lista y ya está en tu Biblioteca.",
  /** Lista, pero la foto no salió (pesa de más, o Telegram la rechazó). */
  imageReadyNoPhoto: "Tu imagen está lista y ya está en tu Biblioteca, pero no pude mandarla aquí.",
  imageFailed: "No se pudo generar tu imagen. No se te cobró.",
  imageBlocked:
    "El generador no quiso crear esta imagen. Suele pasar con personajes conocidos, personas reales o contenido sensible. No se te cobró. Pídeme otra sin eso.",
  imageNoQuota: (webUrl: string) =>
    `Se acabó tu cuota de este periodo, así que no puedo generar la imagen. Revisa tu plan:\n${webUrl}/configuracion/plan`,
  /** Avisos del botón "Generar" (salen como globo de Telegram, no como mensaje). */
  imageStarted: "Generando tu imagen…",
  imageAlreadyGenerating: "Esa imagen ya se está generando.",
  imageAlreadyReady: "Esa imagen ya está lista.",
  imageGone: "Esa propuesta ya no existe en Presencia.",
  // --- La imagen de un borrador que se pidió aquí (F12.9 PR6) ---
  draftImageReady: (network: string, count: number) =>
    count === 1
      ? `La imagen de tu borrador de ${network} está lista, y ya quedó puesta.`
      : `Las ${String(count)} imágenes de tu borrador de ${network} están listas, y ya quedaron puestas.`,
  draftImagesMissing: (count: number) =>
    count === 1
      ? "Una no se pudo generar, y no se te cobró."
      : `${String(count)} no se pudieron generar, y no se te cobraron.`,
  draftImageNoPhoto: (network: string) =>
    `La imagen de tu borrador de ${network} está lista, pero no pude mandarla aquí.`,
  draftImageFailed: (network: string) =>
    `No se pudo generar la imagen de tu borrador de ${network}. No se te cobró.`,
  draftImageBlocked: (network: string) =>
    `El generador no quiso crear la imagen de tu borrador de ${network}. Suele pasar con personajes conocidos, personas reales o contenido sensible. No se te cobró.`,
  imageRequestFailed: "No pude pedir tu imagen. Inténtalo en un momento.",
};
