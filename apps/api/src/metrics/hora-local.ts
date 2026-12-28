// Pasar un instante UTC al calendario del usuario.
//
// Es la primera vez que la API hace esto (hasta F8.7 todo lo temporal se
// resolvía en UTC o en el cliente), y es obligatorio acá: "mejores horarios"
// es literalmente una pregunta sobre la hora local. Un post publicado a las
// 19:00 en Mérida es `01:00Z` del día siguiente — agruparlo por la hora UTC lo
// pondría en la madrugada del martes en vez de la noche del lunes, y el
// heatmap recomendaría publicar a una hora a la que el usuario nunca publicó.
//
// Sin dependencia nueva: `Intl` resuelve la zona con la base de datos de zonas
// del runtime, así que el horario de verano y los cambios de offset vienen
// gratis y actualizados con Node.

/** 0 = lunes, 6 = domingo. El diseño arranca la semana en lunes. */
const DIAS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const formateadores = new Map<string, Intl.DateTimeFormat>();

function formateadorDe(timezone: string): Intl.DateTimeFormat {
  const guardado = formateadores.get(timezone);
  if (guardado) return guardado;
  // Construir un DateTimeFormat no es gratis y esto corre una vez por post.
  // El cache es por zona, y las zonas son un puñado.
  const formateador = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    weekday: "short",
    hour: "2-digit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  formateadores.set(timezone, formateador);
  return formateador;
}

export interface FechaLocal {
  /** 0 = lunes. */
  diaSemana: number;
  /** 0–23. */
  hora: number;
  /** `YYYY-MM-DD` local, la llave del heatmap de cadencia. */
  dia: string;
}

/**
 * Descompone un instante en la zona del usuario.
 *
 * Lanza si la zona no existe en vez de caer a UTC en silencio: una zona
 * inválida guardada en `users.timezone` produciría un heatmap desplazado que
 * nadie notaría hasta que un usuario dijera "yo nunca publico a esa hora".
 */
export function fechaLocal(instante: Date, timezone: string): FechaLocal {
  const partes = formateadorDe(timezone).formatToParts(instante);
  const buscar = (tipo: Intl.DateTimeFormatPartTypes): string => {
    const parte = partes.find((p) => p.type === tipo);
    if (!parte) throw new Error(`Intl no devolvió "${tipo}" para la zona ${timezone}`);
    return parte.value;
  };
  const diaSemana = DIAS.indexOf(buscar("weekday"));
  if (diaSemana < 0) throw new Error(`Día de la semana inesperado para la zona ${timezone}`);
  // `hourCycle: "h23"` puede devolver "24" en el instante exacto de medianoche
  // en algunos runtimes; normalizarlo acá evita una franja fantasma.
  const hora = Number(buscar("hour")) % 24;
  return {
    diaSemana,
    hora,
    dia: `${buscar("year")}-${buscar("month")}-${buscar("day")}`,
  };
}

/**
 * El instante de una fecha (`YYYY-MM-DD`) y una hora (`HH:MM`) en la zona del
 * usuario, o `null` si alguna no existe. La hora que se salta al adelantar el
 * reloj sale una hora después; la que se repite al atrasarlo, la primera.
 */
export function instanteLocal(dia: string, hora: string, timezone: string): Date | null {
  const partes = /^(\d{1,2}):(\d{2})$/.exec(hora);
  const enUtc = Date.parse(`${dia}T00:00:00Z`);
  if (!partes || !/^\d{4}-\d{2}-\d{2}$/.test(dia) || Number.isNaN(enUtc)) return null;
  const [h, m] = [Number(partes[1]), Number(partes[2])];
  // `2026-02-31` no truena en todos los motores: se corre a marzo.
  if (h > 23 || m > 59 || sumarDias(dia, 0) !== dia) return null;
  const pedida = enUtc + (h * 60 + m) * 60_000;
  const MEDIO_DIA = 12 * 60 * 60_000;
  // El desfase de antes y el de después: solo son distintos si ese día cambia la hora.
  const [antes, despues] = [pedida - MEDIO_DIA, pedida + MEDIO_DIA].map(
    (cerca) => pedida - desfase(new Date(cerca), timezone),
  ) as [number, number];
  const cumple = (instante: number) => instante + desfase(new Date(instante), timezone) === pedida;
  return new Date(cumple(antes) || !cumple(despues) ? antes : despues);
}

/** Cuánto hay que sumarle a UTC para tener la hora de esa zona, en ms. */
function desfase(instante: Date, timezone: string): number {
  const { dia, hora } = fechaLocal(instante, timezone);
  const minuto = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, minute: "2-digit" }).format(instante),
  );
  const local = Date.parse(`${dia}T00:00:00Z`) + (hora * 60 + minuto) * 60_000;
  return local - Math.floor(instante.getTime() / 60_000) * 60_000;
}

/**
 * Suma días a un `YYYY-MM-DD` tratándolo como fecha de calendario, no instante.
 *
 * Vive junto a `fechaLocal` porque sus dos consumidores dependen de que hagan
 * lo mismo: el heatmap calcula el primer día de su rejilla así, y el contador
 * "vas 8/14" calcula el lunes de la semana así. Con una copia en cada lado,
 * arreglar uno dejaría a los dos discrepando sobre dónde empieza la semana.
 */
export function sumarDias(dia: string, cantidad: number): string {
  const MS_POR_DIA = 24 * 60 * 60 * 1000;
  return new Date(Date.parse(`${dia}T00:00:00Z`) + cantidad * MS_POR_DIA)
    .toISOString()
    .slice(0, 10);
}
