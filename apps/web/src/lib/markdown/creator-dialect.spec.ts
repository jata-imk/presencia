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
    ["***así** y así*", "<p><em><strong>así</strong> y así</em></p>"],
    ["**una _dos_ tres**", "<p><strong>una <em>dos</em> tres</strong></p>"],
    ["# Título", "<h1>Título</h1>"],
    ["[menú](https://ejemplo.mx)", '<p><a href="https://ejemplo.mx">menú</a></p>'],
    [
      "ve a https://ejemplo.mx/a_b_c",
      '<p>ve a <a href="https://ejemplo.mx/a_b_c">https://ejemplo.mx/a_b_c</a></p>',
    ],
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
    expect(html("*una **dos** tres*")).toBe("<p><em>una <strong>dos</strong> tres</em></p>");
  });

  it("en una lista de precios larga, con saltos simples", () => {
    expect(html("*Café* $35\n".repeat(600)).match(/<strong>/g)).toHaveLength(600);
  });

  it("pegadas a un emoji, con o sin signos", () => {
    expect(html("🎉*¡Oferta!*🎉")).toBe("<p>🎉<strong>¡Oferta!</strong>🎉</p>");
    expect(html("**¡Oferta!**🔥 y 🎉_hola_🎉")).toBe(
      "<p><strong>¡Oferta!</strong>🔥 y 🎉<em>hola</em>🎉</p>",
    );
    expect(html("1️⃣*Te amo ❤️*")).toBe("<p>1️⃣<strong>Te amo ❤️</strong></p>");
  });

  it.each([
    ["*-50%* y *(hoy)*", "<p><strong>-50%</strong> y <strong>(hoy)</strong></p>"],
    [
      "Precio:*$50* Tag:*#Merida*",
      "<p>Precio:<strong>$50</strong> Tag:<strong>#Merida</strong></p>",
    ],
    [
      "*Sí*/*No* y _Sí_/_No_",
      "<p><strong>Sí</strong>/<strong>No</strong> y <em>Sí</em>/<em>No</em></p>",
    ],
    ["*¡Ojo!*—dijo", "<p><strong>¡Ojo!</strong>—dijo</p>"],
    [
      "**Precio:**$50 y *¡Nuevo!*#cafe",
      "<p><strong>Precio:</strong>$50 y <strong>¡Nuevo!</strong>#cafe</p>",
    ],
    ["*Título:* texto", "<p><strong>Título:</strong> texto</p>"],
    [
      "**Menú:**[aquí](https://a.mx) y Ve:*[carta](https://b.mx)*",
      '<p><strong>Menú:</strong><a href="https://a.mx">aquí</a> y Ve:<strong><a href="https://b.mx">carta</a></strong></p>',
    ],
    ["_…y más_ *[Nombre]*", "<p><em>…y más</em> <strong>[Nombre]</strong></p>"],
    ["*cafe\u0301*", "<p><strong>cafe\u0301</strong></p>"],
    ["_hola :_( adiós_", "<p><em>hola :_( adiós</em></p>"],
  ])("junto a un signo: %j", (text, expected) => {
    expect(html(text)).toBe(expected);
  });

  it("se cierran en su mismo renglón, como en WhatsApp", () => {
    const legal = "Café 2x1*\n*Solo lunes\nTé 2x1*\n*Solo martes";
    expect(html(legal)).toBe(`<p>${legal}</p>`);
  });

  it("solo se cierran las que encierran algo", () => {
    expect(html("**a *!* b**")).toBe("<p><strong>a *!* b</strong></p>");
    expect(html("*hola***")).toBe("<p><strong>hola</strong>**</p>");
  });
});

