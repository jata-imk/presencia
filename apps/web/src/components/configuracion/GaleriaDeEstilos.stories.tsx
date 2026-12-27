import type { BrandVoiceDto, ImagesConfigDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { EstiloVisualPage } from "../../routes/configuracion/estilo-visual.js";
import { IMAGES_CONFIG, TRES_GENERADORES } from "../../stories/fixtures/cards.js";
import { VOZ_COMPLETA } from "../../stories/fixtures/voz-de-carpeta.js";

// Configuración › Estilo visual (F10.6; en una línea desde el pulido
// post-F12.7), con la API de ejemplo. La misma galería dentro del editor de
// voz de una carpeta está en "Carpetas/Voz de carpeta" › "Estilo de imagen".
// Elegir uno contesta siempre la misma voz, así que solo se ve el cambio.

const GUARDAR_GENERADOR = {
  "/api/images/generator": { body: { generator: IMAGES_CONFIG.defaultGenerator } },
};

const conEstilo = (imageStyle: BrandVoiceDto["imageStyle"]) => ({
  api: { "/api/brand-voice": { body: { ...VOZ_COMPLETA, imageStyle } }, ...GUARDAR_GENERADOR },
});

const conGeneradores = (config: Partial<ImagesConfigDto>) => ({
  api: {
    "/api/brand-voice": { body: VOZ_COMPLETA },
    "/api/images/config": { body: { ...IMAGES_CONFIG, ...config } },
    ...GUARDAR_GENERADOR,
  },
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

/** Eligió el segundo: la tarjeta marcada no es la primera. */
export const GeneradorElegido: Story = {
  name: "Generador · eligió Nano Banana 3",
  parameters: conGeneradores({
    defaultGenerator: "google:gemini-nano-banana-3",
    generatorChosen: true,
  }),
};

/** El suyo salió de la lista: el aviso se va al elegir, aunque toque el mismo que lo reemplaza. */
export const GeneradorRetirado: Story = {
  name: "Generador · el suyo ya no está",
  parameters: conGeneradores({ retiredGenerator: "GPT Image 2" }),
};

export const TresGeneradores: Story = {
  name: "Generador · tres, uno sin nombre",
  parameters: conGeneradores({ generators: TRES_GENERADORES }),
};

/** Con uno solo no hay nada que elegir: la sección no sale. */
export const UnGenerador: Story = {
  name: "Generador · uno solo",
  parameters: conGeneradores({ generators: IMAGES_CONFIG.generators.slice(0, 1) }),
};

export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
  parameters: conEstilo("neo"),
};
