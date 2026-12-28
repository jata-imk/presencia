import { PACKED_UUID, packUuid, unpackUuid } from "./callback-uuid.js";

// F12 PR11b (ADR-030): el `callback_data` del botón "Generar" de una imagen
// propuesta. Dos UUID en texto (72) no caben en los 64 bytes de Telegram: van
// empacados ("img:" + 22 + ":" + 22 = 49). Lleva el chat y no solo la
// propuesta: el botón sigue sirviendo aunque el tema ya sea de otro chat (tras
// /new, o con el chat borrado en la web), como "Reintentar". Puro.

const PREFIX = "img:";
const IMAGE_DATA = new RegExp(`^${PREFIX}(${PACKED_UUID}):(${PACKED_UUID})$`);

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
