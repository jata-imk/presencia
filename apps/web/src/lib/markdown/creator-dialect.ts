import type { Root, RootContent, TableRow } from "mdast";
import { attention, blockQuote, list } from "micromark-core-commonmark";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import type { Code, Construct, Effects, Extension, State } from "micromark-util-types";
import remarkGfm from "remark-gfm";
import type { Processor } from "unified";
import { SKIP, visit } from "unist-util-visit";

// El markdown de lo que escribe el creator.
//
// Una respuesta del asistente se escribe en markdown a propósito. Un mensaje
// del creator no: es texto de chat que a veces trae marcas. Con las reglas de
// CommonMark tal cual, «*Oferta*» (negritas de WhatsApp) salía en cursiva,
// «10*20*30» perdía los asteriscos, «2026. Un gran año» era una lista y los
// saltos de línea simples se perdían.
//
// La regla: nada de lo que escribió desaparece, salvo las marcas que sí dieron
// formato. Lo que no es claramente una marca se queda como texto.
//
// Va sobre el mismo parser de las respuestas (micromark, el de react-markdown):
// una extensión que cambia las reglas que estorban, y un ajuste del árbol al
// final. Los casos, con su porqué, están en creator-dialect.spec.ts y en el
// addendum de ADR-006.

const STAR = 42;
const DASH = 45;
const DOT = 46;
const PAREN = 41;
const GREATER_THAN = 62;
const UNDERSCORE = 95;
const TILDE = 126;
const DIGITS = Array.from({ length: 10 }, (_, digit) => 48 + digit);

/** «2026.» al inicio de un renglón es un año, no el número de una lista. */
const MAX_LIST_DIGITS = 3;

/**
 * Hasta qué columna puede empezar una lista o una cita: así no se anidan sin
 * fin. Un renglón de miles de «- - - -» o «> > > >» dejaba al parser sin pila,
 * y el chat con ese mensaje ya no abría.
 */
const MAX_NESTING_COLUMN = 80;

// En micromark un carácter es su código UTF-16; el fin de línea y el tabulador
// son negativos, y `null` es el fin del texto.
const isDigit = (code: Code) => code !== null && code >= 48 && code <= 57;
const isSpace = (code: Code) => code === 32 || code === -2 || code === -1;
const isLineEnd = (code: Code) => code === null || code < -2;
const isAlphanumeric = (code: Code) =>
  code !== null && code > 0 && /[\p{L}\p{N}]/u.test(String.fromCharCode(code));
/** Va pegada a lo anterior: «10*20», «@_mariana_», «ejemplo.mx/_a_», «¯\_». */
const isGlued = (code: Code) =>
  isAlphanumeric(code) ||
  (code !== null && code > 0 && "@/#.=&\\".includes(String.fromCharCode(code)));

/**
 * `*así*`, `_así_` y `~así~` solo cuentan en los bordes de una palabra. La
 * marca doble (`**`, `~~`) sí vale a media palabra, porque nadie la escribe sin
 * querer; `__` no: es común en los usuarios de redes.
 */
function onlyAtWordEdges(base: Construct): Construct {
  return {
    ...base,
    name: `creator-${String(base.name)}`,
    tokenize(effects, ok, nok) {
      const { previous } = this;
      let marker: Code = null;
      const start = base.tokenize.call(
        this,
        effects,
        (code) => {
          const token = this.events.at(-1)![1];
          const single = token.end.offset - token.start.offset === 1;
          if (single || marker === UNDERSCORE) {
            token._open &&= !isGlued(previous);
            token._close &&= !isAlphanumeric(code);
          }
          return ok(code);
        },
        nok,
      );
      return (code) => {
        marker = code;
        return start(code);
      };
    },
  };
}

/**
 * Lo que abre un renglón de lista: viñeta o número, un espacio y algo más. Un
 * «-» o un «1.» solos son texto, menos en una lista ya empezada: ahí es la
 * viñeta que se está por llenar.
 */
