import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { tabForKey } from "../../lib/tab-keys.js";

// Tabs para cambiar de sección dentro de una pantalla. La piel es la píldora
// rellena de las lentes de Analíticas; el teclado y los `tabpanel` siguen el
// patrón de WAI-ARIA: la fila es una sola parada de Tab, y las flechas cambian
// de sección al moverse.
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
    if (next === focused) return;
    onChange(next);
    document.getElementById(tabId(idBase, next))?.focus();
  }

  // La activa no se marca ni se anuncia: su panel está a la vista y trae su
  // propio error.
  const alertOf = (tab: TabItem<T>) => (tab.id === active ? undefined : tab.alert);
  const announcement = tabs
    .flatMap((tab) => {
      const alert = alertOf(tab);
      return alert ? [`${tab.label}: ${alert}`] : [];
    })
    .join(". ");

  return (
    <>
      <div
        ref={row}
        role="tablist"
        aria-label={label}
        // En el cel llena el ancho y las tabs se reparten lo que sobra: así
        // las cinco de una carpeta caben desde 360 px.
        className={`flex [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full border border-line bg-card p-[3px] sm:w-fit sm:max-w-full ${className}`}
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          const alert = alertOf(tab);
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
              // El anillo de siempre, separado 1 px: la del foco casi siempre
              // es la rellena, y pegado se pierde contra el rosa en oscuro.
              // Más ancho no cabe: la fila recorta lo que pase de su margen.
              className={`relative inline-flex shrink-0 grow items-center justify-center rounded-full px-1.5 py-[7px] font-display text-[13px] whitespace-nowrap transition-colors focus-visible:shadow-[0_0_0_1px_var(--color-card),0_0_0_3px_var(--color-line-focus)] sm:grow-0 sm:px-4 ${
                selected
                  ? "bg-primary font-semibold text-primary-fg"
                  : "font-medium text-fg-secondary hover:text-fg"
              }`}
            >
              {tab.label}
              {alert && (
                <>
                  {/* Encima y no al lado: un aviso no mueve las tabs, ni saca
                      de la vista a la última en una fila que apenas cabe. */}
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-0.5 size-1.5 rounded-full bg-error sm:right-2"
                  />
                  <span className="sr-only">({alert})</span>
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
