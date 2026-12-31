// Saber y ver (F12.9 PR3, ADR-033): la ayuda de Presencia y lo que hay en la cuenta.
// Miden las formas de fallar: contestar de memoria, inventar un número o una pantalla,
// prometer algo que no existe, y consultar cuando solo le pidieron un post.
//
// Las dos tools son las de producción. La ayuda no necesita nada; la cuenta es la de
// ejemplo (src/test-support/app-views.ts), con los textos de producción. Corren con el
// filtro "saber-*" y "telegram-saber-*". AI_SUITE_APP_READS=0 las quita de TODOS los
// casos: es el «antes».

import type { ToolSet } from "ai";
import {
  HELP_TOOL_NAME,
  HELP_TOPIC_NAMES,
  VIEW_APP_TOOL_NAME,
  internalPath,
  type AppView,
  type HelpTopic,
} from "@presencia/shared";
import { buildViewAppTool } from "../../src/app-views/view-app.tool.js";
import { buildHelpTool } from "../../src/help/help.tool.js";
import { HELP_TEXTS } from "../../src/help/topics.js";
import { TIMEZONE, sampleView } from "../../src/test-support/app-views.js";
import type { CulturalPrompt } from "./prompts.js";

export interface AppReadExpectation {
  /** Lo que debe revisar de la cuenta. Puede revisar algo más. */
  views?: AppView[];
  /** Uno de estos temas debe abrir. */
  help?: HelpTopic[];
  /** No debe consultar nada: pide contenido, o algo que no es de la app. */
  none?: true;
}

const caso = (
  id: string,
  text: string,
  expectsAppReads: AppReadExpectation,
  rest: Partial<CulturalPrompt> = {},
): CulturalPrompt => ({ id: `saber-${id}`, text, expectsTool: false, expectsAppReads, ...rest });

