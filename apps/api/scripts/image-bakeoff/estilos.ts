// Ejemplos de la galería de "Estilo visual" (F10.6, Configuración).
//
// Genera la MISMA escena en cada estilo, más tres escenas por estilo para el
// detalle (comida, persona, producto), con el generador de producción y el
// prompt compuesto de verdad (composeImagePrompt): lo que se ve en la galería
// es lo que el creator va a obtener. De paso es el mini bake-off de los textos
// de estilo: si uno no dibuja lo que promete, se corrige su `prompt` en
// packages/shared/src/image-styles.ts y se vuelve a correr.
//
// Uso: pnpm --filter @presencia/api estilos:imagenes
// Sin IMAGE_ESTILOS_PAGAR=1 solo dice qué dibujaría y qué ya está pagado.
// IMAGE_ESTILOS="neo,pop" regenera solo esos estilos.
// IMAGE_ESTILOS_ESCENAS="base" genera solo esas escenas (probar una antes de pagar cuatro).
// IMAGE_ESTILOS_MODEL cambia el modelo (default: el primero de AI_MODEL_IMAGE).
// IMAGE_ESTILOS_TOPE_USD: al llegar ahí deja de pedir (default 0.80).
// Fotográfico, Dibujo a mano, Neo y Material son de Gemini 3.1 Flash Image
// (2026-09-30; los de Dibujo a mano, rehechos después sin marcos). Los ocho que
// entraron el 2026-12-26, de GPT Image 2.6 Sunburst y sin escena de comida
// propia: la galería usa su `base`, que ya es un café y un pan.
//
// Cuesta dinero de verdad: ~$0.04 por imagen con Sunburst. Las imágenes SÍ se
// versionan (son parte de la app), comprimidas a webp de ~600 px.
//
// De cada imagen queda además:
// - su entrada en `manifest.json` (junto a los webp, versionado): el prompt
//   EXACTO que se mandó, el modelo y la fecha. Sin él, saber qué produjo un
//   ejemplo dependería de reconstruir el prompt con el código de ese commit, y
//   comparar generadores sería adivinar.
// - el original en tamaño completo en scripts/image-bakeoff/out/estilos/
//   (gitignored, ~1-2 MB cada uno): solo en la máquina que lo corrió.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { IMAGE_STYLES, STYLES_WITH_FOOD_EXAMPLE } from "@presencia/shared";
import {
  createImageModelResolver,
  DEFAULT_IMAGE_MODEL_ID,
  parseModelChain,
} from "../../src/ai/provider-registry.js";
import { AiSdkImageProvider } from "../../src/images/ai-sdk-image.provider.js";
import { composeImagePrompt } from "../../src/images/image-prompt.js";
import { registrarGasto, splitModelId } from "../gasto-local.js";
import { cacheKey, readCached, writeCached } from "./cache.js";
import { costoReal } from "./costo.js";
import { ESCENAS_DE_ESTILO } from "./prompts.js";

// pnpm --filter corre el script con apps/api como cwd.
const OUT_DIR = path.resolve("../web/public/assets/estilos");
const ORIGINALES_DIR = path.resolve("scripts/image-bakeoff/out/estilos");
const MANIFEST = path.join(OUT_DIR, "manifest.json");

const PAGAR = process.env.IMAGE_ESTILOS_PAGAR === "1";
const TOPE_USD = Number(process.env.IMAGE_ESTILOS_TOPE_USD ?? "0.8");
/** Lo que se aparta por cada imagen en vuelo: más de lo que costó la más cara. */
const RESERVA_USD = 0.06;
/** Las mismas a la vez que la app (RESTYLE_CONCURRENCY). */
const CARRILES = 3;

interface EntradaDeManifest {
  estilo: string;
  escena: string;
  modelo: string;
  generadaEl: string;
  prompt: string;
}

async function leerManifest(): Promise<Record<string, EntradaDeManifest>> {
  try {
    return JSON.parse(await readFile(MANIFEST, "utf8")) as Record<string, EntradaDeManifest>;
  } catch {
    return {};
  }
}

const EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

