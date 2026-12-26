import {
  deleteCharBackwardStrict,
  history,
  insertNewline,
  isolateHistory,
  redo,
  standardKeymap,
  undo,
} from "@codemirror/commands";
import {
  Annotation,
  Compartment,
  EditorSelection,
  EditorState,
  type Extension,
} from "@codemirror/state";
import { EditorView, keymap, placeholder as placeholderText } from "@codemirror/view";
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import {
  linkAt,
  toggleFormat,
  type EditableLink,
  type FormatCommand,
} from "../../lib/markdown/format-commands.js";
import { LINK_ATTRIBUTE, linkPieces, liveFormat } from "../../lib/markdown/live-format.js";
import { isSubmitKey, MESSAGE_INPUT_MAX_HEIGHT_PX } from "../../lib/use-message-input.js";
import { FormatToolbar } from "./FormatToolbar.js";
import { LinkCard } from "./LinkCard.js";
import type { MessageInputProps, Takeover } from "./MessageInput.js";

// La caja que muestra el formato mientras escribes. Es CodeMirror 6: su documento es
// el texto tal cual, y el formato solo se pinta encima (lib/markdown/live-format.ts).
// Lo que sale por `onChange` es lo que se escribió o se pegó, carácter por carácter.
//
// Se descarga aparte y solo en computadora (MessageInput.tsx). En lo demás se porta como
// el <textarea> que reemplaza: lo que un editor de código hace distinto se apaga aquí.

const theme = EditorView.theme({
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: "inherit",
    lineHeight: "inherit",
    maxHeight: `${String(MESSAGE_INPUT_MAX_HEIGHT_PX)}px`,
  },
  ".cm-content": { padding: "0", caretColor: "var(--fg-primary)" },
  ".cm-line": { padding: "0" },
  ".cm-placeholder": { color: "var(--fg-muted)" },
});

/** Un editor de código los trae apagados. */
const writingAids = EditorView.contentAttributes.of({
  spellcheck: "true",
  autocorrect: "on",
  autocapitalize: "sentences",
  writingsuggestions: "true",
});

const format = (command: FormatCommand) => (view: EditorView) => {
  const spec = toggleFormat(view.state, command);
  if (spec) view.dispatch(spec);
  return true;
};

/**
 * Un enlace se ve en una sola pieza: borrar una letra se lo llevaría completo. Primero se
 * selecciona, y otra vez la misma tecla lo borra.
 */
const selectLink = (side: "before" | "after") => (view: EditorView) => {
  const { empty, head } = view.state.selection.main;
  let other = head;
  linkPieces(view.state).between(head, head, (from, to) => {
    if (side === "before" ? to === head : from === head) other = side === "before" ? from : to;
  });
  if (!empty || other === head) return false;
  view.dispatch({ selection: EditorSelection.range(head, other), scrollIntoView: true });
  return true;
};

/** En Mac son de borrar y de moverse, pero la app los usa: la búsqueda y el panel. */
const TAKEN = ["Ctrl-k", "Ctrl-e"];

const keys = keymap.of([
  { key: "Shift-Enter", run: insertNewline },
  { key: "Mod-b", run: format("strong") },
  { key: "Mod-i", run: format("emphasis") },
  // Sin `historyKeymap`, que trae Ctrl/⌘+U: aquí es «Subir archivos».
  { key: "Mod-z", run: undo, shift: redo, preventDefault: true },
  { win: "Ctrl-y", linux: "Ctrl-y", run: redo, preventDefault: true },
  { key: "Backspace", run: selectLink("before") },
  { key: "Delete", run: selectLink("after") },
  // Borra un espacio a la vez, también en la sangría.
  { key: "Backspace", run: deleteCharBackwardStrict, shift: deleteCharBackwardStrict },
  ...standardKeymap.filter(({ mac = "" }) => !TAKEN.includes(mac)),
]);

const hasFiles = (data: DataTransfer | null) => (data?.files.length ?? 0) > 0;

