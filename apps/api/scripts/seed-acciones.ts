import { and, eq, inArray, like } from "drizzle-orm";
import {
  APP_ACTION_TOOL_NAME,
  joinActionTitle,
  type AppActionName,
  type AppActionOutput,
  type AssistantActionStatus,
  type CardContent,
  type SocialNetwork,
} from "@presencia/shared";
import { longDateTime } from "../src/cards/schedule-request.js";
import type { DbService } from "../src/db/db.service.js";
import {
  assistantActions,
  chats,
  folders,
  messages,
  publicationCards,
  socialAccounts,
  toolPermissions,
} from "../src/db/schema.js";

// F12.9: un chat con la tarjeta de «cambio en Presencia» en cada estado. Las que
// están por confirmar funcionan de verdad (renombran y mueven este mismo chat,
// cambian la meta de Instagram y abren otro chat, que llama al modelo), y la que
// falló se puede reintentar. Se recrea en cada corrida; los permisos de «No
// volver a preguntar» se borran, para que las tarjetas vuelvan a salir.
//
// Las de publicaciones (PR6) van con sus borradores: dos de LinkedIn a la misma hora
// (confirmar la segunda después de la primera avisa del choque), uno de Instagram con
// la imagen a medias, y uno al que le falta: confirmarla genera una de verdad, salvo
// con IMAGE_PROVIDER=fake.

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

const DIA = 24 * 60 * MINUTO;
const ZONA = "America/Merida";

/** Las de publicaciones, con sus borradores recién creados en ese chat. */
async function turnosDePublicaciones(tx: Tx, userId: string, chatId: string): Promise<Turno[]> {
  const cuentas = await tx
    .select({ id: socialAccounts.id, network: socialAccounts.network })
    .from(socialAccounts)
    .where(eq(socialAccounts.status, "active"));
  const cuentaDe = (network: SocialNetwork) =>
    cuentas.find((cuenta) => cuenta.network === network)?.id ??
    "00000000-0000-4000-8000-000000000000";
  const texto = (body: string): CardContent => ({
    archetype: "text_first",
    body,
    hashtags: [],
    assetIds: [],
  });
  const visual = (caption: string, imagePrompt: string): CardContent => ({
    archetype: "visual_first",
    caption,
    hashtags: [],
    imagePrompt,
    assetIds: [],
  });
  const DESCUENTOS = "Dejé de dar descuentos en mi taller y gané mejores clientes.";
  const ANTICIPO = "Lo que aprendí de cobrar por adelantado.";
  const TAZA = "Tu primera taza no va a salir perfecta, y qué bueno.";
  const HORNO = "Hoy abrimos el horno: así se ve una semana de trabajo.";
  const cards = await tx
    .insert(publicationCards)
    .values(
      (
        [
          ["linkedin", texto(DESCUENTOS)],
          ["linkedin", texto(ANTICIPO)],
          ["instagram", visual(TAZA, "Unas manos con barro sosteniendo una taza torcida")],
          ["instagram", visual(HORNO, "Un horno de cerámica abierto, con piezas recién salidas")],
        ] as [SocialNetwork, CardContent][]
      ).map(([network, content]) => ({
        userId,
        chatId,
        network,
        content,
        archetype: content.archetype,
        status: "draft" as const,
      })),
    )
    .returning({ id: publicationCards.id });
  const [descuentos, anticipo, taza, horno] = cards.map(({ id }) => id) as [
    string,
    string,
    string,
    string,
  ];
  await tx
    .update(publicationCards)
    .set({
      imageJob: {
        id: crypto.randomUUID(),
        status: "generating",
        kind: "generate",
        aspectRatio: "4:5",
        style: "photographic",
        assetIds: [],
        startedAt: new Date().toISOString(),
      },
    })
    .where(eq(publicationCards.id, taza));

  // Dentro de 3 días a las 19:00 de Mérida (UTC−6, sin horario de verano).
  const dia = new Date(Date.now() - 6 * 60 * MINUTO + 3 * DIA).toISOString().slice(0, 10);
  const hora = new Date(Date.parse(`${dia}T00:00:00Z`) + 25 * 60 * MINUTO);
  const cuando = longDateTime(hora, ZONA);
  const programar = (
    cardId: string,
    network: "linkedin" | "instagram",
    inicio: string,
    aviso: string,
  ) => ({
    accion: "programar_borrador" as const,
    data: {
      cardId,
      socialAccountId: cuentaDe(network),
      scheduledAt: hora.toISOString(),
      from: { status: "draft", scheduledAt: null },
      textOnly: network === "linkedin",
      generating: network === "instagram",
      sameTime: [],
    },
    resumen: joinActionTitle({
      title: `Programar en ${network === "linkedin" ? "LinkedIn" : "Instagram"}: ${cuando}`,
      detail: `«${inicio}»`,
      warnings: [aviso],
    }),
    status: "pending" as const,
  });
  const SOLO_TEXTO = "Sale solo con texto, sin imagen.";
  return [
    {
      pide: "Programa el de los precios para ese día a las 7 de la noche",
      contesta: "Listo, ya quedó programada.",
      accion: "programar_borrador",
      data: {},
      resumen: `Programar en LinkedIn: ${cuando}\n«Cómo le pongo precio a una pieza.»`,
      status: "done",
      result: `Programé tu publicación de LinkedIn para el ${cuando}.`,
      link: `/calendario?d=${dia}`,
    },
    {
      pide: "Programa también el del aniversario",
      contesta: "Te dejé la tarjeta para confirmarla.",
      accion: "programar_borrador",
      data: {},
      resumen: `Programar en Facebook: ${cuando}\n«Cumplimos cinco años.»`,
      status: "unknown",
      result:
        "No pudimos confirmar si quedó programada. Revisa la publicación antes de pedirlo otra vez, para no duplicarla.",
    },
    {
      pide: "Prográmame el de los descuentos a las 7 de la noche de ese día",
      contesta: "Te dejé la tarjeta: confírmala y queda programada.",
      ...programar(descuentos, "linkedin", DESCUENTOS, SOLO_TEXTO),
    },
    {
      pide: "Y el de cobrar por adelantado, a la misma hora",
      contesta: "Aquí está su tarjeta.",
      ...programar(anticipo, "linkedin", ANTICIPO, SOLO_TEXTO),
    },
    {
      pide: "Genera la imagen del de la taza y prográmalo igual",
      contesta: "Ya la estoy generando. Cuando la veas, confirma la tarjeta.",
      ...programar(
        taza,
        "instagram",
        TAZA,
        "Su imagen se está generando: confírmala cuando la veas.",
      ),
    },
    {
      pide: "Lee https://ejemplo.mx/nota y genera la imagen del borrador del horno",
      contesta: "Te dejé la tarjeta para generarla.",
      accion: "generar_imagenes",
      data: { cardId: horno, descripcion: null, count: 1 },
      resumen: `Generar la imagen de tu borrador de Instagram (2% de tu cuota del mes)\n«${HORNO}»`,
      status: "pending",
    },
  ];
}

