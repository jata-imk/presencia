// Un UUID dentro del `callback_data` de un botón. Telegram lo limita a 64
// bytes: van sus 16 bytes en base64url, 22 caracteres en vez de 36. Puro.

/** Cómo se ve un UUID empacado, para la expresión de cada botón. */
export const PACKED_UUID = "[A-Za-z0-9_-]{22}";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function packUuid(uuid: string): string {
  return Buffer.from(uuid.replace(/-/g, ""), "hex").toString("base64url");
}

export function unpackUuid(packed: string): string | null {
  const hex = Buffer.from(packed, "base64url").toString("hex");
  if (hex.length !== 32) return null;
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return UUID.test(uuid) ? uuid : null;
}
