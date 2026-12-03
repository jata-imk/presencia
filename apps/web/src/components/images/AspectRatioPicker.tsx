import { IMAGE_ASPECT_RATIOS, type ImageAspectRatio } from "@presencia/shared";

// La proporción de una imagen suelta: 1:1, 4:5 o 16:9, cada una con su
// silueta. La usan el modal "Generar imagen" de Biblioteca (F12 PR10b, grande:
// ocupa el ancho del formulario) y el bloque de la imagen del chat (PR 11a-2,
// chico: va junto al botón, como en `rd-image.jsx`).

/** La silueta de cada proporción (14×14, 12×15, 20×12; la chica, a escala). */
const SILHOUETTE: Record<"lg" | "sm", Record<ImageAspectRatio, string>> = {
  lg: { "1:1": "size-3.5", "4:5": "h-[15px] w-3", "16:9": "h-3 w-5" },
  sm: { "1:1": "size-2.5", "4:5": "h-[11px] w-[9px]", "16:9": "h-[9px] w-3.5" },
};

const GROUP = {
  lg: "grid grid-cols-3 gap-[3px] rounded-[10px] border border-line bg-secondary p-[3px]",
  sm: "inline-flex gap-0.5 rounded-lg border border-line bg-secondary p-0.5",
};

const OPTION = {
  lg: "flex h-11 items-center justify-center gap-2 rounded-[7px] font-display text-sm font-semibold transition-colors sm:h-[38px]",
  sm: "flex h-8 items-center gap-1.5 rounded-md px-2.5 font-display text-xs font-semibold transition-colors sm:h-6 sm:px-2",
};

export function AspectRatioPicker({
  value,
  onChange,
  size = "lg",
  disabled = false,
  labelledBy,
  label,
}: {
  value: ImageAspectRatio;
  onChange: (ratio: ImageAspectRatio) => void;
  size?: "lg" | "sm";
  disabled?: boolean;
  /** El id de la etiqueta visible; sin ella, `label` va como aria-label. */
  labelledBy?: string;
  label?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      aria-disabled={disabled || undefined}
      className={`${GROUP[size]} ${disabled ? "opacity-50" : ""}`}
    >
      {IMAGE_ASPECT_RATIOS.map((ratio) => {
        const on = ratio === value;
        return (
          <button
            key={ratio}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(ratio)}
            className={`${OPTION[size]} ${
              on
                ? "bg-card text-brand shadow-sm"
                : `text-fg-secondary ${disabled ? "" : "hover:text-brand"}`
            }`}
          >
            <span
              aria-hidden
              className={`rounded-[2px] border-[1.5px] border-current ${SILHOUETTE[size][ratio]}`}
            />
            {ratio}
          </button>
        );
      })}
    </div>
  );
}
