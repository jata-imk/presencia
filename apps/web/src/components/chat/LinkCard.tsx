import type { EditorView } from "@codemirror/view";
import { FloatingPortal, useMergeRefs } from "@floating-ui/react";
import { ExternalLink, Pencil, Unlink, type LucideIcon } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type Ref,
} from "react";
import { useTextFloating } from "../../lib/floating/use-text-floating.js";
import {
  completeAddress,
  removeLink,
  shortAddress,
  writeLink,
  type EditableLink,
} from "../../lib/markdown/format-commands.js";
import { Field } from "../ui/Field.js";
import { TextInput } from "../ui/TextInput.js";
import { Tooltip } from "../ui/Tooltip.js";

// La tarjeta de un enlace de la caja (LiveMarkdownInput.tsx). Ahí solo se ve su texto: a
// dónde lleva, y cómo cambiarlo o quitarlo, está aquí.
//
// Con el mouse encima del enlace sale sin tomar el foco. Con el foco adentro es de quien
// la está usando: Tab la recorre, y al salir de ella (Esc, o un clic afuera) se cierra.
export function LinkCard({
  ref,
  view,
  link,
  takesFocus = false,
}: {
  ref: Ref<HTMLDivElement>;
  view: EditorView;
  /** Sin dirección, es un texto al que se le está poniendo. */
  link: EditableLink;
  /** Salió con «Enlace», en la barra de formato. */
  takesFocus?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(!link.url);
  const { setFloating, floatingStyles } = useTextFloating(view, link);
  const mergedRef = useMergeRefs([ref, setFloating]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      view.focus();
    } else if (e.key === "Tab") {
      // Da la vuelta: la tarjeta está al final de la página, lejos de su enlace.
      const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("a, input, button")];
      const [first, last] = [stops[0], stops.at(-1)];
      if (document.activeElement !== (e.shiftKey ? first : last)) return;
      e.preventDefault();
      const next = e.shiftKey ? last : first;
      next?.focus();
      if (next instanceof HTMLInputElement) next.select();
    }
  }

  return (
    <FloatingPortal preserveTabOrder={false}>
      <div
        ref={mergedRef}
        role="dialog"
        aria-label="Enlace"
        // Un clic entre dos campos no es salir de la tarjeta.
        tabIndex={-1}
        style={floatingStyles}
        // En captura: el globito del botón enfocado se quedaría con el primer Esc.
        onKeyDownCapture={handleKeyDown}
        // Sube por React hasta el compositor, que adjunta al mensaje la imagen que se pega.
        onPaste={(e) => e.stopPropagation()}
        className="z-50 rounded-xl border border-line bg-card shadow-lg outline-none"
      >
        {isEditing ? (
          <LinkForm view={view} link={link} />
        ) : (
          <LinkView
            view={view}
            link={link}
            takesFocus={takesFocus}
            onEdit={() => setIsEditing(true)}
          />
        )}
      </div>
    </FloatingPortal>
  );
}

function LinkView({
  view,
  link,
  takesFocus,
  onEdit,
}: {
  view: EditorView;
  link: EditableLink;
  takesFocus: boolean;
  onEdit: () => void;
}) {
  const editRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (takesFocus) editRef.current?.focus();
  }, [takesFocus]);

  return (
    // El foco se queda en la caja.
    <div onMouseDown={(e) => e.preventDefault()} className="flex items-center p-1">
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-8 max-w-72 items-center gap-1.5 rounded-lg px-2 text-[13px] text-accent hover:bg-secondary-hover"
      >
        <span className="truncate">{link.url.replace(/^(?:https?:\/\/|mailto:)/i, "")}</span>
        <ExternalLink size={13} className="shrink-0" aria-hidden />
      </a>
      <div className="ml-1 flex items-center gap-0.5 border-l border-line-subtle pl-1">
        <CardAction ref={editRef} label="Editar enlace" Icon={Pencil} onClick={onEdit} />
        {link.text && (
          <CardAction
            label="Quitar enlace"
            Icon={Unlink}
            onClick={() => {
              view.dispatch(removeLink(view.state, link));
              view.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}

function CardAction({
  ref,
  label,
  Icon,
  onClick,
}: {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <Tooltip label={label}>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        onClick={onClick}
        className="flex size-8 items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-secondary-hover hover:text-fg"
      >
        <Icon size={15} strokeWidth={2} aria-hidden />
      </button>
    </Tooltip>
  );
}

function LinkForm({ view, link }: { view: EditorView; link: EditableLink }) {
  const id = useId();
  const [text, setText] = useState(link.text);
  const [address, setAddress] = useState(shortAddress(link.url));
  const [error, setError] = useState<{ text?: string; address?: string }>({});
  const textRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // A una dirección sola le falta su texto. A lo demás, a dónde lleva.
    const field = link.text ? addressRef.current : textRef.current;
    field?.focus();
    field?.select();
  }, [link.text]);

  function save(e: FormEvent) {
    e.preventDefault();
    const url = completeAddress(address);
    if (!url) {
      setError({ address: "Escribe una dirección como ejemplo.mx" });
      addressRef.current?.focus();
      return;
    }
    const spec = writeLink(view.state, { ...link, text, url });
    if (!spec) {
      setError({ text: "Quita los signos como [ o |" });
      textRef.current?.focus();
      return;
    }
    view.dispatch(spec);
    view.focus();
  }

  return (
    <form onSubmit={save} className="flex w-72 flex-col gap-3 p-3">
      <Field label="Texto" htmlFor={`${id}-text`} error={error.text}>
        <TextInput
          ref={textRef}
          id={`${id}-text`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError({});
          }}
          placeholder="Sin texto, se ve la dirección"
          aria-invalid={Boolean(error.text)}
        />
      </Field>
      <Field label="Dirección" htmlFor={`${id}-address`} error={error.address}>
        <TextInput
          ref={addressRef}
          id={`${id}-address`}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setError({});
          }}
          placeholder="ejemplo.mx"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error.address)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => view.focus()}
          className="h-8 rounded-md px-3 text-xs font-semibold text-fg-secondary hover:bg-surface hover:text-fg"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="h-8 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg"
        >
          Guardar
        </button>
      </div>
    </form>
  );
}
