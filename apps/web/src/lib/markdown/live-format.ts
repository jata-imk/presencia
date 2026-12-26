import { StateField, type Range } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import type { Nodes, Root } from "mdast";
import { parseCreatorMarkdown } from "./creator-dialect.js";

// El formato de la caja mientras se escribe. El texto no cambia: se pinta encima,
// con el mismo parser que pinta el mensaje enviado (creator-dialect.ts), así que
// los dos siempre coinciden. Las marcas se quedan a la vista y en gris: lo gris es
// justo lo que no se va a ver en el mensaje.

/** Cómo se ve cada cosa. Lo que no está aquí se ve como texto. */
const LOOKS = {
  mark: look("text-fg-secondary"),
  strong: look("font-semibold"),
  emphasis: look("italic"),
  delete: look("line-through"),
  link: look("text-accent underline underline-offset-2"),
  inlineCode: look("rounded-sm bg-tint-plum font-mono text-[0.9em]"),
  code: look("font-mono text-[0.9em]"),
  heading: look("font-display text-[1.15em] font-semibold tracking-[-0.01em]"),
  subheading: look("font-display text-[1.05em] font-semibold tracking-[-0.01em]"),
};

/** `leading-none`: el alto lo da el renglón, que no brinca al escribir un título o un código. */
function look(className: string) {
  return Decoration.mark({ class: `leading-none ${className}` });
}

/** Un tramo del mensaje y cómo se ve. */
export interface Format {
  look: keyof typeof LOOKS;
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
  const add = (name: Format["look"], from: number, to: number) => {
    if (from < to) formats.push({ look: name, from, to });
  };

  /** Hasta dónde va lo leído: lo que se salte de ahí a lo siguiente son marcas. */
  let read = 0;
  const marks = (to: number) => {
    const skipped = text.slice(read, to);
    if (skipped.trim()) add("mark", to - skipped.trimStart().length, to);
  };

  const visit = (node: Nodes) => {
    const inside = insideOf(node, (from, to) => text.slice(from, to));
    const name = node.type === "heading" && node.depth > 2 ? "subheading" : node.type;
    if (inside && name in LOOKS) add(name as Format["look"], ...inside);
    if ("children" in node) {
      for (const child of node.children) visit(child);
    } else if (inside) {
      marks(inside[0]);
      read = inside[1];
    }
  };
  visit(tree);
  marks(text.length);
  return formats;
}

/** Para CodeMirror: el árbol del mensaje y sus tramos, al día con cada cambio. */
export const liveFormat = StateField.define<{ tree: Root; decorations: DecorationSet }>({
  create: ({ doc }) => read(doc.toString()),
  update: (value, { docChanged, newDoc }) => (docChanged ? read(newDoc.toString()) : value),
  provide: (field) => EditorView.decorations.from(field, ({ decorations }) => decorations),
});

function read(text: string): { tree: Root; decorations: DecorationSet } {
  const tree = parseCreatorMarkdown(text);
  const ranges = formatsOf(text, tree).map(({ look: name, from, to }): Range<Decoration> =>
    LOOKS[name].range(from, to),
  );
  return { tree, decorations: Decoration.set(ranges, true) };
}
