// Medición del PR de referencias de estilo (2026-12-23): ¿un slide sale más
// parecido a los demás si el generador ve los que ya están en ese estilo? ¿Y
// cuánto cuesta cada referencia?
//
// El carrusel es el de Git Hooks de Jose, en Ilustración: es el estilo que más
// cambia de una imagen a otra (paleta, trazo). Se dibujan los tres slides sin
// referencias, como hasta hoy, y luego el 2 y el 3 como los dibuja el worker:
// el 2 con la portada, el 3 con la portada y el 2. El respaldo dibuja el 2 con
// la portada, porque su documentación no habla de referencias de estilo.
//
// Uso: pnpm --filter @presencia/api bakeoff:referencias
// Solo dice qué haría. Para dibujar (6 imágenes, ~$0.34): IMAGE_REFERENCIAS_PAGAR=1.
//
// Cuesta dinero de verdad. La caché del bake-off (cache.ts) evita pagar dos
// veces la misma imagen. Todo queda en scripts/image-bakeoff/out/referencias/
// (gitignored): las imágenes, `resultados.json` e `index.html`.

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { costOf } from "../../src/ai/model-prices.js";
import { createImageModelResolver } from "../../src/ai/provider-registry.js";
import { AiSdkImageProvider } from "../../src/images/ai-sdk-image.provider.js";
import { fitToAspect, shrinkReference } from "../../src/images/image-fit.js";
import { composeImagePrompt, withStyleReferences } from "../../src/images/image-prompt.js";
import { registrarGasto, splitModelId } from "../gasto-local.js";
import { cacheKey, OUT_ROOT, readCached, writeCached } from "./cache.js";

const OUT_DIR = path.join(OUT_ROOT, "referencias");
const PRINCIPAL = "openai:gpt-image-2";
const RESPALDO = "google:gemini-3.1-flash-image";

const SLIDES = [
  "Una terminal abierta en una laptop sobre un escritorio de madera, con una taza de café al lado.",
  "Un diagrama de flujo dibujado a mano en una libreta: commit, hook, revisión.",
  "Una mano tachando una lista de errores en un post-it amarillo pegado al monitor.",
];

interface Medida {
  id: string;
  modelo: string;
  referencias: number;
  status: "ok" | "bloqueada" | "error";
  segundos: number;
  inputTokens: number | null;
  /** De la entrada, los que son de las imágenes de referencia (solo OpenAI los separa). */
  imageTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
  deCache: boolean;
  error?: string;
}

const sha = (data: Uint8Array) => createHash("sha256").update(data).digest("hex").slice(0, 24);

/** Los tokens de imagen de la entrada, si el proveedor los reporta aparte del texto. */
function imageTokensOf(raw: unknown): number | null {
  const images = (
    raw as { providerMetadata?: { openai?: { images?: { imageTokens?: number }[] } } }
  ).providerMetadata?.openai?.images;
  return images?.[0]?.imageTokens ?? null;
}

const medidas: Medida[] = [];

async function dibujar(
  id: string,
  modelo: string,
  slide: number,
  previas: Uint8Array[],
): Promise<Uint8Array> {
  const prompt = withStyleReferences(
    composeImagePrompt(SLIDES[slide]!, null, "ilus"),
    previas.length,
  );
  const references = await Promise.all(previas.map((data) => shrinkReference(data)));
  const key = cacheKey({
    model: modelo,
    prompt,
    aspectRatio: "4:5",
    variant: 1,
    ...(previas.length > 0 ? { baseKey: previas.map(sha).join("+") } : {}),
  });
  const base = { id, modelo, referencias: previas.length };
  const cached = await readCached(key);
  if (cached?.data) {
    medidas.push({
      ...base,
      status: "ok",
      segundos: cached.meta.segundos,
      inputTokens: null,
      imageTokens: null,
      outputTokens: null,
      costUsd: cached.meta.costUsd,
      deCache: true,
    });
    return guardar(id, cached.data);
  }

  const provider = new AiSdkImageProvider(createImageModelResolver(process.env)(modelo), modelo, {
    // Sin reintentos: el presupuesto es de 6 llamadas.
    maxRetries: 0,
  });
  const arranque = Date.now();
  const result = await provider.generate({
    prompt,
    aspectRatio: "4:5",
    ...(references.length > 0 ? { references } : {}),
  });
  const segundos = (Date.now() - arranque) / 1000;
  const inputTokens = result.usage?.inputTokens ?? 0;
  const outputTokens = result.usage?.outputTokens ?? 0;
  const imagesCount = result.kind === "image" ? 1 : 0;
  const imageTokens = imageTokensOf(result.providerRaw);
  const ids = splitModelId(modelo);
  // model-prices cobra toda la entrada de gpt-image-2 como texto ($5/M); la
  // imagen es $8/M. Aquí se quiere el costo de verdad.
  const enTexto = costOf({ ...ids, inputTokens, outputTokens, imagesCount });
  const costUsd = enTexto === null ? null : enTexto + ((imageTokens ?? 0) * (8 - 5)) / 1e6;
  await registrarGasto({
    script: "referencias",
    ...ids,
    task: "image_generate",
    inputTokens,
    outputTokens,
    imagesCount,
  });
  medidas.push({
    ...base,
    status: result.kind === "image" ? "ok" : "bloqueada",
    segundos,
    inputTokens,
    imageTokens,
    outputTokens,
    costUsd,
    deCache: false,
  });
  if (result.kind !== "image") throw new Error(`${id}: el generador se negó a dibujarla`);
  await writeCached(
    key,
    {
      model: modelo,
      promptId: `referencias-${id}`,
      variant: 1,
      status: "ok",
      mediaType: result.mediaType,
      generatedAt: new Date().toISOString(),
      segundos,
      costUsd,
    },
    result.data,
  );
  return guardar(id, result.data);
}