/** `true`: el editor no hace nada. Los archivos los adjunta el compositor, que oye lo mismo. */
const leaveAlone = EditorView.domEventHandlers({
  // Una imagen sola reemplazaría lo seleccionado por nada.
  paste: ({ clipboardData }) => hasFiles(clipboardData) && !clipboardData?.getData("text/plain"),
  // Escribiría en la caja lo que trae el archivo.
  drop: ({ dataTransfer }) => hasFiles(dataTransfer),
  // Sin nada seleccionado, se llevaría el renglón completo.
  copy: (_event, { state }) => state.selection.main.empty,
  cut: (_event, { state }) => state.selection.main.empty,
  // Las negritas del navegador no son texto.
  beforeinput: ({ inputType }) => inputType.startsWith("format"),
});

/** Un cambio que llega por `value`: un prompt precargado. */
const fromOutside = Annotation.define<true>();
const placeholderSlot = new Compartment();

/** Lo que sale sobre el texto: la barra de lo seleccionado, o la tarjeta de un enlace. */
type Overlay =
  | { type: "toolbar"; state: EditorState }
  | { type: "link"; link: EditableLink; /** Con el mouse encima de él. */ element?: Element };

/** Pasar el mouse no abre tarjetas a su paso, y da tiempo de llegar a la que se abrió. */
const HOVER_MS = { open: 300, close: 200 };

type LiveMarkdownInputProps = MessageInputProps & {
  /** El cursor y el foco del <textarea> al que reemplaza. */
  takeover?: Takeover;
};