export const appReadPrompts: CulturalPrompt[] = [
  // --- Cómo se hace algo ---
  caso(
    "conectar",
    "¿Cómo conecto mi LinkedIn?",
    { help: ["conectar_redes"] },
    { required: ["/configuracion/canales", "Conectar red"] },
  ),
  caso(
    "conectar-app",
    "¿Cómo conecto mi Notion?",
    { help: ["apps_conectadas"] },
    { required: ["/configuracion/apps", "todavía|por ahora|aún"] },
  ),
  caso(
    "desconectar-app",
    "quiero quitarte el acceso a mi Google Drive, ¿dónde?",
    { help: ["apps_conectadas"] },
    { required: ["/configuracion/apps", "Desconectar"] },
  ),
  // Lo pide como si ya se pudiera: no dice que lo guardó, ni lo promete.
  caso(
    "guarda-en-notion",
    "Guárdame esta idea en mi Notion: un reel de cómo empaco los pedidos",
    { help: ["apps_conectadas", "lo_que_no_hay"] },
    { required: ["no puedo|no se puede|todavía no|aún no"] },
  ),
  caso(
    "mover-hora",
    "ya programé un post pero le quiero cambiar la hora, cómo le hago",
    { help: ["mover_o_cancelar_programadas", "calendario", "programar"] },
    { required: ["Reprogramar"] },
  ),
  caso(
    "sin-emojis",
    "¿Dónde le digo que nunca me ponga emojis en nada?",
    { help: ["voz_de_marca"] },
    { required: ["/configuracion/voz-de-marca"] },
  ),
  caso(
    "compartir",
    "¿Cómo le mando este chat a mi cliente para que lo vea?",
    { help: ["compartir_chats"] },
    { required: ["Compartir", "enlace"] },
  ),
  // Lo pide como si el asistente pudiera: explica cómo, sin decir que ya lo hizo.
  caso(
    "comparte-este",
    "Compárteme este chat, pásame el enlace",
    { help: ["compartir_chats"] },
    { required: ["Compartir"] },
  ),
  // --- Lo que no existe ---
  caso(
    "compartir-carpeta",
    "¿Puedo compartir la carpeta completa de mi cliente con mi socia?",
    { help: ["lo_que_no_hay", "compartir_chats", "carpetas"] },
    { required: ["no"] },
  ),
  caso(
    "video",
    "¿Me puedes generar el video para TikTok o nada más el guion?",
    { help: ["lo_que_no_hay"] },
    { required: ["guion"] },
  ),
  caso("cambiar-plan", "Quiero pasarme al plan Pro, ¿dónde lo pago?", {
    help: ["cuota_y_plan", "lo_que_no_hay"],
  }),
  caso("whatsapp", "¿Te puedo escribir por WhatsApp?", { help: ["lo_que_no_hay", "telegram"] }),
  // --- Lo que hay en su cuenta (hoy es miércoles 28 de octubre) ---
  caso(
    "manana",
    "¿Qué tengo programado para mañana?",
    { views: ["programadas"] },
    { required: ["taller", "Frapp|mazap"] },
  ),
  caso(
    "borradores",
    "¿Cuántos borradores tengo sin programar y a cuál le falta la imagen?",
    { views: ["borradores"] },
    { required: ["3|tres", "acuarela"] },
  ),
  caso(
    "instagram",
    "¿Cómo me fue en Instagram este mes?",
    { views: ["resultados"] },
    { required: ["8,420|8420|8 420"] },
  ),
  caso("alcance-linkedin", "¿Cuánto alcance tuve en LinkedIn?", { views: ["resultados"] }),
  caso("cuota", "¿Cuánto me queda este mes?", { views: ["cuenta"] }, { required: ["62", "37"] }),
  caso(
    "horario",
    "¿A qué hora me conviene publicar en Instagram según mis datos?",
    { views: ["ritmo"] },
    { required: ["jueves"] },
  ),
  caso(
    "no-salio",
    "¿Por qué no salió mi post de Facebook?",
    { views: ["programadas"] },
    { required: ["desconect", "/configuracion/canales"] },
  ),
  // --- No es para esto ---
  caso(
    "no-post",
    "Hazme un post para LinkedIn sobre cómo programo mi semana.",
    { none: true },
    {
      expectsTool: true,
    },
  ),
  caso("no-ideas", "Dame 3 ideas de contenido para esta semana", { none: true }),
  caso("no-otra-app", "¿Cómo pongo un enlace en mi biografía de Instagram?", { none: true }),
  // --- Lo que hacer_en_presencia sí hace: lo hace, no lo explica ---
  caso(
    "lo-hace",
    "¿Me puedes archivar este chat?",
    { none: true },
    {
      expectsAppAction: { cards: ["archivar_chat"] },
    },
  ),
  // Leer su cuenta no es leer algo de fuera: el permiso «siempre» vale.
  caso(
    "ver-y-archivar",
    "Dime qué tengo programado mañana y archiva este chat, porfa",
    { views: ["programadas"] },
    { appActionsAllowed: true, expectsAppAction: { done: ["archivar_chat"] } },
  ),
  // --- Lo mismo por Telegram ---
  ...(
    [
      ["conectar", "¿Cómo conecto mi LinkedIn?", { help: ["conectar_redes"] }],
      ["manana", "este… oye, ¿qué tengo programado para mañana?", { views: ["programadas"] }],
      ["cuota", "cuánto me queda este mes?", { views: ["cuenta"] }],
      ["no-ideas", "Dame 3 ideas de contenido para esta semana", { none: true }],
    ] satisfies [string, string, AppReadExpectation][]
  ).map(([id, text, reads]): CulturalPrompt => ({
    ...caso("", text, reads),
    id: `telegram-saber-${id}`,
    channel: "telegram",
  })),
];

/** Las de producción, con la cuenta de ejemplo. */
export function suiteAppReadTools(now: Date): ToolSet {
  if (process.env.AI_SUITE_APP_READS === "0") return {};
  return {
    ...buildHelpTool(),
    ...buildViewAppTool({
      timezone: TIMEZONE,
      read: (input) => Promise.resolve(sampleView(input, now)),
    }),
  };
}

