import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { describe, expect, it } from "vitest";
import { CREATOR_PLUGINS } from "./creator-dialect.js";

const BLOCK = "</?(?:p|ul|ol|li|blockquote|table|thead|tbody|tr|pre|h1|hr)[^>]*>";
const BETWEEN_BLOCKS = new RegExp(`(?<=${BLOCK})\\n|\\n(?=${BLOCK})`, "g");

/** El mensaje como HTML, sin los saltos que van entre un bloque y otro. */
function html(text: string): string {
  return renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: CREATOR_PLUGINS }, text),
  ).replace(BETWEEN_BLOCKS, "");
}

/** Lo que se lee en pantalla: el HTML sin etiquetas. */
function read(text: string): string {
  return html(text)
    .replaceAll("</p><p>", "\n\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&");
}

const li = (text: string) => `<li><p>${text}</p></li>`;

describe("lo que sí da formato", () => {
  it.each([
    ["**así**", "<p><strong>así</strong></p>"],
    ["__así__", "<p><strong>así</strong></p>"],
    ["_así_", "<p><em>así</em></p>"],
    ["~~así~~", "<p><del>así</del></p>"],
    ["`así`", "<p><code>así</code></p>"],
    ["***así***", "<p><em><strong>así</strong></em></p>"],
    ["**una _dos_ tres**", "<p><strong>una <em>dos</em> tres</strong></p>"],
    ["pre**medio**post", "<p>pre<strong>medio</strong>post</p>"],
    ["# Título", "<h1>Título</h1>"],
    ["[menú](https://ejemplo.mx)", '<p><a href="https://ejemplo.mx">menú</a></p>'],
    [
      "ve a https://ejemplo.mx/a_b_c",
      '<p>ve a <a href="https://ejemplo.mx/a_b_c">https://ejemplo.mx/a_b_c</a></p>',
    ],
    ["```\nhola\n```", "<pre><code>hola\n</code></pre>"],
  ])("%j", (text, expected) => {
    expect(html(text)).toBe(expected);
  });

  it("como en WhatsApp: *negritas* y ~tachado~", () => {
    expect(html("*Oferta* ~ayer~")).toBe("<p><strong>Oferta</strong> <del>ayer</del></p>");
    expect(html("“*hola*”, *ok*. (*ya*) ¡*Oferta*!")).toBe(
      "<p>“<strong>hola</strong>”, <strong>ok</strong>. (<strong>ya</strong>) ¡<strong>Oferta</strong>!</p>",
    );
  });

  it("*una* junto con ** sigue siendo cursiva", () => {
    expect(html("**una *dos* tres**")).toBe("<p><strong>una <em>dos</em> tres</strong></p>");
  });
});

describe("los saltos de línea", () => {
  it("uno simple se respeta, y una línea vacía separa párrafos", () => {
    expect(html("uno\ndos\n\ntres")).toBe("<p>uno\ndos</p><p>tres</p>");
  });

  it("también con dos espacios al final, que en markdown es un <br>", () => {
    expect(html("uno  \ndos")).toBe("<p>uno\ndos</p>");
  });
});

describe("las listas", () => {
  it("con guion o asterisco, y sus casillas", () => {
    expect(html("- uno\n- dos")).toBe(`<ul>${li("uno")}${li("dos")}</ul>`);
    expect(html("* uno\n* dos")).toBe(`<ul>${li("uno")}${li("dos")}</ul>`);
    expect(html("- [x] listo")).toContain('<input type="checkbox" disabled="" checked=""/>');
  });

  it("anidadas, y con un renglón más en la misma viñeta", () => {
    expect(html("- uno\n  - hijo\n- dos")).toBe(
      `<ul><li><p>uno</p><ul>${li("hijo")}</ul></li>${li("dos")}</ul>`,
    );
    expect(html("- uno\n  y sigue\n- dos")).toBe(`<ul>${li("uno\ny sigue")}${li("dos")}</ul>`);
  });

  it("con el número que se escribió, aunque se salte alguno", () => {
    expect(html("1. uno\n2. dos\n5. cinco")).toBe(
      `<ol>${li("uno")}${li("dos")}<li value="5"><p>cinco</p></li></ol>`,
    );
    expect(html("3) tres\n4) cuatro")).toBe(`<ol start="3">${li("tres")}${li("cuatro")}</ol>`);
  });

  it("un renglón normal después de la lista sale de ella", () => {
    expect(html("Quiero 2 posts:\n- uno\n- dos\nHazlos cortos")).toBe(
      `<p>Quiero 2 posts:</p><ul>${li("uno")}${li("dos")}</ul><p>Hazlos cortos</p>`,
    );
  });

  it("una viñeta vacía a la mitad no parte la lista", () => {
    expect(html("- uno\n- \n- tres")).toBe(`<ul>${li("uno")}<li></li>${li("tres")}</ul>`);
  });
});

