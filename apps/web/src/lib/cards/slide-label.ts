/** Cómo se nombra un slide del carrusel por su lugar (0 = la portada). */
export function slideLabel(index: number): string {
  return index === 0 ? "Portada" : `Slide ${String(index + 1)}`;
}