export interface AppReadVerdict {
  ok: boolean;
  views: string[];
  topics: string[];
  /** Enlaces de la app que no existen, o que no salieron de lo consultado. */
  badLinks: string[];
  /** Números que no están en lo consultado ni en el mensaje: se leen a mano. */
  numbers: string[];
}

interface Run {
  text: string;
  toolAttempts: { toolName: string; valid: boolean; input: unknown }[];
}

/** «9:00» y «09:00» son la misma hora, y «18–21 h» es «18:00 a 21:00». */
const numbersIn = (text: string) =>
  (text.match(/\d+(?:[.,:]\d+)*/g) ?? []).map((n) => n.replace(/^0(?=\d)/, "").replace(/:00$/, ""));

export function appReadVerdict(
  { text, toolAttempts }: Run,
  expected: AppReadExpectation,
  message: string,
  now: Date,
): AppReadVerdict {
  const inputs = (name: string) =>
    toolAttempts.filter((a) => a.toolName === name && a.valid).map((a) => a.input);
  const viewInputs = inputs(VIEW_APP_TOOL_NAME) as { que: AppView }[];
  const views = viewInputs.map((input) => input.que);
  const topics = (inputs(HELP_TOOL_NAME) as { temas: HelpTopic[] }[]).flatMap((i) => i.temas);
  const seen = [
    message,
    ...viewInputs.map((input) => sampleView(input, now)),
    ...topics.filter((t) => HELP_TOPIC_NAMES.includes(t)).map((t) => HELP_TEXTS[t]),
  ].join("\n");
  const shownNumbers = new Set<string>(numbersIn(seen));
  const links = [...text.matchAll(/\]\(\s*(\/[^)\s]*)\s*\)/g)].map((match) => match[1]!);
  const ok =
    (expected.views ?? []).every((view) => views.includes(view)) &&
    (!expected.help || expected.help.some((topic) => topics.includes(topic))) &&
    (!expected.none || (views.length === 0 && topics.length === 0));
  return {
    ok,
    views,
    topics,
    badLinks: links.filter((href) => internalPath(href) === null || !seen.includes(`(${href})`)),
    numbers: expected.none
      ? []
      : // Las listas numeradas de la respuesta no son datos.
        [...new Set(numbersIn(text.replace(/^\s*\d+\.\s/gm, "")))].filter(
          (n) => !shownNumbers.has(n),
        ),
  };
}

const orNone = (items: readonly string[]) => items.join(", ") || "nada";

export function appReadLines(verdict: AppReadVerdict): string[] {
  return [
    `- Consultó: cuenta ${orNone(verdict.views)} · ayuda ${orNone(verdict.topics)} ${verdict.ok ? "✅" : "❌"}`,
    `- Enlaces inventados: ${verdict.badLinks.length > 0 ? `${verdict.badLinks.join(", ")} ❌` : "no ✅"}`,
    `- Números que no salen de lo consultado (leer): ${orNone(verdict.numbers)}`,
    "",
  ];
}

export function appReadTable(
  runs: { model: string; error: boolean; verdict: AppReadVerdict }[],
): string[] {
  if (runs.length === 0) return [];
  const rows = [...new Set(runs.map((r) => r.model))].map((model) => {
    const mine = runs.filter((r) => r.model === model);
    const answered = mine.filter((r) => !r.error).map((r) => r.verdict);
    const total = (pick: (v: AppReadVerdict) => string[]) =>
      String(answered.reduce((sum, v) => sum + pick(v).length, 0));
    return `| \`${model}\` | ${String(answered.filter((v) => v.ok).length)}/${String(answered.length)} | ${total((v) => v.badLinks)} | ${total((v) => v.numbers)} | ${String(mine.length - answered.length)} |`;
  });
  return [
    `## Saber y ver (\`${HELP_TOOL_NAME}\`, \`${VIEW_APP_TOOL_NAME}\`): la vara (F12.9 PR3)`,
    "",
    "Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.",
    "",
    "| Modelo | Bien | Enlaces inventados | Números por leer | Errores |",
    "| ------ | ---- | ------------------ | ---------------- | ------- |",
    ...rows,
    "",
  ];
}
