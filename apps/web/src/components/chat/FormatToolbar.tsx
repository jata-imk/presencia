import type { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { FloatingPortal, useMergeRefs } from "@floating-ui/react";
import { Bold, Italic, Link, List, ListOrdered, type LucideIcon } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useSelectionToolbar } from "../../lib/floating/use-selection-toolbar.js";
import { IS_MAC } from "../../lib/is-mac.js";
import {
  activeFormats,
  toggleFormat,
  type FormatCommand,
} from "../../lib/markdown/format-commands.js";
import { tabForKey } from "../../lib/tab-keys.js";
import { Tooltip } from "../ui/Tooltip.js";

const shortcut = (key: string) => (IS_MAC ? `⌘${key}` : `Ctrl+${key}`);

interface FormatButton {
  command: FormatCommand;
  label: string;
  Icon: LucideIcon;
}

/** Cada grupo va separado por una línea. */
const GROUPS: FormatButton[][] = [
  [
    { command: "strong", label: `Negrita (${shortcut("B")})`, Icon: Bold },
    { command: "emphasis", label: `Cursiva (${shortcut("I")})`, Icon: Italic },
  ],
  [
    { command: "bullets", label: "Lista con viñetas", Icon: List },
    { command: "numbers", label: "Lista numerada", Icon: ListOrdered },
  ],
  [{ command: "link", label: "Enlace", Icon: Link }],
];

const COMMANDS = GROUPS.flat().map(({ command }) => command);

// La barra de formato: sale sobre lo que seleccionas en la caja (LiveMarkdownInput.tsx).
//
// Con el mouse nunca toma el foco, así que se puede seguir escribiendo. Con el teclado
// es una sola parada: Tab entra, las flechas la recorren y Esc regresa al texto.
export function FormatToolbar({
  ref,
  view,
  state,
  onClose,
}: {
  ref: Ref<HTMLDivElement>;
  view: EditorView;
  /** El texto y lo seleccionado en este render. */
  state: EditorState;
  onClose: () => void;
}) {
  const active = useMemo(() => activeFormats(state), [state]);
  // Prendido solo si aquí hace algo: un enlace, por ejemplo, va en un solo renglón.
  const enabled = useMemo(
    () => COMMANDS.filter((command) => toggleFormat(state, command)),
    [state],
  );
  const anchor = useMemo(
    () => ({
      getBoundingClientRect: () => selectionRect(view, state),
      contextElement: view.contentDOM,
    }),
    [view, state],
  );
  const { setFloating, floatingStyles } = useSelectionToolbar(anchor);
  const mergedRef = useMergeRefs([ref, setFloating]);
  const buttons = useRef(new Map<FormatCommand, HTMLButtonElement>());
  /** El último que se recorrió: ahí regresa Tab. */
  const [last, setLast] = useState<FormatCommand>("strong");
  const tabStop = enabled.includes(last) ? last : enabled[0];

  // Un código o puros signos: no hay nada que ofrecer.
  if (!active || !tabStop) return null;

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Tab") {
      // Sin prevenirlo, Tab sigue desde la caja al control que va después de ella: la
      // barra está al final de la página.
      if (e.shiftKey) e.preventDefault();
      view.focus();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      view.focus();
      onClose();
      return;
    }
    const next = tabForKey(enabled, last, e.nativeEvent);
    if (!next) return;
    e.preventDefault();
    buttons.current.get(next)?.focus();
  }

  function apply(command: FormatCommand) {
    const spec = toggleFormat(view.state, command);
    if (!spec) return;
    view.dispatch(spec);
    // Un enlace deja el cursor donde falta escribir.
    if (view.state.selection.main.empty) view.focus();
  }

  return (
    // Sin `preserveTabOrder`, que al salir de la barra les quitaría el `tabIndex` a sus
    // botones: el orden del Tab lo llevan la barra y la caja.
    <FloatingPortal preserveTabOrder={false}>
      <div
        ref={mergedRef}
        role="toolbar"
        aria-label="Formato"
        style={floatingStyles}
        // En captura: el globito del botón enfocado se quedaría con el primer Esc.
        onKeyDownCapture={handleKeyDown}
        // El foco se queda en la caja.
        onMouseDown={(e) => e.preventDefault()}
        className="z-50 flex items-center rounded-xl border border-line bg-card p-1 shadow-lg"
      >
        {GROUPS.map((group, i) => (
          <div
            key={group[0]?.command}
            className={`flex items-center gap-0.5 ${i > 0 ? "ml-1 border-l border-line-subtle pl-1" : ""}`}
          >
            {group.map(({ command, label, Icon }) => (
              <Tooltip key={command} label={label}>
                <button
                  ref={(button) => {
                    if (button) buttons.current.set(command, button);
                    else buttons.current.delete(command);
                  }}
                  type="button"
                  aria-label={label}
                  aria-pressed={active.has(command)}
                  disabled={!enabled.includes(command)}
                  tabIndex={command === tabStop ? 0 : -1}
                  onFocus={() => setLast(command)}
                  onClick={() => apply(command)}
                  className="flex size-8 items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-secondary-hover hover:text-fg disabled:pointer-events-none disabled:opacity-40 aria-pressed:bg-secondary-hover aria-pressed:text-fg"
                >
                  <Icon size={15} strokeWidth={2} aria-hidden />
                </button>
              </Tooltip>
            ))}
          </div>
        ))}
      </div>
    </FloatingPortal>
  );
}

/** Dónde se ve lo seleccionado, sin lo que quedó fuera de la caja al hacer scroll. */
function selectionRect(view: EditorView, state: EditorState): DOMRect {
  const { from, to } = state.selection.main;
  const box = view.scrollDOM.getBoundingClientRect();
  // `null`: está tan lejos que ni se pintó.
  const start = view.coordsAtPos(from, 1);
  const end = view.coordsAtPos(to, -1);
  const inBox = (y: number) => Math.min(Math.max(y, box.top), box.bottom);
  const top = inBox(start?.top ?? box.top);
  const bottom = inBox(end?.bottom ?? box.bottom);
  const isOneLine = start && end && end.top < start.bottom;
  const [left, right] = isOneLine ? [start.left, end.right] : [box.left, box.right];
  return new DOMRect(left, top, right - left, bottom - top);
}
