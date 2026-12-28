// Conversaciones de varios turnos para la suite (F10.11). Un caso de releer
// necesita que el adjunto ya haya salido de la ventana (o del todo, al
// resumen), y eso solo pasa con turnos anteriores. Se arma por el mismo
// camino que el chat de producción: los bytes por `processAttachment`, el
// contexto por `assembleContext` (resumen, dieta de adjuntos, techo) y las
// imágenes como `data:` (`withAttachmentBytes`, lo que hace `materialize`).

import { randomUUID } from "node:crypto";
import { convertToModelMessages, type ModelMessage, type ToolSet, type UIMessage } from "ai";
import {
  attachmentIdsIn,
  withAttachmentBytes,
  type AttachmentForContext,
} from "../../src/chat/attachment-context.js";
import { loadSuiteAttachment } from "./attachments.js";
import { suiteViewAttachmentTools, type ViewableFile } from "./view-attachment.js";
import { imageStateOf } from "../../src/cards/draft-target.js";
import { longDateTime } from "../../src/cards/schedule-request.js";
import type { LiveCard } from "../../src/chat/context-diet.js";
import type { SuiteDraft } from "./draft-world.js";
import { assembleContext } from "../../src/chat/context-builder.js";
import {
  APP_ACTION_TOOL_NAME,
  CARD_ARCHETYPE_TOOLS,
  CREATE_IMAGE_TOOL_NAME,
  type AppActionName,
  type ImageAspectRatio,
} from "@presencia/shared";
import type { LiveAction } from "../../src/assistant-actions/action-context.js";
import { proposalWith } from "../../src/test-support/proposal-images.js";
import type { ReferenceAttachment } from "../../src/images/find-reference.js";
import type { HistorySummary } from "../../src/chat/history-window.js";

/**
 * Un archivo de la conversación, con la descripción que ya le habría puesto
 * `content_digest`. Se carga igual que un `SuiteAttachment` (attachments.ts).
 */
export interface SuiteFile {
  filename: string;
  build: () => Promise<Uint8Array>;
  /** La descripción guardada. Sin ella (un adjunto del mensaje actual), `null`. */
  description?: string;
}

export interface SuiteTurn {
  role: "user" | "assistant";
  text: string;
  attachments?: SuiteFile[];
  /**
   * F12 PR11b: una respuesta que propuso una imagen (crear_imagen), con el
   * part real de la tool, sin generar. El caso "¿me la das?" la necesita.
   */
  imageProposal?: {
    id: string;
    description: string;
    aspectRatio: ImageAspectRatio;
    /** Pulido post-F12.7: ya se generó y está lista; de ella puede partir otra. */
    generated?: boolean;
  };
  /** F12.9: una respuesta que dejó la tarjeta de un cambio en la app; con `done`, ya confirmada. */
  appAction?: { id: string; accion: AppActionName; resumen: string; done?: string };
  /** F12.9 PR6: un borrador que creó esa respuesta. */
  draft?: SuiteDraft;
}

/** Un archivo como lo busca crear_imagen. */
export type SuiteReferenceFile = ReferenceAttachment & { filename: string };

export interface SuiteConversation {
  /** Los mensajes anteriores al del caso, en orden. */
  history: SuiteTurn[];
  /**
   * El resumen de la compactación: cubre `history` hasta `summaryThrough`
   * (índice del último mensaje resumido, una respuesta). Lo de antes ya no
   * viaja; el modelo solo ve este texto.
   */
  summary?: { text: string; through: number };
}

const SUITE_CAP_TOKENS = 120_000;

/**
 * El mensaje del caso con su conversación, ya como lo recibe el modelo, y
 * una nota por adjunto que dice cómo viajó (completo, como su línea o solo
 * nombrado en el resumen).
 */
