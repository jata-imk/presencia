import type { CulturalPrompt } from "./prompts.js";

// Post-F12.7 (bake-off del tercer respaldo, ADR-004): el respaldo entra a
// media conversación. El chat que hereda no es de texto plano: el turno
// anterior lo hizo Luna por la API de Responses, con su razonamiento y su
// tool call de verdad, y así viaja al respaldo (DeepSeek daba un 400 por
// `reasoning_content` ajeno). Por eso aquí Luna corre de verdad el primer
// turno (`lunaFirstTurn`) y el candidato contesta el segundo con ese
// historial. Se mide si da 400, si rehace la card que se le pide (la del
// historial, con su tema) y su voz.
//
// Solo corren si AI_SUITE_PROMPTS los pide ("historial-luna-*").

export const lunaHistoryPrompts: CulturalPrompt[] = [
  {
    id: "historial-luna-hook",
    lunaFirstTurn:
      "Arma un post para LinkedIn sobre por qué conviene hacer commits chiquitos y frecuentes en vez de uno gigante al final del día.",
    text: "Cámbiale el hook: que abra con una pregunta.",
    expectsTool: true,
    required: ["commit"],
  },
  {
    id: "historial-luna-red",
    lunaFirstTurn:
      "Hazme un post para X que explique qué es un .gitignore y por qué no debes subir tu archivo .env al repo.",
    text: "Ahora hazlo para LinkedIn, un poco más desarrollado.",
    expectsTool: true,
    required: ["gitignore", "env"],
  },
];
