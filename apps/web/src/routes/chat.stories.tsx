import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { PEDIDO, RESPUESTA } from "../stories/fixtures/chat.js";
import { ChatPage } from "./chat.js";

// La pantalla de un chat al que le contestan desde otro lado (F12.9 PR5): uno que
// abrió el asistente, o uno de Telegram abierto aquí. Los estados del turno de esta
// pestaña están en Chat/Estados del turno.

const mensaje = (id: string, role: "user" | "assistant", text: string) => ({
  id,
  role,
  parts: [{ type: "text", text }],
});
const PEDIDA = [mensaje("m-1", "user", PEDIDO)];
const api = (messages: object[], running: boolean) => ({
  "/api/chats/chat-1/messages": { body: messages },
  "/api/chats/chat-1/turn": { body: { running } },
  "/api/chats/chat-1/turn/stop": { status: 200, body: {} },
});

const meta = {
  title: "Chat/Pantalla",
  component: ChatPage,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={["/chats/chat-1"]}>
        <div className="h-dvh">
          <Routes>
            <Route path="/chats/:id" element={<Story />} />
          </Routes>
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof ChatPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Los puntos y «Detener», sin «Reintentar»: no se quedó sin respuesta. */
export const Respondiendo: Story = {
  name: "Le están contestando en otro lado",
  parameters: { api: api(PEDIDA, true) },
};

export const SinRespuesta: Story = {
  name: "Nadie le contestó",
  parameters: { api: api(PEDIDA, false) },
};

export const Contestado: Story = {
  parameters: { api: api([...PEDIDA, mensaje("m-2", "assistant", RESPUESTA)], false) },
};
