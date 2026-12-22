// Bake-off de Ritmo: qué modelo de Gemini busca las tendencias (post-F12.7,
// ADR-004 y ADR-024).
//
// Corre el mismo camino que producción (`TrendsService.refrescarUsuario`), sin
// base: `promptDeBusqueda` con `google_search`, `extraerFuentes` y
// `contarConsultas` sobre `steps` (lección «medir el grounding»: el
// `providerMetadata` del resultado es una copia del último step), y después
// `promptDeEstructura` con el modelo de UTILITY y `ensamblarTendencias`. Lo
// único que cambia entre candidatos es el modelo de la búsqueda.
//
// Por candidato, contexto y corrida deja:
//   - consultas y fuentes únicas, o «sin fuentes» si no buscó (google_search
//     es discrecional: una corrida sin búsqueda no es cero, es un fallo);
//   - cada URL citada seguida a mano: el redirect del grounding y el status
//     de la página final;
//   - los años que menciona cada tendencia, contra hoy;
//   - latencia y costo, con tokens de razonamiento y el fee por consulta
//     aparte (la cuota gratis de 5,000 al mes no se resta: es el techo);
//   - las tendencias en sí, para juzgar la pertinencia a mano.
//
// Uso: pnpm --filter @presencia/api bakeoff:ritmo
// TRENDS_BAKEOFF_MODELS="google:gemini-helium" corre solo esos (entradas del .env, con @esfuerzo si hace falta).
// TRENDS_BAKEOFF_CONTEXTS="taqueria" corre solo esos contextos.
// TRENDS_BAKEOFF_RUNS=3 corridas por modelo y contexto (default 3).
// TRENDS_BAKEOFF_REPORT_ONLY=out/2026-12-21/raw.json rehace el reporte sin gastar.
//
// Cuesta dinero de verdad: ~$0.05 por consulta con un Gemini 4 en HIGH, más
// ~$0.06 de búsquedas si ya no hay cuota gratis. Lo crudo queda en out/ (fuera
// de git); el reporte va a docs/reference/bakeoff-ritmo/.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateObject, generateText } from "ai";
import type { TrendItem } from "@presencia/shared";
import { costOf, priceAt } from "../../src/ai/model-prices.js";
import {
  createModelResolver,
  DEFAULT_MODEL_ID,
  formatModelEntry,
  GOOGLE_SEARCH_TOOL,
  parseModelChain,
} from "../../src/ai/provider-registry.js";
import { esquemaDeEstructura } from "../../src/trends/esquema.js";
import {
  contarConsultas,
  ensamblarTendencias,
  extraerFuentes,
} from "../../src/trends/grounding.js";
import {
  MAX_TENDENCIAS,
  promptDeBusqueda,
  promptDeEstructura,
  type ContextoDeBusqueda,
} from "../../src/trends/prompt.js";
import { registrarGasto } from "../gasto-local.js";

// pnpm --filter corre el script con apps/api como cwd.
const OUT_ROOT = path.resolve("scripts/trends-bakeoff/out");
const REPORT_DIR = path.resolve("../../docs/reference/bakeoff-ritmo");
const TZ = "America/Merida";

const DEFAULT_MODELS = "google:gemini-3.8-flash,google:gemini-helium,google:gemini-4-hydrogen";
// El de producción: AI_MODEL_UTILITY, primer eslabón. Igual para todos los
// candidatos; no es lo que se mide, pero su costo entra en el de la consulta.
const DEFAULT_STRUCTURE = "openai:gpt-6-luna@low";

interface Contexto {
  id: string;
  nombre: string;
  contexto: ContextoDeBusqueda;
}