export async function seedAcciones(tx: Tx, userId: string): Promise<number> {
  // Por sus acciones y no por su nombre: confirmar una tarjeta lo renombra.
  const previos = tx
    .select({ id: assistantActions.chatId })
    .from(assistantActions)
    .where(like(assistantActions.requestKey, "seed-%"));
  // Los borradores antes que el chat, o quedarían sueltos. Uno que se programó se queda.
  await tx
    .delete(publicationCards)
    .where(
      and(
        inArray(publicationCards.chatId, previos),
        inArray(publicationCards.status, ["draft", "failed"]),
      ),
    );
  await tx.delete(chats).where(inArray(chats.id, previos));
  await tx.delete(folders).where(eq(folders.name, CARPETA));
  await tx.delete(toolPermissions).where(eq(toolPermissions.userId, userId));

  const [chat] = await tx
    .insert(chats)
    .values({ userId, title: TITULO, lastMessageAt: new Date(Date.now() - MINUTO) })
    .returning({ id: chats.id });
  if (!chat) throw new Error("No se pudo crear el chat de cambios en Presencia");

  const turnos = [...TURNOS, ...(await turnosDePublicaciones(tx, userId, chat.id))];
  for (const [n, turno] of turnos.entries()) {
    const pedidoEn = new Date(Date.now() - (turnos.length - n) * 10 * MINUTO);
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
      ...(typeof turno.data.cardId === "string" ? { cardId: turno.data.cardId } : {}),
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
  return turnos.length;
}
