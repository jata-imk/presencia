import type { UIMessage } from "ai";

// F12.9 PR2: el creator reenvió este mensaje a su bot, así que quizá lo escribió
// otra persona. Sus palabras no autorizan un cambio en la app (ADR-033) ni en la
// memoria, ni una imagen sin clic, y no se anotan en el Resumen de memoria. La
// marca va en la parte de texto y no en una columna, para que un reintento la
// conserve; ningún proveedor lee la llave `presencia`.

type Parts = UIMessage["parts"];

export function markForwarded(parts: Parts): Parts {
  return parts.map((part) =>
    part.type === "text"
      ? {
          ...part,
          providerMetadata: { ...part.providerMetadata, presencia: { forwarded: true } },
        }
      : part,
  );
}

export function isForwarded(message: Pick<UIMessage, "parts">): boolean {
  return message.parts.some(
    (part) => part.type === "text" && part.providerMetadata?.["presencia"]?.["forwarded"] === true,
  );
}
