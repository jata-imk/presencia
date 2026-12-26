import type {
  AlignType,
  BlockContent,
  Code,
  Data,
  List,
  ListItem,
  PhrasingContent,
  Root,
} from "mdast";
import type { Options } from "react-markdown";
import { inline, type Piece } from "./creator-inline.js";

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
  let end = 0;
  const lines = joinCode(message.replace(/\r\n?/g, "\n"))
    .split("\n")
    .map((written): Line => {
      const start = end;
      end += written.length + 1;
      return { text: written.trimEnd(), start, removed: [] };
    });
  return { type: "root", children: blocks(lines, 0) };
}

/** Para react-markdown: en vez de su parser, el del creator. */
export const CREATOR_PLUGINS: Options["remarkPlugins"] = [
  function creatorDialect() {
    this.parser = parseCreatorMarkdown;
  },
];

/** Un renglón, sin los espacios del final. */
interface Line {
  text: string;
  /** Dónde empieza en el mensaje. */
  start: number;
  /** Lo que ya se le quitó del inicio. A los renglones de su código les toca lo mismo. */
  removed: ((line: string) => string)[];
}

/** El renglón sin sus primeros `count` caracteres. */
const cut = (line: Line, count: number): Line => ({
  ...line,
  text: line.text.slice(count),
  start: line.start + count,
});

/** Le quita su parte a un renglón de una cita o de una viñeta, y a los de su código. */
function strip(line: Line, remove: (line: string) => string): Line {
  const count = line.text.length - remove(line.text).length;
  return { ...cut(line, count), removed: [...line.removed, remove] };
}

/** De dónde a dónde van estos renglones en el mensaje. */
const span = (first: Line, last = first): Data => ({
  at: [first.start, last.start + last.text.length],
});

const inlineOf = ({ text, start }: Line) => inline({ text, at: (index) => start + index });

/** Un bloque, que se decide por cómo empieza su renglón, y dónde sigue lo demás. */
interface Found {
  node: BlockContent;
  next: number;
}

function blocks(lines: Line[], depth: number): BlockContent[] {
  const found: BlockContent[] = [];
  let paragraph: PhrasingContent[] = [];
  const addLine = (line: Line) => {
    // Un salto simple se respeta. Va con el texto de antes: un nodo menos por renglón.
    const last = paragraph.at(-1);
    if (last?.type === "text") last.value += "\n";
    else if (last) paragraph.push({ type: "text", value: "\n" });
    for (const node of inlineOf(line)) paragraph.push(node);
  };
  const endParagraph = () => {
    if (paragraph.length > 0) found.push({ type: "paragraph", children: paragraph });
    paragraph = [];
  };

  for (let i = 0; i < lines.length;) {
    const line = lines[i]!;
    if (!line.text) {
      endParagraph();
      i++;
      continue;
    }
    const block = blockAt(lines, i, depth);
    if (block) {
      endParagraph();
      found.push(block.node);
      i = block.next;
      continue;
    }
    const code = codeIn(line);
    if (code) {
      // «Mejora esto: ```…``` y hazlo corto»: tres bloques.
      if (code.before.text) addLine(code.before);
      endParagraph();
      found.push(code.node);
      lines[i] = code.after;
      continue;
    }
    addLine(line);
    i++;
  }
  endParagraph();
  return found;
}

function blockAt(lines: Line[], i: number, depth: number): Found | undefined {
  return (
    // Antes que un título: «# | Producto» es un encabezado de tabla.
    table(lines, i) ??
    heading(lines, i) ??
    divider(lines, i) ??
    (depth < MAX_DEPTH ? (quote(lines, i, depth) ?? list(lines, i, depth)) : undefined)
  );
}

/**
 * Los renglones de un código, de ``` al siguiente ```, quedan en uno solo, con «\r»
 * en vez de cada salto. Así nada de lo que trae adentro se lee como un bloque, y va
 * completo en la viñeta o la cita donde empieza.
 */