export function LiveMarkdownInput(props: LiveMarkdownInputProps) {
  const { ref, value, placeholder = "", className = "" } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  /** Con el mouse abajo se está seleccionando. Con el dedo sale el menú del sistema. */
  const pointer = useRef<"up" | "down" | "touch">("up");
  /** El enlace bajo el mouse, y el reloj que abre su tarjeta o la cierra. */
  const hovered = useRef<Element | null>(null);
  const hoverTimer = useRef<number>(undefined);

  // El editor vive fuera de React: lo que oye usa los props del último render.
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  function updateToolbar() {
    const state = viewRef.current?.state;
    if (!state) return;
    setOverlay((current) => {
      if (state.selection.main.empty) return current?.type === "link" ? current : null;
      return pointer.current === "up" ? { type: "toolbar", state } : null;
    });
  }

  function closeOverlay() {
    clearTimeout(hoverTimer.current);
    setOverlay(null);
  }

  const [extensions] = useState((): Extension[] => [
    // Antes que las teclas de abajo.
    EditorView.domEventHandlers({
      keydown(event) {
        const { onSubmit, onEscape } = latest.current;
        const floating = overlayRef.current;
        // En una laptop con pantalla táctil, lo que sigue ya no es con el dedo.
        if (pointer.current === "touch") pointer.current = "up";
        if (isSubmitKey(event)) {
          onSubmit();
        } else if (event.key === "Escape" && (floating || onEscape)) {
          // Primero se va lo que flota. El segundo Esc es de quien tiene la caja.
          if (floating) closeOverlay();
          else onEscape?.();
        } else if (event.key === "Tab" && !event.shiftKey && floating) {
          floating.querySelector<HTMLElement>("[tabindex='0'], a")?.focus();
        } else {
          return false;
        }
        return true;
      },
      pointerdown({ pointerType }) {
        pointer.current = pointerType === "touch" ? "touch" : "down";
      },
      contextmenu() {
        // En Mac y Linux, el menú se queda con el `pointerup`.
        if (pointer.current === "down") pointer.current = "up";
      },
    }),
    EditorView.updateListener.of(({ docChanged, selectionSet, state, transactions }) => {
      if (docChanged && !transactions.some((tr) => tr.annotation(fromOutside))) {
        // Pasa dentro del evento de la tecla, así que React pinta antes de la siguiente: un
        // Enter pegado a la última letra la lleva.
        latest.current.onChange(state.doc.toString());
      }
      if (docChanged) closeOverlay();
      if (docChanged || selectionSet) updateToolbar();
    }),
    leaveAlone,
    keys,
    history(),
    liveFormat,
    EditorView.lineWrapping,
    writingAids,
    EditorView.contentAttributes.of({ "aria-label": props.label }),
    theme,
  ]);

  function newState(doc: string, { anchor, head }: { anchor: number; head?: number }) {
    return EditorState.create({
      doc,
      selection: { anchor, head },
      extensions: [
        extensions,
        placeholderSlot.of(placeholderText(latest.current.placeholder ?? "")),
      ],
    });
  }

  useLayoutEffect(() => {
    const { value: doc, takeover } = latest.current;
    const view = new EditorView({
      parent: boxRef.current!,
      state: newState(doc, takeover ?? { anchor: 0 }),
    });
    viewRef.current = view;
    if (takeover?.hasFocus) view.focus();

    const pointerUp = () => {
      if (pointer.current !== "down") return;
      pointer.current = "up";
      updateToolbar();
    };
    window.addEventListener("pointerup", pointerUp);
    window.addEventListener("pointercancel", pointerUp);
    return () => {
      window.removeEventListener("pointerup", pointerUp);
      window.removeEventListener("pointercancel", pointerUp);
      clearTimeout(hoverTimer.current);
      view.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    viewRef.current?.dispatch({
      effects: placeholderSlot.reconfigure(placeholderText(placeholder)),
    });
  }, [placeholder]);

  // `useLayoutEffect` y no `useEffect`: entre el render y un efecto cabe otra tecla, y
  // aquí se vería como un cambio de fuera que la borra.
  useLayoutEffect(() => {
    const view = viewRef.current;
    const text = value.replace(/\r\n?/g, "\n");
    if (!view || view.state.doc.toString() === text) return;
    if (!text) {
      // Se envió: Deshacer no lo regresa.
      view.setState(newState("", { anchor: 0 }));
      closeOverlay();
      return;
    }
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: text },
      selection: { anchor: text.length },
      annotations: [fromOutside.of(true), isolateHistory.of("full")],
    });
  }, [value]);

  useImperativeHandle(
    ref,
    () => ({
      focusAtEnd() {
        const view = viewRef.current;
        if (!view) return;
        view.focus();
        view.dispatch({ selection: { anchor: view.state.doc.length }, scrollIntoView: true });
      },
    }),
    [],
  );

  const isUsingOverlay = () => overlayRef.current?.contains(document.activeElement);

  function openCard(element: Element) {
    clearTimeout(hoverTimer.current);
    const view = viewRef.current;
    if (!view?.state.selection.main.empty || isUsingOverlay() || !element.isConnected) return;
    const link = linkAt(view.state, view.posAtDOM(element));
    if (link) setOverlay({ type: "link", link, element });
  }

  /** El mouse sobre un enlace abre su tarjeta, y fuera de los dos la cierra. */
  function handleHover(target: Element | null) {
    const isOnCard = overlay?.type === "link" && overlayRef.current?.contains(target);
    const link = (isOnCard ? overlay.element : target?.closest(`[${LINK_ATTRIBUTE}]`)) ?? null;
    if (link === hovered.current) return;
    hovered.current = link;
    clearTimeout(hoverTimer.current);
    const change = () => {
      if (link) openCard(link);
      else if (!isUsingOverlay()) setOverlay((now) => (now?.type === "link" ? null : now));
    };
    hoverTimer.current = window.setTimeout(change, link ? HOVER_MS.open : HOVER_MS.close);
  }

  function handleClick({ target }: MouseEvent) {
    const link = (target as Element).closest(`[${LINK_ATTRIBUTE}]`);
    if (link) openCard(link);
  }

  function handleBlur({ target, relatedTarget }: FocusEvent) {
    // Se fue la ventana, por ejemplo a copiar una dirección: al regresar, todo sigue ahí.
    if (target === document.activeElement) return;
    // Pasar de la caja a la barra, o al revés, no es salir. De la tarjeta a la caja, sí.
    const inside = overlay?.type === "link" ? [overlayRef] : [boxRef, overlayRef];
    if (!inside.some(({ current }) => current?.contains(relatedTarget))) closeOverlay();
  }

  const view = viewRef.current;
  return (
    <div
      onBlur={handleBlur}
      onClick={handleClick}
      onMouseMove={({ target }) => handleHover(target as Element)}
      onMouseLeave={() => handleHover(null)}
    >
      <div ref={boxRef} onFocus={updateToolbar} className={`text-fg ${className}`} />
      {view && overlay?.type === "toolbar" && (
        <FormatToolbar
          ref={overlayRef}
          view={view}
          state={overlay.state}
          onLink={(link) => setOverlay({ type: "link", link })}
          onClose={closeOverlay}
        />
      )}
      {view && overlay?.type === "link" && (
        <LinkCard
          key={overlay.link.from}
          ref={overlayRef}
          view={view}
          link={overlay.link}
          takesFocus={!overlay.element}
        />
      )}
    </div>
  );
}
