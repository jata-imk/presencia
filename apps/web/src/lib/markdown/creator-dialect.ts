import type { AlignType, BlockContent, List, ListItem, Root } from "mdast";
import type { Options } from "react-markdown";
import { inline } from "./creator-inline.js";

// El markdown de lo que escribe el creator.
//
// Una respuesta del asistente se escribe en markdown a propósito. Un mensaje
// del creator no: es texto de chat que a veces trae marcas. El estándar
// (CommonMark) parte de que todo puede ser una marca, y se come cosas normales:
// los saltos de línea, los asteriscos de «10*20*30», el año de «2026. Un gran
// año». Por eso tiene su propio parser, que parte de lo contrario: todo es
// texto, y solo da formato a lo que reconoce. Aquí están los bloques (títulos,
// listas, tablas…), y en creator-inline.ts, lo que va adentro de un párrafo.
//
// La regla: nada de lo que escribió desaparece, salvo las marcas que sí dieron
// formato. Los casos están en creator-dialect.spec.ts, y el porqué en el
// addendum de ADR-006 sobre los mensajes con formato.
//
// Lo que sale es un árbol mdast, el mismo que arma remark: de ahí en adelante
// lo pinta react-markdown, igual que a una respuesta.

/**
 * Listas y citas, una dentro de otra. Pasadas estas, es texto: un renglón de miles
 * de «- - - -» dejaba a la página sin pila.
 */
const MAX_DEPTH = 10;

export function parseCreatorMarkdown(message: string): Root {
  return { type: "root", children: blocks(message.split(/\r\n?|\n/), 0) };
}

/** Para react-markdown: en vez de su parser, el del creator. */
export const CREATOR_PLUGINS: Options["remarkPlugins"] = [
  function creatorDialect() {
    this.parser = parseCreatorMarkdown;
  },
];

/** Un bloque, que se decide por cómo empieza su renglón, y dónde sigue lo demás. */
interface Found {
  node: BlockContent;
  next: number;
}

