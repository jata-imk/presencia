import { useEffect, useState, type RefObject } from "react";

export interface ScrollEdges {
  left: boolean;
  right: boolean;
}

/**
 * Qué orilla de una fila con scroll horizontal tiene más escondido. Esa se
 * desvanece (`edgeFadeClass`), para que un corte a media tarjeta se lea como
 * "hay más" y no como un error. Nació en la tira del carrusel (F10.6.1) y
 * desde el pulido post-F12.7 también la usa la galería de Estilo visual.
 *
 * `count` es cuántas piezas hay: al cambiar, se vuelve a medir (el ancho de la
 * fila no cambia, así que el ResizeObserver no se entera).
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>, count: number): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({ left: false, right: false });
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () => {
      const left = row.scrollLeft > 2;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [ref, count]);
  return edges;
}

export function edgeFadeClass({ left, right }: ScrollEdges): string {
  return `${left ? "mask-l-from-[calc(100%-2.5rem)]" : ""} ${
    right ? "mask-r-from-[calc(100%-2.5rem)]" : ""
  }`;
}
