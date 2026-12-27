import { useState } from "react";
import { startingGenerator, type ChatStreamBody } from "@presencia/shared";
import type { ComposerExtras } from "../components/chat/Composer.js";
import { useImagesConfig } from "./use-images-config.js";

// Lo que el creator prende en el menú ＋ para su próximo mensaje: «Buscar en la
// web» (F10.10) o «Crear una imagen» (2026-12-26). Uno a la vez: cada uno obliga
// una herramienta distinta, y prender el segundo apaga el primero. Una sola
// pieza para el chat y la pantalla de chat nuevo.

type Extra = "web" | "image";

/** Lo que viaja en el body del stream, o en el estado de navegación del chat nuevo. */
export type MessageExtras = Pick<ChatStreamBody, "webSearch" | "createImage">;

/** Sin nada prendido, `undefined`: el body va como siempre. */
export function extrasFor(
  on: Extra | null,
  generator: string | undefined,
): MessageExtras | undefined {
  if (on === "web") return { webSearch: true };
  // Sin la lista (no cargó), sin generador: el servidor usa el predeterminado.
  if (on === "image") return { createImage: generator ? { generator } : {} };
  return undefined;
}

export function useMessageExtras(chatId: string | null): {
  composer: ComposerExtras;
  /** Lo que se manda con el mensaje. */
  extras: MessageExtras | undefined;
  /** Al enviar: valen para un mensaje. */
  clear: () => void;
} {
  const config = useImagesConfig(chatId);
  const [on, setOn] = useState<Extra | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const generator = config ? startingGenerator({ chosen: picked }, config) : undefined;
  // El generador elegido se va con su chip: el que se quiere siempre se fija con
  // «Usar siempre», en el mismo selector.
  const turn = (extra: Extra) => (next: boolean) => {
    setOn(next ? extra : null);
    setPicked(null);
  };
  return {
    composer: {
      webSearch: { on: on === "web", onChange: turn("web") },
      createImage: {
        on: on === "image",
        onChange: turn("image"),
        percent: config?.generatePercent ?? null,
        generator:
          config && generator ? { value: generator, onChange: setPicked, config } : undefined,
      },
    },
    extras: extrasFor(on, generator),
    clear: () => {
      setOn(null);
      setPicked(null);
    },
  };
}
