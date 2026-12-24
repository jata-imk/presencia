import { eq, inArray, sql } from "drizzle-orm";
import type { CardContent, CarouselSlide } from "@presencia/shared";
import type { AssetStorage } from "../src/assets/asset-storage.js";
import type { DbService } from "../src/db/db.service.js";
import { assets, chats, imageGenerations, messages, publicationCards } from "../src/db/schema.js";
import { solidPng } from "../src/images/fake-image.provider.js";

// Imágenes en las cards (2026-12-23): borradores que ya dicen qué imagen
// llevan y todavía no la tienen. Sale de lo que Jose vio en prod: un carrusel
// de Facebook sin generar decía «Sin imagen: se publicará solo el texto»,
// aunque traía tres prompts y la API no deja programar un carrusel a medias.
//
// - un carrusel de Facebook de 3 slides, sin ninguna imagen;
// - un carrusel de Instagram con la portada generada y 2 slides sin imagen;
// - una imagen suelta de Facebook con su prompt, sin generar;
// - un post de LinkedIn con prompt de imagen, sin generar;
// - una de Facebook sin prompt ni imagen (solo texto, el aviso de siempre).
//
// Se recrea en cada corrida, como los demás chats de ejemplo.

type Tx = Parameters<Parameters<DbService["runWithTenant"]>[1]>[0];

const TITULO = "Imágenes en las cards: ejemplos";
const SEED = "imagenes-cards";

const PROMPTS = [
  "Una terminal abierta en una laptop sobre un escritorio de madera, con una taza de café al lado.",
  "Un diagrama de flujo dibujado a mano en una libreta: commit, hook, revisión.",
  "Una mano tachando una lista de errores en un post-it amarillo pegado al monitor.",
];

const slides = (assetIds: (string | undefined)[] = []): CarouselSlide[] =>
  PROMPTS.map((imagePrompt, i) => ({
    id: crypto.randomUUID(),
    imagePrompt,
    ...(assetIds[i] ? { assetId: assetIds[i] } : {}),
  }));

export interface ImagenesCardsSembradas {
  cards: number;
}