/** La 4:5 tal como la guardaría el carrusel, y su webp para la página. */
async function guardar(id: string, data: Uint8Array): Promise<Uint8Array> {
  const ajustada = await fitToAspect(data, "4:5");
  await writeFile(
    path.join(OUT_DIR, `${id}.webp`),
    await sharp(ajustada).resize({ width: 640 }).webp({ quality: 80 }).toBuffer(),
  );
  return ajustada;
}

function pagina(): string {
  const celda = (id: string) => {
    const m = medidas.find((x) => x.id === id);
    if (m?.status !== "ok") return `<td>${m?.error ?? "—"}</td>`;
    const refs = m.referencias > 0 ? ` · ${String(m.referencias)} ref.` : "";
    return `<td><img src="${id}.webp" alt=""><small>${m.segundos.toFixed(0)} s · $${(m.costUsd ?? 0).toFixed(3)}${refs}</small></td>`;
  };
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Referencias de estilo: sin y con</title>
<style>body{font:14px/1.4 system-ui,sans-serif;margin:24px;color:#222}td,th{padding:6px;vertical-align:top;text-align:left}
img{width:300px;display:block;border-radius:6px}small{color:#666}</style></head><body>
<h1>El mismo carrusel, sin y con referencias de estilo</h1>
<table><thead><tr><th></th><th>Portada</th><th>Slide 2</th><th>Slide 3</th></tr></thead><tbody>
<tr><th>Sin referencias<br>${PRINCIPAL}</th>${celda("portada")}${celda("s2-sin")}${celda("s3-sin")}</tr>
<tr><th>Con referencias<br>${PRINCIPAL}</th>${celda("portada")}${celda("s2-con")}${celda("s3-con")}</tr>
<tr><th>Con referencias<br>${RESPALDO}</th>${celda("portada")}${celda("s2-respaldo")}<td></td></tr>
</tbody></table></body></html>
`;
}

async function main() {
  if (process.env.IMAGE_REFERENCIAS_PAGAR !== "1") {
    console.log(
      `Dibujaría 6 imágenes: 5 con ${PRINCIPAL} (3 sin y 2 con referencias) y 1 con ${RESPALDO}. ` +
        "Estimado ~$0.34. Para correrlo de verdad: IMAGE_REFERENCIAS_PAGAR=1.",
    );
    return;
  }
  await mkdir(OUT_DIR, { recursive: true });
  /** Una que falla no tumba a las otras: lo que ya se pagó se guarda y se enseña. */
  const intentar = async (id: string, modelo: string, slide: number, previas: Uint8Array[]) => {
    try {
      return await dibujar(id, modelo, slide, previas);
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`${id}: ${mensaje}`);
      if (!medidas.some((m) => m.id === id)) {
        medidas.push({
          id,
          modelo,
          referencias: previas.length,
          status: "error",
          segundos: 0,
          inputTokens: null,
          imageTokens: null,
          outputTokens: null,
          costUsd: null,
          deCache: false,
          error: mensaje,
        });
      }
      return null;
    }
  };

  const [portada] = await Promise.all([
    intentar("portada", PRINCIPAL, 0, []),
    intentar("s2-sin", PRINCIPAL, 1, []),
    intentar("s3-sin", PRINCIPAL, 2, []),
  ]);
  if (portada) {
    const [segundo] = await Promise.all([
      intentar("s2-con", PRINCIPAL, 1, [portada]),
      intentar("s2-respaldo", RESPALDO, 1, [portada]),
    ]);
    if (segundo) await intentar("s3-con", PRINCIPAL, 2, [portada, segundo]);
  }

  console.table(medidas);
  const pagado = medidas.filter((m) => !m.deCache).reduce((n, m) => n + (m.costUsd ?? 0), 0);
  console.log(`Pagado en esta corrida: $${pagado.toFixed(3)}`);
  await writeFile(
    path.join(OUT_DIR, "resultados.json"),
    JSON.stringify({ fecha: new Date().toISOString(), medidas }, null, 2),
  );
  await writeFile(path.join(OUT_DIR, "index.html"), pagina());
  console.log(`Página: ${path.join(OUT_DIR, "index.html")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
