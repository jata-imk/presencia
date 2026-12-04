import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { PUBLICADAS } from "../../stories/fixtures/cards.js";
import { RanuraEjemplo } from "./RanuraEjemplo.js";

// Una ranura de «Tus ejemplos» (Voz de marca, Bloque D). "Elegir de tus
// publicadas" abre su selector (F12 PR13), con la API de ejemplo.

const meta = {
  title: "Configuración/Ranura de ejemplo",
  component: RanuraEjemplo,
  args: {
    numero: 1,
    ejemplo: null,
    onGuardar: fn(),
    onQuitar: fn(),
  },
  parameters: { api: { "/api/cards": { body: PUBLICADAS } } },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RanuraEjemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vacia: Story = { name: "Vacía" };

export const Pegando: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /Pegar texto/ }));
  },
};

export const LlenaPegada: Story = {
  name: "Llena, pegada",
  args: {
    ejemplo: {
      text: "¿Queso de bola solo o con Nutella? En Mérida esta pregunta divide familias. Cuéntanos tu combinación favorita.",
    },
  },
};

/** Llena desde una publicada: lo dice bajo el número. */
export const LlenaDePublicada: Story = {
  name: "Llena, de tus publicadas",
  args: {
    ejemplo: {
      text: "Organizar una semana de contenido no es tener más ideas: es decidir cuándo grabas, cuándo editas y cuándo publicas.",
      sourceCardId: "0b6f4c2e-1a3d-4e5f-8a9b-0c1d2e3f4a60",
    },
  },
};

export const EligiendoDePublicadas: Story = {
  name: "Eligiendo de tus publicadas",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /Elegir de tus publicadas/ }),
    );
  },
};
