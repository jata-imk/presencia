import { trendItemSchema, trendProposalSchema, type TrendItem } from "@presencia/shared";

// Cómo una tendencia gana su fuente.
//
// La regla del producto es "fuente citada siempre" (presencia-ritmo.md §4), y
// el punto de este archivo es que deje de ser una instrucción de prompt.
//
// Un modelo al que se le pide "cita la fuente" cita una fuente. A veces la que
// leyó, a veces una plausible que no existe, y las dos se ven igual en la
// pantalla. Peor: el caso en que inventa es justamente cuando no encontró
// nada, que es cuando el usuario más necesita saberlo — el doc lo llama "el
// momento de tentación de meter humo".
//
// Acá el modelo NO escribe la URL. Escribe un ÍNDICE a la lista de páginas que
// la búsqueda de verdad visitó (`groundingChunks` del metadata del proveedor),
// y la URL y el título se copian de esa lista. Un índice que no apunta a nada
// no produce un item sin fuente: produce un item menos.
//
// El costo de esta decisión es real y se acepta: si el modelo resume bien pero
// se equivoca de índice, se pierde una tendencia buena. Perder señal es
// recuperable; publicar una fuente inventada, no.

/**
 * Una página que la búsqueda visitó de verdad.
 *
 * Dos cosas que hay que saber de lo que Google devuelve acá, verificadas
 * contra la API real el 2026-09-20:
 *
 * - **`uri` no es la URL de la página**, es un redirect de
 *   `vertexaisearch.cloud.google.com` que apunta a ella. Google pide que se
 *   usen sus ligas de grounding, así que se guarda tal cual.
 * - **Ese redirect caduca** (del orden de semanas), y desde F9.6 eso dejó de
 *   ser teórico. El TTL pasó de 24 h a 7 días, y el barrido salta a las
 *   cuentas sin sesión viva: alguien que se ausenta un mes y vuelve ve su
 *   tanda guardada de inmediato —la lectura ya no dispara búsquedas— con
 *   ligas que pueden estar muertas, y no se refresca hasta el pase siguiente.
 *   Dentro de la semana del TTL no hay problema; el hueco es el del usuario
 *   que vuelve. La salida no es bajar el TTL sino guardar también la URL real
 *   cuando el metadata la traiga, o refrescar al detectar el regreso. Está
 *   anotado y sin hacer: hasta que haya usuarios que se ausenten, arreglarlo
 *   sería adivinar cuál de las dos.
 * - **`title` sí es legible**: viene el dominio real ("mexicofollowers.mx"),
 *   que es lo que el usuario lee en "Visto en …". La cita que ve es cierta
 *   aunque la liga pase por Google.
 */
export interface FuenteCitada {
  uri: string;
  title: string;
}

/**
 * Un item tal como lo emite el modelo: sin URL, con un índice a las fuentes.
 *
 * `sourceIndex` es la única forma que tiene de señalar procedencia. No hay un
 * campo de URL que pueda llenar, ni siquiera por accidente.
 */
export interface TendenciaCruda {
  topic: string;
  signal: string;
  network: string;
  format: string;
  blurb: string;
  sourceIndex: number;
  /** La propuesta de publicación. `null` si el modelo no tuvo una buena. */
  titulo?: string | null;
  gancho?: string | null;
}

/**
 * Saca las páginas citadas del metadata del proveedor.
 *
 * Va defensivo a propósito: es la forma de un proveedor externo, no un
 * contrato nuestro, y cambia sin avisar. Lo que no se entienda se descarta —
 * quedarse sin fuentes hace que el refresco no escriba nada, que es el
 * resultado correcto. Un `as` optimista acá terminaría en URLs `undefined`
 * renderizadas como enlaces.
 */
