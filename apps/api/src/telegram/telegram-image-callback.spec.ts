import { describe, expect, it } from "vitest";
import { imageCallbackData, parseImageCallbackData } from "./telegram-image-callback.js";

// F12 PR11b: el dato del botón "Generar" cabe en los 64 bytes de Telegram y
// vuelve a dar el mismo chat y la misma propuesta.

const CHAT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const PROPUESTA = "0f1e2d3c-4b5a-5968-8776-a5b4c3d2e1f0";

describe("imageCallbackData", () => {
  it("cabe en 64 bytes y va y vuelve", () => {
    const data = imageCallbackData(CHAT, PROPUESTA);
    expect(Buffer.byteLength(data)).toBe(49);
    expect(data.startsWith("img:")).toBe(true);
    expect(parseImageCallbackData(data)).toEqual({ chatId: CHAT, proposalId: PROPUESTA });
  });

  it("vuelve en minúsculas aunque el id llegue en mayúsculas", () => {
    const data = imageCallbackData(CHAT.toUpperCase(), PROPUESTA);
    expect(parseImageCallbackData(data)?.chatId).toBe(CHAT);
  });

  it("rechaza lo que no es un botón de imagen", () => {
    expect(parseImageCallbackData(`retry:${CHAT}`)).toBeNull();
    expect(parseImageCallbackData("img:corto:corto")).toBeNull();
    expect(parseImageCallbackData(`${imageCallbackData(CHAT, PROPUESTA)}x`)).toBeNull();
    // Un caracter de más: ya no son 16 bytes.
    expect(parseImageCallbackData(`img:${"A".repeat(23)}:${"A".repeat(22)}`)).toBeNull();
  });
});
