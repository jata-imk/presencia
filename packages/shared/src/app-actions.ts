import { z } from "zod";
import { responseStyleSchema } from "./response-style.js";
import { socialNetworkSchema } from "./publication.js";

// Lo que el asistente puede hacer dentro de Presencia (F12.9 PR1, ADR-033): una
// sola tool, `hacer_en_presencia`, con una acción por valor. Por defecto no
// ejecuta: guarda la acción y deja una tarjeta en el chat; quien la hace es el
// clic del creator (o su «sí»), fuera del loop del modelo.
//
// Vive aquí porque la usan los dos lados: la API la declara y ejecuta, y la web
// pinta la tarjeta y dice qué se deja de preguntar.

export const APP_ACTION_TOOL_NAME = "hacer_en_presencia";

interface AppActionDefinition {
  /** Completa «No volver a preguntar para …». */
  label: string;
  /** En false siempre pregunta, y solo se confirma con el botón: un «sí» escrito no alcanza. */
  allowsAlways: boolean;
  /** El permiso mientras el creator no elija otro. Sin él, pregunta. */
  byDefault?: "always";
  /**
   * Lo que puede haber entrado en el turno sin que la acción tenga que volver a
   * preguntar: `photos`, las imágenes del mensaje; `anything`, también un
   * documento o una página. Sin él, cualquiera de las dos la manda a tarjeta.
   */
  despite?: "photos" | "anything";
}

/** Las acciones, por su nombre: es el que lee el modelo y la llave de su permiso. */
export const APP_ACTIONS = {
  renombrar_chat: { label: "cambiar el nombre de un chat", allowsAlways: true },
  fijar_chat: { label: "fijar chats", allowsAlways: true },
  archivar_chat: { label: "archivar chats", allowsAlways: true },
  mover_chat: { label: "mover chats de carpeta", allowsAlways: true },
  cambiar_estilo: { label: "cambiar el estilo de respuesta de un chat", allowsAlways: true },
  abrir_chat: { label: "abrir chats nuevos", allowsAlways: true },
  continuar_en_telegram: { label: "seguir chats en Telegram", allowsAlways: true },
  cambiar_meta: { label: "cambiar tus metas de la semana", allowsAlways: true },
  programar_borrador: { label: "programar tus publicaciones", allowsAlways: false },
  // Gasta cuota, pero solo la que el creator pide con sus palabras, como `crear_imagen`.
  generar_imagenes: {
    label: "generar las imágenes de un borrador",
    allowsAlways: true,
    byDefault: "always",
    despite: "photos",
  },
  // No gasta, no publica y se cambia en el mismo borrador.
  poner_imagen: {
    label: "poner tus fotos en un borrador",
    allowsAlways: true,
    byDefault: "always",
    despite: "anything",
  },
} as const satisfies Record<string, AppActionDefinition>;

export type AppActionName = keyof typeof APP_ACTIONS;
export const APP_ACTION_NAMES = Object.keys(APP_ACTIONS) as [AppActionName, ...AppActionName[]];

export const appActionDefinition = (name: AppActionName): AppActionDefinition => APP_ACTIONS[name];

/** El permiso de una acción mientras el creator no haya elegido otro. */
export const defaultPermission = (name: AppActionName): ToolPermissionMode =>
  appActionDefinition(name).byDefault ?? "ask";

/** Cuántos cambios puede pedir el asistente en un mensaje: generar y programar en cuatro redes. */
export const APP_ACTIONS_PER_TURN = 8;

/** El tope del mensaje con que se abre un chat: cabe completo en la tarjeta, también en Telegram. */
export const OPENING_MESSAGE_MAX = 2_000;

/** El botón de una acción ya hecha que llevó a algún lado (`link`). */
const LINK_LABELS: Partial<Record<string, string>> = {
  abrir_chat: "Abrir chat",
  continuar_en_telegram: "Abrir Telegram",
  programar_borrador: "Ver en el Calendario",
} satisfies Partial<Record<AppActionName, string>>;
export const actionLinkLabel = (action: string): string => LINK_LABELS[action] ?? "Abrir";