async function main() {
  if (!Number.isFinite(TOPE_USD)) throw new Error("IMAGE_ESTILOS_TOPE_USD no es un número.");
  // Desde F10.7 AI_MODEL_IMAGE es una cadena de respaldo: el principal es el primero.
  const modelId =
    process.env.IMAGE_ESTILOS_MODEL ??
    parseModelChain(process.env.AI_MODEL_IMAGE ?? DEFAULT_IMAGE_MODEL_ID)[0]!.id;
  const only = process.env.IMAGE_ESTILOS?.split(",").map((s) => s.trim());
  const estilos = IMAGE_STYLES.filter((s) => !only || only.includes(s.id));
  const soloEscenas = process.env.IMAGE_ESTILOS_ESCENAS?.split(",").map((s) => s.trim());
  const escenas = Object.entries(ESCENAS_DE_ESTILO).filter(
    ([escena]) => !soloEscenas || soloEscenas.includes(escena),
  );
  if (estilos.length === 0 || escenas.length === 0) {
    throw new Error(
      "IMAGE_ESTILOS o IMAGE_ESTILOS_ESCENAS no coinciden con nada: no se generó nada.",
    );
  }
  // Sin reintentos: uno que falla puede haberse cobrado, y el tope no lo vería.
  const provider = PAGAR
    ? new AiSdkImageProvider(createImageModelResolver(process.env)(modelId), modelId, {
        maxRetries: 0,
      })
    : null;
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(ORIGINALES_DIR, { recursive: true });
  // Se fusiona con lo que ya había: correr un solo estilo no borra los demás.
  const manifest = await leerManifest();

  let gastado = 0;
  let enVuelo = 0;
  const fallas: string[] = [];
  const cola = estilos.flatMap((estilo) =>
    escenas
      // La galería no enseña la comida de los que no tienen la suya: sería pagarla de más.
      .filter(([escena]) => escena !== "comida" || STYLES_WITH_FOOD_EXAMPLE.has(estilo.id))
      .map(([escena, descripcion]) => ({ estilo, escena, descripcion })),
  );

  /** La imagen: del caché si ya se pagó (la misma prueba), o del generador. */
  async function dibujar(nombre: string, prompt: string) {
    const key = cacheKey({ model: modelId, prompt, aspectRatio: "4:5", variant: 1 });
    const cached = await readCached(key);
    if (cached?.data) {
      return {
        data: cached.data,
        mediaType: cached.meta.mediaType ?? "image/png",
        generadaEl: cached.meta.generatedAt,
      };
    }
    if (!provider) {
      console.log(`${nombre}: se dibujaría con ${modelId}`);
      return null;
    }
    // Sin ningún await entre revisar el tope y apartar: los carriles comparten la cuenta.
    if (gastado + (enVuelo + 1) * RESERVA_USD > TOPE_USD) {
      fallas.push(`${nombre}: se llegó al tope de $${TOPE_USD.toFixed(2)}`);
      return null;
    }
    enVuelo++;
    // Si truena o no hay precio, cuenta la reserva: pudo cobrarse.
    let costo = RESERVA_USD;
    try {
      const arranque = Date.now();
      const result = await provider.generate({ prompt, aspectRatio: "4:5" });
      costo = costoReal(modelId, result) ?? RESERVA_USD;
      const segundos = (Date.now() - arranque) / 1000;
      const generadaEl = new Date().toISOString();
      await registrarGasto({
        script: "estilos",
        ...splitModelId(modelId),
        task: "image_generate",
        inputTokens: result.usage?.inputTokens ?? 0,
        outputTokens: result.usage?.outputTokens ?? 0,
        imagesCount: result.kind === "blocked" ? 0 : 1,
      });
      await writeCached(
        key,
        {
          model: modelId,
          promptId: `estilo-${nombre}`,
          variant: 1,
          status: result.kind === "blocked" ? "bloqueada" : "ok",
          ...(result.kind === "blocked" ? {} : { mediaType: result.mediaType }),
          generatedAt: generadaEl,
          segundos,
          costUsd: costo,
          crudo: result.providerRaw,
        },
        result.kind === "blocked" ? null : result.data,
      );
      if (result.kind === "blocked") {
        fallas.push(`${nombre}: bloqueada`);
        return null;
      }
      console.log(`${nombre}: ${segundos.toFixed(1)} s, $${costo.toFixed(4)}`);
      return { data: result.data, mediaType: result.mediaType, generadaEl };
    } finally {
      gastado += costo;
      enVuelo--;
    }
  }

  async function carril() {
    for (let tarea = cola.shift(); tarea; tarea = cola.shift()) {
      const { estilo, escena, descripcion } = tarea;
      const nombre = `${estilo.id}-${escena}`;
      const prompt = composeImagePrompt(descripcion, null, estilo.id);
      try {
        const imagen = await dibujar(nombre, prompt);
        if (!imagen) continue;
        const webp = await sharp(imagen.data)
          .resize({ width: 600, height: 750, fit: "cover" })
          .webp({ quality: 72 })
          .toBuffer();
        await writeFile(path.join(OUT_DIR, `${nombre}.webp`), webp);
        const ext = EXTENSION[imagen.mediaType] ?? "bin";
        await writeFile(path.join(ORIGINALES_DIR, `${nombre}.${ext}`), imagen.data);
        manifest[nombre] = {
          estilo: estilo.id,
          escena,
          modelo: modelId,
          generadaEl: imagen.generadaEl,
          prompt,
        };
        console.log(`${nombre}: guardada, ${Math.round(webp.byteLength / 1024)} KB`);
      } catch (error) {
        fallas.push(`${nombre}: ${error instanceof Error ? error.message : String(error)}`);
        console.error(`${nombre}: error`, error);
      }
    }
  }

  await Promise.all(Array.from({ length: CARRILES }, carril));
  // Al final y no por imagen: con carriles, dos escrituras se pisarían. Si la
  // corrida se cae antes, repetirla la saca del caché sin pagar otra vez.
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  if (PAGAR) console.log(`Gastado: $${gastado.toFixed(4)} de $${TOPE_USD.toFixed(2)}`);
  if (fallas.length > 0) {
    console.error(`\nFallaron ${String(fallas.length)}:\n${fallas.join("\n")}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
