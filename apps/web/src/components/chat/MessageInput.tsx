import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";
import { flushSync } from "react-dom";
import { isSubmitKey, useAutoGrow } from "../../lib/use-message-input.js";
import type { LiveMarkdownInput } from "./LiveMarkdownInput.js";

// La caja donde se escribe un mensaje: la del compositor y la de «Editar».
//
// La base es un <textarea>. En una computadora se descarga aparte otra caja, que
// muestra el formato mientras escribes (LiveMarkdownInput.tsx), y toma su lugar con el
// texto, el cursor y el foco como estaban. En un teléfono se queda el <textarea>: su
// teclado y su menú al seleccionar ya están hechos para él. También se queda si la
// descarga falla. El porqué de cada cosa está en ADR-032.

export interface MessageInputHandle {
  /** Pone el foco en la caja, con el cursor al final. */
  focusAtEnd: () => void;
}

export interface MessageInputProps {
  ref?: Ref<MessageInputHandle>;
  /** Cómo se llama la caja en un lector de pantalla. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Con Enter. Shift+Enter baja de renglón. */
  onSubmit: () => void;
  onEscape?: () => void;
  placeholder?: string;
  /** Tamaño de letra, interlineado y alto mínimo: los mismos en las dos cajas. */
  className?: string;
}

/** Lo que el <textarea> tenía al cambiarlo por la otra caja. */
export interface Takeover {
  anchor: number;
  head: number;
  hasFocus: boolean;
}

type LiveInput = typeof LiveMarkdownInput;

/** Ya descargada: la siguiente caja la usa desde el principio. */
let loaded: LiveInput | undefined;

async function loadLiveInput(): Promise<LiveInput | undefined> {
  try {
    loaded = (await import("./LiveMarkdownInput.js")).LiveMarkdownInput;
  } catch {
    // Sin red, o con la página abierta desde antes de un deploy: se queda el <textarea>.
  }
  return loaded;
}

/** Con mouse o trackpad. */
const isDesktop = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function MessageInput(props: MessageInputProps) {
  const [live, setLive] = useState<{ Input: LiveInput; takeover?: Takeover } | undefined>(() =>
    loaded && isDesktop() ? { Input: loaded } : undefined,
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || !isDesktop()) return;
    let isMounted = true;
    let isComposing = false;
    let onComposed: (() => void) | undefined;
    const compositionStart = () => {
      isComposing = true;
    };
    const compositionEnd = () => {
      isComposing = false;
      // Un turno después: en Firefox, el `input` de esa letra llega al final.
      if (onComposed) setTimeout(onComposed);
    };
    textarea.addEventListener("compositionstart", compositionStart);
    textarea.addEventListener("compositionend", compositionEnd);

    void loadLiveInput().then(function takeOver(Input) {
      if (!Input || !isMounted) return;
      if (isComposing) {
        // A medio acento, o con un IME, cambiarla perdería la letra.
        onComposed = () => takeOver(Input);
        return;
      }
      const { selectionStart, selectionEnd, selectionDirection } = textarea;
      const isBackward = selectionDirection === "backward";
      const takeover = {
        anchor: isBackward ? selectionEnd : selectionStart,
        head: isBackward ? selectionStart : selectionEnd,
        hasFocus: document.activeElement === textarea,
      };
      // De una vez: entre leer el cursor y cambiar de caja no cabe otra tecla.
      flushSync(() => setLive({ Input, takeover }));
    });
    return () => {
      isMounted = false;
      textarea.removeEventListener("compositionstart", compositionStart);
      textarea.removeEventListener("compositionend", compositionEnd);
    };
  }, []);

  if (live) return <live.Input {...props} takeover={live.takeover} />;
  return <PlainInput {...props} textareaRef={textareaRef} />;
}

function PlainInput({
  ref,
  textareaRef,
  label,
  value,
  onChange,
  onSubmit,
  onEscape,
  placeholder,
  className = "",
}: MessageInputProps & { textareaRef: RefObject<HTMLTextAreaElement | null> }) {
  useAutoGrow(textareaRef, value);

  useImperativeHandle(
    ref,
    () => ({
      focusAtEnd() {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
      },
    }),
    [textareaRef],
  );

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (isSubmitKey(e.nativeEvent)) {
          e.preventDefault();
          onSubmit();
        } else if (e.key === "Escape" && onEscape) {
          e.preventDefault();
          onEscape();
        }
      }}
      aria-label={label}
      placeholder={placeholder}
      rows={1}
      className={`block w-full resize-none bg-transparent text-fg outline-none placeholder:text-fg-muted ${className}`}
    />
  );
}
