import type { AttachmentKind, SharedMessage, SharedPart } from "@presencia/shared";
import { MessageAI } from "../chat/MessageAI.js";
import { MessageUser } from "../chat/MessageUser.js";
import { SharedImages, SharedPublication } from "./SharedPublication.js";

// La conversación de un chat compartido (F12.9 PR7, ADR-034). La misma pieza en
// la vista previa y en la página pública: lo que su dueño revisa es lo que se
// ve. Solo recibe la copia, nunca el chat.

const MEDIA_TYPE: Record<AttachmentKind, string> = {
  image: "image/png",
  pdf: "application/pdf",
  text: "text/plain",
};

export function SharedChatView({
  messages,
  fileUrl,
}: {
  messages: readonly SharedMessage[];
  /** De dónde abre un archivo de la copia: su dueño con sesión, un visitante con el enlace. */
  fileUrl: (fileId: string) => string;
}) {
  // El índice como llave: la copia no trae ids y no cambia de orden.
  return (
    <div className="flex flex-col gap-6">
      {messages.map((message, i) =>
        message.role === "user" ? (
          <UserMessage key={i} parts={message.parts} fileUrl={fileUrl} />
        ) : (
          <div key={i} className="flex flex-col gap-3">
            {message.parts.map((part, j) => (
              <AssistantPart key={j} part={part} fileUrl={fileUrl} />
            ))}
          </div>
        ),
      )}
    </div>
  );
}

function UserMessage({
  parts,
  fileUrl,
}: {
  parts: readonly SharedPart[];
  fileUrl: (fileId: string) => string;
}) {
  return (
    <MessageUser
      text={parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n")}
      files={parts.flatMap((part) =>
        part.type === "file"
          ? [
              {
                type: "file" as const,
                url: fileUrl(part.id),
                filename: part.name,
                mediaType: MEDIA_TYPE[part.kind],
              },
            ]
          : [],
      )}
      filesOrigin="de este chat"
    />
  );
}

function AssistantPart({
  part,
  fileUrl,
}: {
  part: SharedPart;
  fileUrl: (fileId: string) => string;
}) {
  switch (part.type) {
    case "text":
      return <MessageAI text={part.text} streaming={false} />;
    case "publication":
      return <SharedPublication publication={part} fileUrl={fileUrl} />;
    case "image":
      return (
        <SharedImages
          images={[{ id: part.id, src: fileUrl(part.id), alt: "Imagen hecha en el chat" }]}
        />
      );
    case "file":
      return null;
  }
}
