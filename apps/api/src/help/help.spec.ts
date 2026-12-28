import { describe, expect, it } from "vitest";
import { HELP_TOPICS, HELP_TOPIC_NAMES, internalPath } from "@presencia/shared";
import { helpForModel } from "./help.tool.js";
import { HELP_TEXTS } from "./topics.js";

const links = (text: string) => [...text.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]!);

describe("los temas de ayuda", () => {
  it.each(HELP_TOPIC_NAMES)("%s: cabe, y sus enlaces existen en la app", (topic) => {
    const text = HELP_TEXTS[topic];
    expect(text.length).toBeGreaterThan(200);
    // Se paga cada vez que se abre. Con holgura sobre los ~900 de la guía.
    expect(text.length).toBeLessThanOrEqual(1250);
    for (const href of links(text)) expect(internalPath(href), href).not.toBeNull();
  });

  it("tutea sin voseo y no menciona al proveedor ni unidades de crédito", () => {
    const all = Object.values(HELP_TEXTS).join("\n");
    expect(all).not.toMatch(/\b(vos|querés|podés|tenés|acá)\b/i);
    expect(all).not.toMatch(/postfast|upload-post|\bunidades\b/i);
  });
});

describe("helpForModel", () => {
  it("en el turno lleva el texto de cada tema", () => {
    const text = helpForModel({ temas: ["programar", "conectar_redes"] });
    expect(text).toContain(`## ${HELP_TOPICS.programar}\n${HELP_TEXTS.programar}`);
    expect(text).toContain(HELP_TEXTS.conectar_redes);
  });

  it("en los turnos siguientes, solo cuáles leyó", () => {
    const text = helpForModel({ temas: ["programar"], pasada: true });
    expect(text).toBe(
      "[Leíste la ayuda de: Programar. Si necesitas el detalle, vuelve a abrirla.]",
    );
  });

  it("un tema que ya no existe no rompe un chat viejo", () => {
    expect(helpForModel({ temas: ["renombrado" as never, "ritmo"] })).toContain(HELP_TEXTS.ritmo);
  });
});
