import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { measureVoiceSeconds } from "./audio-duration.js";

// Los audios viven en src/test-support/audio: `chrome.webm` lo grabó el
// MediaRecorder de Chrome (3.5 s; sin duración en el encabezado). `safari.mp4`
// es un mp4 fragmentado con aac, como el que graba Safari.
const audio = (name: string) =>
  new Uint8Array(readFileSync(join(__dirname, "../test-support/audio", name)));

describe("measureVoiceSeconds", () => {
  it("mide lo que graba cada navegador, hacia arriba", async () => {
    expect(await measureVoiceSeconds(audio("chrome.webm"))).toBe(4);
    expect(await measureVoiceSeconds(audio("safari.mp4"))).toBe(3);
    expect(await measureVoiceSeconds(audio("nota.ogg"))).toBe(3);
  });

  it("un audio cortado a la mitad mide lo que alcanzó a llegar, no lo que prometía", async () => {
    const half = audio("chrome.webm").slice(0, 11_000);
    expect(await measureVoiceSeconds(half)).toBeLessThan(4);
  });

  it("null si no es un audio que se pueda leer", async () => {
    expect(await measureVoiceSeconds(new Uint8Array())).toBeNull();
    expect(await measureVoiceSeconds(new TextEncoder().encode("hola, no soy audio"))).toBeNull();
    // Un webm de video, sin pista de audio.
    expect(await measureVoiceSeconds(audio("sin-audio.webm"))).toBeNull();
  });
});