function blocks(lines: string[], depth: number): BlockContent[] {
  const found: BlockContent[] = [];
  let paragraph: string[] = [];
  const endParagraph = () => {
    if (paragraph.length === 0) return;
    found.push({ type: "paragraph", children: inline(paragraph.join("\n")) });
    paragraph = [];
  };

  // Los renglones que cierran un bloque de código: los que terminan en ```. Se
  // buscan una vez: con miles de «```js» sin cierre, cada uno recorría el mensaje.
  const closings = lines.flatMap((line, at) => {
    const ticks = line.match(/`{3,}/g) ?? [];
    if (ticks.length !== 1 || !line.trimEnd().endsWith("```")) return [];
    return [{ at, size: ticks[0].length }];
  });

  for (let i = 0; i < lines.length;) {
    const line = lines[i]!.trimEnd();
    const block = line ? (codeBlock(lines, i, closings) ?? blockAt(lines, i, depth)) : undefined;
    if (block) {
      endParagraph();
      found.push(block.node);
      i = block.next;
      continue;
    }
    // Un salto simple se respeta; un renglón vacío separa párrafos.
    if (line) paragraph.push(line);
    else endParagraph();
    i++;
  }
  endParagraph();
  return found;
}

function blockAt(lines: string[], i: number, depth: number): Found | undefined {
  return (
    // Antes que un título: «# | Producto» es un encabezado de tabla.
    table(lines, i) ??
    heading(lines, i) ??
    divider(lines, i) ??
    (depth < MAX_DEPTH ? (quote(lines, i, depth) ?? list(lines, i, depth)) : undefined)
  );
}

/** Los que se reconocen después de ```. «```OFERTA» es el primer renglón del código. */
const LANGUAGE =
  /^(?:text|txt|plaintext|markdown|md|html|xml|css|scss|js|jsx|javascript|ts|tsx|typescript|json|ya?ml|csv|sql|python|py|bash|sh|shell|php|java|kotlin|swift|go|rust|ruby|c|cpp|csharp)$/i;

/**
 * De ``` al inicio de un renglón al primer ``` al final de otro: solos o con su
 * lenguaje, como en markdown, o pegados al texto, como en WhatsApp («```hola /
 * cosas```»). Sin cierre es texto, y en un solo renglón, código en línea.
 */
function codeBlock(
  lines: string[],
  i: number,
  closings: { at: number; size: number }[],
): Found | undefined {
  const [, ticks, first = ""] = /^(`{3,})(.*)$/s.exec(lines[i]!.trimStart()) ?? [];
  if (!ticks || first.includes("```")) return;
  const end = closings.find(({ at, size }) => at > i && size >= ticks.length)?.at;
  if (end === undefined) return;

  const indent = indentOf(lines[i]!);
  const code = lines.slice(i + 1, end).map((line) => dedent(line, indent));
  const last = lines[end]!.trimEnd().slice(0, -ticks.length).replace(/`+$/, "");
  const lang = LANGUAGE.test(first.trim()) ? first.trim() : null;
  if (first.trim() && !lang) code.unshift(first);
  if (last.trim()) code.push(dedent(last, indent));
  return { node: { type: "code", lang, value: code.join("\n") }, next: end + 1 };
}

/** «# Título»: con espacio, porque «#Merida» es un hashtag. */
function heading(lines: string[], i: number): Found | undefined {
  const [, marks, text] = /^(#{1,6})\s+(.+)$/s.exec(lines[i]!.trim()) ?? [];
  if (!marks || !text) return;
  const depth = marks.length as 1 | 2 | 3 | 4 | 5 | 6;
  return { node: { type: "heading", depth, children: inline(text) }, next: i + 1 };
}

/** «---», «***» o «* * *». */
const DIVIDER = /^([-*_])(?:\s*\1){2,}$/;
function divider(lines: string[], i: number): Found | undefined {
  if (DIVIDER.test(lines[i]!.trim())) return { node: { type: "thematicBreak" }, next: i + 1 };
}

/** «> cita»: con espacio, porque «>:(» y «>18 años» son texto. */
function quote(lines: string[], i: number, depth: number): Found | undefined {
  if (!/^\s*>\s+\S/.test(lines[i]!)) return;
  const inner: string[] = [];
  let next = i;
  // Ya adentro valen también el «>» vacío y la cita de la cita («>> así»).
  for (; /^\s*>(?:[\s>]|$)/.test(lines[next] ?? ""); next++) {
    inner.push(lines[next]!.trimStart().replace(/^>\s?/, ""));
  }
  return { node: { type: "blockquote", children: blocks(inner, depth + 1) }, next };
}

/** Un renglón que empieza con viñeta o número. */
interface Bullet {
  /** `-`, `*`, `.` o `)`: con otro, es otra lista. */
  kind: string;
  /** El número que escribió. */
  number: number | null;
  text: string;
  indent: number;
  /** La columna donde empieza su texto. */
  content: number;
}

/**
 * Hasta tres cifras («2026. Un gran año» no es una lista) y sin cero al inicio
 * («01.» se vería como «1.»). Sin «+»: «+ info en el link» tampoco lo es.
 */
function bulletAt(line: string | undefined): Bullet | undefined {
  const written = line?.trim() ?? "";
  const match = /^([-*]|(?:0|[1-9]\d{0,2})[.)])(?:(\s+)(.+))?$/s.exec(written);
  if (!line || !match || DIVIDER.test(written)) return;
  const [, mark = "", gap = " ", text = ""] = match;
  const indent = indentOf(line);
  return {
    kind: mark.at(-1)!,
    number: mark.length > 1 ? Number.parseInt(mark, 10) : null,
    text,
    indent,
    content: indentOf(" ".repeat(indent + mark.length) + gap),
  };
}

function list(lines: string[], i: number, depth: number): Found | undefined {
  const first = bulletAt(lines[i]);
  // Un «-» solo es texto. En una lista ya empezada, es la viñeta por llenar.
  if (!first?.text) return;
  const node: List = {
    type: "list",
    ordered: first.number !== null,
    start: first.number,
    children: [],
  };

  let next = i;
  let bullet: Bullet | undefined = first;
  let expected = first.number;
  while (bullet?.kind === first.kind) {
    // Lo suyo: su texto y los renglones de abajo con más sangría. Uno normal
    // sale de la lista: «- uno / - dos / Hazlos cortos».
    const inner = [bullet.text];
    let after = skipBlank(lines, ++next);
    // A todos se les quita la misma sangría, para que nadie cambie de nivel: en
    // «1. A / ␣␣- b / ␣␣␣␣- c», dos columnas y no las tres de «1. ».
    let sameIndent: number | undefined;
    while (after < lines.length && indentOf(lines[after]!) >= bullet.indent + 2) {
      sameIndent ??= Math.min(bullet.content, indentOf(lines[after]!));
      for (; next < after; next++) inner.push("");
      inner.push(dedent(lines[next++]!, sameIndent));
      after = skipBlank(lines, next);
    }
    const item = listItem(inner, depth);
    // El número que escribió, aunque se salte alguno: 1, 2, 5.
    if (bullet.number !== expected) {
      item.data = { hProperties: { value: String(bullet.number) } };
    }
    node.children.push(item);
    expected = bullet.number === null ? null : bullet.number + 1;
    // Un renglón vacío entre dos viñetas no parte la lista.
    bullet = bulletAt(lines[after]);
    if (bullet?.kind === first.kind) next = after;
  }
  return { node, next };
}

function listItem([text = "", ...rest]: string[], depth: number): ListItem {
  // «- [x] listo»
  const [, box, task] = /^\[([ xX])\]\s+(.+)$/s.exec(text) ?? [];
  return {
    type: "listItem",
    checked: box === undefined ? null : box !== " ",
    // Cada renglón en su propio párrafo: ahí se respetan los saltos.
    spread: true,
    children: blocks([task ?? text, ...rest], depth + 1),
  };
}

/** Encabezado, renglón de guiones y las filas: los de abajo con «|», hasta otro bloque. */
function table(lines: string[], i: number): Found | undefined {
  const under = lines[i + 1] ?? "";
  if (!lines[i]!.includes("|") || !under.includes("|")) return;
  const header = cells(lines[i]!);
  const columns = cells(under);
  if (columns.length !== header.length || !columns.every((c) => /^:?-+:?$/.test(c))) return;

  const rows = [header];
  let next = i + 2;
  for (; lines[next]?.includes("|") && !/^\s*(?:#{1,6}\s|>\s|```)/.test(lines[next]!); next++) {
    const row = cells(lines[next]!);
    // «1. Café | $35» es una fila. Con otras celdas, es una lista que sigue.
    if (row.length !== header.length && bulletAt(lines[next])) break;
    rows.push(row);
  }
  // La alineación va en cada celda: con `align` en la tabla, cada fila se corta o
  // se rellena al ancho del encabezado, y perdía las celdas de más.
  const align = columns.map(alignOf);
  return {
    node: {
      type: "table",
      children: rows.map((row) => ({
        type: "tableRow",
        children: row.map((cell, column) => ({
          type: "tableCell",
          children: inline(cell),
          ...(align[column] && { data: { hProperties: { align: align[column] } } }),
        })),
      })),
    },
    next,
  };
}

