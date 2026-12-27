import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  Loader2,
  Maximize2,
  MoreHorizontal,
  Paintbrush,
  Plus,
  RectangleHorizontal,
  RotateCcw,
  RectangleVertical,
  Sparkles,
  Square,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  assetContentUrl,
  imageStyleDef,
  RESTYLE_CONCURRENCY,
  type CarouselSlide,
  type ImageAspectRatio,
} from "@presencia/shared";
import { slideLabel } from "../../lib/cards/slide-label.js";
import type { CarouselActions, CarouselRestyle } from "../../lib/cards/use-card-controller.js";
import { EmptyImageState, SelectedImage } from "../cards/CardMedia.js";
import { ImageChoices } from "../cards/ImageChoices.js";
import { StyleReferenceRow } from "../cards/StyleReferenceRow.js";
import { StyleReferences } from "../cards/StyleReferences.js";
import { ImageViewer, type ViewerItem } from "../ui/ImageViewer.js";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { Tooltip } from "../ui/Tooltip.js";
import { Segmented } from "./PanelParts.js";

// El carrusel en el modo Editar del panel (F10.6, "Chat Rediseño" §3.3;
// rediseño F10.6.1 tras el recorrido de Jose).
//
// - Una TIRA horizontal de miniaturas (decisión de Jose): siempre una fila,
//   quepan 3 o 10 slides; la grilla de 3 columnas 4:5 no entraba en el ancho
//   default del panel con más de 2 filas.
// - Todo lo que cambia el carrusel vive EN la miniatura: el agarre para
//   arrastrar (grande y siempre visible) y su menú ⋯ con Hacer portada,
//   mover, ver en grande y quitar. Es el patrón accesible de reordenar
//   (Salesforce/Atlassian): el menú es la alternativa al arrastre con teclado
//   y en touch, donde el drag de HTML5 no existe. Las flechas que había en el
//   detalle se quitaron: se leían como "ver la siguiente" y reordenaban.
// - Debajo, el slide elegido con las piezas de imagen de siempre, que
//   `carousel.mediaFor` apunta a ESE slide.

const ASPECT_CLASS: Record<ImageAspectRatio, string> = {
  "4:5": "aspect-[4/5]",
  "1:1": "aspect-square",
  "16:9": "aspect-video",
};

const ASPECT_ICON: Record<ImageAspectRatio, LucideIcon> = {
  "4:5": RectangleVertical,
  "1:1": Square,
  "16:9": RectangleHorizontal,
};

// Ancho de miniatura por el ancho de la TIRA (container query), no de la
// ventana: el panel cambia de ancho con el drawer. Caben 3 en angosto, 4 en el
// ancho default y 5 en el panel ancho (pedido de Jose, F10.6.1); más allá se
// desliza. El % es del ancho de la tira, descontados los huecos de 0.5rem.
const TILE_WIDTH =
  "w-[calc((100%-1rem)/3)] @md:w-[calc((100%-1.5rem)/4)] @2xl:w-[calc((100%-2rem)/5)]";

