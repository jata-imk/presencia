import { assetContentUrl, type CarouselSlide } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn } from "storybook/test";
import type { CarouselActions, CarouselRestyle } from "../../lib/cards/use-card-controller.js";
import type { StyleReferenceControl } from "../cards/StyleReferenceRow.js";
import { generatorControl } from "../../stories/fixtures/cards.js";
import { CarouselEditor } from "./CarouselEditor.js";

// El carrusel en el modo Editar del panel (F10.6), con «Aplicar a las N
// imágenes» del pulido post-F12.7 (PR C): pasar las imágenes que ya tiene al
// estilo del chip, conservando cada una. En la app, "Aplicando" y "No
// salieron" solo se ven con el generador real (o el fake con retraso): aquí
// están fijos. Para los dos temas, "Lado a lado" en la barra.

const SLIDES: CarouselSlide[] = [
  {
    id: "c0a1e2b3-0001-4c00-8000-000000000001",
    imagePrompt: "Una marquesita recién hecha",
    assetId: "a1b2c3d4-0001-4a00-8000-000000000001",
  },
  {
    id: "c0a1e2b3-0002-4c00-8000-000000000002",
    imagePrompt: "Marquesitas en la barra del puesto",
    assetId: "a1b2c3d4-0002-4a00-8000-000000000002",
  },
  {
    id: "c0a1e2b3-0003-4c00-8000-000000000003",
    imagePrompt: "El puesto de noche con foquitos",
    assetId: "a1b2c3d4-0003-4a00-8000-000000000003",
  },
  {
    id: "c0a1e2b3-0004-4c00-8000-000000000004",
    imagePrompt: "Foto subida del puesto",
    assetId: "a1b2c3d4-0004-4a00-8000-000000000004",
  },
];

const restyle = (over: Partial<CarouselRestyle> = {}): CarouselRestyle => ({
  count: 4,
  pending: null,
  percent: 9.3,
  apply: fn(),
  running: null,
  failed: null,
  ...over,
});

const carousel = (over: Partial<CarouselActions> = {}): CarouselActions => ({
  slides: SLIDES,
  max: 10,
  aspect: "4:5",
  aspectOptions: ["4:5", "1:1"],
  generatingIds: [],
  changing: false,
  requesting: false,
  style: "foto",
  setStyle: fn(),
  generator: generatorControl(),
  mediaFor: () => undefined,
  add: fn(() => Promise.resolve(true)),
  remove: fn(),
  reorder: fn(),
  setAspect: fn(),
  generateMissing: fn(),
  missingPercent: null,
  missingCount: 0,
  missingReferences: [],
  restyle: restyle(),
  ...over,
});

const meta = {
  title: "Panel/Carrusel",
  component: CarouselEditor,
  args: { carousel: carousel() },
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
} satisfies Meta<typeof CarouselEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = { name: "Sin cambio de estilo" };

/** El nombre de estilo más largo con el del generador más largo: los dos en su línea. */
export const OtroGenerador: Story = {
  name: "Otro generador para todo el carrusel",
  args: { carousel: carousel({ generator: generatorControl("google:gemini-nano-banana-3") }) },
};

/** Eligió otro estilo en el chip: se ofrece aplicarlo a las imágenes que ya hay. */
export const EstiloElegido: Story = {
  name: "Estilo elegido: Aplicar a las 4",
  args: { carousel: carousel({ style: "neo", restyle: restyle({ pending: "neo" }) }) },
};

export const Aplicando: Story = {
  name: "Aplicando el estilo",
  args: {
    carousel: carousel({
      style: "neo",
      generatingIds: SLIDES.map((s) => s.id),
      restyle: restyle({ running: { style: "neo", count: 4 } }),
    }),
  },
};

export const FalloParcial: Story = {
  name: "No salieron 2 de 4",
  args: {
    carousel: carousel({
      style: "neo",
      restyle: restyle({
        failed: { count: 2, total: 4, style: "neo", percent: 4.7, retry: fn() },
      }),
    }),
  },
};

export const FalloTotal: Story = {
  name: "No salió ninguna",
  args: {
    carousel: carousel({
      style: "pop",
      restyle: restyle({
        failed: { count: 4, total: 4, style: "pop", percent: 9.3, retry: fn() },
      }),
    }),
  },
};

/** Un slide sin imagen al final, para los estados de «Generar la que falta». */
const FALTA: CarouselSlide = {
  id: "c0a1e2b3-0005-4c00-8000-000000000005",
  imagePrompt: "El cierre: la fila de gente",
};