describe("las direcciones van enteras, con sus _", () => {
  const link = (url: string, text = url) => `<a href="${url}">${text}</a>`;

  it("un sitio", () => {
    expect(html("https://instagram.com/mariana_, https://x.com/luis_")).toBe(
      `<p>${link("https://instagram.com/mariana_")}, ${link("https://x.com/luis_")}</p>`,
    );
    expect(html("(ver www.ejemplo.mx/a_(b)), o https://ejemplo.mx/menu🔥")).toBe(
      `<p>(ver ${link("http://www.ejemplo.mx/a_(b)", "www.ejemplo.mx/a_(b)")}), o ${link("https://ejemplo.mx/menu")}🔥</p>`,
    );
    for (const url of [
      "https://ejemplo.mx/60–70?f[]=1|2",
      "https://ana:c*l*v@ejemplo.mx/a",
      "https://wa.me/529991234567?text=¡Hola!%20Quiero%20info",
    ]) {
      expect(read(url)).toBe(url);
      expect(html(url)).toMatch(/^<p><a [^>]+>[^<]+<\/a><\/p>$/);
    }
  });

  it("un correo, que nunca empieza con _", () => {
    expect(html("_ana@ejemplo.mx_")).toBe(
      `<p><em>${link("mailto:ana@ejemplo.mx", "ana@ejemplo.mx")}</em></p>`,
    );
    expect(read("_mariana_@gmail.com")).toBe("_mariana_@gmail.com");
  });

  it("adentro de unas marcas", () => {
    expect(html("_mira https://ejemplo.mx/mariana_ ya_")).toBe(
      `<p><em>mira ${link("https://ejemplo.mx/mariana_")} ya</em></p>`,
    );
    expect(html("*https://ejemplo.mx/*")).toBe(
      `<p><strong>${link("https://ejemplo.mx/")}</strong></p>`,
    );
    expect(html("*@mariana_* y @luis_")).toBe("<p><strong>@mariana_</strong> y @luis_</p>");
  });

  it("sin el signo final, que es de la frase", () => {
    expect(html("_Visita https://ejemplo.mx/a._ ya")).toBe(
      `<p><em>Visita ${link("https://ejemplo.mx/a")}.</em> ya</p>`,
    );
    expect(html("*Mira https://ejemplo.mx/a!*#ya, https://ejemplo.mx/b—hoy")).toBe(
      `<p><strong>Mira ${link("https://ejemplo.mx/a")}!</strong>#ya, ${link("https://ejemplo.mx/b")}—hoy</p>`,
    );
  });

  it("menos el _ final que cierra una cursiva", () => {
    expect(html("_Foto de @mariana_ y _video de @luis_")).toBe(
      "<p><em>Foto de @mariana</em> y <em>video de @luis</em></p>",
    );
    expect(html("_Más en https://ejemplo.mx_")).toBe(
      `<p><em>Más en ${link("https://ejemplo.mx")}</em></p>`,
    );
    // Con dos no se sabe cuál es la marca y cuál, del usuario.
    expect(read("_Foto de @mariana_ y @luis_")).toBe("_Foto de @mariana_ y @luis_");
  });

  it("y terminan donde empieza otra cosa", () => {
    expect(html("*https://uno.mx/a*/*b*")).toBe(
      `<p><strong>${link("https://uno.mx/a")}</strong>/<strong>b</strong></p>`,
    );
    expect(html("https://uno.mx/a,https://dos.mx;www.tres.mx")).toBe(
      `<p>${link("https://uno.mx/a")},${link("https://dos.mx")};${link("http://www.tres.mx", "www.tres.mx")}</p>`,
    );
    expect(html("[uno](https://uno.mx),ana@dos.mx")).toBe(
      `<p>${link("https://uno.mx", "uno")},${link("mailto:ana@dos.mx", "ana@dos.mx")}</p>`,
    );
    expect(html("peña@ejemplo.mx, y no ana@ejemplo.meñ")).toBe(
      `<p>${link("mailto:pe%C3%B1a@ejemplo.mx", "peña@ejemplo.mx")}, y no ana@ejemplo.meñ</p>`,
    );
  });
});