function priceLabel(percent: number): string {
  return `${percent.toLocaleString("es-MX", { maximumFractionDigits: 1 })}% de tu mes`;
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export function CarouselEditor({ carousel }: { carousel: CarouselActions }) {
  const { slides } = carousel;
  const [selectedId, setSelectedId] = useState<string>(slides[0]!.id);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  // El visor abierto en el slide con este id (null = cerrado).
  const [viewing, setViewing] = useState<string | null>(null);
  // Después de "+ Agregar" el elegido tiene que ser el nuevo, pero su id lo
  // pone la API: se elige el último cuando la card llega con uno más.
  const [addedFrom, setAddedFrom] = useState<number | null>(null);
  useEffect(() => {
    if (addedFrom !== null && slides.length > addedFrom) {
      setSelectedId(slides.at(-1)!.id);
      setAddedFrom(null);
    }
  }, [slides, addedFrom]);

  // El elegido pudo desaparecer (se quitó, otra pestaña): vuelve a la portada.
  const selectedIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === selectedId),
  );
  const selected = slides[selectedIndex]!;
  const media = carousel.mediaFor(selected, selectedIndex);
  const busy = carousel.changing;
  // Mientras se pone o se quita la imagen de referencia no se genera ni se
  // aplica un estilo: se cobraría con el de antes.
  const savingReference = carousel.reference?.saving ?? false;
  const generating = carousel.generatingIds.length > 0;
  const full = slides.length >= carousel.max;

  // La miniatura elegida se trae a la vista DENTRO de la tira (no con
  // scrollIntoView, que también movería el panel). También al cambiar el
  // ORDEN: el slide que se mueve queda elegido (`reorderTo`), así que
  // "Hacer portada" lo manda al inicio y la tira lo sigue.
  // Sin scroll-snap a propósito: al reordenar, Chrome re-alineaba la tira a
  // la miniatura que estaba "enganchada" y escondía la portada nueva tras la
  // orilla izquierda (y cortaba el arrastre que siguiera).
  const order = slides.map((s) => s.id).join();
  const strip = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const row = strip.current;
    const tile = row?.querySelector<HTMLElement>('[data-selected="true"]');
    if (!row || !tile) return;
    const left = tile.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft) row.scrollLeft = left - 8;
    else if (left + tile.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = left + tile.offsetWidth - row.clientWidth + 8;
    }
  }, [selectedId, order]);

  function reorderTo(from: number, to: number) {
    // Con un cambio en camino el orden de acá puede ser viejo, y la API lo
    // rechazaría (409): se espera a que llegue.
    if (busy || from === to || to < 0 || to >= slides.length) return;
    setSelectedId(slides[from]!.id);
    carousel.reorder(move(slides, from, to).map((s) => s.id));
  }

  function onDrop(event: DragEvent, to: number) {
    event.preventDefault();
    if (dragging !== null) reorderTo(dragging, to);
    setDragging(null);
    setOver(null);
  }

  // El visor recorre las imágenes del carrusel (los slides sin imagen no).
  const viewerItems: (ViewerItem & { slideId: string })[] = slides.flatMap((slide, index) =>
    slide.assetId
      ? [
          {
            slideId: slide.id,
            assetId: slide.assetId,
            alt: slide.imagePrompt ?? slideLabel(index),
            label: slideLabel(index),
          },
        ]
      : [],
  );
  const viewerStart = viewerItems.findIndex((item) => item.slideId === viewing);

  return (
    <div className="flex flex-col gap-3">
      <ol
        ref={strip}
        aria-label="Slides del carrusel"
        className={`@container -mx-1 flex [scrollbar-width:thin] gap-2 overflow-x-auto px-1 pt-1 pb-2`}
      >
        {slides.map((slide, index) => (
          <SlideTile
            key={slide.id}
            slide={slide}
            index={index}
            count={slides.length}
            aspect={carousel.aspect}
            selected={slide.id === selected.id}
            generating={carousel.generatingIds.includes(slide.id)}
            busy={busy}
            canRemove={!generating}
            dropTarget={over === index && dragging !== null && dragging !== index}
            onSelect={() => setSelectedId(slide.id)}
            onMove={(to) => reorderTo(index, to)}
            onView={() => setViewing(slide.id)}
            onRemove={() => carousel.remove(slide.id)}
            onDragStart={() => setDragging(index)}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(index);
            }}
            onDragEnd={() => {
              setDragging(null);
              setOver(null);
            }}
            onDrop={(event) => onDrop(event, index)}
          />
        ))}
        {!full && (
          <li className={`${TILE_WIDTH} shrink-0`}>
            <button
              type="button"
              onClick={() => {
                // El nuevo queda elegido, listo para escribirle su prompt.
                setAddedFrom(slides.length);
                void carousel.add().then((ok) => {
                  if (!ok) setAddedFrom(null);
                });
              }}
              disabled={busy}
              className={`flex w-full flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] border-dashed border-line-focus font-display text-[11.5px] font-semibold text-fg-muted transition-colors hover:border-accent hover:bg-tint-plum hover:text-accent disabled:opacity-50 ${ASPECT_CLASS[carousel.aspect]}`}
            >
              <Plus size={18} aria-hidden />
              Agregar
            </button>
          </li>
        )}
      </ol>

      {/* La barra del carrusel: lo que aplica a TODOS los slides. */}
      <div className="flex flex-col gap-2.5 rounded-lg bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <ImageChoices
            style={carousel.style}
            image={carousel.reference?.current}
            onStyleChange={carousel.setStyle}
            generator={carousel.generator}
            disabled={busy || generating || savingReference}
          />
          {carousel.aspectOptions.length > 1 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
              Recorte
              <Segmented<ImageAspectRatio>
                small
                label="Recorte del carrusel"
                value={carousel.aspect}
                // También la ya elegida: vuelve a recortar lo que no esté en ella
                // (una imagen subida o traída de antes de elegir la proporción).
                onChange={(aspect) => carousel.setAspect(aspect)}
                options={carousel.aspectOptions.map((a) => ({
                  value: a,
                  label: a,
                  Icon: ASPECT_ICON[a],
                  disabled: busy || carousel.requesting || generating,
                }))}
              />
            </span>
          )}
          <span className="ml-auto font-display text-xs font-semibold text-fg-secondary">
            {slides.length} de {carousel.max}
          </span>
        </div>
        {carousel.reference && (
          <StyleReferenceRow
            control={carousel.reference}
            disabled={busy || generating || carousel.requesting}
          />
        )}
        <p className="text-[11px] leading-snug text-fg-muted">
          Arrastra las miniaturas para ordenar; ★ la vuelve portada y ⋯ tiene más opciones.
          {carousel.aspectOptions.length > 1 &&
            " Recortar no usa IA ni gasta tu mes; guardamos las originales."}
        </p>
        {carousel.restyle && (
          <RestyleRow
            restyle={carousel.restyle}
            disabled={busy || carousel.requesting || savingReference}
          />
        )}
        {carousel.missingPercent !== null && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={carousel.generateMissing}
              disabled={busy || generating || savingReference || carousel.reference?.current?.gone}
              className="inline-flex min-h-9 flex-wrap items-center justify-center gap-x-2 self-start rounded-[18px] bg-primary px-4 py-1.5 font-display text-[13px] font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <Sparkles size={15} aria-hidden />
                Generar{" "}
                {carousel.missingCount === 1
                  ? "la que falta"
                  : `las ${String(carousel.missingCount)} que faltan`}
              </span>
              <span className="font-medium whitespace-nowrap opacity-80">
                · {priceLabel(carousel.missingPercent)}
              </span>
            </button>
            <StyleReferences references={carousel.missingReferences} />
          </div>
        )}
      </div>

      {/* El slide elegido. */}
      <section aria-label={slideLabel(selectedIndex)} className="rounded-xl border border-line p-3">
        <div className="mb-2.5 flex items-center gap-2">
          {selectedIndex === 0 && <Star size={14} className="text-accent" aria-hidden />}
          <h3 className="font-display text-[13.5px] font-semibold text-fg">
            {slideLabel(selectedIndex)}
          </h3>
          <span className="text-xs text-fg-muted">
            {selectedIndex + 1} de {slides.length}
          </span>
        </div>
        {selected.assetId ? (
          <SelectedImage
            key={`${selected.id}-${selected.assetId}`}
            assetId={selected.assetId}
            alt={selected.imagePrompt ?? "Imagen del carrusel"}
            prompt={selected.imagePrompt}
            media={media}
            onExpand={() => setViewing(selected.id)}
          />
        ) : (
          <EmptyImageState
            key={selected.id}
            // Igual en la portada: un carrusel a medias no se programa, así
            // que el "se publicará solo el texto" de la imagen suelta aquí
            // era falso (prod, 2026-12-23).
            note="Este slide todavía no tiene imagen."
            prompt={selected.imagePrompt}
            media={media}
          />
        )}
      </section>

      {viewing !== null && viewerStart !== -1 && (
        <ImageViewer
          items={viewerItems}
          startIndex={viewerStart}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}

/**
 * Cuánto tarda «Aplicar a todo», en palabras: de 3 en 3, ~35 s por tanda
 * (medido con gpt-image-2, 2026-12-20). Es un techo: GPT Image 2.6 Sunburst
 * tarda de 14 a 30 s por imagen (2026-12-26).
 */
function restyleWait(count: number): string {
  const seconds = Math.ceil(count / RESTYLE_CONCURRENCY) * 35;
  return seconds < 60 ? "menos de un minuto" : `unos ${String(Math.round(seconds / 60))} min`;
}

/**
 * Pulido post-F12.7, PR C: pasar las imágenes del carrusel al estilo del chip,
 * conservando cada una. Aparece al elegir otro estilo; mientras corre dice a
 * qué estilo y cuánto tarda; si alguna no salió, cuántas y que no se cobraron.
 */
export function RestyleRow({ restyle, disabled }: { restyle: CarouselRestyle; disabled: boolean }) {
  const { running, failed, pending } = restyle;
  if (running) {
    return (
      <p role="status" className="flex items-start gap-2 text-xs text-fg-secondary">
        <Loader2
          size={14}
          className="mt-px shrink-0 text-accent motion-safe:animate-spin"
          aria-hidden
        />
        <span>
          Aplicando {imageStyleDef(running.style).name} a{" "}
          {running.count === 1 ? "la imagen" : `las ${String(running.count)} imágenes`}. Tarda{" "}
          {restyleWait(running.count)}.
        </span>
      </p>
    );
  }
  return (
    <>
      {failed && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-warning-border bg-warning-bg px-3 py-2.5 text-xs text-warning-fg"
        >
          <p>
            {failed.count === failed.total
              ? `No se pudo aplicar ${imageStyleDef(failed.style).name}.`
              : `${String(failed.count)} de ${String(failed.total)} no salieron en ${imageStyleDef(failed.style).name}.`}{" "}
            {failed.count === 1 ? "Conserva su imagen" : "Conservan su imagen"} y no se{" "}
            {failed.count === 1 ? "cobró" : "cobraron"}.
          </p>
          <button
            type="button"
            onClick={failed.retry}
            disabled={disabled}
            className="inline-flex min-h-8 flex-wrap items-center gap-x-1.5 self-start rounded-2xl border border-line bg-card px-3 py-1 font-display text-xs font-semibold text-fg hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <RotateCcw size={13} aria-hidden />
              Reintentar {failed.count === 1 ? "la que falta" : `las ${String(failed.count)}`}
            </span>
            {failed.percent !== null && (
              <span className="font-medium whitespace-nowrap opacity-80">
                · {priceLabel(failed.percent)}
              </span>
            )}
          </button>
        </div>
      )}
      {pending && (
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={restyle.apply}
            disabled={disabled}
            className="inline-flex min-h-9 flex-wrap items-center justify-center gap-x-2 self-start rounded-[18px] bg-primary px-4 py-1.5 font-display text-[13px] font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Paintbrush size={15} aria-hidden />
              Aplicar a{" "}
              {restyle.count === 1 ? "la imagen" : `las ${String(restyle.count)} imágenes`}
            </span>
            {restyle.percent !== null && (
              <span className="font-medium whitespace-nowrap opacity-80">
                · {priceLabel(restyle.percent)}
              </span>
            )}
          </button>
          <p className="text-[11px] leading-snug text-fg-muted">
            Pasa {restyle.count === 1 ? "tu imagen" : "cada imagen"} a {imageStyleDef(pending).name}{" "}
            sin cambiar lo que se ve. La anterior queda en sus versiones.
          </p>
        </div>
      )}
    </>
  );
}