export async function seedImagenesCards(
  tx: Tx,
  userId: string,
  storage: AssetStorage,
): Promise<ImagenesCardsSembradas> {
  // Lo de la corrida anterior: las cards antes que el chat, y las
  // generaciones antes que sus imágenes (su FK es SET NULL).
  const previos = await tx.select({ id: chats.id }).from(chats).where(eq(chats.title, TITULO));
  const chatIds = previos.map((chat) => chat.id);
  if (chatIds.length > 0) {
    await tx.delete(publicationCards).where(inArray(publicationCards.chatId, chatIds));
    await tx.delete(chats).where(inArray(chats.id, chatIds));
  }
  await tx.delete(imageGenerations).where(
    sql`${imageGenerations.assetId} in (
      select ${assets.id} from ${assets} where ${assets.metadata} ->> 'seed' = ${SEED}
    )`,
  );
  const viejas = await tx
    .delete(assets)
    .where(sql`${assets.metadata} ->> 'seed' = ${SEED}`)
    .returning({ storageKey: assets.storageKey });
  await Promise.allSettled(viejas.map((row) => storage.delete(row.storageKey)));

  const [chat] = await tx
    .insert(chats)
    .values({ userId, title: TITULO, lastMessageAt: new Date() })
    .returning({ id: chats.id });
  if (!chat) throw new Error("No se pudo crear el chat de imágenes en las cards");

  // La portada del carrusel de Instagram, ya generada.
  const portadaId = crypto.randomUUID();
  const data = solidPng(1080, 1350, [56, 92, 140]);
  const storageKey = `${userId}/${portadaId}.png`;
  await storage.put(storageKey, data, "image/png");

  const caption =
    "Los Git Hooks te ahorran el «ups, se me olvidó correr los tests». Te cuento cómo los uso.";
  const visual = (content: Partial<CardContent & { archetype: "visual_first" }>): CardContent => ({
    archetype: "visual_first",
    caption,
    hashtags: ["git", "devtools"],
    assetIds: [],
    ...content,
  });

  const fbSlides = slides();
  const igSlides = slides([portadaId]);
  const cards = await tx
    .insert(publicationCards)
    .values([
      {
        userId,
        chatId: chat.id,
        archetype: "visual_first",
        network: "facebook",
        status: "draft",
        content: visual({ imagePrompt: PROMPTS[0], slides: fbSlides }),
      },
      {
        userId,
        chatId: chat.id,
        archetype: "visual_first",
        network: "instagram",
        status: "draft",
        content: visual({ imagePrompt: PROMPTS[0], slides: igSlides, assetIds: [portadaId] }),
      },
      {
        userId,
        chatId: chat.id,
        archetype: "visual_first",
        network: "facebook",
        status: "draft",
        content: visual({ imagePrompt: PROMPTS[0] }),
      },
      {
        userId,
        chatId: chat.id,
        archetype: "text_first",
        network: "linkedin",
        status: "draft",
        content: {
          archetype: "text_first",
          body: "Escribí sobre Git Hooks: cómo dejé de subir código sin probar. El enlace, en los comentarios.",
          hashtags: ["git"],
          imagePrompt: PROMPTS[1],
          assetIds: [],
        },
      },
      {
        userId,
        chatId: chat.id,
        archetype: "visual_first",
        network: "facebook",
        status: "draft",
        content: visual({}),
      },
    ])
    .returning({
      id: publicationCards.id,
      network: publicationCards.network,
      status: publicationCards.status,
      archetype: publicationCards.archetype,
      content: publicationCards.content,
    });
  const instagram = cards[1];
  if (!instagram) throw new Error("No se pudieron crear las cards de imágenes");

  await tx.insert(assets).values({
    id: portadaId,
    userId,
    cardId: instagram.id,
    chatId: chat.id,
    storageKey,
    mimeType: "image/png",
    sizeBytes: data.byteLength,
    source: "generated",
    metadata: { width: 1080, height: 1350, seed: SEED },
  });
  await tx.insert(imageGenerations).values({
    userId,
    cardId: instagram.id,
    batchId: crypto.randomUUID(),
    kind: "generate",
    providerSlot: "1",
    provider: "fake",
    model: "seed",
    prompt: `Qué se ve: ${PROMPTS[0]!}`,
    description: PROMPTS[0]!,
    origin: "card",
    aspectRatio: "4:5",
    slideId: igSlides[0]!.id,
    status: "succeeded",
    assetId: portadaId,
    settledAt: new Date(),
  });

  // La conversación, con el part real de cada tool de borrador: así el chat
  // muestra las cards y el panel las abre como en una respuesta de verdad.
  const pedidoEn = new Date(Date.now() - 5 * 60_000);
  await tx.insert(messages).values([
    {
      chatId: chat.id,
      userId,
      role: "user" as const,
      parts: [
        {
          type: "text",
          text: "Hazme posts para promocionar mi artículo sobre Git Hooks, con carrusel donde se pueda.",
        },
      ],
      createdAt: pedidoEn,
    },
    {
      chatId: chat.id,
      userId,
      role: "assistant" as const,
      parts: [
        ...cards.map((card, i) => ({
          type: `tool-${card.archetype === "text_first" ? "crear_borrador_texto" : "crear_borrador_visual"}`,
          toolCallId: `seed-imagenes-cards-${String(i)}`,
          state: "output-available",
          input: { network: card.network },
          output: {
            cardId: card.id,
            network: card.network,
            status: card.status,
            content: card.content,
          },
        })),
        {
          type: "text",
          text: "Te dejé cinco borradores. Los carruseles tienen tres láminas; genera las imágenes desde cada borrador.",
        },
      ],
      createdAt: new Date(pedidoEn.getTime() + 30_000),
    },
  ]);

  return { cards: cards.length };
}
