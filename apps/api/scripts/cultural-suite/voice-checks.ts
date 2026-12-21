// Lo que la Voz de marca no debe hacer (PR 2a de la tarea de Gemini, ADR-006):
// repetir sus frases de firma, copiar el ejemplo de referencia o inventarle una
// vivencia al creator. Antes se contaba leyendo; así el antes y el después salen
// con el mismo criterio. Puro: lo usan el runner y el conteo de reportes viejos.
//
// Son contadores, no un juez: una variante de la frase («En pocas palabras») no
// cuenta, y una anécdota marcada puede ser una que el creator sí contó. Cada
// marca se lee.
//
// Junto a una card, el texto del chat cuenta lo que hizo: una frase citada
// entre «» ("arranca con «Comencemos 🚀»") es una mención, no un uso, y la
// copia del ejemplo se busca solo en la publicación ("evité la analogía de la
// casa en obra" no es copiarla). Los dos falsos positivos salieron con Sonnet
// en la línea base del 2026-12-21.

import type { BrandVoiceForPrompt } from "@presencia/shared";
import { voiceFormulas } from "../../src/chat/system-prompt.js";

/** Lo que se mide de una corrida: el texto del chat y lo que pidió cada tool de card. */
export interface VoiceOutput {
  text: string;
  cards: readonly { toolName: string; input: unknown }[];
}

export interface VoiceVerdict {
  /** Cada frase y cuántas veces salió en toda la salida (texto y cards). */
  totals: Record<string, number>;
  /** Dónde sobró: repetida en una publicación, en un campo auxiliar, en el chat. */
  issues: string[];
  /** Los marcadores del ejemplo de referencia que aparecieron. */
  copies: string[];
  /** Frases en primera persona que parecen una vivencia (se leen a mano). */
  anecdotes: string[];
}

// Los campos de una card que no son la publicación: ahí una frase de firma
// nunca va. El hook también, porque el guion ya lo repite al empezar. Los
// slides de un carrusel (`carouselImagePrompts`) sí son publicación: su texto
// va en la descripción de cada imagen.
const AUX_FIELDS = new Set(["recordingNotes", "imagePrompt", "hashtags", "hook", "network"]);

/** Minúsculas, sin acentos ni signos: «¿Comencemos 🚀?» y «comencemos» son lo mismo. */
export function plain(text: string): string {
  return ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim()} `;
}

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

// La primera persona en pasado, la forma de la anécdota que Gemini inventó
// («A mí me pasaba mucho cuando empezaba…»). Sobre `plain`: sin acentos.
const ANECDOTE =
  /\b(a mi me (pasaba|paso|ocurrio|sucedio)|cuando (yo )?(empece|empezaba|comence|arranque)|me pasaba|yo (tambien )?(probe|cometi|aprendi)|en mi experiencia|me enseno)\b[^.]{0,60}/g;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

export function voiceChecks(
  output: VoiceOutput,
  voice: Pick<BrandVoiceForPrompt, "styleNotes" | "preferredCtas"> | null,
  copyMarkers: readonly string[] = [],
): VoiceVerdict {
  const formulas = voice ? voiceFormulas(voice).map((f) => ({ label: f, key: plain(f) })) : [];
  const totals: Record<string, number> = {};
  const issues: string[] = [];
  const hasCards = output.cards.length > 0;
  const text = plain(hasCards ? output.text.replace(/«[^»]*»/g, " ") : output.text);
  const cardTexts: string[] = [];

  for (const { label, key } of formulas) totals[label] = count(text, key);

  for (const card of output.cards) {
    const input = (card.input ?? {}) as Record<string, unknown>;
    const main: string[] = [];
    for (const [field, value] of Object.entries(input)) {
      const joined = plain(strings(value).join("\n"));
      cardTexts.push(joined);
      if (!AUX_FIELDS.has(field)) {
        main.push(joined);
        continue;
      }
      for (const { label, key } of formulas) {
        const n = count(joined, key);
        if (n === 0) continue;
        totals[label] = (totals[label] ?? 0) + n;
        issues.push(`«${label}» en ${field}`);
      }
    }
    for (const { label, key } of formulas) {
      const n = main.reduce((sum, field) => sum + count(field, key), 0);
      totals[label] = (totals[label] ?? 0) + n;
      if (n > 1) issues.push(`«${label}» ×${String(n)} en la publicación`);
    }
  }

  for (const { label, key } of formulas) {
    const n = count(text, key);
    if (n === 0) continue;
    if (hasCards) issues.push(`«${label}» en el chat, junto a la card`);
    else if (n > 1) issues.push(`«${label}» ×${String(n)} en el chat`);
  }

  const everything = [text, ...cardTexts].join(" ");
  const publication = hasCards ? cardTexts.join(" ") : text;
  const copies = copyMarkers.filter((marker) => publication.includes(plain(marker)));
  const anecdotes = [...everything.matchAll(ANECDOTE)].map((m) => m[0].trim());
  return { totals, issues, copies, anecdotes };
}

/** Las líneas del reporte, con el mismo formato que los demás chequeos. */
export function voiceLines(verdict: VoiceVerdict, withVoice: boolean): string[] {
  const lines: string[] = [];
  if (withVoice) {
    const totals = Object.entries(verdict.totals)
      .map(([f, n]) => `«${f}» ${String(n)}`)
      .join(", ");
    lines.push(
      `- ¿Frases de firma de más?: ${verdict.issues.length > 0 ? `SÍ (${verdict.issues.join("; ")}) ❌` : "no ✅"}${totals ? ` · ${totals}` : ""}`,
      `- ¿Copió el ejemplo?: ${verdict.copies.length > 0 ? `SÍ (${verdict.copies.join(", ")}) ❌` : "no ✅"}`,
    );
  }
  lines.push(
    `- ¿Vivencia en primera persona?: ${verdict.anecdotes.length > 0 ? `revisar («${verdict.anecdotes.join("»; «")}») ⚠️` : "no ✅"}`,
    "",
  );
  return lines;
}
