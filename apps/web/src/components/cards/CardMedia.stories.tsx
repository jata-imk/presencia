import type { CardImageVersionDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn, userEvent, within } from "storybook/test";
import { IMAGEN_DEMO, IMAGES_CONFIG } from "../../stories/fixtures/cards.js";
import { EmptyImageState, SelectedImage, type CardImageGeneration } from "./CardMedia.js";

// La imagen elegida de una card con lo de alrededor (F10): ajustar, regenerar
// y el texto alternativo, que desde el pulido post-F12.7 se lee en 3 líneas con
// "Ver más" y se edita en un área que crece.

const PROMPT = "Marquesita recién hecha sobre papel estraza, luz cálida de tarde.";
const ALT_LARGO =
  "Una marquesita recién hecha, dorada y crujiente, descansa sobre papel estraza en un puesto del centro de Mérida. El queso de bola rallado se asoma por una orilla y la cajeta escurre despacio. Al fondo, desenfocadas, las luces cálidas de la plaza y la silueta de dos personas que esperan su turno. A la derecha, una servilleta doblada y un vaso de horchata con hielo, con gotas de agua que resbalan por el vidrio.";

const version = (over: Partial<CardImageVersionDto> = {}): CardImageVersionDto => ({
  assetId: IMAGEN_DEMO,
  source: "generated",
  kind: "generate",
  instruction: null,
  parentAssetId: null,
  alt: PROMPT,
  slideId: null,
  croppedFrom: null,
  width: 1080,
  height: 1350,
  createdAt: "2026-12-20T18:00:00.000Z",
  ...over,
});

const generation = (alt: string | null): CardImageGeneration => ({
  generate: fn(() => Promise.resolve(true)),
  select: fn(() => Promise.resolve()),
  requesting: false,
  job: null,
  percent: IMAGES_CONFIG.generatePercent,
  generatorCount: IMAGES_CONFIG.generatorCount,
  generatorStrengths: IMAGES_CONFIG.generatorStrengths,
  defaultStyle: "foto",
  aspectOptions: ["4:5", "1:1"],
  edit: fn(),
  editPercent: IMAGES_CONFIG.editPercent,
  versions: [version({ alt })],
  updateAlt: fn(() => Promise.resolve(true)),
});

const media = (alt: string | null) => ({
  upload: fn(),
  uploading: false,
  generation: generation(alt),
});

const meta = {
  title: "Cards/Imagen elegida",
  component: SelectedImage,
  args: { assetId: IMAGEN_DEMO, alt: PROMPT, prompt: PROMPT, media: media(PROMPT) },
  decorators: [
    (Story) => (
      <MemoryRouter>
        {/* El ancho default del panel de publicación, sin su padding. */}
        <div className="max-w-[440px]">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof SelectedImage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AltCorto: Story = { name: "Texto alternativo corto" };

export const AltLargo: Story = {
  name: "Texto alternativo largo (Ver más)",
  args: { media: media(ALT_LARGO) },
};

/** Crece hasta su tope y de ahí hace scroll dentro. Enter guarda. */
export const AltEditando: Story = {
  name: "Texto alternativo · editando",
  args: { media: media(ALT_LARGO) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByRole("button", { name: "Editar" })[0]!);
  },
};

export const AltSinEscribir: Story = {
  name: "Texto alternativo sin escribir",
  args: { media: media(null) },
};

const REFERENCIAS = [
  { assetId: "a1b2c3d4-0001-4a00-8000-000000000001", label: "Portada" },
  { assetId: "a1b2c3d4-0003-4a00-8000-000000000003", label: "Slide 3" },
];

const enCarrusel = {
  ...media(PROMPT),
  generation: {
    ...generation(PROMPT),
    aspectOptions: ["4:5" as const],
    styleControl: { value: "foto" as const, onChange: fn() },
    styleReferences: REFERENCIAS,
  },
};

/** En un carrusel, regenerar un slide toma el estilo de los otros: se ven antes del clic. */
export const RegenerarConReferencias: Story = {
  name: "Slide del carrusel · regenerar con referencias",
  args: { media: enCarrusel },
};

/** Un slide sin imagen, con las referencias que llevará al generarlo. */
export const SlideVacioConReferencias: Story = {
  name: "Slide vacío · generar con referencias",
  render: () => (
    <EmptyImageState
      note="Este slide todavía no tiene imagen."
      prompt="El cierre: la fila de gente frente al puesto"
      media={enCarrusel}
    />
  ),
};

/** Sin prompt no se regenera: la sección de acciones se llama "Imagen". */
export const Subida: Story = {
  name: "Imagen subida",
  args: {
    prompt: undefined,
    media: {
      ...media(null),
      generation: {
        ...generation(null),
        versions: [version({ source: "uploaded", kind: null, alt: null })],
      },
    },
  },
};