function listPrefix({ started }: { started: boolean }): Construct {
  return {
    partial: true,
    tokenize(effects, ok, nok) {
      let digits = 0;
      return start;

      function start(code: Code): State | undefined {
        effects.enter("data");
        if (isDigit(code)) return number(code);
        effects.consume(code);
        return afterMarker;
      }
      function number(code: Code): State | undefined {
        if (isDigit(code) && digits < MAX_LIST_DIGITS) {
          digits++;
          effects.consume(code);
          return number;
        }
        if (code !== DOT && code !== PAREN) return finish(nok, code);
        effects.consume(code);
        return afterMarker;
      }
      function afterMarker(code: Code): State | undefined {
        if (!isSpace(code)) return finish(started && isLineEnd(code) ? ok : nok, code);
        effects.consume(code);
        return beforeText;
      }
      function beforeText(code: Code): State | undefined {
        if (!isSpace(code)) return finish(started || !isLineEnd(code) ? ok : nok, code);
        effects.consume(code);
        return beforeText;
      }
      function finish(next: State, code: Code): State | undefined {
        effects.exit("data");
        return next(code);
      }
    },
  };
}
const FIRST_ITEM = listPrefix({ started: false });
const NEXT_ITEM = listPrefix({ started: true });

/** Una cita lleva espacio después del «>»: «>:(» y «>18 años» son texto. */
const QUOTE_PREFIX: Construct = {
  partial: true,
  tokenize(effects, ok, nok) {
    return (code) => {
      effects.enter("data");
      effects.consume(code);
      return (next) => {
        effects.exit("data");
        return isSpace(next) ? ok(next) : nok(next);
      };
    };
  },
};

/**
 * La continuación de `base` (el segundo renglón de una lista o cita) se busca a
 * sí misma por referencia, y `base` está apagado: aquí encuentra la nuestra.
 */
function continuationOf(base: Construct, own: () => Construct): Construct {
  return {
    tokenize(effects, ok, nok) {
      const swapped: Effects = {
        ...effects,
        attempt: (construct, yes, no) =>
          effects.attempt(construct === base ? own() : construct, yes, no),
      };
      return base.continuation!.tokenize.call(this, swapped, ok, nok);
    },
  };
}

const creatorList: Construct = {
  ...list,
  name: "creatorList",
  tokenize(effects, ok, nok) {
    if (this.now().column > MAX_NESTING_COLUMN) return nok;
    const prefix = this.containerState?.type ? NEXT_ITEM : FIRST_ITEM;
    return effects.check(prefix, list.tokenize.call(this, effects, ok, nok), nok);
  },
  continuation: continuationOf(list, () => creatorList),
};

const creatorQuote: Construct = {
  ...blockQuote,
  name: "creatorQuote",
  tokenize(effects, ok, nok) {
    if (this.now().column > MAX_NESTING_COLUMN) return nok;
    const start = blockQuote.tokenize.call(this, effects, ok, nok);
    return this.containerState?.open ? start : effects.check(QUOTE_PREFIX, start, nok);
  },
  continuation: continuationOf(blockQuote, () => creatorQuote),
};

/**
 * Un renglón normal después de una lista o una cita sale de ella. CommonMark lo
 * mete en la última viñeta ("lazy continuation"), y en un chat eso es lo más
 * común: «- uno / - dos / Hazlos cortos».
 */
const noLazyLines: Construct = {
  name: "creatorNoLazyLines",
  tokenize(_effects, ok, nok) {
    return (code) => (this.interrupt && this.parser.lazy[this.now().line] ? ok(code) : nok(code));
  },
};

