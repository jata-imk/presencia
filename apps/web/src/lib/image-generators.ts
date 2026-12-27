/**
 * Para qué es mejor un generador, para ir dentro de una frase ("mejor para
 * fotos y ediciones"). Es lo que midió el bake-off; sin fuerte medido, nada.
 */
export function strengthPhrase(strength: string | null): string | null {
  return strength && `mejor para ${strength.charAt(0).toLowerCase()}${strength.slice(1)}`;
}

/** La misma frase sola: "Mejor para fotos y ediciones". */
export function strengthNote(strength: string | null): string | null {
  const phrase = strengthPhrase(strength);
  return phrase && `M${phrase.slice(1)}`;
}
