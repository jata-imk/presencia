import { eq, inArray, like } from "drizzle-orm";
import {
  APP_ACTION_TOOL_NAME,
  type AppActionName,
  type AppActionOutput,
  type AssistantActionStatus,
} from "@presencia/shared";
import type { DbService } from "../src/db/db.service.js";
import { assistantActions, chats, folders, messages, toolPermissions } from "../src/db/schema.js";

// F12.9: un chat con la tarjeta de «cambio en Presencia» en cada estado. Las que
// están por confirmar funcionan de verdad (renombran y mueven este mismo chat,
// cambian la meta de Instagram y abren otro chat, que llama al modelo), y la que
// falló se puede reintentar. Se recrea en cada corrida; los permisos de «No
// volver a preguntar» se borran, para que las tarjetas vuelvan a salir.

type Tx = Parameters<Parameters<DbService["runWithTenant"]>[1]>[0];

const TITULO = "Cambios en Presencia: ejemplos";
const CARPETA = "Clientes de prueba";
const MINUTO = 60_000;

interface Turno {
  pide: string;
  contesta: string;
  accion: AppActionName;
  /** Lo que guarda la acción, sin `chatId` ni `here` (chat-actions.ts). */
  data: Record<string, unknown>;
  resumen: string;
  status: AssistantActionStatus;
  result?: string;
  link?: string;
}

const TURNOS: Turno[] = [
  {
    pide: "Fija este chat",
    contesta: "Listo, lo tienes hasta arriba.",
    accion: "fijar_chat",
    data: { on: true },
    resumen: "Fijar este chat",
    status: "done",
    result: "Fijé este chat.",
  },
  {
    pide: "Mejor quítalo de los fijados",
    contesta: "Confírmalo en la tarjeta y lo quito.",
    accion: "fijar_chat",
    data: { on: false },
    resumen: "Quitar este chat de los fijados",
    status: "declined",
  },
  {
    pide: "Mueve este chat a Lanzamientos",
    contesta: "Te dejé la tarjeta para moverlo.",
    accion: "mover_chat",
    data: { folderId: "00000000-0000-4000-8000-000000000000", folderName: "Lanzamientos" },
    resumen: "Mover este chat a la carpeta «Lanzamientos»",
    status: "failed",
    result: "Esa carpeta no existe.",
  },
  {
    pide: "Archiva este chat",
    contesta: "Confírmalo y lo archivo.",
    accion: "archivar_chat",
    data: { on: true },
    resumen: "Archivar este chat",
    status: "unknown",
  },
  {
    pide: "Quiero seguir esta plática en mi Telegram",
    contesta: "Te dejé la tarjeta para pasarla.",
    accion: "continuar_en_telegram",
    data: {},
    resumen: "Seguir este chat en tu Telegram",
    status: "done",
    result: "Este chat ya está en tu Telegram: el bot te escribió ahí.",
    link: "https://t.me",
  },
  {
    pide: "Pon mi meta de Instagram en 6 por semana",
    contesta: "Te dejé el cambio listo: confírmalo en la tarjeta.",
    accion: "cambiar_meta",
    data: { network: "instagram", meta: 6 },
    resumen: "Cambiar tu meta en Instagram a 6 publicaciones por semana",
    status: "pending",
  },
  {
    pide: "Abre otro chat y pídele 5 ideas de reels para el café",
    contesta: "Confírmalo y empiezo a contestar ahí.",
    accion: "abrir_chat",
    data: {
      title: "Reels del café",
      folderId: null,
      folderName: null,
      message: "Dame 5 ideas de reels para Café La Ceiba.",
    },
    resumen:
      "Abrir un chat nuevo, «Reels del café», con este mensaje:\nDame 5 ideas de reels para Café La Ceiba.",
    status: "pending",
  },
  {
    pide: "Ponle «Campaña de enero» a este chat",
    contesta: "Te dejé el cambio listo: confírmalo en la tarjeta.",
    accion: "renombrar_chat",
    data: { title: "Campaña de enero" },
    resumen: "Cambiar el nombre de este chat a «Campaña de enero»",
    status: "pending",
  },
  {
    pide: `Y muévelo a una carpeta que se llame ${CARPETA}`,
    contesta: "Esa carpeta todavía no existe: la creo al confirmar.",
    accion: "mover_chat",
    data: { folderId: null, folderName: CARPETA },
    resumen: `Crear la carpeta «${CARPETA}» y mover ahí este chat`,
    status: "pending",
  },
];

export async function seedAcciones(tx: Tx, userId: string): Promise<number> {
  // Por sus acciones y no por su nombre: confirmar una tarjeta lo renombra.
  const previos = tx
    .select({ id: assistantActions.chatId })
    .from(assistantActions)
    .where(like(assistantActions.requestKey, "seed-%"));
  await tx.delete(chats).where(inArray(chats.id, previos));
  await tx.delete(folders).where(eq(folders.name, CARPETA));
  await tx.delete(toolPermissions).where(eq(toolPermissions.userId, userId));

  const [chat] = await tx
    .insert(chats)
    .values({ userId, title: TITULO, lastMessageAt: new Date(Date.now() - MINUTO) })
    .returning({ id: chats.id });
  if (!chat) throw new Error("No se pudo crear el chat de cambios en Presencia");

  for (const [n, turno] of TURNOS.entries()) {
    const pedidoEn = new Date(Date.now() - (TURNOS.length - n) * 10 * MINUTO);
    const contestadoEn = new Date(pedidoEn.getTime() + 5_000);
    const [accion] = await tx
      .insert(assistantActions)
      .values({
        userId,
        chatId: chat.id,
        requestKey: `seed-${String(n)}`,
        action: turno.accion,
        data: { chatId: chat.id, here: true, ...turno.data },
        title: turno.resumen,
        status: turno.status,
        result: turno.result ?? null,
        link: turno.link ?? null,
        createdAt: contestadoEn,
      })
      .returning({ id: assistantActions.id });
    if (!accion) throw new Error("No se pudo crear la acción de ejemplo");
    const output: AppActionOutput = {
      estado: "propuesta",
      accionId: accion.id,
      accion: turno.accion,
      resumen: turno.resumen,
    };
    await tx.insert(messages).values([
      {
        userId,
        chatId: chat.id,
        role: "user",
        parts: [{ type: "text", text: turno.pide }],
        createdAt: pedidoEn,
      },
      {
        userId,
        chatId: chat.id,
        role: "assistant",
        parts: [
          {
            type: `tool-${APP_ACTION_TOOL_NAME}`,
            toolCallId: `seed-accion-${String(n)}`,
            state: "output-available",
            input: { accion: turno.accion, pedido: turno.pide },
            output,
          },
          { type: "text", text: turno.contesta, state: "done" },
        ],
        createdAt: contestadoEn,
      },
    ]);
  }
  return TURNOS.length;
}
