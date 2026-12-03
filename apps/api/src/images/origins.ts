// Los valores de `image_generations.origin` (check `image_generations_origin`).
// Módulo puro: lo importan el repositorio, el servicio y el armado del DTO, y
// un spec no debe arrastrar la base por una constante.

/** La imagen de una card (todas las de antes de F12). */
export const CARD_ORIGIN = "card";
/** F12 PR10: la imagen suelta de "Generar imagen" en Biblioteca. */
export const LIBRARY_ORIGIN = "library";
/** F12 PR11: la imagen suelta de una propuesta del asistente en el chat. */
export const CHAT_ORIGIN = "chat";

/** Si la fila es una suelta (sin card): su estado ES la fila, no un `image_job`. */
export function isLooseOrigin(origin: string): boolean {
  return origin !== CARD_ORIGIN;
}
