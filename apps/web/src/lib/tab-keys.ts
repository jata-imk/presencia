// A qué pestaña llevan las teclas en una fila de tabs (components/ui/Tabs.tsx),
// según el patrón de WAI-ARIA: las flechas dan la vuelta, Inicio y Fin van a
// los extremos.

type Tecla = Pick<KeyboardEvent, "key" | "repeat" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;

/** Desde `from`, la que tiene el foco. `null`: la tecla no es de la fila y sigue su curso. */
export function tabForKey<T extends string>(
  ids: readonly T[],
  from: T,
  { key, repeat, altKey, ctrlKey, metaKey, shiftKey }: Tecla,
): T | null {
  // Alt+← (⌘← en Mac) es el «Atrás» del navegador.
  if (altKey || ctrlKey || metaKey || shiftKey) return null;
  const index = ids.indexOf(from);
  if (index === -1) return null;
  let next: T | undefined;
  if (key === "ArrowRight") next = ids[(index + 1) % ids.length];
  else if (key === "ArrowLeft") next = ids[(index - 1 + ids.length) % ids.length];
  else if (key === "Home") next = ids[0];
  else if (key === "End") next = ids.at(-1);
  if (next === undefined) return null;
  // Dejarla presionada no gira por las tabs: cada cambio reescribe la URL, y
  // Safari truena si se reescribe unas cien veces seguidas. Se queda donde
  // está en vez de `null`, que dejaría al navegador desplazar la página.
  return repeat ? from : next;
}
