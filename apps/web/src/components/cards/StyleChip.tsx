import { ChevronDown, Settings } from "lucide-react";
import { IMAGE_STYLES, imageStyleDef, type ImageStyle } from "@presencia/shared";
import { Menu, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { Tooltip } from "../ui/Tooltip.js";
import { StyleReferenceThumb } from "./StyleReferenceRow.js";

// "Estilo: X ▾" junto a las acciones de imagen (F10.6, StyleMenu de "Chat
// Rediseño"). Elige el estilo de la SIGUIENTE generación de esta card: no
// genera nada por sí solo, y no toca el default de la Voz de marca —para eso
// está el link de abajo, que lleva a Configuración.
//
// Las miniaturas son la escena base de la galería de Configuración: el mismo
// café en cada estilo, así que se comparan estilos y no escenas. Los nombres
// cortan con guion ("Neobru-talismo"): a 320 px la columna mide ~69 px.
//
// Con una imagen de referencia en la card (2026-12-24) manda ella: el chip lo
// dice con su miniatura y ningún estilo sale elegido. Elegir uno la quita.

export function StyleChip({
  value,
  image = null,
  onChange,
  disabled,
}: {
  value: ImageStyle;
  /** La imagen de la que toma el estilo, si la card tiene una. */
  image?: { src: string; gone: boolean } | null;
  onChange: (style: ImageStyle) => void;
  disabled?: boolean;
}) {
  const actual = imageStyleDef(value);
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger
        disabled={disabled}
        aria-label={`Estilo de la imagen: ${image ? "el de tu imagen" : actual.name}`}
        className="inline-flex h-8 min-w-0 items-center gap-2 rounded-full border border-line bg-card py-1 pr-2.5 pl-1 font-display text-xs font-semibold text-fg hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:border-line-focus aria-expanded:bg-tint-plum"
      >
        {/* F10.6.1: la miniatura del estilo elegido, no un ícono genérico:
            se ve QUÉ estilo sin abrir el menú. */}
        {image ? (
          <StyleReferenceThumb current={image} className="size-6 rounded-full" />
        ) : (
          <img
            src={`/assets/estilos/${actual.id}-base.webp`}
            alt=""
            className="size-6 shrink-0 rounded-full object-cover ring-1 ring-line"
          />
        )}
        {/* Junto al generador en una columna angosta (`ImageChoices`, que es un
            contenedor) la palabra se va; suelto, siempre se ve. */}
        <span className="font-medium text-fg-muted @max-sm:hidden">Estilo</span>
        <span className="truncate">{image ? "de tu imagen" : actual.name}</span>
        <ChevronDown size={12} className="shrink-0" aria-hidden />
      </Menu.Trigger>
      <Menu.Content className="w-80 rounded-xl border border-line bg-card p-2.5 shadow-lg outline-none">
        <div className="grid grid-cols-4 gap-2">
          {IMAGE_STYLES.map((estilo) => {
            const elegido = !image && estilo.id === actual.id;
            return (
              <Menu.Item
                key={estilo.id}
                onClick={() => onChange(estilo.id)}
                className="flex flex-col items-center gap-1 rounded-lg p-0.5 outline-none data-[active]:bg-secondary-hover"
              >
                {/* El tooltip cuelga de la miniatura: Menu.Item no recibe ref de afuera. */}
                <Tooltip label={estilo.desc}>
                  <img
                    src={`/assets/estilos/${estilo.id}-base.webp`}
                    alt=""
                    loading="lazy"
                    className={`aspect-square w-full rounded-md object-cover ${
                      elegido ? "outline-2 outline-offset-2 outline-primary" : ""
                    }`}
                  />
                </Tooltip>
                <span
                  className={`w-full text-center text-[10.5px] leading-tight hyphens-auto ${
                    elegido ? "font-semibold text-fg" : "font-medium text-fg-secondary"
                  }`}
                >
                  {estilo.name}
                  {elegido && <span className="sr-only"> (elegido)</span>}
                </span>
              </Menu.Item>
            );
          })}
        </div>
        {image && (
          <p className="mt-2 px-0.5 text-[11px] leading-snug text-fg-muted">
            Al elegir uno se quita tu imagen de referencia.
          </p>
        )}
        <div className="mt-2.5 border-t border-line pt-1.5">
          <Menu.Item
            href="/configuracion/estilo-visual"
            className={`${MENU_ITEM_CLASS} font-display text-xs font-semibold text-accent`}
          >
            <Settings size={12} aria-hidden />
            Cambiar tu estilo por defecto
          </Menu.Item>
        </div>
      </Menu.Content>
    </Menu>
  );
}
