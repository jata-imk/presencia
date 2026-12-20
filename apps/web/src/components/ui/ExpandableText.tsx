import { useLayoutEffect, useRef, useState } from "react";

// Un texto recortado a unas líneas con "Ver más". Nació en el detalle de
// Analíticas; desde el pulido post-F12.7 también lo usan el texto alternativo
// de una imagen y la descripción del bloque de imagen del chat.

const CLAMP = {
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
} as const;

export function ExpandableText({
  text,
  lines,
  className = "",
}: {
  text: string;
  /** Cuántas líneas se ven antes de "Ver más". */
  lines: keyof typeof CLAMP;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [clipped, setClipped] = useState(false);
  const box = useRef<HTMLParagraphElement>(null);

  // Se mide al pintar y cuando cambia el ancho: en un panel que se estrecha,
  // un texto que cabía deja de caber. También al llegar la fuente: recortado,
  // el alto no cambia y el observador no se entera.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || open) return;
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    measure();
    void document.fonts.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, open, lines]);

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <p
        ref={box}
        className={`max-w-full wrap-anywhere whitespace-pre-line ${className} ${open ? "" : CLAMP[lines]}`}
      >
        {text}
      </p>
      {(clipped || open) && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="font-display text-xs font-semibold text-accent hover:underline"
        >
          {open ? "Ver menos" : "Ver más"}
        </button>
      )}
    </div>
  );
}