function joinCode(message: string): string {
  let joined = "";
  let written = 0;
  let open: { at: number; size: number } | undefined;
  for (const { 0: ticks, index } of message.matchAll(/`{3,}/g)) {
    if (!open) {
      open = { at: index, size: ticks.length };
    } else if (ticks.length >= open.size) {
      joined += message.slice(written, open.at);
      joined += message.slice(open.at, index).replaceAll("\n", "\r");
      written = index;
      open = undefined;
    }
  }
  return joined + message.slice(written);
}

/** El primer código de varios renglones que trae `line`, y lo que va antes y después. */
function codeIn(line: Line): { before: Line; node: Code; after: Line } | undefined {
  let open: { at: number; size: number } | undefined;
  for (const { 0: ticks, index } of line.text.matchAll(/`{3,}/g)) {
    if (!open) {
      open = { at: index, size: ticks.length };
    } else if (ticks.length >= open.size) {
      const to = index + ticks.length;
      const inside = line.text.slice(open.at + open.size, index).split("\r");
      if (inside.length > 1) {
        const before = line.text.slice(0, open.at);
        const indent = indentOf(before);
        const lines = inside.map((written, k) =>
          // El primero va en el renglón del ```, al que ya se le quitó.
          dedent(
            k === 0 ? written : line.removed.reduce((l, remove) => remove(l), written),
            indent,
          ),
        );
        return {
          before: { ...line, text: before.trimEnd() },
          node: { ...codeBlock(lines), data: { at: [line.start + open.at, line.start + to] } },
          after: cut(line, to + spacesIn(line.text.slice(to))),
        };
      }
      // En un solo renglón es código en línea: lo lee `inline`.
      open = undefined;
    }
  }
}

/** Los que se reconocen después de ```. «```OFERTA» es el primer renglón del código. */
const LANGUAGE =
  /^(?:text|txt|plaintext|markdown|md|html|xml|css|scss|js|jsx|javascript|ts|tsx|typescript|json|ya?ml|csv|sql|python|py|bash|sh|shell|php|java|kotlin|swift|go|rust|ruby|c|cpp|csharp)$/i;

function codeBlock([first = "", ...lines]: string[]): Code {
  const lang = LANGUAGE.test(first.trim()) ? first.trim() : null;
  if (first.trim() && !lang) lines.unshift(first);
  // El renglón del ``` que cierra.
  if (!lines.at(-1)?.trim()) lines.pop();
  return { type: "code", lang, value: lines.join("\n") };
}

/** «# Título»: con espacio, porque «#Merida» es un hashtag. */
function heading(lines: Line[], i: number): Found | undefined {
  const line = lines[i]!;
  const [start, marks] = /^\s*(#{1,6})\s+(?=\S)/.exec(line.text) ?? [];
  if (!start || !marks || line.text.includes("\r")) return;
  const depth = marks.length as 1 | 2 | 3 | 4 | 5 | 6;
  const children = inlineOf(cut(line, start.length));
  return { node: { type: "heading", depth, children, data: span(line) }, next: i + 1 };
}

/** «---», «***» o «* * *». */
const DIVIDER = /^\s*([-*_])(?:\s*\1){2,}$/;
function divider(lines: Line[], i: number): Found | undefined {
  if (DIVIDER.test(lines[i]!.text)) return { node: { type: "thematicBreak" }, next: i + 1 };
}

/** «> cita»: con espacio, porque «>:(» y «>18 años» son texto. */
function quote(lines: Line[], i: number, depth: number): Found | undefined {
  if (!/^\s*>\s+\S/.test(lines[i]!.text)) return;
  const inner: Line[] = [];
  let next = i;
  // Ya adentro valen también el «>» vacío y la cita de la cita («>> así»).
  for (; /^\s*>(?:[\s>]|$)/.test(lines[next]?.text ?? ""); next++) {
    inner.push(strip(lines[next]!, (line) => line.replace(/^\s*>\s?/, "")));
  }
  const data = span(lines[i]!, lines[next - 1]);
  return { node: { type: "blockquote", children: blocks(inner, depth + 1), data }, next };
}

/** Un renglón que empieza con viñeta o número. */
interface Bullet {
  /** `-`, `*`, `.` o `)`: con otro, es otra lista. */
  kind: string;
  /** El número que escribió. */
  number: number | null;
  /** Lo que sigue de la marca. */
  content: Line;
  indent: number;
  /** La columna donde empieza `content`. */
  column: number;
}

/**
 * Hasta tres cifras («2026. Un gran año» no es una lista) y sin cero al inicio
 * («01.» se vería como «1.»). Sin «+»: «+ info en el link» tampoco lo es.
 */
function bulletAt(line: Line | undefined): Bullet | undefined {
  const match = /^\s*([-*]|(?:0|[1-9]\d{0,2})[.)])(\s+|$)/.exec(line?.text ?? "");
  if (!line || !match || DIVIDER.test(line.text)) return;
  const [start, mark = "", gap] = match;
  const indent = indentOf(line.text);
  const column = indentOf(" ".repeat(indent + mark.length) + (gap || " "));
  return {
    kind: mark.at(-1)!,
    number: mark.length > 1 ? Number.parseInt(mark, 10) : null,
    content: strip(cut(line, start.length), (text) => dedent(text, column)),
    indent,
    column,
  };
}

