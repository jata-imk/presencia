import {
  describedEmptySlides,
  joinActionTitle,
  missingImageRequest,
  missingImages,
  NETWORK_LABELS,
  requestedImages,
  undescribedSlides,
  type GenerateCardImageBody,
  type GeneratorsConfig,
  type PublicationCardDto,
} from "@presencia/shared";
import type { PreparedAction } from "../assistant-actions/action-registry.js";
import { excerptOf, isGenerating } from "../cards/draft-target.js";
import { invalid } from "../chat/chat-target.js";

// `generar_imagenes` (F12.9 PR6): qué se le pide al generador para las imágenes que
// le faltan a un borrador, y qué dice la tarjeta. Pide lo mismo que el botón del
// panel (`missingImageRequest`). Puro: la suite cultural lo importa tal cual.

export interface DraftImagesData {
  cardId: string;
  /** Lo que se debe ver, si el borrador no lo decía o el creator lo cambió. */
  descripcion: string | null;
  /** Cuántas dijo la tarjeta: al hacerlo no se gastan más. */
  count: number;
}

/** El pedido de hoy: el borrador pudo cambiar desde la tarjeta. */
export function draftImagesRequest(
  card: PublicationCardDto,
  descripcion: string | null,
  config: GeneratorsConfig,
): GenerateCardImageBody | null {
  const single = card.content.archetype !== "video_script" && !card.content.slides;
  return missingImageRequest(
    card,
    single && descripcion && card.content.assetIds.length === 0 ? { prompt: descripcion } : {},
    config,
  );
}

export interface DraftImagesInputs {
  card: PublicationCardDto;
  descripcion: string | undefined;
  config: GeneratorsConfig;
  /** Qué porcentaje de la cuota del mes gastan esas imágenes; null si no le alcanza. */
  percentOf: (count: number) => Promise<number | null>;
}

export async function draftImagesProposal({
  card,
  descripcion,
  config,
  percentOf,
}: DraftImagesInputs): Promise<PreparedAction<DraftImagesData>> {
  const { content, network } = card;
  if (content.archetype === "video_script") {
    return invalid("es un guion de video: no lleva imagen, lo graba él.");
  }
  if (card.status !== "draft" && card.status !== "failed") {
    return invalid(
      "esa publicación ya está programada o publicada. Para cambiarle la imagen, primero cancela él la programación en el Calendario.",
    );
  }
  if (isGenerating(card)) {
    return { kind: "unchanged", reason: "ya se está generando. Aparece sola en el borrador." };
  }
  if (card.styleReferenceState && !card.styleReferenceState.available) {
    return invalid(
      "la imagen de la que iba a tomar el estilo ya se borró. En el borrador puede elegir otra o quitarla.",
    );
  }
  const described = descripcion?.trim() || null;
  const request = draftImagesRequest(card, described, config);
  const count = requestedImages(request);
  if (!request) {
    if (content.assetIds.length > 0 && !missingImages(content)) {
      return {
        kind: "unchanged",
        reason: "ya tiene su imagen. Para otra versión, que use «Regenerar» en el borrador.",
      };
    }
    return invalid(
      content.slides
        ? `los slides ${undescribedSlides(content.slides).join(", ")} no dicen qué imagen llevan. La escribe él en el borrador, o te manda sus fotos.`
        : "el borrador no dice qué imagen lleva. Descríbela tú en descripcion, a partir de lo que dice la publicación.",
    );
  }
  const percent = await percentOf(count);
  if (percent === null) {
    return invalid(
      `no le alcanza la cuota del mes para ${count === 1 ? "esa imagen" : `esas ${String(count)} imágenes`}. Puede poner una suya, o ver su plan en [Créditos y plan](/configuracion/plan).`,
    );
  }
  const undescribed = content.slides
    ? content.slides.filter(({ assetId }) => !assetId).length -
      describedEmptySlides(content.slides).length
    : 0;
  const what = count === 1 ? "la imagen" : `las ${String(count)} imágenes`;
  return {
    kind: "ready",
    data: { cardId: card.id, descripcion: described, count },
    title: joinActionTitle({
      title: `Generar ${what} de tu borrador de ${NETWORK_LABELS[network]} (${percent < 1 ? "menos del 1" : String(percent)}% de tu cuota del mes)`,
      detail: [
        `«${excerptOf(content)}»`,
        ...(undescribed > 0
          ? [
              `${undescribed === 1 ? "Un slide no dice" : `${String(undescribed)} slides no dicen`} qué imagen lleva y se queda sin ella.`,
            ]
          : []),
      ].join("\n"),
      warnings: [],
    }),
  };
}