const SYNTAX: Extension = {
  text: {
    [STAR]: onlyAtWordEdges(attention),
    [UNDERSCORE]: onlyAtWordEdges(attention),
    [TILDE]: onlyAtWordEdges(gfmStrikethrough().text![TILDE] as Construct),
  },
  // `null`: para cualquier carácter.
  flow: { null: noLazyLines },
  // Sin «+»: «+ info en el link» no es una viñeta.
  document: {
    [GREATER_THAN]: creatorQuote,
    ...Object.fromEntries([STAR, DASH, ...DIGITS].map((code) => [code, creatorList])),
  },
  disable: {
    null: [
      // Las de arriba reemplazan a estas.
      "attention",
      "strikethrough",
      "list",
      "blockQuote",
      // Un renglón seguido de «---» es ese renglón y una línea, no un título.
      "setextUnderline",
      // Cuatro espacios al inicio son sangría, no código.
      "codeIndented",
      // El HTML, los «&copy;» y las diagonales se ven como se escribieron.
      "htmlFlow",
      "htmlText",
      "characterReference",
      "characterEscape",
      "hardBreakEscape",
      // «[precio]: $50» y «[^1]» desaparecían del mensaje.
      "definition",
      "gfmFootnoteDefinition",
      "gfmFootnoteCall",
      "gfmPotentialFootnoteCall",
      // «![](url)» cargaría una imagen de fuera.
      "labelStartImage",
    ],
  },
};

/** El plugin de remark: va después de `remark-gfm` (ver CREATOR_PLUGINS). */
export function creatorDialect(this: Processor) {
  const data = this.data() as { micromarkExtensions?: Extension[] };
  (data.micromarkExtensions ??= []).push(SYNTAX);

  return (tree: Root, file: { toString(): string }) => {
    const source = String(file);
    const written = (node: { position?: RootContent["position"] }) =>
      source.slice(node.position?.start.offset, node.position?.end.offset);

    visit(tree, (node, index, parent) => {
      if (!parent || index === undefined) return;
      switch (node.type) {
        case "emphasis": {
          // «*así*» son negritas, como en WhatsApp. Junto con «**» sigue
          // siendo cursiva: «***todo***», «**una *dos* tres**».
          const only = node.children.length === 1 ? node.children[0] : undefined;
          if (
            written(node).startsWith("*") &&
            parent.type !== "strong" &&
            only?.type !== "strong"
          ) {
            parent.children[index] = { ...node, type: "strong" };
            return index;
          }
          return;
        }
        case "break":
          parent.children[index] = { type: "text", value: "\n" };
          return;
        case "heading":
          // Un «#» solo.
          if (node.children.length > 0) return;
          parent.children[index] = {
            type: "paragraph",
            children: [{ type: "text", value: written(node) }],
          };
          return;
        case "link":
          // «[](url)»: un enlace sin texto no se vería.
          if (node.children.length > 0) return;
          parent.children[index] = { type: "text", value: written(node) };
          return;
        case "list":
          node.children.forEach((item, position) => {
            // Cada renglón en su propio párrafo: ahí se respetan los saltos.
            item.spread = true;
            if (!node.ordered) return;
            // El número que escribió, aunque se salte alguno: 1, 2, 5.
            const value = Number.parseInt(written(item), 10);
            if (value !== (node.start ?? 1) + position) {
              item.data = { ...item.data, hProperties: { value: String(value) } };
            }
          });
          return;
        case "table": {
          // GFM hace fila a cualquier renglón pegado a la tabla.
          const end = node.children.findIndex((row, i) => i > 0 && !written(row).includes("|"));
          if (end !== -1) {
            parent.children.splice(index + 1, 0, {
              type: "paragraph",
              children: node.children
                .splice(end)
                .flatMap((row, i) => outsideTable(row, i, written)),
            });
          }
          // Y tira las celdas que sobran respecto al encabezado.
          const columns = Math.max(...node.children.map((row) => row.children.length));
          node.align = Array.from({ length: columns }, (_, i) => node.align?.[i] ?? null);
          return;
        }
        case "code":
        case "inlineCode":
          return SKIP;
      }
    });
  };
}

/** El texto de una fila que en realidad es el renglón de después de la tabla. */
function outsideTable(row: TableRow, index: number, written: (row: TableRow) => string) {
  const source = written(row);
  const cell = source.includes("|") ? undefined : row.children[0];
  const text = cell?.children ?? [{ type: "text" as const, value: source }];
  return index === 0 ? text : [{ type: "text" as const, value: "\n" }, ...text];
}

/** Cómo se lee un mensaje del creator. */
export const CREATOR_PLUGINS = [remarkGfm, creatorDialect];
