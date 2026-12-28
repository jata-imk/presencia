import { describe, expect, it } from "vitest";
import type { AssistantActionStatus } from "@presencia/shared";
import {
  actionCallbackData,
  parseActionCallbackData,
  type ActionChoice,
} from "./telegram-action-callback.js";
import { actionMessage, actionOf, type ActionView } from "./telegram-actions.js";

// F12.9 PR2 (ADR-033): la tarjeta de permiso en Telegram, en cada estado.

const ID = "0f1e2d3c-4b5a-5968-8776-a5b4c3d2e1f0";
const accion = (status: AssistantActionStatus, over: Partial<ActionView> = {}): ActionView => ({
  id: ID,
  action: "archivar_chat",
  title: "Archivar el chat «A & B»",
  status,
  result: null,
  link: null,
  cardId: null,
  ...over,
});
const pintar = (action: ActionView) => {
  const { text, keyboard } = actionMessage(action, "https://presencia.example", "chat-1");
  return {
    text,
    botones: keyboard?.inline_keyboard.map((row) => row.map((button) => button.text)),
  };
};
const ABRIR = ["Abrir en Presencia"];

describe("el dato de los botones", () => {
  it.each<ActionChoice>(["confirm", "always", "decline"])("%s va y vuelve", (choice) => {
    const data = actionCallbackData(choice, ID);
    expect(Buffer.byteLength(data)).toBeLessThanOrEqual(64);
    expect(parseActionCallbackData(data)).toEqual({ choice, actionId: ID });
  });

  it("rechaza lo que no es suyo", () => {
    const data = actionCallbackData("confirm", ID);
    for (const other of [`retry:${ID}`, `${data}x`, data.replace(":y:", ":z:"), "act:y:corto"]) {
      expect(parseActionCallbackData(other)).toBeNull();
    }
  });
});

describe("actionMessage", () => {
  it("por confirmar: tres botones, y el título escapado", () => {
    expect(pintar(accion("pending"))).toEqual({
      text: "<b>Archivar el chat «A &amp; B»</b>",
      botones: [["No", "Hacerlo"], ["Hacerlo y no volver a preguntar"], ABRIR],
    });
  });

  it("falló: el motivo y «Reintentar», sin dejar de preguntar", () => {
    expect(pintar(accion("failed", { result: "Ese chat no existe." }))).toEqual({
      text: "<b>Archivar el chat «A &amp; B»</b>\n\nEse chat no existe.",
      botones: [["No", "Reintentar"], ABRIR],
    });
  });

  it("ya resuelta: cómo quedó, sin botones que la repitan", () => {
    expect(pintar(accion("done", { result: "Archivé el chat." }))).toEqual({
      text: "✓ Archivé el chat.",
      botones: [ABRIR],
    });
    expect(pintar(accion("declined"))).toEqual({
      text: "No se hizo: archivar el chat «A &amp; B»",
      botones: [ABRIR],
    });
    expect(pintar(accion("unknown")).botones).toEqual([ABRIR]);
    expect(pintar(accion("unknown")).text).toContain("no sé si el cambio quedó");
  });

  it("abrir un chat: enseña completo el mensaje que se manda, y luego el botón para abrirlo", () => {
    const abrir = {
      action: "abrir_chat",
      title: "Abrir un chat nuevo, con este mensaje:\n5 ideas de reels <ya>",
    };
    expect(pintar(accion("pending", abrir)).text).toBe(
      "<b>Abrir un chat nuevo, con este mensaje:</b>\n\n5 ideas de reels &lt;ya&gt;",
    );
    expect(pintar(accion("declined", abrir)).text).not.toContain("5 ideas");
    const hecha = accion("done", { ...abrir, result: "Abrí un chat nuevo.", link: "/chats/c-2" });
    expect(pintar(hecha)).toEqual({
      text: "✓ Abrí un chat nuevo.",
      botones: [["Abrir chat"], ABRIR],
    });
    // En dev Telegram no acepta botones a localhost: el enlace va en el texto.
    const { text } = actionMessage(hecha, "http://localhost:5173", "chat-1");
    expect(text).toContain('<a href="http://localhost:5173/chats/c-2">Abrir chat</a>');
  });

  it("una acción que esta versión no conoce no ofrece dejar de preguntar", () => {
    expect(pintar(accion("pending", { action: "otra" })).botones).toEqual([
      ["No", "Hacerlo"],
      ABRIR,
    ]);
  });

  it("lo que la tool contestó sin tarjeta no se pinta", () => {
    expect(actionOf({ estado: "igual", motivo: "ya está archivado." })).toBeNull();
    expect(actionOf({ estado: "apagada" })).toBeNull();
  });
});
