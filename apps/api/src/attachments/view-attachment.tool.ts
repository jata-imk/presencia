import { tool, type ToolSet } from "ai";
import {
  VIEW_ATTACHMENT_TOOL_NAME,
  viewAttachmentInputSchema,
  type ViewAttachmentOutput,
} from "@presencia/shared";
import type { AttachmentsService } from "./attachments.service.js";
import {
  createFileViewer,
  createViewBudget,
  viewLine,
  type DietedView,
  type FileViewOutput,
  type ViewBudget,
  type ViewCopy,
} from "./file-viewer.js";

// F10.11 (ADR-029): la tool `ver_adjunto`. El chat la registra solo cuando
// hay algún adjunto que ya no viaja completo (salió de la ventana de 3 turnos
// o quedó en el resumen); el modelo la llama cuando la descripción no trae el
// detalle que le piden. Los topes, las páginas y lo que lee el modelo son de
// file-viewer.ts, que comparte con `ver_archivo_de_carpeta` (F12.7).

/** El output de la parte después de la dieta. Solo existe del lado del modelo. */
export type ViewAttachmentModelOutput = ViewAttachmentOutput & DietedView;

const COPY: ViewCopy = {
  tag: "adjunto",
  saw: "volviste a ver",
  wasSeen: "se volvió a ver",
  reopen: `vuelve a verlo con ${VIEW_ATTACHMENT_TOOL_NAME}`,
  notFound: (name) =>
    `No encontré el adjunto "${name}" en este chat (puede que se haya quitado al editar un ` +
    "mensaje, o que el nombre no coincida). Díselo al creator y pídele que lo vuelva a " +
    "adjuntar. No inventes lo que no ves.",
  notFoundEarlier: (name) => `[En un turno anterior no se encontró "${name}" en este chat.]`,
  loadFailed: "Díselo al creator y pídele que lo vuelva a adjuntar si hace falta.",
  log: "[adjuntos]",
};

const toView = ({
  attachmentId,
  ...rest
}: ViewAttachmentModelOutput): FileViewOutput & DietedView => ({ id: attachmentId, ...rest });

/** Lo que lee el modelo de una vista que ya no trae el archivo (ver `viewLine`). */
export function viewLineForModel(output: ViewAttachmentModelOutput): string {
  return viewLine(COPY, toView(output));
}

export function buildViewAttachmentTool(deps: {
  userId: string;
  chatId: string;
  // Solo lo que la tool usa: la suite cultural le pasa uno de mentira tipado contra esto.
  service: Pick<AttachmentsService, "findForView" | "modelData">;
  /** F12.7: el tope del mensaje, compartido con `ver_archivo_de_carpeta`. */
  budget?: ViewBudget;
}): ToolSet {
  const { userId, chatId, service } = deps;
  const viewer = createFileViewer({
    copy: COPY,
    budget: deps.budget ?? createViewBudget(),
    find: (ref) => service.findForView(userId, chatId, ref),
    load: async (row) => ({ data: await service.modelData(row), mediaType: row.mimeType }),
  });

  return {
    [VIEW_ATTACHMENT_TOOL_NAME]: tool({
      description:
        "Vuelve a ver un adjunto que el creator mandó antes en este chat (una imagen, un PDF o un " +
        "archivo) y que ya no ves completo: llega como una línea con su descripción, o solo " +
        "nombrado en el resumen. Úsala cuando el creator pregunte por un detalle que esa " +
        "descripción no trae (un texto chico, un precio, un color, una página). No la uses si el " +
        "dato ya está en la descripción o si el adjunto se ve completo en la conversación. " +
        'Recibe el id que trae la línea del adjunto (o su nombre de archivo) y, de un PDF con texto, las páginas ("4" o "3-5"); de un texto largo, la parte ("2").',
      inputSchema: viewAttachmentInputSchema,
      execute: async (input, { abortSignal, toolCallId }): Promise<ViewAttachmentOutput> => {
        abortSignal?.throwIfAborted();
        const { id, ...rest } = await viewer.view(
          { ref: input.adjunto, paginas: input.paginas },
          toolCallId,
        );
        return { attachmentId: id, ...rest };
      },
      toModelOutput: ({ toolCallId, input, output }) =>
        viewer.toModelOutput({
          toolCallId,
          paginas: input.paginas,
          output: toView(output as ViewAttachmentModelOutput),
        }),
    }),
  };
}
