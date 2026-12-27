import { costOf } from "../../src/ai/model-prices.js";
import type { ImageResult } from "../../src/images/image-provider.js";
import { splitModelId } from "../gasto-local.js";

// Lo que costó una imagen de una prueba, con las imágenes de entrada a su
// tarifa. `model-prices.ts` cobra toda la entrada de los GPT Image como texto
// ($5 por millón) y la de imagen es $8: en el reporte de gasto es una diferencia
// chica, pero aquí el costo es parte de lo que se mide.

const EXTRA_POR_TOKEN_DE_IMAGEN = (8 - 5) / 1e6;

/** Los tokens de imagen de la entrada, si el proveedor los reporta aparte del texto (OpenAI). */
export function imageTokensOf(raw: unknown): number | null {
  const images = (
    raw as { providerMetadata?: { openai?: { images?: { imageTokens?: number }[] } } } | undefined
  )?.providerMetadata?.openai?.images;
  return images?.[0]?.imageTokens ?? null;
}

/** Dólares, o null si el modelo no tiene precio en la tabla. */
export function costoReal(modelId: string, result: ImageResult): number | null {
  const enTexto = costOf({
    ...splitModelId(modelId),
    inputTokens: result.usage?.inputTokens ?? 0,
    outputTokens: result.usage?.outputTokens ?? 0,
    imagesCount: result.kind === "image" ? 1 : 0,
  });
  if (enTexto === null) return null;
  return enTexto + (imageTokensOf(result.providerRaw) ?? 0) * EXTRA_POR_TOKEN_DE_IMAGEN;
}
