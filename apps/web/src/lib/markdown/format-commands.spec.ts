import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { activeFormats, toggleFormat, type FormatCommand } from "./format-commands.js";
import { liveFormat } from "./live-format.js";

/** La caja con lo seleccionado entre «‹» y «›», o con el cursor en «¦». */
function boxOf(written: string): EditorState {
  const anchor = written.search(/[‹¦]/);
  const head = written.includes("›") ? written.indexOf("›") - 1 : anchor;
  return EditorState.create({
    doc: written.replace(/[‹›¦]/g, ""),
    selection: { anchor, head },
    extensions: liveFormat,
  });
}

function writtenOf(state: EditorState): string {
  const { from, to, empty } = state.selection.main;
  const text = state.doc.toString();
  if (empty) return `${text.slice(0, from)}¦${text.slice(from)}`;
  return `${text.slice(0, from)}‹${text.slice(from, to)}›${text.slice(to)}`;
}

function press(written: string, command: FormatCommand): string | null {
  const state = boxOf(written);
  const spec = toggleFormat(state, command);
  return spec && writtenOf(state.update(spec).state);
}

/** Lo que la barra marca como puesto. */
const activeIn = (written: string) => [...(activeFormats(boxOf(written)) ?? [])];

describe("negritas y cursivas", () => {
  it.each<[string, FormatCommand, string]>([
    ["Oferta ‹2x1› hoy", "strong", "Oferta **‹2x1›** hoy"],
    ["Oferta ‹2x1› hoy", "emphasis", "Oferta _‹2x1›_ hoy"],
    // La palabra completa, y sin los espacios de las orillas.
    ["una mari‹posa› azul", "strong", "una **mari‹posa›** azul"],
    ["una‹ mariposa ›azul", "strong", "una‹ **mariposa** ›azul"],
    ["con @‹mariana› por $‹500›".replace("‹500›", "500"), "strong", "con **@‹mariana›** por $500"],
    ["‹20›*30 cm", "strong", "**‹20›*30** cm"],
    // Uno adentro de otro.
    ["**‹hola›**", "emphasis", "**_‹hola›_**"],
    ["_‹hola›_", "strong", "_**‹hola›**_"],
    ["_‹hola› mundo_", "strong", "_**‹hola›** mundo_"],
    // Lo que ya lo tenía se junta.
    ["‹uno **dos› tres** cuatro", "strong", "**‹uno dos› tres** cuatro"],
    ["*Oferta* ‹y *más*›", "strong", "*Oferta* **‹y más›**"],
    // Un enlace, un código u otro formato no se parten.
    ["ve ‹a https://a.mx›/menu ya", "strong", "ve **‹a https://a.mx›/menu** ya"],
    ["el [‹menú›](https://a.mx)", "strong", "el [**‹menú›**](https://a.mx)"],
    ["‹el [me›nú](https://a.mx) ya", "strong", "**‹el [me›nú](https://a.mx)** ya"],
    ["usa `el ‹código›`", "strong", "usa **`el ‹código›`**"],
    ["‹uno _dos› tres_ cuatro", "strong", "**‹uno _dos› tres_** cuatro"],
  ])("%s + %s", (before, command, after) => {
    expect(activeIn(before)).not.toContain(command);
    expect(press(before, command)).toBe(after);
    expect(activeIn(after)).toContain(command);
  });

  it.each<[string, FormatCommand, string]>([
    ["**‹hola›**", "strong", "‹hola›"],
    ["‹**hola**›", "strong", "‹hola›"],
    ["*‹Oferta›* hoy", "strong", "‹Oferta› hoy"],
    ["_‹hola›_", "emphasis", "‹hola›"],
    // Solo a lo seleccionado.
    ["**uno ‹dos› tres**", "strong", "**uno** ‹dos› **tres**"],
    ["**‹uno› dos**", "strong", "‹uno› **dos**"],
    ["**uno ‹dos**, **tres› cuatro**", "strong", "**uno** ‹dos, tres› **cuatro**"],
    ["**una _‹dos› tres_ más**", "strong", "**una** _‹dos› tres_ **más**"],
    // La cursiva que se queda no se vuelve negritas.
    ["***‹hola›***", "strong", "_‹hola›_"],
    ["***‹hola›***", "emphasis", "**‹hola›**"],
    ["**una *‹dos›***", "strong", "**una** _‹dos›_"],
    // Lo que sigue es una lista, y se lee igual.
    ["**‹1. Café›**", "strong", "‹1. Café›"],
  ])("%s − %s", (before, command, after) => {
    expect(activeIn(before)).toContain(command);
    expect(press(before, command)).toBe(after);
    expect(activeIn(after)).not.toContain(command);
  });

  it("van por renglón, sin tocar viñetas, títulos ni citas", () => {
    const [plain, bold] = ["‹# Menú\n\n- café\n> té›", "‹# **Menú**\n\n- **café**\n> **té**›"];
    expect(press(plain, "strong")).toBe("‹# **Menú**\n\n- **café**\n> **té›**");
    expect(press(bold, "strong")).toBe(plain);
    // A medias, primero se completa.
    expect(press("‹**uno**\ndos›", "strong")).toBe("‹**uno**\n**dos›**");
  });

  it("en una tabla, celda por celda", () => {
    expect(press("‹a | b \\| c›\n--|--", "strong")).toBe("**‹a** | **b \\| c›**\n--|--");
  });

  it("un código y los puros signos no llevan", () => {
    for (const written of ["```\n‹hola›\n```", "hola‹!!!›"]) {
      expect(activeFormats(boxOf(written))).toBeNull();
      expect(press(written, "strong")).toBeNull();
    }
  });

  it("con el cursor, se abren y se cierran al ir escribiendo", () => {
    expect(press("hola ¦", "strong")).toBe("hola **¦**");
    expect(press("- ¦", "emphasis")).toBe("- _¦_");
    expect(press("**¦**", "emphasis")).toBe("**_¦_**");
    // Dos veces seguidas no deja nada.
    expect(press("hola **¦**", "strong")).toBe("hola ¦");
    expect(press("**_¦_**", "strong")).toBe("_¦_");
    // Al final sale, también con el espacio ya escrito.
    expect(press("**hola¦**", "strong")).toBe("**hola**¦");
    expect(press("_hola ¦_ y", "emphasis")).toBe("_hola_ ¦ y");
    expect(press("**una _dos_¦**", "strong")).toBe("**una _dos_**¦");
    expect(press("**_hola¦_**", "strong")).toBe("**_hola_**¦");
    // En medio, lo que siga ya no las lleva.
    expect(press("**uno ¦ dos**", "strong")).toBe("**uno** ¦ **dos**");
  });

  it("con el cursor junto a una palabra, son para ella", () => {
    expect(press("una mari¦posa", "strong")).toBe("una **mari¦posa**");
    expect(press("una **mari¦posa**", "strong")).toBe("una mari¦posa");
    expect(press("hola¦", "strong")).toBe("**hola¦**");
    expect(press("una ¦mariposa", "strong")).toBe("una **¦mariposa**");
    expect(press("**uno ¦dos**", "strong")).toBe("**uno** ¦dos");
    expect(press("usa `el có¦digo`", "strong")).toBe("usa **`el có¦digo`**");
    expect(press("@cafe_¦_mx", "emphasis")).toBe("_@cafe_¦_mx_");
  });

  it("con el cursor, no rompen lo de al lado", () => {
    for (const written of [
      "_una dos_¦",
      "¦_una dos_",
      "1¦. Café",
      "#¦ Menú",
      "[a](https://a.m¦x)",
    ]) {
      expect(press(written, "emphasis")).toBeNull();
    }
    for (const written of ["```\nho¦la\n```", "```\n¦\n```"]) {
      expect(press(written, "strong")).toBeNull();
    }
  });

  it("la selección al revés se queda al revés", () => {
    const state = EditorState.create({
      doc: "hola",
      selection: { anchor: 4, head: 0 },
      extensions: liveFormat,
    });
    const { anchor, head } = state.update(toggleFormat(state, "strong")!).state.selection.main;
    expect([anchor, head]).toEqual([6, 2]);
  });
});

