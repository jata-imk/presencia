import { describe, expect, it } from "vitest";
import { forceTool } from "../ai/fallback.js";
import {
  FOLDER_FILES_NOTE,
  FORCE_IMAGE_NOTE,
  FORCED_STEPS,
  IMAGE_ASKED_NOTE,
  READING_STEPS,
  forcedImageStep,
} from "./force-image.js";

// «Crear una imagen» del menú ＋: primero puede leer, luego pide la imagen, y
// en cuanto la pide el turno queda libre. Qué eslabón recibe la tool forzada en
// `auto` lo decide la cadena (ai/fallback.spec.ts).

const TOOLS = [
  "crear_borrador_visual",
  "buscar_en_memoria",
  "leer_enlace",
  "buscar_en_web",
  "crear_imagen",
  "ver_archivo_de_carpeta",
  "actualizar_memoria",
];
const call = (toolName: string, invalid?: boolean, output: unknown = { proposalId: "p" }) => ({
  toolCalls: [{ toolName, ...(invalid ? { invalid } : {}) }],
  toolResults: invalid || output === null ? [] : [{ toolName, output }],
});
const step = (steps: ReturnType<typeof call>[], available = TOOLS) =>
  forcedImageStep({ system: "SISTEMA", steps, available });

const ASKED = { instructions: `SISTEMA\n\n${IMAGE_ASKED_NOTE}` };
const FORCED = {
  instructions: `SISTEMA\n\n${FORCE_IMAGE_NOTE}\n\n${FOLDER_FILES_NOTE}`,
  ...forceTool({ type: "tool", toolName: "crear_imagen" }),
};
const REQUIRED = forceTool({ type: "required" });

describe("forcedImageStep", () => {
  it("al empezar obliga a leer o a pedir la imagen, sin borradores ni búsqueda", () => {
    expect(step([])).toEqual({
      instructions: FORCED.instructions,
      ...REQUIRED,
      activeTools: ["buscar_en_memoria", "leer_enlace", "crear_imagen", "ver_archivo_de_carpeta"],
    });
  });

  it("sin archivos en la carpeta no los menciona, y solo ofrece las tools que existen", () => {
    expect(step([], ["crear_borrador_visual", "crear_imagen"])).toEqual({
      instructions: `SISTEMA\n\n${FORCE_IMAGE_NOTE}`,
      ...REQUIRED,
      activeTools: ["crear_imagen"],
    });
  });

  it(`después de leer ${String(READING_STEPS)} pasos solo queda la imagen`, () => {
    expect(step([call("ver_archivo_de_carpeta")])).toMatchObject(REQUIRED);
    expect(step(Array.from({ length: READING_STEPS }, () => call("leer_enlace")))).toEqual(FORCED);
  });

  it("ya pedida, el turno queda libre y la nota deja de pedirla", () => {
    // Sin cambiar las instrucciones, el AI SDK conservaría las del paso anterior.
    expect(step([call("crear_imagen")])).toEqual(ASKED);
    expect(step([call("ver_archivo_de_carpeta"), call("crear_imagen")])).toEqual(ASKED);
    expect(step([call("crear_imagen"), call("crear_borrador_visual")])).toEqual(ASKED);
  });

  it("si no quedó nada, la suelta sin decir que ya está pedida", () => {
    const missing = { proposalId: null, sinReferencia: "no-encontrada" };
    expect(step([call("crear_imagen", false, missing)])).toEqual({ instructions: "SISTEMA" });
    // Una falla de la tool no trae resultado.
    expect(step([call("crear_imagen", false, null)])).toEqual({ instructions: "SISTEMA" });
    // Corregida, ya quedó.
    expect(step([call("crear_imagen", false, missing), call("crear_imagen")])).toEqual(ASKED);
  });

  it("con el input inválido insiste, pero no hasta gastar el turno", () => {
    expect(step([call("crear_imagen", true)])).toMatchObject(REQUIRED);
    const invalid = (n: number) => Array.from({ length: n }, () => call("crear_imagen", true));
    expect(step(invalid(FORCED_STEPS - 1))).toEqual(FORCED);
    expect(step(invalid(FORCED_STEPS))).toEqual({ instructions: "SISTEMA" });
  });
});
