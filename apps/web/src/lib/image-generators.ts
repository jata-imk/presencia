import type { ImageGeneratorDto, SetImageGeneratorBody } from "@presencia/shared";
import { showToast } from "../stores/toast-store.js";
import { ApiError, apiFetch } from "./api.js";
import { forgetImagesConfig, withGeneratorList } from "./use-images-config.js";

/**
 * Para qué es mejor un generador, para ir dentro de una frase ("mejor para
 * fotos y ediciones"). Es lo que midió el bake-off; sin fuerte medido, nada.
 */
export function strengthPhrase(strength: string | null): string | null {
  return strength && `mejor para ${strength.charAt(0).toLowerCase()}${strength.slice(1)}`;
}

/** La misma frase sola: "Mejor para fotos y ediciones". */
export function strengthNote(strength: string | null): string | null {
  const phrase = strengthPhrase(strength);
  return phrase && `M${phrase.slice(1)}`;
}

/**
 * Lo vuelve el predeterminado del creator y lo dice. Contesta si se guardó; si
 * no, el aviso ya salió. `isLatest`: con varios guardados en fila, solo avisa el
 * último.
 */
export async function saveDefaultGenerator(
  { id, name }: Pick<ImageGeneratorDto, "id" | "name">,
  isLatest: () => boolean = () => true,
): Promise<boolean> {
  try {
    await withGeneratorList(
      apiFetch<SetImageGeneratorBody>("/api/images/generator", {
        method: "PUT",
        body: { generator: id } satisfies SetImageGeneratorBody,
      }),
    );
    forgetImagesConfig();
    if (isLatest()) {
      showToast({
        title: `Guardado. Haremos tus imágenes con ${name}.`,
        tone: "success",
        durationMs: 2600,
      });
    }
    return true;
  } catch (e) {
    if (isLatest()) {
      showToast({
        title: "No se guardó el generador",
        description: e instanceof ApiError ? e.message : "Revisa tu conexión e inténtalo de nuevo.",
      });
    }
    return false;
  }
}
