import {
  HELP_TOOL_NAME,
  HELP_TOPICS,
  appViewLabel,
  domainOfUrl,
  isSessionHost,
  normalizeAttachmentRef,
  READ_LINK_TOOL_NAME,
  VIEW_FOLDER_FILE_TOOL_NAME,
  WEB_READS_PER_TURN,
  WEB_SEARCHES_PER_TURN,
  type ReadLinkOutput,
  type ViewAttachmentOutput,
  type WebSearchOutput,
} from "@presencia/shared";
import { networkOfCardPart } from "./card-attempts.js";
import {
  isAppActionPart,
  isAppReadPart,
  isCardToolPart,
  isImageToolPart,
  isMemoryUpdateToolPart,
  isViewToolPart,
  type AppActionToolPart,
  type AppReadToolPart,
  type CardToolPart,
  type ImageToolPart,
  type MemoryUpdateToolPart,
  type ViewToolPart,
  type WebToolPart,
} from "./chat-types.js";
import { NETWORK_LABELS } from "./network-labels.js";

// F10.10 (Chat Web.html): los pasos de una respuesta, en el orden en que
// pasaron: buscar, leer y crear borradores en UNA sola lista (decisión de
// Jose, 2026-10-28). Se derivan solo de los tool parts reales del mensaje:
// no se inventan pasos que el backend no reporta. Puro, para probarlo sin
// pintar nada; Steps.tsx los dibuja. F10.11: volver a ver un adjunto es un
// paso más, con la misma anatomía que leer una página (sin pase de diseño).
// F12.7: abrir un archivo de la carpeta del chat, igual, con sus palabras: no
// es "volver a ver", porque ese archivo nunca pasó por la conversación.

/**
 * `view`: un adjunto del chat; `file`: un archivo de su carpeta; `app`: algo de la
 * cuenta del creator, y `help`, la ayuda de Presencia (F12.9 PR3).
 */
export type StepKind =
  "search" | "read" | "view" | "file" | "card" | "image" | "memory" | "action" | "app" | "help";

/**
 * - live: corriendo; ok: terminó bien; part: terminó a medias (página larga o
 *   solo su descripción); fail: no se pudo, sin alarma (es de la web, no
 *   nuestro); error: una card que no se creó (sí es nuestro); stop: se detuvo
 *   el turno; skip: no se intentó por el tope del mensaje.
 */
export type StepState = "live" | "ok" | "part" | "fail" | "error" | "stop" | "skip";

/** Por qué no se pudo leer o buscar: elige el ícono en la lista abierta. */
export type StepReason =
  | "sesion"
  | "no_existe"
  | "ilegible"
  | "bloqueada"
  | "tiempo"
  | "grande"
  | "tipo"
  | "sitio"
  | "buscador"
  | "sin_resultados"
  // F10.11: el adjunto ya no está en el chat (o el archivo, en su carpeta); la
  // página no se pudo ver.
  | "sin_adjunto"
  | "sin_pagina";

export interface TurnStep {
  kind: StepKind;
  state: StepState;
  text: string;
  /** Un dato al lado, más tenue: "8 resultados", "es muy larga". */
  meta?: string;
  reason?: StepReason;
  /** El dominio, la consulta o lo que se revisó, para el encabezado. */
  target?: string;
}

/** El encabezado de la lista: su ícono y su texto. */
export interface StepsHeader {
  state: "live" | "done" | "fail" | "stop" | "limit";
  label: string;
}

/**
 * Un `crear_imagen` solo es paso cuando no es su propio bloque: mientras
 * corre, si falló, o si generó una propuesta anterior (`generaPropuesta`,
 * cuyo bloque es el de esa propuesta). Antes no se veía nada (review del PR 14).
 * Un `actualizar_memoria` lo es si `memoryUpdateVisible`, y un
 * `hacer_en_presencia`, si `appActionStepVisible` (F12.9).
 */
export type StepPart =
  | CardToolPart
  | WebToolPart
  | ViewToolPart
  | ImageToolPart
  | MemoryUpdateToolPart
  | AppActionToolPart
  | AppReadToolPart;

