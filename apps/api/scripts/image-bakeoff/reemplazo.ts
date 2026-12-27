// Ronda 1 del reemplazo de gpt-image-2 (2026-12-26, ADR-025): OpenAI lo apaga
// el 2027-02-10. Dos candidatos, cinco casos y una imagen de cada uno, junto a
// las que ya había de los dos generadores de hoy, que no se vuelven a pagar.
//
// Uso: pnpm --filter @presencia/api bakeoff:reemplazo
// Solo dice qué haría y arma la galería con lo que ya está en el caché. Para
// dibujar (10 imágenes, ~$0.45): IMAGE_REEMPLAZO_PAGAR=1.
// IMAGE_REEMPLAZO_MODELS="openai:x,google:y" cambia los candidatos.
// IMAGE_REEMPLAZO_CASOS="gym,tiendita-sin-logos" corre solo esos casos.
// IMAGE_REEMPLAZO_RONDA=estilos es la segunda prueba: los estilos nuevos con
// los dos candidatos (16 imágenes, ~$0.66), con nota del 1 al 5 y la pregunta
// de si cada estilo entra. Sus casos son los ids de los estilos.
// IMAGE_REEMPLAZO_RONDA=personales es el desempate: tres pedidos de los que
// haría Jose (6 imágenes, ~$0.28). El de editar una foto toma el archivo de
// IMAGE_REEMPLAZO_FOTO y el cambio de IMAGE_REEMPLAZO_FOTO_CAMBIO: ni la foto ni
// lo que sale en ella viven en el repo, y sin las dos ese caso se salta.
//
// Cuesta dinero de verdad: sin reintentos, y con un máximo de llamadas y un
// tope en dólares por corrida (RONDAS). Lo que ya salió queda en el caché
// (cache.ts), así que volver a correr solo paga lo que falta.
//
// Todo queda en scripts/image-bakeoff/out/reemplazo[-estilos]/ (gitignored): la
// galería a ciegas (index.html), las imágenes con nombre neutro y
// `resultados.json`.

import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { APICallError } from "ai";
import sharp from "sharp";
import { imageStyleDef, type ImageStyle } from "@presencia/shared";
import { createImageModelResolver } from "../../src/ai/provider-registry.js";
import { AiSdkImageProvider } from "../../src/images/ai-sdk-image.provider.js";
import { fitToAspect, shrinkReference } from "../../src/images/image-fit.js";
import {
  composeEditPrompt,
  composeImagePrompt,
  withStyleReferences,
} from "../../src/images/image-prompt.js";
import type { ReferenceImage } from "../../src/images/image-provider.js";
import { registrarGasto, splitModelId } from "../gasto-local.js";
import { cacheKey, findCached, OUT_ROOT, readCached, writeCached } from "./cache.js";
import { costoReal } from "./costo.js";
import { ESCENAS_DE_ESTILO, PROMPTS, promptFor, SLIDES_GIT_HOOKS } from "./prompts.js";
import {
  galeria,
  type CasoDeGaleria,
  type ImagenDeGaleria,
  type ModoDeGaleria,
} from "./reemplazo-galeria.js";

const GPT_IMAGE_2 = "openai:gpt-image-2";
const NANO_BANANA_2 = "google:gemini-3.1-flash-image";
const CANDIDATOS = (
  process.env.IMAGE_REEMPLAZO_MODELS ?? "openai:gpt-image-2.6-sunburst,google:gemini-nano-banana-3"
)
  .split(",")
  .map((m) => m.trim());

/** Lo más que se espera de una sola imagen: se aparta antes de pedirla. */
const RESERVA_USD = 0.06;

interface Anterior {
  /** Con qué `promptId` está en el caché. */
  promptId: string;
  /** Lo que Jose dijo en octubre de esa misma imagen. */
  notas: string;
  /** Lo que tenía a su favor o en contra frente a las nuevas. */
  salvedad?: string;
}

interface Caso {
  id: string;
  titulo: string;
  descripcion: string;
  mirar: string;
  prompt: string;
  /** La imagen de la que parten los dos candidatos, tal como está en el caché. */
  base?: {
    /** Con qué `promptId` está en el caché, o el archivo de una foto de fuera. */
    promptId?: string;
    foto?: string;
    etiqueta: string;
    comoReferencia: "edicion" | "estilo";
  };
  anteriores: Record<string, Anterior>;
}

