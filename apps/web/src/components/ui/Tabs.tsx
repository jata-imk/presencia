import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { tabForKey } from "../../lib/tab-keys.js";

// Tabs para cambiar de sección dentro de una pantalla. La piel es la de las
// pestañas del panel de publicación (PanelCard); el teclado y los `tabpanel`
// siguen el patrón de WAI-ARIA: la fila es una sola parada de Tab, y las
// flechas cambian de sección al moverse.
//
// Los paneles se quedan montados y solo se esconden (`hidden`): lo que está a
// medias en uno (texto sin guardar, una subida) sigue vivo al ver otro. Por lo
// mismo, un error puede quedar escondido, y ahí ni se ve ni se anuncia (un
// `role="alert"` dentro de `hidden` es mudo): `alert` lo marca en su tab y lo
// dice en voz alta.
//
// Para elegir una opción o filtrar (una vista, una red) va un segmentado, no
// esto.

export interface TabItem<T extends string> {
  id: T;
  label: string;
  /** Algo de adentro que falló. Se ve un punto; el texto es para lector de pantalla. */
  alert?: string;
}

const tabId = (idBase: string, id: string) => `${idBase}-tab-${id}`;
const panelId = (idBase: string, id: string) => `${idBase}-panel-${id}`;

export function Tabs<T extends string>({
  idBase,
  label,
  tabs,
  active,
  onChange,
  className = "",
}: {
  /** El mismo de sus `TabPanel` (`useId`): los conecta. */
  idBase: string;
  label: string;
  tabs: readonly TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);

  // Si la fila no cabe, la activa puede quedar fuera (un enlace a la última).
  useEffect(() => {
    row.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  // Desde la que tiene el foco, no desde la activa: quien guarda la tab puede
  // tardar un render (la URL cambia en una transición), y con teclas seguidas
  // `active` seguiría siendo la anterior.
  function onKeyDown(event: KeyboardEvent, focused: T) {
    const next = tabForKey(
      tabs.map((tab) => tab.id),
      focused,
      event,
    );
    if (next === null) return;
    event.preventDefault();
    onChange(next);
    document.getElementById(tabId(idBase, next))?.focus();
  }

  // La activa no va: su panel está a la vista y anuncia su propio error.
  const announcement = tabs
    .filter((tab) => tab.alert && tab.id !== active)
    .map((tab) => `${tab.label}: ${tab.alert ?? ""}`)
    .join(". ");

  return (
    <>
      <div
        ref={row}
        role="tablist"
        aria-label={label}
        className={`flex [scrollbar-width:none] overflow-x-auto border-b border-line ${className}`}
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              id={tabId(idBase, tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(idBase, tab.id)}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => onKeyDown(event, tab.id)}
              // El anillo de foco va por dentro: el scroll de la fila recorta el
              // de siempre.
              className={`relative inline-flex h-11 shrink-0 items-center rounded-t-md border-b-2 px-1.5 font-display text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:shadow-[inset_0_0_0_2px_var(--color-line-focus)] sm:px-3 ${
                selected
                  ? "border-fg text-fg"
                  : "border-transparent text-fg-secondary hover:text-fg"
              }`}
            >
              {tab.label}
              {tab.alert && (
                <>
                  {/* Encima y no al lado: un aviso no mueve las tabs, ni saca
                      de la vista a la última en una fila que apenas cabe. */}
                  <span
                    aria-hidden
                    className="absolute top-2.5 right-0.5 size-1.5 rounded-full bg-error sm:right-1.5"
                  />
                  <span className="sr-only">({tab.alert})</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {/* Siempre montada: una región que nace con su texto no se anuncia. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

export function TabPanel({
  idBase,
  id,
  active,
  children,
}: {
  idBase: string;
  id: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={panelId(idBase, id)}
      aria-labelledby={tabId(idBase, id)}
      // Empieza con un título, que no recibe foco: sin esto, Tab se saltaría
      // un panel que solo trae texto.
      tabIndex={0}
      hidden={!active}
      className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
    >
      {children}
    </div>
  );
}