// F11: vive en shared (las fuentes lo usan, también las de Telegram).
export { domainOfUrl };

// Redes que piden sesión: se dice así ("pide iniciar sesión"); en cualquier
// otro sitio la misma respuesta del servidor es una cuenta o un muro de pago.
const isSocial = isSessionHost;

function inputOf<T>(part: StepPart): Partial<T> {
  return part.input ?? {};
}

function searchStep(part: StepPart, streaming: boolean): TurnStep {
  const consulta = inputOf<{ consulta: string }>(part).consulta?.trim();
  const q = consulta ? `'${consulta}'` : "en la web";
  if (part.state === "output-available") {
    const out = part.output as WebSearchOutput;
    if (out.estado === "ok") {
      const n = out.resultados.length;
      return {
        kind: "search",
        state: "ok",
        text: `Busqué ${q}`,
        meta: `${String(n)} ${n === 1 ? "resultado" : "resultados"}`,
      };
    }
    if (out.estado === "sin_resultados") {
      return {
        kind: "search",
        state: "fail",
        text: `Busqué ${q}: sin resultados`,
        reason: "sin_resultados",
      };
    }
    if (out.estado === "limite") {
      return {
        kind: "search",
        state: "skip",
        text: `No busqué ${q}: llegué al tope de ${String(WEB_SEARCHES_PER_TURN)} búsquedas`,
      };
    }
    return {
      kind: "search",
      state: "fail",
      text: `No pude buscar ${q}: el buscador no respondió`,
      reason: "buscador",
    };
  }
  if (part.state === "output-error") {
    return {
      kind: "search",
      state: "fail",
      text: `No pude buscar ${q}`,
      reason: "buscador",
    };
  }
  return streaming
    ? { kind: "search", state: "live", text: `Buscando ${q}…` }
    : {
        kind: "search",
        state: "stop",
        text: `Detuviste la búsqueda ${consulta ? `de ${q}` : "en la web"}`,
      };
}

interface ReadFail {
  text: string;
  reason: StepReason;
}

const genericFail = (d: string): ReadFail => ({ text: `No pude leer ${d}`, reason: "sitio" });

const READ_FAILS: Record<
  Exclude<ReadLinkOutput["estado"], "ok" | "limite">,
  (d: string) => ReadFail
> = {
  requiere_sesion: (d) => ({
    text: `No pude leer ${d}: ${isSocial(d) ? "pide iniciar sesión" : "pide cuenta o pago"}`,
    reason: "sesion",
  }),
  no_encontrada: (d) => ({
    text: `No encontré la página en ${d}: ya no existe`,
    reason: "no_existe",
  }),
  no_legible: (d) => ({ text: `No pude leer ${d}: no tiene texto legible`, reason: "ilegible" }),
  bloqueada: (d) => ({
    // Cubre más que las direcciones internas: un puerto raro, otro protocolo
    // o un usuario y contraseña en el enlace (safe-fetch.ts).
    text: `No abrí ${d}: por seguridad no abro ese tipo de dirección`,
    reason: "bloqueada",
  }),
  tiempo: (d) => ({ text: `${d} no contestó a tiempo`, reason: "tiempo" }),
  muy_grande: (d) => ({
    text: `La página de ${d} es demasiado grande para leerla`,
    reason: "grande",
  }),
  tipo_no_soportado: (d) => ({
    text: `Ese enlace de ${d} no es una página ni un PDF`,
    reason: "tipo",
  }),
  no_disponible: (d) => ({ text: `El sitio de ${d} falló al abrir`, reason: "sitio" }),
};

