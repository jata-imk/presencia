import { createHash } from "node:crypto";
import {
  CARD_ARCHETYPE_TOOLS,
  CREATE_IMAGE_TOOL_NAME,
  assetContentUrl,
  attachmentContentUrl,
  attachmentIdFromUrl,
  sharedChatContentSchema,
  slidesOf,
  type AttachmentKind,
  type CardContent,
  type SharedChatContent,
  type SharedMessage,
  type SharedPart,
  type SocialNetwork,
} from "@presencia/shared";

// Arma la copia pública de un chat (F12.9 PR7, ADR-034). Función pura.
//
// Regla: aquí se escribe lo que SÍ entra. Cada pieza se copia campo por campo y
// una parte que esta función no conoce no sale. Nunca `...part` ni
// `...content`: si mañana un mensaje o una publicación guardan algo nuevo, no
// debe aparecer solo en un enlace que alguien ya mandó.

/** Un archivo guardado, sea de Biblioteca o un adjunto. */
interface StoredFile {
  id: string;
  storageKey: string;
  mimeType: string;
}
export type ShareableAsset = StoredFile;
export interface ShareableAttachment extends StoredFile {
  kind: AttachmentKind;
  filename: string;
}

export interface ShareSource {
  title: string;
  messages: readonly { role: string; parts: unknown }[];
  /** Las publicaciones de ESTE chat, como están hoy, por su id. */
  cards: ReadonlyMap<string, { network: SocialNetwork; content: CardContent }>;
  /** La versión elegida de cada imagen propuesta en este chat: propuesta → imagen. */
  chosenImages: ReadonlyMap<string, string>;
  assets: ReadonlyMap<string, ShareableAsset>;
  /** Los adjuntos enviados en ESTE chat, por su id. */
  attachments: ReadonlyMap<string, ShareableAttachment>;
}

/** Dónde están los bytes de un archivo de la copia (`chat_shares.files`). Nunca se responde. */
export interface SharedFileRef {
  storageKey: string;
  mimeType: string;
  /** Con qué nombre se descarga. */
  name: string;
}

export interface SharedCopy {
  content: SharedChatContent;
  files: Record<string, SharedFileRef>;
  /** De dónde ve cada archivo su dueño, en la vista previa. */
  fileUrls: Record<string, string>;
}

const CARD_TOOL_TYPES: ReadonlySet<string> = new Set(
  CARD_ARCHETYPE_TOOLS.map((tool) => `tool-${tool.toolName}`),
);
const IMAGE_TOOL_TYPE = `tool-${CREATE_IMAGE_TOOL_NAME}`;

/** El mismo archivo da el mismo id en cada copia, y de él no se saca nada. */
const fileIdOf = (storageKey: string): string =>
  createHash("sha256").update(storageKey).digest("hex").slice(0, 32);

/** Un enlace de markdown a una ruta de la app, con o sin título, imágenes incluidas. */
const APP_LINK = /!?\[((?:\\.|[^[\]\\])*)\]\(\s*<?\/[^)\s]*>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;

/** Los enlaces a pantallas de la app llevan ids y a un visitante no le abren: queda su texto. */
export const withoutAppLinks = (text: string): string => text.replace(APP_LINK, "$1");

/** Los assets que hacen falta para la copia: lo que se lee de la base antes de armarla. */
export function assetIdsToShare(
  cards: ShareSource["cards"],
  chosenImages: ShareSource["chosenImages"],
): string[] {
  const ids = new Set(chosenImages.values());
  for (const { content } of cards.values()) for (const id of imagesOf(content)) ids.add(id);
  return [...ids];
}

function imagesOf(content: CardContent): string[] {
  return slidesOf(content).flatMap((slide) => (slide.assetId ? [slide.assetId] : []));
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

export function buildSharedChat(source: ShareSource): SharedCopy {
  const files: Record<string, SharedFileRef> = {};
  const fileUrls: Record<string, string> = {};

  function addFile(file: StoredFile, name: string, ownerUrl: string): string {
    const id = fileIdOf(file.storageKey);
    files[id] = { storageKey: file.storageKey, mimeType: file.mimeType, name };
    fileUrls[id] = ownerUrl;
    return id;
  }

  function addAsset(assetId: string): string | null {
    const asset = source.assets.get(assetId);
    return asset ? addFile(asset, "imagen", assetContentUrl(asset.id)) : null;
  }

  function userPart(part: Record<string, unknown>): SharedPart | null {
    if (part.type === "text") {
      const value = text(part.text).trim();
      return value ? { type: "text", text: value } : null;
    }
    if (part.type === "file") {
      const attachment = source.attachments.get(attachmentIdFromUrl(text(part.url)) ?? "");
      if (!attachment) return null;
      const id = addFile(attachment, attachment.filename, attachmentContentUrl(attachment.id));
      return { type: "file", id, kind: attachment.kind, name: attachment.filename };
    }
    return null;
  }

  function assistantPart(part: Record<string, unknown>): SharedPart | null {
    if (part.type === "text") {
      const value = withoutAppLinks(text(part.text)).trim();
      return value ? { type: "text", text: value } : null;
    }
    if (part.state !== "output-available") return null;
    const output = record(part.output);
    if (CARD_TOOL_TYPES.has(text(part.type))) {
      const card = source.cards.get(text(output.cardId));
      return card ? publication(card.network, card.content) : null;
    }
    if (part.type === IMAGE_TOOL_TYPE) {
      const assetId = source.chosenImages.get(text(output.proposalId));
      const id = assetId ? addAsset(assetId) : null;
      return id ? { type: "image", id } : null;
    }
    return null;
  }

  function publication(network: SocialNetwork, content: CardContent): SharedPart {
    return {
      type: "publication",
      network,
      video:
        content.archetype === "video_script"
          ? {
              hook: content.hook,
              script: content.script,
              recordingNotes: content.recordingNotes ?? null,
            }
          : null,
      text: content.archetype === "text_first" ? content.body : content.caption,
      hashtags: [...content.hashtags],
      images: imagesOf(content).flatMap((assetId) => addAsset(assetId) ?? []),
    };
  }

  const messages: SharedMessage[] = [];
  for (const { role, parts } of source.messages) {
    if (role !== "user" && role !== "assistant") continue;
    const convert = role === "user" ? userPart : assistantPart;
    const shared = (Array.isArray(parts) ? parts : []).flatMap(
      (part: unknown) => convert(record(part)) ?? [],
    );
    // Como en el chat, las imágenes van después del texto que las presenta.
    const ordered = [
      ...shared.filter((part) => part.type !== "image"),
      ...shared.filter((part) => part.type === "image"),
    ];
    if (ordered.length > 0) messages.push({ role, parts: ordered });
  }

  return {
    content: sharedChatContentSchema.parse({ title: source.title, messages }),
    files,
    fileUrls,
  };
}

/** Cambia si cambia cualquier cosa de la copia: lo que se revisó es lo que se comparte. */
export const fingerprintOf = ({ content, files }: SharedCopy): string =>
  createHash("sha256")
    .update(JSON.stringify([content, files]))
    .digest("hex");