const referencia = (index: number) => ({
  src: assetContentUrl(SLIDES[index]!.assetId!),
  label: index === 0 ? "Portada" : `Slide ${String(index + 1)}`,
});

/** Lo que falta sale con el estilo de la portada: es la única hecha en el del chip. */
export const ConUnaReferencia: Story = {
  name: "Falta una · con el estilo de la portada",
  args: {
    carousel: carousel({
      slides: [SLIDES[0]!, FALTA],
      missingPercent: 2.3,
      missingCount: 1,
      missingReferences: [referencia(0)],
      restyle: restyle({ count: 1, percent: 2.3 }),
    }),
  },
};

/** El tope: tres referencias aunque haya más slides de ese estilo. */
export const ConTresReferencias: Story = {
  name: "Faltan 2 · con el estilo de 3",
  args: {
    carousel: carousel({
      slides: [
        ...SLIDES,
        FALTA,
        { id: "c0a1e2b3-0006-4c00-8000-000000000006", imagePrompt: "La despedida" },
      ],
      missingPercent: 4.7,
      missingCount: 2,
      missingReferences: [referencia(0), referencia(1), referencia(2)],
    }),
  },
};

/** Ninguna imagen es del estilo del chip: no se enseña nada y sale solo con su texto. */
export const SinReferencias: Story = {
  name: "Falta una · ninguna de ese estilo",
  args: {
    carousel: carousel({
      style: "neo",
      slides: [...SLIDES.slice(0, 2), FALTA],
      missingPercent: 2.3,
      missingCount: 1,
      restyle: restyle({ count: 2, percent: 4.7, pending: "neo" }),
    }),
  },
};

// ── La imagen de la que toman el estilo todos los slides (2026-12-24) ──

const TU_IMAGEN = assetContentUrl(SLIDES[3]!.assetId!);

const tuImagen = (current: StyleReferenceControl["current"]): StyleReferenceControl => ({
  current,
  saving: false,
  fromChat: { list: () => Promise.resolve([]), use: fn(() => Promise.resolve(true)) },
  fromLibrary: { subtitle: "", use: fn(() => Promise.resolve(true)) },
  remove: fn(() => Promise.resolve(true)),
});

/** Dos slides hechos en un estilo y uno que falta. */
const conFaltante = (over: Partial<CarouselActions>) =>
  carousel({
    slides: [...SLIDES.slice(0, 2), FALTA],
    missingPercent: 2.3,
    missingCount: 1,
    restyle: restyle({ count: 2, percent: 4.7 }),
    ...over,
  });

export const PuedeTomarEstilo: Story = {
  name: "Tu imagen · sin elegir",
  args: {
    carousel: conFaltante({
      reference: tuImagen(null),
      missingReferences: [referencia(0), referencia(1)],
    }),
  },
};

/** Los slides que ya hay no se hicieron con ella: el que falta sale solo con la suya. */
export const ConTuImagen: Story = {
  name: "Tu imagen · elegida",
  args: {
    carousel: conFaltante({
      reference: tuImagen({ src: TU_IMAGEN, gone: false }),
      missingReferences: [{ src: TU_IMAGEN, label: "Tu imagen" }],
    }),
  },
};

/** El tope: la suya y hasta dos slides hechos con ella. */
export const ConTuImagenYSlides: Story = {
  name: "Tu imagen · y los slides hechos con ella",
  args: {
    carousel: conFaltante({
      reference: tuImagen({ src: TU_IMAGEN, gone: false }),
      missingReferences: [{ src: TU_IMAGEN, label: "Tu imagen" }, referencia(0), referencia(1)],
    }),
  },
};

/** Se borró: se dice antes del clic y no se genera nada hasta elegir otra o quitarla. */
export const TuImagenBorrada: Story = {
  name: "Tu imagen · ya no está",
  args: {
    carousel: conFaltante({ reference: tuImagen({ src: TU_IMAGEN, gone: true }) }),
  },
};

/** Con slides sin imagen: «Aplicar» cuenta solo las que tienen, junto a «Generar las que faltan». */
export const ConFaltantes: Story = {
  name: "Estilo elegido con slides sin imagen",
  args: {
    carousel: carousel({
      style: "ilus",
      slides: [
        ...SLIDES.slice(0, 2),
        { id: "c0a1e2b3-0005-4c00-8000-000000000005", imagePrompt: "El cierre: la fila de gente" },
      ],
      missingPercent: 2.3,
      missingCount: 1,
      restyle: restyle({ count: 2, percent: 4.7, pending: "ilus" }),
    }),
  },
};
