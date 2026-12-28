import type {
  AnaliticasHallazgoDto,
  DiaDeLaSemana,
  FormatoPublicado,
  HallazgoVozDto,
} from "./analiticas.js";
import { NETWORK_LABELS } from "./post-text.js";
import type { SocialNetwork } from "./publication.js";
import type { DireccionDeRasgo, RasgoDeTexto } from "./rasgos-de-texto.js";
import type { BaseDeCalculoDto } from "./ritmo.js";

// Cómo se DICE un hallazgo (lore doc de Analíticas §5): en pasado, con su red
// y su base, y sin causa ("tuvieron", nunca "funcionan mejor").
//
// El contrato de Analíticas manda números y no copy. Lo que se dice en más de un
// lugar vive aquí: la tarjeta de Analíticas, la propuesta de Configuración › Voz de
// marca (su `mensaje` lo escribe la API) y lo que el asistente contesta cuando le
// preguntan por sus resultados (F12.9 PR3). Lo demás, en la web
// (`lib/analiticas/formato.ts`).

const entero = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 });
const compacto = new Intl.NumberFormat("es-MX", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const unDecimal = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

/**
 * "2,140" hasta 9,999; de ahí "48.2K" o "1.3M". `Intl` en es-MX escribe
 * "48.2 k", y el diseño (y las redes) dicen "48.2K".
 */
export function numero(n: number): string {
  if (Math.abs(n) < 10_000) return entero.format(n);
  return compacto.format(n).replace(/\s?k$/i, "K").replace(/\s?M$/, "M");
}

/** El engagement en su unidad: "5.2%" con tasa, "86" + "por publicación" sin alcance. */
export function textoEngagement(
  base: BaseDeCalculoDto,
  valor: number,
): { numero: string; unidad: string | null } {
  return base === "tasa"
    ? { numero: `${unDecimal.format(valor * 100)}%`, unidad: null }
    : { numero: numero(Math.round(valor)), unidad: "por publicación" };
}

/** Por qué una red no da números. Nunca "sigue publicando": no se desbloquea. */
export function motivoNoReporta(red: SocialNetwork): string {
  if (red === "linkedin") return "LinkedIn no comparte estadísticas de perfiles personales";
  return `${NETWORK_LABELS[red]} no comparte estadísticas de tus publicaciones`;
}

/**
 * "31% más" o, desde el doble, "2.4 veces más" (lore doc §5). `diferenciaPct`
 * es cuánto MÁS rindió el ganador, así que el múltiplo es 1 + pct/100.
 */
export function textoDiferencia(diferenciaPct: number): string {
  // Se redondea antes de decidir: un 99.6 que se diría "100% más" ya es el doble.
  const pct = Math.round(diferenciaPct);
  const veces = 1 + pct / 100;
  if (veces >= 2) return `${unDecimal.format(Math.round(veces * 10) / 10)} veces más`;
  return `${entero.format(pct)}% más`;
}

/** La frase de un hallazgo en tres partes: la del medio va en `strong`. */
export interface FraseDeHallazgo {
  antes: string;
  numero: string;
  despues: string;
}

interface Dicho {
  /** "tus publicaciones sin emojis": el sujeto de la frase. */
  sujeto: string;
  /** "que las que sí llevan": contra qué. */
  contra: string;
  /** "6 sin": la base entre paréntesis. */
  conteo: (n: number) => string;
}

function dichoDe(rasgo: RasgoDeTexto, lado: DireccionDeRasgo, corte: number | null): Dicho {
  const con = lado === "con";
  const n = (valor: number) => String(valor);
  switch (rasgo) {
    case "emojis":
    case "hashtags": {
      const palabra = rasgo;
      return {
        sujeto: `tus publicaciones ${con ? "con" : "sin"} ${palabra}`,
        contra: con ? "que las que no llevan" : "que las que sí llevan",
        conteo: (v) => `${n(v)} ${con ? "con" : "sin"}`,
      };
    }
    case "exclamaciones":
      return {
        sujeto: `tus publicaciones ${con ? "con" : "sin"} signos de exclamación`,
        contra: con ? "que las que no llevan" : "que las que sí llevan",
        conteo: (v) => `${n(v)} ${con ? "con" : "sin"}`,
      };
    case "pregunta":
      return {
        sujeto: con
          ? "tus publicaciones que abren con una pregunta"
          : "tus publicaciones que no abren con una pregunta",
        contra: con ? "que las que no" : "que las que sí",
        conteo: (v) => (con ? `${n(v)} con pregunta` : `${n(v)} sin pregunta`),
      };
    case "largo": {
      const caracteres = entero.format(corte ?? 0);
      return {
        sujeto: con
          ? `tus publicaciones de ${caracteres} caracteres o más`
          : `tus publicaciones de menos de ${caracteres} caracteres`,
        contra: con ? "que las más cortas" : "que las más largas",
        conteo: (v) => `${n(v)} ${con ? "más largas" : "más cortas"}`,
      };
    }
  }
}

/**
 * "En Instagram, tus publicaciones sin emojis tuvieron **31% más interacción**
 * que las que sí llevan."
 */
export function fraseDeHallazgoDeVoz(hallazgo: HallazgoVozDto): FraseDeHallazgo {
  const dicho = dichoDe(hallazgo.rasgo, hallazgo.ganador, hallazgo.corte);
  return {
    antes: `En ${NETWORK_LABELS[hallazgo.network]}, ${dicho.sujeto} tuvieron `,
    numero: `${textoDiferencia(hallazgo.diferenciaPct)} interacción`,
    despues: ` ${dicho.contra}.`,
  };
}

/** "Basado en 14 publicaciones de Instagram (6 sin, 8 con)". El ganador primero. */
export function baseDeHallazgoDeVoz(hallazgo: HallazgoVozDto): string {
  const perdedor = hallazgo.ganador === "con" ? "sin" : "con";
  const ganador = dichoDe(hallazgo.rasgo, hallazgo.ganador, hallazgo.corte);
  const otro = dichoDe(hallazgo.rasgo, perdedor, hallazgo.corte);
  const total = hallazgo.nGanador + hallazgo.nPerdedor;
  return `Basado en ${String(total)} publicaciones de ${NETWORK_LABELS[hallazgo.network]} (${ganador.conteo(hallazgo.nGanador)}, ${otro.conteo(hallazgo.nPerdedor)})`;
}

/** Cómo se nombra cada formato publicado según dónde cae en la frase. */
export const NOMBRE_FORMATO: Record<
  FormatoPublicado,
  {
    /** "tus carruseles": como sujeto y como término de comparación. */
    plural: string;
    /** "8 carruseles" / "1 carrusel": la base entre paréntesis. */
    conteo: (n: number) => string;
    /** "un carrusel": lo que la propuesta pide hacer. */
    propuesta: string;
  }
> = {
  carrusel: {
    plural: "tus carruseles",
    conteo: (n) => `${String(n)} ${n === 1 ? "carrusel" : "carruseles"}`,
    propuesta: "un carrusel",
  },
  imagen: {
    plural: "tus publicaciones con una imagen",
    conteo: (n) => `${String(n)} con una imagen`,
    propuesta: "una publicación con imagen",
  },
  video: {
    plural: "tus videos",
    conteo: (n) => `${String(n)} ${n === 1 ? "video" : "videos"}`,
    propuesta: "un video",
  },
  texto: {
    plural: "tus publicaciones de solo texto",
    conteo: (n) => `${String(n)} de solo texto`,
    propuesta: "una publicación de solo texto",
  },
};

// En plural: "lo que publicaste los martes", no "en martes" (lore doc de
// Analíticas; review del PR 14).
export const LOS_DIAS: Record<DiaDeLaSemana, string> = {
  0: "los lunes",
  1: "los martes",
  2: "los miércoles",
  3: "los jueves",
  4: "los viernes",
  5: "los sábados",
  6: "los domingos",
};

export function fraseDeHallazgo(hallazgo: AnaliticasHallazgoDto): FraseDeHallazgo {
  if (hallazgo.tipo === "voz") return fraseDeHallazgoDeVoz(hallazgo);
  const red = NETWORK_LABELS[hallazgo.network];
  const numero = `${textoDiferencia(hallazgo.diferenciaPct)} interacción`;
  if (hallazgo.tipo === "formato") {
    return {
      antes: `En ${red}, ${NOMBRE_FORMATO[hallazgo.ganador].plural} tuvieron `,
      numero,
      despues: ` que ${NOMBRE_FORMATO[hallazgo.perdedor].plural}.`,
    };
  }
  const { ganador } = hallazgo;
  if (ganador === "fin_de_semana") {
    return {
      antes: `En ${red}, lo que publicaste en fin de semana tuvo `,
      numero,
      despues: " que lo de entre semana.",
    };
  }
  if (ganador === "entre_semana") {
    return {
      antes: `En ${red}, lo que publicaste entre semana tuvo `,
      numero,
      despues: " que lo del fin de semana.",
    };
  }
  return {
    antes: `En ${red}, lo que publicaste ${LOS_DIAS[ganador.dia]} tuvo `,
    numero,
    despues: " que el resto de la semana.",
  };
}

/** "Basado en 18 publicaciones de Instagram (8 carruseles, 10 de solo texto)". */
export function baseDeHallazgo(hallazgo: AnaliticasHallazgoDto): string {
  if (hallazgo.tipo === "voz") return baseDeHallazgoDeVoz(hallazgo);
  const total = hallazgo.nGanador + hallazgo.nPerdedor;
  const inicio = `Basado en ${String(total)} publicaciones de ${NETWORK_LABELS[hallazgo.network]}`;
  if (hallazgo.tipo === "formato") {
    const ganador = NOMBRE_FORMATO[hallazgo.ganador].conteo(hallazgo.nGanador);
    const perdedor = NOMBRE_FORMATO[hallazgo.perdedor].conteo(hallazgo.nPerdedor);
    return `${inicio} (${ganador}, ${perdedor})`;
  }
  const { ganador } = hallazgo;
  const [nombreGanador, nombrePerdedor] =
    ganador === "fin_de_semana"
      ? ["en fin de semana", "entre semana"]
      : ganador === "entre_semana"
        ? ["entre semana", "en fin de semana"]
        : [LOS_DIAS[ganador.dia], "el resto de la semana"];
  return `${inicio} (${String(hallazgo.nGanador)} ${nombreGanador}, ${String(hallazgo.nPerdedor)} ${nombrePerdedor})`;
}