describe("el código", () => {
  it("en bloque, con su lenguaje", () => {
    expect(html("```\nhola\n```")).toBe("<pre><code>hola\n</code></pre>");
    expect(html("- va:\n  ```js\n  x\n  ````\nfin")).toBe(
      '<ul><li><p>va:</p><pre><code class="language-js">x\n</code></pre></li></ul><p>fin</p>',
    );
    expect(html("```\n```\nfin")).toBe("<pre><code></code></pre><p>fin</p>");
  });

  it("como en WhatsApp, de ``` al siguiente ```, donde estén", () => {
    expect(html("```Menú:\n- café\n\n# té```")).toBe(
      "<pre><code>Menú:\n- café\n\n# té\n</code></pre>",
    );
    expect(html("Mejora esto: ```\nhola\n  *ya*\n``` y hazlo corto")).toBe(
      "<p>Mejora esto:</p><pre><code>hola\n  *ya*\n</code></pre><p>y hazlo corto</p>",
    );
    expect(html("```hola\ncosas```\nluego:\n```js\nx\n```")).toBe(
      '<pre><code>hola\ncosas\n</code></pre><p>luego:</p><pre><code class="language-js">x\n</code></pre>',
    );
    expect(html("```OFERTA\n2x1 hoy\n```")).toBe("<pre><code>OFERTA\n2x1 hoy\n</code></pre>");
    expect(html("usa ```esto``` ya")).toBe("<p>usa <code>esto</code> ya</p>");
  });

  it("un título o una fila de tabla no se lo quedan", () => {
    const code = "<pre><code>x | y\n</code></pre>";
    expect(html("# Copy: ```\nx | y\n```")).toBe(`<p># Copy:</p>${code}`);
    expect(html("Copy: ```\nx | y\n```\n-|-")).toBe(`<p>Copy:</p>${code}<p>-|-</p>`);
    const table = "a | b\n---|---\n1 | 2";
    expect(html(`${table}\nCopy: \`\`\`\nx | y\n\`\`\``)).toBe(`${html(table)}<p>Copy:</p>${code}`);
  });

  it("va completo en la viñeta o la cita donde empieza", () => {
    const code = "<pre><code>uno\n\ndos\n</code></pre>";
    expect(html("- ```\nuno\n\ndos\n```\n- tres")).toBe(`<ul><li>${code}</li>${li("tres")}</ul>`);
    expect(html("> ```\n> uno\n>\n> dos\n> ```\nfin")).toBe(
      `<blockquote>${code}</blockquote><p>fin</p>`,
    );
  });
});

