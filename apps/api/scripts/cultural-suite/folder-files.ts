// Los archivos de la carpeta de un caso (F12.7, ADR-029 addendum): la tool de
// producción (folder-files/view-folder-file.tool.ts) con un servicio de
// mentira que busca entre los del caso, como view-attachment.ts con
// `ver_adjunto`. Lo que se mide es la tool real y el índice real.

import type { ToolSet } from "ai";
import { normalizeAttachmentRef } from "@presencia/shared";
import { sameAttachmentName } from "../../src/attachments/attachment-view.js";
import { createViewBudget } from "../../src/attachments/file-viewer.js";
import type { FolderFileForPrompt } from "../../src/chat/system-prompt.js";
import type { FolderFileWithBytes } from "../../src/folder-files/folder-files.repository.js";
import { buildViewFolderFileTool } from "../../src/folder-files/view-folder-file.tool.js";

/** Un documento de texto de la carpeta del caso. */
export interface SuiteFolderFile {
  id: string;
  filename: string;
  /** Lo que dice el índice: qué hay, nunca el dato que el caso pide. */
  description: string;
  text: string;
}

/** Su línea en el índice, como la arma el chat. */
export function suiteFolderIndex(files: readonly SuiteFolderFile[]): FolderFileForPrompt[] {
  return files.map(({ id, filename, description }) => ({
    id,
    kind: "text",
    filename,
    pages: null,
    description,
    excerpt: null,
  }));
}

function rowOf(file: SuiteFolderFile): FolderFileWithBytes {
  return {
    id: file.id,
    userId: "suite",
    folderId: "suite",
    assetId: null,
    kind: "text",
    filename: file.filename,
    mimeType: "text/plain",
    sizeBytes: file.text.length,
    storageKey: "suite",
    bytesKey: "suite",
    pages: null,
    scanned: false,
    extractedText: file.text,
    truncated: false,
    description: file.description,
    describedAt: null,
    createdAt: new Date(),
  };
}

/** La tool, nueva por corrida: lleva su tope por turno. */
export function suiteFolderFileTools(files: readonly SuiteFolderFile[]): ToolSet {
  return buildViewFolderFileTool({
    userId: "suite",
    chatId: "suite",
    budget: createViewBudget(),
    offered: true,
    service: {
      findForView: (_userId, _chatId, ref) => {
        const wanted = normalizeAttachmentRef(ref);
        const found = files.find(
          (f) => f.id === wanted.toLowerCase() || sameAttachmentName(wanted, f.filename),
        );
        return Promise.resolve(found ? rowOf(found) : null);
      },
      modelData: () => Promise.reject(new Error("Los archivos de la suite son de texto")),
    },
  });
}
