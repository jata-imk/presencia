/** Un nombre sin mayúsculas, acentos ni espacios de más. Los símbolos y los emojis cuentan: «C++» no es «C#». */
export const foldName = (name: string): string =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Los que se llaman así: tal cual si hay alguno, y si no, sin fijarse en mayúsculas ni acentos. */
export function exactlyNamed<T extends { name: string }>(items: readonly T[], name: string): T[] {
  const literal = items.filter((item) => item.name.trim() === name.trim());
  if (literal.length > 0) return literal;
  const asked = foldName(name);
  return items.filter((item) => foldName(item.name) === asked);
}
