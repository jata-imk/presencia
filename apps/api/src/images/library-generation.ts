import {
  IMAGE_JOB_STALE_MS,
  imageStyleDef,
  type ImageAspectRatio,
  type ImageAuthorDto,
  type ImageStyle,
  type LibraryGenerationDto,
  type LibraryGenerationStatus,
} from "@presencia/shared";
import type { ImageGenerationRow } from "./image-generations.repository.js";
import { knownGenerator, sameGenerator } from "./image-models.js";
import { CHAT_ORIGIN } from "./origins.js";

// F12 PR10: la imagen suelta vista por el navegador. Una sola ruta arma el
// objeto (la usan el controller y el listener del stream), así el POST, el
// GET y el evento `image-batch` nunca se desalinean.
//
// Sin card no hay `image_job`: el estado ES la fila. Una pendiente más vieja
// que IMAGE_JOB_STALE_MS se da por fallida aunque nadie la haya liquidado
// todavía, la misma regla que la card: el worker se pudo reiniciar a la
// mitad, y el modal no puede quedarse "generando" para siempre.

/** Si una fila pendiente ya se dio por muerta. */
export function isStale(row: Pick<ImageGenerationRow, "createdAt">, now: number): boolean {
  return now - row.createdAt.getTime() > IMAGE_JOB_STALE_MS;
}

function statusOf(row: ImageGenerationRow, now: number): LibraryGenerationStatus {
  switch (row.status) {
    case "pending":
      return isStale(row, now) ? "failed" : "generating";
    case "succeeded":
      // Liquidada con éxito pero sin asset: el asset se borró de Biblioteca
      // después. Se entregó (y casi siempre se cobró: una vencida que terminó
      // tarde se guarda sin cobro), así que no es una falla (F12 PR11: el
      // bloque del chat diría "no se cobró").
      return row.assetId ? "done" : "deleted";
    case "blocked":
      return "blocked";
    case "failed":
      return "failed";
  }
}

export function toLibraryGeneration(
  row: ImageGenerationRow,
  now: number = Date.now(),
): LibraryGenerationDto {
  const status = statusOf(row, now);
  return {
    id: row.id,
    batchId: row.batchId,
    status,
    origin: row.origin === CHAT_ORIGIN ? "chat" : "library",
    chatId: row.chatId,
    requestId: row.requestId,
    // La suelta siempre guarda lo que pidió el creator; el compuesto es el
    // último recurso para no mandar una descripción vacía.
    description: row.description ?? row.prompt,
    aspectRatio: row.aspectRatio as ImageAspectRatio,
    style: imageStyleDef(row.style as ImageStyle | null).id,
    generator: generatorOfSlot(row.providerSlot),
    ...whoDrew(row),
    assetId: status === "done" ? row.assetId : null,
    createdAt: row.createdAt.toISOString(),
    settledAt: row.settledAt?.toISOString() ?? null,
    chosenAt: row.chosenAt?.toISOString() ?? null,
  };
}

/**
 * El generador que se pidió, según `provider_slot`: el id de su modelo. Null
 * en las filas de antes del 2026-12-26, que guardaron su posición en la lista
 * ("1", "2"…) o "primary" | "alternate": con la lista de hoy ya no dicen cuál
 * fue. Un id siempre lleva su proveedor ("openai:…").
 */
export function generatorOfSlot(slot: string): string | null {
  return slot.includes(":") ? slot : null;
}

/** Lo que hace falta de una fila para saber quién dibujó. */
export type DrawnRow = Pick<ImageGenerationRow, "status" | "providerSlot" | "provider" | "model">;

/**
 * Quién dibujó una imagen, y en lugar de quién si fue un respaldo de la cadena.
 *
 * Solo una que salió lo dice: la fila nace con el proveedor del que se pidió y
 * se corrige al liquidar. El generador de mentira firma "fake", que no es nadie:
 * se presenta como el que se pidió. Y una fila que guardó una posición en vez de
 * un id sabe quién la hizo, pero no en lugar de quién.
 */
export function whoDrew(row: DrawnRow): ImageAuthorDto {
  if (row.status !== "succeeded") return { drawnBy: null, insteadOf: null };
  const asked = generatorOfSlot(row.providerSlot);
  const nameOf = (id: string | null) => (id ? (knownGenerator(id)?.name ?? null) : null);
  if (row.provider === "fake") return { drawnBy: nameOf(asked), insteadOf: null };
  const drew = `${row.provider}:${row.model}`;
  return {
    drawnBy: nameOf(drew),
    insteadOf: asked && !sameGenerator(asked, drew) ? nameOf(asked) : null,
  };
}
