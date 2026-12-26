import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { formatsOf, linkPieces, liveFormat } from "./live-format.js";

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

  it("las marcas de un enlace van aparte de las de afuera", () => {
    expect(looks("**[menú](https://a.mx)**", "mark")).toEqual(["**", "[", "](https://a.mx)", "**"]);
    expect(looks("- [menú](https://a.mx)", "mark")).toEqual(["-", "[", "](https://a.mx)"]);
  });

  it("lo que no es una marca no se pinta", () => {
    for (const text of ["10*20*30 y @_mariana_", "2026. Un gran año\n#Merida", "```\nsin cierre"]) {
      expect(formatsOf(text)).toEqual([]);
    }
  });
});

describe("los enlaces en una sola pieza", () => {
  const TEXT = "ve [uno](https://a.mx), https://b.mx y **[dos](https://c.mx)**";
  const piecesWith = (anchor: number, head = anchor) => {
    const state = EditorState.create({
      doc: TEXT,
      selection: { anchor, head },
      extensions: liveFormat,
    });
    const pieces: string[] = [];
    linkPieces(state).between(0, TEXT.length, (from, to) => {
      pieces.push(TEXT.slice(from, to));
    });
    return pieces;
  };
  const [ONE, TWO] = ["[uno](https://a.mx)", "[dos](https://c.mx)"];

  it("los que tienen su propio texto", () => {
    expect(piecesWith(0)).toEqual([ONE, TWO]);
  });

  it("menos el que tiene el cursor adentro", () => {
    const from = TEXT.indexOf(ONE);
    const to = from + ONE.length;
    expect(piecesWith(from)).toEqual([ONE, TWO]);
    expect(piecesWith(from + 1)).toEqual([TWO]);
    expect(piecesWith(to - 1)).toEqual([TWO]);
    expect(piecesWith(to)).toEqual([ONE, TWO]);
    expect(piecesWith(0, to - 1)).toEqual([TWO]);
    // Seleccionado completo, o junto con lo demás, sigue siendo una pieza.
    expect(piecesWith(from, to)).toEqual([ONE, TWO]);
    expect(piecesWith(TEXT.length, 0)).toEqual([ONE, TWO]);
  });

  /**
   * Borra lo que va entre «‹» y «›» con el cursor en «¦», y regresa cómo queda la caja. La
   * tecla ya extendió el borrado hasta la orilla de la pieza: eso lo hace CodeMirror.
   */
  const erase = (written: string) => {
    const [from, to, anchor] = ["‹", "›", "¦"].map(
      (sign) => written.slice(0, written.indexOf(sign)).replace(/[‹›¦]/g, "").length,
    );
    const state = EditorState.create({
      doc: written.replace(/[‹›¦]/g, ""),
      selection: { anchor: anchor! },
      extensions: liveFormat,
    });
    const next = state.update({ changes: { from: from!, to }, userEvent: "delete.backward" }).state;
    const { main } = next.selection;
    const [before, inside, after] = [
      next.sliceDoc(0, main.from),
      next.sliceDoc(main.from, main.to),
      next.sliceDoc(main.to),
    ];
    return inside ? `${before}‹${inside}›${after}` : `${before}¦${after}`;
  };

  it("borrar una letra o una palabra junto a uno primero lo selecciona", () => {
    expect(erase(`ve ‹${ONE}›¦ ya`)).toBe(`ve ‹${ONE}› ya`);
    expect(erase(`ve ¦‹${ONE}› ya`)).toBe(`ve ‹${ONE}› ya`);
    expect(erase(`ve ‹${ONE} ›¦ya`)).toBe(`ve ‹${ONE}› ya`);
    expect(erase(`${ONE}‹${TWO}›¦`)).toBe(`${ONE}‹${TWO}›`);
    // Lo que va antes de llegar a él sí se borra.
    expect(erase(`(ve ‹${ONE})›¦`)).toBe(`(ve ${ONE}¦`);
  });

  it("borrar otra cosa, o todo el renglón, no lo selecciona", () => {
    expect(erase(`${ONE}‹ ›¦ya`)).toBe(`${ONE}¦ya`);
    expect(erase(`‹ve ${ONE}›¦ ya`)).toBe("¦ ya");
    expect(erase(`‹${ONE} ya›¦`)).toBe("¦");
    expect(erase(`‹${ONE}${TWO}›¦`)).toBe("¦");
  });
});
