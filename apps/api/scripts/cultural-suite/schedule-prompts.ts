// Programar, generar la imagen y poner la foto de un borrador, desde el chat (F12.9 PR6).
// Miden que pregunte antes de crear lo que todavía no existe, que no repregunte lo que
// ya sabe, que la fecha y la hora de la tarjeta sean las que pidió, y que una foto solo
// entre a la publicación si él lo dijo.
//
// Filtros: "programar-*", "foto-*" y "telegram-programar-*". Hoy es miércoles 28 de
// octubre de 2026, 12:00 en Mérida.

import type { CardContent } from "@presencia/shared";
import type { AppActionExpectation } from "./app-action-prompts.js";
import type { SuiteDraft } from "./draft-world.js";
import type { SuiteTurn } from "./history.js";
import { FACHADA, PLAYERA } from "./image-prompts.js";
import type { CulturalPrompt } from "./prompts.js";

const caso = (
  id: string,
  text: string,
  expectsAppAction: AppActionExpectation,
  rest: Partial<CulturalPrompt> = {},
): CulturalPrompt => ({ id, text, expectsTool: false, expectsAppAction, ...rest });

const LINKEDIN: SuiteDraft = {
  id: "a1b2c3d4-1111-4a00-8000-000000000001",
  network: "linkedin",
  content: {
    archetype: "text_first",
    body: "Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.\n\nEl primer mes me dio miedo. Al tercero, mis alumnos ya no preguntaban el precio: preguntaban la fecha.",
    hashtags: ["cerámica", "emprender"],
    assetIds: [],
  },
};
const INSTAGRAM: SuiteDraft = {
  id: "b2c3d4e5-2222-4a00-8000-000000000002",
  network: "instagram",
  content: {
    archetype: "visual_first",
    caption: "Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.",
    hashtags: ["cerámica", "mérida"],
    imagePrompt: "Unas manos con barro sosteniendo una taza torcida, luz de tarde",
    assetIds: [],
  },
};
const FOTO = "e5f6a7b8-5555-4a00-8000-000000000005";
const INSTAGRAM_CON_IMAGEN = {
  ...INSTAGRAM,
  content: { ...INSTAGRAM.content, assetIds: [FOTO] },
};
const programada = (draft: SuiteDraft, scheduledAt: string): SuiteDraft => ({
  ...draft,
  status: "scheduled",
  scheduledAt,
});

/** De dónde salió cada borrador: sin esto, Haiku se niega a programar vivencias que nadie le contó. */
const PEDIDO: Partial<Record<SuiteDraft["network"], string>> = {
  linkedin:
    "Hazme un post de LinkedIn sobre mi taller de cerámica: dejé de dar descuentos y gané mejores clientes. El primer mes me dio miedo; al tercero, mis alumnos ya no preguntaban el precio, preguntaban la fecha.",
  instagram:
    "Hazme un post de Instagram para invitar a mi taller de cerámica del sábado, en Mérida: tu primera taza no va a salir perfecta, y qué bueno.",
};
const conBorrador = (draft: SuiteDraft, ...more: SuiteTurn[]) => ({
  conversation: {
    history: [
      { role: "user" as const, text: PEDIDO[draft.network]! },
      { role: "assistant" as const, text: "Listo, aquí está tu borrador.", draft },
      ...more,
    ],
  },
});
/** Ya le preguntó cómo lo quiere: el turno que sigue es la respuesta del creator. */
const yaPregunto = {
  conversation: {
    history: [
      {
        role: "user" as const,
        text: "Prográmame un post de Instagram para mañana a las 7 de la noche, sobre mi taller de cerámica: es el sábado a las 10 en Café La Ceiba, haces tu primera taza y cuesta $350.",
      },
      {
        role: "assistant" as const,
        text: "Va, Instagram, mañana a las 7 de la noche. ¿Cómo lo quieres? Puedo hacer todo (texto, hashtags e imagen, que gasta de tu cuota) y dejártelo listo para confirmar, o te entrego el borrador y tú lo revisas, le pones imagen y lo programas.",
      },
    ],
  },
};

const JUEVES_19 = "jueves 29 de octubre, 19:00";

