import type { Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

/** `https:`, `mailto:`… Sin esquema es una ruta de la app: `/chats/<id>`. */
const WITH_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Los enlaces a pantallas de la app llevan ids y a un visitante no le abren:
 * queda su texto. Con el parser y no con una expresión regular, porque un
 * título con corchetes o un enlace por referencia (`[x][1]`) se le escapan.
 * Lo que no es un enlace de esos queda tal cual lo escribió el asistente.
 */
export function withoutAppLinks(text: string): string {
  // GFM, como lo pinta el chat: sin él, una nota al pie parece una referencia.
  const tree = fromMarkdown(text, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
  const internalRefs = definitionsOf(tree);
  const cuts: { from: number; to: number; put: string }[] = [];

  function visit(node: Nodes): void {
    const from = node.position?.start.offset ?? 0;
    const to = node.position?.end.offset ?? 0;
    if (node.type === "definition") {
      if (!WITH_SCHEME.test(node.url)) cuts.push({ from, to, put: "" });
      return;
    }
    const internal =
      node.type === "link" || node.type === "image"
        ? !WITH_SCHEME.test(node.url)
        : (node.type === "linkReference" || node.type === "imageReference") &&
          internalRefs.has(node.identifier);
    if (internal && (node.type === "image" || node.type === "imageReference")) {
      cuts.push({ from, to, put: node.alt ?? "" });
      return;
    }
    const children = "children" in node ? node.children : [];
    if (internal) {
      // Se quita lo que envuelve al texto, y el texto se revisa también.
      const textFrom = children[0]?.position?.start.offset ?? to;
      const textTo = children.at(-1)?.position?.end.offset ?? to;
      cuts.push({ from, to: textFrom, put: "" }, { from: textTo, to, put: "" });
    }
    children.forEach(visit);
  }

  visit(tree);
  return cuts
    .sort((a, b) => b.from - a.from)
    .reduce((out, { from, to, put }) => out.slice(0, from) + put + out.slice(to), text);
}

/** Las referencias que llevan a la app. Si una se define dos veces vale la primera. */
function definitionsOf(tree: Root): Set<string> {
  const urls = new Map<string, string>();
  (function collect(node: Nodes): void {
    if (node.type === "definition" && !urls.has(node.identifier)) {
      urls.set(node.identifier, node.url);
    }
    if ("children" in node) node.children.forEach(collect);
  })(tree);
  return new Set([...urls].flatMap(([id, url]) => (WITH_SCHEME.test(url) ? [] : [id])));
}
