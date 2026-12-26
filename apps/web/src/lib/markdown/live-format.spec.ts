import { describe, expect, it } from "vitest";
import { formatsOf } from "./live-format.js";

/** Cada tramo con formato, como se escribió. */
const looks = (text: string, look: string) =>
  formatsOf(text)
    .filter((format) => format.look === look)
    .map(({ from, to }) => text.slice(from, to).trim());

describe("el formato de la caja", () => {
  it("lo de adentro lleva su formato, y las marcas van en gris", () => {
    const text = "# Hola *tú*\n- **uno** y _dos_\n> ~~no~~ `x`\n---\n1. ve al [menú](https://a.mx)";
    expect(looks(text, "heading")).toEqual(["Hola *tú*"]);
    expect(looks(text, "strong")).toEqual(["tú", "uno"]);
    expect(looks(text, "emphasis")).toEqual(["dos"]);
    expect(looks(text, "delete")).toEqual(["no"]);
    expect(looks(text, "inlineCode")).toEqual(["x"]);
    expect(looks(text, "link")).toEqual(["menú"]);
    expect(looks(text, "mark").join(" ")).toBe(
      "# * *\n- ** ** _ _\n> ~~ ~~ ` `\n---\n1. [ ](https://a.mx)",
    );
  });

  it("en su lugar, también adentro de una viñeta, una cita o una celda", () => {
    const text = "- [x] uno\n  > *dos*\n\nx \\| y \\| *tres* | ***cuatro***\n--|--";
    expect(looks(text, "strong")).toEqual(["dos", "tres", "cuatro"]);
    expect(looks(text, "emphasis")).toEqual(["**cuatro**"]);
    expect(looks(text, "mark")[0]).toBe("- [x]");
  });

  it("un código, sin su lenguaje, y una tabla, que se queda como se escribió", () => {
    expect(looks("va: ```js\nx = 1\n```", "code")).toEqual(["x = 1"]);
    expect(looks("va: ```js\nx = 1\n```", "mark")).toEqual(["```js", "```"]);
    expect(looks("| a | **b** |\n|---|---|", "strong")).toEqual(["b"]);
  });

  it("un título chico se ve como en la burbuja: menos grande", () => {
    expect(looks("# Uno\n## Dos\n### Tres", "heading")).toEqual(["Uno", "Dos"]);
    expect(looks("# Uno\n## Dos\n### Tres", "subheading")).toEqual(["Tres"]);
  });

  it("lo que no es una marca no se pinta", () => {
    for (const text of ["10*20*30 y @_mariana_", "2026. Un gran año\n#Merida", "```\nsin cierre"]) {
      expect(formatsOf(text)).toEqual([]);
    }
  });
});
