// Sonda del destilado de voz (onboarding y Configuración › Voz de marca): ¿la
// cadena de AI_MODEL_ADAPT pasa el schema de producción y describe la voz sin
// inventar? El system, el prompt, el schema y la limpieza son los de
// producción (brand-voice/destilar.ts); las muestras son dos fragmentos del
// blog de Jose (contenido público, el mismo de la voz `divulgador-tech` de la
// suite) y un post de cafetería.
//
// Post-F12.7: se escribió para el bake-off del tercer respaldo (ADR-004), que
// mide si el `generateObject` de cada candidato pasa los schemas de adapt.
//
// Uso: pnpm --filter @presencia/api sonda:voz
// La cadena sale de AI_MODEL_ADAPT (en la línea de comando, para medir un
// candidato sin tocar el .env). Imprime lo que destiló: hay que leerlo.
import { generateObject } from "ai";
import { AiService } from "../src/ai/ai.service.js";
import {
  DISTILL_SYSTEM,
  distillPrompt,
  limpiarVozDestilada,
  vozDelModeloSchema,
} from "../src/brand-voice/destilar.js";
import { registrarGasto, splitModelId } from "./gasto-local.js";

const SAMPLES = [
  "Imagínate que estás construyendo una casa con varios amigos. Cada uno trabaja en una habitación diferente (su rama o branch), pero antes de que alguien pueda conectar su habitación con el resto de la casa, necesita mostrarle a los demás lo que hizo. Eso es exactamente lo que hace una Pull Request.\n\nEn palabras cortas: Una persona propone cambios, otra(s) revisan, y al final se integran al proyecto principal.",
  "Una vez que hemos configurado nuestro proveedor principal para generar imágenes y sus fallbacks, ha llegado el momento de probar qué podemos hacer con esta capacidad del agente. Para los ejemplos utilizaré una fotografía que he tomado y capturas del reciente rediseño de esta página.\n\nComencemos 🚀",
];
const AVOID = "Nada de «gurú», ni prometer que vas a aprender a programar en un fin de semana.";

async function main(): Promise<void> {
  const ai = new AiService();
  const model = ai.resolveForTask("voice_distill");
  const start = Date.now();
  try {
    const { object, usage } = await generateObject({
      model: model.model,
      system: DISTILL_SYSTEM,
      schema: vozDelModeloSchema,
      prompt: distillPrompt({ samples: SAMPLES, avoid: AVOID }),
    });
    await registrarGasto({
      script: "sonda-voz",
      ...splitModelId(model.id),
      task: "post_adapt",
      inputTokens: usage.inputTokens ?? 0,
      outputTokens: usage.outputTokens ?? 0,
    });
    const voz = limpiarVozDestilada(object);
    const discarded = object.styleNotes.length - voz.styleNotes.length;
    console.log(
      `✅ voice_distill (${model.id}, ${String(Date.now() - start)} ms, ` +
        `${String(usage.inputTokens ?? 0)}+${String(usage.outputTokens ?? 0)} tokens)`,
    );
    console.log(JSON.stringify(voz, null, 2));
    if (discarded > 0) console.log(`(la limpieza descartó ${String(discarded)} rasgos)`);
    if (!voz.bannedExpressions.some((e) => /gur[uú]/i.test(e))) {
      console.log("⚠ no anotó «gurú» entre lo que nunca diría");
    }
  } catch (error) {
    console.log(
      `❌ voice_distill (${model.id}): ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
