import type { ImageAspectRatio, ImageGeneratorDto } from "@presencia/shared";
import type { SharedV4ProviderOptions } from "@ai-sdk/provider";
import {
  DEFAULT_IMAGE_MODEL_ID,
  parseModelChain,
  type ProviderId,
} from "../ai/provider-registry.js";

// Lo que cambia entre generadores al pedir una imagen (ADR-025): cómo se
// pide la proporción y la resolución. Es dato del modelo, no del operador:
// vive en código, versionado, y el `.env` solo elige qué modelo corre.
//
// Resolución: 1K en todos (F10.7, decisión de Jose 2026-09-30). Instagram
// muestra 4:5 a 1080×1350; con menos la red la estira y se ve borrosa en el
// celular, y 2K/4K se pierden en la compresión de la red. Cada proveedor la
// llama distinto, por eso cada rama la pide a su manera.

// OpenAI no acepta proporciones, solo tres tamaños fijos. 4:5 no existe: el
// más cercano es 2:3 (1024x1536), y el recorte a 4:5 lo hace quien guarda la
// imagen (image-fit.ts), no el adapter.
const OPENAI_SIZES: Record<ImageAspectRatio, `${number}x${number}`> = {
  "1:1": "1024x1024",
  "4:5": "1024x1536",
  "16:9": "1536x1024",
};

// gpt-image-2 y los que siguen (2.6 Sunburst y Flare) aceptan tamaños libres
// (múltiplos de 16, proporción entre 1:3 y 3:1): la proporción pedida sale
// exacta y no hay nada que recortar después.
const EXACT_OPENAI_SIZES: Record<ImageAspectRatio, `${number}x${number}`> = {
  "1:1": "1024x1024",
  "4:5": "1024x1280",
  "16:9": "1536x864",
};

/**
 * Generadores que no tienen 4:5 (Grok Imagine; MAI-Image por OpenRouter): se
 * les pide 3:4, la más cercana que es MÁS alta, y el recorte quita ~6% de
 * arriba y de abajo. Pedir 1:1 sería recortar 20% de los lados. Los prompts
 * piden lo importante hacia el centro (SUBJECT_SAFE), así lo que se va es fondo.
 */
const WITHOUT_4_5 = [/^xai:grok-imagine-image/, /^openrouter:microsoft\/mai-image/];

export interface ImageCallOptions {
  size?: `${number}x${number}`;
  aspectRatio?: `${number}:${number}`;
  providerOptions?: SharedV4ProviderOptions;
}

export function imageCallOptions(
  provider: ProviderId | "fake",
  modelName: string,
  aspect: ImageAspectRatio,
): ImageCallOptions {
  // Por familia y no por versión: un alias o la versión siguiente heredan
  // la regla, en vez de pedir 4:5 y fallar todas las imágenes del feed.
  const without45 = WITHOUT_4_5.some((family) => family.test(`${provider}:${modelName}`));
  const asked = without45 && aspect === "4:5" ? "3:4" : aspect;
  switch (provider) {
    case "openai":
      return {
        size: modelName.startsWith("gpt-image-2")
          ? EXACT_OPENAI_SIZES[aspect]
          : OPENAI_SIZES[aspect],
        // Explícito: el default de gpt-image es "auto", que en la práctica
        // elige "high" y cuesta 4x lo que se tarifó (ADR-025).
        providerOptions: { openai: { quality: "medium" } },
      };
    case "google":
      return {
        aspectRatio: asked,
        // El SDK junta este `imageConfig` con la proporción de arriba.
        providerOptions: { google: { imageConfig: { imageSize: "1K" } } },
      };
    case "xai":
      return { aspectRatio: asked, providerOptions: { xai: { resolution: "1k" } } };
    case "openrouter":
      return { aspectRatio: asked, providerOptions: { openrouter: { resolution: "1K" } } };
    default:
      return { aspectRatio: asked };
  }
}

/**
 * Los ids de la lista de generadores. AI_MODEL_IMAGE_ALT (hasta F10.7, el de
 * "Probar con otro generador") entra en la posición 2 si no estaba ya en la
 * lista, con un aviso: un despliegue que todavía lo tiene puesto sigue
 * funcionando igual en vez de no arrancar, y un pedido viejo de "alternate"
 * (que se traduce al 2) sigue yendo al modelo que el operador configuró.
 */
