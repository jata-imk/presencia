import {
  buildPostText,
  IMAGE_JOB_STALE_MS,
  NETWORK_TEXT_LIMITS,
  type PublicationCardDto,
} from "@presencia/shared";
import { Thumb } from "../cards/CompactCard.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { cardPreviewText } from "../cards/card-text.js";
import { useEffect, useState } from "react";
import {
  coverAssetId,
  effectiveImageJob,
  enumerateSlides,
  missingImages,
  missingSlides,
} from "../../lib/cards/card-image.js";

// F12 PR12: la vista previa de lo que se va a programar, arriba del drawer
// (Chat Part 3.html → DrawerPreviewSingle y DrawerBatchRow). Cambia por
// arquetipo, como la card del chat: una visual se reconoce por su imagen, un
// guion por su hook y un post de texto por su texto. Antes era un resumen
// igual para todas, sin miniatura y con el prefijo que lee el modelo
// ("post de texto — …").
//
// El diseño trae un "Editar …" al pie de cada una. No va en V1 (Jose,
// 2026-12-03): el drawer se abre desde la card, que ya es el editor, y cada
// lugar desde el que se abre (chat, panel, selección, Calendario) pediría un
// destino distinto.

/** Lo que dice el encabezado del drawer bajo el título. */
export function previewSubtitle(cards: PublicationCardDto[]): string | null {
  const [first] = cards;
  if (!first) return null;
  const label = NETWORK_META[first.network].label;
  if (cards.length === 1) return `${label} · ${formatLabel(first)}`;
  // Se pueden programar juntas dos publicaciones de la misma red: ahí
  // "Multi-red" mentiría.
  const networks = new Set(cards.map((card) => card.network)).size;
  return networks === 1
    ? `${label} · ${String(cards.length)} publicaciones`
    : `Multi-red · ${String(networks)} redes`;
}

function formatLabel(card: PublicationCardDto): string {
  const { content } = card;
  if (content.archetype === "video_script") return "Guion de video";
  if (content.slides) return "Carrusel";
  return content.archetype === "visual_first" ? "Post de feed" : "Post de texto";
}

export function DrawerPreview({ cards }: { cards: PublicationCardDto[] }) {
  const now = useStaleTick(cards);
  const [only] = cards;
  if (cards.length === 1 && only) return <PreviewSingle card={only} now={now} />;
  return (
    <div className="flex flex-col gap-2">
      {cards.map((card) => (
        <PreviewBatchRow key={card.id} card={card} now={now} />
      ))}
    </div>
  );
}

/**
 * Un trabajo "generando" cuyo worker murió no manda ningún evento: se da por
 * fallido al cumplirse IMAGE_JOB_STALE_MS (`effectiveImageJob`). Este timer
 * vuelve a pintar a esa hora para que la miniatura deje de girar, igual que
 * la card del chat (`useCardController`).
 */
function useStaleTick(cards: PublicationCardDto[]): number {
  const [now, setNow] = useState(() => Date.now());
  const due = cards
    .map((card) => card.imageJob)
    .filter((job) => job?.status === "generating")
    .map((job) => Date.parse(job!.startedAt) + IMAGE_JOB_STALE_MS)
    .reduce((min, t) => Math.min(min, t), Infinity);
  useEffect(() => {
    if (!Number.isFinite(due)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(due - Date.now(), 0) + 500);
    return () => clearTimeout(timer);
  }, [due]);
  return Math.max(now, Date.now());
}

/**
 * Lo que `Thumb` necesita de una card. A diferencia de la card del chat, la
 * insignia cuenta slides (ver abajo); la portada es la del slide 1, así que en
 * un carrusel sin imagen ahí no hay insignia.
 */
function thumbProps(card: PublicationCardDto, now: number) {
  const { content } = card;
  return {
    kind: content.archetype,
    assetId: coverAssetId(content),
    // Slides, como la línea de al lado ("Carrusel · 3 slides"): con imágenes
    // la miniatura decía "1/2" junto a "3 slides" en un carrusel a medias
    // (review del PR 14). Lo que falta lo dice el aviso de abajo.
    images: content.archetype !== "video_script" ? (content.slides?.length ?? 0) : 0,
    generating: effectiveImageJob(card.imageJob, now)?.status === "generating",
  };
}

function NetworkName({ card, size = 12 }: { card: PublicationCardDto; size?: number }) {
  const meta = NETWORK_META[card.network];
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <meta.Logo size={size} />
      <span className="truncate text-xs font-semibold" style={{ color: meta.color }}>
        {meta.label}
      </span>
    </span>
  );
}

