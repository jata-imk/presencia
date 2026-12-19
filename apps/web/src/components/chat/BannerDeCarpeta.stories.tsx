import type { FolderDto } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { userEvent, within } from "storybook/test";
import { useChatsStore } from "../../stores/chats-store.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { BannerDeCarpeta } from "./BannerDeCarpeta.js";

// El banner de contexto de un chat en carpeta (F12.7 PR4): plegado, abierto, y
// lo que cambia según su voz y su memoria.

const CHAT = "chat-1";
const CARPETA: FolderDto = {
  id: "carpeta-ceiba",
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions:
    "Es la cuenta de Café La Ceiba, una cafetería de especialidad en el centro de Mérida. Escribe cercano y con orgullo local, sin exagerar.\n\nSu WhatsApp es 999 555 0101: úsalo en vez del mío.\nCierra cada post con #CaféLaCeiba.\nNo menciones a otras cafeterías del centro.",
  memoryScope: "folder",
  brandVoiceId: "voz-ceiba",
  chatCount: 1,
  fileCount: 0,
  createdAt: "2026-12-15T17:00:00.000Z",
};

const conStores: Decorator = (Story, { parameters }) => {
  useFoldersStore.setState({
    folders: [{ ...CARPETA, ...(parameters.folder as Partial<FolderDto> | undefined) }],
  });
  useChatsStore.setState({
    chats: [
      {
        id: CHAT,
        title: "Lanzamiento del cold brew",
        folderId: CARPETA.id,
        archivedAt: null,
        pinnedAt: null,
        lastMessageAt: CARPETA.createdAt,
        createdAt: CARPETA.createdAt,
        channels: [],
      },
    ],
    error: null,
  });
  return (
    <MemoryRouter>
      <Story />
    </MemoryRouter>
  );
};

const meta = {
  title: "Chat/Banner de carpeta",
  component: BannerDeCarpeta,
  args: { chatId: CHAT },
  decorators: [conStores],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BannerDeCarpeta>;

export default meta;
type Story = StoryObj<typeof meta>;

const abrir: Story["play"] = async ({ canvasElement }) => {
  for (const boton of await within(canvasElement).findAllByRole("button")) {
    await userEvent.click(boton);
  }
};

export const Plegado: Story = {};

export const Abierto: Story = { play: abrir };

/** La carpeta recién creada: escribe como el creator y comparte memoria. */
export const SinNadaPropio: Story = {
  name: "Sin voz ni instrucciones, memoria compartida",
  parameters: { folder: { instructions: null, brandVoiceId: null, memoryScope: "shared" } },
  play: abrir,
};

/** «Recordar entre chats» apagada manda sobre lo que diga la carpeta. */
export const MemoriaApagada: Story = {
  name: "Memoria apagada",
  parameters: { api: { "/api/me": { body: { memoryEnabled: false } } } },
  play: abrir,
};

export const NombreLargo: Story = {
  name: "Nombre largo",
  parameters: {
    folder: { name: "Cliente: Cafetería y Panadería Artesanal La Ceiba de Santa Ana, Mérida" },
  },
};

export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
  play: abrir,
};

export const MovilPlegado: Story = {
  name: "Móvil, plegado",
  globals: { viewport: { value: "movil" } },
};