const TILE_BUTTON =
  "flex size-7 items-center justify-center rounded-full bg-card/90 text-fg shadow-sm transition-opacity hover:bg-card";

/** Visible siempre en la elegida y en touch; con mouse, al pasar o enfocar. */
function revealClass(selected: boolean): string {
  return selected
    ? ""
    : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100";
}

function SlideTile({
  slide,
  index,
  count,
  aspect,
  selected,
  generating,
  busy,
  canRemove,
  dropTarget,
  onSelect,
  onMove,
  onView,
  onRemove,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
}: {
  slide: CarouselSlide;
  index: number;
  count: number;
  aspect: ImageAspectRatio;
  selected: boolean;
  generating: boolean;
  busy: boolean;
  canRemove: boolean;
  dropTarget: boolean;
  onSelect: () => void;
  onMove: (to: number) => void;
  onView: () => void;
  onRemove: () => void;
  onDragStart: () => void;
  onDragOver: (event: DragEvent) => void;
  onDragEnd: () => void;
  onDrop: (event: DragEvent) => void;
}) {
  const label = slideLabel(index);
  return (
    <li
      data-selected={selected}
      draggable={!busy}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      className={`group relative ${TILE_WIDTH} shrink-0`}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${label}${slide.assetId ? "" : ", sin imagen"}`}
        onClick={onSelect}
        className={`block w-full overflow-hidden rounded-lg bg-tint-plum transition-[outline-color] ${ASPECT_CLASS[aspect]} ${
          selected
            ? "outline-2 outline-offset-2 outline-primary"
            : dropTarget
              ? "outline-2 outline-offset-2 outline-accent outline-dashed"
              : "outline-1 -outline-offset-1 outline-line hover:outline-line-focus"
        }`}
      >
        {slide.assetId ? (
          <img
            src={assetContentUrl(slide.assetId)}
            alt=""
            loading="lazy"
            draggable={false}
            className="size-full object-cover"
          />
        ) : (
          <span className="flex size-full flex-col items-center justify-center gap-1.5 px-2.5 pt-8 pb-10 text-center text-[11px] leading-snug text-fg-muted">
            <ImagePlus size={20} strokeWidth={1.5} aria-hidden />
            <span className="line-clamp-3">{slide.imagePrompt ?? "Sin imagen"}</span>
          </span>
        )}
        {generating && (
          <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-card/70">
            <Loader2
              size={22}
              className="text-accent motion-safe:animate-spin"
              aria-label="Generando"
            />
          </span>
        )}
      </button>

      {/* Insignia: portada o número. */}
      <span className="pointer-events-none absolute top-1.5 left-1.5 inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-md bg-fg/75 px-1.5 font-display text-[11px] font-bold text-fg-inverse">
        {index === 0 ? (
          <>
            <Star size={11} className="fill-current" aria-hidden />
            Portada
          </>
        ) : (
          index + 1
        )}
      </span>

      {/* Atajos directos (además del ⋯): con mouse aparecen al pasar por la
          miniatura o en la elegida; en touch, siempre. */}
      {slide.assetId && (
        <Tooltip label="Ver en grande">
          <button
            type="button"
            aria-label={`Ver ${label} en grande`}
            onClick={onView}
            className={`${TILE_BUTTON} absolute top-1.5 right-1.5 ${revealClass(selected)}`}
          >
            <Maximize2 size={14} aria-hidden />
          </button>
        </Tooltip>
      )}

      {/* Agarre: grande y siempre visible (antes era un ícono de 14 px que
          casi no se veía). Toda la miniatura se arrastra; esto dice que se
          puede. Solo mouse: con teclado y touch está el menú ⋯. */}
      <Tooltip label="Arrastra para reordenar">
        <span
          aria-hidden
          className={`absolute bottom-1.5 left-1.5 hidden size-7 items-center justify-center rounded-full bg-card/90 text-fg-secondary shadow-sm sm:flex ${
            busy ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing"
          }`}
        >
          <GripVertical size={16} />
        </span>
      </Tooltip>

      {index > 0 && (
        <Tooltip label="Hacer portada">
          <button
            type="button"
            aria-label={`Hacer portada ${label}`}
            disabled={busy}
            onClick={() => onMove(0)}
            className={`${TILE_BUTTON} absolute right-10 bottom-1.5 disabled:cursor-not-allowed disabled:opacity-50 ${revealClass(selected)}`}
          >
            <Star size={14} aria-hidden />
          </button>
        </Tooltip>
      )}

      <Menu placement="bottom-end">
        {/* El tooltip va en un span: Menu.Trigger no recibe ref de afuera. */}
        <Tooltip label="Opciones">
          <span className="absolute right-1.5 bottom-1.5 flex">
            <Menu.Trigger
              aria-label={`Opciones de ${label}`}
              className={`${TILE_BUTTON} aria-expanded:bg-card`}
            >
              <MoreHorizontal size={16} aria-hidden />
            </Menu.Trigger>
          </span>
        </Tooltip>
        <Menu.Content className={`${MENU_CONTENT_CLASS} w-52`}>
          <Menu.Item
            className={MENU_ITEM_CLASS}
            disabled={busy || index === 0}
            onClick={() => onMove(0)}
          >
            <Star size={14} aria-hidden />
            Hacer portada
          </Menu.Item>
          <Menu.Item
            className={MENU_ITEM_CLASS}
            disabled={busy || index === 0}
            onClick={() => onMove(index - 1)}
          >
            <ArrowLeft size={14} aria-hidden />
            Mover a la izquierda
          </Menu.Item>
          <Menu.Item
            className={MENU_ITEM_CLASS}
            disabled={busy || index === count - 1}
            onClick={() => onMove(index + 1)}
          >
            <ArrowRight size={14} aria-hidden />
            Mover a la derecha
          </Menu.Item>
          <Menu.Item className={MENU_ITEM_CLASS} disabled={!slide.assetId} onClick={onView}>
            <Maximize2 size={14} aria-hidden />
            Ver en grande
          </Menu.Item>
          <div className="my-1 border-t border-line" role="separator" />
          <Menu.Item
            className={`${MENU_ITEM_CLASS} text-error-fg`}
            disabled={busy || !canRemove}
            onClick={onRemove}
          >
            <Trash2 size={14} aria-hidden />
            Quitar slide
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </li>
  );
}
