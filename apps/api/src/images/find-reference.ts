import {
  IMAGE_ASPECT_RATIOS,
  normalizeAttachmentRef,
  type ImageAspectRatio,
  type ImageReference,
  type ImageReferenceProblem,
  type StyleReference,
} from "@presencia/shared";
import { nearestAspect } from "./image-fit.js";

// La imagen del chat que nombra el modelo (ADR-026, "la imagen de la que
// parte"). Nació dentro de `crear_imagen`; desde el 2026-12-24 la comparten las
// tools de borrador (`referenciaEstilo`), para que «esta imagen» quiera decir
// lo mismo en las dos: las mismas imágenes, el mismo id y las mismas dudas.
//
// Sin Nest ni `env`, como la tool: la suite cultural la importa tal cual.

/** Una propuesta de un mensaje anterior de este chat (image-context.ts `earlierProposalsIn`). */
export interface EarlierProposal {
  proposalId: string;
  description: string;
  aspectRatio: ImageAspectRatio;
  /**
   * Con lo que se generó la última vez, si el creator la editó en la web
   * antes de darle "Generar". Es lo que el modelo ve como "se generó con
   * otra descripción" (image-context.ts), así que copiarlo también es ESA.
   */
  generated?: { description: string; aspectRatio: ImageAspectRatio };
  /** La imagen de la que parte, si alguna. */
  reference?: ImageReference;
  /** El último generador con que se pidió, o el del chip con que nació. */
  generator?: string;
  /**
   * Su imagen de hoy (la versión elegida), si tiene: de ella puede partir otra.
   * `versions`: los ids de todas sus versiones vivas, la elegida incluida.
   */
  image?: { assetId: string; aspectRatio: ImageAspectRatio; versions: readonly string[] };
  /** Por qué no tiene imagen, si no es que nunca se generó: se dibuja ahora, o no se pudo leer. */
  imageUnavailable?: "generando" | "desconocida";
}

/** Un adjunto enviado en el chat, con lo que la tool necesita para partir de él. */
export interface ReferenceAttachment {
  id: string;
  kind: string;
  width: number | null;
  height: number | null;
}

/** La imagen de partida, ya encontrada, con la proporción que le queda. */
export interface FoundReference {
  target: StyleReference;
  aspectRatio: ImageAspectRatio | null;
  /** Si es una generada aquí: todas sus versiones (son la misma imagen para el creator). */
  versions?: readonly string[];
}

export interface ReferenceSources {
  earlier: readonly EarlierProposal[];
  /**
   * Busca un adjunto de ESTE chat por su id o su nombre (`ambigua`: varias
   * imágenes se llaman así). Sin él, solo se parte de imágenes generadas.
   */
  findAttachment?: (ref: string) => Promise<ReferenceAttachment | "ambigua" | null>;
}

export type ReferenceFinder = (ref: string) => Promise<FoundReference | ImageReferenceProblem>;

/** La propuesta anterior que cita el modelo: su id corto (o entero), sin ambigüedad. */
export function findEarlier(
  earlier: readonly EarlierProposal[],
  ref: string,
): EarlierProposal | null {
  const key = ref.trim().toLowerCase();
  if (key.length < 8) return null;
  const matches = earlier.filter((p) => p.proposalId.startsWith(key));
  return matches.length === 1 ? matches[0]! : null;
}

/**
 * La imagen que nombra el modelo: una generada en el chat (por el id corto de
 * su propuesta) o un adjunto suyo. No se adivina: si no está, se dice. Nunca
 * lanza: una consulta que falla es `desconocida`.
 */
export function referenceFinder({ earlier, findAttachment }: ReferenceSources): ReferenceFinder {
  return async (ref) => {
    const wanted = normalizeAttachmentRef(ref);
    const proposal = findEarlier(earlier, wanted);
    if (proposal) {
      const { image } = proposal;
      return image
        ? {
            target: { assetId: image.assetId },
            aspectRatio: image.aspectRatio,
            versions: image.versions,
          }
        : (proposal.imageUnavailable ?? "sin-imagen");
    }
    const attachment = await findAttachment?.(wanted).catch((error: unknown) => {
      console.error("[images] no se pudo buscar la imagen de partida:", error);
      return "desconocida" as const;
    });
    if (typeof attachment === "string") return attachment;
    if (attachment?.kind !== "image") return "no-encontrada";
    const { id, width, height } = attachment;
    return {
      target: { attachmentId: id },
      aspectRatio: width && height ? nearestAspect(width, height, IMAGE_ASPECT_RATIOS) : null,
    };
  };
}
