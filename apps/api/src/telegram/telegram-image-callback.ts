// F12 PR11b (ADR-030): el `callback_data` del botón "Generar" de una imagen
// propuesta. Telegram lo limita a 64 bytes, y dos UUID en texto (72) no caben:
// van como sus 16 bytes en base64url, 22 caracteres cada uno
// ("img:" + 22 + ":" + 22 = 49). Lleva el chat y no solo la propuesta: el
// botón sigue sirviendo aunque el tema ya sea de otro chat (tras /new, o con
// el chat borrado en la web), como "Reintentar". Puro.

const PREFIX = "img:";
const PART = "[A-Za-z0-9_-]{22}";
const IMAGE_DATA = new RegExp(`^${PREFIX}(${PART}):(${PART})$`);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function packUuid(uuid: string): string {
  return Buffer.from(uuid.replace(/-/g, ""), "hex").toString("base64url");
}

function unpackUuid(packed: string): string | null {
  const hex = Buffer.from(packed, "base64url").toString("hex");
  if (hex.length !== 32) return null;
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return UUID.test(uuid) ? uuid : null;
}

/** El dato del botón "Generar" de una propuesta de ese chat. */
export function imageCallbackData(chatId: string, proposalId: string): string {
  return `${PREFIX}${packUuid(chatId)}:${packUuid(proposalId)}`;
}

/** El chat y la propuesta de un botón "Generar"; null si el dato no es de uno. */
export function parseImageCallbackData(
  data: string,
): { chatId: string; proposalId: string } | null {
  const match = IMAGE_DATA.exec(data);
  if (!match) return null;
  const chatId = unpackUuid(match[1]!);
  const proposalId = unpackUuid(match[2]!);
  return chatId && proposalId ? { chatId, proposalId } : null;
}
