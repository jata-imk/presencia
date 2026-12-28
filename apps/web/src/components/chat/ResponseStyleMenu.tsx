import { ArrowRight, ChevronLeft, ChevronRight, Palette } from "lucide-react";
import {
  DEFAULT_RESPONSE_STYLE,
  RESPONSE_STYLE_NAMES,
  RESPONSE_STYLES,
  type ResponseStyle,
} from "@presencia/shared";
import { Menu, MENU_ITEM_CLASS } from "../ui/Menu.js";

// «Estilo de respuesta» en el menú ＋ (F12.9 PR4; Claude Design "Chat Module" §04,
// StylePopover). Cambia cómo contesta el asistente en ese chat, no los borradores:
// por eso el enlace a la Voz de marca va aquí mismo.

export interface ResponseStyleControl {
  value: ResponseStyle | null;
  onChange: (style: ResponseStyle | null) => void;
}

const nameOf = (style: ResponseStyle | null) =>
  (style ? RESPONSE_STYLES[style] : DEFAULT_RESPONSE_STYLE).name;

/** El item del menú, con el estilo de hoy. */
export function ResponseStyleItem({
  value,
  autoFocus,
  onOpen,
}: {
  value: ResponseStyle | null;
  autoFocus: boolean;
  onOpen: () => void;
}) {
  return (
    <Menu.Item className={MENU_ITEM_CLASS} keepOpen autoFocus={autoFocus} onClick={onOpen}>
      <Palette size={14} aria-hidden />
      <span className="flex-1">Estilo de respuesta</span>
      <span className="text-[11.5px] text-fg-muted">{nameOf(value)}</span>
      <ChevronRight size={14} className="text-fg-muted" aria-hidden />
    </Menu.Item>
  );
}

/** Las opciones, en el lugar de los items del ＋. */
export function ResponseStyleOptions({
  control: { value, onChange },
  onBack,
}: {
  control: ResponseStyleControl;
  onBack: () => void;
}) {
  return (
    <>
      <Menu.Item className={`${MENU_ITEM_CLASS} font-semibold`} keepOpen onClick={onBack}>
        <ChevronLeft size={14} className="text-fg-muted" aria-hidden />
        Estilo de respuesta
      </Menu.Item>
      <p className="px-2.5 pb-1.5 text-[11.5px] leading-snug text-fg-muted">
        Cómo te contesta en este chat. Tus publicaciones siguen con tu Voz de marca.
      </p>
      {[null, ...RESPONSE_STYLE_NAMES].map((style) => {
        const { name, description } = style ? RESPONSE_STYLES[style] : DEFAULT_RESPONSE_STYLE;
        const selected = style === value;
        return (
          <Menu.Item
            key={name}
            className={`${MENU_ITEM_CLASS} items-start`}
            checked={selected}
            radio
            autoFocus={selected}
            onClick={() => {
              if (!selected) onChange(style);
            }}
          >
            <span
              className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border ${
                selected ? "border-fg" : "border-fg-muted"
              }`}
              aria-hidden
            >
              {selected && <span className="size-1.5 rounded-full bg-fg" />}
            </span>
            <span className="flex flex-1 flex-col">
              {name}
              <span className="text-[11.5px] text-fg-muted">{description}</span>
            </span>
          </Menu.Item>
        );
      })}
      <div className="mx-1 my-1 border-t border-line-subtle" role="separator" />
      <Menu.Item className={MENU_ITEM_CLASS} href="/configuracion/voz-de-marca">
        <span className="flex-1">Ver mi Voz de marca</span>
        <ArrowRight size={14} className="text-fg-muted" aria-hidden />
      </Menu.Item>
    </>
  );
}
