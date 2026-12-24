import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImageIcon, ImageOff, TriangleAlert } from "lucide-react";
import { fn } from "storybook/test";
import { Notice } from "./PanelParts.js";

const meta = {
  title: "Panel/Aviso",
  component: Notice,
  args: {
    kind: "info",
    Icon: ImageOff,
    children: "Sin imagen: se publicará solo el texto.",
  },
  decorators: [
    (Story) => (
      <div className="max-w-[560px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};

export const InfoConAccion: Story = {
  name: "Info con acción",
  args: { action: { label: "Generar imagen", onClick: fn() } },
};

// Imágenes en las cards (2026-12-23): la card describe sus imágenes y no las
// tiene. El copy sale de missingImagesNotice (lib/cards/card-image.ts).
export const CarruselSinGenerar: Story = {
  name: "Carrusel sin generar",
  args: {
    Icon: ImageIcon,
    children:
      "Faltan las 3 imágenes del carrusel. Genéralas o quita esos slides antes de programar.",
    action: { label: "Ir al carrusel", onClick: fn() },
  },
};

export const ImagenDescritaSinGenerar: Story = {
  name: "Imagen descrita sin generar",
  args: {
    Icon: ImageIcon,
    children:
      "Esta publicación va con imagen y falta generarla. Sin ella, se publicará solo el texto.",
    action: { label: "Ir a la imagen", onClick: fn() },
  },
};

export const ConError: Story = {
  name: "Error",
  args: {
    kind: "error",
    Icon: TriangleAlert,
    children: "Te pasas por 23 caracteres del límite de X (280). Lo que sobra está resaltado.",
  },
};

export const ErrorConAccion: Story = {
  name: "Error con acción",
  args: {
    kind: "error",
    Icon: TriangleAlert,
    children: "No pudimos generar la imagen: el generador tardó demasiado.",
    action: { label: "Reintentar", onClick: fn() },
  },
};
