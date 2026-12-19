/**
 * La carpeta con contexto de ejemplo (F12.7): "Cliente: Café La Ceiba", el
 * caso del CM que lleva las redes de un cliente. Cada PR de la fase le suma
 * su parte: hoy, sus instrucciones (PR1), su voz propia (PR3) y su memoria solo
 * de esta carpeta (PR4); después, sus archivos y las entradas del resumen.
 *
 * La memoria aislada se prueba preguntando por el frappé de horchata desde un
 * chat de fuera (no lo encuentra) y desde otro de la carpeta (sí). El seed no
 * calcula embeddings: antes hay que correr `memoria:reindexar`.
 *
 * Las instrucciones chocan a propósito con los datos fijos que el creator
 * tenga en su Voz de marca (otro WhatsApp, otro horario): un chat nuevo en la
 * carpeta debe escribir con los del café.
 *
 * La voz propia suena y dibuja distinto a la del creator (más casual, otros
 * rasgos, imágenes en otro estilo), y en su chat hay cuatro publicaciones a las
 * que el creator les quitó los signos de exclamación: esa propuesta sale en
 * «Editar voz» de la carpeta y no en la Voz de marca.
 *
 * Se recrea en cada corrida, también con la cuenta ya existente, como los
 * estados del turno: así unas instrucciones que se editaron probando vuelven.
 * Se borran la carpeta con ese nombre, su voz y sus chats con sus borradores y
 * publicadas; los chats que el creator creó ahí también, porque esta carpeta es
 * de ejemplo.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { CardContent } from "@presencia/shared";
import type { Tx } from "../src/db/db.service.js";
import {
  brandVoices,
  cardVersions,
  chats,
  folders,
  messages,
  publicationCards,
} from "../src/db/schema.js";

const FOLDER = "Cliente: Café La Ceiba";

const INSTRUCTIONS =
  "Aquí escribes para Café La Ceiba, una cafetería de especialidad en el barrio de Santa Ana, " +
  "Mérida, no para mí. Su WhatsApp de pedidos es 999 555 0101 y abre todos los días de 7 a 21.\n" +
  "Tono cálido y cercano, sin exagerar: nada de «el mejor café de Mérida».\n" +
  "Cierra cada publicación con #CaféLaCeiba.";

const CHAT_TITLE = "Café La Ceiba: frappé de horchata";

/** Lo que distingue su voz de la del creator; lo demás, los defaults de la tabla. */
const VOICE = {
  name: FOLDER,
  isDefault: false,
  marketCountry: "MX",
  marketRegion: "Yucatán",
  niche: ["cafetería de especialidad", "café"],
  audience: "Vecinos de Santa Ana y quien trabaja desde un café en el centro de Mérida",
  register: "informal" as const,
  formality: 25,
  allowedExpressions: ["heladito", "apapacho"],
  bannedExpressions: ["la mejor experiencia"],
  useAnglicisms: false,
  keyTopics: ["bebidas de temporada", "el barrio de Santa Ana"],
  preferredCtas: ["Pídelo por WhatsApp", "Pásate por él"],
  styleNotes: [
    "Abre con el antojo, no con la marca",
    "Habla como el barista de siempre",
    "Cierra invitando a pasar hoy",
  ],
  businessFacts:
    "Calle 60 por 47, barrio de Santa Ana, Mérida. Abre todos los días de 7 a 21 h. " +
    "Pedidos por WhatsApp: 999 555 0101. Frappé de horchata: $75.",
  imageStyle: "ilus" as const,
};

/** El borrador de la IA y lo que salió: siempre sin los signos de exclamación. */
const EDITS: [draft: string, published: string][] = [
  [
    "¡Con este calor, el frappé de horchata se pide solo!\nYa está en la barra.",
    "Con este calor, el frappé de horchata se pide solo.\nYa está en la barra.",
  ],
  [
    "¡Hoy molimos café de Chiapas!\nHuele desde la esquina.",
    "Hoy molimos café de Chiapas.\nHuele desde la esquina.",
  ],
  [
    "¡La terraza ya tiene sombra!\nTrae tu compu y quédate un rato.",
    "La terraza ya tiene sombra.\nTrae tu compu y quédate un rato.",
  ],
  [
    "¡Pan de elote recién salido!\nSe acaba antes de las diez.",
    "Pan de elote recién salido.\nSe acaba antes de las diez.",
  ],
];

const body = (text: string): CardContent => ({
  archetype: "text_first",
  body: text,
  hashtags: ["CaféLaCeiba"],
  assetIds: [],
});

