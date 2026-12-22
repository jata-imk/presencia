import { WEB_SEARCH_TOOL_NAME } from "@presencia/shared";

// F10.10 (ADR-028): cómo obliga "Buscar en la web" del menú ＋ a buscar en el
// primer paso. Puro, para probarlo sin el turno.
//
// - La instrucción en el prompt de sistema va SIEMPRE. Sonnet 5.5 rechaza
//   cualquier tool forzada (razona siempre; el AI SDK lo sabe y manda la tool
//   sola con `auto`, avisando que hay que pedirlo en el prompt): sin la
//   instrucción, nada lo obligaba a buscar. Lo vio el respaldo forzado en
//   vivo (2026-10-28).
// - `toolChoice` encima, para los que sí lo cumplen (OpenAI, Gemini). El
//   eslabón que no lo acepta (un Anthropic con `@esfuerzo`) lo recibe en
//   `auto`: eso lo decide la cadena por eslabón (`acceptsForcedToolChoice`,
//   ai/fallback.ts). Hasta el bake-off del PR 2b se decidía aquí para la
//   cadena entera, y con Haiku 5.5@high de respaldo, Luna dejaba de recibirlo.

export const FORCE_SEARCH_NOTE =
  "El usuario activó «Buscar en la web» para este mensaje: empieza llamando " +
  `${WEB_SEARCH_TOOL_NAME}, aunque creas saber la respuesta.`;

/** Lo que `prepareStep` le cambia al paso 0 de un mensaje con "Buscar en la web". */
export function forcedSearchStep(system: string): {
  system: string;
  toolChoice: { type: "tool"; toolName: typeof WEB_SEARCH_TOOL_NAME };
} {
  return {
    system: `${system}\n\n${FORCE_SEARCH_NOTE}`,
    toolChoice: { type: "tool", toolName: WEB_SEARCH_TOOL_NAME },
  };
}
