import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { MEMORY_ENTRY_TEXT_MAX, type MemoryEntryDto } from "@presencia/shared";
import { ApiError } from "../../lib/api.js";
import { Pill } from "../configuracion/primitivas.js";
import { Button } from "../ui/Button.js";
import { Textarea } from "../ui/Textarea.js";

// Una entrada de la memoria, en «Ver y editar lo que guardé» (F12.7 PR7). «Editar» abre la caja en su
// lugar; «Quitar» es al instante y se deshace desde el aviso (decisión de Jose).
// Los botones están siempre a la vista: en el cel no hay hover que los enseñe.

const ICON_BUTTON =
  "flex size-8 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary-hover hover:text-fg disabled:opacity-50";

export function EntradaDeMemoria({
  entry,
  canEdit,
  onEdit,
  onRemove,
}: {
  entry: MemoryEntryDto;
  canEdit: boolean;
  /** Lanza si no se guardó: el error se dice aquí, junto a lo escrito. */
  onEdit: (text: string) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);

  function close() {
    setDraft(null);
    setError(null);
    // El botón vuelve a existir en el siguiente pintado.
    requestAnimationFrame(() => editButton.current?.focus());
  }

  async function save() {
    const text = draft?.trim();
    if (!text || busy) return;
    if (text === entry.text) {
      close();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onEdit(text);
      setDraft(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setBusy(false);
    }
  }

  if (draft !== null) {
    return (
      <li className="py-2">
        <Textarea
          autoFocus
          rows={2}
          aria-label={`Editar: ${entry.text}`}
          value={draft}
          maxLength={MEMORY_ENTRY_TEXT_MAX}
          readOnly={busy}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && !busy) close();
            if (e.key === "Enter") {
              e.preventDefault();
              void save();
            }
          }}
        />
        {error && (
          <p role="alert" className="mt-1 text-[12.5px] text-error-fg">
            {error}
          </p>
        )}
        <div className="mt-2 flex items-center justify-end gap-2">
          <span className="mr-auto text-[11.5px] text-fg-muted tabular-nums">
            {draft.length} / {MEMORY_ENTRY_TEXT_MAX}
          </span>
          <Button variant="secondary" disabled={busy} onClick={close}>
            Cancelar
          </Button>
          <Button disabled={busy || !draft.trim()} onClick={() => void save()}>
            {busy ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-start gap-2 py-0.5">
      <span aria-hidden className="mt-3.25 size-1.5 shrink-0 rounded-full bg-fg-muted" />
      <p className="min-w-0 flex-1 py-1.5 text-sm leading-snug break-words text-fg">
        {entry.text}{" "}
        {entry.source === "creator" && (
          <span className="inline-block align-middle">
            <Pill>Escrita por ti</Pill>
          </span>
        )}
      </p>
      <span className="flex shrink-0">
        {canEdit && (
          <button
            ref={editButton}
            type="button"
            aria-label={`Editar: ${entry.text}`}
            title="Editar"
            disabled={busy}
            onClick={() => setDraft(entry.text)}
            className={ICON_BUTTON}
          >
            <Pencil size={15} strokeWidth={1.75} aria-hidden />
          </button>
        )}
        <button
          type="button"
          aria-label={`Quitar: ${entry.text}`}
          title="Quitar"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onRemove().finally(() => setBusy(false));
          }}
          className={ICON_BUTTON}
        >
          <Trash2 size={15} strokeWidth={1.75} aria-hidden />
        </button>
      </span>
    </li>
  );
}
