import type { ChatSummary } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn, userEvent, within } from "storybook/test";
import { useChatsStore } from "../../stores/chats-store.js";
import { ChatOptionsMenu } from "./ChatOptionsMenu.js";

// El menú «···» de un chat. La historia llegó con «Compartir» (F12.9 PR7): qué
// ofrece según si el chat ya tiene un enlace. Vive en un portal: revísalo con el
// tema "Oscuro", no "Lado a lado".

const CHAT: ChatSummary = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Campaña de enero",
  folderId: null,
  archivedAt: null,
  pinnedAt: null,
  lastMessageAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  responseStyle: null,
  channels: [],
  shared: false,
};

const meta = {
  title: "Chat/Menú de opciones",
  component: ChatOptionsMenu,
  args: { chatId: CHAT.id, folderId: null, onRenameRequest: fn() },
  decorators: [
    (Story, { parameters }) => {
      useChatsStore.setState({ chats: [{ ...CHAT, shared: parameters.shared === true }] });
      return (
        <MemoryRouter>
          <div className="min-h-96">
            <Story />
          </div>
        </MemoryRouter>
      );
    },
  ],
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Más opciones" }),
    );
  },
} satisfies Meta<typeof ChatOptionsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SinCompartir: Story = { name: "Sin compartir" };
export const Compartido: Story = { parameters: { shared: true } };
