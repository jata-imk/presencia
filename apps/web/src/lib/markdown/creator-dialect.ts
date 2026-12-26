import type { Root, RootContent, TableRow } from "mdast";
import { attention, blockQuote, codeFenced, list } from "micromark-core-commonmark";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import type { Code, Construct, Effects, Extension, TokenizeContext } from "micromark-util-types";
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
const GREATER_THAN = 62;
const UNDERSCORE = 95;
const BACKTICK = 96;
const TILDE = 126;
const DIGITS = Array.from({ length: 10 }, (_, digit) => 48 + digit);

// Cómo empieza cada bloque. CommonMark decide con el primer carácter; aquí se
// mira más adelante en el texto (`y`: justo en ese punto).
/** Viñeta o número, un espacio y algo más. «2026.» es un año: hasta 3 cifras. */
const FIRST_ITEM = /(?:[-*]|\d{1,3}[.)])[ \t]+\S/y;
/** En una lista ya empezada vale también la viñeta que se está por llenar. */
const NEXT_ITEM = /(?:[-*]|\d{1,3}[.)])(?:[ \t\r\n]|$)/y;
/** «>:(» y «>18 años» son texto. */
const QUOTE = />[ \t]/y;
/**
 * Sola o con un lenguaje (los que sabe nombrar CodeBlock), y con su cierre más
 * abajo. Sin él, «~~~ OFERTA ~~~» volvía código todo lo que seguía.
 */