export function imageGeneratorIds(chain: string | undefined, legacyAlternate: string | undefined) {
  const ids = parseModelChain(chain ?? DEFAULT_IMAGE_MODEL_ID).map(({ id }) => id);
  if (legacyAlternate && ids[0] !== legacyAlternate && ids[1] !== legacyAlternate) {
    console.warn(
      `[images] AI_MODEL_IMAGE_ALT está obsoleta (F10.7): "${legacyAlternate}" quedó como segundo de AI_MODEL_IMAGE. Muévelo a esa lista.`,
    );
    // Si ya estaba más abajo, se mueve: un "alternate" viejo es el 2.
    const at = ids.indexOf(legacyAlternate);
    if (at !== -1) ids.splice(at, 1);
    ids.splice(1, 0, legacyAlternate);
  }
  return ids;
}

/**
 * Cómo se le presenta cada generador al creator: su nombre y para qué es mejor
 * ("Sunburst", "Mejor para dibujo y colores vivos"). El fuerte es dato medido,
 * no marketing: sale de un bake-off a ciegas y se cambia con el siguiente. Un
 * modelo que no está aquí se enseña como "Generador 2", sin fuerte. Por id
 * exacto (con sus snapshots fechados), NO por familia como WITHOUT_4_5: aquel
 * es una limitación técnica que hereda la versión siguiente; un fuerte medido
 * no se hereda, Flare no es Sunburst. Los que salieron de la lista se quedan:
 * todavía hay que nombrar al que alguien había elegido.
 */
const KNOWN_GENERATORS: { family: RegExp; name: string; strength: string }[] = [
  // 2026-12-26: 4.5 contra 4.1 de Nano Banana 3 en 11 pares calificados. Gana en
  // Voxel, Pixel art, Cómic, Pop art y una portada 3D, por los colores.
  {
    family: /^openai:gpt-image-2\.6-sunburst(?:-\d{4}-\d{2}-\d{2})?$/,
    name: "Sunburst",
    strength: "Dibujo y colores vivos",
  },
  // 2026-12-26: la mejor de 4 en un pizarrón con texto, una tiendita y una foto
  // editada, y empate a 5 al editar una foto de verdad.
  {
    family: /^google:gemini-nano-banana-3$/,
    name: "Nano Banana 3",
    strength: "Fotos y ediciones",
  },
  // Los dos de antes, mientras un .env los use (gpt-image-2 se apaga el
  // 2027-02-10). Bake-off 2026-10-07: empata con Nano Banana 2 en promedio y
  // gana en lugares, producto sin logotipos y texto en español.
  {
    family: /^openai:gpt-image-2(?:-\d{4}-\d{2}-\d{2})?$/,
    name: "GPT Image 2",
    strength: "Uso general",
  },
  // Bake-off 2026-10-07: el mejor con personas (gym 4.5 contra 4.0, cenote
  // 4.5 contra 3.0) y el más realista según las notas de Jose.
  {
    family: /^google:gemini-3\.1-flash-image(?:-preview)?$/,
    name: "Nano Banana 2",
    strength: "Personas y realismo",
  },
];

/** El nombre y el fuerte de un modelo; null si no se conoce. */
export function knownGenerator(id: string): { name: string; strength: string } | null {
  const known = KNOWN_GENERATORS.find(({ family }) => family.test(id));
  return known ? { name: known.name, strength: known.strength } : null;
}

/**
 * Si dos ids son el mismo generador para el creator: el alias y su snapshot
 * fechado llevan el mismo nombre. Fijar el snapshot en AI_MODEL_IMAGE no puede
 * tirar lo que eligió.
 */
export function sameGenerator(a: string, b: string): boolean {
  return a === b || KNOWN_GENERATORS.some(({ family }) => family.test(a) && family.test(b));
}

/** Los generadores de la lista como los ve el creator, en su orden. */
export function describeGenerators(ids: readonly string[]): ImageGeneratorDto[] {
  return ids.map((id, index) => ({
    id,
    ...(knownGenerator(id) ?? { name: `Generador ${String(index + 1)}`, strength: null }),
  }));
}
