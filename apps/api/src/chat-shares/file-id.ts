import { createHash } from "node:crypto";

/**
 * Con qué nombre sale un archivo en un chat compartido (F12.9 PR7, ADR-034). El
 * mismo archivo da el mismo id en cada copia, y de él no se saca nada.
 */
export const fileIdOf = (storageKey: string): string =>
  createHash("sha256").update(storageKey).digest("hex").slice(0, 32);
