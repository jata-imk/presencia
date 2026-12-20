/**
 * La carpeta con contexto de ejemplo (F12.7): "Cliente: Café La Ceiba", el
 * caso del CM que lleva las redes de un cliente. Cada PR de la fase le suma
 * su parte: hoy, sus instrucciones (PR1), su voz propia (PR3), su memoria solo
 * de esta carpeta (PR4), sus archivos (PR5) y su Resumen de memoria (PR6).
 *
 * La memoria aislada se prueba preguntando por el frappé de horchata desde un
 * chat de fuera (no lo encuentra) y desde otro de la carpeta (sí). El seed no
 * calcula embeddings: antes hay que correr `memoria:reindexar`.
 *
 * Los archivos son un menú (.md), una guía de marca (PDF de tres páginas con
 * texto) y una imagen de Biblioteca. El menú trae un dato que no está en
 * ningún otro lado, el precio de la marquesita de cajeta ($68), y la guía otro
 * en su página 3 (la palabra que la marca nunca usa, «gourmet»): preguntarlos en
 * un chat de la carpeta prueba que el asistente abre el archivo, y en uno de
 * fuera, que no lo alcanza. Sus descripciones ya vienen escritas y dicen qué
 * hay, no los datos, como las que escribe el modelo.
 *
 * El Resumen de memoria trae las dos capas: lo del creator (lo ven todos sus
 * chats) y lo de la carpeta (solo los suyos), cada una con una entrada escrita
 * por él, y entre las dos una reemplazada y una quitada para el historial. El
 * dato que solo está ahí es que la dueña se llama Rosa: se prueba preguntándolo
 * en un chat nuevo de la carpeta y en uno de fuera.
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
import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { CardContent } from "@presencia/shared";
import type { AssetStorage } from "../src/assets/asset-storage.js";
import { processAttachment } from "../src/attachments/attachment-content.js";
import type { Tx } from "../src/db/db.service.js";
import {
  assets,
  brandVoices,
  cardVersions,
  chats,
  folderFiles,
  folders,
  memoryEntries,
  messages,
  publicationCards,
} from "../src/db/schema.js";
import { solidPng } from "../src/images/fake-image.provider.js";
import { pdfWithPages } from "../src/test-support/pdf.js";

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

const MENU = `# Menú de Café La Ceiba

## Calientes
- Americano: $42
- Latte: $58
- Chocolate de metate: $62

## Fríos
- Cold brew: $60
- Frappé de horchata: $75

## Para acompañar
- Pan de elote: $48
- Marquesita de cajeta (solo sábados): $68
- Sándwich de cochinita: $95

Leche de avena sin costo extra. Alérgenos: el pan de elote lleva lácteos y huevo.
`;

/** Sin acentos: el PDF de prueba escribe con una fuente que no los trae. */
const GUIA = [
  "Guia de marca de Cafe La Ceiba. Verde hoja para fondos, crema para textos.",
  "Fotos con luz natural, manos en la escena y la barra de madera al fondo.",
  "Palabras de la marca: barrio, tostado, sobremesa. Palabra que nunca usamos: gourmet.",
];

interface SeedEntry {
  section: string;
  text: string;
  source?: "creator";
  /** Hace cuántos días se anotó. */
  days: number;
  /** Lo que decía antes: queda en el historial como reemplazada. */
  before?: string;
  removed?: true;
}

/** Lo que se sabe del creator, en cualquier chat. */
const CREATOR_MEMORY: SeedEntry[] = [
  {
    section: "Panorama",
    text: "Vive en Mérida y hace contenido de productividad para creators y freelancers",
    days: 40,
  },
  {
    section: "Panorama",
    text: "Publica tres veces por semana",
    before: "Publica dos veces por semana",
    days: 12,
  },
  { section: "Panorama", text: "Prefiere grabar los martes temprano", source: "creator", days: 20 },
  {
    section: "Curso de automatización",
    text: "Lanza un curso en línea de automatización en febrero de 2027",
    days: 9,
  },
  { section: "Personal", text: "Su gata se llama Canela y a veces sale en sus videos", days: 15 },
  { section: "Personal", text: "Está a dieta", days: 8, removed: true },
];

/** Lo que se aprendió en la carpeta: no sale de ella. */
const FOLDER_MEMORY: SeedEntry[] = [
  { section: "Café La Ceiba", text: "La dueña se llama Rosa y aprueba cada publicación", days: 6 },
  {
    section: "Café La Ceiba",
    text: "Hasta marzo de 2027 empuja el frappé de horchata",
    before: "Esta temporada empuja el cold brew",
    days: 3,
  },
  {
    section: "Café La Ceiba",
    text: "No quiere memes ni bromas sobre el precio",
    source: "creator",
    days: 5,
  },
];

/** Lo que distingue a la imagen de este seed en Biblioteca, para recrearla. */
const IMAGE_SEED = "carpetas";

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
  files: number;
  memory: number;
}

/** Una capa del Resumen de memoria. `chatId` es de qué chat salió, si se sabe. */
async function seedMemoria(
  tx: Tx,
  userId: string,
  folderId: string | null,
  chatId: string | null,
  entries: SeedEntry[],
): Promise<number> {
  const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
  for (const { section, text, source, days, before, removed } of entries) {
    const base = { userId, folderId, section, sourceChatId: source ? null : chatId };
    const [row] = await tx
      .insert(memoryEntries)
      .values({
        ...base,
        text,
        source: source ?? "inferred",
        createdAt: daysAgo(days),
        notedAt: daysAgo(days),
        ...(removed ? { status: "removed" as const, endedAt: daysAgo(1) } : {}),
      })
      .returning({ id: memoryEntries.id });
    if (!row) throw new Error(`No se pudo crear la entrada "${text}"`);
    if (before) {
      await tx.insert(memoryEntries).values({
        ...base,
        text: before,
        source: "inferred",
        status: "superseded",
        createdAt: daysAgo(days + 30),
        notedAt: daysAgo(days + 30),
        endedAt: daysAgo(days),
        replacedBy: row.id,
      });
    }
  }
  return entries.filter((entry) => !entry.removed).length;
}

