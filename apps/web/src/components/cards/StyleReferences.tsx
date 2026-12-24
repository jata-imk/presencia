import { assetContentUrl } from "@presencia/shared";
import { Tooltip } from "../ui/Tooltip.js";

/** Un slide del carrusel que va como referencia de estilo al generar otro. */
export interface StyleReference {
  assetId: string;
  /** "Portada" o "Slide 3": dónde está en el carrusel. */
  label: string;
}

/**
 * «Con el estilo de:» y las imágenes del carrusel que va a ver el generador,
 * junto al botón que las usa: el creator sabe de dónde saldrá el estilo antes
 * de gastar. Son las mismas que manda la API (shared `styleReferencesFor`). Sin
 * ninguna no se pinta nada: el slide sale solo con su texto, como siempre.
 */
export function StyleReferences({ references }: { references: readonly StyleReference[] }) {
  if (references.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-left">
      <span className="text-[11px] leading-snug text-fg-muted">Con el estilo de:</span>
      <ul className="flex gap-1.5" aria-label="Imágenes de las que toma el estilo">
        {references.map(({ assetId, label }) => (
          <li key={assetId} className="flex">
            <Tooltip label={label}>
              <img
                src={assetContentUrl(assetId)}
                alt={label}
                loading="lazy"
                className="size-9 rounded-md bg-tint-plum object-cover outline-1 -outline-offset-1 outline-line"
              />
            </Tooltip>
          </li>
        ))}
      </ul>
    </div>
  );
}
