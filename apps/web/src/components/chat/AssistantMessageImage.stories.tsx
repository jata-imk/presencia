import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn } from "storybook/test";
import type { ChatUIMessage } from "../../lib/chat-types.js";
import {
  DESCRIPCION_KRAFT,
  IMAGE_CHAT_ID,
  chatGeneration,
  daysAgo,
  imagePart,
} from "../../stories/fixtures/chat-image.js";
import { AssistantMessage } from "./AssistantMessage.js";

// Una respuesta que propone imágenes (F12 PR11a-2), con el bloque conectado a
// `chat-image-store` (sembrado con `parameters.chatImages`). "Generar" pide
// contra la API de ejemplo: la respuesta es la de `parameters.api`.

const texto = (text: string) => ({ type: "text", text, state: "done" });

function respuesta(parts: unknown[]): ChatUIMessage {
  return { id: "respuesta-imagen", role: "assistant", parts } as ChatUIMessage;
}

const PATH = `/api/chats/${IMAGE_CHAT_ID}/image-generations`;

const meta = {
  title: "Chat/Respuesta con imagen",
  component: AssistantMessage,
  args: {
    message: respuesta([
      texto(
        "Te propongo un fondo suave, sin nada que compita con la frase. Si quieres otro tono, cambia la descripción antes de generarla.",
      ),
      imagePart(),
      texto(
        "Cuando esté lista, la encuentras en tu Biblioteca para usarla en cualquier publicación.",
      ),
    ]),
    chatId: IMAGE_CHAT_ID,
    isLast: true,
    streamingNow: false,
    canRegenerate: true,
    onRegenerate: fn(),
  },
  parameters: { api: { [PATH]: { body: chatGeneration("generating") } } },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="max-w-[732px]">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof AssistantMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** "Generar" la pide: la API de ejemplo contesta que ya va. */
export const UnaPropuesta: Story = { name: "Una propuesta" };

export const DosPropuestas: Story = {
  name: "Dos propuestas en una respuesta",
  args: {
    message: respuesta([
      texto("Aquí van dos direcciones. Genera la que te guste, o las dos."),
      imagePart(),
      texto("O algo con más textura:"),
      imagePart({ proposalId: "propuesta-kraft", description: DESCRIPCION_KRAFT }),
    ]),
  },
};

export const Generandose: Story = {
  name: "Imagen generándose",
  parameters: { chatImages: [chatGeneration("generating")] },
};

export const Lista: Story = {
  name: "Imagen lista",
  parameters: { chatImages: [chatGeneration("done")] },
};

export const PropuestaVieja: Story = {
  name: "Propuesta vieja",
  args: {
    message: respuesta([
      texto("Te propongo un fondo suave, sin nada que compita con la frase."),
      imagePart({ proposedAt: daysAgo(23) }),
    ]),
  },
};

// Review del PR 14: lo que no es bloque se ve en la línea de pasos.
const pasoDeImagen = (state: string, output?: unknown) => ({
  type: "tool-crear_imagen",
  toolCallId: "imagen-paso",
  state,
  input: { descripcion: DESCRIPCION_KRAFT, proporcion: "1:1" },
  ...(output ? { output } : {}),
});

/** "Genera la de arriba": el bloque es el de esa propuesta; aquí, el paso. */
export const GeneraLaAnterior: Story = {
  name: "Generar una propuesta anterior",
  args: {
    message: respuesta([
      pasoDeImagen("output-available", { proposalId: null, generaPropuesta: "propuesta-kraft" }),
      texto("Listo, ya la estoy generando arriba. Te aviso cuando esté."),
    ]),
  },
};

export const ImagenConError: Story = {
  name: "No pudo preparar la imagen",
  args: {
    message: respuesta([
      pasoDeImagen("output-error"),
      texto("No pude preparar la imagen. ¿La intento con otra descripción?"),
    ]),
  },
};

export const ImagenPreparandose: Story = {
  name: "Preparando la imagen (en vivo)",
  args: { message: respuesta([pasoDeImagen("input-available")]), streamingNow: true },
};