function readStep(part: StepPart, streaming: boolean): TurnStep {
  const url = inputOf<{ url: string }>(part).url;
  if (part.state === "output-available") {
    const out = part.output as ReadLinkOutput;
    const d = out.dominio ?? domainOfUrl(out.urlFinal ?? out.url);
    if (out.estado === "ok") {
      if (out.soloDescripcion) {
        return { kind: "read", state: "part", text: `De ${d} solo había la descripción` };
      }
      if (out.truncado) {
        return {
          kind: "read",
          state: "part",
          text: `Leí solo una parte de ${d}`,
          meta: "es muy larga",
        };
      }
      return { kind: "read", state: "ok", text: `Leí ${d}` };
    }
    if (out.estado === "limite") {
      return {
        kind: "read",
        state: "skip",
        text: `No abrí ${d}: llegué al tope de ${String(WEB_READS_PER_TURN)} páginas`,
      };
    }
    // Un estado que esta versión no conoce (una API más nueva con la pestaña
    // vieja abierta) no tumba el mensaje: cae al genérico.
    const fail = (READ_FAILS[out.estado] as ((d: string) => ReadFail) | undefined) ?? genericFail;
    return { kind: "read", state: "fail", ...fail(d) };
  }
  const d = domainOfUrl(url);
  if (part.state === "output-error") return { kind: "read", state: "fail", ...genericFail(d) };
  return streaming
    ? { kind: "read", state: "live", text: `Leyendo ${d}…` }
    : { kind: "read", state: "stop", text: `Lectura detenida: ${d}`, target: d };
}

// El modelo pide el archivo por su id (el que trae su línea o el índice): eso
// no se le enseña al creator. Mientras no hay output, si lo que pidió es un id,
// "un adjunto" o "un archivo de la carpeta".
const LOOKS_LIKE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

/** Lo que dice cada paso de abrir un archivo, según de dónde es. */
interface ViewCopy {
  kind: "view" | "file";
  unnamed: string;
  did: (name: string) => string;
  doing: (name: string) => string;
  notFound: (name: string) => string;
  limit: (name: string) => string;
  failed: (name: string) => string;
  stopped: (name: string) => string;
}

const ATTACHMENT_COPY: ViewCopy = {
  kind: "view",
  unnamed: "un adjunto",
  did: (name) => `Volví a ver ${name}`,
  doing: (name) => `Volviendo a ver ${name}…`,
  notFound: (name) => `No encontré ${name} en este chat`,
  limit: (name) => `No volví a ver ${name}: llegué al tope de este mensaje`,
  failed: (name) => `No pude volver a ver ${name}`,
  stopped: (name) => `Detuviste cuando volvía a ver ${name}`,
};

const UNNAMED_FOLDER_FILE = "un archivo de la carpeta";

const FOLDER_FILE_COPY: ViewCopy = {
  kind: "file",
  unnamed: UNNAMED_FOLDER_FILE,
  did: (name) => `Abrí ${name}`,
  doing: (name) => `Abriendo ${name}…`,
  // Sin nombre ya dice "de la carpeta": no se repite.
  notFound: (name) =>
    name === UNNAMED_FOLDER_FILE
      ? "No encontré ese archivo en la carpeta"
      : `No encontré ${name} en la carpeta`,
  limit: (name) => `No abrí ${name}: llegué al tope de este mensaje`,
  failed: (name) => `No pude abrir ${name}`,
  stopped: (name) => `Detuviste cuando abría ${name}`,
};

/** Las dos tools guardan lo mismo con otras llaves (`adjunto`/`archivo`, el id). */
function viewOf(part: StepPart): {
  copy: ViewCopy;
  asked: string;
  id: string | null;
  out: Omit<ViewAttachmentOutput, "attachmentId"> | null;
} {
  const done = part.state === "output-available";
  if (part.type === `tool-${VIEW_FOLDER_FILE_TOOL_NAME}`) {
    const out = done ? part.output : null;
    const asked = inputOf<{ archivo: string }>(part).archivo ?? "";
    return { copy: FOLDER_FILE_COPY, asked, id: out?.fileId ?? null, out };
  }
  const out = done ? (part.output as ViewAttachmentOutput) : null;
  const asked = inputOf<{ adjunto: string }>(part).adjunto ?? "";
  return { copy: ATTACHMENT_COPY, asked, id: out?.attachmentId ?? null, out };
}