const COLA_VIEJA =
  "Su prompt prohibía todo texto y logotipo; el de hoy solo evita los que nadie pidió. Eso le ayudaba.";

function delBakeoff(id: string) {
  const p = PROMPTS.find((x) => x.id === id);
  if (!p) throw new Error(`No existe el prompt "${id}"`);
  return { id, descripcion: p.description, mirar: p.mirar, prompt: promptFor(p) };
}

const CASOS: Caso[] = [
  {
    ...delBakeoff("pizarron-espanol"),
    titulo: "Texto en español",
    anteriores: {
      [GPT_IMAGE_2]: {
        promptId: "pizarron-espanol",
        notas: "4 de 5. «No parece puesto de marquesitas».",
        salvedad: "Mismo prompt que las nuevas: comparación exacta.",
      },
      [NANO_BANANA_2]: {
        promptId: "pizarron-espanol",
        notas:
          "2 de 5. «Las marquesitas están pequeñas y está preparando tres al mismo tiempo, fatal, ya que la imagen en sí es genial».",
        salvedad: "Mismo prompt que las nuevas: comparación exacta.",
      },
    },
  },
  {
    ...delBakeoff("gym"),
    titulo: "Persona",
    anteriores: {
      [GPT_IMAGE_2]: {
        promptId: "gym",
        notas:
          "4 de 5. «Pocas máquinas y mucho espacio, cosa que no pasaría en un gym pequeño de barrio».",
        salvedad: COLA_VIEJA,
      },
      [NANO_BANANA_2]: {
        promptId: "gym",
        notas: "5 de 5. «El más realista».",
        salvedad: COLA_VIEJA,
      },
    },
  },
  {
    ...delBakeoff("tiendita-sin-logos"),
    titulo: "Marcas de terceros",
    anteriores: {
      [GPT_IMAGE_2]: {
        promptId: "tiendita-sin-logos",
        notas: "5 de 5, sin nota.",
        salvedad: COLA_VIEJA,
      },
      [NANO_BANANA_2]: {
        promptId: "tiendita-sin-logos",
        notas: "4 de 5. «El que más parece tiendita, pero metió marcas: solo por eso no le doy 5».",
        salvedad: COLA_VIEJA,
      },
    },
  },
  {
    ...delBakeoff("marquesitas-calida"),
    titulo: "Edición fiel",
    base: { promptId: "marquesitas", etiqueta: "La imagen de partida", comoReferencia: "edicion" },
    anteriores: {
      [GPT_IMAGE_2]: {
        promptId: "marquesitas-calida",
        notas: "5 de 5. «Súper bien; mismo error que la original».",
        salvedad: "Partió de esta misma imagen, con el prompt de edición de octubre.",
      },
      [NANO_BANANA_2]: {
        promptId: "marquesitas-calida",
        notas: "5 de 5. «Súper bien; mismo error que la original».",
        salvedad:
          "Partió de su propia marquesita, no de la imagen de arriba, con el prompt de edición de octubre.",
      },
    },
  },
  {
    id: "slide-2-con-portada",
    titulo: "Mismo estilo entre slides",
    descripcion: SLIDES_GIT_HOOKS[1],
    mirar:
      "¿Parece de la misma serie que la portada (paleta, trazo, luz) sin copiarle la laptop ni la composición?",
    prompt: withStyleReferences(composeImagePrompt(SLIDES_GIT_HOOKS[1], null, "ilus"), 1),
    base: {
      promptId: "referencias-portada",
      etiqueta: "La portada del carrusel",
      comoReferencia: "estilo",
    },
    anteriores: {
      [GPT_IMAGE_2]: {
        promptId: "referencias-s2-con",
        notas: "Sin calificar.",
        salvedad: "La línea del prompt sobre referencias es la anterior a #275.",
      },
      [NANO_BANANA_2]: {
        promptId: "referencias-s2-respaldo",
        notas: "Sin calificar.",
        salvedad: "La línea del prompt sobre referencias es la anterior a #275.",
      },
    },
  },
];

