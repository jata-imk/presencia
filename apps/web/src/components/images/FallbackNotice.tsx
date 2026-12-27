import { Shuffle } from "lucide-react";
import { fallbackNotice, type ImageAuthorDto } from "@presencia/shared";

/**
 * Bajo una imagen que dibujó otro generador porque el que se pidió no respondió
 * (2026-12-26). Si la hizo el que se pidió, nada.
 */
export function FallbackNotice({ author }: { author: ImageAuthorDto | null | undefined }) {
  const notice = author && fallbackNotice(author);
  if (!notice) return null;
  return (
    <p className="flex items-start gap-1.5 text-xs leading-normal text-fg-secondary">
      <Shuffle size={13} className="mt-[2.5px] shrink-0 text-fg-muted" aria-hidden />
      <span className="text-pretty">{notice}.</span>
    </p>
  );
}
