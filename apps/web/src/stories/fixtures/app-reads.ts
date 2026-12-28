import type { AppView, HelpTopic } from "@presencia/shared";

// Lo que el asistente consultó de Presencia (F12.9 PR3): las partes de
// `ver_en_presencia` y `ayuda_presencia`, como las guarda la API. A la web solo le
// importa qué se consultó y cómo salió: el texto es para el modelo.

type State = "output-available" | "input-available" | "output-error";

export const revision = (
  que: AppView,
  { state = "output-available", ok = true }: { state?: State; ok?: boolean } = {},
) => ({
  type: "tool-ver_en_presencia",
  toolCallId: `ver-${que}`,
  state,
  input: { que },
  ...(state === "output-available"
    ? {
        output: ok
          ? { estado: "ok", que, texto: "", consultadoEn: "2026-12-27T18:00:00.000Z" }
          : { estado: "no_disponible", que },
      }
    : {}),
  ...(state === "output-error" ? { errorText: "falló" } : {}),
});

export const ayuda = (temas: HelpTopic[], state: State = "output-available") => ({
  type: "tool-ayuda_presencia",
  toolCallId: `ayuda-${temas.join("-")}`,
  state,
  input: { temas },
  ...(state === "output-available" ? { output: { temas } } : {}),
});
