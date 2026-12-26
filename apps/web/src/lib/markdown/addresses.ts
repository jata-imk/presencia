// Las direcciones que escribe el creator en un mensaje: un sitio, un correo o un
// usuario. Van enteras, con sus «_»: «instagram.com/mariana_» y «@mariana» son
// dos personas.

export interface Address {
  from: number;
  to: number;
  /** A dónde lleva. Un usuario no lleva a ningún lado: no se sabe de qué red es. */
  url?: string;
}

export function addressesIn(text: string): Address[] {
  const found: Address[] = [];
  let end = 0;
  for (const { 0: sign, index } of text.matchAll(/https?:\/\/|www\.|@/gi)) {
    if (index < end) continue;
    const address =
      sign === "@" ? (emailAt(text, index, end) ?? userAt(text, index)) : siteAt(text, index);
    if (!address) continue;
    found.push(address);
    end = address.to;
  }
  return found;
}

function siteAt(text: string, from: number): Address | undefined {
  if (isLetter(text[from - 1])) return;
  // Hasta donde empiece otra: «https://uno.mx,https://dos.mx».
  const site =
    /(?:https?:\/\/|www\.(?=[^\s.]+\.))([\p{L}\p{N}](?:(?![,;](?:https?:|www\.))[\p{L}\p{N}\p{M}\-._~:/?#@!$&'()*+,;=%])*)/iuy;
  site.lastIndex = from;
  const [written, afterScheme] = site.exec(text) ?? [];
  if (!written || !afterScheme) return;
  // Los signos del final son de la frase. También un «)» que no abrió adentro,
  // y un «_» si no hay ruta, porque ningún dominio termina así.
  const trailing = /[/?#]/.test(afterScheme) ? ".,;:!?'*~" : ".,;:!?'*~_";
  let unopened = written.split(")").length - written.split("(").length;
  let to = from + written.length;
  for (; ; to--) {
    const last = text[to - 1]!;
    if (last === ")" && unopened > 0) unopened--;
    else if (!trailing.includes(last)) break;
  }
  const url = text.slice(from, to);
  return { from, to, url: /^www/i.test(url) ? `http://${url}` : url };
}

function emailAt(text: string, at: number, end: number): Address | undefined {
  const domain = /@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?![\p{L}\p{N}])/iuy;
  domain.lastIndex = at;
  if (!domain.test(text)) return;
  let from = at;
  while (from > end && /[\p{L}\p{N}\p{M}_.+-]/u.test(text[from - 1]!)) from--;
  // Ningún correo empieza con un signo: el «_» de «_ana@ejemplo.mx_» es la marca.
  while (/[_.+-]/.test(text[from]!)) from++;
  const to = domain.lastIndex;
  if (from < at) return { from, to, url: `mailto:${text.slice(from, to)}` };
}

function userAt(text: string, from: number): Address | undefined {
  if (isLetter(text[from - 1])) return;
  const user = /@[\w.]*\w/y;
  user.lastIndex = from;
  if (user.test(text)) return { from, to: user.lastIndex };
}

const isLetter = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char);
