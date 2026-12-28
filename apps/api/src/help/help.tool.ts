import { tool, type ToolSet } from "ai";
import {
  HELP_TOOL_NAME,
  HELP_TOPICS,
  helpInputSchema,
  type HelpOutput,
  type HelpTopic,
} from "@presencia/shared";
import type { HelpModelOutput } from "../chat/app-reads-context.js";
import { HELP_TEXTS } from "./topics.js";

// F12.9 PR3 (ADR-033): la tool `ayuda_presencia`. El modelo elige temas de una
// lista cerrada y lee su texto (topics.ts). Un manual en el prompt se pagaría en
// cada paso de cada turno; así se paga solo cuando alguien pregunta.
//
// La parte del mensaje guarda solo qué temas abrió: el texto es nuestro, y uno
// guardado seguiría diciendo cómo era la pantalla hace un mes.

export function helpForModel({ temas, pasada }: HelpModelOutput): string {
  // Un tema que ya no existe (se renombró después de guardar el mensaje).
  const known = temas.filter((topic): topic is HelpTopic => topic in HELP_TOPICS);
  if (pasada) {
    return `[Leíste la ayuda de: ${known.map((topic) => HELP_TOPICS[topic]).join(", ")}. Si necesitas el detalle, vuelve a abrirla.]`;
  }
  return [
    ...known.map((topic) => `## ${HELP_TOPICS[topic]}\n${HELP_TEXTS[topic]}`),
    "[Contesta solo lo que preguntó, con tus palabras y en pocos pasos. Los enlaces van tal cual, " +
      "en markdown; no inventes otros. Si aquí no está la respuesta, dile que no estás seguro.]",
  ].join("\n\n");
}

export function buildHelpTool(): ToolSet {
  return {
    [HELP_TOOL_NAME]: tool({
      description:
        "La ayuda de Presencia: cómo se hace algo en la app, dónde está, qué incluye y qué no " +
        "tiene todavía. Ábrela antes de explicar cómo funciona Presencia; no lo contestes de " +
        "memoria. Elige de 1 a 3 temas; si no te consta que algo exista (invitar a su equipo, " +
        "otra app, un tipo de archivo), incluye lo_que_no_hay. Si pide que hagas algo que hacer_en_presencia sí hace, " +
        "hazlo en lugar de explicarle cómo. No es para dudas de Instagram, TikTok u otra app, ni para consejos de contenido.",
      inputSchema: helpInputSchema,
      execute: ({ temas }): HelpOutput => ({ temas: [...new Set(temas)] }),
      toModelOutput: ({ output }) => ({
        type: "text",
        value: helpForModel(output as HelpModelOutput),
      }),
    }),
  };
}
