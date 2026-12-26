import type { InlineCode, Link, PhrasingContent, Strong } from "mdast";
import { addressesIn } from "./addresses.js";

// Lo que va adentro de un párrafo del creator: negritas, cursivas, tachado,
// código y enlaces. Todo es texto hasta que se demuestre lo contrario (ver
// creator-dialect.ts).

/** Marcas que esperan su cierre a la vez. Pasadas estas, las más viejas son texto. */
const MAX_OPEN_MARKS = 50;

/** Letras y números, con sus acentos. */
const LETTER = /[\p{L}\p{N}\p{Mn}\p{Mc}]/u;
/** El último es el cuadro de «1️⃣». */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u20e3/u;

/**
 * Una marca abre pegada al inicio de algo. Pegada a una letra está a media
 * palabra («10*20*30»), y con el mismo signo de los dos lados es un dibujo («-_-»).
 */
function canOpen(before: string, after: string): boolean {
  if (before === after || before === "\\" || LETTER.test(before)) return false;
  // «*️⃣» es un emoji que por dentro lleva un asterisco.
  if (/\p{M}/u.test(after)) return false;
  // Lo que solo va al inicio: una letra, un emoji, «¡», «$», «#», «@».
  if (LETTER.test(after) || EMOJI.test(after) || /[¡¿#@\p{Sc}]/u.test(after)) return true;
  // Con otro signo hace falta un borde antes: «*-50%*» sí, «:_(» no.
  return (
    /[^\s\p{Pe}\p{Pf},:;/\\|]/u.test(after) &&
    (EMOJI.test(before) || /[\s\p{Ps}\p{Pi}¡¿"'/|–—-]/u.test(before))
  );
}

/** Y cierra pegada al final: lo mismo, del otro lado. */
function canClose(before: string, after: string): boolean {
  if (before === after || LETTER.test(after)) return false;
  if (LETTER.test(before) || EMOJI.test(before)) return true;
  return (
    /[^\s\p{Ps}\p{Pi}¡¿/\\|]/u.test(before) &&
    (EMOJI.test(after) || /[\s\p{Pe}\p{Pf}!?.,:;…"'/|–—+-]/u.test(after))
  );
}

/** Una marca que espera su cierre. */
interface Open {
  /** Como se escribió: «*», «__», «***». */
  run: string;
  /** Dónde quedó en `out`, como texto por si nunca cierra. */
  at: number;
  /** Cuánto llevaba leído: si al cerrar es lo mismo, no encierra nada. */
  words: number;
}

export function inline(text: string, inLink = false): PhrasingContent[] {
  const out: PhrasingContent[] = [];
  const open: Open[] = [];

  /** Hasta dónde ya pasó el texto a `out`. */
  let written = 0;
  const write = (to: number) => {
    // Un nodo por renglón: a los de en medio, remark les quita la sangría.
    for (const value of text.slice(written, to).match(/[^\n]*\n|[^\n]+/g) ?? []) {
      out.push({ type: "text", value });
    }
    written = to;
  };
  const place = (node: PhrasingContent, from: number, to: number) => {
    write(from);
    out.push(node);
    written = to;
  };

  /** Cuántos tramos entre marcas traen algo que leer, y hasta dónde van contados. */
  let words = 0;
  let counted = 0;

  /** Cierra lo que se pueda con la marca `run`, y dice si usó algo de ella. */
  const close = (run: string, at: number): boolean => {
    let left = run.length;
    for (let k = open.length - 1; k >= 0 && left > 0; k--) {
      const mark = open[k]!;
      const size = mark.run.length;
      // Del mismo tamaño, o una de las dos es de tres: «***a** b*».
      if (mark.run[0] !== run[0] || (size !== left && size !== 3 && left !== 3)) continue;
      // Lo que quedó abierto adentro ya es texto.
      open.length = k;
      // «*!*» no son negritas: las dos marcas son texto.
      if (mark.words === words) break;
      write(at);
      const used = run.slice(0, Math.min(size, left));
      const children = out.splice(mark.at + 1);
      out.pop();
      if (size > used.length) {
        mark.run = mark.run.slice(used.length);
        out.push({ type: "text", value: mark.run });
        open.push(mark);
      }
      out.push(format(used, children));
      left -= used.length;
      written = at + run.length - left;
    }
    return left < run.length;
  };

  /** Un racimo de marcas: «*», «**», «*_». Todas abren, o cierran, según sus orillas. */
  const marks = (at: number, to: number, before: string) => {
    if (isReadable(text.slice(counted, at))) words++;
    counted = to;
    const after = firstChar(text, to);
    const opens = canOpen(before, after);
    const closes = canClose(before, after);
    // «ejemplo.mx/_a_», «__init__.py»: pegados a un signo de dirección, «_» y
    // «~» son de la palabra.
    const isTail = /[\p{L}\p{N}][/@#.=&]$/u.test(text.slice(Math.max(0, at - 3), at));
    const isHead = /^[/@#.=&][\p{L}\p{N}]/u.test(text.slice(to, to + 3));

    let end = at;
    for (const run of text.slice(at, to).match(/\*+|_+|~+/g) ?? []) {
      const start = end;
      end += run.length;
      // De cuatro para arriba es adorno: «****OFERTA****».
      if (run.length > (run[0] === "~" ? 2 : 3)) continue;
      const isStar = run[0] === "*";
      if (closes && (isStar || !isHead) && close(run, start)) continue;
      if (!opens || (!isStar && isTail)) continue;
      place({ type: "text", value: run }, start, end);
      open.push({ run, at: out.length - 1, words });
      if (open.length > MAX_OPEN_MARKS) open.shift();
    }
  };

  const addresses = addressesIn(text);
  let nextAddress = 0;
  let addressEnd = -1;
  const signs = /[`[]|[*_~]+/g;
  let sign = signs.exec(text);
  for (let i = 0; i < text.length;) {
    while ((addresses[nextAddress]?.from ?? i) < i) nextAddress++;
    if (sign && sign.index < i) {
      signs.lastIndex = i;
      sign = signs.exec(text);
    }
    const address = addresses[nextAddress];
    const at = sign?.index ?? text.length;

    // Una dirección va entera: los «_» de «@cafe_la_ceiba_» son suyos.
    if (address && address.from <= at) {
      const { from, url } = address;
      let { to } = address;
      // Menos los del final si una marca los espera y nada más adelante la
      // cierra: «_Foto de @mariana_».
      const waiting = open.filter((mark) => mark.run[0] === "_").at(-1)?.run;
      if (waiting && text.slice(from, to).endsWith(waiting) && !closesAhead(text, to)) {
        to -= waiting.length;
      }
      if (url && !inLink) {
        const label = { type: "text" as const, value: text.slice(from, to) };
        const href = url.slice(0, url.length - (address.to - to));
        place({ type: "link", url: href, children: [label] }, from, to);
      }
      i = addressEnd = to;
      continue;
    }
    if (!sign) break;

    if (sign[0] === "`") {
      const code = codeSpan(text, at);
      if (code.node) place(code.node, at, code.to);
      i = code.to;
    } else if (sign[0] === "[") {
      const link = inLink ? undefined : linkAt(text, at);
      if (link) place(link.node, at, link.to);
      i = link?.to ?? at + 1;
    } else {
      i = at + sign[0].length;
      // Una dirección termina como una palabra, aunque sea en «/».
      marks(at, i, at === addressEnd ? "a" : lastChar(text, at));
    }
  }
  write(text.length);
  return out;
}

/** Las negritas que salieron de un solo `*`. */
const whatsAppBold = new WeakSet<PhrasingContent>();

function format(run: string, children: PhrasingContent[]): PhrasingContent {
  if (run[0] === "~") return { type: "delete", children };
  if (run.length === 3) return { type: "emphasis", children: [{ type: "strong", children }] };
  // «*así*» son negritas, como en WhatsApp. Junto con «**» es cursiva, como en
  // markdown: «**una *dos* tres**», «*una **dos** tres*».
  if (run.length === 2) {
    return {
      type: "strong",
      children: children.map((child) =>
        child.type === "strong" && whatsAppBold.has(child)
          ? { type: "emphasis", children: child.children }
          : child,
      ),
    };
  }
  const hasDouble = children.some((child) => child.type === "strong" && !whatsAppBold.has(child));
  if (run === "_" || hasDouble) return { type: "emphasis", children };
  const bold: Strong = { type: "strong", children };
  whatsAppBold.add(bold);
  return bold;
}

/** `código`: entre dos tandas iguales de acentos graves. */
function codeSpan(text: string, at: number): { node?: InlineCode; to: number } {
  const ticks = /`+/g;
  ticks.lastIndex = at;
  const size = ticks.exec(text)![0].length;
  for (let run = ticks.exec(text); run; run = ticks.exec(text)) {
    if (run[0].length !== size) continue;
    let value = text.slice(at + size, run.index);
    if (!value.trim()) break;
    if (value.startsWith(" ") && value.endsWith(" ")) value = value.slice(1, -1);
    const node: InlineCode = { type: "inlineCode", value };
    // «```hola / cosas```», como en WhatsApp: conserva sus renglones.
    if (value.includes("\n")) {
      node.data = { hChildren: [{ type: "text", value: value.replace(/^\n|\n$/g, "") }] };
    }
    return { node, to: ticks.lastIndex };
  }
  return { to: at + size };
}

/**
 * `[texto](https://…)`. Lleva a un sitio o a un correo: «[precio](pendiente)» y
 * «[llama](tel:999)» son texto.
 */
function linkAt(text: string, at: number): { node: Link; to: number } | undefined {
  const link =
    /\[((?:[^[\]]|\[[^[\]]*\])+)\]\(((?:https?:\/\/|mailto:)(?:[^\s()<>]|\([^\s()<>]*\))+)\)/iy;
  link.lastIndex = at;
  const [, label, url] = link.exec(text) ?? [];
  if (!label?.trim() || !url) return;
  return { node: { type: "link", url, children: inline(label, true) }, to: link.lastIndex };
}

/** ¿El siguiente «_» que no va a media palabra cierra? */
function closesAhead(text: string, from: number): boolean {
  const underscores = /_+/g;
  underscores.lastIndex = from;
  for (let run = underscores.exec(text); run; run = underscores.exec(text)) {
    const before = lastChar(text, run.index);
    const after = firstChar(text, underscores.lastIndex);
    if (canClose(before, after)) return true;
    if (canOpen(before, after)) return false;
  }
  return false;
}

const isReadable = (text: string) => LETTER.test(text) || EMOJI.test(text);

/** El carácter que sigue y el de antes: un emoji cuenta como uno, y la orilla, como espacio. */
const firstChar = (text: string, at: number) => Array.from(text.slice(at, at + 2))[0] ?? " ";
const lastChar = (text: string, at: number) => {
  // «❤️» termina en un selector invisible.
  const tail = text.slice(Math.max(0, at - 3), at).replace(/\ufe0f$/, "");
  return Array.from(tail).at(-1) ?? " ";
};
