import { useEffect, useState, type RefObject } from "react";

export interface ScrollEdges {
  left: boolean;
  right: boolean;
}

/**
 * Si una fila con scroll horizontal tiene más escondido a cada lado. La
 * galería de Estilo visual lo usa para apagar sus flechas en las orillas.
 * Nació en la tira del carrusel (F10.6.1) para desvanecer la orilla con más;
 * ese desvanecido se quitó en el pulido post-F12.7 (a Jose no le gustó): el
 * corte a media tarjeta y el contador ya dicen que hay más.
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