export async function messagesWithHistory(
  conversation: SuiteConversation,
  text: string,
  current: SuiteFile[] = [],
  tools?: ToolSet,
): Promise<{
  messages: ModelMessage[];
  notes: string[];
  /** F12 PR11b: la conversación como UIMessage (la tool de imagen lee el último mensaje y las propuestas). */
  history: UIMessage[];
  /** Pulido post-F12.7: los archivos de la conversación, para `referencia`. */
  files: SuiteReferenceFile[];
  /** Los ids de las propuestas que ya tienen imagen. */
  generated: string[];
  /**
   * F10.11: la tool ver_adjunto, si el chat de producción la daría (hay
   * adjuntos fuera de la vista). Una fábrica: cada corrida lleva su tope.
   */
  tools: () => ToolSet;
}> {
  const rows = new Map<string, AttachmentForContext>();
  const loaded = new Map<string, string | null>();
  const names = new Map<string, string>();
  const viewable: ViewableFile[] = [];
  const files: SuiteReferenceFile[] = [];
  const images = new Map<string, ReturnType<typeof proposalWith>>();
  const actions = new Map<string, LiveAction>();
  const liveCards = new Map<string, LiveCard>();

  const partsOf = async (turn: SuiteTurn): Promise<UIMessage["parts"]> => {
    const parts: UIMessage["parts"] = [];
    for (const file of turn.attachments ?? []) {
      const { processed, row, dataUrl, part } = await loadSuiteAttachment(
        await file.build(),
        file.filename,
        file.description ?? null,
      );
      names.set(row.id, file.filename);
      viewable.push({ row, mimeType: processed.mimeType, dataUrl });
      const { kind, width, height } = processed;
      files.push({ id: row.id, filename: file.filename, kind, width, height });
      rows.set(row.id, row);
      loaded.set(row.id, dataUrl);
      parts.push(part);
    }
    if (turn.text) parts.push({ type: "text", text: turn.text });
    if (turn.imageProposal) {
      const { id, description, aspectRatio, generated } = turn.imageProposal;
      if (generated) images.set(id, proposalWith({ requestId: id, description, aspectRatio }));
      parts.push({
        type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
        toolCallId: `call-${id.slice(0, 8)}`,
        state: "output-available",
        input: { descripcion: description, proporcion: aspectRatio },
        output: {
          proposalId: id,
          description,
          aspectRatio,
          proposedAt: "2026-12-02T18:00:00.000Z",
        },
      });
    }
    if (turn.draft) {
      const { id, network, content, status = "draft", scheduledAt } = turn.draft;
      liveCards.set(id, {
        content,
        status,
        imagen: imageStateOf({ content, network }),
        ...(scheduledAt
          ? { programadaPara: longDateTime(new Date(scheduledAt), "America/Merida") }
          : {}),
      });
      const { toolName } = CARD_ARCHETYPE_TOOLS.find((def) => def.archetype === content.archetype)!;
      parts.unshift({
        type: `tool-${toolName}`,
        toolCallId: `call-${id.slice(0, 8)}`,
        state: "output-available",
        input: {},
        output: { cardId: id, network, status, content },
      });
    }
    if (turn.appAction) {
      const { id, accion, resumen, done } = turn.appAction;
      actions.set(id, { status: done ? "done" : "pending", result: done ?? null });
      parts.unshift({
        type: `tool-${APP_ACTION_TOOL_NAME}`,
        toolCallId: `call-${id.slice(0, 8)}`,
        state: "output-available",
        input: { accion, pedido: "" },
        output: { estado: "propuesta", accionId: id, accion, resumen },
      });
    }
    return parts;
  };

  const history: UIMessage[] = [];
  for (const turn of [
    ...conversation.history,
    { role: "user" as const, text, attachments: current },
  ]) {
    history.push({ id: randomUUID(), role: turn.role, parts: await partsOf(turn) });
  }

  const summaryAt = conversation.summary?.through;
  const summary: HistorySummary | null =
    conversation.summary && summaryAt !== undefined
      ? {
          blocks: [
            { summary: conversation.summary.text, throughCreatedAt: "2026-10-27T18:00:00Z" },
          ],
          throughMessageId: history[summaryAt]!.id,
          cards: [],
        }
      : null;

  // Lo del resumen ya no se carga en producción (attachmentIdsForContext): da
  // igual pasarle la fila, porque assembleContext quita esos mensajes.
  const context = assembleContext(
    history,
    summary,
    liveCards,
    SUITE_CAP_TOKENS,
    rows,
    new Map(),
    images,
    actions,
  );
  // Cómo viajó cada uno: un texto completo ya no es una parte `file` (la
  // dieta lo vuelve <adjunto>), así que lo que se busca es su línea.
  const summarized = new Set(
    summaryAt === undefined ? [] : attachmentIdsIn(history.slice(0, summaryAt + 1)),
  );
  const travelled = JSON.stringify(context.messages);
  const notes = [...names].map(([id, filename]) =>
    summarized.has(id)
      ? `\`${filename}\`: quedó en el tramo resumido; el modelo solo ve el resumen.`
      : travelled.includes(`[Adjunto de antes (`) && travelled.includes(`\\"${filename}\\", id:`)
        ? `\`${filename}\`: fuera de la ventana, viaja como su línea de descripción.`
        : `\`${filename}\`: viaja completo (en la ventana).`,
  );

  return {
    messages: await convertToModelMessages(withAttachmentBytes(context.messages, loaded), {
      tools,
    }),
    notes,
    history,
    files,
    generated: [...images.keys()],
    tools: () => (context.hiddenAttachments ? suiteViewAttachmentTools(viewable) : {}),
  };
}
