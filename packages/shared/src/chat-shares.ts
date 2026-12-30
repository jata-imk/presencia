import { z } from "zod";
import { ATTACHMENT_KINDS } from "./attachments.js";
import { socialNetworkSchema } from "./publication.js";

// Compartir un chat por enlace (F12.9 PR7, ADR-034). La página pública enseña
// una copia fija, y esta es su forma completa: lo que no esté escrito aquí no
// sale, porque el schema se aplica al guardar la copia y otra vez al
// responderla, y zod quita las llaves que no conoce.
//
// Sin ids de la app: un visitante no los necesita. Los archivos van con un id
// propio de la copia (`sharedFileIdSchema`).

/** 32 bytes al azar en base64url. */
export const SHARE_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** El id de un archivo dentro de una copia: un hash, no el id del archivo en la app. */
export const sharedFileIdSchema = z.string().regex(/^[a-f0-9]{32}$/);

const sharedPartSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string() }),
  /** Algo que el creator adjuntó. */
  z.object({
    type: z.literal("file"),
    id: sharedFileIdSchema,
    kind: z.enum(ATTACHMENT_KINDS),
    name: z.string(),
  }),
  /** Una publicación: solo su contenido, sin estado, fecha ni cuenta. */
  z.object({
    type: z.literal("publication"),
    network: socialNetworkSchema,
    /** Solo en video: el gancho, el guion y las notas de grabación. */
    video: z
      .object({ hook: z.string(), script: z.string(), recordingNotes: z.string().nullable() })
      .nullable(),
    /** El texto de la publicación; en video, su descripción. */
    text: z.string(),
    hashtags: z.array(z.string()),
    images: z.array(sharedFileIdSchema),
  }),
  /** Una imagen hecha en el chat: la versión elegida. */
  z.object({ type: z.literal("image"), id: sharedFileIdSchema }),
]);
export type SharedPart = z.infer<typeof sharedPartSchema>;
export type SharedPublication = Extract<SharedPart, { type: "publication" }>;

export const sharedChatContentSchema = z.object({
  title: z.string(),
  messages: z.array(
    z.object({ role: z.enum(["user", "assistant"]), parts: z.array(sharedPartSchema).min(1) }),
  ),
});
export type SharedChatContent = z.infer<typeof sharedChatContentSchema>;
export type SharedMessage = SharedChatContent["messages"][number];

/** Lo que responde la página pública. */
export interface SharedChatDto extends SharedChatContent {
  /** Cuándo se hizo la copia (ISO). */
  updatedAt: string;
}

/** El enlace de un chat, para su dueño. */
export interface ChatShareDto {
  chatId: string;
  /** El título de hoy; la copia tiene el que había al hacerla. */
  title: string;
  token: string;
  updatedAt: string;
}

/** Lo que se va a compartir, antes de compartirlo. */
export interface ChatSharePreviewDto {
  content: SharedChatContent;
  /** De dónde ve su dueño cada archivo: la copia todavía no existe. */
  fileUrls: Record<string, string>;
  /** Se manda al compartir: si el chat cambió mientras se revisaba, no se comparte. */
  fingerprint: string;
}

export const shareChatBodySchema = z.object({
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
});
export type ShareChatBody = z.infer<typeof shareChatBodySchema>;

/** La página pública. Relativa: web y API comparten origen (ADR-020). */
export const sharedChatPath = (token: string): string => `/compartido/${token}`;
export const sharedChatApiUrl = (token: string): string => `/api/compartido/${token}`;
export const sharedFileUrl = (token: string, fileId: string): string =>
  `${sharedChatApiUrl(token)}/archivos/${fileId}`;
