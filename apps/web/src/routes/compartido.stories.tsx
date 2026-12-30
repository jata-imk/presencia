import type { SharedChatDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { CHAT_COMPARTIDO, TOKEN_DEMO } from "../stories/fixtures/chat-compartido.js";
import { CompartidoPage } from "./compartido.js";

// La página pública de un chat compartido (F12.9 PR7, ADR-034).

const RUTA = `/api/compartido/${TOKEN_DEMO}`;

const meta = {
  title: "Compartir/Página pública",
  component: CompartidoPage,
  parameters: { layout: "fullscreen" },
  render: () => (
    <MemoryRouter initialEntries={[`/compartido/${TOKEN_DEMO}`]}>
      <Routes>
        <Route path="/compartido/:token" element={<CompartidoPage />} />
      </Routes>
    </MemoryRouter>
  ),
} satisfies Meta<typeof CompartidoPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completa: Story = { parameters: { api: { [RUTA]: { body: CHAT_COMPARTIDO } } } };

/** Se borraron de Biblioteca después de compartir. */
export const ImagenesBorradas: Story = {
  name: "Con imágenes que ya no están",
  parameters: {
    api: {
      [RUTA]: {
        body: {
          ...CHAT_COMPARTIDO,
          messages: [
            {
              role: "assistant",
              parts: [
                {
                  type: "publication",
                  network: "facebook",
                  video: null,
                  text: "Marquesitas de cajeta, hoy desde las 6.",
                  hashtags: [],
                  images: ["content", "borrada-1", "borrada-2"],
                },
                { type: "image", id: "borrada-3" },
              ],
            },
          ],
        } satisfies SharedChatDto,
      },
    },
  },
};

export const Cargando: Story = { parameters: { api: { [RUTA]: { pending: true, body: null } } } };

export const YaNoFunciona: Story = {
  name: "Enlace que ya no funciona",
  parameters: {
    api: { [RUTA]: { status: 404, body: { message: "Este enlace ya no funciona." } } },
  },
};

export const NoAbrio: Story = {
  name: "No se pudo abrir",
  parameters: { api: { [RUTA]: { status: 500, body: { message: "Internal server error" } } } },
};
