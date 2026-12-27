import { Check, ChevronDown, Pin, WandSparkles } from "lucide-react";
import type { ImagesConfigDto } from "@presencia/shared";
import { saveDefaultGenerator, strengthNote, strengthPhrase } from "../../lib/image-generators.js";
import { Menu, MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from "../ui/Menu.js";

// Con qué generador se hace la siguiente imagen (2026-12-26). Hermano de
// StyleChip: elegir no genera nada, solo cambia lo que harán los botones de al
// lado. Una sola pieza para la card, la barra del carrusel, el bloque del chat y
// "Generar imagen" de Biblioteca.
//
// Dónde arranca lo decide `startingGenerator` (shared), no este componente.

export interface GeneratorControl {
  /** El que se ve en el chip, que es el que se manda al generar. */
  value: string;
  onChange: (generator: string) => void;
  config: Pick<ImagesConfigDto, "generators" | "defaultGenerator" | "generatorChosen">;
}

/** Con un solo generador no hay nada que elegir: no pinta nada. */
export function hasGeneratorChoice(control: GeneratorControl | undefined): boolean {
  return (control?.config.generators.length ?? 0) > 1;
}

export function GeneratorPicker({
  control,
  disabled,
}: {
  control: GeneratorControl | undefined;
  disabled?: boolean;
}) {
  if (!control || !hasGeneratorChoice(control)) return null;
  const { value, onChange, config } = control;
  const actual = config.generators.find(({ id }) => id === value) ?? config.generators[0]!;
  const phrase = strengthPhrase(actual.strength);
  // Si nunca eligió uno, su predeterminado es el principal y cambia con la lista
  // del servidor: fijarlo también es una elección.
  const canPin = actual.id !== config.defaultGenerator || !config.generatorChosen;
  return (
    <Menu placement="bottom-start">
      <Menu.Trigger
        disabled={disabled}
        aria-label={`Generador de la imagen: ${actual.name}${phrase ? `, ${phrase}` : ""}`}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 font-display text-xs font-semibold whitespace-nowrap text-fg hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:border-line-focus aria-expanded:bg-tint-plum"
      >
        <WandSparkles size={13} className="text-fg-muted" aria-hidden />
        {actual.name}
        <ChevronDown size={12} aria-hidden />
      </Menu.Trigger>
      <Menu.Content className={`${MENU_CONTENT_CLASS} w-64`}>
        {config.generators.map((generator) => {
          const elegido = generator.id === actual.id;
          const note = strengthNote(generator.strength);
          return (
            <Menu.Item
              key={generator.id}
              className={MENU_ITEM_CLASS}
              onClick={() => onChange(generator.id)}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={elegido ? "font-semibold" : undefined}>
                  {generator.name}
                  {elegido && <span className="sr-only"> (elegido)</span>}
                </span>
                {note && <span className="text-[11px] leading-snug text-fg-muted">{note}</span>}
                {generator.id === config.defaultGenerator && (
                  <span className="text-[11px] leading-snug font-medium text-accent">
                    Tu predeterminado
                  </span>
                )}
              </span>
              {elegido && <Check size={14} className="shrink-0 text-accent" aria-hidden />}
            </Menu.Item>
          );
        })}
        {canPin && (
          <div className="mt-1.5 border-t border-line pt-1.5">
            <Menu.Item
              className={`${MENU_ITEM_CLASS} font-display text-xs font-semibold text-accent`}
              onClick={() => void saveDefaultGenerator(actual)}
            >
              <Pin size={12} aria-hidden />
              Usar siempre {actual.name}
            </Menu.Item>
          </div>
        )}
      </Menu.Content>
    </Menu>
  );
}
