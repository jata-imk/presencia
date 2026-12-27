import { createHash } from "node:crypto";

/**
 * La llave de una acción pedida en un mensaje (`assistant_actions.request_key`).
 * La misma cada vez que se contesta ese mensaje con los mismos datos: «Rehacer»
 * la respuesta encuentra la acción que ya existe, como `directRequestId` con las
 * imágenes. Los datos los arma siempre el mismo `prepare`, con sus llaves en el
 * mismo orden, así que basta con JSON.stringify.
 */
export function requestKeyOf(messageId: string, action: string, data: unknown): string {
  return createHash("sha256")
    .update(`${messageId}:${action}:${JSON.stringify(data)}`)
    .digest("hex");
}
