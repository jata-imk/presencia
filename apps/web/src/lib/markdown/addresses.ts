// Las direcciones que escribe el creator en un mensaje: un sitio, un correo o un
// usuario. Van enteras, con sus «_»: «instagram.com/mariana_» y «@mariana» son
// dos personas.

export interface Address {
  from: number;
  to: number;
  /** A dónde lleva. Un usuario no lleva a ningún lado: no se sabe de qué red es. */
  url?: string;
}

/** La primera dirección del texto, de `from` en adelante. */
export function addressFrom(text: string, from: number): Address | undefined {
  const signs = /https?:\/\/|www\.|@/gi;
  signs.lastIndex = from;
  for (let sign = signs.exec(text); sign; sign = signs.exec(text)) {
    const at = sign.index;
    const address =
      sign[0] === "@" ? (emailAt(text, at, from) ?? userAt(text, at)) : siteAt(text, at);
    if (address) return address;
  }
}

function siteAt(text: string, from: number): Address | undefined {
  if (isLetter(text[from - 1])) return;
  // El dominio, y antes su «usuario:clave@», si lo trae.
  const domain =
    /(?:https?:\/\/(?:[\p{L}\p{N}._~%+-]+(?::[^\s/?#@]*)?@)?|www\.(?=[^\s.]+\.))[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}._-]*[\p{L}\p{N}\p{M}])?(?::\d+)?/iuy;
  domain.lastIndex = from;
  if (!domain.test(text)) return;

  // La ruta, hasta un espacio, una comilla o un emoji, o hasta donde empiece otra:
  // «https://uno.mx/a,https://dos.mx». Un paréntesis es suyo si adentro abre y
  // cierra, y lleva «¡» y «¿» por los de WhatsApp: «wa.me/52…?text=¡Hola!».
  const path =
    /[/?#](?:(?![^\p{L}\p{N}/=?&#:](?:https?:\/\/|www\.))(?:[\p{L}\p{N}\p{M}!#$%&'*+,./:;=?@\\^_|~¡¿–-]|\([^\s()]*\)|\[[^\s[\]]*\]|\{[^\s{}]*\}))*/iuy;
  path.lastIndex = domain.lastIndex;
  const to = path.test(text) ? withoutPunctuation(text, path.lastIndex) : domain.lastIndex;
  const url = text.slice(from, to);
  return { from, to, url: /^www/i.test(url) ? `http://${url}` : url };
}

function emailAt(text: string, at: number, start: number): Address | undefined {
  const domain = /@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?![\p{L}\p{N}])/iuy;
  domain.lastIndex = at;
  if (!domain.test(text)) return;
  let from = at;
  while (from > start && /[\p{L}\p{N}\p{M}_.+-]/u.test(text[from - 1]!)) from--;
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

/** Dónde termina una dirección: los signos del final son de la frase. */
export function withoutPunctuation(text: string, to: number): number {
  let end = to;
  while (".,;:!?'*~|–".includes(text[end - 1]!)) end--;
  return end;
}

const isLetter = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char);
