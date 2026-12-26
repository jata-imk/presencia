import {
  EditorSelection,
  EditorState,
  StateField,
  type Range,
  type TransactionSpec,
} from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";
import type { Link, Nodes, PhrasingContent, Root } from "mdast";
import { parseCreatorMarkdown } from "./creator-dialect.js";

// El formato de la caja mientras se escribe. El texto no cambia: se pinta encima,
// con el mismo parser que pinta el mensaje enviado (creator-dialect.ts), así que
// los dos siempre coinciden. Las marcas se quedan a la vista y en gris: lo gris es
// justo lo que no se va a ver en el mensaje.
//
// Menos las de «[menú](https://…)», que taparían la frase. De un enlace se ve su texto,
// como una sola pieza; a dónde lleva sale en su tarjeta (components/chat/LinkCard.tsx).

/** Cómo se ve cada cosa. Lo que no está aquí se ve como texto. */
const LOOKS = {
  mark: "text-fg-secondary",
  strong: "font-semibold",
  emphasis: "italic",
  delete: "line-through",
  link: "text-accent underline underline-offset-2",
  inlineCode: "rounded-sm bg-tint-plum font-mono text-[0.9em]",
  code: "font-mono text-[0.9em]",
  heading: "font-display text-[1.15em] font-semibold tracking-[-0.01em]",
  subheading: "font-display text-[1.05em] font-semibold tracking-[-0.01em]",
};
type Look = keyof typeof LOOKS;

/** `leading-none`: el alto lo da el renglón, que no brinca al escribir un título o un código. */
const classFor = (look: Look) => `leading-none ${LOOKS[look]}`;

/** Con esto se sabe que algo de la caja es un enlace: el mouse encima saca su tarjeta. */
export const LINK_ATTRIBUTE = "data-link";

const DECORATIONS = new Map(
  (Object.keys(LOOKS) as Look[]).map((look) => [
    look,
    Decoration.mark({
      class: classFor(look),
      attributes: look === "link" ? { [LINK_ATTRIBUTE]: "" } : undefined,
      // Unas negritas que empiezan o terminan en un enlace también lo envuelven.
      inclusive: true,
    }),
  ]),
);

/** Un tramo del mensaje y cómo se ve. */
export interface Format {
  look: Look;
  from: number;
  to: number;
}

/** De dónde a dónde va lo de adentro de un nodo, sin sus marcas. `slice` lee el mensaje. */
export function insideOf(
  node: Nodes,
  slice: (from: number, to: number) => string,
): [from: number, to: number] | undefined {
  const at = node.data?.at;
  if (!at) return;
  const [from, to] = at;
  if (node.type === "inlineCode" || node.type === "code") {
    const written = slice(from, to);
    const [open] = /^`+/.exec(written)!;
    const lang = "lang" in node && node.lang ? written.indexOf(node.lang) + node.lang.length : 0;
    return [from + Math.max(open.length, lang), to - /`+$/.exec(written)![0].length];
  }
  if (!("children" in node)) return at;
  const [first, last] = [node.children[0], node.children.at(-1)];
  return [first?.data?.at?.[0] ?? from, last?.data?.at?.[1] ?? to];
}

/** Todos los tramos con formato de un mensaje. */
export function formatsOf(text: string, tree: Root = parseCreatorMarkdown(text)): Format[] {
  const formats: Format[] = [];
  const add = (look: Look, from: number, to: number) => {
    if (from < to) formats.push({ look, from, to });
  };

  /** Hasta dónde va lo leído: lo que se salte de ahí a lo siguiente son marcas. */
  let read = 0;
  const readUntil = (to: number) => {
    const skipped = text.slice(read, to);
    if (skipped.trim()) add("mark", to - skipped.trimStart().length, to);
    read = to;
  };

  const visit = (node: Nodes) => {
    const inside = insideOf(node, (from, to) => text.slice(from, to));
    const name = node.type === "heading" && node.depth > 2 ? "subheading" : node.type;
    if (inside && name in LOOKS) add(name as Look, ...inside);
    if ("children" in node) {
      // Las marcas de un enlace van aparte de las de afuera: se van con él.
      if (node.type === "link") readUntil(node.data!.at![0]);
      for (const child of node.children) visit(child);
      if (node.type === "link") readUntil(node.data!.at![1]);
    } else if (inside) {
      readUntil(inside[0]);
      read = inside[1];
    }
  };
  visit(tree);
  readUntil(text.length);
  return formats;
}

/** Los enlaces de un mensaje: con su propio texto, y direcciones solas. */
export function linksIn(node: Nodes): Link[] {
  if (node.type === "link") return [node];
  return "children" in node ? (node.children as Nodes[]).flatMap((child) => linksIn(child)) : [];
}

/** «[menú](https://…)», y no una dirección sola. */
export const hasOwnText = ({ data, children }: Link) => data!.at![0] < children[0]!.data!.at![0];

/** Un enlace con su propio texto, como se va a leer. */
class LinkPiece extends WidgetType {
  constructor(
    private readonly link: Link,
    /** Como se escribió. */
    private readonly source: string,
  ) {
    super();
  }

