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
    children: "Faltan las 3 imágenes del carrusel. Genéralas ahora o elige qué hacer al programar.",
    action: { label: "Ir al carrusel", onClick: fn() },
  },
};

// 2026-12-24: el mismo aviso con el precio de generarlas desde ahí. El primero
// se queda para cuando algo lo impide (un slide sin descripción).
export const CarruselConPrecio: Story = {
  name: "Carrusel sin generar, con precio",
  args: {
    Icon: ImageIcon,
    children:
      "Faltan las imágenes de los slides 2 y 3. Genéralas ahora o elige qué hacer al programar.",
    action: { label: "Generar 2 imágenes · 4.7%", onClick: fn() },
    secondary: { label: "Ir al carrusel", onClick: fn() },
  },
};

export const CarruselPidiendo: Story = {
  name: "Carrusel sin generar, pidiéndolas",
  args: {
    ...CarruselConPrecio.args,
    action: { label: "Generar 2 imágenes · 4.7%", onClick: fn(), disabled: true },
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