// México y el sureste: los dos de Mérida son el beachhead, el nacional es para
// ver que no se quede pegado a lo local.
const CONTEXTOS: Contexto[] = [
  {
    id: "taqueria",
    nombre: "Taquería de barrio en Mérida",
    contexto: {
      vertical: "food",
      region: "sureste",
      marketCountry: "México",
      niche: ["taquería de barrio", "cochinita pibil", "comida yucateca"],
      audience: "vecinos y oficinistas de Mérida que buscan desayuno y comida barata",
      modo: "crecer",
      fuentes: [],
      prompt: null,
      excluye: null,
      langs: ["es"],
    },
  },
  {
    id: "cafeteria",
    nombre: "Cafetería de especialidad en Mérida",
    contexto: {
      vertical: "food",
      region: "sureste",
      marketCountry: "México",
      niche: ["cafetería de especialidad", "café de altura mexicano", "postres yucatecos"],
      audience: "estudiantes y gente que trabaja remoto en Mérida",
      modo: "mantener",
      fuentes: [],
      prompt: null,
      excluye: null,
      langs: ["es"],
    },
  },
  {
    id: "nacional-tech",
    nombre: "Divulgador de tecnología, voz nacional",
    contexto: {
      vertical: "tech",
      region: "nacional",
      marketCountry: "México",
      niche: ["divulgación de tecnología", "programación para principiantes", "IA en el trabajo"],
      audience: "gente en México que empieza a programar o a usar IA en su trabajo",
      modo: "crecer",
      fuentes: [],
      prompt: null,
      excluye: null,
      langs: ["es"],
    },
  },
];

interface UrlRevisada {
  title: string;
  /** A dónde manda el redirect del grounding, o null si no redirigió. */
  destino: string | null;
  status: number | null;
  error?: string;
}

interface Corrida {
  modelo: string;
  contextoId: string;
  corrida: number;
  /** "ok", "sin_fuentes", "sin_items" o "error". */
  estado: string;
  error?: string;
  consultas: number;
  queries: string[];
  fuentes: number;
  items: (TrendItem & { anios: number[]; url: UrlRevisada | null })[];
  busqueda: Uso;
  estructura: Uso | null;
}

interface Uso {
  ms: number;
  entrada: number;
  cacheada: number;
  salida: number;
  razonamiento: number;
  pasos: number;
  costoTokens: number | null;
  costoBusquedas: number;
}

const resolve = createModelResolver(process.env, process.env.AI_MODEL ?? DEFAULT_MODEL_ID);

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

function hoyEnMerida(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ });
}

function listaEnv(nombre: string): string[] | null {
  const raw = process.env[nombre]?.trim();
  return raw
    ? raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : null;
}

/** Los años que nombra una tendencia (en su texto o en su URL final). */
function aniosDe(textos: (string | null | undefined)[]): number[] {
  const encontrados = new Set<number>();
  for (const t of textos) {
    for (const m of (t ?? "").matchAll(/\b(20[1-3]\d)\b/g)) encontrados.add(Number(m[1]));
  }
  return [...encontrados].sort();
}

/**
 * Sigue la liga de una fuente como lo haría el creator al darle clic: primero
 * el redirect de Google (vertexaisearch…/grounding-api-redirect), después la
 * página. Un 403 de un sitio que bloquea bots no es una liga rota: se anota y
 * se lee a mano.
 */
async function revisarUrl(title: string, uri: string): Promise<UrlRevisada> {
  const señal = () => AbortSignal.timeout(12_000);
  try {
    const primero = await fetch(uri, { redirect: "manual", signal: señal() });
    const location = primero.headers.get("location");
    if (!location) return { title, destino: null, status: primero.status };
    const destino = new URL(location, uri).toString();
    try {
      const final = await fetch(destino, {
        redirect: "follow",
        signal: señal(),
        headers: { "user-agent": "Mozilla/5.0 (bake-off de Ritmo)" },
      });
      void final.body?.cancel();
      return { title, destino: final.url || destino, status: final.status };
    } catch (error) {
      return { title, destino, status: null, error: String(error).slice(0, 120) };
    }
  } catch (error) {
    return { title, destino: null, status: null, error: String(error).slice(0, 120) };
  }
}

