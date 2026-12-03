import { randomUUID } from "node:crypto";
import { tool, type ToolSet } from "ai";
import {
  CREATE_IMAGE_TOOL_NAME,
  IMAGE_PROPOSALS_PER_TURN,
  createImageInputSchema,
  type CreateImageOutput,
} from "@presencia/shared";
import { imageProposalForModel, type CreateImageModelOutput } from "../chat/image-context.js";

// F12 PR11a-2b (ADR-026, addendum "proponer no es ejecutar"): la tool
// `crear_imagen`. PROPONE una imagen suelta; no la genera ni la cobra. Lo que
// devuelve `execute` es la propuesta que guarda la parte del mensaje y que la
// web pinta como un bloque con "Generar" (ImageProposalBlock). La imagen se
// genera fuera del loop del modelo, cuando el creator da clic (POST
// chats/:chatId/image-generations), aunque sea días después.
//
// Por qué no la aprobación del AI SDK (`toolApproval`): `convertToModelMessages`
// descarta las partes en `approval-requested` anteriores al último mensaje del
// creator, así que una propuesta sin clic desaparecería para el modelo en
// cuanto él escribe otra cosa; y aprobar ejecuta dentro de un turno nuevo del
// modelo. La propuesta tiene que vivir días y generarse sin turno.
//
// Sin dependencias a propósito: no tiene cómo tocar la base. La suite cultural
// la usa tal cual. El tope (IMAGE_PROPOSALS_PER_TURN) se cuenta en el closure:
// un build por turno, como leer_enlace.
//
// `toModelOutput` corre en este turno y en los siguientes
// (convertToModelMessages con estas tools). En este, la parte no trae estado:
// es la propuesta recién hecha. En los siguientes, la dieta
// (chat/image-context.ts `withLiveImages`) ya le pegó el estado de hoy.

export function buildCreateImageTool(): ToolSet {
  let proposals = 0;
  return {
    [CREATE_IMAGE_TOOL_NAME]: tool({
      description:
        "Propone una imagen suelta, sin publicación: un fondo, una portada, una ilustración o " +
        "una idea visual que el creator te pida. No la genera: el creator ve tu descripción y la " +
        'proporción en el chat, puede editarlas, y la genera él con "Generar" si quiere (gasta su ' +
        "cuota). No la uses para la imagen de un borrador: esa se genera desde el borrador. Escribe " +
        "la descripción como lo que se debe ver (tema, composición, colores, luz), sin estilo de " +
        `artista. Como máximo ${String(IMAGE_PROPOSALS_PER_TURN)} por mensaje, solo si te pide opciones.`,
      inputSchema: createImageInputSchema,
      execute: ({ descripcion, proporcion }, { abortSignal }): Promise<CreateImageOutput> => {
        abortSignal?.throwIfAborted();
        if (proposals >= IMAGE_PROPOSALS_PER_TURN) {
          return Promise.resolve({ proposalId: null, limite: true });
        }
        proposals += 1;
        return Promise.resolve({
          proposalId: randomUUID(),
          description: descripcion,
          aspectRatio: proporcion,
          proposedAt: new Date().toISOString(),
        });
      },
      toModelOutput: ({ output }) => ({
        type: "text",
        value: imageProposalForModel(output as CreateImageModelOutput),
      }),
    }),
  };
}
