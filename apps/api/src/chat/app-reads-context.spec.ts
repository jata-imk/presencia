import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";
import { viewForModel } from "../app-views/view-app.tool.js";
import { helpForModel } from "../help/help.tool.js";
import { assembleContext } from "./context-builder.js";

const message = (type: string, output: unknown): UIMessage =>
  ({
    id: "a",
    role: "assistant",
    parts: [
      { type, toolCallId: "t", state: "output-available", input: {}, output },
      { type: "text", text: "Mañana sale uno." },
    ],
  }) as unknown as UIMessage;

const outputOf = (original: UIMessage) =>
  (
    assembleContext([original], null, new Map(), 120_000).messages[0]!.parts[0] as unknown as {
      output: never;
    }
  ).output;

describe("lo consultado en turnos anteriores (F12.9 PR3)", () => {
  it("de la cuenta queda qué y cuándo, sin los datos", () => {
    const original = message("tool-ver_en_presencia", {
      estado: "ok",
      que: "programadas",
      texto: "- lun 28 dic, 09:00 · Tres errores",
      consultadoEn: "2026-12-27T15:00:00Z",
    });
    const text = viewForModel(outputOf(original), "America/Merida");
    expect(text).toContain("Consultaste «programadas» el 27 de diciembre de 2026");
    expect(text).toContain("vuelve a consultarlos");
    expect(text).not.toContain("Tres errores");
    // Lo guardado no se toca.
    expect(JSON.stringify(original)).toContain("Tres errores");
  });

  it("una que no se pudo no dice que la consultó", () => {
    const text = viewForModel(
      outputOf(message("tool-ver_en_presencia", { estado: "no_disponible", que: "cuenta" })),
      "America/Merida",
    );
    expect(text).toBe("[Quisiste consultar «cuenta» y no se pudo.]");
  });

  it("de la ayuda quedan los temas", () => {
    const text = helpForModel(
      outputOf(message("tool-ayuda_presencia", { temas: ["conectar_redes"] })),
    );
    expect(text).toContain("Leíste la ayuda de: Conectar redes.");
    expect(text).not.toContain("Ya conecté mi cuenta");
  });
});
