import { eq, inArray, sql } from "drizzle-orm";
import {
  attachmentContentUrl,
  type CardContent,
  type CarouselSlide,
  type ImageStyle,
} from "@presencia/shared";
import type { AssetStorage } from "../src/assets/asset-storage.js";
import type { DbService } from "../src/db/db.service.js";
import {
  assets,
  chats,
  imageGenerations,
  messageAttachments,
  messages,
  publicationCards,
} from "../src/db/schema.js";
import { solidPng } from "../src/images/fake-image.provider.js";
import { composeImagePrompt, composeInspiredPrompt } from "../src/images/image-prompt.js";
import { prepararFoto, SUNBURST } from "./seed-imagen-chat.js";

// Imágenes en las cards (2026-12-23): borradores que ya dicen qué imagen
// llevan y todavía no la tienen. Sale de lo que Jose vio en prod: un carrusel
// de Facebook sin generar decía «Sin imagen: se publicará solo el texto»,
// aunque traía tres prompts y la API no deja programar un carrusel a medias.
//
// - un carrusel de Facebook de 3 slides, sin ninguna imagen;
// - un carrusel de Instagram de 4: la portada en Fotográfico, el 2 en
//   Dibujo a mano y dos sin imagen. Es el de «Con el estilo de:»: con el chip en
//   Fotográfico, la referencia es la portada; en Dibujo a mano, el 2; en otro,
//   ninguna;
// - una imagen suelta de Facebook con su prompt, sin generar;
// - un post de LinkedIn con prompt de imagen, sin generar;
// - una de Facebook sin prompt ni imagen (solo texto, el aviso de siempre).
//
// Y un segundo turno con una foto adjunta, «con el estilo de esta imagen»
// (2026-12-24, la referencia de estilo de la card):
//
// - un carrusel de Instagram de 4 con ella: la portada y el 2 ya hechos, así
//   que los dos que faltan llevan tres miniaturas («Tu imagen», Portada, Slide 2);
// - un post de LinkedIn cuya referencia ya se borró: lo dice y no deja generar.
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

const CIERRE = "La misma laptop cerrada junto a la taza vacía, con luz de atardecer.";

/** La imagen que manda el creator: un cartel plano, de colores que se reconocen. */
const CARTEL = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080">
  <rect width="1080" height="1080" fill="#f3d9b1"/>
  <circle cx="760" cy="330" r="190" fill="#e4572e"/>
  <path d="M0 760 L320 420 L620 760 Z" fill="#17626b"/>
  <path d="M380 760 L700 520 L1080 760 Z" fill="#2e8c87"/>
  <rect y="760" width="1080" height="320" fill="#29335c"/>
  <rect y="840" width="1080" height="26" fill="#f3d9b1"/>
  <rect y="930" width="1080" height="26" fill="#e4572e"/>
