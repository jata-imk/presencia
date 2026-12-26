import {
  ChangeSet,
  EditorSelection,
  Text,
  type EditorState,
  type Line,
  type TransactionSpec,
} from "@codemirror/state";
import type { Nodes, PhrasingContent } from "mdast";
import { addressFrom } from "./addresses.js";
import { inline, isReadable } from "./creator-inline.js";
import { hasOwnText, insideOf, linksIn, liveFormat } from "./live-format.js";

// Lo que hacen los botones de la barra de formato, Ctrl/⌘+B, Ctrl/⌘+I y la tarjeta de un
// enlace: poner o quitar marcas en el texto. No guardan nada aparte: qué hay puesto se
// lee del mensaje, con el mismo parser que lo pinta, así que un formato escrito a mano y
// uno de la barra son lo mismo.

type InlineFormat = "strong" | "emphasis";
type ListFormat = "bullets" | "numbers";
export type FormatCommand = InlineFormat | ListFormat;

/** La marca que se escribe. La cursiva va con «_»: «*así*» son negritas, como en WhatsApp. */
const MARKS: Record<InlineFormat, string> = { strong: "**", emphasis: "_" };

/** Los formatos que ya tiene todo lo seleccionado. `null`: no hay a qué darle formato. */
export function activeFormats(state: EditorState): ReadonlySet<FormatCommand | "link"> | null {
  const lines = selectedTexts(state);
  if (lines.length === 0) return null;
  const active = new Set<FormatCommand | "link">();
  for (const type of ["strong", "emphasis"] as const) {
    const has = lines.some((line) => hasFormat(line, type));
    if (has && missingMarks(lines, type).length === 0) active.add(type);
  }
  const items = selectedItems(state);
  for (const kind of ["bullets", "numbers"] as const) {
    if (items.length > 0 && items.every((item) => item.kind === kind)) active.add(kind);
  }
  if (lines.length === 1 && linkAround(lines[0]!)) active.add("link");
  return active;
}

/** El cambio que pone o quita un formato. `null`: aquí no se puede. */
export function toggleFormat(state: EditorState, command: FormatCommand): TransactionSpec | null {
  const spec = specFor(state, command);
  return spec && { ...spec, scrollIntoView: true, userEvent: "input.format" };
}

function specFor(state: EditorState, command: FormatCommand): TransactionSpec | null {
  if (command === "bullets" || command === "numbers") return toggleList(state, command);
  return state.selection.main.empty ? toggleAtCursor(state, command) : toggleInline(state, command);
}

// ── Qué hay seleccionado ──

interface Span {
  from: number;
  to: number;
}

/** Unas negritas, un enlace…: todo lo que abarca, y lo de adentro de sus marcas. */
interface Format extends Span {
  type: PhrasingContent["type"];
  inside: Span;
}

/** Un pedazo de texto y los formatos que lo envuelven, del de afuera al de adentro. */
interface Leaf extends Span {
  within: Format[];
}

/** Lo seleccionado de un renglón, sin espacios en las orillas. */
interface Selected extends Span {
  text: string;
  /** Dónde empieza el renglón en el mensaje. Lo demás se cuenta desde ahí. */
  start: number;
  leaves: Leaf[];
  /** De `leaves`, las que toca la selección. */
  selected: Leaf[];
}

const parse = (text: string) => inline({ text, at: (index) => index });

function leavesOf(text: string, nodes = parse(text), within: Format[] = []): Leaf[] {
  return nodes.flatMap((node) => {
    const [from, to] = node.data!.at!;
    if (node.type === "text") return [{ from, to, within }];
    const [start, end] = insideOf(node, (a, b) => text.slice(a, b))!;
    const inside = { from: start, to: end };
    const around = [...within, { type: node.type, from, to, inside }];
    return "children" in node
      ? leavesOf(text, node.children, around)
      : [{ ...inside, within: around }];
  });
}

/** Lo que se lee, sin marcas. Con `skip`, menos ese pedazo. */
const read = (text: string, skip: Span = { from: 0, to: 0 }) =>
  leavesOf(text)
    .map(
      ({ from, to }) =>
        text.slice(from, Math.min(to, skip.from)) + text.slice(Math.max(from, skip.to), to),
    )
    .join("");

