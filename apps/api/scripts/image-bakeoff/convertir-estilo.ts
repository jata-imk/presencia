// Medición del PR C del pulido post-F12.7: pasar un carrusel entero a otro
// estilo CONSERVANDO cada imagen (decisión de Jose, 2026-12-20), no
// regenerándola desde su prompt. Antes de construir la pantalla se mide si la
// escena se conserva, cuánto cuesta y cuánto tarda.
//
// El carrusel de prueba es el de marquesitas de la cuenta de dev: el slide que
// ya tenía imagen real, los dos que le faltaban (se generan aquí con el mismo
// prompt que usa «Generar las que faltan»: composeImagePrompt en Fotográfico),
// y una foto de teléfono subida por el creator, recortada a 4:5 como la
// recorta el carrusel. Cada slide se convierte con composeStyleConvertPrompt,
// con la imagen como referencia, de 3 en 3: el tope que tendría la pantalla.
//
// Uso: pnpm --filter @presencia/api bakeoff:convertir
// IMAGE_CONVERTIR_MODEL cambia el generador (default: el primero de AI_MODEL_IMAGE).
// IMAGE_CONVERTIR_ESTILOS="ilus,neo" convierte solo esos estilos.
//
// Cuesta dinero de verdad. La caché del bake-off (cache.ts) evita pagar dos
// veces la misma imagen; IMAGE_BAKEOFF_FRESH=1 la ignora. Todo queda en
// scripts/image-bakeoff/out/convertir/ (gitignored): originales, webp para la
// página, `resultados.json` e `index.html` con el antes y el después.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { imageStyleDef, type ImageStyle } from "@presencia/shared";
import { costOf } from "../../src/ai/model-prices.js";
import { createImageModelResolver, parseModelChain } from "../../src/ai/provider-registry.js";
import { AiSdkImageProvider } from "../../src/images/ai-sdk-image.provider.js";
import { fitToAspect } from "../../src/images/image-fit.js";
import { composeImagePrompt, composeStyleConvertPrompt } from "../../src/images/image-prompt.js";
import type { ImageResult } from "../../src/images/image-provider.js";
import { registrarGasto, splitModelId } from "../gasto-local.js";
import { cacheKey, OUT_ROOT, readCached, writeCached } from "./cache.js";

const ASSETS = path.resolve(".data/assets/8dd7b3eb-15d0-4127-9604-5625ec80903e");
const OUT_DIR = path.join(OUT_ROOT, "convertir");

/** Los slides: una imagen que ya existe, o la descripción con la que la pediría el chat. */
const SLIDES: {
  id: string;
  nombre: string;
  origen: "generada" | "subida";
  archivo?: string;
  descripcion?: string;
}[] = [
  {
    id: "s1",
    nombre: "Marquesita recién hecha",
    origen: "generada",
    archivo: path.join(ASSETS, "a47c54b1-ac2e-46f3-ab10-8ae865e47660.png"),
  },
  {
    id: "s2",
    nombre: "Marquesitas en la barra",
    origen: "generada",
    descripcion:
      "Marquesitas de cajeta en un plato sobre la barra del puesto, luz cálida de la tarde, con el carrito de marquesitas detrás.",
  },
  {
    id: "s3",
    nombre: "El puesto de noche",
    origen: "generada",
    descripcion:
      "Vista del puesto de marquesitas de noche con foquitos, en una calle del centro de Mérida, con gente esperando su marquesita.",
  },
  {
    id: "s4",
    nombre: "Foto subida (teléfono)",
    origen: "subida",
    archivo: path.join(ASSETS, "adjuntos/220e934e-64af-49d0-9e12-9956dd3e759d.jpg"),
  },
];

const ESTILOS_DEFAULT: ImageStyle[] = ["ilus", "neo", "material"];
const CONCURRENCIA = 3;

interface Medida {
  slide: string;
  estilo: ImageStyle | "base";
  status: "ok" | "bloqueada" | "error";
  segundos: number;
  costUsd: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  deCache: boolean;
  error?: string;
  archivo?: string;
}

function sha(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex").slice(0, 24);
}

/** Corre `tareas` con a lo más `n` a la vez, en orden de llegada. */
async function enPool<T>(tareas: (() => Promise<T>)[], n: number): Promise<T[]> {
  const resultados: T[] = new Array<T>(tareas.length);
  let siguiente = 0;
  async function trabajador() {
    while (siguiente < tareas.length) {
      const i = siguiente++;
      resultados[i] = await tareas[i]!();
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, tareas.length) }, trabajador));
  return resultados;
}

