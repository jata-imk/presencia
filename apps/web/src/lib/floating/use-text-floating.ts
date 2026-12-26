import type { EditorView } from "@codemirror/view";
import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/react";
import { useLayoutEffect } from "react";

// Motor de lo que sale sobre un pedazo de texto de la caja del chat: la barra de formato
// y la tarjeta de un enlace — la quinta clase de flotante del repo (ADR-015). Su ancla no
// es un elemento sino un tramo de texto, que cambia de lugar y de tamaño con cada tecla.
// No es `Menu`: no cuelga de un botón y no se queda con el foco, porque se sigue
// escribiendo con ella a la vista. Tampoco es `Tooltip`: se le da clic y se recorre con el
// teclado.
//
// Solo la posiciona. Cuándo sale, cuándo se va y qué hace cada tecla lo decide quien
// tiene el texto: lo que flota y su caja se reparten el foco.
export function useTextFloating(view: EditorView, { from, to }: { from: number; to: number }) {
  const { refs, floatingStyles } = useFloating({
    placement: "top",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  useLayoutEffect(() => {
    refs.setPositionReference({
      getBoundingClientRect: () => textRect(view, from, to),
      contextElement: view.contentDOM,
    });
  }, [refs, view, from, to]);

  return { setFloating: refs.setFloating, floatingStyles };
}

/** Dónde se ve un tramo de texto, sin lo que quedó fuera de la caja al hacer scroll. */
function textRect(view: EditorView, from: number, to: number): DOMRect {
  const box = view.scrollDOM.getBoundingClientRect();
  // `null`: está tan lejos que ni se pintó.
  const start = view.coordsAtPos(from, 1);
  const end = view.coordsAtPos(to, -1);
  const inBox = (y: number) => Math.min(Math.max(y, box.top), box.bottom);
  const top = inBox(start?.top ?? box.top);
  const bottom = inBox(end?.bottom ?? box.bottom);
  const isOneLine = start && end && end.top < start.bottom;
  const [left, right] = isOneLine ? [start.left, end.right] : [box.left, box.right];
  return new DOMRect(left, top, right - left, bottom - top);
}
