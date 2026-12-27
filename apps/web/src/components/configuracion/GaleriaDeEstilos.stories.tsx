import type { BrandVoiceDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { EstiloVisualPage } from "../../routes/configuracion/estilo-visual.js";
import { VOZ_COMPLETA } from "../../stories/fixtures/voz-de-carpeta.js";

// Configuración › Estilo visual (F10.6; en una línea desde el pulido
// post-F12.7), con la API de ejemplo. La misma galería dentro del editor de
// voz de una carpeta está en "Carpetas/Voz de carpeta" › "Estilo de imagen".
// Elegir uno contesta siempre la misma voz, así que solo se ve el cambio.

const conEstilo = (imageStyle: BrandVoiceDto["imageStyle"]) => ({
  api: { "/api/brand-voice": { body: { ...VOZ_COMPLETA, imageStyle } } },
});

const meta = {
  title: "Configuración/Estilo visual",
  component: EstiloVisualPage,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="max-w-(--content-max-w)">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  parameters: conEstilo(null),
} satisfies Meta<typeof EstiloVisualPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sin aviso: Fotográfico natural ya lleva la insignia "Tu estilo". */
export const NuncaEligio: Story = { name: "Nunca eligió" };

/** La tira abre con el elegido a la vista y las dos flechas prendidas. */
export const ElegidoEnMedio: Story = {
  name: "Elegido a media tira",
  parameters: conEstilo("neo"),
};

export const ElegidoAlFinal: Story = {
  name: "Elegido al final",
  parameters: conEstilo("material"),
};

/** Tenía Bento grid (2026-12-26): el aviso se va al elegir, aunque elija el mismo Material. */
export const EstiloRetirado: Story = {
  name: "El suyo salió del catálogo",
  parameters: {
    api: {
      "/api/brand-voice": {
        body: { ...VOZ_COMPLETA, imageStyle: "material", retiredImageStyle: "Bento grid" },
      },
    },
  },
};

export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
  parameters: conEstilo("neo"),
};