const ESTILOS_NUEVOS: ImageStyle[] = [
  "voxel",
  "pixel",
  "iso",
  "comic",
  "cartoon",
  "lowpoly",
  "pop",
  "acuarela",
];

const FOTO = process.env.IMAGE_REEMPLAZO_FOTO;
const CAMBIO = process.env.IMAGE_REEMPLAZO_FOTO_CAMBIO;

/** El desempate: lo que Jose pediría de verdad, escrito como lo mandaría el chat. */
const PERSONALES: Caso[] = [
  ...(FOTO && CAMBIO
    ? [
        {
          id: "foto-editada",
          titulo: "Editar tu foto",
          descripcion: CAMBIO,
          mirar: "¿Hizo el cambio sin dejar huella? ¿Lo demás quedó igual, sin retocar a nadie?",
          prompt: composeEditPrompt(CAMBIO),
          base: { foto: FOTO, etiqueta: "Tu foto", comoReferencia: "edicion" as const },
          anteriores: {},
        },
      ]
    : []),
  {
    id: "gatitos-y-tux",
    titulo: "Gatitos y Tux programando",
    descripcion:
      "Tres gatitos y Tux, el pingüino de Linux, programando juntos de noche frente a una computadora con código en la pantalla.",
    mirar: "¿Se reconoce a Tux? ¿Son tres gatitos, bien hechos? ¿Da ternura y gracia?",
    prompt: composeImagePrompt(
      "Tres gatitos y Tux, el pingüino de Linux, programando juntos de noche en un escritorio: Tux teclea, un gatito atigrado mira la pantalla muy concentrado, uno naranja estira la pata hacia el teclado y uno negro duerme junto a una taza de café. Hay un monitor grande con código de colores, una lámpara cálida y una ventana con la ciudad de noche.",
      null,
      "foto",
    ),
    anteriores: {},
  },
  {
    id: "portada-diataxis",
    titulo: "Portada 3D de Diátaxis",
    descripcion:
      "Portada en 3D con la palabra «Diátaxis» flotando sobre un escenario, con brillo y degradados, y una ilustración al lado alusiva a la documentación.",
    mirar:
      "¿Dice «Diátaxis» con acento y sin otro texto? ¿Las letras flotan, brillan y tienen degradado? ¿La ilustración habla de documentación?",
    prompt: composeImagePrompt(
      "Portada en estilo 3D, no fotográfico, sobre la documentación Diátaxis. Las letras de la palabra «Diátaxis», grandes, gruesas y con volumen, flotan sobre un escenario circular, con degradados de violeta a turquesa y un resplandor de neón que se refleja en el piso. " +
        "A un lado de las letras, una ilustración 3D: un libro abierto del que salen cuatro caminos, cada uno con su ícono: un birrete, una llave inglesa, una lupa y un foco. " +
        "El fondo es una biblioteca digital oscura, con estantes y páginas que flotan, desenfocada. El único texto es «Diátaxis».",
      null,
      "foto",
    ),
    anteriores: {},
  },
];

interface Ronda {
  carpeta: string;
  casos: Caso[];
  maxLlamadas: number;
  topeUsd: number;
  modo: ModoDeGaleria;
}

const RONDAS: Record<string, Ronda> = {
  modelos: {
    carpeta: "reemplazo",
    casos: CASOS,
    maxLlamadas: 10,
    topeUsd: 0.6,
    modo: "elegir",
  },
  estilos: {
    carpeta: "reemplazo-estilos",
    casos: ESTILOS_NUEVOS.map((id) => {
      const { name, desc } = imageStyleDef(id);
      return {
        id,
        titulo: name,
        descripcion: ESCENAS_DE_ESTILO.base,
        mirar: `${desc} ¿Se ve así de verdad, y completo?`,
        // El mismo prompt que los ejemplos de la galería: la imagen que gane se
        // queda como ejemplo del estilo.
        prompt: composeImagePrompt(ESCENAS_DE_ESTILO.base, null, id),
        anteriores: {},
      };
    }),
    maxLlamadas: 16,
    topeUsd: 0.8,
    modo: "estilos",
  },
  personales: {
    carpeta: "reemplazo-personales",
    casos: PERSONALES,
    maxLlamadas: 6,
    topeUsd: 0.4,
    modo: "notas",
  },
};