/** Con qué empieza la línea de un aviso en el título de una acción. */
const WARNING_MARK = "⚠ ";
/** Las que avisan algo. En las demás, un «⚠» es texto del creator (el mensaje de un chat nuevo). */
const WARNS: ReadonlySet<string> = new Set<AppActionName>(["programar_borrador"]);

export interface ActionTitle {
  /** La primera línea: lo que va a pasar. */
  title: string;
  /** Lo que el creator tiene que leer completo antes de aceptar. */
  detail: string | null;
  /** Lo que conviene saber antes de confirmar: un choque de horario, que sale sin imagen. */
  warnings: string[];
}

/** El título como se guarda: una línea, el detalle y los avisos. */
export const joinActionTitle = ({ title, detail, warnings }: ActionTitle): string =>
  [title, ...(detail ? [detail] : []), ...warnings.map((text) => WARNING_MARK + text)].join("\n");

export function splitActionTitle(full: string, action: string): ActionTitle {
  const [title = "", ...rest] = full.split("\n");
  const warnings: string[] = [];
  while (WARNS.has(action) && rest.at(-1)?.startsWith(WARNING_MARK)) {
    warnings.unshift(rest.pop()!.slice(WARNING_MARK.length));
  }
  return { title, detail: rest.join("\n").trim() || null, warnings };
}

/** Sin tope de largo útil aquí: lo que no cabe lo dice la acción, para que el modelo lo corrija. */
const field = z.string().trim().max(500).optional();

export const appActionInputSchema = z.object({
  accion: z.enum(APP_ACTION_NAMES),
  /** Las palabras del creator con que lo pidió, o con que contestó a la tarjeta. */
  pedido: z.string().trim().max(500),
  /** El título (o el id corto) de otro chat; sin él, el de la conversación. */
  chat: field,
  nombre: field,
  carpeta: field,
  /** Crear la carpeta aunque exista otra parecida. */
  carpetaNueva: z.boolean().optional(),
  /** Cómo contesta el asistente en ese chat (cambiar_estilo). */
  estilo: responseStyleSchema.optional(),
  /** Con qué empieza el chat nuevo (abrir_chat). */
  mensaje: z.string().trim().max(10_000).optional(),
  /** De qué red es la meta, y cuántas publicaciones por semana (cambiar_meta). */
  red: socialNetworkSchema.optional(),
  meta: z.number().optional(),
  /** La publicación, por su id corto o completo (programar_borrador, generar_imagenes, poner_imagen). */
  borrador: field,
  /** Cuándo sale, en la hora del creator: AAAA-MM-DD y HH:MM (programar_borrador). */
  fecha: field.describe("AAAA-MM-DD"),
  hora: field.describe("HH:MM, de 00:00 a 23:59"),
  /** «En una hora»: el modelo no sabe qué hora es. */
  enMinutos: z.number().optional(),
  /** El nombre de la cuenta, si tiene varias en esa red. */
  cuenta: field,
  /** El creator dijo que salga sin la imagen que le falta. */
  sinImagen: z.boolean().optional(),
  /** Lo que se debe ver, si el borrador no lo dice (generar_imagenes). */
  descripcion: z.string().trim().max(2_000).optional(),
  /** Los ids de las imágenes de este chat, en orden, y a qué slide va si es una (poner_imagen). */
  imagenes: z.array(z.string().trim().max(200)).max(10).optional(),
  slide: z.number().optional(),
  /** Lo contrario: quitar de fijados, desarchivar, sacar de su carpeta, quitar el estilo. */
  quitar: z.boolean().optional(),
  /** El id corto de la tarjeta a la que el creator contestó que sí. */
  confirmar: field,
});
export type AppActionInput = z.infer<typeof appActionInputSchema>;