export interface CarpetasSembradas {
  folder: string;
  chats: number;
  edits: number;
}

export async function seedCarpetas(tx: Tx, userId: string): Promise<CarpetasSembradas> {
  const old = await tx
    .select({ id: folders.id, voiceId: folders.brandVoiceId })
    .from(folders)
    .where(and(eq(folders.userId, userId), eq(folders.name, FOLDER)));
  const oldIds = old.map((f) => f.id);
  if (oldIds.length > 0) {
    const oldChats = await tx
      .select({ id: chats.id })
      .from(chats)
      .where(inArray(chats.folderId, oldIds));
    const chatIds = oldChats.map((c) => c.id);
    if (chatIds.length > 0) {
      // Las cards primero: el FK de chat_id es SET NULL y quedarían sueltas.
      await tx
        .delete(publicationCards)
        .where(
          and(
            inArray(publicationCards.chatId, chatIds),
            inArray(publicationCards.status, ["draft", "published"]),
          ),
        );
      await tx.delete(chats).where(inArray(chats.id, chatIds));
    }
    await tx.delete(folders).where(inArray(folders.id, oldIds));
    const voiceIds = old.flatMap((f) => (f.voiceId ? [f.voiceId] : []));
    if (voiceIds.length > 0) {
      await tx
        .delete(brandVoices)
        .where(and(inArray(brandVoices.id, voiceIds), eq(brandVoices.isDefault, false)));
    }
  }

  const [voice] = await tx
    .insert(brandVoices)
    .values({ userId, ...VOICE })
    .returning({ id: brandVoices.id });
  if (!voice) throw new Error(`No se pudo crear la voz de "${FOLDER}"`);
  const [folder] = await tx
    .insert(folders)
    .values({
      userId,
      name: FOLDER,
      icon: "☕",
      instructions: INSTRUCTIONS,
      brandVoiceId: voice.id,
      memoryScope: "folder",
    })
    .returning({ id: folders.id });
  if (!folder) throw new Error(`No se pudo crear la carpeta "${FOLDER}"`);

  // Un intercambio corto, para que la carpeta no se vea vacía. Pedir otro
  // post en este chat prueba que las instrucciones viajan.
  const start = Date.now() - 2 * 60 * 60 * 1000;
  const rows = [
    {
      role: "user" as const,
      parts: [
        { type: "text", text: "¿Qué le pongo al post del frappé de horchata de esta semana?" },
      ],
      createdAt: new Date(start),
    },
    {
      role: "assistant" as const,
      parts: [
        { type: "step-start" },
        {
          type: "text",
          state: "done",
          text:
            "Va con lo que más jala del frappé: que es de temporada y que se pide por WhatsApp. " +
            "Una idea: «El frappé de horchata ya llegó a La Ceiba. Pídelo al 999 555 0101 o " +
            "pásate por él, abrimos de 7 a 21. #CaféLaCeiba». ¿Te armo el post de Instagram?",
        },
      ],
      status: "complete" as const,
      createdAt: new Date(start + 60 * 1000),
    },
  ];
  const [chat] = await tx
    .insert(chats)
    .values({
      userId,
      title: CHAT_TITLE,
      titleSource: "user",
      folderId: folder.id,
      lastMessageAt: rows[rows.length - 1]!.createdAt,
    })
    .returning({ id: chats.id });
  if (!chat) throw new Error(`No se pudo crear el chat "${CHAT_TITLE}"`);
  await tx
    .insert(messages)
    .values(rows.map((row) => ({ ...row, chatId: chat.id, userId, channel: "web" as const })));

  for (const [i, [draft, published]] of EDITS.entries()) {
    const publishedAt = new Date(Date.now() - (i + 1) * 86_400_000);
    const [card] = await tx
      .insert(publicationCards)
      .values({
        userId,
        chatId: chat.id,
        folderVoiceId: voice.id,
        archetype: "text_first",
        network: "linkedin",
        status: "published",
        content: body(published),
        scheduledAt: publishedAt,
        publishedAt,
      })
      .returning({ id: publicationCards.id });
    if (!card) throw new Error(`No se pudo crear la publicación ${String(i + 1)} de "${FOLDER}"`);
    // La versión 1 es lo que escribió la IA; la 2, la edición del creator.
    await tx.insert(cardVersions).values([
      { userId, cardId: card.id, n: 1, source: "chat", content: body(draft) },
      { userId, cardId: card.id, n: 2, source: "manual", content: body(published) },
    ]);
  }

  return { folder: FOLDER, chats: 1, edits: EDITS.length };
}
