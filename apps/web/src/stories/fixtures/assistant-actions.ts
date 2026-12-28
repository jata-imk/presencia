import type { AppActionOutput, AssistantActionDto } from "@presencia/shared";

// Un cambio en la app que propone el asistente (F12.9 PR1): la parte de la tool
// `hacer_en_presencia` y cómo va hoy (`parameters.assistantActions`).

export const ACTION_ID = "a1b2c3d4-1290-4a00-8000-000000000001";
export const ACTION_TITLE = "Crear la carpeta «Clientes» y mover ahí este chat";
export const ACTION_RESULT = "Moví este chat a la carpeta «Clientes».";

/** El output de la tool, tal cual lo guarda el chat. */
export const appActionPart = (over: Partial<AppActionOutput> = {}) => ({
  type: "tool-hacer_en_presencia",
  toolCallId: "accion-1",
  state: "output-available",
  input: { accion: "mover_chat", carpeta: "Clientes", pedido: "Mueve este chat a Clientes" },
  output: {
    estado: "propuesta",
    accionId: ACTION_ID,
    accion: "mover_chat",
    resumen: ACTION_TITLE,
    ...over,
  },
});

export const assistantAction = (
  status: AssistantActionDto["status"],
  over: Partial<AssistantActionDto> = {},
): AssistantActionDto => ({
  id: ACTION_ID,
  chatId: "chat-demo",
  action: "mover_chat",
  title: ACTION_TITLE,
  status,
  result: status === "done" ? ACTION_RESULT : status === "failed" ? "Ese chat no existe." : null,
  link: null,
  cardId: null,
  createdAt: "2026-12-27T18:00:00.000Z",
  ...over,
});