async function main() {
  const modelId =
    process.env.IMAGE_CONVERTIR_MODEL ??
    parseModelChain(process.env.AI_MODEL_IMAGE ?? "openai:gpt-image-2.6-sunburst")[0]!.id;
  const estilos = (process.env.IMAGE_CONVERTIR_ESTILOS?.split(",").map((s) => s.trim()) ??
    ESTILOS_DEFAULT) as ImageStyle[];
  const fresh = process.env.IMAGE_BAKEOFF_FRESH === "1";
  const provider = new AiSdkImageProvider(createImageModelResolver(process.env)(modelId), modelId);
  const { provider: prov, model } = splitModelId(modelId);
  await mkdir(OUT_DIR, { recursive: true });
  console.log(`Generador: ${modelId}. Estilos: ${estilos.join(", ")}.`);

  /** Una imagen, de la caché o pagada, con su medida. */
  async function dibujar(
    slide: string,
    estilo: ImageStyle | "base",
    prompt: string,
    reference: { data: Uint8Array; mediaType: string } | undefined,
  ): Promise<{ medida: Medida; data: Uint8Array | null }> {
    const key = cacheKey({
      model: modelId,
      prompt,
      aspectRatio: "4:5",
      variant: 1,
      ...(reference ? { baseKey: sha(reference.data) } : {}),
    });
    const cached = fresh ? null : await readCached(key);
    if (cached) {
      return {
        medida: {
          slide,
          estilo,
          status: cached.meta.status === "ok" ? "ok" : "bloqueada",
          segundos: cached.meta.segundos,
          costUsd: cached.meta.costUsd,
          inputTokens: null,
          outputTokens: null,
          deCache: true,
        },
        data: cached.data,
      };
    }
    const arranque = Date.now();
    let result: ImageResult;
    try {
      result = await provider.generate({
        prompt,
        aspectRatio: "4:5",
        ...(reference ? { references: [reference] } : {}),
      });
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`${slide}/${estilo}: error`, mensaje);
      return {
        medida: {
          slide,
          estilo,
          status: "error",
          segundos: (Date.now() - arranque) / 1000,
          costUsd: null,
          inputTokens: null,
          outputTokens: null,
          deCache: false,
          error: mensaje,
        },
        data: null,
      };
    }
    const segundos = (Date.now() - arranque) / 1000;
    const inputTokens = result.usage?.inputTokens ?? 0;
    const outputTokens = result.usage?.outputTokens ?? 0;
    const imagesCount = result.kind === "image" ? 1 : 0;
    const costUsd = costOf({ provider: prov, model, inputTokens, outputTokens, imagesCount });
    await registrarGasto({
      script: "convertir-estilo",
      provider: prov,
      model,
      task: reference ? "image_edit" : "image_generate",
      inputTokens,
      outputTokens,
      imagesCount,
    });
    const data = result.kind === "image" ? result.data : null;
    await writeCached(
      key,
      {
        model: modelId,
        promptId: `convertir-${slide}-${estilo}`,
        variant: 1,
        status: result.kind === "image" ? "ok" : "bloqueada",
        ...(result.kind === "image" ? { mediaType: result.mediaType } : {}),
        generatedAt: new Date().toISOString(),
        segundos,
        costUsd,
      },
      data,
    );
    console.log(
      `${slide}/${estilo}: ${result.kind} ${segundos.toFixed(1)} s, ${String(inputTokens)} in / ${String(outputTokens)} out, $${(costUsd ?? 0).toFixed(3)}`,
    );
    return {
      medida: {
        slide,
        estilo,
        status: result.kind === "image" ? "ok" : "bloqueada",
        segundos,
        costUsd,
        inputTokens,
        outputTokens,
        deCache: false,
      },
      data,
    };
  }

  /** La imagen 4:5 tal como la vería el carrusel, más su webp para la página. */
  async function guardar(nombre: string, data: Uint8Array): Promise<string> {
    const ajustada = await fitToAspect(data, "4:5");
    await writeFile(path.join(OUT_DIR, `${nombre}.png`), await sharp(ajustada).png().toBuffer());
    const webp = await sharp(ajustada).resize({ width: 480 }).webp({ quality: 74 }).toBuffer();
    await writeFile(path.join(OUT_DIR, `${nombre}.webp`), webp);
    return `${nombre}.webp`;
  }

  // 1. Las bases.
  const medidas: Medida[] = [];
  const bases: { id: string; data: Uint8Array }[] = [];
  for (const slide of SLIDES) {
    let data: Uint8Array | null;
    if (slide.archivo) {
      data = new Uint8Array(await fitToAspect(await readFile(slide.archivo), "4:5"));
    } else {
      const prompt = composeImagePrompt(slide.descripcion!, null, "foto");
      const r = await dibujar(slide.id, "base", prompt, undefined);
      medidas.push(r.medida);
      data = r.data ? new Uint8Array(await fitToAspect(r.data, "4:5")) : null;
    }
    if (!data) throw new Error(`No salió la base de ${slide.id}; sin ella no hay qué convertir.`);
    await guardar(`${slide.id}-base`, data);
    bases.push({ id: slide.id, data });
  }

  // 2. Las conversiones: por estilo, el carrusel entero de 3 en 3, como lo haría la pantalla.
  const porCarrusel: { estilo: ImageStyle; segundos: number }[] = [];
  for (const estilo of estilos) {
    const prompt = composeStyleConvertPrompt(estilo);
    const arranque = Date.now();
    const resultados = await enPool(
      bases.map(
        (base) => () =>
          dibujar(base.id, estilo, prompt, { data: base.data, mediaType: "image/png" }),
      ),
      CONCURRENCIA,
    );
    porCarrusel.push({ estilo, segundos: (Date.now() - arranque) / 1000 });
    for (const [i, r] of resultados.entries()) {
      if (r.data) r.medida.archivo = await guardar(`${bases[i]!.id}-${estilo}`, r.data);
      medidas.push(r.medida);
    }
  }

  await writeFile(
    path.join(OUT_DIR, "resultados.json"),
    JSON.stringify(
      { modelo: modelId, fecha: new Date().toISOString(), porCarrusel, medidas },
      null,
      2,
    ),
  );
  await writeFile(path.join(OUT_DIR, "index.html"), pagina(modelId, estilos, medidas, porCarrusel));

  const conv = medidas.filter((m) => m.estilo !== "base" && !m.deCache && m.status === "ok");
  if (conv.length > 0) {
    const prom = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    console.log(
      `\nConversiones pagadas en esta corrida: ${String(conv.length)}. ` +
        `Promedio ${prom(conv.map((m) => m.segundos)).toFixed(1)} s y $${prom(conv.map((m) => m.costUsd ?? 0)).toFixed(3)} por imagen.`,
    );
  }
  for (const c of porCarrusel)
    console.log(`Carrusel en ${c.estilo}: ${c.segundos.toFixed(1)} s de 3 en 3.`);
  const fallas = medidas.filter((m) => m.status !== "ok");
  if (fallas.length > 0) console.error(`Fallaron ${String(fallas.length)}:`, fallas);
  console.log(`\nPágina: ${path.join(OUT_DIR, "index.html")}`);
}