/**
 * El nombre del archivo, nunca su id. Mientras el modelo lo escribe
 * (`input-streaming`) no se usa: "fec5c366" todavía no parece un id.
 */
function viewName(part: StepPart, { copy, asked, out }: ReturnType<typeof viewOf>): string {
  const written = part.state === "input-streaming" ? "" : asked;
  const names = [out?.nombre ?? "", written].map(normalizeAttachmentRef);
  return names.find((name) => name && !LOOKS_LIKE_ID.test(name)) ?? copy.unnamed;
}

/**
 * "pág. 4", "págs. 3–5"; con el total si se sabe ("pág. 9 de 6"). Un texto
 * largo no tiene páginas: se abre por partes ("parte 2 de 4", F12.7).
 */
function pagesMeta(
  pages: string | null | undefined,
  total?: number | null,
  kind?: ViewAttachmentOutput["tipo"],
): string | undefined {
  if (!pages) return undefined;
  if (kind === "text") return `parte ${pages.trim()}${total ? ` de ${String(total)}` : ""}`;
  // Una lista ("1,3") no es un rango: va tal cual.
  const range = /^\s*(\d+)\s*(?:-|–|—|a|al)\s*(\d+)\s*$/i.exec(pages);
  const label = range ? `págs. ${range[1]!}–${range[2]!}` : `pág. ${pages.trim()}`;
  return total ? `${label} de ${String(total)}` : label;
}

function viewStep(part: StepPart, streaming: boolean): TurnStep {
  const viewed = viewOf(part);
  const { copy, out } = viewed;
  const { kind } = copy;
  const name = viewName(part, viewed);
  if (out) {
    if (out.estado === "ok") {
      const pages = pagesMeta(out.paginas, out.totalPaginas, out.tipo);
      // "parte 1 de 3" ya dice que es solo una parte.
      const saysPart = out.tipo === "text" && pages !== undefined;
      return out.recortado
        ? {
            kind,
            state: "part",
            text: copy.did(name),
            meta: saysPart ? pages : pages ? `${pages}, solo una parte` : "solo una parte",
          }
        : { kind, state: "ok", text: copy.did(name), meta: pages };
    }
    if (out.estado === "pagina_no_disponible") {
      return {
        kind,
        state: "fail",
        text: `No pude ver ${pagesMeta(out.paginas, null, out.tipo) ?? "esa página"} de ${name}${out.totalPaginas ? ` (tiene ${String(out.totalPaginas)})` : ""}`,
        reason: "sin_pagina",
      };
    }
    if (out.estado === "limite") {
      return {
        kind,
        state: "skip",
        // El tope es de 3 archivos, de lo que suman o de intentos (ADR-029):
        // la línea no adivina cuál fue.
        text: copy.limit(name),
      };
    }
    // `no_encontrado`, o un estado que esta versión no conoce: el genérico.
    return {
      kind,
      state: "fail",
      text: out.estado === "no_encontrado" ? copy.notFound(name) : copy.failed(name),
      reason: "sin_adjunto",
    };
  }
  // Una falla nuestra (la tool o el storage), no un adjunto que no está: sin
  // motivo, con el ícono genérico.
  if (part.state === "output-error") {
    return { kind, state: "fail", text: copy.failed(name) };
  }
  return streaming
    ? { kind, state: "live", text: copy.doing(name) }
    : { kind, state: "stop", text: copy.stopped(name), target: name };
}

function cardStep(part: CardToolPart, streaming: boolean): TurnStep {
  const network = networkOfCardPart(part);
  const red = network ? ` para ${NETWORK_LABELS[network]}` : "";
  if (part.state === "output-available") {
    return { kind: "card", state: "ok", text: `Borrador${red}` };
  }
  if (part.state === "output-error") {
    return { kind: "card", state: "error", text: `No pude crear el borrador${red}` };
  }
  return streaming
    ? { kind: "card", state: "live", text: `Creando borrador${red}…` }
    : { kind: "card", state: "stop", text: `Se detuvo el borrador${red}` };
}

