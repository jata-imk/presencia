import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { userEvent, within } from "storybook/test";
import { generatorControl, IMAGES_CONFIG, TRES_GENERADORES } from "../../stories/fixtures/cards.js";
import { GeneratorPicker, type GeneratorControl } from "./GeneratorPicker.js";

// Con qué generador se hace la siguiente imagen (2026-12-26), abierto en cada
// estado. Dónde va en cada superficie se ve en "Cards/Imagen elegida",
// "Panel/Carrusel", "Chat/Imagen propuesta" y "Biblioteca". El menú flota fuera
// de la historia: para el tema oscuro usa "Oscuro", no "Lado a lado".

const NANO_BANANA = "google:gemini-nano-banana-3";

function PickerStory({ control, disabled }: { control: GeneratorControl; disabled?: boolean }) {
  const [value, setValue] = useState(control.value);
  return (
    <div className="min-h-64">
      <GeneratorPicker control={{ ...control, value, onChange: setValue }} disabled={disabled} />
    </div>
  );
}

const abrir: Story["play"] = async ({ canvasElement }) => {
  await userEvent.click(
    within(canvasElement).getAllByRole("button", { name: /Generador de la imagen/ })[0]!,
  );
};

const meta = {
  title: "Cards/Selector de generador",
  component: PickerStory,
  args: { control: generatorControl(undefined, { generatorChosen: true }) },
  parameters: {
    api: { "/api/images/generator": { body: { generator: IMAGES_CONFIG.defaultGenerator } } },
  },
} satisfies Meta<typeof PickerStory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** El que ya fijó: no hay nada que ofrecer al pie. */
export const Predeterminado: Story = { name: "El predeterminado", play: abrir };

export const Otro: Story = {
  name: "Otro: «Usar siempre»",
  args: { control: generatorControl(NANO_BANANA, { generatorChosen: true }) },
  play: abrir,
};

/** Nunca eligió: el principal es el suyo, pero puede cambiar con la lista; fijarlo cuenta. */
export const NuncaEligio: Story = {
  name: "Nunca eligió: fijar el principal",
  args: { control: generatorControl() },
  play: abrir,
};

export const Tres: Story = {
  name: "Tres, uno sin nombre",
  args: { control: generatorControl(undefined, { generators: TRES_GENERADORES }) },
  play: abrir,
};

export const Apagado: Story = {
  name: "Apagado (mientras se genera)",
  args: { disabled: true },
};

/** Con uno solo no pinta nada. */
export const UnoSolo: Story = {
  name: "Uno solo",
  args: {
    control: generatorControl(undefined, { generators: IMAGES_CONFIG.generators.slice(0, 1) }),
  },
};