function usoDe(
  modeloId: string,
  ms: number,
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    inputTokenDetails?: { cacheReadTokens?: number };
    outputTokenDetails?: { reasoningTokens?: number };
  },
  pasos: number,
  consultas: number,
): Uso {
  const [provider, ...resto] = modeloId.split(":");
  const model = resto.join(":");
  const entrada = usage.inputTokens ?? 0;
  const salida = usage.outputTokens ?? 0;
  const cacheada = usage.inputTokenDetails?.cacheReadTokens ?? 0;
  const precio = priceAt(modeloId, new Date());
  return {
    ms,
    entrada,
    cacheada,
    salida,
    razonamiento: usage.outputTokenDetails?.reasoningTokens ?? 0,
    pasos,
    costoTokens: costOf({
      provider: provider ?? "",
      model,
      inputTokens: entrada,
      outputTokens: salida,
      cachedInputTokens: cacheada,
      stepsCount: pasos,
    }),
    costoBusquedas: consultas * (precio?.perSearch ?? 0),
  };
}

async function correr(
  modeloEntrada: string,
  estructuraEntrada: string,
  ctx: Contexto,
  n: number,
): Promise<Corrida> {
  const [entrada] = parseModelChain(modeloEntrada);
  const [entradaEstructura] = parseModelChain(estructuraEntrada);
  if (!entrada || !entradaEstructura) throw new Error(`Modelo inválido: ${modeloEntrada}`);
  const vacio: Uso = {
    ms: 0,
    entrada: 0,
    cacheada: 0,
    salida: 0,
    razonamiento: 0,
    pasos: 0,
    costoTokens: 0,
    costoBusquedas: 0,
  };
  const base: Corrida = {
    modelo: modeloEntrada,
    contextoId: ctx.id,
    corrida: n,
    estado: "error",
    consultas: 0,
    queries: [],
    fuentes: 0,
    items: [],
    busqueda: vacio,
    estructura: null,
  };

  const arranque = Date.now();
  let busqueda;
  try {
    busqueda = await generateText({
      model: resolve(modeloEntrada),
      tools: { google_search: GOOGLE_SEARCH_TOOL },
      prompt: promptDeBusqueda(ctx.contexto),
    });
  } catch (error) {
    return { ...base, error: String(error).slice(0, 300) };
  }
  const consultas = contarConsultas(busqueda.steps);
  const queries = busqueda.steps.flatMap((step) => {
    const q = (
      step.providerMetadata as
        { google?: { groundingMetadata?: { webSearchQueries?: unknown } } } | undefined
    )?.google?.groundingMetadata?.webSearchQueries;
    return Array.isArray(q) ? q.map(String) : [];
  });
  const usoBusqueda = usoDe(
    entrada.id,
    Date.now() - arranque,
    busqueda.totalUsage,
    busqueda.steps.length,
    consultas,
  );
  await registrarGasto({
    script: "bakeoff-ritmo",
    provider: entrada.provider,
    model: entrada.model,
    task: "trends_search",
    inputTokens: usoBusqueda.entrada,
    outputTokens: usoBusqueda.salida,
    searchQueries: consultas,
  });

  const fuentes = busqueda.steps.flatMap((step) => extraerFuentes(step.providerMetadata));
  const unicas = [...new Map(fuentes.map((f) => [f.title, f])).values()];
  const conBusqueda = {
    ...base,
    consultas,
    queries,
    fuentes: unicas.length,
    busqueda: usoBusqueda,
  };
  if (unicas.length === 0) return { ...conBusqueda, estado: "sin_fuentes" };

  const arranqueEstructura = Date.now();
  let estructura;
  try {
    estructura = await generateObject({
      model: resolve(estructuraEntrada),
      schema: esquemaDeEstructura,
      prompt: promptDeEstructura(busqueda.text, unicas),
    });
  } catch (error) {
    return { ...conBusqueda, error: `estructura: ${String(error).slice(0, 300)}` };
  }
  const usoEstructura = usoDe(
    entradaEstructura.id,
    Date.now() - arranqueEstructura,
    estructura.usage,
    1,
    0,
  );
  await registrarGasto({
    script: "bakeoff-ritmo",
    provider: entradaEstructura.provider,
    model: entradaEstructura.model,
    task: "trends_structure",
    inputTokens: usoEstructura.entrada,
    outputTokens: usoEstructura.salida,
  });

  const items = ensamblarTendencias(estructura.object.tendencias, unicas).slice(0, MAX_TENDENCIAS);
  const revisados = [];
  for (const item of items) {
    const url = await revisarUrl(item.sourceTitle, item.sourceUrl);
    revisados.push({
      ...item,
      url,
      anios: aniosDe([item.topic, item.blurb, url.destino]),
    });
  }
  return {
    ...conBusqueda,
    estado: items.length === 0 ? "sin_items" : "ok",
    estructura: usoEstructura,
    items: revisados,
  };
}

