import type { FolderDto } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { useFoldersStore } from "../stores/folders-store.js";
import { ChatsPage } from "./chats.js";

// La pantalla de nuevo chat. Por ahora solo el estado que llegó con F12.7
// PR2: «Nuevo chat en esta carpeta» abre esta pantalla con ?carpeta=<id>, y
// la pastilla dice en qué carpeta va a nacer el chat. Las tendencias no se
// responden: entran las tarjetas de reserva.

const CARPETA: FolderDto = {
  id: "carpeta-ceiba",
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions: "Su WhatsApp es 999 555 0101.",
  memoryScope: "shared",
  brandVoiceId: null,
  chatCount: 3,
  fileCount: 0,
  createdAt: "2026-12-15T17:00:00.000Z",
};

const conCarpeta: Decorator = (Story, { parameters }) => {
  useFoldersStore.setState({ folders: [CARPETA] });
  return (
    <MemoryRouter initialEntries={[(parameters.ruta as string | undefined) ?? "/chats"]}>
      <Routes>
        <Route path="/chats" element={<Story />} />
      </Routes>
    </MemoryRouter>
  );
};

const meta = {
  title: "Chat/Nuevo chat",
  component: ChatsPage,
  decorators: [conCarpeta],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ChatsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EnUnaCarpeta: Story = {
  name: "En una carpeta",
  parameters: { ruta: `/chats?carpeta=${CARPETA.id}` },
};

/** Un ?carpeta= que no está en la lista se ignora: sin pastilla. */
export const CarpetaQueNoExiste: Story = {
  name: "Carpeta que no existe",
  parameters: { ruta: "/chats?carpeta=otra" },
};

export const Movil: Story = {
  name: "En una carpeta, móvil",
  parameters: { ruta: `/chats?carpeta=${CARPETA.id}` },
  globals: { viewport: { value: "movil" } },
};
