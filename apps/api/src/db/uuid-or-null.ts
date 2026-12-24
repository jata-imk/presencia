import { sql, type SQL } from "drizzle-orm";

/**
 * Un texto a uuid, o null si no lo es. Los ids que viven en jsonb no tienen
 * tipo: uno mal escrito tiraría la consulta entera con un cast directo, y el
 * CASE garantiza que el cast solo corre sobre lo que ya pasó la forma.
 * Comparar uuid contra uuid (y no `id::text`) deja usar la llave primaria.
 */
export const uuidOrNull = (text: SQL) => sql`case
  when ${text} ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then (${text})::uuid
end`;