// ── Reporte ───────────────────────────────────────────────────────────

const usd = (n: number | null) => (n === null ? "sin precio" : `$${n.toFixed(4)}`);
const prom = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);
const mediana = (xs: number[]) => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

function urlOk(u: UrlRevisada | null): boolean {
  return !!u?.destino && u.status !== null && u.status < 400;
}

function reporte(corridas: Corrida[], fecha: string, estructuraEntrada: string): string {
  const anioHoy = Number(fecha.slice(0, 4));
  const modelos = [...new Set(corridas.map((c) => c.modelo))];
  const lineas: string[] = [
    `# Bake-off de Ritmo — ${fecha}`,
    "",
    "Generado por `apps/api/scripts/trends-bakeoff/run.ts`: el camino de producción",
    `(búsqueda con \`google_search\`, estructura con \`${estructuraEntrada}\`), sin base.`,
    "Costo: tokens con `model-prices.ts` a la tarifa de hoy; búsquedas a $14 por mil, sin",
    "restar la cuota gratis. «URL ok»: el redirect del grounding lleva a una página que",
    "contesta < 400 (un 403 de un sitio que bloquea bots cuenta como no ok y se lee a mano).",
    "«Años viejos»: tendencias que nombran un año anterior al actual en su texto o su URL.",
    "",
    "## Resumen por modelo",
    "",
    "| Modelo | Corridas | Sin fuentes / error | Consultas (prom.) | Fuentes (prom.) | Tendencias (prom.) | URL ok | Años viejos | Búsqueda (mediana) | Razonamiento (prom.) | Costo tokens / consulta | Búsquedas / consulta | Total / consulta |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const m of modelos) {
    const cs = corridas.filter((c) => c.modelo === m);
    const fallidas = cs.filter((c) => c.estado !== "ok").length;
    const items = cs.flatMap((c) => c.items);
    const okUrls = items.filter((i) => urlOk(i.url)).length;
    const viejos = items.filter((i) => i.anios.some((a) => a < anioHoy)).length;
    const tokens = cs.map((c) => (c.busqueda.costoTokens ?? 0) + (c.estructura?.costoTokens ?? 0));
    const busq = cs.map((c) => c.busqueda.costoBusquedas);
    lineas.push(
      `| \`${m}\` | ${cs.length} | ${fallidas} | ${prom(cs.map((c) => c.consultas)).toFixed(1)} | ` +
        `${prom(cs.map((c) => c.fuentes)).toFixed(1)} | ${prom(cs.map((c) => c.items.length)).toFixed(1)} | ` +
        `${okUrls}/${items.length} | ${viejos}/${items.length} | ` +
        `${(mediana(cs.map((c) => c.busqueda.ms)) / 1000).toFixed(1)} s | ` +
        `${Math.round(prom(cs.map((c) => c.busqueda.razonamiento)))} | ${usd(prom(tokens))} | ` +
        `${usd(prom(busq))} | ${usd(prom(tokens) + prom(busq))} |`,
    );
  }
  lineas.push("", "## Por contexto", "");
  for (const ctx of CONTEXTOS) {
    const cs = corridas.filter((c) => c.contextoId === ctx.id);
    if (cs.length === 0) continue;
    lineas.push(`### ${ctx.nombre} (\`${ctx.id}\`)`, "");
    for (const c of cs) {
      lineas.push(
        `#### \`${c.modelo}\` · corrida ${c.corrida} · ${c.estado}`,
        "",
        `- Consultas (${c.consultas}): ${c.queries.map((q) => `«${q}»`).join(", ") || "ninguna"}`,
        `- Fuentes únicas: ${c.fuentes} · búsqueda ${(c.busqueda.ms / 1000).toFixed(1)} s, ` +
          `entrada ${c.busqueda.entrada} / salida ${c.busqueda.salida} (razonamiento ${c.busqueda.razonamiento}), ` +
          `${c.busqueda.pasos} steps · ${usd(c.busqueda.costoTokens)} + búsquedas ${usd(c.busqueda.costoBusquedas)}` +
          (c.estructura
            ? ` · estructura ${(c.estructura.ms / 1000).toFixed(1)} s, ${usd(c.estructura.costoTokens)}`
            : ""),
      );
      if (c.error) lineas.push(`- Error: ${c.error.replace(/\n/g, " ")}`);
      lineas.push("");
      for (const i of c.items) {
        const host = i.url?.destino ? new URL(i.url.destino).host : "sin redirect";
        const status = i.url?.status ?? (i.url?.error ? "error" : "—");
        lineas.push(
          `- **${i.topic}** (${i.signal}, ${i.network}, ${i.format}) — ${i.blurb.replace(/\n/g, " ")}` +
            ` · _${i.sourceTitle}_ → ${host} [${status}]` +
            (i.anios.length > 0 ? ` · años: ${i.anios.join(", ")}` : ""),
        );
      }
      lineas.push("");
    }
  }
  return lineas.join("\n");
}

