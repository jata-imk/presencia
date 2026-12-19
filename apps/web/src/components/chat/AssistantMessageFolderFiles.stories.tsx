import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { ChatUIMessage } from "../../lib/chat-types.js";
import { abierto, abriendo, vista } from "../../stories/fixtures/attachments.js";
import { texto } from "../../stories/fixtures/web.js";
import { AssistantMessage } from "./AssistantMessage.js";

// F12.7 (ADR-029): una respuesta que abre un archivo de la carpeta del chat.
// Un paso más de la lista única, como volver a ver un adjunto, con sus
// palabras: ese archivo nunca pasó por la conversación.

function respuesta(parts: unknown[]): ChatUIMessage {
  return { id: "respuesta-archivo", role: "assistant", parts } as ChatUIMessage;
}

const UN_ID = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";

const meta = {
  title: "Chat/Respuesta que abre un archivo de la carpeta",
  component: AssistantMessage,
  args: {
    message: respuesta([]),
    chatId: "chat-demo",
    isLast: true,
    streamingNow: false,
    canRegenerate: true,
    onRegenerate: fn(),
  },
  decorators: [
    (Story) => (
      <div className="max-w-[700px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AssistantMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** El modelo lo pide por su id: mientras no hay respuesta, no se enseña. */
export const Abriendo: Story = {
  args: { message: respuesta([abriendo(UN_ID)]), streamingNow: true, canRegenerate: false },
};

export const Abrio: Story = {
  name: "Abrió",
  args: {
    message: respuesta([
      abierto("menu-la-ceiba.md"),
      texto("La marquesita de cajeta está a **$68**. ¿La pongo en el post del domingo?"),
    ]),
  },
};

/** Un PDF por páginas y un texto largo por partes. */
export const AbrioPaginas: Story = {
  name: "Abrió páginas y partes",
  args: {
    message: respuesta([
      abierto("guia-de-marca-2026.pdf", { paginas: "4", totalPaginas: 12 }),
      abierto("ventas-2026.csv", { tipo: "text", paginas: "2", totalPaginas: 4, recortado: true }),
      texto(
        "Tu guía pide no usar «gourmet», y en la segunda parte de tus ventas el frappé va primero.",
      ),
    ]),
  },
};

export const NoDisponible: Story = {
  name: "No disponible",
  args: {
    message: respuesta([
      abierto("promo-navidad.md", { estado: "no_encontrado" }),
      abierto("guia-de-marca-2026.pdf", {
        estado: "pagina_no_disponible",
        paginas: "19",
        totalPaginas: 12,
      }),
      texto("No encontré la promo de Navidad en esta carpeta: puede que la hayas quitado."),
    ]),
  },
};

/** El tope es uno para adjuntos y archivos juntos. */
export const Tope: Story = {
  args: {
    message: respuesta([
      vista("fachada.png"),
      abierto("menu-la-ceiba.md"),
      abierto("guia-de-marca-2026.pdf"),
      abierto("ventas-2026.csv", { estado: "limite" }),
      texto("Ya revisé tres archivos en este mensaje. Si necesitas las ventas, pídemelas en otro."),
    ]),
  },
};