  override eq(other: LinkPiece) {
    return other.source === this.source;
  }

  override toDOM() {
    const dom = draw(this.link) as HTMLElement;
    dom.classList.add("cursor-pointer");
    dom.setAttribute(LINK_ATTRIBUTE, "");
    dom.setAttribute("role", "link");
    return dom;
  }

  /** Un clic pone el cursor antes o después, como en cualquier letra. */
  override ignoreEvent() {
    return false;
  }
}

function draw(node: PhrasingContent): HTMLElement | string {
  if (node.type === "text") return node.value;
  const dom = document.createElement("span");
  dom.className = node.type in LOOKS ? classFor(node.type as Look) : "";
  if ("children" in node) dom.append(...node.children.map(draw));
  else if ("value" in node) dom.append(node.value);
  return dom;
}

/**
 * Un doble clic selecciona la pieza completa. CodeMirror 6.44 la parte: a una selección sin
 * dirección no le corrige las orillas (`skipAtomsForSelection`).
 */
const selectWhole = EditorState.transactionFilter.of((tr) => {
  const { from, to, undirectional } = tr.newSelection.main;
  if (!undirectional || !tr.isUserEvent("select.pointer")) return tr;
  let [start, end] = [from, to];
  linkPieces(tr.startState).between(from, to, (pieceStart, pieceEnd) => {
    if (pieceEnd <= from || pieceStart >= to) return;
    [start, end] = [Math.min(start, pieceStart), Math.max(end, pieceEnd)];
  });
  const isWhole = start === from && end === to;
  return isWhole ? tr : [tr, { selection: EditorSelection.undirectionalRange(start, end) }];
});

/**
 * Borrar una letra o una palabra se llevaría la pieza completa, con una dirección que no se
 * está viendo. Primero la selecciona, y otra vez la misma tecla la borra.
 */
const selectBeforeDeleting = EditorState.transactionFilter.of((tr) => {
  const { startState } = tr;
  const { empty, head } = startState.selection.main;
  if (!empty || !tr.isUserEvent("delete")) return tr;
  let instead: TransactionSpec | undefined;
  tr.changes.iterChangedRanges((from, to) => {
    linkPieces(startState).between(from, to, (start, end) => {
      // Desde el cursor, hacia atrás o hacia adelante: las orillas de la pieza, y hasta dónde borra.
      const [near, far, last] = head === to ? [end, start, from] : [start, end, to];
      const between = { from: Math.min(near, head), to: Math.max(near, head) };
      const text = startState.sliceDoc(between.from, between.to);
      // Si sigue más allá, o hay palabras antes de llegar a ella, se está borrando el renglón.
      if (far !== last || /[\p{L}\p{N}]/u.test(text)) return;
      // En «(ve el [menú](…))», Ctrl+Retroceso se lleva los dos paréntesis juntos.
      instead = text.trim() ? { changes: between } : { selection: { anchor: near, head: far } };
    });
  });
  return instead ? { ...instead, scrollIntoView: true } : tr;
});

interface LiveFormat {
  tree: Root;
  decorations: DecorationSet;
  /** Los enlaces con su propio texto, cada uno en una pieza. */
  pieces: DecorationSet;
}

/** Para CodeMirror: el árbol del mensaje y cómo se pinta, al día con cada cambio. */
export const liveFormat = StateField.define<LiveFormat>({
  create: ({ doc }) => read(doc.toString()),
  update: (value, { docChanged, newDoc }) => (docChanged ? read(newDoc.toString()) : value),
  provide: (field) => [
    // Antes que lo demás: así unas negritas envuelven al enlace que traen adentro.
    EditorView.decorations.compute([field, "selection"], linkPieces),
    EditorView.atomicRanges.of(({ state }) => linkPieces(state)),
    selectWhole,
    selectBeforeDeleting,
    EditorView.decorations.from(field, ({ decorations }) => decorations),
  ],
});

function read(text: string): LiveFormat {
  const tree = parseCreatorMarkdown(text);
  const decorations = formatsOf(text, tree).map(({ look, from, to }): Range<Decoration> =>
    DECORATIONS.get(look)!.range(from, to),
  );
  const pieces = linksIn(tree)
    .filter(hasOwnText)
    .map((link): Range<Decoration> => {
      const [from, to] = link.data!.at!;
      const widget = new LinkPiece(link, text.slice(from, to));
      return Decoration.replace({ widget }).range(from, to);
    });
  return { tree, decorations: Decoration.set(decorations, true), pieces: Decoration.set(pieces) };
}

/**
 * Los enlaces que se ven en una pieza. Uno que se está escribiendo alrededor del cursor
 * se queda a la vista hasta que el cursor sale: no hay dónde poner el cursor en una pieza.
 */
export function linkPieces(state: EditorState): DecorationSet {
  const { from, to, anchor, head } = state.selection.main;
  return state.field(liveFormat).pieces.update({
    filterFrom: from,
    filterTo: to,
    filter: (start, end) => [anchor, head].every((pos) => pos <= start || pos >= end),
  });
}