function selectIn(text: string, { from, to }: Span, start = 0): Selected | undefined {
  const leaves = leavesOf(text);
  const selected = leaves.filter((leaf) =>
    isReadable(text.slice(Math.max(leaf.from, from), Math.min(leaf.to, to))),
  );
  const [first, last] = [selected[0], selected.at(-1)];
  if (!first || !last) return;
  const after = text.slice(Math.max(first.from, from)).trimStart();
  const before = text.slice(0, Math.min(last.to, to)).trimEnd();
  const span = { from: text.length - after.length, to: before.length };
  return { ...span, text, start, leaves, selected };
}

/** Dónde está el texto de cada renglón, sin su viñeta ni otras marcas del inicio. */
interface LineText extends Span {
  /** En una tabla, cada celda va aparte. */
  isCell: boolean;
  /** Dónde se cerró el código de antes. En ese mismo renglón puede seguir el texto. */
  codeEnd: number;
}

function textsOf(state: EditorState): LineText[] {
  const texts: LineText[] = [];
  let codeEnd = 0;
  const visit = (node: Nodes) => {
    if (node.type === "code") codeEnd = node.data!.at![1];
    if (!("children" in node)) return;
    if (node.type !== "paragraph" && node.type !== "heading" && node.type !== "tableCell") {
      for (const child of node.children) visit(child);
      return;
    }
    for (const child of node.children) {
      const at = child.data?.at;
      // Sin lugar: el salto entre dos renglones.
      if (!at) continue;
      const last = texts.at(-1);
      if (last?.to === at[0]) last.to = at[1];
      else texts.push({ from: at[0], to: at[1], isCell: node.type === "tableCell", codeEnd });
    }
  };
  visit(state.field(liveFormat).tree);
  return texts;
}

/** Lo seleccionado, renglón por renglón. Un código no lleva formato. */
function selectedTexts(state: EditorState): Selected[] {
  const { from, to } = state.selection.main;
  return textsOf(state).flatMap((line) => {
    if (line.to <= from || line.from >= to) return [];
    const inLine = { from: from - line.from, to: to - line.from };
    return selectIn(state.sliceDoc(line.from, line.to), inLine, line.from) ?? [];
  });
}

const formatOf = (leaf: Leaf, type: Format["type"]) =>
  leaf.within.find((format) => format.type === type);

const hasFormat = ({ selected }: Selected, type: InlineFormat) =>
  selected.every((leaf) => formatOf(leaf, type));

// ── Negritas y cursivas ──

