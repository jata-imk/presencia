import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/react";
import { useLayoutEffect } from "react";

/** El texto seleccionado: dónde se ve, y un elemento que lo contiene. */
export interface TextAnchor {
  getBoundingClientRect: () => DOMRect;
  contextElement: Element;
}

// Motor de la barra que sale sobre un texto seleccionado — la quinta clase de
// flotante del repo (ADR-015). Su ancla no es un elemento sino un pedazo de texto, que
// cambia de lugar y de tamaño con cada tecla. No es `Menu`: no cuelga de un botón y no
// se queda con el foco, porque se sigue escribiendo con ella a la vista. Tampoco es
// `Tooltip`: se le da clic y se recorre con el teclado.
//
// Solo la posiciona. Cuándo sale, cuándo se va y qué hace cada tecla lo decide quien
// tiene el texto: la barra y su caja se reparten el foco.
export function useSelectionToolbar(anchor: TextAnchor) {
  const { refs, floatingStyles } = useFloating({
    placement: "top",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  useLayoutEffect(() => {
    refs.setPositionReference(anchor);
  }, [refs, anchor]);

  return { setFloating: refs.setFloating, floatingStyles };
}