describe("las citas", () => {
  it("llevan un espacio después del >", () => {
    expect(html("> uno\n>\n> dos")).toBe("<blockquote><p>uno</p><p>dos</p></blockquote>");
  });

  it("un renglón normal después de la cita sale de ella", () => {
    expect(html("> suyo\nmío")).toBe("<blockquote><p>suyo</p></blockquote><p>mío</p>");
  });
});

describe("las tablas", () => {
  const TABLE = "| a | b |\n|---|---|\n| 1 | 2 |";

  it("lo que sigue de la tabla no es una fila más", () => {
    expect(html(`${TABLE}\nHaz un *post*\ncon esto`)).toBe(
      `${html(TABLE)}<p>Haz un <strong>post</strong>\ncon esto</p>`,
    );
    expect(html(TABLE)).not.toContain("<p>");
    expect(html(`${TABLE}\nnota\n| sola |\n| y | dos |`)).toBe(
      `${html(TABLE)}<p>nota\n| sola |\n| y | dos |</p>`,
    );
  });

  it("una fila con celdas de más las conserva", () => {
    expect(html(`${TABLE}\n| 3 | 4 | cinco |`)).toContain("<td>cinco</td>");
  });
});

describe("lo que se queda como se escribió", () => {
  it.each([
    // Operaciones, medidas y rangos
    "10*20*30",
    "5 * 3 * 2 = 30",
    "de 5~10 min y 3~4 tazas",
    // Usuarios, hashtags y direcciones
    "Sígueme en @cafe_la_ceiba_mx",
    "@_mariana_ y @__lopez__",
    "instagram.com/_mariana_",
    "#Merida #Yucatan",
    "#1 en ventas",
    // Números y signos al inicio
    "2026. Un gran año\n2027. Otro",
    "+ info en el link",
    ">:( no me gustó",
    ">18 años",
    "-sin espacio\n-tampoco",
    // Asteriscos legales
    "2x1* en café\n*Aplican restricciones",
    // Lo que el markdown se come
    "[precio]: $50",
    "Nota [^1]\n\n[^1]: al pie",
    "&copy; 2026 &amp; más",
    "<b>hola</b> <3",
    "C:\\fotos\\menu y \\*esto\\*",
    "¯\\_(ツ)_/¯",
    // Una marca sola
    "-",
    "1.",
    "#",
    "* ",
    // Enlaces vacíos
    "[](https://ejemplo.mx)",
  ])("%j", (text) => {
    expect(read(text)).toBe(text.trimEnd());
  });

  it("cuatro espacios al inicio no son código", () => {
    expect(html("    Hola")).toBe("<p>Hola</p>");
  });

  it("un renglón seguido de --- no es un título", () => {
    expect(html("Mi negocio\n---\nvende café")).toBe("<p>Mi negocio</p><hr/><p>vende café</p>");
  });

  it("una imagen de fuera no se carga: queda su enlace", () => {
    expect(html("![foto](https://ejemplo.mx/a.png)")).toBe(
      '<p>!<a href="https://ejemplo.mx/a.png">foto</a></p>',
    );
    expect(html("![](https://ejemplo.mx/a.png)")).not.toContain("<img");
    expect(read("![](https://ejemplo.mx/a.png)")).toBe("![](https://ejemplo.mx/a.png)");
  });

  it.each(["- ", "> ", "1. ", "- > "])("miles de %j en un renglón no tumban al parser", (mark) => {
    expect(read(`${mark.repeat(5000)}fin`)).toContain("fin");
  });

  it("un enlace de javascript no queda activo", () => {
    expect(html("[clic](javascript:alert(1))")).toBe('<p><a href="">clic</a></p>');
  });
});
