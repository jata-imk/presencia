import { assetContentUrl, type CardImageVersionDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn, userEvent, within } from "storybook/test";
import {
  generatorControl,
  IMAGEN_DEMO,
  IMAGES_CONFIG,
  RESPALDO,
} from "../../stories/fixtures/cards.js";
import { EmptyImageState, SelectedImage, type CardImageGeneration } from "./CardMedia.js";
import type { StyleReferenceControl } from "./StyleReferenceRow.js";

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
  drawnBy: "Sunburst",
  insteadOf: null,
  ...over,
});

const generation = (alt: string | null): CardImageGeneration => ({
  generate: fn(() => Promise.resolve(true)),
  select: fn(() => Promise.resolve()),
  requesting: false,
  job: null,
  percent: IMAGES_CONFIG.generatePercent,
  generator: generatorControl(),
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

// ── El generador (2026-12-26) ──

/** El selector arranca en el último que usó la card, no en el predeterminado. */
export const ConOtroGenerador: Story = {
  name: "Generador · la última la hizo Nano Banana 3",
  args: {
    media: {
      ...media(PROMPT),
      generation: {
        ...generation(PROMPT),
        generator: generatorControl("google:gemini-nano-banana-3"),
        versions: [
          version({ assetId: "a1b2c3d4-0001-4a00-8000-000000000001" }),
          version({ drawnBy: "Nano Banana 3" }),
        ],
      },
    },
  },
};

/** Se pidió Sunburst, no respondió y la dibujó el otro: se dice bajo la imagen. */
export const LaHizoUnRespaldo: Story = {
  name: "Generador · la hizo un respaldo",
  args: {
    media: {
      ...media(PROMPT),
      generation: { ...generation(PROMPT), versions: [version(RESPALDO)] },
    },
  },
};

/** Con uno solo no hay selector: el estilo y "Regenerar" van en la misma línea. */
export const UnGenerador: Story = {
  name: "Generador · uno solo",
  args: {
    media: {
      ...media(PROMPT),
      generation: {
        ...generation(PROMPT),
        generator: generatorControl(undefined, {
          generators: IMAGES_CONFIG.generators.slice(0, 1),
        }),
      },
    },
  },
};

/** Sin imagen: el selector va junto al estilo, antes de "Generar imagen". */
export const VaciaConGenerador: Story = {
  name: "Generador · sin imagen todavía",
  render: () => (
    <EmptyImageState
      note="Instagram no publica sin imagen."
      prompt={PROMPT}
      media={{ ...media(null), generation: { ...generation(null), versions: [] } }}
    />
  ),
};

const REFERENCIAS = [
  { src: assetContentUrl("a1b2c3d4-0001-4a00-8000-000000000001"), label: "Portada" },
  { src: assetContentUrl("a1b2c3d4-0003-4a00-8000-000000000003"), label: "Slide 3" },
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

// ── La imagen de la que toma el estilo (2026-12-24) ──

const TU_IMAGEN = assetContentUrl("a1b2c3d4-0004-4a00-8000-000000000004");

const referencia = (current: StyleReferenceControl["current"]): StyleReferenceControl => ({
  current,
  saving: false,
  fromChat: { list: () => Promise.resolve([]), use: fn(() => Promise.resolve(true)) },
  fromLibrary: { subtitle: "", use: fn(() => Promise.resolve(true)) },
  remove: fn(() => Promise.resolve(true)),
});

const conReferencia = (current: StyleReferenceControl["current"]) => ({
  ...media(PROMPT),
  generation: { ...generation(PROMPT), reference: referencia(current) },
});

const vacia = (current: StyleReferenceControl["current"]) => (
  <EmptyImageState
    note="Si la programas así, se publicará solo el texto."
    prompt={PROMPT}
    media={conReferencia(current)}
  />
);

/** Sin elegir ninguna: el chip lleva su estilo y se ofrece copiar el de una imagen. */
export const SinReferencia: Story = {
  name: "Sin imagen · puede tomar el estilo de una",
  render: () => vacia(null),
};

/** De dónde se elige: del chat de la card o de Biblioteca. */
export const ElegirReferencia: Story = {
  name: "Sin imagen · de dónde tomar el estilo",
  render: () => vacia(null),
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getAllByRole("button", { name: "Usar el estilo de una imagen" })[0]!,
    );
  },
};

/** La puso el asistente al crear el borrador, o el creator: el chip también lo dice. */
export const ConReferencia: Story = {
  name: "Sin imagen · con el estilo de la tuya",
  render: () => vacia({ src: TU_IMAGEN, gone: false }),
};

/** Se borró del chat o de Biblioteca: no se genera hasta elegir otra o quitarla. */
export const ReferenciaBorrada: Story = {
  name: "Sin imagen · la de referencia ya no está",
  render: () => vacia({ src: TU_IMAGEN, gone: true }),
};

/** Mientras se pone o se quita: generar cobraría una imagen con el estilo de antes. */
export const GuardandoReferencia: Story = {
  name: "Sin imagen · cambiando la de referencia",
  render: () => {
    const actual = conReferencia({ src: TU_IMAGEN, gone: false });
    const reference = { ...actual.generation.reference, saving: true };
    return (
      <EmptyImageState
        note="Si la programas así, se publicará solo el texto."
        prompt={PROMPT}
        media={{ ...actual, generation: { ...actual.generation, reference } }}
      />
    );
  },
};

export const RegenerarConTuImagen: Story = {
  name: "Regenerar con el estilo de la tuya",
  args: { media: conReferencia({ src: TU_IMAGEN, gone: false }) },
};

export const RegenerarReferenciaBorrada: Story = {
  name: "Regenerar · la de referencia ya no está",
  args: { media: conReferencia({ src: TU_IMAGEN, gone: true }) },
};

/** Elegir un estilo del catálogo quita la imagen, y el menú lo avisa antes. */
export const ChipConTuImagen: Story = {
  name: "Chip «Estilo de tu imagen» abierto",
  render: () => vacia({ src: TU_IMAGEN, gone: false }),
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getAllByRole("button", {
        name: "Estilo de la imagen: el de tu imagen",
      })[0]!,
    );
  },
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
