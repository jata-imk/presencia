import {
  Check,
  Globe,
  ImagePlus,
  Mic,
  Paperclip,
  Palette,
  Plus,
  Send,
  Square,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import {
  ATTACHMENTS_PER_MESSAGE,
  ATTACHMENT_IMAGE_MIME_TYPES,
  ATTACHMENT_TEXT_EXTENSIONS,
  MAX_MESSAGE_CHARS,
  quotaPercentLabel,
  RESPONSE_STYLES,
} from "@presencia/shared";
import { pastedName, type PendingAttachment } from "../../lib/attachments/attachments.js";
import { attachmentsState } from "../../lib/attachments/use-attachments.js";
import { IS_MAC } from "../../lib/is-mac.js";
import { measureMessage } from "../../lib/use-message-input.js";
import type { VoiceControl } from "../../lib/voice/use-voice-note.js";
import { GeneratorPicker, type GeneratorControl } from "../images/GeneratorPicker.js";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { Tooltip } from "../ui/Tooltip.js";
import { AttachmentChip } from "./AttachmentChip.js";
import { MessageInput, type MessageInputHandle } from "./MessageInput.js";
import {
  ResponseStyleItem,
  ResponseStyleOptions,
  type ResponseStyleControl,
} from "./ResponseStyleMenu.js";
import { VoiceBar } from "./VoiceBar.js";

/** El atajo de "Subir fotos y archivos", como se escribe en cada sistema. */
const UPLOAD_SHORTCUT = IS_MAC ? "⌘U" : "Ctrl+U";

/** Lo que el selector de archivos ofrece: lo mismo que acepta la API (@presencia/shared). */
const ACCEPT = [
  ...ATTACHMENT_IMAGE_MIME_TYPES,
  "application/pdf",
  ".pdf",
  ...ATTACHMENT_TEXT_EXTENSIONS,
].join(",");

/** Los adjuntos del composer y sus acciones (lib/attachments/use-attachments.ts). */
export interface ComposerAttachments {
  items: PendingAttachment[];
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  onRetry: (key: string) => void;
}

/**
 * Lo que se prende en el menú ＋ para el próximo mensaje, uno a la vez. Se ve
 * como chip junto al ＋, y quien lo usa lo apaga al enviar
 * (lib/use-message-extras.ts). El que no llega, no aparece.
 */
export interface ComposerExtras {
  /** F10.10: obliga a buscar. */
  webSearch?: { on: boolean; onChange: (on: boolean) => void };
  /** 2026-12-26: el mensaje genera una imagen, sin otro clic. */
  createImage?: {
    on: boolean;
    onChange: (on: boolean) => void;
    /** Lo que cuesta una imagen; null si todavía no se sabe. */
    percent: number | null;
    /** Sin él, o con un solo generador, no hay selector: va el predeterminado. */
    generator?: GeneratorControl;
  };
}

/** Desde aquí se ve el contador de caracteres (F10.8.2). */
const COUNTER_FROM = Math.floor(MAX_MESSAGE_CHARS * 0.9);

// Caja de texto (Chat Conversation.html, StickyInput) — mismo componente en
// la conversación (`large=false`) y en la pantalla de nuevo chat
// (`large=true`, ver routes/chats.tsx), como en el mockup.
//
// El ＋ abre un menú: "Subir fotos y archivos" (F10.9, Claude Design "Chat
// Adjuntos" §1; también con Ctrl/⌘+U), lo que se prende para un mensaje
// (`ComposerExtras`) y «Estilo de respuesta», que se queda en el chat.
//
// El micrófono (2026-12-27) va junto a Enviar: al grabar, Enviar aparece casi
// bajo el mismo dedo. Tocar y tocar: se transcribe y se manda, sin revisar.
// Mientras hay una nota, su barra (VoiceBar) toma el lugar del ＋; el texto, los
// adjuntos y el chip siguen a la vista, porque se van en el mismo mensaje.
//
// Pegar (Ctrl/Cmd+V) y soltar sobre la columna terminan en el mismo `onAdd`. El
// estimado "≈ N créditos" del mockup no se pinta — no hay un endpoint de
// costo estimado antes de enviar (solo se conoce el costo real al terminar
// el turno, charge() en credits.service.ts, ADR-012); inventar un número
// sería fabricar dato, mismo criterio que TimeChips sin badges de %.
export function Composer({
  value,
  onChange,
  onSubmit,
  busy,
  onStop,
  placeholder = "Continúa la conversación…",
  large = false,
  inputRef,
  attachments,
  webSearch,
  createImage,
  voice,
  responseStyle,
}: ComposerExtras & {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  onStop: () => void;
  placeholder?: string;
  large?: boolean;
  /**
   * Para enfocar la caja desde afuera: al elegir una tarjeta de sugerencia, el
   * prompt se escribe en ella y el cursor se va ahí, para que el usuario pueda
   * ajustarlo antes de enviar.
   */
  inputRef?: Ref<MessageInputHandle>;
  /** Sin esto, Adjuntar se queda deshabilitado (Storybook, pantallas sin chat). */
  attachments?: ComposerAttachments;
  /** Sin esto no hay micrófono. */
  voice?: VoiceControl;
  /** F12.9 PR4: cómo contesta el asistente en este chat. No se va al enviar. */
  responseStyle?: ResponseStyleControl;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Pasarse del tope se avisa con el contador y no deja enviar.
  const { length, tooLong } = measureMessage(value);
  const hasText = length > 0;
  const items = attachments?.items ?? [];
  const { parts, uploading, blocked: withErrors, tooHeavy } = attachmentsState(items);
  const blocked = withErrors || tooHeavy;
  const full = items.length >= ATTACHMENTS_PER_MESSAGE;
  // Se puede mandar solo con adjuntos, pero no mientras suben o con uno en
  // error: el envío saldría sin él y el creator creería que lo mandó. Con «Crear
  // una imagen» hace falta decir cuál: una foto sola no es un pedido, y esto cobra.
  const needsText = createImage?.on === true;
  const note = voice?.note.state ?? "idle";
  const voiceActive = note !== "idle";
  // Grabando, o detenida sola con algo que mandar.
  const holdsNote = note === "recording" || note === "stopped";
  // Un aviso no estorba para escribir: se puede mandar texto, y el aviso se va.
  const onlyNotice = note === "blocked" || note === "silent";
  // Con una que falló, también: la nota se queda, por si se reintenta después.
  // Lo dicho es el texto: con una nota, «Crear una imagen» ya tiene su pedido.
  const canSendVoice = holdsNote && !busy && !tooLong && !uploading && !blocked;
  const canSend =
    (hasText || (parts.length > 0 && !needsText)) && !tooLong && !uploading && !blocked;
  const sendable = holdsNote ? canSendVoice : canSend;
  const hint = withErrors
    ? "Quita los archivos con error para enviar"
    : tooHeavy
      ? "Estos archivos juntos son demasiado largos: quita alguno o mándalo en otro mensaje"
      : uploading
        ? "Esperando a que terminen de subir…"
        : !hasText && parts.length > 0 && !voiceActive
          ? needsText
            ? "Escribe qué imagen quieres"
            : "Puedes enviar solo los archivos"
          : null;

  // Al empezar a grabar, Enter y la barra mandan la nota; en un teléfono, además
  // se guarda el teclado.
  const sendRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (note === "recording") sendRef.current?.focus();
  }, [note]);

  function submit() {
    if (canSendVoice) voice?.onSend();
    else if (!holdsNote && note !== "transcribing" && canSend && !busy) {
      if (onlyNotice) voice?.onDiscard();
      onSubmit();
    }
  }

  function addFiles(files: File[]) {
    if (files.length > 0) attachments?.onAdd(files);
  }

  function handlePaste(e: ClipboardEvent) {
    if (!attachments) return;
    // El texto del portapapeles sigue a la caja (no se previene nada); los
    // archivos (una captura, una imagen copiada de una página) se adjuntan.
    const files = Array.from(e.clipboardData.files).map((file) => {
      const name = pastedName(file);
      return name === file.name ? file : new File([file], name, { type: file.type });
    });
    addFiles(files);
  }

  function handlePick(e: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(e.target.files ?? []));
    // Vaciado: así se puede volver a elegir el mismo archivo después de quitarlo.
    e.target.value = "";
  }

  // Ctrl/⌘+U abre el selector, como en Claude. Con el composer en pantalla y
  // no con el foco en la caja: el atajo sirve también leyendo la conversación.
  // preventDefault: en Chrome es "ver código fuente", y también con 10
  // archivos (el atajo no cambia de significado al llegar al límite).
  useEffect(() => {
    if (!attachments) return;
    function onKey(e: globalThis.KeyboardEvent) {
      if (!(IS_MAC ? e.metaKey : e.ctrlKey) || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== "u" || e.repeat || e.isComposing) return;
      // Un modal abierto (programar, una card) o el foco en otro campo (el
      // renombrar del sidebar): el atajo no es de ahí.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const active = document.activeElement;
      if (
        !boxRef.current?.contains(active) &&
        active instanceof HTMLElement &&
        (active.isContentEditable || active.tagName === "INPUT" || active.tagName === "TEXTAREA")
      ) {
        return;
      }
      e.preventDefault();
      if (!full) fileInputRef.current?.click();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [attachments, full]);

  const style = responseStyle?.value ?? null;
  const chips = (
    <>
      {responseStyle && style && (
        <ExtraChip
          icon={Palette}
          label={RESPONSE_STYLES[style].name}
          removeLabel={`Quitar el estilo ${RESPONSE_STYLES[style].name}`}
          extra={{ on: true, onChange: () => responseStyle.onChange(null) }}
        />
      )}
      {webSearch?.on && <ExtraChip icon={Globe} label="Buscar en la web" extra={webSearch} />}
      {createImage?.on && (
        <>
          <ExtraChip icon={ImagePlus} label="Crear una imagen" short="Imagen" extra={createImage} />
          <span className="ml-1 inline-flex">
            <GeneratorPicker control={createImage.generator} />
          </span>
        </>
      )}
    </>
  );

  return (
    <div className="relative w-full">
      {busy && (
        <div className="absolute -top-11 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={onStop}
            className="flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-fg shadow-md transition-colors hover:bg-secondary-hover"
          >
            <span className="size-2.5 rounded-xs bg-error" />
            Detener generación
          </button>
        </div>
      )}

      <div
        className={`overflow-hidden rounded-xl border bg-card shadow-xs transition-colors ${
          hasText || items.length > 0 ? "border-line-focus shadow-md" : "border-line"
        }`}
      >
        {items.length > 0 && attachments && (
          // Desktop: envuelven en filas (con 10, dos a la vista y el resto con
          // scroll). Móvil: una sola fila con scroll horizontal.
          <div className="px-2 pt-2 sm:px-2.5 sm:pt-2.5">
            <div
              className={`flex [scrollbar-width:none] items-start gap-1.5 overflow-x-auto sm:[scrollbar-width:thin] sm:flex-wrap sm:gap-2 sm:overflow-x-visible ${
                full ? "sm:max-h-[112px] sm:overflow-y-auto" : ""
              }`}
            >
              {items.map((item) => (
                <AttachmentChip
                  key={item.key}
                  item={item}
                  onRemove={() => attachments.onRemove(item.key)}
                  onRetry={() => attachments.onRetry(item.key)}
                />
              ))}
            </div>
          </div>
        )}
        {/* Quieta mientras se transcribe: la nota se va con lo que haya aquí, y
            saldría a medias lo que se estuviera escribiendo. */}
        <div
          ref={boxRef}
          onPaste={handlePaste}
          inert={note === "transcribing"}
          className={`${large ? "px-4 py-3.5" : "px-3.5 py-3"} ${note === "transcribing" ? "opacity-60" : ""}`}
        >
          <MessageInput
            ref={inputRef}
            label="Mensaje"
            value={value}
            onChange={onChange}
            onSubmit={submit}
            placeholder={
              createImage?.on
                ? "Describe la imagen que quieres…"
                : webSearch?.on
                  ? "Escribe qué quieres que busque…"
                  : items.length > 0 && !hasText
                    ? "Agrega un mensaje (opcional)…"
                    : placeholder
            }
            className={
              large ? "min-h-7 text-[15px] leading-[1.5]" : "min-h-6 text-[14px] leading-[1.5]"
            }
          />
        </div>
        {/* Fuera de la fila de abajo: Ctrl/⌘+U también sirve mientras se graba. */}
        {attachments && (
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT}
            onChange={handlePick}
            className="hidden"
            tabIndex={-1}
            aria-hidden
          />
        )}
        {voiceActive && (webSearch?.on || createImage?.on || style) && (
          <div className="flex flex-wrap items-center gap-0.5 px-2.5 pb-1.5">{chips}</div>
        )}
        <div className="flex items-center gap-0.5 border-t border-line-subtle px-2.5 py-1.5">
          {voiceActive && voice ? (
            <VoiceBar voice={voice} />
          ) : (
            <>
              {/* `flex-wrap`: en un teléfono angosto el selector baja de línea antes
              que empujar el botón de enviar fuera de la caja. */}
              <div className="flex min-w-0 flex-wrap items-center gap-0.5">
                {/* El ＋ abre un menú y no el selector directo (QA de Jose, 2026-10-20). */}
                {/* Sin tooltip: se quedaba asomado detrás del menú abierto, y el
                menú ya dice qué hay adentro. */}
                <Menu placement="top-start">
                  <Menu.Trigger
                    aria-label="Agregar archivos y más"
                    className="flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary-hover hover:text-fg aria-expanded:bg-secondary-hover aria-expanded:text-fg"
                  >
                    <Plus size={16} strokeWidth={1.75} />
                  </Menu.Trigger>
                  <Menu.Content className={`${MENU_CONTENT_CLASS} w-80`}>
                    <AddMenu responseStyle={responseStyle}>
                      <Menu.Item
                        className={`${MENU_ITEM_CLASS} items-start`}
                        disabled={!attachments || full}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Paperclip size={14} className="mt-0.5" aria-hidden />
                        <span className="flex flex-1 flex-col">
                          Subir fotos y archivos
                          {/* Lo único que dice que se puede soltar o pegar; con 10, el
                        porqué de que esté apagado (un `title` en un botón
                        deshabilitado no se ve en casi ningún navegador). */}
                          <span className="text-[11.5px] text-fg-muted">
                            {full
                              ? `Ya tienes ${String(ATTACHMENTS_PER_MESSAGE)}: es el límite por mensaje`
                              : "También puedes arrastrarlos o pegarlos"}
                          </span>
                        </span>
                        <kbd className="mt-0.5 font-display text-[11px] font-medium text-fg-muted">
                          {UPLOAD_SHORTCUT}
                        </kbd>
                      </Menu.Item>
                      {createImage && (
                        <ExtraItem icon={ImagePlus} label="Crear una imagen" extra={createImage}>
                          {createImage.percent === null
                            ? "Se genera al enviar"
                            : `Se genera al enviar · ${quotaPercentLabel(createImage.percent)}`}
                        </ExtraItem>
                      )}
                      {webSearch && (
                        <ExtraItem icon={Globe} label="Buscar en la web" extra={webSearch}>
                          Para algo reciente: precios, horarios, noticias
                        </ExtraItem>
                      )}
                    </AddMenu>
                  </Menu.Content>
                </Menu>
                {chips}
              </div>
              {items.length > 0 && (
                // Con el chip y el selector no cabe en móvil: ahí solo sale al llegar
                // al límite, y los archivos se ven arriba.
                <span
                  className={`ml-1.5 font-display text-[11.5px] font-semibold whitespace-nowrap ${
                    full ? "text-warning-fg" : "text-fg-muted"
                  } ${createImage?.on && !full ? "hidden sm:inline" : ""}`}
                >
                  {items.length}/{ATTACHMENTS_PER_MESSAGE}
                  <span className="hidden sm:inline">{full ? " · límite por mensaje" : ""}</span>
                </span>
              )}
              <div className="flex-1" />
            </>
          )}
          {hint && (
            <span
              className={`mr-2 hidden text-xs whitespace-nowrap sm:inline ${
                blocked ? "text-error-fg" : "text-fg-muted"
              }`}
            >
              {hint}
            </span>
          )}
          {length >= COUNTER_FROM && (
            <span
              aria-live="polite"
              className={`mr-2 text-xs tabular-nums ${tooLong ? "text-error" : "text-fg-muted"}`}
            >
              {tooLong
                ? `Te pasas por ${excess(length - MAX_MESSAGE_CHARS)}`
                : `${length.toLocaleString("es-MX")} / ${MAX_MESSAGE_CHARS.toLocaleString("es-MX")}`}
            </span>
          )}
          {voice && (!voiceActive || note === "blocked") && (
            <Tooltip label="Grabar una nota de voz">
              <button
                type="button"
                aria-label="Grabar una nota de voz"
                // Con un turno en curso no se puede mandar, ni escrito ni hablado.
                disabled={busy}
                onClick={voice.onStart}
                className="mr-1 flex size-[30px] shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary-hover hover:text-fg disabled:opacity-50"
              >
                <Mic size={16} strokeWidth={1.75} />
              </button>
            </Tooltip>
          )}
          {busy ? (
            <button
              type="button"
              aria-label="Detener generación"
              onClick={onStop}
              className="flex size-[30px] shrink-0 items-center justify-center rounded-md bg-error"
            >
              <Square size={11} strokeWidth={2} className="fill-white text-white" />
            </button>
          ) : holdsNote || !voiceActive || onlyNotice || (note === "failed" && canSend) ? (
            <button
              ref={sendRef}
              type="button"
              aria-label={holdsNote ? "Enviar nota de voz" : "Enviar mensaje"}
              disabled={!sendable}
              onClick={submit}
              className={`flex size-[30px] shrink-0 items-center justify-center rounded-md transition-all ${
                sendable ? "scale-100 bg-primary opacity-100" : "scale-95 bg-secondary opacity-50"
              }`}
            >
              <Send
                size={14}
                strokeWidth={2}
                className={sendable ? "text-primary-fg" : "text-fg-muted"}
              />
            </button>
          ) : null}
        </div>
        {hint && (
          <div
            className={`px-3.5 pb-2 text-[11.5px] sm:hidden ${blocked ? "text-error-fg" : "text-fg-muted"}`}
          >
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

type Extra = { on: boolean; onChange: (on: boolean) => void };

/**
 * Lo de adentro del ＋: los items de siempre y, al tocar «Estilo de respuesta», sus
 * opciones en el mismo lugar. Un submenú al lado no cabe en un teléfono. Vive dentro
 * de `Menu.Content` para que cerrar el menú lo regrese al principio.
 */
function AddMenu({
  responseStyle,
  children,
}: {
  responseStyle?: ResponseStyleControl;
  children: ReactNode;
}) {
  // `null`: todavía no entra a las opciones. Al volver de ellas, el item toma el foco.
  const [choosing, setChoosing] = useState<boolean | null>(null);
  if (!responseStyle) return children;
  if (choosing) {
    return <ResponseStyleOptions control={responseStyle} onBack={() => setChoosing(false)} />;
  }
  return (
    <>
      {children}
      <div className="mx-1 my-1 border-t border-line-subtle" role="separator" />
      <ResponseStyleItem
        value={responseStyle.value}
        autoFocus={choosing === false}
        onOpen={() => setChoosing(true)}
      />
    </>
  );
}

/** Su ítem del menú ＋. Al elegirlo se cierra el menú: lo que queda a la vista es el chip. */
function ExtraItem({
  icon: Icon,
  label,
  extra,
  children,
}: {
  icon: LucideIcon;
  label: string;
  extra: Extra;
  /** Para qué sirve, mientras está apagado. */
  children: ReactNode;
}) {
  return (
    <Menu.Item
      className={`${MENU_ITEM_CLASS} items-start`}
      onClick={() => extra.onChange(!extra.on)}
    >
      <Icon size={14} className="mt-0.5" aria-hidden />
      <span className="flex flex-1 flex-col">
        {label}
        <span className="text-[11.5px] text-fg-muted">
          {extra.on ? "Activado para este mensaje: tócalo para quitarlo" : children}
        </span>
      </span>
      {extra.on && <Check size={14} className="mt-0.5 text-accent" aria-hidden />}
    </Menu.Item>
  );
}

/**
 * Prendido para este mensaje. `short`: el nombre en móvil, sin ícono, para el que
 * comparte la línea con su selector (caben los dos desde 360 px).
 */
function ExtraChip({
  icon: Icon,
  label,
  short,
  removeLabel = `Quitar ${label}`,
  extra,
}: {
  icon: LucideIcon;
  label: string;
  short?: string;
  removeLabel?: string;
  extra: Extra;
}) {
  return (
    <span className="ml-0.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-ai-border bg-ai-bg pr-1 pl-2.5 font-display text-[12.5px] font-semibold whitespace-nowrap text-fg">
      <Icon
        size={13}
        strokeWidth={2}
        className={`text-ai ${short ? "hidden sm:block" : ""}`}
        aria-hidden
      />
      {short ? (
        <>
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        label
      )}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={() => extra.onChange(false)}
        className="flex size-5 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg"
      >
        <X size={12} strokeWidth={2} />
      </button>
    </span>
  );
}

function excess(count: number): string {
  return count === 1 ? "1 carácter" : `${count.toLocaleString("es-MX")} caracteres`;
}