function PreviewSingle({ card, now }: { card: PublicationCardDto; now: number }) {
  const { content } = card;
  const text = cardPreviewText(content);

  if (content.archetype === "video_script") {
    return (
      <div className="rounded-lg border border-ai-border bg-ai-bg px-3.5 py-3">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="font-display text-[11px] font-bold tracking-wide text-fg uppercase">
            Hook
          </span>
          <NetworkName card={card} />
        </div>
        <p className="line-clamp-3 font-display text-[13px] leading-snug font-semibold text-brand">
          {text}
        </p>
      </div>
    );
  }

  const thumb = thumbProps(card, now);
  const slides = content.slides?.length ?? 0;

  if (content.archetype === "visual_first") {
    return (
      <div className="rounded-lg border border-line bg-tint-plum px-3 py-2.5">
        <div className="flex items-start gap-2.5">
          <Thumb {...thumb} size={48} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <NetworkName card={card} />
              {slides > 0 && (
                <span className="ml-auto shrink-0 text-[11px] text-fg-muted">
                  Carrusel · {slides} slides
                </span>
              )}
            </div>
            <p className="line-clamp-2 text-xs leading-normal text-fg">{text}</p>
          </div>
        </div>
        <Warnings card={card} />
      </div>
    );
  }

  // text_first: la imagen es opcional, así que la miniatura solo aparece
  // cuando hay una (o va en camino) o si es carrusel; un ícono de texto junto
  // al texto no dice nada.
  const length = buildPostText(content).length;
  const limit = NETWORK_TEXT_LIMITS[card.network];
  const showThumb = Boolean(thumb.assetId) || thumb.generating || slides > 0;
  return (
    <div className="rounded-lg border border-line bg-tint-plum px-3 py-2.5">
      <div className="flex items-start gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <NetworkName card={card} />
            <span className="ml-auto shrink-0 text-[11px] text-fg-muted tabular-nums">
              {slides > 0 && `Carrusel · ${String(slides)} slides · `}
              <span className={length > limit ? "font-semibold text-error" : undefined}>
                {length.toLocaleString("es-MX")} / {limit.toLocaleString("es-MX")}
              </span>
            </span>
          </div>
          <p className="line-clamp-3 text-xs leading-normal text-fg">{text}</p>
        </div>
        {showThumb && <Thumb {...thumb} size={48} />}
      </div>
      <Warnings card={card} />
    </div>
  );
}

const ARCHETYPE_TAG: Record<PublicationCardDto["content"]["archetype"], string> = {
  visual_first: "Visual",
  video_script: "Guion",
  text_first: "Texto",
};

function PreviewBatchRow({ card, now }: { card: PublicationCardDto; now: number }) {
  return (
    <div className="rounded-lg border border-line bg-tint-plum px-3 py-2.5">
      <div className="flex items-start gap-2.5">
        <Thumb {...thumbProps(card, now)} size={40} />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <NetworkName card={card} />
            <span className="ml-auto shrink-0 font-display text-[10px] font-semibold tracking-wide text-accent uppercase">
              {ARCHETYPE_TAG[card.content.archetype]}
            </span>
          </div>
          <p className="line-clamp-2 text-xs leading-normal text-fg-secondary">
            {cardPreviewText(card.content)}
          </p>
        </div>
      </div>
      <Warnings card={card} />
    </div>
  );
}

/** Lo que conviene saber antes de programar, dicho aquí y no descubierto después. */
function Warnings({ card }: { card: PublicationCardDto }) {
  const missing = missingSlides(card.content);
  // Una imagen suelta que la card describe y no tiene: falta generarla, no
  // "no lleva imagen".
  const undrawn = missingImages(card.content)?.kind === "single";
  return (
    <>
      {undrawn && (
        <p className="mt-1.5 text-[11px] text-warning">
          {card.network === "instagram"
            ? "Falta generar la imagen: Instagram la necesita para programar."
            : "Falta generar la imagen: sin ella, se publicará solo el texto."}
        </p>
      )}
      {/* Facebook sin imagen no falla: publica solo el texto (ticket de F10). */}
      {card.network === "facebook" &&
        card.content.assetIds.length === 0 &&
        missing.length === 0 &&
        !undrawn && (
          <p className="mt-1.5 text-[11px] text-warning">Sin imagen: se publicará solo el texto.</p>
        )}
      {/* F10.6: un carrusel a medias no se programa; se dice qué falta antes del clic. */}
      {missing.length > 0 && (
        <p role="alert" className="mt-1.5 text-[11px] text-error">
          Faltan imágenes en {missing.length === 1 ? "el slide" : "los slides"}{" "}
          {enumerateSlides(missing)}. Genéralas o súbelas antes de programar.
        </p>
      )}
    </>
  );
}
