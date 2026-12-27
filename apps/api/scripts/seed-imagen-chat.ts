import { eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import {
  CREATE_IMAGE_TOOL_NAME,
  attachmentContentUrl,
  type CreateImageOutput,
  type ImageAspectRatio,
  type ImageReferenceUse,
} from "@presencia/shared";
import type { AssetStorage } from "../src/assets/asset-storage.js";
import type { DbService } from "../src/db/db.service.js";
import { processAttachment } from "../src/attachments/attachment-content.js";
import { assets, chats, imageGenerations, messageAttachments, messages } from "../src/db/schema.js";
import { solidPng } from "../src/images/fake-image.provider.js";

// F12 PR11a-2: la imagen que el asistente propone en el chat, con el part real
// de la tool `crear_imagen` y una propuesta en cada estado del bloque:
//
// - una sin generar (4:5) y una respuesta con dos (generarlas a la vez);
// - una lista, con su imagen en Biblioteca y su chat;
// - una que falló y una que el proveedor rechazó (no se cobraron);
// - una que se generó y se borró de Biblioteca (`deleted`);
// - una propuesta de hace 9 días ("Propuesta del …"), arriba de todo;
// - post-F12 PR3: una con tres versiones (la elegida es la 2.ª, hecha con
//   Nano Banana 3) y otra con una versión y un intento de otra que falló
//   después (el bloque dice "falló" y la tira deja volver).
//
// - pulido post-F12.7: una que parte de una foto que el creator adjuntó («A
//   partir de tu imagen»), sin generar. Con `IMAGE_PROVIDER=real` se ve si la
//   foto de verdad viaja: la taza tiene que ser la misma, sin el fondo.
//
// Son 4 sin generar, y la eliminada se puede generar otra vez: con
// `IMAGE_FAKE_DELAY_MS` alto, la cuarta seguida da el tope de 3 en vuelo (409).
//
// Desde el PR 11a-2b se puede conversar en él: preguntarle al asistente por
// sus imágenes prueba la dieta (chat/image-context.ts), que le dice el estado
// de hoy de cada propuesta (lista, falló, rechazada, eliminada, sin generar).
//
// Se recrea en cada corrida, como los demás chats de ejemplo.

type Tx = Parameters<Parameters<DbService["runWithTenant"]>[1]>[0];

const TITULO = "Imagen en el chat: propuestas de ejemplo";
const SEED = "imagen-chat";
const MODELO = "seed-imagen-chat";
const MINUTO = 60_000;
/** Lo que guarda `provider_slot`: el id del generador que se pidió. */
export const SUNBURST = "openai:gpt-image-2.6-sunburst";
const NANO_BANANA = "google:gemini-nano-banana-3";

type Generacion =
  | {
      estado: "lista";
      color: [number, number, number];
      /** El generador que se pidió (Sunburst si no se dice). */
      generador?: string;
      /** La eligió el creator en la tira, después de todo lo demás. */
      elegida?: boolean;
    }
  | { estado: "fallo" | "rechazada" | "eliminada" };

interface Propuesta {
  descripcion: string;
  proporcion: ImageAspectRatio;
  /** Parte de la foto del turno. */
  deLaFoto?: ImageReferenceUse;
  /** Varias = versiones (post-F12 PR3), de la más vieja a la más nueva. */
  generacion?: Generacion | Generacion[];
}

interface Turno {
  pedido: string;
  /** El creator adjunta la foto de la taza. */
  conFoto?: boolean;
  /** Lo que dice el asistente, en orden: texto o una propuesta. */
  respuesta: (string | Propuesta)[];
  /** Hace cuántos minutos se pidió (también los de hace días). */
  haceMinutos: number;
}

const TURNOS: Turno[] = [
  {
    pedido: "Necesito una imagen para el fondo de una cita, algo tranquilo.",
    haceMinutos: 9 * 24 * 60,
    respuesta: [
      "Te propongo un fondo suave, sin nada que compita con la frase.",
      {
        descripcion:
          "Fondo de acuarela en lila y azul cielo, con mucho espacio vacío al centro para el texto.",
        proporcion: "4:5",
      },
    ],
  },
  {
    pedido: "Dame dos opciones de fondo para mis citas de la semana.",
    haceMinutos: 50,
    respuesta: [
      "Aquí van dos direcciones. Genera la que te guste, o las dos.",
      {
        descripcion:
          "Papel kraft con sombras suaves de hojas de palma en la esquina superior, luz de tarde.",
        proporcion: "4:5",
      },
      "O algo más limpio:",
      {
        descripcion: "Pared de cal blanca con la sombra de una ventana colonial, luz de mañana.",
        proporcion: "1:1",
      },
    ],
  },
  {
    pedido: "Quiero una portada para mi post del café de olla.",
    haceMinutos: 40,
    respuesta: [
      "Va una portada cálida, con la taza como protagonista.",
      {
        descripcion:
          "Taza de café de olla de barro sobre una mesa de madera, vapor suave y luz de mañana.",
        proporcion: "1:1",
        generacion: { estado: "lista", color: [196, 154, 108] },
      },
    ],
  },
  {
    pedido: "Una imagen de mi taller con gente trabajando, y otra de la fachada.",
    haceMinutos: 30,
    respuesta: [
      "Te propongo las dos; la de la fachada la dejé horizontal para un banner.",
      {
        descripcion: "Taller de cerámica con tres personas trabajando en el torno, luz natural.",
        proporcion: "4:5",
        generacion: { estado: "fallo" },
      },
      {
        descripcion: "Fachada del taller de Ana García en la calle 60, con su letrero de neón.",
        proporcion: "16:9",
        generacion: { estado: "rechazada" },
      },
    ],
  },
  {
    pedido: "Un fondo con hojas de henequén para una frase.",
    haceMinutos: 20,
    respuesta: [
      "Aquí va, en tonos verdes y con espacio para la frase.",
      {
        descripcion: "Hojas de henequén en tonos verde salvia sobre fondo crema, mucho aire.",
        proporcion: "4:5",
        generacion: { estado: "eliminada" },
      },
    ],
  },
  {
    pedido: "Una imagen para anunciar el taller de bordado del sábado.",
    haceMinutos: 15,
    respuesta: [
      "Va una con los hilos como protagonistas.",
      {
        descripcion:
          "Bastidor de bordado con hilos de colores sobre una mesa de madera, luz de ventana.",
        proporcion: "4:5",
        generacion: [
          { estado: "lista", color: [214, 120, 140] },
          { estado: "lista", color: [120, 160, 214], generador: NANO_BANANA, elegida: true },
          { estado: "lista", color: [140, 190, 120] },
        ],
      },
    ],
  },
  {
    pedido: "Y una de las manos bordando, de cerca.",
    haceMinutos: 10,
    respuesta: [
      "Aquí va, bien de cerca.",
      {
        descripcion: "Manos bordando un huipil con hilo rojo, muy de cerca, fondo desenfocado.",
        proporcion: "1:1",
        generacion: [{ estado: "lista", color: [200, 90, 80] }, { estado: "fallo" }],
      },
    ],
  },
  {
    pedido: "Quítale el fondo a esta foto, es para el menú.",
    conFoto: true,
    haceMinutos: 5,
    respuesta: [
      "Parto de tu foto: la taza se queda igual y el fondo queda blanco liso.",
      {
        descripcion: "Quita el fondo y deja la taza sobre un fondo blanco liso.",
        proporcion: "4:5",
        deLaFoto: "edit",
      },
    ],
  },
];

/** Una taza azul con rayas en una cocina: se reconoce si la imagen partió de ella. */
const FOTO_TAZA = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350">
  <rect width="1080" height="900" fill="#c98f5a"/>
  <rect x="90" y="90" width="380" height="420" fill="#8fc1d6" stroke="#6b4423" stroke-width="18"/>
  <rect x="640" y="180" width="350" height="26" fill="#6b4423"/>
  <rect x="690" y="80" width="70" height="100" fill="#b5432e"/>
  <rect x="820" y="60" width="90" height="120" fill="#4f7a3a"/>
  <rect y="900" width="1080" height="450" fill="#7a4b2a"/>
  <path d="M740 700 C900 700 900 930 730 930" fill="none" stroke="#1f4e9c" stroke-width="42"/>
  <path d="M330 620 H760 L725 1040 H365 Z" fill="#1f4e9c"/>
  <rect x="345" y="740" width="402" height="34" fill="#f4e9d2"/>
  <rect x="352" y="830" width="385" height="34" fill="#f4e9d2"/>
  <ellipse cx="545" cy="620" rx="215" ry="42" fill="#3b2113"/>
</svg>`;

export interface ImagenChatSembrada {
  propuestas: number;
  sinGenerar: number;
}

export async function seedImagenChat(
  tx: Tx,
  userId: string,
  storage: AssetStorage,
): Promise<ImagenChatSembrada> {
  // Lo de la corrida anterior, también lo que se generó probando en este chat
  // (si no, cada corrida dejaría esas imágenes en Biblioteca "Sin chat de
  // origen"). Las generaciones primero (su chat y su asset son SET NULL),
  // luego las imágenes y el chat (los mensajes van en cascada).
  const previos = (
    await tx.select({ id: chats.id }).from(chats).where(eq(chats.title, TITULO))
  ).map((chat) => chat.id);
  await tx.delete(imageGenerations).where(eq(imageGenerations.model, MODELO));
  if (previos.length > 0) {
    await tx.delete(imageGenerations).where(inArray(imageGenerations.chatId, previos));
  }
  // Los adjuntos se van con el chat; sus archivos, no.
  const fotos =
    previos.length > 0
      ? await tx
          .delete(messageAttachments)
          .where(inArray(messageAttachments.chatId, previos))
          .returning({
            storageKey: messageAttachments.storageKey,
            modelStorageKey: messageAttachments.modelStorageKey,
          })
      : [];
  const viejas = await tx
    .delete(assets)
    .where(
      previos.length > 0
        ? sql`${assets.metadata} ->> 'seed' = ${SEED} or ${inArray(assets.chatId, previos)}`
        : sql`${assets.metadata} ->> 'seed' = ${SEED}`,
    )
    .returning({ storageKey: assets.storageKey });
  await Promise.allSettled(
    [
      ...viejas.map((row) => row.storageKey),
      ...fotos.flatMap((row) => [row.storageKey, row.modelStorageKey ?? []].flat()),
    ].map((key) => storage.delete(key)),
  );
  if (previos.length > 0) await tx.delete(chats).where(inArray(chats.id, previos));

  const ultimo = Math.min(...TURNOS.map((turno) => turno.haceMinutos));
  const [chat] = await tx
    .insert(chats)
    .values({ userId, title: TITULO, lastMessageAt: new Date(Date.now() - ultimo * MINUTO) })
    .returning({ id: chats.id });
  if (!chat) throw new Error("No se pudo crear el chat de imágenes");

  let propuestas = 0;
  let sinGenerar = 0;
  for (const [n, turno] of TURNOS.entries()) {
    const pedidoEn = new Date(Date.now() - turno.haceMinutos * MINUTO);
    const respondidoEn = new Date(pedidoEn.getTime() + 20_000);
    const parts: unknown[] = [{ type: "step-start" }];
    const foto = turno.conFoto ? await prepararFoto(storage, userId) : null;
    for (const [i, pieza] of turno.respuesta.entries()) {
      if (typeof pieza === "string") {
        parts.push({ type: "text", text: pieza, state: "done" });
        continue;
      }
      propuestas += 1;
      const proposalId = crypto.randomUUID();
      const output: CreateImageOutput = {
        proposalId,
        description: pieza.descripcion,
        aspectRatio: pieza.proporcion,
        proposedAt: respondidoEn.toISOString(),
        ...(foto && pieza.deLaFoto
          ? { reference: { use: pieza.deLaFoto, attachmentId: foto.id } }
          : {}),
      };
      parts.push({
        type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
        toolCallId: `seed-imagen-${String(n)}-${String(i)}`,
        state: "output-available",
        input: { descripcion: pieza.descripcion, proporcion: pieza.proporcion },
        output,
      });
      if (!pieza.generacion) {
        sinGenerar += 1;
        continue;
      }
      const generaciones = Array.isArray(pieza.generacion) ? pieza.generacion : [pieza.generacion];
      for (const [k, generacion] of generaciones.entries()) {
        await sembrarGeneracion(tx, storage, {
          userId,
          chatId: chat.id,
          proposalId,
          propuesta: pieza,
          generacion,
          // Una versión cada 2 minutos; la elegida, después de la última.
          en: new Date(respondidoEn.getTime() + 60_000 + k * 2 * MINUTO),
          elegidaEn: new Date(respondidoEn.getTime() + 60_000 + generaciones.length * 2 * MINUTO),
        });
      }
    }
    const messageId = crypto.randomUUID();
    await tx.insert(messages).values([
      {
        id: messageId,
        chatId: chat.id,
        userId,
        role: "user" as const,
        parts: [
          ...(foto
            ? [
                {
                  type: "file",
                  mediaType: foto.mimeType,
                  filename: foto.filename,
                  url: attachmentContentUrl(foto.id),
                },
              ]
            : []),
          { type: "text", text: turno.pedido },
        ],
        createdAt: pedidoEn,
      },
      { chatId: chat.id, userId, role: "assistant" as const, parts, createdAt: respondidoEn },
    ]);
    if (foto) {
      await tx.insert(messageAttachments).values({ ...foto, chatId: chat.id, messageId });
    }
  }
  return { propuestas, sinGenerar };
}

/**
 * Una foto (por default, la de la taza) procesada y guardada como en la subida;
 * su fila va después del mensaje. La usa también seed-imagenes-cards.
 */
export async function prepararFoto(
  storage: AssetStorage,
  userId: string,
  { svg = FOTO_TAZA, filename = "taza.png" }: { svg?: string; filename?: string } = {},
) {
  const processed = await processAttachment(
    new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer()),
    filename,
  );
  const id = crypto.randomUUID();
  const storageKey = `${userId}/adjuntos/${id}.${processed.extension}`;
  await storage.put(storageKey, processed.data, processed.mimeType);
  return {
    id,
    userId,
    kind: processed.kind,
    filename,
    mimeType: processed.mimeType,
    sizeBytes: processed.data.byteLength,
    storageKey,
    width: processed.width,
    height: processed.height,
    tokenEstimate: processed.tokenEstimate,
  };
}

async function sembrarGeneracion(
  tx: Tx,
  storage: AssetStorage,
  {
    userId,
    chatId,
    proposalId,
    propuesta,
    generacion,
    en,
    elegidaEn,
  }: {
    userId: string;
    chatId: string;
    proposalId: string;
    propuesta: Propuesta;
    generacion: Generacion;
    en: Date;
    elegidaEn: Date;
  },
): Promise<void> {
  let assetId: string | null = null;
  if (generacion.estado === "lista") {
    const [ancho, alto] = propuesta.proporcion === "1:1" ? [240, 240] : [216, 270];
    assetId = crypto.randomUUID();
    const data = solidPng(ancho, alto, generacion.color);
    const storageKey = `${userId}/${assetId}.png`;
    await storage.put(storageKey, data, "image/png");
    await tx.insert(assets).values({
      id: assetId,
      userId,
      chatId,
      storageKey,
      mimeType: "image/png",
      sizeBytes: data.byteLength,
      source: "generated",
      metadata: { width: ancho, height: alto, seed: SEED, alt: propuesta.descripcion },
      createdAt: en,
    });
  }
  await tx.insert(imageGenerations).values({
    userId,
    chatId,
    requestId: proposalId,
    batchId: crypto.randomUUID(),
    kind: "generate",
    providerSlot: (generacion.estado === "lista" ? generacion.generador : undefined) ?? SUNBURST,
    provider: "fake",
    model: MODELO,
    prompt: `Qué se ve: ${propuesta.descripcion}`,
    description: propuesta.descripcion,
    origin: "chat",
    aspectRatio: propuesta.proporcion,
    // Eliminada = salió (y se cobró) y ya no tiene imagen: así la lee el GET.
    status:
      generacion.estado === "fallo"
        ? "failed"
        : generacion.estado === "rechazada"
          ? "blocked"
          : "succeeded",
    assetId,
    createdAt: en,
    settledAt: en,
    chosenAt: generacion.estado === "lista" && generacion.elegida ? elegidaEn : null,
  });
}
