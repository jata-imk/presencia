import { Tooltip } from "../ui/Tooltip.js";

/** Una imagen que va como referencia de estilo al generar un slide. */
export interface SentStyleReference {
  src: string;
  /** "Tu imagen" si la eligió el creator, o qué slide es: "Portada", "Slide 3". */
  label: string;
}

/**
 * «Con el estilo de:» y las imágenes que va a ver el generador, junto al botón
 * que las usa: el creator sabe de dónde saldrá el estilo antes de gastar. Son
 * las mismas que manda la API y en ese orden: la que eligió para la card, si
 * hay, y los otros slides del mismo estilo (shared `styleReferencesFor`). Sin
 * ninguna no se pinta nada: el slide sale solo con su texto, como siempre.
 */
export function StyleReferences({ references }: { references: readonly SentStyleReference[] }) {
  if (references.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-left">
      <span className="text-[11px] leading-snug text-fg-muted">Con el estilo de:</span>
      <ul className="flex gap-1.5" aria-label="Imágenes de las que toma el estilo">
        {references.map(({ src, label }) => (
          <li key={src} className="flex">
            <Tooltip label={label}>
              <img
                src={src}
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