/**
 * Lo que guarda la parte del mensaje. En español, como el resto del contrato de
 * la tool: es lo que lee el modelo. Con `accionId` hay una fila en
 * `assistant_actions`, y su estado de hoy manda sobre esto.
 * - `propuesta`: la tarjeta que espera el clic.
 * - `hecha`, `fallo`, `en_duda`: se ejecutó en el turno (permiso «siempre», o el
 *   creator contestó que sí: `confirmada`). `en_duda`: se cortó a la mitad.
 * - `igual`: ya estaba así. `no_se_puede`: falta un dato o no existe; `motivo`
 *   se lo dice al modelo.
 * - `sin_permiso`: quiso confirmar una tarjeta y las palabras del creator no lo respaldan.
 * - `apagada`: el creator la tiene en «nunca».
 */
export type AppActionOutput =
  | {
      estado: "propuesta";
      accionId: string;
      accion: AppActionName;
      resumen: string;
      /** La publicación que cambia, si es una. */
      cardId?: string;
    }
  | {
      estado: "hecha" | "fallo" | "en_duda";
      accionId: string;
      accion: AppActionName;
      resumen: string;
      resultado: string;
      /** A dónde llevó: el chat nuevo, el bot. */
      enlace?: string;
      confirmada?: true;
      cardId?: string;
    }
  | { estado: "igual" | "no_se_puede"; motivo: string }
  | { estado: "sin_permiso" | "apagada" | "limite" };

/**
 * Cómo va una acción. `pending`: espera al creator. `running`: se está haciendo.
 * `unknown`: se cortó a la mitad y no se sabe si quedó; nunca se repite sola.
 */
export const ASSISTANT_ACTION_STATUSES = [
  "pending",
  "running",
  "done",
  "failed",
  "unknown",
  "declined",
] as const;
export type AssistantActionStatus = (typeof ASSISTANT_ACTION_STATUSES)[number];

/** Con qué se autorizó: el botón, un «sí» en el chat, o el permiso «siempre». */
export const ASSISTANT_ACTION_AUTHORIZATIONS = ["button", "reply", "always"] as const;
export type AssistantActionAuthorization = (typeof ASSISTANT_ACTION_AUTHORIZATIONS)[number];

/** El permiso de una acción. Sin guardar ninguno, el de `defaultPermission`. */
export const TOOL_PERMISSION_MODES = ["always", "ask", "never"] as const;
export type ToolPermissionMode = (typeof TOOL_PERMISSION_MODES)[number];

/** Configuración › Herramientas: el permiso de cada acción. */
export interface ToolPermissionsDto {
  permissions: Record<AppActionName, ToolPermissionMode>;
}

/** PATCH /tool-permissions: solo los que cambian. Una que siempre pregunta no acepta `always`. */
export const updateToolPermissionsBodySchema = z.object({
  permissions: z
    .partialRecord(z.enum(APP_ACTION_NAMES), z.enum(TOOL_PERMISSION_MODES))
    .refine((permissions) =>
      Object.entries(permissions).every(
        ([name, mode]) => mode !== "always" || APP_ACTIONS[name as AppActionName].allowsAlways,
      ),
    ),
});
export type UpdateToolPermissionsBody = z.infer<typeof updateToolPermissionsBodySchema>;

/** Una acción como la pinta la tarjeta. */
export interface AssistantActionDto {
  id: string;
  chatId: string;
  action: string;
  /** Lo que va a pasar, escrito por el servidor: «Mover este chat a la carpeta «Clientes»». */
  title: string;
  status: AssistantActionStatus;
  /** Lo que pasó, o por qué no se pudo. */
  result: string | null;
  /** A dónde lleva la que ya se hizo: una ruta de la web o una URL. */
  link: string | null;
  /** La publicación que cambia, si es una. */
  cardId: string | null;
  createdAt: string;
}

export interface AssistantActionsDto {
  actions: AssistantActionDto[];
}

export const assistantActionIdParamSchema = z.object({ id: z.uuid() });

/** POST /assistant-actions/:id/confirm. `always`: además, no volver a preguntar por esta acción. */
export const confirmAssistantActionBodySchema = z.object({ always: z.boolean().optional() });
export type ConfirmAssistantActionBody = z.infer<typeof confirmAssistantActionBodySchema>;