describe("listas", () => {
  it("de viñetas y de números, y de una a la otra", () => {
    expect(press("‹uno\n\ndos›", "bullets")).toBe("- ‹uno\n\n- dos›");
    expect(press("‹uno\ndos›", "numbers")).toBe("1. ‹uno\n2. dos›");
    expect(press("- ‹uno\n- dos›", "numbers")).toBe("1. ‹uno\n2. dos›");
    expect(press("1. ‹uno\n- dos›", "bullets")).toBe("- ‹uno\n- dos›");
    expect(press("- [ ] ‹uno›", "numbers")).toBe("1. [ ] ‹uno›");
  });

  it("se quitan, con todo y casilla", () => {
    expect(activeIn("- ‹uno\n- [x] dos›")).toEqual(["bullets"]);
    expect(press("- ‹uno\n- [x] dos›", "bullets")).toBe("‹uno\ndos›");
    expect(press("1. ‹uno›", "numbers")).toBe("‹uno›");
  });

  it("los números siguen la lista de arriba, y cada sangría lleva su cuenta", () => {
    expect(press("1. a\n2. b\n\n‹c\nd›", "numbers")).toBe("1. a\n2. b\n\n3. ‹c\n4. d›");
    expect(press("1. a\n   - x\n‹b›", "numbers")).toBe("1. a\n   - x\n2. ‹b›");
    expect(press("1. a\nOtra cosa:\n‹b›", "numbers")).toBe("1. a\nOtra cosa:\n1. ‹b›");
    expect(press("‹- a\n  - b\n  - c\n- d\n  - e›", "numbers")).toBe(
      "‹1. a\n  1. b\n  2. c\n2. d\n  1. e›",
    );
  });

  it("adentro de una cita, y sin el renglón donde solo termina la selección", () => {
    expect(press("> ‹uno›", "bullets")).toBe("> - ‹uno›");
    expect(press(">‹18 años›", "bullets")).toBe("- >‹18 años›");
    expect(press("‹uno\n›dos", "bullets")).toBe("- ‹uno\n›dos");
  });

  it("una tabla y un código no llevan", () => {
    expect(press("‹a | b›\n--|--", "bullets")).toBeNull();
    expect(press("‹uno\n```\ndos\n```\ntres›", "bullets")).toBe("- ‹uno\n```\ndos\n```\n- tres›");
  });
});

describe("enlaces", () => {
  it("dejan el cursor donde falta algo", () => {
    expect(press("ve el ‹menú› ya", "link")).toBe("ve el [menú](¦) ya");
    expect(press("ve ‹https://a.mx/b› ya", "link")).toBe("ve [¦](https://a.mx/b) ya");
    expect(press("‹ve https://a.mx› ya", "link")).toBe("[ve https://a.mx](¦) ya");
    // La dirección va completa, o los corchetes se quedarían a la vista.
    expect(press("ve ‹www.a.mx› ya", "link")).toBe("ve [¦](http://www.a.mx) ya");
    expect(press("a ‹ana@a.mx›", "link")).toBe("a [¦](mailto:ana@a.mx)");
  });

  it("se quitan y dejan su texto", () => {
    expect(activeIn("[el ‹menú›](https://a.mx)")).toEqual(["link"]);
    expect(press("ve [el ‹menú›](https://a.mx) ya", "link")).toBe("ve el ‹menú› ya");
  });

  it("solo donde sí darían un enlace", () => {
    for (const written of ["‹uno\ndos›", "‹el [menú](https://a.mx) ya›", "‹el [menú›"]) {
      expect(press(written, "link")).toBeNull();
    }
  });
});