function pagina(
  modelId: string,
  estilos: ImageStyle[],
  medidas: Medida[],
  porCarrusel: { estilo: ImageStyle; segundos: number }[],
): string {
  const celda = (slide: string, estilo: ImageStyle) => {
    const m = medidas.find((x) => x.slide === slide && x.estilo === estilo);
    if (!m?.archivo) return `<td class="falla">${m ? m.status : "—"}</td>`;
    return `<td><img src="${m.archivo}" alt="" loading="lazy"><small>${m.segundos.toFixed(0)} s · $${(m.costUsd ?? 0).toFixed(3)}</small></td>`;
  };
  const filas = SLIDES.map(
    (s) =>
      `<tr><th>${s.nombre}<br><small>${s.origen}</small></th><td><img src="${s.id}-base.webp" alt=""></td>${estilos.map((e) => celda(s.id, e)).join("")}</tr>`,
  ).join("\n");
  const tiempos = porCarrusel
    .map((c) => `${imageStyleDef(c.estilo).name}: ${c.segundos.toFixed(0)} s`)
    .join(" · ");
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Carrusel a otro estilo: antes y después</title>
<style>
body{font:14px/1.4 system-ui,sans-serif;margin:24px;color:#222}
table{border-collapse:collapse}th,td{padding:6px;vertical-align:top;text-align:left}
img{width:220px;display:block;border-radius:6px}small{color:#666}.falla{color:#b00}
</style></head><body>
<h1>Carrusel a otro estilo, conservando cada imagen</h1>
<p>Generador: ${modelId}. Carrusel completo, de 3 en 3: ${tiempos}.</p>
<table><thead><tr><th></th><th>Antes</th>${estilos.map((e) => `<th>${imageStyleDef(e).name}</th>`).join("")}</tr></thead>
<tbody>
${filas}
</tbody></table></body></html>
`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
