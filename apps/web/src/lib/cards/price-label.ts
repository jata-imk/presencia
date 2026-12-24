/** "7%": lo que cuesta algo del mes, como lo dice el servidor. Nunca unidades. */
export function percentLabel(percent: number): string {
  return `${percent.toLocaleString("es-MX", { maximumFractionDigits: 1 })}%`;
}