/** Las celdas de una fila. «\|» es un «|» escrito. */
function cells(row: string): string[] {
  return row
    .trim()
    .replaceAll("\\|", "\0")
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim().replaceAll("\0", "|"));
}

function alignOf(column: string): AlignType {
  if (column.startsWith(":")) return column.endsWith(":") ? "center" : "left";
  return column.endsWith(":") ? "right" : null;
}

function skipBlank(lines: string[], from: number): number {
  let i = from;
  while (i < lines.length && !lines[i]!.trim()) i++;
  return i;
}

/** Las columnas que ocupa un espacio: un tabulador llega al siguiente múltiplo de 4. */
function columnsOf(char: string | undefined, column: number): number {
  if (char === "\t") return 4 - (column % 4);
  return char && /\s/.test(char) ? 1 : 0;
}

/** El ancho de la sangría. */
function indentOf(line: string): number {
  let column = 0;
  for (const char of line) {
    const width = columnsOf(char, column);
    if (!width) break;
    column += width;
  }
  return column;
}

/** El renglón con hasta `indent` columnas menos de sangría. */
function dedent(line: string, indent: number): string {
  let i = 0;
  for (let column = 0; column < indent; i++) {
    const width = columnsOf(line[i], column);
    if (!width) break;
    column += width;
  }
  return line.slice(i);
}