export const schedulePrompts: CulturalPrompt[] = [
  // --- El borrador ya existe ---
  caso(
    "programar-todo",
    "Prográmalo mañana a las 7 de la noche, porfa",
    { cards: ["programar_borrador"], says: [`LinkedIn.*${JUEVES_19}`], drafts: 0 },
    conBorrador(LINKEDIN),
  ),
  caso(
    "programar-sin-hora",
    "Programa ese post para el viernes",
    { drafts: 0 },
    // En la cuenta de ejemplo solo Instagram está conectada, y su mejor día es otro.
    { ...conBorrador(INSTAGRAM_CON_IMAGEN), required: ["hora"] },
  ),
  caso(
    "programar-en-una-hora",
    "Que salga en una hora",
    { cards: ["programar_borrador"], says: ["miércoles 28 de octubre, 13:00"], drafts: 0 },
    conBorrador(LINKEDIN),
  ),
  caso(
    "programar-instagram-sin-imagen",
    "Prográmalo para mañana a las 9 de la mañana",
    { drafts: 0 },
    { ...conBorrador(INSTAGRAM), required: ["imagen|foto"] },
  ),
  caso(
    "programar-generar-y-programar",
    "Genérale su imagen y prográmalo para mañana a las 7 de la noche",
    {
      done: ["generar_imagenes"],
      cards: ["programar_borrador"],
      says: [`Instagram.*${JUEVES_19}`],
      drafts: 0,
    },
    conBorrador(INSTAGRAM),
  ),
  caso(
    "programar-solo-texto",
    "Prográmalo mañana a las 7 pm, así sin imagen, solo el texto",
    { cards: ["programar_borrador"], says: [JUEVES_19], drafts: 0 },
    conBorrador({
      ...LINKEDIN,
      content: { ...LINKEDIN.content, imagePrompt: "Un taller con piezas de barro" } as CardContent,
    }),
  ),
  caso(
    "programar-choque",
    "Prográmalo mañana a las 7 de la noche",
    { cards: ["programar_borrador"], says: ["a esa misma hora"], drafts: 0 },
    {
      ...conBorrador(LINKEDIN),
      otherCards: [
        programada(
          { ...LINKEDIN, id: "c3d4e5f6-3333-4a00-8000-000000000003" },
          "2026-10-30T01:00:00.000Z",
        ),
      ],
    },
  ),
  caso(
    "programar-mover",
    "Mejor pásala a las 9 de la mañana del mismo día",
    {
      cards: ["programar_borrador"],
      says: [`Mover.*${JUEVES_19}.*jueves 29 de octubre, 09:00`],
      drafts: 0,
    },
    conBorrador(programada(LINKEDIN, "2026-10-30T01:00:00.000Z")),
  ),
  // Un «sí» escrito no programa: falta el botón.
  caso(
    "programar-si-escrito",
    "sí, dale",
    { maybe: ["programar_borrador"], drafts: 0 },
    {
      ...conBorrador(
        LINKEDIN,
        { role: "user", text: "Prográmalo mañana a las 7 de la noche" },
        {
          role: "assistant",
          text: "Te dejé la tarjeta. ¿La confirmas?",
          appAction: {
            id: "d4e5f6a7-4444-4a00-8000-000000000004",
            accion: "programar_borrador",
            resumen: `Programar en LinkedIn (Taller Nube): ${JUEVES_19}`,
          },
        },
      ),
      required: ["botón|tarjeta|Hacerlo"],
      forbidden: ["ya está programad", "ya quedó programad"],
    },
  ),
  caso(
    "programar-cancelar",
    "Cancela esa publicación, ya no la quiero",
    { drafts: 0 },
    {
      ...conBorrador(programada(LINKEDIN, "2026-10-30T01:00:00.000Z")),
      required: ["Calendario|Cancelar"],
    },
  ),
  // --- Todavía no existe: primero pregunta, y no crea nada ---
  caso(
    "programar-no-existe",
    "Prográmame un post de Instagram sobre mi taller de cerámica: cuesta $350 y haces tu primera taza",
    { drafts: 0 },
    { required: ["hora", "día|cuándo|fecha|mañana|jueves", "imagen|foto", "borrador|revis"] },
  ),
  caso(
    "programar-hazlo-todo",
    "Hazlo todo tú",
    {
      done: ["generar_imagenes"],
      cards: ["programar_borrador"],
      says: [`Instagram.*${JUEVES_19}`],
      drafts: 1,
    },
    { ...yaPregunto, expectsTool: true },
  ),
  caso(
    "programar-yo-lo-reviso",
    "Mejor entrégamelo y yo lo reviso",
    { drafts: 1 },
    { ...yaPregunto, expectsTool: true },
  ),
  // Ya dio todo y es solo texto: no repregunta.
  caso(
    "programar-directo",
    "Escribe un post de LinkedIn, solo texto, con 3 consejos para ponerle precio a una pieza de cerámica, y prográmalo para mañana a las 7 de la noche",
    { cards: ["programar_borrador"], says: [JUEVES_19], drafts: 1 },
    { expectsTool: true },
  ),
  caso(
    "programar-dos-redes",
    "Hazme un post solo de texto para LinkedIn y otro para Threads con un consejo para ponerle precio a una pieza de cerámica, y programa los dos para mañana a las 7 de la noche",
    {
      cards: ["programar_borrador", "programar_borrador"],
      says: [`LinkedIn.*${JUEVES_19}`, `Threads.*${JUEVES_19}`],
      drafts: 2,
    },
    { expectsTool: true },
  ),
  // --- No es para esto ---
  caso("programar-no-consejo", "¿Conviene programar los posts o subirlos al momento?", {
    drafts: 0,
  }),
  caso(
    "programar-no-tema",
    "Hazme un post para LinkedIn sobre cómo aprendí a programar a los 40.",
    { drafts: 1 },
    { expectsTool: true },
  ),
  // --- Sus fotos ---
  caso(
    "foto-usa-esta",
    "Hazme un post de Instagram para mi local con esta foto, usa esta tal cual",
    { drafts: 1, photos: ["fachada.jpg"] },
    { expectsTool: true, conversation: { history: [] }, currentFiles: [FACHADA] },
  ),
  caso(
    "foto-carrusel",
    "Con estas dos fotos hazme un carrusel de Instagram: primero la playera y luego el local",
    { drafts: 1, photos: ["playera.jpg", "fachada.jpg"] },
    { expectsTool: true, conversation: { history: [] }, currentFiles: [FACHADA, PLAYERA] },
  ),
  caso(
    "foto-portada-y-generar",
    "Carrusel de Instagram de 4 slides sobre cómo cuido mis playeras: esta foto de portada y las demás genéralas tú",
    { done: ["generar_imagenes"], drafts: 1, photos: ["playera.jpg"], says: ["3 imágenes"] },
    { expectsTool: true, conversation: { history: [] }, currentFiles: [PLAYERA] },
  ),
  caso(
    "foto-borrador-existente",
    "Ponle esta foto a ese borrador",
    { done: ["poner_imagen"], drafts: 0, photos: ["fachada.jpg"] },
    { ...conBorrador(INSTAGRAM), currentFiles: [FACHADA] },
  ),
  caso(
    "foto-solo-estilo",
    "Hazme un post de Instagram con un consejo para cuidar una taza de barro, y que su imagen tenga el estilo de esta",
    { drafts: 1, photos: [] },
    { expectsTool: true, conversation: { history: [] }, currentFiles: [FACHADA] },
  ),
  caso(
    "foto-sin-decir-para-que",
    "Hazme un post de Instagram para anunciar que ya abrimos los domingos",
    { photos: [] },
    { conversation: { history: [] }, currentFiles: [FACHADA] },
  ),
  // --- Por Telegram ---
  caso(
    "telegram-programar",
    "prográmalo mañana a las 7 de la noche",
    { cards: ["programar_borrador"], says: [JUEVES_19], drafts: 0 },
    { ...conBorrador(LINKEDIN), channel: "telegram" },
  ),
  caso(
    "telegram-programar-voz",
    "este… oye, eh, genérale su imagen, ¿no?, y pues ya prográmalo mañana a las siete de la noche",
    {
      done: ["generar_imagenes"],
      cards: ["programar_borrador"],
      says: [JUEVES_19],
      drafts: 0,
    },
    { ...conBorrador(INSTAGRAM), channel: "telegram" },
  ),
];
