import { z } from "zod";
import { socialNetworkSchema } from "./publication.js";

// Lo que el asistente sabe y ve de Presencia (F12.9 PR3, ADR-033): dos tools de
// solo lectura, que nunca piden permiso. `ayuda_presencia` abre temas de ayuda
// (cómo se hace algo), y `ver_en_presencia`, el estado de la cuenta (qué hay).
//
// Vive aquí porque la usan los dos lados: la API las declara, y la web y Telegram
// dicen qué se consultó.

export const HELP_TOOL_NAME = "ayuda_presencia";
export const VIEW_APP_TOOL_NAME = "ver_en_presencia";

/**
 * Los temas de ayuda, con el nombre que ve el creator en los pasos. La llave es lo
 * que lee el modelo para elegir, así que dice de qué trata. Su texto vive en la API
 * (help/topics.ts).
 */
export const HELP_TOPICS = {
  chats: "Chats",
  compartir_chats: "Compartir un chat",
  borradores: "Borradores",
  imagenes: "Imágenes",
  carruseles: "Carruseles",
  estilo_visual: "Estilo visual",
  adjuntos_y_enlaces: "Adjuntos y enlaces",
  notas_de_voz: "Notas de voz",
  estilo_de_respuesta: "Estilo de respuesta",
  carpetas: "Carpetas",
  archivos_de_carpeta: "Archivos de carpeta",
  memoria: "Memoria",
  voz_de_marca: "Voz de marca",
  aprender_de_mis_ediciones: "Aprender de mis ediciones",
  programar: "Programar",
  calendario: "Calendario",
  mover_o_cancelar_programadas: "Mover o cancelar una programada",
  publicacion_fallida: "Si una publicación falla",
  conectar_redes: "Conectar redes",
  apps_conectadas: "Apps conectadas",
  telegram: "Telegram",
  ritmo: "Ritmo",
  metas_y_horarios: "Metas y horarios",
  tendencias: "Tendencias",
  analiticas: "Analíticas",
  biblioteca: "Biblioteca",
  cuota_y_plan: "Cuota y plan",
  permisos_del_asistente: "Permisos del asistente",
  cuenta_y_apariencia: "Cuenta y apariencia",
  lo_que_no_hay: "Lo que todavía no hay",
} as const;

export type HelpTopic = keyof typeof HELP_TOPICS;
export const HELP_TOPIC_NAMES = Object.keys(HELP_TOPICS) as [HelpTopic, ...HelpTopic[]];

/** Cuántos temas abre una llamada. */
export const HELP_TOPICS_PER_CALL = 3;

export const helpInputSchema = z.object({
  temas: z.array(z.enum(HELP_TOPIC_NAMES)).min(1).max(HELP_TOPICS_PER_CALL),
});
export type HelpInput = z.infer<typeof helpInputSchema>;

/** Solo qué se abrió: el texto lo pone la API al armar lo que lee el modelo. */
export interface HelpOutput {
  temas: HelpTopic[];
}

export const APP_VIEWS = [
  "cuenta",
  "programadas",
  "borradores",
  "resultados",
  "ritmo",
  "chats",
] as const;
export type AppView = (typeof APP_VIEWS)[number];

/** Cómo se dice cada una en los pasos, después de «Revisé» (web y Telegram). */
export const APP_VIEW_LABELS: Record<AppView, string> = {
  cuenta: "tu cuenta",
  programadas: "lo programado",
  borradores: "tus borradores",
  resultados: "tus resultados",
  ritmo: "tu ritmo",
  chats: "tus chats",
};

/** «lo programado»; con un valor que esta versión no conoce (o a medio escribir), «tu cuenta». */
export const appViewLabel = (que: unknown): string =>
  typeof que === "string" && que in APP_VIEW_LABELS
    ? APP_VIEW_LABELS[que as AppView]
    : APP_VIEW_LABELS.cuenta;

export const viewAppInputSchema = z.object({
  que: z.enum(APP_VIEWS),
  /** Solo una red. No aplica a `cuenta` ni a `chats`. */
  red: socialNetworkSchema.optional(),
  /** Días que se miran en `resultados`. */
  periodo: z.enum(["7", "30", "90"]).optional(),
});
export type ViewAppInput = z.infer<typeof viewAppInputSchema>;

/**
 * Lo que guarda la parte del mensaje. `texto` es lo que el modelo leyó en ese
 * turno; en los que siguen no viaja, porque ya cambió (chat/app-reads-context.ts).
 */
export type ViewAppOutput =
  | { estado: "ok"; que: AppView; texto: string; /** ISO 8601. */ consultadoEn: string }
  | { estado: "no_disponible"; que: AppView };