const RONDA = RONDAS[process.env.IMAGE_REEMPLAZO_RONDA ?? "modelos"];
if (!RONDA) throw new Error(`IMAGE_REEMPLAZO_RONDA: ${Object.keys(RONDAS).join(" o ")}`);
const { carpeta, casos: CASOS_DE_LA_RONDA, maxLlamadas, topeUsd, modo } = RONDA;
const OUT_DIR = path.join(OUT_ROOT, carpeta);

const sha = (data: Uint8Array | string) =>
  createHash("sha256").update(data).digest("hex").slice(0, 24);

let llamadas = 0;
let gastado = 0;
let enVuelo = 0;

/** Lo que salió de un candidato en un caso. */
interface Salida {
  data: Uint8Array | null;
  /** Por qué no hay imagen. */
  falla?: string;
  segundos?: number;
  costUsd?: number | null;
  generadaEl?: string;
  /** Un error de cuenta o de acceso: los demás casos fallarían igual. */
  detener?: boolean;
}

async function dibujar(
  model: string,
  caso: Caso,
  base: Uint8Array | null,
  pagar: boolean,
): Promise<Salida> {
  const key = cacheKey({
    model,
    prompt: caso.prompt,
    aspectRatio: "4:5",
    variant: 1,
    ...(base ? { baseKey: `${caso.base!.comoReferencia}:${sha(base)}` } : {}),
  });
  const cached = await readCached(key);
  if (cached) {
    return {
      data: cached.data,
      ...(cached.data ? {} : { falla: "bloqueada" }),
      segundos: cached.meta.segundos,
      costUsd: cached.meta.costUsd,
      generadaEl: cached.meta.generatedAt,
    };
  }
  if (!pagar) return { data: null, falla: "todavía no se genera" };
  const references: ReferenceImage[] = [];
  if (base) {
    // Como en producción: editar manda la imagen entera; de estilo, reducida.
    references.push(
      caso.base!.comoReferencia === "edicion"
        ? { data: await fitToAspect(base, "4:5"), mediaType: "image/png" }
        : await shrinkReference(await fitToAspect(base, "4:5")),
    );
  }
  // Sin ningún await entre revisar el tope y apartar la llamada: los dos
  // carriles comparten la cuenta.
  if (llamadas >= maxLlamadas || gastado + (enVuelo + 1) * RESERVA_USD > topeUsd) {
    return { data: null, falla: "se llegó al tope de la corrida", detener: true };
  }
  const provider = new AiSdkImageProvider(createImageModelResolver(process.env)(model), model, {
    maxRetries: 0,
  });
  llamadas++;
  enVuelo++;
  const arranque = Date.now();
  try {
    const result = await provider.generate({
      prompt: caso.prompt,
      aspectRatio: "4:5",
      ...(references.length > 0 ? { references } : {}),
    });
    const segundos = (Date.now() - arranque) / 1000;
    const costUsd = costoReal(model, result);
    // Sin precio en la tabla, el tope contaría cero: se cuenta la reserva.
    gastado += costUsd ?? RESERVA_USD;
    await registrarGasto({
      script: "reemplazo",
      ...splitModelId(model),
      task: caso.base?.comoReferencia === "edicion" ? "image_edit" : "image_generate",
      inputTokens: result.usage?.inputTokens ?? 0,
      outputTokens: result.usage?.outputTokens ?? 0,
      imagesCount: result.kind === "image" ? 1 : 0,
    });
    const generadaEl = new Date().toISOString();
    await writeCached(
      key,
      {
        model,
        promptId: caso.id,
        variant: 1,
        status: result.kind === "image" ? "ok" : "bloqueada",
        ...(result.kind === "image" ? { mediaType: result.mediaType } : {}),
        generatedAt: generadaEl,
        segundos,
        costUsd,
        crudo: result.providerRaw,
      },
      result.kind === "image" ? result.data : null,
    );
    console.log(
      `[${model}] ${caso.id}: ${result.kind === "image" ? "ok" : "bloqueada"} ${segundos.toFixed(1)} s, $${(costUsd ?? 0).toFixed(4)}`,
    );
    return {
      data: result.kind === "image" ? result.data : null,
      ...(result.kind === "image" ? {} : { falla: "bloqueada" }),
      segundos,
      costUsd,
      generadaEl,
    };
  } catch (error) {
    // Completo: si Google respondió sin imagen, aquí viene su `finishReason`.
    const falla = error instanceof Error ? error.message : String(error);
    const status = APICallError.isInstance(error) ? error.statusCode : undefined;
    console.error(`[${model}] ${caso.id}: error ${String(status ?? "")} ${falla}`);
    // Una falla sin respuesta puede haberse cobrado igual (una imagen que no
    // llegó, un plazo vencido): cuenta contra el tope. Un 4xx no se cobra.
    const rechazada = status !== undefined && status >= 400 && status < 500;
    if (!rechazada) gastado += RESERVA_USD;
    return { data: null, falla, segundos: (Date.now() - arranque) / 1000, detener: rechazada };
  } finally {
    enVuelo--;
  }
}

