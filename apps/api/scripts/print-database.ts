import { env } from "../src/env.js";

/**
 * Dice a qué base apunta un script de mantenimiento, sin usuario ni contraseña.
 * El runtime usa APP_DATABASE_URL y las migraciones DATABASE_URL: cambiar solo
 * una en la shell mandó a dev un script que iba a prod (2026-12-19).
 */
export function printDatabase(): void {
  const { host, pathname } = new URL(env.APP_DATABASE_URL);
  console.log(`[memoria] Base: ${host}${pathname} (APP_DATABASE_URL)`);
}
