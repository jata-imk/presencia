import { useEffect, useState } from "react";
import type { QuotaStatusDto } from "@presencia/shared";
import { fetchImageQuote } from "../cards-api.js";

/** El precio de un lote de imágenes, como lo pinta el botón que lo cobra. */
export type ImagePrice =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  /** `count`: para cuántas es. `quota`: el estado de la cuota si NO alcanza. */
  | { status: "ready"; count: number; percent: number; quota: QuotaStatusDto | null };

/**
 * Lo que cuestan `count` imágenes juntas. Lo calcula el servidor: aquí no hay
 * tarifa ni redondeos. Con null no pregunta; con 0 no hay nada que cobrar.
 * `round` cambia cuando hay que volver a preguntar por la misma cantidad (un
 * reintento: entre medio se cobraron las que sí salieron).
 */
export function useImageQuote(count: number | null, round: number): ImagePrice {
  const [attempt, setAttempt] = useState(0);
  const key = `${String(count)}|${String(round)}|${String(attempt)}`;
  const [answer, setAnswer] = useState<{ key: string; price: ImagePrice } | null>(null);
  useEffect(() => {
    if (!count) return;
    const controller = new AbortController();
    fetchImageQuote(count, controller.signal)
      .then(({ percent, quota }) => {
        if (controller.signal.aborted) return;
        setAnswer({ key, price: { status: "ready", count, percent, quota } });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        const retry = () => setAttempt((n) => n + 1);
        setAnswer({ key, price: { status: "error", retry } });
      });
    return () => controller.abort();
    // `count` va dentro de la llave.
  }, [key]);
  if (count === 0) return { status: "ready", count: 0, percent: 0, quota: null };
  // La respuesta de otra cantidad no sirve ni un instante: el botón cobraría
  // algo distinto de lo que dice.
  return answer?.key === key ? answer.price : { status: "loading" };
}