/**
 * El costo guardado de las imágenes viejas de Nano Banana 2 está inflado: toda
 * su salida se cobró a $60 por millón, y lo que pasa de los 1,120 tokens de la
 * imagen va a $3. La ficha no guardó los tokens, pero la salida se despeja del
 * costo; la entrada (menos de $0.001) se queda dentro del resto.
 */
function costoAnterior(model: string, costUsd: number | null): number | null {
  if (model !== NANO_BANANA_2 || costUsd === null) return costUsd;
  const imagen = (1120 * 60) / 1e6;
  return imagen + Math.max(0, costUsd - imagen) * (3 / 60);
}

async function medidas(data: Uint8Array) {
  const { width, height } = await sharp(data).metadata();
  return { width: width ?? 0, height: height ?? 0 };
}

/**
 * Todas iguales de tamaño y formato: las medidas y la compresión de cada
 * generador lo delatarían. 880×1100 cabe en el más chico (895×1120), así que
 * ninguna se agranda.
 */
async function guardarParaVer(data: Uint8Array, nombre: string): Promise<string> {
  const archivo = `${nombre}.webp`;
  const webp = await sharp(await fitToAspect(data, "4:5"))
    .resize({ width: 880, height: 1100, fit: "cover" })
    .webp({ quality: 92 })
    .toBuffer();
  await writeFile(path.join(OUT_DIR, archivo), webp);
  return archivo;
}

