import {
  ASSET_UPLOAD_MAX_BYTES,
  IMAGE_JOB_STALE_MS,
  type CardImageJob,
  formatBytes,
  isAssetUploadMimeType,
  type CardContent,
  type SocialNetwork,
} from "@presencia/shared";

/**
 * Por qué un archivo no se puede subir, o `null` si sí. Se revisa antes de
 * mandarlo para no hacer esperar una subida de 14 MB que la API va a
 * rechazar; la API revisa de nuevo, y es la que manda.
 */
export function imageFileProblem(file: Pick<File, "type" | "size">): string | null {
  if (!isAssetUploadMimeType(file.type)) {
    return "Ese archivo no es una imagen JPG, PNG o WebP.";
  }
  if (file.size > ASSET_UPLOAD_MAX_BYTES) {
    return `El límite es ${formatBytes(ASSET_UPLOAD_MAX_BYTES)}. Tu archivo pesa ${formatBytes(file.size)}. Prueba comprimirlo o sube uno más pequeño.`;
  }
  return null;
}

/** La imagen elegida de la card, si tiene. Hoy una sola: el carrusel no es de F10. */
export function selectedAssetId(content: CardContent): string | undefined {
  return content.assetIds[0];
}

/**
 * Qué le pasa a la publicación si no lleva imagen, dicho como es. Instagram
 * la exige (la API no deja programar sin ella); Facebook no, y sin imagen
 * publica solo el texto — antes la card decía "necesita" también para
 * Facebook, y era mentira.
 */
export function missingImageNote(network: SocialNetwork): string {
  if (network === "instagram") return "Instagram necesita una imagen para poder programar.";
  if (network === "facebook") return "Si no agregas una, se publicará solo el texto.";
  return "La imagen es opcional en esta red.";
}

/**
 * El trabajo de imagen como hay que mostrarlo AHORA. La API ya da por muerto
 * uno que lleva "generando" más de IMAGE_JOB_STALE_MS, pero solo cuando la card
 * se vuelve a pedir: si el worker murió a la mitad nadie escribe la card, el
 * stream no trae nada y el navegador se quedaría con los botones apagados.
 * Mismo corte, del lado del navegador.
 */
export function effectiveImageJob(job: CardImageJob | null, now: number): CardImageJob | null {
  if (job?.status !== "generating") return job;
  return now - Date.parse(job.startedAt) > IMAGE_JOB_STALE_MS ? { ...job, status: "failed" } : job;
}

/**
 * F10.6: los slides (1-based) de un carrusel que todavía no tienen imagen.
 * Un carrusel a medias no se programa (la API lo rechaza): al programar, el
 * drawer pregunta si se generan o se quitan (missing-plan.ts).
 */
export function missingSlides(content: CardContent): number[] {
  if (content.archetype === "video_script" || !content.slides) return [];
  return content.slides.flatMap((slide, i) => (slide.assetId ? [] : [i + 1]));
}

/**
 * Las imágenes que la card ya dice que lleva y todavía no tiene. En un
 * carrusel, cada slide sin imagen (la API no programa uno a medias, tenga
 * prompt o no); en una imagen suelta, la que trae `imagePrompt` y no se ha
 * generado. `null` si no le falta ninguna.
 *
 * `draftPrompt`: la descripción que el creator escribió en el editor y todavía
 * no está en la card (image-draft-store.ts). También es una imagen que espera.
 *
 * No dice CÓMO se va a llenar (generada, subida, traída de Biblioteca): eso
 * lo decide quien la muestra.
 */
export type MissingImages =
  { kind: "carousel"; slides: number[]; total: number } | { kind: "single" };

export function missingImages(content: CardContent, draftPrompt?: string): MissingImages | null {
  if (content.archetype === "video_script") return null;
  if (content.slides) {
    const slides = missingSlides(content);
    return slides.length > 0 ? { kind: "carousel", slides, total: content.slides.length } : null;
  }
  const described = [content.imagePrompt, draftPrompt].some((prompt) => prompt?.trim());
  return described && content.assetIds.length === 0 ? { kind: "single" } : null;
}

/** Cuántas imágenes faltan, para sumar las de varias cards. */
export function missingImageCount(missing: MissingImages | null): number {
  if (!missing) return 0;
  return missing.kind === "carousel" ? missing.slides.length : 1;
}

/**
 * El aviso de la card cuando le faltan imágenes que ya trae descritas.
 * Antes decía «Sin imagen: se publicará solo el texto» también en un
 * carrusel de Facebook con sus tres prompts (prod, 2026-12-23): falso, porque
 * la card sí las trae y un carrusel a medias no se programa.
 */
export function missingImagesNotice(network: SocialNetwork, missing: MissingImages): string {
  if (missing.kind === "carousel") {
    const { slides, total } = missing;
    const which =
      slides.length === total
        ? `Faltan las ${String(total)} imágenes del carrusel.`
        : slides.length === 1
          ? `Falta la imagen del slide ${enumerateSlides(slides)}.`
          : `Faltan las imágenes de los slides ${enumerateSlides(slides)}.`;
    // «Antes de programar» ya no: el drawer las genera o quita esos slides.
    return `${which} Genéral${slides.length === 1 ? "a" : "as"} ahora o elige qué hacer al programar.`;
  }
  if (network === "instagram") {
    return "Esta publicación va con imagen y falta generarla. Instagram la necesita para publicar.";
  }
  return "Esta publicación va con imagen y falta generarla. Sin ella, se publicará solo el texto.";
}

/**
 * La imagen que hace de portada en una miniatura. En un carrusel es la del
 * slide 1, no la primera de `assetIds`: si al slide 1 le falta la suya,
 * `assetIds[0]` es la del slide 2 y la miniatura mostraba como portada una
 * imagen que no lo es, junto al aviso de que falta el slide 1.
 */
export function coverAssetId(content: CardContent): string | undefined {
  if (content.archetype !== "video_script" && content.slides) return content.slides[0]?.assetId;
  return content.assetIds[0];
}

/** "3", "3 y 5", "2, 4 y 6". */
export function enumerateSlides(numbers: number[]): string {
  const list = numbers.map(String);
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} y ${list.at(-1)!}`;
}
