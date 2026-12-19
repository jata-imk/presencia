import type { FolderDto } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { useFoldersStore } from "../../stores/folders-store.js";
import { ModalMoveToFolder } from "./ModalMoveToFolder.js";

// Mover un chat de carpeta. Lo que llegó con F12.7 PR4: su memoria va con él,
// y al entrar o salir de una carpeta con memoria propia el modal lo dice. Vive
// en un portal: revísalo con el tema "Oscuro", no "Lado a lado".

const carpeta = (
  id: string,
  icon: string,
  name: string,
  memoryScope: FolderDto["memoryScope"],
): FolderDto => ({
  id,
  name,
  icon,
  instructions: null,
  memoryScope,
  brandVoiceId: null,
  chatCount: 2,
  fileCount: 0,
  createdAt: "2026-12-15T17:00:00.000Z",
});

const conCarpetas: Decorator = (Story) => {
  useFoldersStore.setState({
    folders: [
      carpeta("ceiba", "☕", "Café La Ceiba", "folder"),
      carpeta("taller", "🎨", "Taller de acuarela", "folder"),
      carpeta("ideas", "💡", "Ideas sueltas", "shared"),
    ],
  });
  return <Story />;
};

const meta = {
  title: "Chat/Mover de carpeta",
  component: ModalMoveToFolder,
  decorators: [conCarpetas],
  args: {
    chatId: "chat-1",
    chatTitle: "Promo del frappé de horchata",
    currentFolderId: null,
    onClose: fn(),
    onMoved: fn(),
  },
} satisfies Meta<typeof ModalMoveToFolder>;

export default meta;
type Story = StoryObj<typeof meta>;

const elegir =
  (nombre: RegExp): NonNullable<Story["play"]> =>
  async () => {
    await userEvent.click(await within(document.body).findByRole("button", { name: nombre }));
  };

export const SinCambioDeMemoria: Story = {
  name: "A una carpeta compartida (sin aviso)",
  play: elegir(/Ideas sueltas/),
};

export const EntraAUnaAislada: Story = {
  name: "Entra a una con memoria propia",
  play: elegir(/Café La Ceiba/),
};

export const SaleDeUnaAislada: Story = {
  name: "Sale de una con memoria propia",
  args: { currentFolderId: "ceiba" },
  play: elegir(/Sin carpeta/),
};

export const DeUnaAisladaAOtra: Story = {
  name: "De una con memoria propia a otra",
  args: { currentFolderId: "ceiba" },
  play: elegir(/Taller de acuarela/),
};
