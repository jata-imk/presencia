import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { userEvent, within } from "storybook/test";
import { ENLACE } from "../../stories/fixtures/chat-compartido.js";
import { EnlacesCompartidosPage } from "./enlaces-compartidos.js";

// Configuración › Enlaces compartidos (F12.9 PR7, ADR-034).

const RUTA = "/api/chat-shares";

const meta = {
  title: "Configuración/Enlaces compartidos",
  component: EnlacesCompartidosPage,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="max-w-(--content-max-w)">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  parameters: {
    api: {
      [RUTA]: {
        body: {
          shares: [
            ENLACE,
            {
              ...ENLACE,
              chatId: "00000000-0000-4000-8000-000000000002",
              title:
                "Guion del podcast con Ana sobre marca personal, ventas y todo lo que aprendimos en el año",
              updatedAt: "2026-11-02T18:00:00.000Z",
            },
          ],
        },
      },
    },
  },
} satisfies Meta<typeof EnlacesCompartidosPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConEnlaces: Story = { name: "Con enlaces" };

export const SinEnlaces: Story = {
  name: "Sin enlaces",
  parameters: { api: { [RUTA]: { body: { shares: [] } } } },
};

export const NoCargo: Story = {
  name: "No cargó",
  parameters: { api: { [RUTA]: { status: 500, body: { message: "Algo falló." } } } },
};

export const Confirmar: Story = {
  name: "Dejar de compartir",
  play: async ({ canvasElement }) => {
    const [boton] = await within(canvasElement).findAllByRole("button", {
      name: /Dejar de compartir/,
    });
    await userEvent.click(boton!);
  },
};