const CODE = /(([`~])\2{2,})[ \t]*[\w+#.-]*[ \t]*\r?\n(?:.*\r?\n)*?[ \t>]*\1\2*[ \t]*(?:\r?\n|$)/y;

// Topes: un texto que se anida sin fin deja al parser sin pila, y el chat con
// ese mensaje ya no abre. Pasados estos, las marcas son texto.
/** La columna más lejana donde empieza una lista o una cita: «- - - -», «> > >». */
const MAX_NESTING_COLUMN = 80;
/** Los caracteres de marcas abiertas a la vez en un párrafo: «*a *a *a … a* a* a*». */
const MAX_OPEN_MARKS = 100;

// En micromark un carácter es su código UTF-16; el fin de línea y el tabulador
// son negativos, y `null` es el fin del texto. Un emoji llega como dos mitades
// que no son letra ni espacio.
const isAlphanumeric = (code: Code) =>
  code !== null && code > 0 && /[\p{L}\p{N}]/u.test(String.fromCharCode(code));
const isBlank = (code: Code) => code === null || code < 0 || /\s/.test(String.fromCharCode(code));
/** Pegada a «@_mariana_», «ejemplo.mx/_a_» o «¯\_», una marca sola no abre. */
const isAddress = (code: Code) =>
  code !== null && code > 0 && "@/#.=&\\".includes(String.fromCharCode(code));

/**
 * Las marcas cuentan en los bordes de una palabra, como en WhatsApp: abren
 * después de un espacio, un signo o un emoji, y cierran antes de uno. Así
 * «10*20*30», «5~10» y «m**rte» se quedan como están, y «*¡Oferta!*🎉» no.
 */
function onlyAtWordEdges(base: Construct): Construct {
  const openMarks = new WeakMap<TokenizeContext, number>();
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
          const size = token.end.offset - token.start.offset;
          const open = openMarks.get(this) ?? 0;
          // De cuatro para arriba es adorno: «****OFERTA****».
          const isMark = size <= 3;
          // `__` cuenta como una sola: es común en los usuarios de redes.
          const alone = size === 1 || marker === UNDERSCORE;
          token._open =
            isMark &&
            open < MAX_OPEN_MARKS &&
            !isBlank(code) &&
            !isAlphanumeric(previous) &&
            !(alone && isAddress(previous));
          token._close = isMark && open > 0 && !isBlank(previous) && !isAlphanumeric(code);
          if (token._close) openMarks.set(this, Math.max(0, open - size));
          else if (token._open) openMarks.set(this, open + size);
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

/** Las reglas que cambian. `source` es el mensaje que se está leyendo. */
function syntax(source: () => string): Extension {
  const startsWith = (context: TokenizeContext, pattern: RegExp) => {
    pattern.lastIndex = context.now().offset;
    return pattern.test(source());
  };

  const creatorList: Construct = {
    ...list,
    name: "creatorList",
    tokenize(effects, ok, nok) {
      const item = this.containerState?.type ? NEXT_ITEM : FIRST_ITEM;
      if (this.now().column > MAX_NESTING_COLUMN || !startsWith(this, item)) return nok;
      // Aquí un párrafo termina en su renglón: cualquier número puede seguirle,
      // no solo el 1 («1. Uno / su detalle / 2. Dos»).
      const context = Object.create(this) as TokenizeContext;
      context.interrupt = false;
      return list.tokenize.call(context, effects, ok, nok);
    },
    continuation: continuationOf(list, () => creatorList),
  };

  const creatorQuote: Construct = {
    ...blockQuote,
    name: "creatorQuote",
    tokenize(effects, ok, nok) {
      if (this.now().column > MAX_NESTING_COLUMN) return nok;
      if (!this.containerState?.open && !startsWith(this, QUOTE)) return nok;
      return blockQuote.tokenize.call(this, effects, ok, nok);
    },
    continuation: continuationOf(blockQuote, () => creatorQuote),
  };

  const creatorCode: Construct = {
    ...codeFenced,
    name: "creatorCode",
    tokenize(effects, ok, nok) {
      return startsWith(this, CODE) ? codeFenced.tokenize.call(this, effects, ok, nok) : nok;
    },
  };

  return {
    text: {
      [STAR]: onlyAtWordEdges(attention),
      [UNDERSCORE]: onlyAtWordEdges(attention),
      [TILDE]: onlyAtWordEdges(gfmStrikethrough().text![TILDE] as Construct),
    },
    // `null`: para cualquier carácter.
    flow: { null: noLazyLines, [BACKTICK]: creatorCode, [TILDE]: creatorCode },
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
        "codeFenced",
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
}

/** El plugin de remark: va después de `remark-gfm` (ver CREATOR_PLUGINS). */
export function creatorDialect(this: Processor) {
  let source = "";
  const parse = this.parser!;
  this.parser = (text, file) => parse((source = text), file);
  const data = this.data() as { micromarkExtensions?: Extension[] };
  (data.micromarkExtensions ??= []).push(syntax(() => source));

  const written = (node: { position?: RootContent["position"] }) =>
    source.slice(node.position?.start.offset, node.position?.end.offset);

  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      if (!parent || index === undefined) return;
      switch (node.type) {
        case "emphasis":
          // «*así*» son negritas, como en WhatsApp. Junto con «**» sigue
          // siendo cursiva: «**una *dos* tres**», «*una **dos** tres*».
          if (
            written(node).startsWith("*") &&
            parent.type !== "strong" &&
            !node.children.some((child) => child.type === "strong")
          ) {
            parent.children[index] = { ...node, type: "strong" };
            return index;
          }
          return;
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
        case "link": {
          // Va a un sitio o a un correo. «[precio](pendiente)», «[llama](tel:999)»
          // y «[](url)», que sin texto no se vería, se quedan como se escribieron.
          const [label] = node.children;
          if (!label || !/^(?:https?|mailto):/i.test(node.url)) {
            parent.children[index] = { type: "text", value: written(node) };
            return;
          }
          // GFM deja fuera el «_» final de una dirección suelta, y el enlace a
          // «instagram.com/mariana_» abría el perfil de otra persona.
          const next = parent.children[index + 1];
          if (label.type !== "text" || next?.type !== "text" || written(node).startsWith("["))
            return;
          const tail = /^_*/.exec(next.value)![0];
          node.url += tail;
          label.value += tail;
          next.value = next.value.slice(tail.length);
          return;
        }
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
        case "inlineCode":
          // «```hola / cosas```»: en WhatsApp, varios renglones.
          if (node.value.includes("\n")) {
            node.data = { hChildren: [{ type: "text", value: node.value.trim() }] };
          }
          return;
        case "code":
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