/** Lo que va junto en una palabra: «@mariana», «#Merida», «$500», «20%». */
const WORD = /[\p{L}\p{N}\p{M}\p{Sc}_@#%]/u;
const NOT_SPACE = /\S/;

/** Lo que falta para que todo lo tenga. A un renglón que no puede llevarlo no le falta nada. */
const missingMarks = (lines: Selected[], type: InlineFormat) =>
  lines.flatMap((line) => (hasFormat(line, type) ? [] : marksFor(line, type, false)));

function toggleInline(state: EditorState, type: InlineFormat): TransactionSpec | null {
  const lines = selectedTexts(state);
  let changes = missingMarks(lines, type);
  if (changes.length === 0) {
    changes = lines.flatMap((line) => (hasFormat(line, type) ? marksFor(line, type, true) : []));
  }
  return changes.length > 0 ? { changes } : null;
}

interface Change {
  from: number;
  to?: number;
  insert?: string;
}

function marksFor(line: Selected, type: InlineFormat, isOn: boolean): Change[] {
  // Las marcas van en la orilla de una palabra: «mari**posa**» no son negritas. Si con
  // la palabra no alcanza («10*20*30»), hasta los espacios.
  for (const part of [WORD, NOT_SPACE]) {
    const changes = moveMarks(line, spanFor(line, part, isOn ? type : undefined), type, isOn);
    // Se vuelve a leer: el botón hace lo que dice, y el texto es el mismo.
    const set = ChangeSet.of(changes, line.text.length);
    const text = set.apply(Text.of([line.text])).toString();
    const after = selectIn(text, { from: set.mapPos(line.from, 1), to: set.mapPos(line.to, -1) });
    if (
      after?.selected.every((leaf) => !formatOf(leaf, type) === isOn) &&
      read(text) === read(line.text)
    ) {
      return changes.map(({ from, to = from, insert }) => ({
        from: line.start + from,
        to: line.start + to,
        insert,
      }));
    }
  }
  return [];
}

/** Adentro de un código o de una dirección no hay formato. */
const isSolid = ({ type, from, inside }: Format) =>
  type === "inlineCode" || (type === "link" && inside.from === from);

/** El tramo que lleva la marca: completo hasta donde llega `part`, y sin partir otro formato. */
function spanFor(line: Selected, part: RegExp, removed?: InlineFormat): Span {
  const { text, selected } = line;
  const [first, last] = [selected[0]!, selected.at(-1)!];
  let { from, to } = line;
  while (from > first.from && part.test(text[from - 1]!)) from--;
  while (to < last.to && part.test(text[to]!)) to++;
  /** El formato que quedaría a medias. Al quitar uno, el que lleva adentro. */
  const cutIn = ({ within }: Leaf, other: Leaf) =>
    removed
      ? within[within.findIndex(({ type }) => type === removed) + 1]
      : within.find((format) => isSolid(format) || !other.within.includes(format));
  return { from: cutIn(first, last)?.from ?? from, to: cutIn(last, first)?.to ?? to };
}

function moveMarks(
  { text, leaves }: Selected,
  { from, to }: Span,
  type: InlineFormat,
  isOn: boolean,
): Change[] {
  const changes: Change[] = isOn ? [] : [{ from, insert: MARKS[type] }];
  const touched = leaves.filter((leaf) => leaf.from < to && leaf.to > from);
  for (const format of new Set(touched.flatMap(({ within }) => within))) {
    const { inside } = format;
    const written = text.slice(format.from, inside.from);
    // La cursiva de «***así***» y la de «**una *dos***» van con «*» porque están junto a
    // unas negritas. Al mover esas negritas pasa a «_», o se volvería negritas ella.
    const mark = format.type === "emphasis" ? MARKS.emphasis : written;
    let [open, close] = [mark, mark];
    if (format.type === type) {
      // Lo de los lados se queda con su formato: «**uno** dos **tres**».
      const left = isOn ? text.slice(inside.from, from).trimEnd() : "";
      const right = isOn ? text.slice(to, inside.to).trimStart() : "";
      if (isReadable(left)) changes.push({ from: inside.from + left.length, insert: mark });
      else open = "";
      if (isReadable(right)) changes.push({ from: inside.to - right.length, insert: mark });
      else close = "";
    } else if (written !== "*" || format.type !== "emphasis") {
      continue;
    }
    changes.push({ from: format.from, to: inside.from, insert: open });
    changes.push({ from: inside.to, to: format.to, insert: close });
  }
  if (!isOn) changes.push({ from: to, insert: MARKS[type] });
  return changes;
}

/**
 * Desde el teclado, con el cursor y sin selección. Se prueba con una letra: lo que el
 * botón le haría es lo que pasa con lo que se escriba ahí. Luego la letra se quita.
 */
function toggleAtCursor(state: EditorState, type: InlineFormat): TransactionSpec | null {
  const { head } = state.selection.main;
  const typed = state.update({
    changes: { from: head, insert: "a" },
    selection: EditorSelection.range(head, head + 1),
  });
  const [line] = selectedTexts(typed.state);
  if (!line) return null;

  const { start, text, leaves, selected } = line;
  const format = formatOf(selected[0]!, type);
  const inside = leaves.filter(({ within }) => format && within.includes(format));
  const before = text.slice(inside[0]?.from, line.from);
  if (format && inside.at(-1)!.to === line.to && isReadable(before)) {
    // Al final de unas negritas sale de ellas, con el espacio que ya se escribió:
    // Ctrl+B, «hola », Ctrl+B, «mundo».
    const spaces = before.slice(before.trimEnd().length);
    const end = start + format.to - 1;
    return {
      changes: [
        { from: head - spaces.length, to: head },
        { from: end, insert: spaces },
      ],
      selection: { anchor: end },
    };
  }

  // «_hola_¦», «1¦. Café»: con algo escrito ahí, esas marcas ya no lo serían.
  if (lengthOf(typed.state.field(liveFormat).tree) > lengthOf(state.field(liveFormat).tree) + 1) {
    return null;
  }
  const spec = toggleInline(typed.state, type);
  if (!spec) return null;
  const marks = typed.state.changes(spec.changes);
  const at = marks.mapPos(head, 1);
  const erased = ChangeSet.of({ from: at, to: at + 1 }, marks.newLength);
  return {
    changes: typed.changes.compose(marks).compose(erased),
    selection: { anchor: at },
  };
}

/** Cuántos caracteres se leen, sin los espacios. Los demás son marcas. */
function lengthOf(node: Nodes): number {
  if ("value" in node) return node.value.replace(/\s/g, "").length;
  if (!("children" in node)) return 0;
  return node.children.reduce((length, child) => length + lengthOf(child), 0);
}

// ── Enlaces ──

/** Un enlace del mensaje, o el que se le puede poner a un texto. */
export interface EditableLink extends Span {
  /** Lo que se lee de él. Vacío: es una dirección sola. */
  text: string;
  /** A dónde lleva. Vacío: todavía no es un enlace. */
  url: string;
}

/** El enlace que hay en un lugar del mensaje. */
export function linkAt(state: EditorState, pos: number): EditableLink | null {
  for (const link of linksIn(state.field(liveFormat).tree)) {
    const [from, to] = link.data!.at!;
    if (pos < from || pos >= to) continue;
    const inside = insideOf(link, (start, end) => state.sliceDoc(start, end))!;
    return { from, to, text: hasOwnText(link) ? state.sliceDoc(...inside) : "", url: link.url };
  }
  return null;
}

/** El enlace de lo seleccionado: el que ya tiene, o el que se le puede poner. */
export function linkInSelection(state: EditorState): EditableLink | null {
  const [line, ...others] = selectedTexts(state);
  if (!line || others.length > 0) return null;
  const { start, text } = line;
  const current = linkAround(line);
  if (current) return linkAt(state, start + current.from);
  const { from, to } = spanFor(line, WORD);
  const link = { from: start + from, to: start + to, text: text.slice(from, to), url: "" };
  // Con otro enlace adentro, o un corchete sin cerrar, no sale.
  return writeLink(state, { ...link, url: "https://ejemplo.mx" }) ? link : null;
}

/** El enlace que abarca toda la selección. */
function linkAround({ selected }: Selected): Format | undefined {
  const link = formatOf(selected[0]!, "link");
  return selected.every(({ within }) => link && within.includes(link)) ? link : undefined;
}

/**
 * El cambio que deja un enlace con ese texto y esa dirección (de `completeAddress`).
 * `null`: con ese texto no sale.
 */
export function writeLink(
  state: EditorState,
  { from, to, text, url }: EditableLink,
): TransactionSpec | null {
  const hasLink = linksIn({ type: "paragraph", children: parse(text) }).some(hasOwnText);
  if (hasLink) return null;
  // Un paréntesis sin pareja cerraría el de la marca, y una barra, la celda de una tabla.
  const encoded = url.replace(
    /[()|]/g,
    (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  const ways = [url, encoded].flatMap((way) => {
    const address = shortAddress(way);
    const label = text.trim() || address;
    const marked = `[${label}](${way})`;
    // Una dirección sola ya es un enlace.
    return label === address ? [address, marked] : [marked];
  });
  // Se vuelve a leer el mensaje: es un enlace completo, y lo demás queda igual.
  const insert = ways.find((way) => {
    const link = linkAt(state.update({ changes: { from, to, insert: way } }).state, from);
    const isWhole = link?.from === from && link.to === from + way.length;
    return isWhole && fitsInLine(state, { from, to }, way);
  });
  if (!insert) return null;
  return {
    changes: { from, to, insert },
    selection: { anchor: from + insert.length },
    scrollIntoView: true,
    userEvent: "input.format",
  };
}

/** El cambio que deja solo el texto de un enlace. */
export function removeLink(state: EditorState, { from, to, text }: EditableLink): TransactionSpec {
  const spaces = [
    ["", ""],
    [" ", ""],
    ["", " "],
    [" ", " "],
  ] as const;
  const [before, after] =
    spaces.find(([start, end]) => fitsInLine(state, { from, to }, start + text + end)) ?? spaces[0];
  return {
    changes: [
      { from, to: from + 1, insert: before },
      { from: from + 1 + text.length, to, insert: after },
    ],
    userEvent: "input.format",
  };
}

/**
 * Si con ese texto en lugar de un enlace lo demás del renglón se lee igual. Una marca depende
 * de lo que tiene pegado: en «**Menú:**[aquí](…)», sin el corchete, el «**» ya no cierra.
 */
function fitsInLine(state: EditorState, { from, to }: Span, insert: string): boolean {
  const line = textsOf(state).find((other) => other.from <= from && to <= other.to);
  if (!line) return false;
  const [before, after] = [state.sliceDoc(line.from, from), state.sliceDoc(to, line.to)];
  const readAround = (middle: string) =>
    read(before + middle + after, { from: before.length, to: before.length + middle.length });
  return readAround(insert) === readAround(state.sliceDoc(from, to));
}

/** «ejemplo.mx» → «https://ejemplo.mx», «ana@ejemplo.mx» → «mailto:ana@ejemplo.mx». */
export function completeAddress(written: string): string | null {
  const text = written.trim();
  const scheme = missingScheme(text);
  if (scheme === null) return null;
  const url = scheme + text;
  try {
    new URL(url);
  } catch {
    return null;
  }
  return url.replace(/[\s<>]/g, encodeURIComponent);
}

/** Lo que le falta al inicio a una dirección, o `null` si no es una. */
function missingScheme(text: string): string | null {
  if (/^(?:https?:\/\/|mailto:)./i.test(text)) return "";
  const { from, to, url } = addressFrom(text, 0) ?? {};
  if (from === 0 && to === text.length && url?.startsWith("mailto:")) return "mailto:";
  // «menú» es un texto; «@mariana», una persona, y «ana@ejemplo.mx.», un correo a medias.
  const [site = ""] = text.split(/[/?#]/);
  const isSite = /^[\p{L}\p{N}].*\.[\p{L}\p{N}]/u.test(site) && !/[\s@]/.test(site);
  return isSite ? "https://" : null;
}

/** Sin «mailto:», solo si se vuelve a completar igual: «mailto:ana@ejemplo.mx?subject=Hola» no. */
export function shortAddress(url: string): string {
  const short = url.replace(/^mailto:/i, "");
  return completeAddress(short) === url ? short : url;
}

// ── Listas ──

/** Sangría; luego viñeta o número, y casilla. */
const ITEM = /^(\s*)(?:([-*]|(?:0|[1-9]\d{0,2})[.)])\s+(\[[ xX]\]\s+)?)?/;

type Item = ReturnType<typeof itemOf>;

/** Un renglón como parte de una lista. Antes de `textFrom`, donde empieza su texto, va lo demás. */
function itemOf({ number: line, from, to, text }: Line, textFrom = to) {
  // Las citas que lo envuelven. «>> Oferta <<» no es una: es puro texto.
  const quotes = /^(?:\s*>)*/.exec(text.slice(0, textFrom - from))![0].length;
  const [all, before = "", mark, box = ""] = ITEM.exec(text.slice(quotes))!;
  const number = Number.parseInt(mark ?? "", 10);
  const kind: ListFormat = Number.isNaN(number) ? "bullets" : "numbers";
  return {
    line,
    from,
    kind: mark ? kind : undefined,
    number,
    /** Dónde empieza la viñeta, la casilla y el texto. */
    indent: quotes + before.length,
    box: quotes + all.length - box.length,
    text: quotes + all.length,
  };
}

/** Los renglones con texto de la selección, sin los de un código ni los de una tabla. */
function selectedItems(state: EditorState): Item[] {
  const { from, to, empty } = state.selection.main;
  const [first, last] = [state.doc.lineAt(from), state.doc.lineAt(to)];
  // El último no cuenta si la selección termina justo donde empieza.
  const end = !empty && last.from === to ? to - 1 : last.to;
  return textsOf(state).flatMap((text) => {
    if (text.isCell || text.from < first.from || text.from > end) return [];
    const line = state.doc.lineAt(text.from);
    // «``` y esto»: una viñeta al inicio quedaría adentro del código.
    return line.from < text.codeEnd ? [] : itemOf(line, text.from);
  });
}

function toggleList(state: EditorState, kind: ListFormat): TransactionSpec | null {
  const items = selectedItems(state);
  if (items.length === 0) return null;
  const isOn = items.every((item) => item.kind === kind);
  const numbers = kind === "numbers" && !isOn ? numbersFor(state, items) : undefined;
  return {
    changes: items.map(({ line, from, indent, box, text }) => {
      if (isOn) return { from: from + indent, to: from + text };
      const mark = numbers ? `${String(numbers.get(line))}. ` : "- ";
      return { from: from + indent, to: from + box, insert: mark };
    }),
  };
}

/** El número de cada renglón: sigue la lista de arriba, y cada sangría lleva su cuenta. */
function numbersFor(state: EditorState, selected: Item[]): Map<number, number> {
  const items = new Map(selected.map((item) => [item.line, item]));
  const numbers = new Map<number, number>();
  const counts = new Map<number, number>();
  for (let n = 1; n <= selected.at(-1)!.line; n++) {
    const line = state.doc.line(n);
    if (!line.text.trim()) continue;
    const { indent, kind, number } = items.get(n) ?? itemOf(line);
    for (const other of counts.keys()) if (other > indent) counts.delete(other);
    if (items.has(n)) {
      counts.set(indent, (counts.get(indent) ?? 0) + 1);
      numbers.set(n, counts.get(indent)!);
    } else if (kind === "numbers") {
      counts.set(indent, number);
    } else {
      counts.delete(indent);
    }
  }
  return numbers;
}
