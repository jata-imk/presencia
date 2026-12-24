import { GoneException } from "@nestjs/common";
import { z } from "zod";
import { IMAGE_REFERENCE_USES, type ImageReference } from "@presencia/shared";
import type { ImageGenerationRow } from "./image-generations.repository.js";

// Pulido post-F12.7 (ADR-025): la imagen del chat de la que parte otra. Puede
// ser un adjunto del creator o una imagen que ya se generó en el chat.
//
// La regla que cuida todo esto: si la imagen de partida no está, no se genera
// y se dice. Nunca se dibuja de cero en silencio, que era justo la queja de
// Jose (pidió cambiar su foto y salió otra). Por eso "no tiene referencia" y
// "tenía y ya no está" son dos respuestas distintas.

/** La referencia de una propuesta o de una fila: cuál es, que no tiene, o que la tenía y ya no está. */
export type StoredReference = ImageReference | "none" | "gone";

const referenceSchema = z.union([
  z.object({ use: z.enum(IMAGE_REFERENCE_USES), attachmentId: z.uuid() }),
  z.object({ use: z.enum(IMAGE_REFERENCE_USES), assetId: z.uuid() }),
]);

/** La que guardó el part de la propuesta. Una que no se entiende cuenta como perdida, no como ausente. */
export function referenceOfOutput(output: unknown): StoredReference {
  const reference = (output as { reference?: unknown } | null)?.reference;
  if (reference === undefined || reference === null) return "none";
  const parsed = referenceSchema.safeParse(reference);
  return parsed.success ? parsed.data : "gone";
}

/**
 * La de una generación. `reference_use` sin ninguno de los dos ids: la imagen
 * se borró (los dos son SET NULL).
 */
export function referenceOfRow(
  row: Pick<ImageGenerationRow, "referenceUse" | "referenceAttachmentId" | "parentAssetId">,
): StoredReference {
  if (!row.referenceUse) return "none";
  const use = row.referenceUse as ImageReference["use"];
  if (row.referenceAttachmentId) return { use, attachmentId: row.referenceAttachmentId };
  if (row.parentAssetId) return { use, assetId: row.parentAssetId };
  return "gone";
}

/**
 * La imagen de partida ya no está. Un 410 y no un 409: el bloque del chat
 * trata el 409 como "vuelve a intentar", y esto no se arregla reintentando. La
 * card manda su propio mensaje (STYLE_REFERENCE_GONE): ahí se elige otra o se
 * quita, sin pedirla de nuevo.
 */
export class ImageReferenceGoneException extends GoneException {
  constructor(
    message = "La imagen de la que partía ya no está. Adjúntala de nuevo y pídela otra vez.",
  ) {
    super(message);
  }
}
