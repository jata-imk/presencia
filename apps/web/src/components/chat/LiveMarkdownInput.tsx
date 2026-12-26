import {
  deleteCharBackwardStrict,
  history,
  insertNewline,
  isolateHistory,
  redo,
  standardKeymap,
  undo,
} from "@codemirror/commands";
import { Annotation, Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView, keymap, placeholder as placeholderText } from "@codemirror/view";
import { useImperativeHandle, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { toggleFormat, type FormatCommand } from "../../lib/markdown/format-commands.js";
import { liveFormat } from "../../lib/markdown/live-format.js";
import { isSubmitKey, MESSAGE_INPUT_MAX_HEIGHT_PX } from "../../lib/use-message-input.js";
import { FormatToolbar } from "./FormatToolbar.js";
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

/** En Mac son de borrar y de moverse, pero la app los usa: la búsqueda y el panel. */
const TAKEN = ["Ctrl-k", "Ctrl-e"];

const keys = keymap.of([
  { key: "Shift-Enter", run: insertNewline },
  { key: "Mod-b", run: format("strong") },
  { key: "Mod-i", run: format("emphasis") },
  // Sin `historyKeymap`, que trae Ctrl/⌘+U: aquí es «Subir archivos».
  { key: "Mod-z", run: undo, shift: redo, preventDefault: true },
  { win: "Ctrl-y", linux: "Ctrl-y", run: redo, preventDefault: true },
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

type LiveMarkdownInputProps = MessageInputProps & {
  /** El cursor y el foco del <textarea> al que reemplaza. */
  takeover?: Takeover;
};

export function LiveMarkdownInput(props: LiveMarkdownInputProps) {
  const { ref, value, placeholder = "", className = "" } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  /** El texto con algo seleccionado, mientras la barra de formato está a la vista. */
  const [selected, setSelected] = useState<EditorState | null>(null);
  /** Con el mouse abajo se está seleccionando. Con el dedo sale el menú del sistema. */
  const pointer = useRef<"up" | "down" | "touch">("up");

  // El editor vive fuera de React: lo que oye usa los props del último render.
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  function updateToolbar() {
    const state = viewRef.current?.state;
    const isDone = pointer.current === "up" && state && !state.selection.main.empty;
    setSelected(isDone ? state : null);
  }

  const [extensions] = useState((): Extension[] => [
    // Antes que las teclas de abajo.
    EditorView.domEventHandlers({
      keydown(event) {
        const { onSubmit, onEscape } = latest.current;
        const toolbar = toolbarRef.current;
        // En una laptop con pantalla táctil, lo que sigue ya no es con el dedo.
        if (pointer.current === "touch") pointer.current = "up";
        if (isSubmitKey(event)) {
          onSubmit();
        } else if (event.key === "Escape" && (toolbar || onEscape)) {
          // Primero se va la barra. El segundo Esc es de quien tiene la caja.
          if (toolbar) setSelected(null);
          else onEscape?.();
        } else if (event.key === "Tab" && !event.shiftKey && toolbar) {
          toolbar.querySelector<HTMLElement>("[tabindex='0']")?.focus();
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
      setSelected(null);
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

  /** Pasar de la caja a la barra, o al revés, no es salir. */
  function handleBlur({ relatedTarget }: FocusEvent) {
    const isInside = [boxRef, toolbarRef].some(({ current }) => current?.contains(relatedTarget));
    if (!isInside) setSelected(null);
  }

  return (
    <div onFocus={updateToolbar} onBlur={handleBlur}>
      <div ref={boxRef} className={`text-fg ${className}`} />
      {selected && viewRef.current && (
        <FormatToolbar
          ref={toolbarRef}
          view={viewRef.current}
          state={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
