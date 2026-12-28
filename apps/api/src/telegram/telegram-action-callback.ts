import { PACKED_UUID, packUuid, unpackUuid } from "./callback-uuid.js";

// F12.9 PR2 (ADR-033): el `callback_data` de los botones de un cambio en la app.
// Solo lleva la acción: de quién es lo dice el Telegram que toca, y el RLS no
// deja tomar la de otro. Puro.

/** `y`: hacerlo. `s`: hacerlo y no volver a preguntar. `n`: no. */
const CHOICES = { y: "confirm", s: "always", n: "decline" } as const;
export type ActionChoice = (typeof CHOICES)[keyof typeof CHOICES];

const ACTION_DATA = new RegExp(`^act:([ysn]):(${PACKED_UUID})$`);

export function actionCallbackData(choice: ActionChoice, actionId: string): string {
  const letter = choice === "confirm" ? "y" : choice === "always" ? "s" : "n";
  return `act:${letter}:${packUuid(actionId)}`;
}

/** Null si el dato no es de uno de estos botones. */
export function parseActionCallbackData(
  data: string,
): { choice: ActionChoice; actionId: string } | null {
  const match = ACTION_DATA.exec(data);
  const actionId = match && unpackUuid(match[2]!);
  return actionId ? { choice: CHOICES[match[1] as keyof typeof CHOICES], actionId } : null;
}
