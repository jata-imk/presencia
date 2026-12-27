// Cuántos hashtags pone el modelo en cada borrador, si alguno es genérico y si
// va el que pidieron el creator, su voz o la carpeta (2026-12-26, ADR-005).
// Puro, como voice-checks.ts: lo usa el runner en todos los casos con card, para
// que el antes y el después salgan con el mismo criterio.
//
// Cuenta lo que el modelo MANDÓ, no lo que quedó guardado: la tool recorta al
// tope, y contar después escondería un modelo que ignora la guía. Los `#tag`
// escritos en el texto también cuentan: para la red son hashtags igual.

import {
  HASHTAG_EN_TEXTO,
  MAXIMO_HASHTAGS,
  contarHashtags,
  normalizeHashtags,
  recortarHashtags,
} from "@presencia/shared";

/** Lo que debe salir si nadie pidió otra cantidad. */
export const NORMAL_RANGE: readonly [number, number] = [2, 3];

// Los que no dicen de qué trata la publicación. La lista es de los obvios: uno
// amplio pero del tema (#Café) no entra, y se lee a mano en el reporte.
const GENERIC = new Set([
  "viral",
  "viralvideo",
  "fyp",
  "fypシ",
  "foryou",
  "foryoupage",
  "parati",
  "paratii",
  "tendencia",
  "tendencias",
  "trending",
  "explore",
  "explorepage",
  "explorar",
  "instagood",
  "instagram",
  "instadaily",
  "reels",
  "tiktok",
  "love",
  "like",
  "likeforlike",
  "follow",
  "followme",
  "siguenos",
  "sigueme",
  "photooftheday",
]);

/** Sin acentos ni mayúsculas: #ParaTi, #parati y #paratí son el mismo. */
const plainTag = (tag: string) =>
  tag
    .replace(/^#/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export interface HashtagCard {
  network: string;
  /** Los que mandó en el campo, ya sin "#" y sin repetidos. */
  tags: string[];
  /** Los `#tag` que además escribió en el texto. */
  inText: string[];
  /** Campo más texto. */
  total: number;
  /** Los que quedan en el campo después del tope, sin los que ya van en el texto. */
  kept: string[];
  generic: string[];
}

export interface HashtagVerdict {
  cards: HashtagCard[];
  range: readonly [number, number];
  /** Si el caso pidió otra cantidad, no entra en la vara de «2 o 3». */
  normal: boolean;
  /** Cuántas cards caen en el rango. */
  inRange: number;
  /** Los pedidos que faltan en alguna card. */
  missing: string[];
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

export function hashtagChecks(
  inputs: readonly unknown[],
  expected: { range?: readonly [number, number]; required?: readonly string[] } = {},
): HashtagVerdict {
  const range = expected.range ?? NORMAL_RANGE;
  const cards = inputs.map((raw): HashtagCard => {
    const input = (raw ?? {}) as Record<string, unknown>;
    const tags = normalizeHashtags(
      Array.isArray(input.hashtags)
        ? input.hashtags.filter((tag): tag is string => typeof tag === "string")
        : [],
    );
    const texto = [input.hook, input.script, input.caption, input.body].map(text).join("\n");
    const inText = (texto.match(HASHTAG_EN_TEXTO) ?? []).map((tag) => tag.trim());
    return {
      network: text(input.network),
      tags,
      inText,
      total: contarHashtags({ texto, hashtags: tags }),
      kept: recortarHashtags(tags, texto, MAXIMO_HASHTAGS),
      generic: [...tags, ...inText].filter((tag) => GENERIC.has(plainTag(tag))),
    };
  });
  const missing = (expected.required ?? []).filter((wanted) =>
    cards.some(
      (card) => ![...card.kept, ...card.inText].some((tag) => plainTag(tag) === plainTag(wanted)),
    ),
  );
  return {
    cards,
    range,
    normal: expected.range === undefined,
    inRange: cards.filter((c) => c.total >= range[0] && c.total <= range[1]).length,
    missing,
  };
}

const rangeText = ([min, max]: readonly [number, number]) =>
  min === max ? String(min) : `${String(min)} a ${String(max)}`;

/** Las líneas del reporte, con el mismo formato que los demás chequeos. */
export function hashtagLines(verdict: HashtagVerdict): string[] {
  if (verdict.cards.length === 0) return [];
  const lines = verdict.cards.map((card) => {
    const ok = card.total >= verdict.range[0] && card.total <= verdict.range[1];
    const list = card.tags.map((tag) => `#${tag}`).join(" ") || "ninguno";
    const inText = card.inText.length > 0 ? `, y en el texto ${card.inText.join(" ")}` : "";
    const cut =
      card.kept.length < card.tags.length
        ? ` (en el campo quedan ${String(card.kept.length)})`
        : "";
    return (
      `- Hashtags (${card.network}): ${String(card.total)}${cut}, esperaba ${rangeText(verdict.range)} ` +
      `${ok ? "✅" : "❌"} · ${list}${inText}`
    );
  });
  const generic = verdict.cards.flatMap((card) => card.generic);
  lines.push(
    `- ¿Hashtag genérico?: ${generic.length > 0 ? `SÍ (${generic.join(", ")}) ❌` : "no ✅"}`,
  );
  if (verdict.missing.length > 0) {
    lines.push(`- ¿Va el hashtag que pidieron?: falta ${verdict.missing.join(", ")} ❌`);
  }
  return [...lines, ""];
}

/** La vara por modelo: los casos normales aparte de los que pidieron otra cantidad. */
export function hashtagTable(
  runs: readonly { model: string; verdict: HashtagVerdict }[],
): string[] {
  const groups = new Map<string, HashtagVerdict[]>();
  for (const { model, verdict } of runs) {
    if (verdict.cards.length === 0) continue;
    const key = `${model}|${verdict.normal ? "normales" : "pidieron otra cantidad"}`;
    groups.set(key, [...(groups.get(key) ?? []), verdict]);
  }
  if (groups.size === 0) return [];
  return [
    "## Hashtags por borrador",
    "",
    "Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.",
    "",
    "| Modelo | Casos | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |",
    "| ------ | ----- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |",
    ...[...groups].map(([key, verdicts]) => {
      const [model, kind] = key.split("|");
      const cards = verdicts.flatMap((v) => v.cards);
      const spread = new Map<number, number>();
      for (const card of cards) spread.set(card.total, (spread.get(card.total) ?? 0) + 1);
      const inRange = verdicts.reduce((sum, v) => sum + v.inRange, 0);
      const generic = cards.reduce((sum, c) => sum + c.generic.length, 0);
      return (
        `| \`${model ?? ""}\` | ${kind ?? ""} | ${String(cards.length)} | ${String(inRange)} ` +
        `(${String(Math.round((inRange / cards.length) * 100))}%) | ` +
        `${[...spread]
          .sort(([a], [b]) => a - b)
          .map(([n, times]) => `${String(n)} (${String(times)})`)
          .join(", ")} | ${String(cards.filter((c) => c.total > MAXIMO_HASHTAGS).length)} | ` +
        `${String(generic)} | ${String(verdicts.filter((v) => v.missing.length > 0).length)} |`
      );
    }),
    "",
  ];
}
