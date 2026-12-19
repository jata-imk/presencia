import {
  DIRECCIONES_DE_RASGO,
  RASGOS_DE_TEXTO,
  STYLE_NOTES_MAX,
  estadoDeVoz,
  normalizeExpression,
  rasgoDice,
  type BrandVoiceDto,
  type DecisionDeVoz,
  type DireccionDeRasgo,
  type RasgoDeTexto,
} from "@presencia/shared";
import { apiFetch } from "../api.js";
import { RUTA_DE_MI_VOZ, type RutaDeVoz } from "./ruta-de-voz.js";

// Sumar un rasgo a «Así escribes» (voz de marca §14). Hay dos puertas: «Aprender
// de mis ediciones» en Configuración, que va por el autoguardado de la página,
// y el hallazgo de voz de Analíticas, que no tiene la voz cargada. Las dos
// deciden aquí y escriben por el mismo `PATCH /api/brand-voice`: sigue
// habiendo un solo escritor de `style_notes`.

/** Cómo terminó sumar un rasgo a «Así escribes». */
export type ResultadoDeAgregar = "ok" | "lleno" | "contradice" | "error";

export type DecisionDeAgregar =
  /** Ya hay un rasgo que dice lo mismo (sin importar mayúsculas ni acentos). */
  | { tipo: "ya_esta" }
  /** Dice lo contrario de un rasgo que ya está ("Casi sin emojis" con "Usa emojis"). */
  | { tipo: "contradice" }
  /** Ya tiene los 8: hay que quitar uno primero. */
  | { tipo: "lleno" }
  | { tipo: "agregar"; siguientes: string[] };

/**
 * Lo mismo para las dos puertas. La contradicción se lee del texto del rasgo,
 * no de quién lo propone: así también la ve «Aprender de mis ediciones», que
 * antes sumaba «Casi sin emojis» junto a «Usa muchos emojis» (review del PR 14).
 */
export function decidirAgregar(rasgos: readonly string[], rasgo: string): DecisionDeAgregar {
  const nuevo = normalizeExpression(rasgo);
  if (rasgos.some((nota) => normalizeExpression(nota) === nuevo)) return { tipo: "ya_esta" };
  const contradice = RASGOS_DE_TEXTO.some((r) =>
    DIRECCIONES_DE_RASGO.some(
      (d) => rasgoDice(rasgo, r, d) && estadoDeVoz(rasgos, r, d).estado === "contradice",
    ),
  );
  if (contradice) return { tipo: "contradice" };
  if (rasgos.length >= STYLE_NOTES_MAX) return { tipo: "lleno" };
  return { tipo: "agregar", siguientes: [...rasgos, rasgo] };
}

/** Qué rasgo del texto y qué lado propone un hallazgo de voz. */
export interface LadoDeRasgo {
  rasgo: RasgoDeTexto;
  direccion: DireccionDeRasgo;
}

const ID_DE_HALLAZGO = new RegExp(
  `^m-(${RASGOS_DE_TEXTO.join("|")})-(${DIRECCIONES_DE_RASGO.join("|")})-`,
);

/** El lado de una llave `m-emojis-sin-tiktok`; `null` si no es de Analíticas. */
export function ladoDeLlave(id: string): LadoDeRasgo | null {
  const m = ID_DE_HALLAZGO.exec(id);
  return m ? { rasgo: m[1] as RasgoDeTexto, direccion: m[2] as DireccionDeRasgo } : null;
}

export function ladoOpuesto({ rasgo, direccion }: LadoDeRasgo): LadoDeRasgo {
  return { rasgo, direccion: direccion === "con" ? "sin" : "con" };
}

/**
 * Anota "Agregar" o "No" de una propuesta: una regla de voz viva (`emojis`…) o
 * un hallazgo de Analíticas (`m-emojis-sin-tiktok`).
 */
export async function decidirPropuesta(
  id: string,
  decision: DecisionDeVoz,
  ruta: RutaDeVoz = RUTA_DE_MI_VOZ,
): Promise<void> {
  await apiFetch(`${ruta}/propuestas/${encodeURIComponent(id)}/decision`, {
    method: "POST",
    body: { decision },
  });
}

/** Lo que se le dice al creator cuando el rasgo no entró. */
export function errorDeAgregar(resultado: Exclude<ResultadoDeAgregar, "ok">): string {
  switch (resultado) {
    case "lleno":
      return `Ya tienes ${String(STYLE_NOTES_MAX)} rasgos. Quita uno en «Así escribes» para agregar este.`;
    case "contradice":
      return "Tu voz ya dice lo contrario. Revisa «Así escribes» antes de agregar este.";
    case "error":
      return "No pudimos guardar el rasgo. Revisa «Así escribes» y vuelve a intentarlo.";
  }
}

/**
 * Para quien no tiene la voz en pantalla (Analíticas): lee la lista de hoy y
 * la reescribe con el rasgo al final. El PATCH reemplaza la lista entera, como
 * cualquier edición entre dos pestañas: una Configuración abierta con la lista
 * vieja puede pisarlo (se acepta en V1, riesgo anotado en el PR 9b de F12).
 *
 * Con `lado`, vuelve a mirar contra la voz recién leída lo que el servidor
 * dijo al cargar la pantalla: si desde entonces se agregó el lado contrario
 * (otra red de la misma sección, otra pestaña), no escribe. Dos rasgos que se
 * contradicen confunden al modelo (5g).
 */
export async function agregarRasgoAlServidor(
  rasgo: string,
  lado?: LadoDeRasgo,
): Promise<ResultadoDeAgregar> {
  try {
    const voz = await apiFetch<BrandVoiceDto>("/api/brand-voice");
    if (lado) {
      const estado = estadoDeVoz(voz.styleNotes, lado.rasgo, lado.direccion).estado;
      if (estado === "ya_lo_dice") return "ok";
      if (estado === "contradice") return "contradice";
    }
    const decision = decidirAgregar(voz.styleNotes, rasgo);
    if (decision.tipo === "ya_esta") return "ok";
    if (decision.tipo === "lleno" || decision.tipo === "contradice") return decision.tipo;
    await apiFetch<BrandVoiceDto>("/api/brand-voice", {
      method: "PATCH",
      body: { styleNotes: decision.siguientes },
    });
    return "ok";
  } catch {
    return "error";
  }
}