function list(lines: Line[], i: number, depth: number): Found | undefined {
  const first = bulletAt(lines[i]);
  // Un «-» solo es texto. En una lista ya empezada, es la viñeta por llenar.
  if (!first?.content.text) return;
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
    const inner: Line[] = [];
    let after = skipBlank(lines, ++next);
    // A todos se les quita la misma sangría, para que nadie cambie de nivel: en
    // «1. A / ␣␣- b / ␣␣␣␣- c», dos columnas y no las tres de «1. ».
    const indent = Math.min(bullet.column, indentOf(lines[after]?.text ?? ""));
    while (after < lines.length && indentOf(lines[after]!.text) >= bullet.indent + 2) {
      for (; next <= after; next++) inner.push(strip(lines[next]!, (l) => dedent(l, indent)));
      after = skipBlank(lines, next);
    }
    const item = listItem(bullet.content, inner, depth);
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

function listItem(content: Line, rest: Line[], depth: number): ListItem {
  // «- [x] listo»
  const [box = "", mark] = /^\[([ xX])\]\s+(?=\S)/.exec(content.text) ?? [];
  return {
    type: "listItem",
    checked: mark === undefined ? null : mark !== " ",
    // Cada renglón en su propio párrafo: ahí se respetan los saltos.
    spread: true,
    children: blocks([cut(content, box.length), ...rest], depth + 1),
  };
}

/** Una fila trae «|», y no un código de varios renglones. */
const isRow = (line?: Line) => !!line?.text.includes("|") && !line.text.includes("\r");

/** Encabezado, renglón de guiones y las filas de abajo, hasta otro bloque. */
function table(lines: Line[], i: number): Found | undefined {
  if (!isRow(lines[i]) || !isRow(lines[i + 1])) return;
  const header = cells(lines[i]!);
  const columns = cells(lines[i + 1]!).map(({ text }) => text);
  if (columns.length !== header.length || !columns.every((c) => /^:?-+:?$/.test(c))) return;

  const rows = [header];
  let next = i + 2;
  for (; isRow(lines[next]) && !/^\s*(?:#{1,6}|>)\s/.test(lines[next]!.text); next++) {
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
function cells(row: Line): Piece[] {
  const [edge] = /^\s*\|?/.exec(row.text)!;
  let from = edge.length;
  const written = row.text.slice(from).replaceAll("\\|", "\\\0").replace(/\|$/, "");
  return written.split("|").map((cell) => {
    const start = from + spacesIn(cell);
    from += cell.length + 1;
    const text = cell.trim();
    // Un lugar por carácter: el «\» de un «\|» no se ve.
    const places = Array.from(text.matchAll(/\\\0|[^]/g), ({ index }) => start + index);
    places.push(start + text.length);
    return { text: text.replaceAll("\\\0", "|"), at: (index) => row.start + places[index]! };
  });
}

function alignOf(column: string): AlignType {
  if (column.startsWith(":")) return column.endsWith(":") ? "center" : "left";
  return column.endsWith(":") ? "right" : null;
}

function skipBlank(lines: Line[], from: number): number {
  let i = from;
  while (i < lines.length && !lines[i]!.text) i++;
  return i;
}

/** Cuántos espacios trae al inicio. */
const spacesIn = (text: string) => text.length - text.trimStart().length;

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
