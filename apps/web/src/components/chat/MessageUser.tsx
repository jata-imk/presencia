import { MAX_MESSAGE_CHARS, type ExternalChannel } from "@presencia/shared";
import type { FileUIPart } from "ai";
import { Copy, Mic, Paperclip, Pencil, Send } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { formatMinSec } from "../../lib/format-duration.js";
import { isSubmitKey, measureMessage, useAutoGrow } from "../../lib/use-message-input.js";
import { MessageAttachments } from "./MessageAttachments.js";
import { UserMarkdown } from "./UserMarkdown.js";

// Burbuja del usuario (Chat Conversation.html, MessageUser). Plum con texto
// blanco en claro; en oscuro el mockup invierte a Blush Pop con texto plum
// — exactamente lo que --interactive-primary/--interactive-primary-fg ya
// hacen (design-tokens.md, "el CTA primario invierte en dark"), así que se
// reusan esos tokens en vez de crear --bubble-user-* nuevos.
//
// Sin timestamp: el UIMessage que sirve la API no trae createdAt por
// mensaje (chat.service.ts toUIMessage() solo manda id/role/parts) —
// mostrar "hace 3 min" inventado violaría la regla de no fabricar datos
// (mismo criterio que TimeChips sin badges de % falsos).
//
// F10.8.2: el ÚLTIMO mensaje se puede editar, en la misma burbuja (como
// ChatGPT y Claude). Enviar reemplaza el mensaje y su respuesta: es ese turno
// de nuevo, no uno más. Los anteriores no: editarlos borraría todo lo que vino
// después.
//
// F10.9: un mensaje puede traer adjuntos (y nada de texto): van arriba, dentro
// de la misma burbuja (Claude Design "Chat Adjuntos" §4).
//
// F11 PR7a: un mensaje que llegó como nota de voz lleva arriba "Nota de voz ·
// 0:42" y el canal (Claude Design "Chat Telegram" §2.3). Sin botón para
// escucharla: el audio no se guarda, el texto es la transcripción.
//
// El texto se ve con formato (UserMarkdown). Copiar y Editar usan `text`: lo
// que se escribió, con sus símbolos. Lo que llegó por otro canal va tal cual:
// en Telegram el formato es de Telegram (aquí solo llega el texto), y las
// marcas de una transcripción no las puso nadie.
export function MessageUser({
  text,
  files = [],
  voice,
  channel,
  canEdit = false,
  editing = false,
  onEdit,
  onCancelEdit,
  onSubmitEdit,
}: {
  text: string;
  /** F10.9: los adjuntos del mensaje (partes `file`). */
  files?: FileUIPart[];
  /** F11: llegó como nota de voz, de tantos segundos. */
  voice?: { seconds: number };
  /** F11: el canal por el que llegó, si no fue la web. */
  channel?: ExternalChannel;
  /** El último mensaje y sin turno en curso. */
  canEdit?: boolean;
  editing?: boolean;
  onEdit?: () => void;
  onCancelEdit?: () => void;
  onSubmitEdit?: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const editable = canEdit && onEdit !== undefined;

  function handleCopy() {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  if (editing && onCancelEdit && onSubmitEdit) {
    return (
      <EditBubble
        initial={text}
        attachments={files.length}
        onCancel={onCancelEdit}
        onSubmit={onSubmitEdit}
      />
    );
  }

  const hasFiles = files.length > 0;

  return (
    <div className="group flex flex-col items-end gap-1">
      <div
        className={`relative max-w-[88%] sm:max-w-[72%] ${hasFiles ? "w-[248px] sm:w-[348px]" : ""}`}
      >
        <div
          className={`rounded-[12px_12px_3px_12px] bg-primary shadow-sm ${
            hasFiles ? "flex flex-col gap-1 p-1" : "px-[15px] py-[11px]"
          }`}
        >
          {voice && <VoiceHeader seconds={voice.seconds} channel={channel} />}
          {hasFiles && <MessageAttachments files={files} />}
          {text && (
            <div className={hasFiles ? "px-[11px] pt-1.5 pb-[7px]" : undefined}>
              {voice || channel ? (
                <p className="text-[14px] leading-[1.55] whitespace-pre-wrap text-primary-fg">
                  {text}
                </p>
              ) : (
                <UserMarkdown text={text} />
              )}
            </div>
          )}
        </div>
        {/* Con mouse y espacio, en hover a la izquierda de la burbuja. */}
        <div className="absolute top-1 right-full mr-2 hidden gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 sm:pointer-fine:flex">
          {text && (
            <BubbleAction label={copied ? "Copiado" : "Copiar mensaje"} onClick={handleCopy}>
              <Copy size={12} strokeWidth={1.75} />
            </BubbleAction>
          )}
          {editable && (
            <BubbleAction label="Editar mensaje" onClick={onEdit}>
              <Pencil size={12} strokeWidth={1.75} />
            </BubbleAction>
          )}
        </div>
      </div>
      {/* Sin hover (táctil) o sin espacio a la izquierda (angosto): debajo de la
          burbuja. Copiar aparece al tocarla; el último mensaje los muestra
          siempre, porque ahí está "Editar". */}
      <div
        className={`flex gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 sm:pointer-fine:hidden ${
          editable ? "" : "opacity-0"
        }`}
      >
        {text && (
          <BelowAction label={copied ? "Copiado" : "Copiar"} onClick={handleCopy}>
            <Copy size={12} strokeWidth={1.75} aria-hidden />
          </BelowAction>
        )}
        {editable && (
          <BelowAction label="Editar" onClick={onEdit}>
            <Pencil size={12} strokeWidth={1.75} aria-hidden />
          </BelowAction>
        )}
      </div>
    </div>
  );
}

const CHANNEL_LABELS: Record<ExternalChannel, string> = {
  telegram: "Telegram",
  whatsapp: "WhatsApp",
};

/** "🎙 Nota de voz · 0:42 … ➤ Telegram", con un divisor arriba del texto. */
function VoiceHeader({ seconds, channel }: { seconds: number; channel?: ExternalChannel }) {
  return (
    <div className="mb-2 flex items-center gap-1.5 border-b border-primary-divider pb-2 font-display text-[12px] font-semibold text-primary-fg">
      <Mic size={13} strokeWidth={2} aria-hidden />
      <span>Nota de voz · {formatMinSec(seconds)}</span>
      {channel && (
        <span className="ml-auto inline-flex items-center gap-1 pl-3 font-medium text-primary-fg-muted">
          <Send size={11} strokeWidth={2} aria-hidden />
          {CHANNEL_LABELS[channel]}
        </span>
      )}
    </div>
  );
}

function BubbleAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md border border-line bg-card text-fg-muted shadow-sm transition-colors hover:text-fg"
    >
      {children}
    </button>
  );
}

function BelowAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-fg-secondary hover:text-fg"
    >
      {children}
      {label}
    </button>
  );
}

/** La burbuja en modo edición: Enter envía, Shift+Enter es salto de línea, Esc cancela. */
function EditBubble({
  initial,
  attachments,
  onCancel,
  onSubmit,
}: {
  initial: string;
  /** F10.9: cuántos adjuntos tiene el mensaje: se quedan igual al editar. */
  attachments: number;
  onCancel: () => void;
  onSubmit: (text: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const measured = measureMessage(value);
  const { tooLong } = measured;
  // Con adjuntos, el texto puede quedar vacío: el mensaje sigue teniendo algo.
  const canSend = measured.canSend || (attachments > 0 && !tooLong);
  useAutoGrow(ref, value);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, []);

  // Sin cambios no hay nada que reemplazar: volver a correr el turno cobraría
  // y borraría los borradores de la respuesta por nada.
  function submit() {
    if (!canSend) return;
    if (value.trim() === initial.trim()) onCancel();
    else onSubmit(value.trim());
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    } else if (isSubmitKey(e)) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex justify-end">
      <div className="w-full max-w-[88%] rounded-xl border border-line-focus bg-card p-3 shadow-md sm:max-w-[72%]">
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Editar mensaje"
          rows={1}
          className="w-full resize-none bg-transparent text-[14px] leading-[1.55] text-fg outline-none"
        />
        <div className="mt-2 flex items-center justify-end gap-2">
          {attachments > 0 && !tooLong && (
            <span className="mr-auto inline-flex items-center gap-1 text-xs text-fg-muted">
              <Paperclip size={12} aria-hidden />
              {attachments === 1
                ? "El adjunto se queda igual"
                : `Los ${String(attachments)} adjuntos se quedan igual`}
            </span>
          )}
          {tooLong && (
            <span className="mr-auto text-xs text-error">
              Te pasas del máximo de {MAX_MESSAGE_CHARS.toLocaleString("es-MX")} caracteres
            </span>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-md px-3 text-xs font-semibold text-fg-secondary hover:bg-surface hover:text-fg"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={submit}
            className="h-8 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg disabled:opacity-50"
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}
