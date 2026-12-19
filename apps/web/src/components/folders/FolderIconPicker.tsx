// Los emojis que se le pueden poner a una carpeta. Un subconjunto curado del
// grid del mockup de ModalNewFolder (Chat Part 3.html), no los 16 completos:
// suficiente variedad sin saturar. Los comparten el modal de carpeta nueva y
// el encabezado de la pantalla de carpeta (F12.7).
export const FOLDER_ICONS = [
  "📌",
  "🎯",
  "💡",
  "📅",
  "🎨",
  "🚀",
  "💼",
  "📸",
  "✨",
  "🔥",
  "⭐",
  "📚",
] as const;

/** La grilla de emojis: elegir el que ya está elegido lo quita. */
export function FolderIconGrid({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (icon: string | null) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {FOLDER_ICONS.map((e) => (
        <button
          key={e}
          type="button"
          onClick={() => onChange(value === e ? null : e)}
          aria-pressed={value === e}
          className={`flex aspect-square items-center justify-center rounded-lg text-lg ${
            value === e ? "bg-primary" : "bg-tint-plum"
          }`}
        >
          {e}
        </button>
      ))}
    </div>
  );
}
