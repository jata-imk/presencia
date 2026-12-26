import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import {
  activeFormats,
  completeAddress,
  linkAt,
  linkInSelection,
  removeLink,
  shortAddress,
  toggleFormat,
  writeLink,
  type FormatCommand,
} from "./format-commands.js";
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

  it("un renglón que no los puede llevar no cuenta", () => {
    // El «_» del final es del usuario: junto a otro ya no se sabría cuál cierra.
    const alone = "instagram.com/mariana_";
    expect(press(`‹${alone}›`, "emphasis")).toBeNull();
    expect(activeIn(`‹${alone}›`)).toEqual([]);
    expect(press(`‹Promo de hoy\n${alone}›`, "emphasis")).toBe(`_‹Promo de hoy_\n${alone}›`);
    expect(activeIn(`‹_Promo de hoy_\n${alone}›`)).toEqual(["emphasis"]);
    expect(press(`‹_Promo de hoy_\n${alone}›`, "emphasis")).toBe(`‹Promo de hoy\n${alone}›`);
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
    // Solo es una cita dentro de otra si ya empezó una.
    expect(press("‹>> Oferta <<›", "bullets")).toBe("- ‹>> Oferta <<›");
    expect(press("> uno\n>> ‹dos›", "numbers")).toBe("> uno\n>> 1. ‹dos›");
    expect(press("‹uno\n›dos", "bullets")).toBe("- ‹uno\n›dos");
  });

  it("una tabla y un código no llevan", () => {
    expect(press("‹a | b›\n--|--", "bullets")).toBeNull();
    expect(press("‹uno\n```\ndos\n```\ntres›", "bullets")).toBe("- ‹uno\n```\ndos\n```\n- tres›");
  });

  it("lo que sigue en el renglón donde se cierra un código tampoco", () => {
    // La viñeta iría antes de los acentos graves: adentro del código.
    expect(press("```\nuno\n``` ‹dos›", "bullets")).toBeNull();
    expect(press("> ```\n> uno\n> ``` ‹dos›", "numbers")).toBeNull();
    expect(press("‹a\n```\nuno\n``` dos\ntres›", "numbers")).toBe(
      "1. ‹a\n```\nuno\n``` dos\n1. tres›",
    );
    // En un solo renglón sí empieza con él.
    expect(press("‹```uno``` dos›", "bullets")).toBe("- ‹```uno``` dos›");
  });
});

