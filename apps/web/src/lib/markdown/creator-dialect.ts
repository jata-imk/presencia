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

// Topes, para que un texto absurdo no tumbe el chat. Pasados estos, es texto.
/** Listas y citas, una dentro de otra: «- - - - -», «> > > >». */
const MAX_DEPTH = 10;
/** Celdas de una tabla. Una fila de miles agrega miles a cada una de las demás. */
const MAX_CELLS = 20_000;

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

  // Los renglones que pueden cerrar un bloque de código. Se buscan una vez: con
  // miles de «```js» sin cierre, cada uno recorría el mensaje entero.
  const fences = lines.flatMap((line, i) => (/^\s*(?:`{3,}|~{3,})\s*$/.test(line) ? [i] : []));

  for (let i = 0; i < lines.length;) {
    const line = lines[i]!.trimEnd();
    const block = line ? (codeBlock(lines, i, fences) ?? blockAt(lines, i, depth)) : undefined;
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
    heading(lines, i) ??
    divider(lines, i) ??
    table(lines, i) ??
    (depth < MAX_DEPTH ? (quote(lines, i, depth) ?? list(lines, i, depth)) : undefined)
  );
}

/**
 * Tres acentos graves (o ~~~), solos o con un lenguaje de los que sabe nombrar
 * CodeBlock, y con su cierre. Sin él son texto: «~~~ OFERTA ~~~».
 */
function codeBlock(lines: string[], i: number, fences: number[]): Found | undefined {
  const [, fence, lang] = /^(`{3,}|~{3,})\s*([\w+#.-]*)$/.exec(lines[i]!.trim()) ?? [];
  if (!fence) return;
  // Cierran los mismos signos, o más.
  const end = fences.find((at) => at > i && lines[at]!.trim().startsWith(fence));
  if (end === undefined) return;
  const indent = indentOf(lines[i]!);
  const value = lines.slice(i + 1, end).map((line) => dedent(line, indent));
  if (!value.some((line) => line.trim())) return;
  return { node: { type: "code", lang: lang || null, value: value.join("\n") }, next: end + 1 };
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
  /** La columna donde empieza su texto: la sangría que se quita a lo de adentro. */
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
    while (after < lines.length && indentOf(lines[after]!) >= bullet.indent + 2) {
      for (; next < after; next++) inner.push("");
      inner.push(dedent(lines[next++]!, bullet.content));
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

/** Encabezado, renglón de guiones y las filas: los renglones de abajo con «|». */
function table(lines: string[], i: number): Found | undefined {
  const under = lines[i + 1] ?? "";
  if (!lines[i]!.includes("|") || !under.includes("|")) return;
  const header = cells(lines[i]!);
  const columns = cells(under);
  if (columns.length !== header.length || !columns.every((c) => /^:?-+:?$/.test(c))) return;

  const rows = [header];
  let next = i + 2;
  for (; lines[next]?.includes("|"); next++) {
    const row = cells(lines[next]!);
    // «1. Café | $35» es una fila. Con otras celdas, es una lista que sigue.
    if (row.length !== header.length && bulletAt(lines[next])) break;
    rows.push(row);
  }
  // Una fila con celdas de más las conserva.
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (width * rows.length > MAX_CELLS) return;
  return {
    node: {
      type: "table",
      align: Array.from({ length: width }, (_, column) => alignOf(columns[column] ?? "")),
      children: rows.map((row) => ({
        type: "tableRow",
        children: row.map((cell) => ({ type: "tableCell", children: inline(cell) })),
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