/**
 * Lo mismo que se volvió a ver dos veces en un mensaje (en paralelo o en otro
 * paso) es una sola vista: la API no lo vuelve a cargar (ADR-029), y la lista
 * tampoco lo cuenta dos veces.
 */
function withoutRepeatedViews(parts: readonly StepPart[]): StepPart[] {
  const seen = new Set<string>();
  return parts.filter((part) => {
    if (!isViewToolPart(part) || part.state !== "output-available") return true;
    const { out, id } = viewOf(part);
    if (out?.estado !== "ok" || !id) return true;
    const key = `${part.type}|${id}|${out.paginas ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function imageStep(part: ImageToolPart, streaming: boolean): TurnStep {
  if (part.state === "output-available") {
    const out = part.output;
    if ("generaPropuesta" in out && out.sinGenerar) {
      return { kind: "image", state: "fail", text: "No se generó la imagen que propuse antes" };
    }
    return { kind: "image", state: "ok", text: "Pedí la imagen que propuse antes" };
  }
  // Sin rojo: el rojo es para un borrador que no se creó (Steps.tsx).
  if (part.state === "output-error") {
    return { kind: "image", state: "fail", text: "No pude preparar la imagen" };
  }
  return streaming
    ? { kind: "image", state: "live", text: "Preparando la imagen…" }
    : { kind: "image", state: "stop", text: "Se detuvo la imagen" };
}

/** F12.7 PR7b. Telegram dice lo mismo al cerrar la respuesta (telegram.copy.ts). */
function memoryStep(part: MemoryUpdateToolPart, streaming: boolean): TurnStep {
  const failed: TurnStep = {
    kind: "memory",
    state: "fail",
    text: "No pude actualizar tu memoria",
  };
  if (part.state === "output-available") {
    const out = part.output;
    if (out.estado === "cambiada") {
      return { kind: "memory", state: "ok", text: `Actualicé tu memoria: ${out.ahora}` };
    }
    // Al rehacer la respuesta a un «sí»: el cambio ya estaba hecho.
    if (out.estado === "igual") {
      return { kind: "memory", state: "part", text: `Tu memoria ya dice: ${out.ahora}` };
    }
    return failed;
  }
  if (part.state === "output-error") return failed;
  return streaming
    ? { kind: "memory", state: "live", text: "Actualizando tu memoria…" }
    : // No dice que no cambió: al detener, el guardado pudo alcanzar a terminar.
      { kind: "memory", state: "stop", text: "Se detuvo mientras actualizaba tu memoria" };
}

/** F12.9: con output solo llega aquí el cambio que el creator confirmó con un «sí». */
function actionStep(part: AppActionToolPart, streaming: boolean): TurnStep {
  if (part.state === "output-available") {
    const out = part.output;
    // El resultado es una frase con su punto; un paso va sin él.
    const text = "resultado" in out ? out.resultado.replace(/\.$/, "") : "";
    if (out.estado === "hecha") return { kind: "action", state: "ok", text };
    if (out.estado === "fallo") return { kind: "action", state: "fail", text };
    return { kind: "action", state: "fail", text: "No sé si el cambio quedó" };
  }
  if (part.state === "output-error") {
    return { kind: "action", state: "fail", text: "No pude preparar el cambio" };
  }
  return streaming
    ? { kind: "action", state: "live", text: "Preparando el cambio…" }
    : // No dice que no se hizo: al detener, el cambio pudo alcanzar a terminar.
      { kind: "action", state: "stop", text: "Se detuvo mientras preparaba el cambio" };
}

/** F12.9 PR3. Telegram dice lo mismo mientras corre (telegram-turn.ts, `stepLine`). */
function appReadStep(part: AppReadToolPart, streaming: boolean): TurnStep {
  if (part.type === `tool-${HELP_TOOL_NAME}`) {
    if (part.state === "output-available") {
      // Un tema que esta versión no conoce no se nombra.
      const names = part.output.temas.flatMap((topic) => HELP_TOPICS[topic] ?? []);
      return {
        kind: "help",
        state: "ok",
        text: `Consulté la ayuda${names.length > 0 ? `: ${names.join(", ")}` : ""}`,
      };
    }
    if (part.state === "output-error") {
      return { kind: "help", state: "fail", text: "No pude consultar la ayuda" };
    }
    return streaming
      ? { kind: "help", state: "live", text: "Consultando la ayuda…" }
      : { kind: "help", state: "stop", text: "Se detuvo mientras consultaba la ayuda" };
  }
  const target = appViewLabel(inputOf<{ que: string }>(part).que);
  if (part.state === "output-available" && part.output.estado === "ok") {
    return { kind: "app", state: "ok", text: `Revisé ${target}`, target };
  }
  if (part.state === "output-available" || part.state === "output-error") {
    return { kind: "app", state: "fail", text: `No pude revisar ${target}` };
  }
  return streaming
    ? { kind: "app", state: "live", text: `Revisando ${target}…` }
    : { kind: "app", state: "stop", text: `Se detuvo mientras revisaba ${target}` };
}

/** Los pasos de una respuesta en su orden. Un tool sin output solo sigue en curso mientras el turno llega. */
export function turnSteps(parts: readonly StepPart[], streaming: boolean): TurnStep[] {
  return withoutRepeatedViews(parts).map((part) =>
    isCardToolPart(part)
      ? cardStep(part, streaming)
      : isImageToolPart(part)
        ? imageStep(part, streaming)
        : isMemoryUpdateToolPart(part)
          ? memoryStep(part, streaming)
          : isAppActionPart(part)
            ? actionStep(part, streaming)
            : isAppReadPart(part)
              ? appReadStep(part, streaming)
              : isViewToolPart(part)
                ? viewStep(part, streaming)
                : part.type === `tool-${READ_LINK_TOOL_NAME}`
                  ? readStep(part, streaming)
                  : searchStep(part, streaming),
  );
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * "Busqué 1 vez, leí 2 páginas, volví a ver 1 adjunto, abrí 1 archivo y creé 1
 * borrador": solo lo que sí pasó.
 */
function doneLabel(steps: readonly TurnStep[]): string | null {
  const searches = steps.filter(
    (s) => s.kind === "search" && (s.state === "ok" || s.reason === "sin_resultados"),
  ).length;
  const reads = steps.filter(
    (s) => s.kind === "read" && (s.state === "ok" || s.state === "part"),
  ).length;
  const views = steps.filter(
    (s) => s.kind === "view" && (s.state === "ok" || s.state === "part"),
  ).length;
  const files = steps.filter(
    (s) => s.kind === "file" && (s.state === "ok" || s.state === "part"),
  ).length;
  const reviewed = [
    ...new Set(steps.flatMap((s) => (s.kind === "app" && s.state === "ok" ? [s.target] : []))),
  ];
  const help = steps.some((s) => s.kind === "help" && s.state === "ok");
  const cards = steps.filter((s) => s.kind === "card" && s.state === "ok").length;
  const images = steps.filter((s) => s.kind === "image" && s.state === "ok").length;
  const memory = steps.some((s) => s.kind === "memory" && s.state === "ok");
  const actions = steps.filter((s) => s.kind === "action" && s.state === "ok").length;
  const pieces = [
    searches > 0 ? `busqué ${String(searches)} ${plural(searches, "vez", "veces")}` : null,
    reads > 0 ? `leí ${String(reads)} ${plural(reads, "página", "páginas")}` : null,
    views > 0 ? `volví a ver ${String(views)} ${plural(views, "adjunto", "adjuntos")}` : null,
    files > 0 ? `abrí ${String(files)} ${plural(files, "archivo", "archivos")}` : null,
    // Varias cosas de la cuenta son «tu cuenta»: la lista dice cuáles.
    reviewed.length > 0 ? `revisé ${reviewed.length === 1 ? reviewed[0]! : "tu cuenta"}` : null,
    help ? "consulté la ayuda" : null,
    cards > 0 ? `creé ${String(cards)} ${plural(cards, "borrador", "borradores")}` : null,
    images > 0 ? `pedí ${String(images)} ${plural(images, "imagen", "imágenes")}` : null,
    memory ? "actualicé tu memoria" : null,
    actions > 0 ? `hice ${String(actions)} ${plural(actions, "cambio", "cambios")}` : null,
  ].filter((p): p is string => p !== null);
  if (pieces.length === 0) return null;
  const text =
    pieces.length === 1
      ? pieces[0]!
      : // «e hice 1 cambio».
        `${pieces.slice(0, -1).join(", ")} ${actions > 0 ? "e" : "y"} ${pieces.at(-1)!}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function stepsHeader(steps: readonly TurnStep[]): StepsHeader | null {
  if (steps.length === 0) return null;
  const live = [...steps].reverse().find((s) => s.state === "live");
  if (live) return { state: "live", label: live.text };

  // Un borrador detenido manda: es lo que el creator vino a buscar, y una
  // imagen detenida antes no lo puede esconder (review de #247).
  const stopped =
    steps.find((s) => s.state === "stop" && s.kind === "card") ??
    steps.find((s) => s.state === "stop");
  if (stopped) {
    if (stopped.kind === "read") {
      return { state: "stop", label: `Detuviste la lectura de ${stopped.target ?? "la página"}` };
    }
    if (stopped.kind !== "card") return { state: "stop", label: stopped.text };
    const cards = steps.filter((s) => s.kind === "card").length;
    return {
      state: "stop",
      label: `Se detuvo la creación ${cards === 1 ? "del borrador" : "de los borradores"}`,
    };
  }

  // Un solo paso de la web no tiene lista que abrir: el encabezado es el paso
  // mismo, con su dominio o su consulta ("Busqué 'café' · 5 resultados").
  if (!stepsExpandable(steps)) {
    const only = steps[0]!;
    return {
      state:
        only.state === "skip"
          ? "limit"
          : only.state === "ok" || only.state === "part"
            ? "done"
            : "fail",
      label: only.meta ? `${only.text} · ${only.meta}` : only.text,
    };
  }

  // El tope manda en el resumen solo si no salió un borrador: lo que el
  // creator vino a buscar es el borrador, y el tope sigue en la lista.
  const skipped = [...new Set(steps.filter((s) => s.state === "skip").map((s) => s.kind))];
  if (skipped.length > 0 && !steps.some((s) => s.kind === "card" && s.state === "ok")) {
    // El tope cuenta intentos, no lecturas buenas: "llegué al tope", no "ya
    // leí 3". Con topes de dos tipos, uno genérico: nombrar solo uno escondería el otro.
    const only = skipped.length === 1 ? skipped[0] : undefined;
    return {
      state: "limit",
      label: (only && LIMIT_LABELS[only]) ?? "Llegué a los topes de este mensaje",
    };
  }

  const done = doneLabel(steps);
  if (done) return { state: "done", label: done };
  // Nada salió: el primer motivo lo dice todo ("No pude leer instagram.com: pide iniciar sesión").
  return { state: "fail", label: steps[0]!.text };
}

/** El encabezado cuando un tipo de paso llegó a su tope. */
const LIMIT_LABELS: Partial<Record<StepKind, string>> = {
  read: `Llegué al tope de ${String(WEB_READS_PER_TURN)} páginas en este mensaje`,
  search: `Llegué al tope de ${String(WEB_SEARCHES_PER_TURN)} búsquedas en este mensaje`,
  // Son 3 adjuntos, o lo que suman, o los intentos: no se adivina cuál.
  view: "Llegué al tope de adjuntos en este mensaje",
  file: "Llegué al tope de archivos en este mensaje",
};

/** Con un solo paso, el encabezado ya lo dice todo: no hay lista que abrir. */
export function stepsExpandable(steps: readonly TurnStep[]): boolean {
  return steps.length > 1 || steps.some((s) => s.kind === "card");
}