describe("enlaces", () => {
  /** El enlace que abre el botón: su lugar en el texto, y lo que trae el formulario. */
  const linkIn = (written: string) => {
    const state = boxOf(written);
    const link = linkInSelection(state);
    return link && [state.sliceDoc(link.from, link.to), link.text, link.url];
  };
  /** Como lo deja el formulario. */
  const write = (written: string, text: string | undefined, url: string) => {
    const state = boxOf(written);
    const link = linkInSelection(state)!;
    const spec = writeLink(state, { ...link, text: text ?? link.text, url });
    return spec && writtenOf(state.update(spec).state);
  };

  it.each<[string, string, string, string]>([
    ["ve el ‹menú› ya", "menú", "menú", ""],
    ["ve el ‹me›nú ya", "menú", "menú", ""],
    ["**‹su menú› ya**", "su menú", "su menú", ""],
    ["‹ve https://a.mx› ya", "ve https://a.mx", "ve https://a.mx", ""],
    // El que ya está: completo, aunque solo se toque una parte.
    ["ve [el ‹menú›](https://a.mx) ya", "[el menú](https://a.mx)", "el menú", "https://a.mx"],
    ["‹[**el** menú](https://a.mx)›", "[**el** menú](https://a.mx)", "**el** menú", "https://a.mx"],
    // De una dirección sola solo se lee ella.
    ["ve https://a.‹mx›/b ya", "https://a.mx/b", "", "https://a.mx/b"],
    ["ve ‹www.a.mx›", "www.a.mx", "", "http://www.a.mx"],
    ["a ‹ana@a.mx›", "ana@a.mx", "", "mailto:ana@a.mx"],
  ])("%s", (written, place, text, url) => {
    expect(linkIn(written)).toEqual([place, text, url]);
    expect(activeIn(written).includes("link")).toBe(url !== "");
  });

  it("solo donde sí saldría uno", () => {
    for (const written of ["‹uno\ndos›", "‹el [menú](https://a.mx) ya›", "‹el [menú›", "‹---›"]) {
      expect(linkIn(written)).toBeNull();
    }
  });

  it("el que hay en un lugar del texto", () => {
    const state = boxOf("a [b](https://a.mx)[c](https://c.mx) d¦");
    expect(linkAt(state, 1)).toBeNull();
    expect(linkAt(state, 2)?.text).toBe("b");
    expect(linkAt(state, 18)?.text).toBe("b");
    // Entre dos pegados, el que empieza ahí.
    expect(linkAt(state, 19)?.text).toBe("c");
    expect(linkAt(state, 36)).toBeNull();
  });

  it("se escriben, y el cursor queda después", () => {
    expect(write("ve el ‹menú› ya", undefined, "https://a.mx")).toBe(
      "ve el [menú](https://a.mx)¦ ya",
    );
    expect(write("ve ‹[b](https://a.mx)›", " la  carta ", "https://b.mx")).toBe(
      "ve [la  carta](https://b.mx)¦",
    );
    expect(write("ve ‹www.a.mx› ya", "su sitio", "https://a.mx")).toBe(
      "ve [su sitio](https://a.mx)¦ ya",
    );
    expect(write("*‹menú›* ya", "carta *nueva*", "https://a.mx")).toBe(
      "*[carta *nueva*](https://a.mx)¦* ya",
    );
  });

  it("sin texto, la dirección sola", () => {
    expect(write("ve ‹[b](https://a.mx)› ya", "", "https://b.mx/c")).toBe("ve https://b.mx/c¦ ya");
    expect(write("a ‹[b](https://a.mx)›", " ", "mailto:ana@a.mx")).toBe("a ana@a.mx¦");
    // Aquí sola no se leería completa: «https://b.mx/c.» termina en la «c».
    expect(write("ve ‹[b](https://a.mx)› ya", "", "https://b.mx/c.")).toBe(
      "ve [https://b.mx/c.](https://b.mx/c.)¦ ya",
    );
  });

  it("un paréntesis sin pareja en la dirección no cierra la marca", () => {
    expect(write("‹luna›", undefined, "https://a.mx/luna_(satélite)")).toBe(
      "[luna](https://a.mx/luna_(satélite))¦",
    );
    expect(write("‹luna›", undefined, "https://a.mx/luna)")).toBe("[luna](https://a.mx/luna%29)¦");
  });

  it("un corchete sin pareja en el texto no se puede", () => {
    expect(write("‹luna›", "luna [llena]", "https://a.mx")).toBe("[luna [llena]](https://a.mx)¦");
    for (const text of ["luna [llena", "luna] llena", "a](https://b.mx) [b", "[a](https://b.mx)"]) {
      expect(write("‹luna›", text, "https://a.mx")).toBeNull();
    }
  });

  it("en una tabla, sin partir su celda", () => {
    const head = "| a | b |\n|---|---|\n";
    expect(write("‹dos›", undefined, "https://a.mx/x|y")).toBe("[dos](https://a.mx/x|y)¦");
    expect(write(`${head}| 1 | ‹dos› |`, undefined, "https://a.mx/x|y")).toBe(
      `${head}| 1 | [dos](https://a.mx/x%7Cy)¦ |`,
    );
    expect(write(`${head}| 1 | ‹dos› |`, "", "https://a.mx/x|y")).toBe(
      `${head}| 1 | https://a.mx/x%7Cy¦ |`,
    );
    expect(write(`${head}| 1 | ‹dos› |`, "dos | tres", "https://a.mx")).toBeNull();
  });

  it.each([
    ["ve ‹[el **menú**](https://a.mx)› ya", "ve ‹el **menú**› ya"],
    // Pegado a una letra, el «**» de al lado ya no sería una marca.
    ["**Menú**‹[aquí](https://a.mx)› ya", "**Menú**‹ aquí› ya"],
    ["**Menú:**‹[aquí](https://a.mx)› ya", "**Menú:**‹ aquí› ya"],
    ["ve ‹[aquí](https://a.mx)›**ya**", "ve ‹aquí ›**ya**"],
    ["_a_‹[b](https://a.mx)›_c_", "_a_‹ b ›_c_"],
  ])("al quitar el de «%s» queda su texto", (before, after) => {
    const state = boxOf(before);
    const spec = removeLink(state, linkInSelection(state)!);
    expect(writtenOf(state.update(spec).state)).toBe(after);
  });

  it.each([
    ["https://ejemplo.mx/a?b=1#c", "https://ejemplo.mx/a?b=1#c"],
    ["  ejemplo.mx ", "https://ejemplo.mx"],
    ["www.ejemplo.mx/menú", "https://www.ejemplo.mx/menú"],
    ["localhost.mx:8080/a", "https://localhost.mx:8080/a"],
    ["HTTP://ejemplo.mx", "HTTP://ejemplo.mx"],
    ["ejemplo.mx/mi menú <2>", "https://ejemplo.mx/mi%20menú%20%3C2%3E"],
    ["ejemplo.mx/@mariana", "https://ejemplo.mx/@mariana"],
    ["ejemplo.mx/baja?correo=ana@ejemplo.mx", "https://ejemplo.mx/baja?correo=ana@ejemplo.mx"],
    ["ana.p@ejemplo.mx", "mailto:ana.p@ejemplo.mx"],
    ["mailto:ana@ejemplo.mx?subject=Hola a ti", "mailto:ana@ejemplo.mx?subject=Hola%20a%20ti"],
  ])("la dirección «%s» queda completa", (written, url) => {
    expect(completeAddress(written)).toBe(url);
  });

  it.each([
    ...["", " ", "menú", "mi menú.mx", "@mariana.mx", "https://", "tel:999"],
    // Un correo a medias, o con algo más, no es un sitio.
    ...["ana@ejemplo", "ana.p@ejemplo", "ana.p@ejemplo.mx.", "ana.p@ejemplo.mx?subject=Hola"],
    ...["ana:clave@ejemplo.mx", "ventas,ana@ejemplo.mx", "correo ana@ejemplo.mx"],
    ...["javascript:alert(document.cookie)", "https://ejemplo.mx:puerto", "ftp://ejemplo.mx"],
  ])("«%s» no es una dirección", (written) => {
    expect(completeAddress(written)).toBeNull();
  });

  it.each([
    ["mailto:ana.p@ejemplo.mx", "ana.p@ejemplo.mx"],
    ["https://ejemplo.mx/menu", "https://ejemplo.mx/menu"],
    // Sin «mailto:» ya no serían un correo.
    ["mailto:ana.p@ejemplo.mx?subject=Hola", "mailto:ana.p@ejemplo.mx?subject=Hola"],
    ["mailto:ejemplo.mx", "mailto:ejemplo.mx"],
  ])("la dirección «%s» se edita como «%s»", (url, shown) => {
    expect(shortAddress(url)).toBe(shown);
    expect(completeAddress(shown)).toBe(url);
  });
});