async function main() {
  const fecha = hoyEnMerida();
  const primera = parseModelChain(process.env.AI_MODEL_UTILITY ?? DEFAULT_STRUCTURE)[0];
  const estructuraEntrada = primera ? formatModelEntry(primera) : DEFAULT_STRUCTURE;
  const reportOnly = process.env.TRENDS_BAKEOFF_REPORT_ONLY?.trim();
  let corridas: Corrida[];
  const outDir = path.join(OUT_ROOT, fecha);
  if (reportOnly) {
    corridas = JSON.parse(await readFile(path.resolve(reportOnly), "utf8")) as Corrida[];
  } else {
    const modelos = listaEnv("TRENDS_BAKEOFF_MODELS") ?? DEFAULT_MODELS.split(",");
    const filtro = listaEnv("TRENDS_BAKEOFF_CONTEXTS");
    const contextos = CONTEXTOS.filter((c) => !filtro || filtro.includes(c.id));
    const vueltas = Number(process.env.TRENDS_BAKEOFF_RUNS ?? 3);
    corridas = [];
    await mkdir(outDir, { recursive: true });
    for (let n = 1; n <= vueltas; n++) {
      for (const ctx of contextos) {
        // Los modelos en paralelo: mismo contexto y mismo minuto, así la
        // diferencia no es que el mundo cambió entre una y otra.
        const ronda = await Promise.all(modelos.map((m) => correr(m, estructuraEntrada, ctx, n)));
        for (const c of ronda) {
          console.log(
            `[${c.modelo}] ${ctx.id} #${n}: ${c.estado}, ${c.consultas} consultas, ` +
              `${c.fuentes} fuentes, ${c.items.length} tendencias` +
              (c.error ? ` — ${c.error.slice(0, 160)}` : ""),
          );
        }
        corridas.push(...ronda);
        await writeFile(path.join(outDir, "raw.json"), JSON.stringify(corridas, null, 2));
        await espera(1_500);
      }
    }
  }
  const md = reporte(corridas, fecha, estructuraEntrada);
  await mkdir(REPORT_DIR, { recursive: true });
  const destino = path.join(REPORT_DIR, `${fecha}-reporte.md`);
  await writeFile(destino, `${md}\n`);
  console.log(`\nReporte: ${destino}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
