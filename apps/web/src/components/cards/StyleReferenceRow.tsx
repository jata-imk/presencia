import { useState } from "react";
import { BookOpen, ChevronDown, ImageOff, Images, Paperclip, X } from "lucide-react";
import { STYLE_REFERENCE_GONE } from "@presencia/shared";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { ChatImagePicker, type ChatImageSource } from "./ChatImagePicker.js";
import { LibraryPicker, type LibraryImageSource } from "./LibraryPicker.js";

// La imagen de la que las de la card toman el estilo (2026-12-24): la que puso
// el asistente al crear el borrador, o la que elige aquí el creator. Una por
// card: en un carrusel vale para todos los slides, así que vive en su barra. No
// genera nada ni toca las imágenes que ya hay; se usa en la siguiente.

export interface StyleReferenceControl {
  /** La que tiene puesta; null si ninguna. */
  current: {
    src: string;
    /** Ya no está: no se genera hasta elegir otra o quitarla. */
    gone: boolean;
  } | null;
  /** Un cambio en camino. */
  saving: boolean;
  /** De dónde se elige. Sin chat, solo de Biblioteca. */
  fromChat?: ChatImageSource;
  fromLibrary: LibraryImageSource;
  /** Quitarla. Resuelve `true` si se quitó (el toast ya avisó si no). */
  remove: () => Promise<boolean>;
}

const CHIP_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-card px-3 font-display text-xs font-semibold text-fg hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:border-line-focus aria-expanded:bg-tint-plum";
const LINK_CLASS =
  "inline-flex min-h-8 items-center gap-0.5 rounded-md px-1.5 text-xs font-semibold text-accent hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50";

/** Elegirla: de este chat o de Biblioteca, con los selectores de siempre. */
function PickMenu({
  control,
  label,
  className,
  disabled,
}: {
  control: StyleReferenceControl;
  label: string;
  className: string;
  disabled: boolean;
}) {
  const [picking, setPicking] = useState<"chat" | "library" | null>(null);
  const { fromChat, fromLibrary } = control;
  const first = control.current === null;
  return (
    <>
      <Menu placement="bottom-start">
        <Menu.Trigger disabled={disabled} className={className}>
          {first && <Images size={13} aria-hidden />}
          {label}
          <ChevronDown size={12} aria-hidden />
        </Menu.Trigger>
        <Menu.Content className={`${MENU_CONTENT_CLASS} w-52`}>
          {fromChat && (
            <Menu.Item className={MENU_ITEM_CLASS} onClick={() => setPicking("chat")}>
              <Paperclip size={14} aria-hidden />
              De este chat
            </Menu.Item>
          )}
          <Menu.Item className={MENU_ITEM_CLASS} onClick={() => setPicking("library")}>
            <BookOpen size={14} aria-hidden />
            De Biblioteca
          </Menu.Item>
        </Menu.Content>
      </Menu>
      {picking === "chat" && fromChat && (
        <ChatImagePicker source={fromChat} onClose={() => setPicking(null)} />
      )}
      {picking === "library" && (
        <LibraryPicker source={fromLibrary} onClose={() => setPicking(null)} />
      )}
    </>
  );
}

/** Su miniatura, o el ícono si ya no está. */
export function StyleReferenceThumb({
  current,
  className,
}: {
  current: { src: string; gone: boolean };
  className: string;
}) {
  // Recuerda CUÁL falló: al cambiarla, la nueva vuelve a intentar.
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-secondary ring-1 ring-line ${className}`}
    >
      {current.gone || broken === current.src ? (
        <ImageOff size={13} aria-hidden className="text-fg-muted" />
      ) : (
        <img
          src={current.src}
          alt=""
          className="size-full object-cover"
          onError={() => setBroken(current.src)}
        />
      )}
    </span>
  );
}

export function StyleReferenceRow({
  control,
  disabled = false,
}: {
  control: StyleReferenceControl;
  /** La card está ocupada (generando, subiendo). */
  disabled?: boolean;
}) {
  const { current } = control;
  const off = disabled || control.saving;
  if (!current) {
    return (
      <PickMenu
        control={control}
        label="Usar el estilo de una imagen"
        className={`${CHIP_CLASS} self-start`}
        disabled={off}
      />
    );
  }
  const actions = (
    <span className="flex items-center">
      <PickMenu control={control} label="Cambiar" className={LINK_CLASS} disabled={off} />
      <button
        type="button"
        disabled={off}
        onClick={() => void control.remove()}
        className={LINK_CLASS}
      >
        <X size={12} aria-hidden />
        Quitar
      </button>
    </span>
  );
  if (current.gone) {
    return (
      <div
        role="status"
        className="flex flex-col gap-1 rounded-lg border border-warning-border bg-warning-bg px-3 py-2 text-left text-xs leading-snug text-warning-fg"
      >
        <p>{STYLE_REFERENCE_GONE}</p>
        <div className="-ml-1.5">{actions}</div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-left">
      <StyleReferenceThumb current={current} className="size-9 rounded-md" />
      <span className="text-xs text-fg-secondary">Inspirada en tu imagen</span>
      {actions}
    </div>
  );
}