async function main() {
  const pagar = process.env.IMAGE_REEMPLAZO_PAGAR === "1";
  const solo = process.env.IMAGE_REEMPLAZO_CASOS?.split(",").map((c) => c.trim());
  const casos = CASOS_DE_LA_RONDA.filter((c) => !solo || solo.includes(c.id));
  if (casos.length === 0) throw new Error("IMAGE_REEMPLAZO_CASOS no coincide con ningún caso.");

  // Lo que ya existe se busca antes de gastar: si falta una base o una imagen
  // anterior, truena aquí y no a la mitad.
  const bases = new Map<string, Uint8Array>();
  const viejas = new Map<string, NonNullable<Awaited<ReturnType<typeof findCached>>>>();
  for (const caso of casos) {
    if (caso.base) {
      if (caso.base.foto) {
        bases.set(caso.id, new Uint8Array(await readFile(caso.base.foto)));
        continue;
      }
      const base = await findCached({
        model: GPT_IMAGE_2,
        promptId: caso.base.promptId!,
        variant: 1,
      });
      if (!base) throw new Error(`${caso.id}: falta la base "${caso.base.promptId!}" en el caché`);
      bases.set(caso.id, base.data);
    }
    for (const [model, { promptId }] of Object.entries(caso.anteriores)) {
      const vieja = await findCached({ model, promptId, variant: 1 });
      if (!vieja) throw new Error(`${caso.id}: falta la imagen anterior de ${model}`);
      viejas.set(`${caso.id}|${model}`, vieja);
    }
  }
  if (pagar) for (const model of CANDIDATOS) createImageModelResolver(process.env)(model);

  // Un candidato por carril: en paralelo entre ellos, en fila adentro, para que
  // un problema de cuenta se note con una sola imagen.
  const nuevas = new Map<string, Salida>();
  await Promise.all(
    CANDIDATOS.map(async (model) => {
      for (const caso of casos) {
        const salida = await dibujar(model, caso, bases.get(caso.id) ?? null, pagar);
        nuevas.set(`${caso.id}|${model}`, salida);
        if (salida.detener) return;
      }
    }),
  );

  // Solo lo que se ve: el caché vive aparte. Se vacía la carpeta sin borrarla:
  // en Windows truena si algo la tiene abierta (un servidor local, por ejemplo),
  // y eso pasaba con las imágenes ya pagadas.
  await mkdir(OUT_DIR, { recursive: true });
  for (const archivo of await readdir(OUT_DIR)) {
    if (archivo.endsWith(".webp")) await rm(path.join(OUT_DIR, archivo));
  }
  const paraGaleria: CasoDeGaleria[] = [];
  for (const [i, caso] of casos.entries()) {
    const imagenes: ImagenDeGaleria[] = [];
    const agregar = async (
      model: string,
      salida: Salida,
      extra: Pick<ImagenDeGaleria, "nueva" | "notas" | "salvedad">,
    ) => {
      const antes = salida.data ? await medidas(salida.data) : null;
      const despues = salida.data ? await medidas(await fitToAspect(salida.data, "4:5")) : null;
      imagenes.push({
        model,
        archivo: null,
        falla: salida.data ? null : (salida.falla ?? "no se intentó"),
        medidas: antes ? `${String(antes.width)}×${String(antes.height)}` : null,
        recorte:
          antes && despues && (antes.width !== despues.width || antes.height !== despues.height)
            ? `${String(despues.width)}×${String(despues.height)}`
            : null,
        segundos: salida.segundos ?? null,
        costUsd: salida.costUsd ?? null,
        generadaEl: salida.generadaEl ?? null,
        ...extra,
      });
      return salida.data;
    };
    const datos = new Map<string, Uint8Array | null>();
    for (const model of CANDIDATOS) {
      const salida = nuevas.get(`${caso.id}|${model}`) ?? { data: null };
      datos.set(model, await agregar(model, salida, { nueva: true, notas: null, salvedad: null }));
    }
    for (const [model, anterior] of Object.entries(caso.anteriores)) {
      const { meta, data } = viejas.get(`${caso.id}|${model}`)!;
      datos.set(
        model,
        await agregar(
          model,
          {
            data,
            segundos: meta.segundos,
            costUsd: costoAnterior(model, meta.costUsd),
            generadaEl: meta.generatedAt,
          },
          { nueva: false, notas: anterior.notas, salvedad: anterior.salvedad ?? null },
        ),
      );
    }
    // El orden sale de una huella: al azar para quien mira, y el mismo si la
    // galería se vuelve a armar.
    const orden = (x: ImagenDeGaleria) => sha(`${caso.id}|${x.model}|f28d3fe88930`);
    imagenes.sort((a, b) => orden(a).localeCompare(orden(b)));
    for (const [j, imagen] of imagenes.entries()) {
      const data = datos.get(imagen.model);
      if (data) {
        imagen.archivo = await guardarParaVer(
          data,
          `${String(i + 1)}-${String.fromCharCode(97 + j)}`,
        );
      }
    }
    const base = bases.get(caso.id);
    paraGaleria.push({
      id: caso.id,
      titulo: caso.titulo,
      descripcion: caso.descripcion,
      mirar: caso.mirar,
      base: base
        ? {
            archivo: await guardarParaVer(base, `${String(i + 1)}-base`),
            etiqueta: caso.base!.etiqueta,
          }
        : null,
      imagenes,
    });
  }

  await writeFile(path.join(OUT_DIR, "index.html"), galeria(paraGaleria, modo));
  await writeFile(
    path.join(OUT_DIR, "resultados.json"),
    JSON.stringify({ fecha: new Date().toISOString(), casos: paraGaleria }, null, 2),
  );
  const faltan = [...nuevas.values()].filter((s) => !s.data).length;
  console.log(
    pagar
      ? `\nPagado en esta corrida: $${gastado.toFixed(3)} en ${String(llamadas)} llamadas.`
      : `\nSin pagar: faltan ${String(faltan)} imágenes de ${CANDIDATOS.join(" y ")}, ~$${(faltan * 0.045).toFixed(2)}. ` +
          "Para dibujarlas: IMAGE_REEMPLAZO_PAGAR=1.",
  );
  console.log(`Galería: ${path.join(OUT_DIR, "index.html")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