/** Los archivos de la carpeta, ya descritos. Los bytes primero, la fila después. */
async function seedArchivos(
  tx: Tx,
  userId: string,
  folderId: string,
  storage: AssetStorage,
): Promise<number> {
  const documentos = [
    {
      filename: "menu-la-ceiba.md",
      data: new TextEncoder().encode(MENU),
      description:
        "Menú de Café La Ceiba con los precios de bebidas calientes, frías y lo que hay para " +
        "acompañar, los días de lo que no sale diario y los alérgenos.",
    },
    {
      filename: "guia-de-marca.pdf",
      data: pdfWithPages(GUIA),
      description:
        "Guía de marca de Café La Ceiba: colores, cómo son sus fotos, y las palabras que la " +
        "marca usa y la que no usa.",
    },
  ];
  // Un segundo entre cada uno: en la misma transacción, now() es el mismo para
  // todos y la lista saldría en el orden de sus ids.
  const start = Date.now();
  for (const [i, { filename, data, description }] of documentos.entries()) {
    const file = await processAttachment(data, filename);
    const id = randomUUID();
    const storageKey = `${userId}/carpetas/${id}.${file.extension}`;
    await storage.put(storageKey, file.data, file.mimeType);
    await tx.insert(folderFiles).values({
      id,
      userId,
      folderId,
      kind: file.kind,
      filename,
      mimeType: file.mimeType,
      sizeBytes: file.data.byteLength,
      storageKey,
      pages: file.pages,
      scanned: file.scanned,
      extractedText: file.extractedText,
      truncated: file.truncated,
      description,
      describedAt: new Date(),
      createdAt: new Date(start + i * 1000),
    });
  }

  const data = solidPng(320, 240, [96, 139, 110]);
  const assetId = randomUUID();
  const storageKey = `${userId}/${assetId}.png`;
  await storage.put(storageKey, data, "image/png");
  await tx.insert(assets).values({
    id: assetId,
    userId,
    storageKey,
    mimeType: "image/png",
    sizeBytes: data.byteLength,
    source: "uploaded",
    metadata: {
      width: 320,
      height: 240,
      originalName: "barra-la-ceiba.png",
      alt: "Un rectángulo verde liso (imagen de ejemplo).",
      seed: IMAGE_SEED,
    },
  });
  await tx.insert(folderFiles).values({
    userId,
    folderId,
    assetId,
    kind: "image",
    filename: "barra-la-ceiba.png",
    mimeType: "image/png",
    sizeBytes: data.byteLength,
    description: "Imagen de ejemplo: un rectángulo verde liso, sin texto.",
    describedAt: new Date(),
    createdAt: new Date(start + documentos.length * 1000),
  });
  return documentos.length + 1;
}

/** Borra los bytes de lo que se recrea. Nunca lanza: uno que falte no es error. */
async function borrarBytes(storage: AssetStorage, keys: (string | null)[]): Promise<void> {
  await Promise.allSettled(keys.flatMap((key) => (key ? [storage.delete(key)] : [])));
}

export async function seedCarpetas(
  tx: Tx,
  userId: string,
  storage: AssetStorage,
): Promise<CarpetasSembradas> {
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
    const documentos = await tx
      .select({ key: folderFiles.storageKey })
      .from(folderFiles)
      .where(and(inArray(folderFiles.folderId, oldIds), isNotNull(folderFiles.storageKey)));
    // Antes que la carpeta: el FK es SET NULL y pasarían a la capa del creator.
    await tx.delete(memoryEntries).where(inArray(memoryEntries.folderId, oldIds));
    await tx.delete(folders).where(inArray(folders.id, oldIds));
    await borrarBytes(
      storage,
      documentos.map((d) => d.key),
    );
    const voiceIds = old.flatMap((f) => (f.voiceId ? [f.voiceId] : []));
    if (voiceIds.length > 0) {
      await tx
        .delete(brandVoices)
        .where(and(inArray(brandVoices.id, voiceIds), eq(brandVoices.isDefault, false)));
    }
  }

  // Las del creator por su texto: lo que el job anotó probando se queda.
  await tx.delete(memoryEntries).where(
    and(
      eq(memoryEntries.userId, userId),
      inArray(
        memoryEntries.text,
        CREATOR_MEMORY.flatMap((entry) => [entry.text, ...(entry.before ? [entry.before] : [])]),
      ),
    ),
  );

  // La imagen del seed, esté o no en la carpeta (se pudo quitar probando).
  const imagenes = await tx
    .delete(assets)
    .where(and(eq(assets.userId, userId), sql`${assets.metadata} ->> 'seed' = ${IMAGE_SEED}`))
    .returning({ key: assets.storageKey });
  await borrarBytes(
    storage,
    imagenes.map((i) => i.key),
  );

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

  const files = await seedArchivos(tx, userId, folder.id, storage);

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

  const memory =
    (await seedMemoria(tx, userId, null, null, CREATOR_MEMORY)) +
    (await seedMemoria(tx, userId, folder.id, chat.id, FOLDER_MEMORY));

  return { folder: FOLDER, chats: 1, edits: EDITS.length, files, memory };
}
