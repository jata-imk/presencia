import type { ListItem, Nodes, Parents } from "mdast";
import { describe, expect, it } from "vitest";
import { parseCreatorMarkdown } from "./creator-dialect.js";

// La regla del dialecto en una sola prueba, de ida y vuelta: el árbol, escrito
// otra vez con sus marcas, es el mensaje. Cada nodo se vuelve un patrón (unas
// negritas son lo de adentro entre `*`, `**` o `__`) y el mensaje completo tiene
// que calzar. Si algo se pierde, se agrega o cambia de orden, no calza.

/** Espacios de un renglón: los de las orillas no se ven, así que no cuentan. */
const SP = "[^\\S\\n]*";
/** Entre un bloque y otro: un salto, y los renglones vacíos que haya. */
const GAP = `\n(?:${SP}\n)*`;
/** Un salto adentro de un código: aparte, porque en una cita puede no llevar su «>». */
const CODE_BREAK = "\0";

const literal = (text: string) =>
  text.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&").replaceAll("\n", `${SP}\n`);

function patternOf(message: string): RegExp {
  let groups = 0;
  /** Lo de adentro, entre dos marcas iguales. */
  const between = (mark: string, inside: string) => {
    const group = `m${String(++groups)}`;
    return `(?<${group}>${mark})${inside}\\k<${group}>`;
  };
  const inline = (node: Parents) => node.children.map(pattern).join("");
  const blocks = (node: Parents) =>
    node.children
      .map((child, i, all) => {
        if (i === 0) return pattern(child);
        // Un código puede ir en el mismo renglón que el texto de junto.
        const isGlued = [child.type, all[i - 1]!.type].includes("code");
        return `${isGlued ? `(?:${GAP})?` : GAP}${pattern(child)}`;
      })
      .join("");

  function item(node: ListItem, mark: string): string {
    const box = node.checked === null ? "" : `[^\\S\\n]+\\[${node.checked ? "[xX]" : " "}\\]`;
    const body = blocks(node).replaceAll("\n", `\n${SP}`);
    // Una viñeta vacía puede traer lo suyo abajo.
    return `${SP}${mark}${box}${body ? `(?:[^\\S\\n]+|${SP}${GAP})${body}` : SP}`;
  }

  function pattern(node: Nodes): string {
    switch (node.type) {
      case "text":
        return literal(node.value);
      case "strong":
        return between("\\*\\*?|__", inline(node));
      case "emphasis":
        return between("\\*|_", inline(node));
      case "delete":
        return between("~~?", inline(node));
      case "inlineCode":
        return between("`+", `\\s*${literal(node.value.trim())}\\s*`);
      case "link": {
        const label = inline(node);
        const isBare = [label, `http:\\/\\/${label}`, `mailto:${label}`].includes(
          literal(node.url),
        );
        return `(?:${isBare ? `(?:${label})|` : ""}\\[${label}\\]\\(${literal(node.url)}\\))`;
      }
      case "paragraph":
        return `${SP}${inline(node)}${SP}`;
      case "heading":
        return `${SP}#{${String(node.depth)}}[^\\S\\n]+${inline(node)}${SP}`;
      case "thematicBreak":
        return `${SP}([-*_])(?:${SP}[-*_]){2,}${SP}`;
      case "code": {
        const lines = node.value.split("\n").map((line) => SP + literal(line));
        const edge = `(?:${SP}${node.lang ? literal(node.lang) + SP : ""}${CODE_BREAK})?`;
        const inside = `${edge}${lines.join(CODE_BREAK)}(?:${SP}${CODE_BREAK})?${SP}`;
        return `${SP}${between("`{3,}", inside)}\`*${SP}`;
      }
      case "blockquote": {
        const start = `${SP}>${SP}`;
        const inside = blocks(node)
          .replaceAll("\n", `\n${start}`)
          .replaceAll(CODE_BREAK, `${CODE_BREAK}(?:${start})?`);
        return `${start}${inside}(?:\n${start})*`;
      }
      case "list": {
        let number = (node.start ?? 1) - 1;
        const items = node.children.map((child) => {
          number = Number(child.data?.hProperties?.value ?? number + 1);
          return item(child, node.ordered ? `${String(number)}[.)]` : "[-*]");
        });
        return items.join(GAP);
      }
      case "table": {
        const [header, ...rows] = node.children.map((row) => {
          const cells = row.children.map((cell) => SP + inline(cell).replaceAll("\\|", "\\\\\\|"));
          return `${SP}\\|?${cells.join(`${SP}\\|`)}${SP}\\|?${SP}`;
        });
        return [header, "[-:|\\s]+?", ...rows].join("\n");
      }
      default:
        throw new Error(`El dialecto no da «${node.type}»`);
    }
  }
  const tree = blocks(parseCreatorMarkdown(message)).replaceAll(CODE_BREAK, "\n");
  return new RegExp(`^(?:${SP}\n)*${tree}\\s*$`);
}

const WORDS = ["hola", "Té", "año", "50", "a", "$35", "🎉", "❤️", "1️⃣", "cafe\u0301"];
const MARKS = "* * _ _ ~ ** __ ~~ *** ___ **** ` `` ```".split(" ");
const SIGNS = [..."¡!¿?.,:;…()[]{}\"'“”«»-–—+=/\\|<>^#%&@$°•", ..."          "];
const ADDRESSES = [
  "https://a.mx",
  "https://a.mx/b_",
  "http://a.b.mx/c_d?e=f_g",
  "https://a.mx/?b[]=1|2",
  "https://a.mx/1–2",
  "www.a.mx/x_",
  "@mariana_",
  "@_ana_",
  "ana@x.mx",
  "_x@y.mx",
  "a.mx/_b_",
  "[a](https://b.mx)",
  "[*a*](https://b.mx/_c_)",
  "[a](b)",
  "![a](https://b.mx/c.png)",
];
const LINES = [
  ..."- |* |+ |1. |2. |7) |01. |2026. |> |>|>> |# |### |#|- [ ] |- [x] |- # |> - |-|1.".split("|"),
  ..."---|***|```|```js|~~~".split("|").map((line) => `${line}\n`),
  ...["  ", "    ", "\t", "  - ", "    - ", "   1. ", "  ```\n", "```\n```\n", "", "\n", "\n\n"],
  ...["```hola ", "```a", "```a\nb```"],
  "| a | b |\n|---|---|\n| 1 | 2 |",
  "|",
  "|-|\n",
].map((line) => `\n${line}`);
/** Y lo que abre o sigue a media línea. */
const INSIDE = ["```\n", "\n```", "```\na | b\n```", " | ", " | "];

describe("de ida y vuelta: lo que se ve, más las marcas que dieron formato, es el mensaje", () => {
  it.each([
    ["las marcas", [WORDS, MARKS, SIGNS]],
    ["con direcciones", [WORDS, MARKS, SIGNS, ADDRESSES, ADDRESSES]],
    ["con renglones", [WORDS, MARKS, SIGNS, ADDRESSES, LINES, LINES, INSIDE]],
  ])("%s", (_name, pools) => {
    // Siempre los mismos textos: un fallo se repite.
    let seed = 7;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    const pick = <T>(from: T[]) => from[random(from.length)]!;
    for (let n = 0; n < 5000; n++) {
      const message = Array.from({ length: 2 + random(12) }, () => pick(pick(pools))).join("");
      expect(message).toMatch(patternOf(message));
    }
  });
});
