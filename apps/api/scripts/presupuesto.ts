import { costOf } from "../src/ai/model-prices.js";
import { leerGastoLocal, ramaActual, splitModelId, type GastoLocal } from "./gasto-local.js";

// El tope de gasto de la suite cultural (F12.9). Antes era un acuerdo que
// llevaba quien corría la suite, y medir costaba más que el cambio. Ahora la
// suite lee su propio registro antes de cada corrida y se detiene sola.
//
// Por PR: lo gastado desde la rama actual. Por fase: todo lo de esta máquina
// desde que empezó. La regla para medir vive en docs/how-to/trabajar-con-ia.md.

/** La fase en curso. Al empezar otra se cambia aquí. */
export const FASE = {
  nombre: "F12.9",
  desde: new Date("2026-12-27T14:00:00Z"),
  topeUsd: 4,
} as const;

/** El tope de cada PR. `AI_SUITE_TOPE_PR` lo cambia en una corrida: solo si Jose lo aprobó. */
export const TOPE_POR_PR_USD = 0.25;

export interface Gastado {
  pr: number;
  fase: number;
}

/** Cuánto va, por la rama y por la fase. Un uso sin precio no suma: la suite no arranca con uno así. */
export function gastado(usos: readonly GastoLocal[], rama: string, desde: Date): Gastado {
  const total: Gastado = { pr: 0, fase: 0 };
  for (const uso of usos) {
    const at = new Date(uso.at);
    if (!(at >= desde)) continue;
    const usd = costOf({ ...uso, at }) ?? 0;
    total.fase += usd;
    if (uso.rama === rama) total.pr += usd;
  }
  return total;
}

/** El tope del PR: el de siempre, o el de `AI_SUITE_TOPE_PR`. Mal escrito, truena: no se corre sin tope. */
export function topeDelPr(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return TOPE_POR_PR_USD;
  const tope = Number(raw);
  if (!Number.isFinite(tope) || tope <= 0) {
    throw new Error(`AI_SUITE_TOPE_PR tiene que ser un número de dólares, no "${raw}"`);
  }
  return tope;
}

const usd = (n: number) => `$${n.toFixed(3)}`;

/** Por qué ya no se puede correr otra; null si todavía cabe. */
export function topeAlcanzado(va: Gastado, topePr: number, topeFase: number): string | null {
  if (va.pr >= topePr) return `Tope del PR: van ${usd(va.pr)} de ${usd(topePr)}.`;
  if (va.fase >= topeFase) {
    return `Tope de la fase ${FASE.nombre}: van ${usd(va.fase)} de ${usd(topeFase)}.`;
  }
  return null;
}

/**
 * Se llama antes de cada corrida, y vuelve a leer el archivo: otra terminal
 * pudo gastar mientras tanto. Lo más que se puede pasar es una corrida.
 */
export async function revisarPresupuesto(): Promise<string | null> {
  const va = gastado(await leerGastoLocal(), ramaActual(), FASE.desde);
  return topeAlcanzado(va, topeDelPr(process.env.AI_SUITE_TOPE_PR), FASE.topeUsd);
}

/** Lo que va, en una línea, para la consola. */
export async function resumenDelPresupuesto(): Promise<string> {
  const va = gastado(await leerGastoLocal(), ramaActual(), FASE.desde);
  const tope = topeDelPr(process.env.AI_SUITE_TOPE_PR);
  return `Gasto: ${usd(va.pr)} de ${usd(tope)} en ${ramaActual()}, ${usd(va.fase)} de ${usd(FASE.topeUsd)} en ${FASE.nombre}.`;
}

/** Un modelo sin precio no se puede contar contra el tope: truena antes de llamar a nadie. */
export function exigirPrecio(modelos: readonly string[]): void {
  const sinPrecio = modelos.filter(
    (entry) => costOf({ ...splitModelId(entry), inputTokens: 0, outputTokens: 0 }) === null,
  );
  if (sinPrecio.length > 0) {
    throw new Error(
      `Sin precio en src/ai/model-prices.ts: ${sinPrecio.join(", ")}. Agrega su fila; sin ella el tope no los cuenta.`,
    );
  }
}
