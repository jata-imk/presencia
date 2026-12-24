import type { CardContent, CardImageJob, PublicationCardDto } from "@presencia/shared";
import { card, CONTENIDO, IMAGEN_DEMO } from "./cards.js";

// Cards con imágenes pendientes, para las historias de programar (2026-12-24).
// Los textos y los estados salen de missing-plan.ts, igual que en la app.

/** Un slide: con imagen, con su descripción, o sin ninguna de las dos. */
type Lugar = "imagen" | "descrito" | "vacio";

export function carrusel(...lugares: Lugar[]): CardContent {
  const slides = lugares.map((lugar, i) => ({
    id: `a1b2c3d4-0000-4000-8000-00000000000${String(i + 1)}`,
    ...(lugar === "vacio" ? {} : { imagePrompt: "Una plancha de marquesitas en la noche." }),
    ...(lugar === "imagen" ? { assetId: IMAGEN_DEMO } : {}),
  }));
  return {
    ...CONTENIDO.instagram,
    slides,
    assetIds: lugares.filter((lugar) => lugar === "imagen").map(() => IMAGEN_DEMO),
  };
}

export const idDeSlide = (n: number) => `a1b2c3d4-0000-4000-8000-00000000000${String(n)}`;

/** Un trabajo de imagen. "Generando" va en el futuro: a los 5 min se daría por muerto. */
export function trabajo(over: Partial<CardImageJob> = {}): CardImageJob {
  return {
    id: "job-demo",
    status: "generating",
    kind: "generate",
    aspectRatio: "4:5",
    assetIds: [],
    startedAt: "2099-01-01T00:00:00.000Z",
    ...over,
  };
}

/** Su imagen de referencia se borró: no se puede generar hasta elegir otra. */
export const REFERENCIA_BORRADA = { available: false, assetIds: [] };

export const instagram = (content: CardContent, over: Partial<PublicationCardDto> = {}) =>
  card("ig", { content, ...over });

export const facebook = (content: CardContent, over: Partial<PublicationCardDto> = {}) =>
  card("fb", { network: "facebook", content, ...over });

export const linkedin = (over: Partial<PublicationCardDto> = {}) =>
  card("li", {
    network: "linkedin",
    content: { ...CONTENIDO.linkedin, imagePrompt: "Una libreta con la semana planeada." },
    ...over,
  });
