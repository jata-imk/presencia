import { ChevronDown, Shuffle } from "lucide-react";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";
import { Tooltip } from "../ui/Tooltip.js";

// "Con otro generador" (F10.7): nació en el composer de la card y desde
// post-F12 también va en la imagen suelta (el bloque del chat y el modal de
// Biblioteca). Una sola pieza para las tres superficies: con dos generadores
// es un botón con su fuerte en el tooltip; con más, el mismo botón abre la
// lista. Nunca dice qué modelo es cada uno: solo para qué es mejor.

/**
 * Los generadores que ofrece "con otro generador": todos menos el de este
 * botón (`current`), que casi siempre es el principal. Tras un fallo con el 2,
 * "Reintentar" repite el 2 y este botón ofrece los demás, el 1 incluido.
 */
export function otherGenerators(count: number, current = 1): number[] {
  return Array.from({ length: Math.max(count, 0) }, (_, i) => i + 1).filter((g) => g !== current);
}

/**
 * Con dos generadores, el texto de siempre. Con más, por número: el creator no
 * necesita saber qué modelo es cada uno, solo que son miradas distintas.
 */
export function otherGeneratorLabel(generator: number, count: number): string {
  return count === 2 ? "Probar con otro generador" : `Probar con el generador ${String(generator)}`;
}

/**
 * Para qué es mejor un generador, en minúscula para ir dentro de una frase
 * ("mejor para personas y realismo"). Lo que midió el bake-off, nunca el
 * modelo. Sin fuerte medido, nada.
 */
export function strengthPhrase(strengths: (string | null)[], generator: number): string | null {
  const strength = strengths[generator - 1];
  return strength ? `mejor para ${strength.charAt(0).toLowerCase()}${strength.slice(1)}` : null;
}

/** La misma frase sola, para el tooltip y la línea del menú: "Mejor para …". */
export function strengthNote(strengths: (string | null)[], generator: number): string | null {
  const phrase = strengthPhrase(strengths, generator);
  return phrase && `M${phrase.slice(1)}`;
}

/** El texto de un ítem "otro generador": la acción y, debajo, su fuerte. */
export function OtherGeneratorItemLabel({ label, note }: { label: string; note: string | null }) {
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

/**
 * "Con otro generador". Sin alternos (un solo generador configurado) no
 * pinta nada.
 */
export function OtherGeneratorButton({
  count,
  strengths,
  disabled,
  onPick,
  current = 1,
  className = DEFAULT_TRIGGER_CLASS,
  wrapperClassName = "inline-flex shrink-0",
  iconSize = 13,
}: {
  count: number;
  strengths: (string | null)[];
  disabled: boolean;
  onPick: (generator: number) => void;
  /** El generador que ya ofrece el botón de al lado ("Generar", "Reintentar"). */
  current?: number;
  /** Las clases del botón (el mismo con dos generadores y con la lista). */
  className?: string;
  /** Con dos generadores el botón va en un span (el ancla del tooltip): sus clases. */
  wrapperClassName?: string;
  iconSize?: number;
}) {
  const others = otherGenerators(count, current);
  if (others.length === 0) return null;
  if (others.length === 1) {
    const only = others[0]!;
    return (
      <Tooltip label={strengthNote(strengths, only)}>
        <span className={wrapperClassName}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(only)}
            className={className}
          >
            <Shuffle size={iconSize} strokeWidth={1.75} aria-hidden />
            Con otro generador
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
            key={generator}
            className={MENU_ITEM_CLASS}
            disabled={disabled}
            onClick={() => onPick(generator)}
          >
            <Shuffle size={14} aria-hidden />
            <OtherGeneratorItemLabel
              label={`Generador ${String(generator)}`}
              note={strengthNote(strengths, generator)}
            />
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu>
  );
}