describe("los saltos de línea", () => {
  it("uno simple se respeta, y una línea vacía separa párrafos", () => {
    expect(html("uno\ndos\n\ntres")).toBe("<p>uno\ndos</p><p>tres</p>");
  });

  it("también con dos espacios al final, que en markdown es un <br>", () => {
    expect(html("uno  \ndos")).toBe("<p>uno\ndos</p>");
  });

  it("y la sangría, que no es código", () => {
    expect(html("Menú:\n    Café  $35\n    Té    $20")).toBe(
      "<p>Menú:\n    Café  $35\n    Té    $20</p>",
    );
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
    expect(html("- uno\n\t- hijo")).toBe(`<ul><li><p>uno</p><ul>${li("hijo")}</ul></li></ul>`);
    expect(html("1. uno\n  - hijo\n    - nieto\n  - hija")).toBe(
      `<ol><li><p>uno</p><ul><li><p>hijo</p><ul>${li("nieto")}</ul></li>${li("hija")}</ul></li></ol>`,
    );
  });

  it("con el número que se escribió, aunque se salte alguno", () => {
    expect(html("1. uno\n2. dos\n5. cinco\n6. seis\n4. cuatro")).toBe(
      `<ol>${li("uno")}${li("dos")}<li value="5"><p>cinco</p></li>${li("seis")}<li value="4"><p>cuatro</p></li></ol>`,
    );
    expect(html("3) tres\n4) cuatro")).toBe(`<ol start="3">${li("tres")}${li("cuatro")}</ol>`);
  });

  it("un renglón normal después de la lista sale de ella", () => {
    expect(html("Quiero 2 posts:\n- uno\n- dos\nHazlos cortos")).toBe(
      `<p>Quiero 2 posts:</p><ul>${li("uno")}${li("dos")}</ul><p>Hazlos cortos</p>`,
    );
  });

  it("numerada, con un renglón de detalle bajo cada punto", () => {
    expect(html("1. Uno\nsu detalle\n2. Dos\nsu detalle")).toBe(
      `<ol>${li("Uno")}</ol><p>su detalle</p><ol start="2">${li("Dos")}</ol><p>su detalle</p>`,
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
    expect(html("> suyo\n>:(")).toBe("<blockquote><p>suyo</p></blockquote><p>&gt;:(</p>");
  });

  it("una adentro de otra", () => {
    expect(html("> uno\n>> dos")).toBe(
      "<blockquote><p>uno</p><blockquote><p>dos</p></blockquote></blockquote>",
    );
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

  it("ni otro bloque, aunque lleve |", () => {
    expect(html(`${TABLE}\n# Café | té\n> uno | dos`)).toBe(
      `${html(TABLE)}<h1>Café | té</h1><blockquote><p>uno | dos</p></blockquote>`,
    );
    expect(html("# | Café\n---|---\n1 | Olla")).toContain("<th>#</th><th>Café</th>");
  });

  it("una fila con celdas de más las conserva", () => {
    expect(html(`${TABLE}\n| 3 | 4 | cinco |`)).toContain("<td>cinco</td>");
  });

  it("alineadas como dice el renglón de guiones", () => {
    expect(html("a | b\n:-:|--:\n1 | 2")).toContain(
      '<td style="text-align:center">1</td><td style="text-align:right">2</td>',
    );
  });

  it("una fila puede empezar como otra cosa", () => {
    expect(html("a | b\n---|---\n#Merida | 5\n1. Café | $35\n- uno | dos | tres")).toContain(
      `<td>#Merida</td><td>5</td></tr><tr><td>1. Café</td><td>$35</td></tr></tbody></table><ul>${li("uno | dos | tres")}</ul>`,
    );
  });

  it("un \\| es un | escrito", () => {
    expect(html(`${TABLE}\n| 3 | 4 \\| 5 |`)).toContain("<td>4 | 5</td>");
  });
});

describe("lo que se queda como se escribió", () => {
  it.each([
    // Operaciones, medidas, rangos y palabras censuradas
    "10*20*30",
    "5 * 3 * 2 = 30",
    "de 5~10 min y 3~4 tazas",
    "la m*erte, m**rte y s**o",
    "****OFERTA**** ____hoy____",
    // Caritas y signos sueltos
    "-_- no sé -_-",
    "^_^ hola ^_^",
    ">_< hola >_<",
    "(*_*) ay (*_*)",
    "hola :_( adiós :_(",
    "❤️_❤️ y ❤️_❤️",
    "*️⃣ Nuevo *️⃣",
    "borra los *.* y *.*",
    'usa "*" para negritas y "*" ya',
    // Usuarios, hashtags y direcciones
    "Sígueme en @cafe_la_ceiba_mx",
    "@_mariana_ y @__lopez__",
    "instagram.com/_mariana_",
    "__init__.py y _final_.pdf",
    "10@2.50 cada uno",
    "#Merida #Yucatan",
    "#1 en ventas",
    // Números y signos al inicio
    "2026. Un gran año\n2027. Otro",
    "01. Enero\n02. Febrero",
    "1.- Primero\n2.- Segundo",
    "+ info en el link",
    ">:( no me gustó",
    ">18 años",
    "-sin espacio\n-tampoco",
    // Asteriscos legales
    "2x1* en café\n*Aplican restricciones",
    "Precio (*): $50\n(*) Aplican restricciones",
    // Lo que el markdown se come
    "[precio]: $50",
    "Nota [^1]\n\n[^1]: al pie",
    "&copy; 2026 &amp; más",
    "<b>hola</b> <3",
    "C:\\fotos\\menu y \\*esto\\*",
    "¯\\_(ツ)_/¯",
    // Una marca sola, o sin cierre en su renglón
    "un ` aquí\ny otro ` acá",
    "-",
    "1.",
    "#",
    "* ",
    "```\nhola",
    "~~~ OFERTA ~~~\n~~~\n2x1\n~~~",
    // Corchetes que no llevan a un sitio
    "[](https://ejemplo.mx)",
    "[precio](pendiente) y [llama](tel:999)",
    "[clic](javascript:alert(1))",
    "[el\nmenú](https://ejemplo.mx)",
  ])("%j", (text) => {
    expect(read(text)).toBe(text.trimEnd());
  });

  it("el # del final de un título", () => {
    expect(html("# Somos el #")).toBe("<h1>Somos el #</h1>");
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
});

describe("un texto absurdo no tumba el chat", () => {
  it.each([
    ["listas", "- ".repeat(5000), ""],
    ["listas numeradas", "1. ".repeat(5000), ""],
    ["citas", "> ".repeat(5000), ""],
    ["listas y citas", "- > ".repeat(5000), ""],
    ["negritas", "*a ".repeat(3000), " a*".repeat(3000)],
    ["negritas dobles", "**a ".repeat(3000), " a**".repeat(3000)],
    ["tachados", "~a ".repeat(3000), " a~".repeat(3000)],
    ["las dos", "***a ".repeat(3000), " a***".repeat(3000)],
    ["asteriscos", "*".repeat(10_000), "*".repeat(10_000)],
    ["código sin cierre", "```js\n".repeat(8000), ""],
    ["una fila de miles de celdas", `|a|\n|-|\n${"|".repeat(20_000)}\n${"|\n".repeat(10_000)}`, ""],
    ["miles de tablas y una fila enorme", "|a|\n|-|\n".repeat(3000) + "|".repeat(20_000), ""],
  ])("%s", (_name, before, after) => {
    expect(read(`${before}fin${after}`)).toContain("fin");
  });
});