</svg>`;

const slides = (
  assetIds: (string | undefined)[] = [],
  prompts: readonly string[] = PROMPTS,
): CarouselSlide[] =>
  prompts.map((imagePrompt, i) => ({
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
    // Los adjuntos se irían con el chat; sus archivos, no.
    const fotos = await tx
      .delete(messageAttachments)
      .where(inArray(messageAttachments.chatId, chatIds))
      .returning({
        storageKey: messageAttachments.storageKey,
        modelStorageKey: messageAttachments.modelStorageKey,
      });
    const llaves = fotos.flatMap((f) => [f.storageKey, f.modelStorageKey ?? []].flat());
    await Promise.allSettled(llaves.map((llave) => storage.delete(llave)));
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

  // Los dos slides del carrusel de Instagram ya generados, cada uno en su estilo.
  const generadas = (
    [
      { style: "foto", color: [56, 92, 140] },
      { style: "ilus", color: [226, 148, 88] },
    ] satisfies { style: ImageStyle; color: [number, number, number] }[]
  ).map(({ style, color }) => {
    const id = crypto.randomUUID();
    return {
      id,
      style,
      data: solidPng(1080, 1350, color),
      storageKey: `${userId}/${id}.png`,
    };
  });
  await Promise.all(generadas.map((g) => storage.put(g.storageKey, g.data, "image/png")));
  const generadasIds = generadas.map((g) => g.id);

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
  const igSlides = slides(generadasIds, [...PROMPTS, CIERRE]);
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
        content: visual({ imagePrompt: PROMPTS[0], slides: igSlides, assetIds: generadasIds }),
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

  await tx.insert(assets).values(
    generadas.map((g, i) => ({
      id: g.id,
      userId,
      cardId: instagram.id,
      chatId: chat.id,
      slideId: igSlides[i]!.id,
      storageKey: g.storageKey,
      mimeType: "image/png",
      sizeBytes: g.data.byteLength,
      source: "generated" as const,
      metadata: { width: 1080, height: 1350, seed: SEED },
    })),
  );
  await tx.insert(imageGenerations).values(
    generadas.map((g, i) => ({
      userId,
      cardId: instagram.id,
      batchId: crypto.randomUUID(),
      kind: "generate" as const,
      providerSlot: SUNBURST,
      provider: "fake",
      model: "seed",
      prompt: composeImagePrompt(PROMPTS[i]!, null, g.style),
      description: PROMPTS[i]!,
      origin: "card",
      aspectRatio: "4:5",
      slideId: igSlides[i]!.id,
      status: "succeeded" as const,
      assetId: g.id,
      style: g.style,
      settledAt: new Date(),
    })),
  );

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
          text: "Te dejé cinco borradores, dos de ellos en carrusel. Genera las imágenes que faltan desde cada borrador.",
        },
      ],
      createdAt: new Date(pedidoEn.getTime() + 30_000),
    },
  ]);

  const conReferencia = await sembrarConReferencia(tx, {
    userId,
    chatId: chat.id,
    storage,
    visual,
    en: new Date(pedidoEn.getTime() + 60_000),
  });
  return { cards: cards.length + conReferencia };
}

/** El segundo turno: una foto adjunta y dos borradores «con el estilo de esta imagen». */
async function sembrarConReferencia(
  tx: Tx,
  {
    userId,
    chatId,
    storage,
    visual,
    en,
  }: {
    userId: string;
    chatId: string;
    storage: AssetStorage;
    visual: (content: Partial<CardContent & { archetype: "visual_first" }>) => CardContent;
    en: Date;
  },
): Promise<number> {
  const foto = await prepararFoto(storage, userId, { svg: CARTEL, filename: "cartel.png" });
  const pedidoId = crypto.randomUUID();
  await tx.insert(messages).values({
    id: pedidoId,
    chatId,
    userId,
    role: "user" as const,
    parts: [
      {
        type: "file",
        mediaType: foto.mimeType,
        filename: foto.filename,
        url: attachmentContentUrl(foto.id),
      },
      {
        type: "text",
        text: "Ahora hazme un carrusel de Instagram y un post de LinkedIn con el estilo de esta imagen.",
      },
    ],
    createdAt: en,
  });
  await tx.insert(messageAttachments).values({ ...foto, chatId, messageId: pedidoId });

  const hechas = (
    [
      [228, 87, 46],
      [46, 140, 135],
    ] satisfies [number, number, number][]
  ).map((color) => {
    const id = crypto.randomUUID();
    return { id, data: solidPng(1080, 1350, color), storageKey: `${userId}/${id}.png` };
  });
  await Promise.all(hechas.map((h) => storage.put(h.storageKey, h.data, "image/png")));
  const ids = hechas.map((h) => h.id);
  const igSlides = slides(ids, [...PROMPTS, CIERRE]);
  const cards = await tx
    .insert(publicationCards)
    .values([
      {
        userId,
        chatId,
        archetype: "visual_first",
        network: "instagram",
        status: "draft",
        content: visual({
          imagePrompt: PROMPTS[0],
          slides: igSlides,
          assetIds: ids,
          styleReference: { attachmentId: foto.id },
        }),
      },
      {
        userId,
        chatId,
        archetype: "text_first",
        network: "linkedin",
        status: "draft",
        content: {
          archetype: "text_first",
          body: "Un hook que corre los tests antes de cada commit me ha ahorrado más disculpas que cualquier checklist.",
          hashtags: ["git"],
          imagePrompt: PROMPTS[2],
          assetIds: [],
          // Una que ya no existe: la card lo dice.
          styleReference: { attachmentId: crypto.randomUUID() },
        },
      },
    ])
    .returning({
      id: publicationCards.id,
      network: publicationCards.network,
      status: publicationCards.status,
      archetype: publicationCards.archetype,
      content: publicationCards.content,
    });
  const instagram = cards[0];
  if (!instagram) throw new Error("No se pudieron crear las cards con referencia");

  await tx.insert(assets).values(
    hechas.map((h, i) => ({
      id: h.id,
      userId,
      cardId: instagram.id,
      chatId,
      slideId: igSlides[i]!.id,
      storageKey: h.storageKey,
      mimeType: "image/png",
      sizeBytes: h.data.byteLength,
      source: "generated" as const,
      metadata: { width: 1080, height: 1350, seed: SEED },
    })),
  );
  await tx.insert(imageGenerations).values(
    hechas.map((h, i) => ({
      userId,
      cardId: instagram.id,
      batchId: crypto.randomUUID(),
      kind: "generate" as const,
      providerSlot: SUNBURST,
      provider: "fake",
      model: "seed",
      prompt: composeInspiredPrompt(PROMPTS[i]!, null),
      description: PROMPTS[i]!,
      origin: "card",
      aspectRatio: "4:5",
      slideId: igSlides[i]!.id,
      status: "succeeded" as const,
      assetId: h.id,
      referenceUse: "inspire",
      referenceAttachmentId: foto.id,
      settledAt: new Date(),
    })),
  );

  await tx.insert(messages).values({
    chatId,
    userId,
    role: "assistant" as const,
    parts: [
      ...cards.map((card, i) => ({
        type: `tool-${card.archetype === "text_first" ? "crear_borrador_texto" : "crear_borrador_visual"}`,
        toolCallId: `seed-imagenes-cards-estilo-${String(i)}`,
        state: "output-available",
        input: { network: card.network, referenciaEstilo: foto.id },
        output: {
          cardId: card.id,
          network: card.network,
          status: card.status,
          content: card.content,
        },
      })),
      {
        type: "text",
        text: "Listo, los dos toman el estilo de tu imagen cuando generes las suyas desde cada borrador.",
      },
    ],
    createdAt: new Date(en.getTime() + 30_000),
  });
  return cards.length;
}
