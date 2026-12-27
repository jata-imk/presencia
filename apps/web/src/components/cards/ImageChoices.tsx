import type { ImageStyle } from "@presencia/shared";
import {
  GeneratorPicker,
  hasGeneratorChoice,
  type GeneratorControl,
} from "../images/GeneratorPicker.js";
import { StyleChip } from "./StyleChip.js";

/**
 * Lo que se elige antes de generar: el estilo y, si hay más de uno, el
 * generador. Los dos chips van juntos en su línea, y los botones que los usan,
 * debajo. En una columna angosta el estilo cede: primero la palabra "Estilo" y
 * luego el final de su nombre, que su miniatura ya enseña.
 */
export function ImageChoices({
  style,
  image,
  onStyleChange,
  generator,
  disabled,
}: {
  style: ImageStyle;
  /** La imagen de la que toma el estilo, si la card tiene una. */
  image?: { src: string; gone: boolean } | null;
  onStyleChange: (style: ImageStyle) => void;
  /** Ausente donde lo lleva otro (los slides: la barra del carrusel). */
  generator?: GeneratorControl;
  disabled?: boolean;
}) {
  const chip = (
    <StyleChip value={style} image={image} onChange={onStyleChange} disabled={disabled} />
  );
  if (!hasGeneratorChoice(generator)) return chip;
  return (
    <div className="@container w-full">
      <div className="flex items-center gap-2">
        {chip}
        <GeneratorPicker control={generator} disabled={disabled} />
      </div>
    </div>
  );
}
