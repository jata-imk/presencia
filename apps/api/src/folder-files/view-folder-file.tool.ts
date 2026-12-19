import { tool, type ToolSet } from "ai";
import {
  VIEW_FOLDER_FILE_TOOL_NAME,
  viewFolderFileInputSchema,
  type ViewFolderFileOutput,
} from "@presencia/shared";
import {
  createFileViewer,
  type DietedView,
  type ViewBudget,
  type ViewCopy,
} from "../attachments/file-viewer.js";
import type { FolderFilesService } from "./folder-files.service.js";

// F12.7 (ADR-029, addendum): la tool `ver_archivo_de_carpeta`. El índice de
// los archivos viaja en el prompt (system-prompt.ts, folderFilesLayer) y el
// modelo abre el que necesita. Los topes, las páginas y lo que lee el modelo
// son de attachments/file-viewer.ts, los mismos que `ver_adjunto`.

const COPY: ViewCopy = {
  tag: "archivo_de_carpeta",
  saw: "abriste",
  wasSeen: "se abrió",
  reopen: `vuelve a abrirlo con ${VIEW_FOLDER_FILE_TOOL_NAME}`,
  notFound: (name) =>
    `No hay ningún archivo "${name}" en la carpeta de este chat (puede que lo hayan quitado, o que ` +
    "el nombre no coincida). Revisa el índice de archivos de la carpeta; si no está, díselo al creator. " +
    "No inventes lo que no ves.",
  notFoundEarlier: (name) =>
    `[En un turno anterior no se encontró "${name}" en la carpeta de este chat.]`,
  loadFailed: "Díselo al creator.",
  log: "[carpetas]",
};

export function buildViewFolderFileTool(deps: {
  userId: string;
  chatId: string;
  // Solo lo que la tool usa: la suite cultural le pasa uno de mentira tipado contra esto.
  service: Pick<FolderFilesService, "findForView" | "modelData">;
  /** El tope del mensaje, compartido con `ver_adjunto`. */
  budget: ViewBudget;
  /**
   * Si este turno le da la tool al modelo. Con `false` solo sirve para leer lo
   * que abrió en turnos anteriores (el chat salió de la carpeta, o ya no tiene
   * archivos): su línea no lo invita a usar una tool que no tiene.
   */
  offered: boolean;
}): ToolSet {
  const { userId, chatId, service } = deps;
  const viewer = createFileViewer({
    copy: deps.offered ? COPY : { ...COPY, reopen: null },
    budget: deps.budget,
    find: (ref) => service.findForView(userId, chatId, ref),
    load: (row) => service.modelData(row),
  });

  return {
    [VIEW_FOLDER_FILE_TOOL_NAME]: tool({
      description:
        "Abre un archivo que el creator guardó en la carpeta de este chat y lee su contenido: un " +
        "documento o una imagen. El índice de archivos de la carpeta dice qué hay en cada uno. Úsala " +
        "cuando necesites un dato que puede estar en uno (un precio, un horario, una regla de la " +
        "marca, cómo se ve algo). No la uses si el dato ya está en la conversación. Recibe el id que " +
        'trae el índice (o el nombre del archivo) y, de un PDF con texto, las páginas ("4" o "3-5"); ' +
        'de un texto largo, la parte ("2").',
      inputSchema: viewFolderFileInputSchema,
      execute: async (input, { abortSignal, toolCallId }): Promise<ViewFolderFileOutput> => {
        abortSignal?.throwIfAborted();
        const { id, ...rest } = await viewer.view(
          { ref: input.archivo, paginas: input.paginas },
          toolCallId,
        );
        return { fileId: id, ...rest };
      },
      toModelOutput: ({ toolCallId, input, output }) => {
        const { fileId, ...rest } = output as ViewFolderFileOutput & DietedView;
        return viewer.toModelOutput({
          toolCallId,
          paginas: input.paginas,
          output: { id: fileId, ...rest },
        });
      },
    }),
  };
}
