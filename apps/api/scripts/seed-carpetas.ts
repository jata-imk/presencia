/**
 * La carpeta con contexto de ejemplo (F12.7): "Cliente: Café La Ceiba", el
 * caso del CM que lleva las redes de un cliente. Cada PR de la fase le suma
 * su parte: hoy, sus instrucciones (PR1); después, su voz propia, sus archivos,
 * la memoria aislada y las entradas del resumen.
 *
 * Las instrucciones chocan a propósito con los datos fijos que el creator
 * tenga en su Voz de marca (otro WhatsApp, otro horario): un chat nuevo en la
 * carpeta debe escribir con los del café.
 *
 * Se recrea en cada corrida, también con la cuenta ya existente, como los
 * estados del turno: así unas instrucciones que se editaron probando vuelven.
 * Se borran la carpeta con ese nombre y sus chats con sus borradores; los
 * chats que el creator creó ahí también, porque esta carpeta es de ejemplo.
 */
import { and, eq, inArray } from "drizzle-orm";
import type { Tx } from "../src/db/db.service.js";
import { chats, folders, messages, publicationCards } from "../src/db/schema.js";

const FOLDER = "Cliente: Café La Ceiba";

const INSTRUCTIONS =
  "Aquí escribes para Café La Ceiba, una cafetería de especialidad en el barrio de Santa Ana, " +
  "Mérida, no para mí. Su WhatsApp de pedidos es 999 555 0101 y abre todos los días de 7 a 21.\n" +
  "Tono cálido y cercano, sin exagerar: nada de «el mejor café de Mérida».\n" +
  "Cierra cada publicación con #CaféLaCeiba.";

const CHAT_TITLE = "Café La Ceiba: frappé de horchata";

export interface CarpetasSembradas {
  folder: string;
  chats: number;
}

export async function seedCarpetas(tx: Tx, userId: string): Promise<CarpetasSembradas> {
  const old = await tx
    .select({ id: folders.id })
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
      // Los borradores primero: el FK de chat_id es SET NULL y quedarían sueltos.
      await tx
        .delete(publicationCards)
        .where(
          and(inArray(publicationCards.chatId, chatIds), eq(publicationCards.status, "draft")),
        );
      await tx.delete(chats).where(inArray(chats.id, chatIds));
    }
    await tx.delete(folders).where(inArray(folders.id, oldIds));
  }

  const [folder] = await tx
    .insert(folders)
    .values({ userId, name: FOLDER, icon: "☕", instructions: INSTRUCTIONS })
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

  return { folder: FOLDER, chats: 1 };
}
