import { useEffect, useState } from "react";
import { IMAGE_JOB_STALE_MS, type PublicationCardDto } from "@presencia/shared";

/**
 * La hora con la que leer los trabajos de imagen de estas cards. Un trabajo
 * "generando" cuyo worker murió no manda ningún evento: se da por fallido al
 * cumplirse IMAGE_JOB_STALE_MS (`effectiveImageJob`). Este timer vuelve a
 * pintar a esa hora, para que la miniatura deje de girar y el lote se detenga
 * en vez de esperar para siempre.
 */
export function useStaleTick(cards: readonly PublicationCardDto[]): number {
  const [now, setNow] = useState(() => Date.now());
  const due = cards
    .map((card) => card.imageJob)
    .filter((job) => job?.status === "generating")
    .map((job) => Date.parse(job!.startedAt) + IMAGE_JOB_STALE_MS)
    // El que ya venció no necesita otro timer.
    .filter((at) => at > now)
    .reduce((min, t) => Math.min(min, t), Infinity);
  useEffect(() => {
    if (!Number.isFinite(due)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(due - Date.now(), 0) + 500);
    return () => clearTimeout(timer);
  }, [due]);
  return Math.max(now, Date.now());
}