export function extraerFuentes(providerMetadata: unknown): FuenteCitada[] {
  const google = leerObjeto(leerObjeto(providerMetadata)?.google);
  const grounding = leerObjeto(google?.groundingMetadata);
  const chunks = grounding?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const fuentes: FuenteCitada[] = [];
  for (const chunk of chunks) {
    const web = leerObjeto(leerObjeto(chunk)?.web);
    const uri = typeof web?.uri === "string" ? web.uri : null;
    if (!web || !uri) continue;
    const title = typeof web.title === "string" && web.title.trim().length > 0 ? web.title : uri;
    fuentes.push({ uri, title });
  }
  return fuentes;
}

/**
 * Cruza lo que el modelo escribió con lo que la búsqueda leyó.
 *
 * Un item sobrevive solo si su índice apunta a una página real y si lo demás
 * pasa el schema. La URL y el título salen SIEMPRE de la fuente, nunca del
 * texto del modelo, aunque el modelo hubiera escrito una.
 *
 * También se descartan los temas repetidos: dos páginas distintas sobre lo
 * mismo son una sola tendencia, y verla dos veces en la pantalla se lee como
 * un bug.
 */
export function ensamblarTendencias(
  crudas: readonly TendenciaCruda[],
  fuentes: readonly FuenteCitada[],
): TrendItem[] {
  const vistos = new Set<string>();
  const items: TrendItem[] = [];

  for (const cruda of crudas) {
    const fuente = fuentes[cruda.sourceIndex];
    if (!fuente) continue;

    const clave = cruda.topic.trim().toLowerCase();
    if (clave.length === 0 || vistos.has(clave)) continue;

    const parsed = trendItemSchema.safeParse({
      topic: cruda.topic,
      signal: cruda.signal,
      network: cruda.network,
      format: cruda.format,
      blurb: cruda.blurb,
      sourceTitle: fuente.title,
      sourceUrl: fuente.uri,
    });
    // Una señal fuera del enum, una red que no manejamos o un blurb vacío
    // tiran el item entero. Se prefiere una tendencia menos a una tendencia a
    // medias: el estado vacío del módulo ya sabe decir que no encontramos nada.
    if (!parsed.success) continue;

    vistos.add(clave);
    // La propuesta se valida APARTE, y si no pasa se cae ella sola: un título
    // demasiado largo o un gancho vacío no son razón para perder una
    // tendencia bien citada. La tarjeta de tendencia se pinta igual; solo esa
    // propuesta no aparece.
    const propuesta = trendProposalSchema.safeParse({ titulo: cruda.titulo, gancho: cruda.gancho });
    items.push(propuesta.success ? { ...parsed.data, propuesta: propuesta.data } : parsed.data);
  }

  return items;
}

/**
 * Cuántas consultas de búsqueda disparó la llamada.
 *
 * Es el número que decide la factura: el grounding se cobra por CONSULTA, no
 * por request ni por token, y una sola llamada puede lanzar varias. Antes no se
 * guardaba, así que cualquier proyección de costo era una corazonada.
 *
 * Si el proveedor no lo reporta queda en 0, que es honesto —no lo sabemos— y
 * distinguible de "no hubo búsqueda", porque eso deja la lista de fuentes
 * vacía.
 *
 * Solo `steps`, y esto no es un detalle: la primera versión sumaba además el
 * `providerMetadata` del resultado, que es una copia del último step, así que
 * reportaba el doble. Justo el número que existe para que las proyecciones de
 * costo dejen de ser una corazonada.
 */
export function contarConsultas(steps: readonly { providerMetadata?: unknown }[]): number {
  const deUno = (raw: unknown): number => {
    const google = (raw as { google?: { groundingMetadata?: { webSearchQueries?: unknown } } })
      ?.google;
    const queries = google?.groundingMetadata?.webSearchQueries;
    return Array.isArray(queries) ? queries.length : 0;
  };
  return steps.reduce((suma, step) => suma + deUno(step.providerMetadata), 0);
}

function leerObjeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null ? (valor as Record<string, unknown>) : null;
}
