/** En Mac los atajos van con ⌘, y Ctrl es de edición de texto (Ctrl+U borra la línea). */
export const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");
