import { useEffect, useRef } from "react";
import { assetContentUrl } from "@presencia/shared";
import { Tooltip } from "../ui/Tooltip.js";

// La tira de versiones de una imagen: nació bajo la imagen de la card
// (F10.6, mock A8) y desde post-F12 PR3 también va en el bloque de imagen del
// chat. Tocar una la vuelve la elegida; qué significa "elegida" lo decide
// quien la usa (la card la guarda en su contenido, el chat en su generación).

export interface VersionStripItem {
  /** Lo que se devuelve al tocarla (el asset en la card, la generación en el chat). */
  id: string;
  assetId: string;
  /** El tooltip y el nombre accesible: "Generada 2", "Más cálida"… */
  label: string;
}

/**
 * Una fila de miniaturas con scroll horizontal: con teclado se recorre con
 * Tab, y la que recibe el foco se trae a la vista. Con menos de `minItems`
 * no pinta nada (con una sola no hay de qué elegir, salvo que se quiera
 * volver a ella desde un intento que falló).
 */
export function VersionStrip({
  items,
  selectedId,
  onPick,
  disabled,
  label = "Versiones",
  minItems = 2,
}: {
  items: VersionStripItem[];
  label?: string;
  selectedId: string | undefined;
  onPick: (id: string) => void;
  disabled: boolean;
  minItems?: number;
}) {
  // La elegida suele ser la más nueva, al final de la fila: en móvil quedaba
  // fuera de la vista. Se trae con el scroll de la fila y no con
  // scrollIntoView, que también movería la página.
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = row.current;
    const button = container?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!container || !button) return;
    const left = button.offsetLeft - container.offsetLeft;
    if (
      left < container.scrollLeft ||
      left + button.offsetWidth > container.scrollLeft + container.clientWidth
    ) {
      container.scrollLeft = left + button.offsetWidth - container.clientWidth;
    }
  }, [selectedId, items.length]);
  if (items.length < minItems) return null;
  return (
    <div className="mt-2.5">
      <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-fg-muted uppercase">
        {label} · {items.length}
      </p>
      <div ref={row} className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <Tooltip key={item.id} label={item.label}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`${item.label}${selected ? " (elegida)" : ""}`}
                disabled={disabled}
                onFocus={(event) =>
                  event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
                }
                onClick={() => {
                  if (!selected) onPick(item.id);
                }}
                className={`size-14 shrink-0 overflow-hidden rounded-md border-2 disabled:opacity-60 ${
                  selected ? "border-primary" : "border-line"
                }`}
              >
                <img
                  src={assetContentUrl(item.assetId)}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
