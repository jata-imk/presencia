import { ChevronDown, Shuffle } from "lucide-react";
import type { ImageGeneratorDto } from "@presencia/shared";
import { strengthNote } from "../../lib/image-generators.js";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { Tooltip } from "../ui/Tooltip.js";

// Pedir la imagen con otro generador (F10.7): nació en el composer de la card
// y desde post-F12 también va en la imagen suelta (el bloque del chat y el
// modal de Biblioteca). Una sola pieza para las tres superficies: con dos
// generadores es un botón que nombra al otro ("Con Nano Banana 3"), con su
// fuerte en el tooltip; con más, abre la lista.

/** Todos menos `current`, el que ya ofrece el botón de al lado. */
export function otherGenerators(
  generators: readonly ImageGeneratorDto[],
  current: string,
): ImageGeneratorDto[] {
  return generators.filter(({ id }) => id !== current);
}

/** El texto de un ítem de menú: qué generador y, debajo, para qué es mejor. */
export function OtherGeneratorItemLabel({
  label,
  strength,
}: {
  label: string;
  strength: string | null;
}) {
  const note = strengthNote(strength);
  return (
    <span className="flex min-w-0 flex-col">
      <span>{label}</span>
      {note && <span className="text-[11px] leading-snug text-fg-muted">{note}</span>}
    </span>
  );
}

/** El botón del composer de la card; cada superficie puede pasar el suyo. */
const DEFAULT_TRIGGER_CLASS =
  "flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-card px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-fg-secondary disabled:cursor-not-allowed disabled:opacity-50";

/** Con un solo generador configurado no pinta nada. */
export function OtherGeneratorButton({
  generators,
  disabled,
  onPick,
  current,
  className = DEFAULT_TRIGGER_CLASS,
  wrapperClassName = "inline-flex shrink-0",
  iconSize = 13,
}: {
  generators: readonly ImageGeneratorDto[];
  disabled: boolean;
  onPick: (generator: string) => void;
  /** El que ya ofrece el botón de al lado: el predeterminado, o el que repite "Reintentar". */
  current: string;
  /** Las clases del botón (el mismo con dos generadores y con la lista). */
  className?: string;
  /** Con dos generadores el botón va en un span (el ancla del tooltip): sus clases. */
  wrapperClassName?: string;
  iconSize?: number;
}) {
  const others = otherGenerators(generators, current);
  if (others.length === 0) return null;
  if (others.length === 1) {
    const only = others[0]!;
    return (
      <Tooltip label={strengthNote(only.strength)}>
        <span className={wrapperClassName}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(only.id)}
            className={className}
          >
            <Shuffle size={iconSize} strokeWidth={1.75} aria-hidden />
            Con {only.name}
          </button>
        </span>
      </Tooltip>
    );
  }
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger disabled={disabled} className={className}>
        <Shuffle size={iconSize} strokeWidth={1.75} aria-hidden />
        Con otro generador
        <ChevronDown size={iconSize} aria-hidden />
      </Menu.Trigger>
      <Menu.Content className={`${MENU_CONTENT_CLASS} w-52`}>
        {others.map((generator) => (
          <Menu.Item
            key={generator.id}
            className={MENU_ITEM_CLASS}
            disabled={disabled}
            onClick={() => onPick(generator.id)}
          >
            <Shuffle size={14} aria-hidden />
            <OtherGeneratorItemLabel label={generator.name} strength={generator.strength} />
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu>
  );
}
