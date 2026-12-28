import {
  buildPostText,
  missingImages,
  NETWORK_LABELS,
  type CardContent,
  type CardImageJob,
  type PublicationCardDto,
} from "@presencia/shared";
import { safeName } from "../chat/attachment-context.js";
import { invalid, isRef, type Unresolved } from "../chat/chat-target.js";

// De qué publicación habla el modelo, y cómo va su imagen (F12.9 PR6, ADR-033). Lo
// usan las tres acciones sobre una publicación y la dieta del chat. Puro: la suite
// cultural lo importa tal cual.

/** El inicio de lo que dice, en una línea. */
export function excerptOf(content: CardContent, max = 90): string {
  const line = buildPostText(content)
    .split("\n")
    .find((text) => text.trim());
  const text = safeName(line ?? "Publicación sin texto");
  if (text.length <= max) return text;
  // En la última palabra que cabe, o a la mitad si es una sola larguísima.
  const cut = safeName(text, max - 1);
  return `${(cut.replace(/\s+\S*$/, "") || cut).replace(/[.,;:]+$/, "")}…`;
}

const OPTIONS_SHOWN = 8;
const listed = (cards: readonly PublicationCardDto[]) =>
  cards
    .slice(-OPTIONS_SHOWN)
    .map(
      ({ id, network, status, content }) =>
        `${id.slice(0, 8)} (${NETWORK_LABELS[network]}${status === "scheduled" ? ", programada" : ""}, «${excerptOf(content, 60)}»)`,
    )
    .join("; ");

/** El id que vino en `borrador`, si es uno. */
export const refOf = (borrador: string | undefined): string | undefined => {
  const ref = borrador?.replace(/^\[|\]$/g, "").trim();
  return ref && isRef(ref) ? ref : undefined;
};

/**
 * La publicación que nombró el modelo entre `cards`: las que empiezan con su id o,
 * si no dijo ninguno, las de este chat. Nunca adivina entre varias.
 */
export function pickCard(
  cards: readonly PublicationCardDto[],
  borrador: string | undefined,
  alsoScheduled = false,
): PublicationCardDto | Unresolved {
  if (refOf(borrador)) {
    if (cards.length === 1) return cards[0]!;
    return invalid(
      cards.length === 0
        ? "no hay ninguna publicación con ese id en borrador. Usa el que ves en este chat o en ver_en_presencia (borradores o programadas)."
        : "hay varias publicaciones que empiezan con ese id. Pásalo completo.",
    );
  }
  // Con las dos juntas no se adivina: «muévela» podría ser cualquiera.
  // Los borradores al final: `listed` enseña las últimas.
  const options = [
    ...(alsoScheduled ? cards.filter(({ status }) => status === "scheduled") : []),
    ...cards.filter(({ status }) => status === "draft"),
  ];
  if (options.length === 1 && !borrador) return options[0]!;
  if (options.length > 0) {
    return invalid(
      `en borrador va el id de la publicación. Las de este chat: ${listed(options)}. Si no es claro cuál quiere, pregúntale.`,
    );
  }
  return invalid(
    "en este chat no hay ningún borrador. Si quiere uno nuevo, pregúntale lo que falte y créalo primero; si habla de uno de otro chat, búscalo con ver_en_presencia (borradores o programadas) y pasa su id.",
  );
}

type WithImage = Pick<PublicationCardDto, "content" | "network"> & {
  imageJob?: CardImageJob | null;
};

export const isGenerating = ({ imageJob }: Pick<WithImage, "imageJob">) =>
  imageJob?.status === "generating";

/** Cómo va la imagen de una publicación, dicho para el modelo. */
export function imageStateOf({ content, imageJob }: WithImage): string {
  if (content.archetype === "video_script") return "es un guion de video: no lleva imagen";
  if (isGenerating({ imageJob })) return "se está generando; todavía no está";
  const missing = missingImages(content);
  const failed =
    missing && imageJob?.status === "blocked"
      ? " (la última vez el generador se negó a dibujarla)"
      : missing && imageJob?.status === "failed"
        ? " (la última vez falló)"
        : "";
  if (missing?.kind === "carousel") {
    return `le faltan las de los slides ${missing.slides.join(", ")} de ${String(missing.total)}${failed}`;
  }
  if (missing) return `todavía no la tiene${failed}`;
  const { length } = content.assetIds;
  if (length === 0) return "no tiene ni describe ninguna";
  return length === 1 ? "ya la tiene" : `ya tiene las ${String(length)}`;
}
