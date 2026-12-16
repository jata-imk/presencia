import type { LibraryGenerationDto } from "./images.js";

// Post-F12 PR3: las versiones de una imagen que propuso el asistente en el
// chat. Una propuesta puede tener varias generaciones (reintentar, «Otra
// versión», «Con otro generador»); esto decide, igual en la API (lo que lee el
// modelo) y en la web (lo que pinta el bloque), cuál es "la imagen" y qué
// estado manda. Decisiones de Jose (2026-12-15):
//
// - Versión = una que salió y sigue en Biblioteca (`done`). Borrada de
//   Biblioteca, sale de la tira.
// - La elegida se guarda: es la versión tocada más tarde, contando como toque
//   el momento en que salió (`settledAt`) y el clic en la tira (`chosenAt`).
//   Así una versión nueva queda elegida sola, y volver a una vieja persiste.
// - Lo último que pasó manda: si el último intento va, falló o lo rechazaron
//   DESPUÉS del último toque, el bloque muestra ese estado (la tira sigue ahí
//   para volver); si el creator eligió una después, el bloque vuelve a "lista".

export interface ChatProposalImages {
  /** El último intento: la generación más nueva, en cualquier estado. */
  latest: LibraryGenerationDto;
  /** Las que salieron y siguen en Biblioteca, de la más vieja a la más nueva. */
  versions: LibraryGenerationDto[];
  /** La elegida, o null si no hay versiones. */
  chosen: LibraryGenerationDto | null;
  /**
   * Si manda la elegida y no el último intento: el último es una versión
   * (salió o se borró), o el creator eligió una después de pedirlo.
   */
  showsChosen: boolean;
}

/** El último toque de una versión: cuando salió o cuando la eligieron, lo que sea después. */
export function versionTouchedAt(version: LibraryGenerationDto): number {
  const settled = Date.parse(version.settledAt ?? version.createdAt);
  const chosen = version.chosenAt ? Date.parse(version.chosenAt) : -Infinity;
  return Math.max(settled, chosen);
}

/** Las generaciones de UNA propuesta (en cualquier orden), cruzadas; null si no hay. */
export function proposalImages(
  generations: readonly LibraryGenerationDto[],
): ChatProposalImages | null {
  if (generations.length === 0) return null;
  const byAge = [...generations].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id),
  );
  const latest = byAge[byAge.length - 1]!;
  const versions = byAge.filter((g) => g.status === "done" && g.assetId !== null);
  let chosen: LibraryGenerationDto | null = null;
  for (const version of versions) {
    if (!chosen || versionTouchedAt(version) >= versionTouchedAt(chosen)) chosen = version;
  }
  const showsChosen =
    chosen !== null &&
    (latest.status === "done" ||
      latest.status === "deleted" ||
      versionTouchedAt(chosen) > Date.parse(latest.createdAt));
  return { latest, versions, chosen, showsChosen };
}
