import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn } from "storybook/test";
import type { ChatUIMessage } from "../../lib/chat-types.js";
import {
  ACTION_ID,
  ACTION_RESULT,
  appActionPart,
  assistantAction,
} from "../../stories/fixtures/assistant-actions.js";
import { AssistantMessage } from "./AssistantMessage.js";

// Una respuesta que propone un cambio en la app (F12.9 PR1), con la tarjeta
// conectada a `assistant-actions-store` (sembrado con
// `parameters.assistantActions`). «Hacerlo» pide contra la API de ejemplo.

const texto = (text: string) => ({ type: "text", text, state: "done" });
const respuesta = (parts: unknown[]) =>
  ({ id: "respuesta-accion", role: "assistant", parts }) as ChatUIMessage;

const PATH = `/api/assistant-actions/${ACTION_ID}`;

const meta = {
  title: "Chat/Respuesta con cambio en Presencia",
  component: AssistantMessage,
  args: {
    message: respuesta([appActionPart(), texto("Te lo dejé listo: confírmalo y lo muevo.")]),
    chatId: "chat-demo",
    isLast: true,
    streamingNow: false,
    canRegenerate: true,
    onRegenerate: fn(),
  },
  parameters: {
    assistantActions: [assistantAction("pending")],
    api: {
      [`${PATH}/confirm`]: { body: assistantAction("done") },
      [`${PATH}/decline`]: { body: assistantAction("declined") },
    },
  },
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

/** La tarjeta queda debajo del texto aunque la tool corrió antes. */
export const PorConfirmar: Story = { name: "Por confirmar" };

export const Confirmado: Story = {
  parameters: { assistantActions: [assistantAction("done")] },
};

/** Con «No volver a preguntar»: se hizo en el turno, sin tarjeta que confirmar. */
export const SinPreguntar: Story = {
  name: "Se hizo sin preguntar",
  args: {
    message: respuesta([
      appActionPart({ estado: "hecha", resultado: ACTION_RESULT }),
      texto("Listo, ya está en Clientes."),
    ]),
  },
  parameters: { assistantActions: [assistantAction("done")] },
};

/** El creator contestó que sí en el chat: la tarjeta es la de arriba, y aquí un paso. */
export const ConfirmadoConUnSi: Story = {
  name: "Confirmado con un «sí»",
  args: {
    message: respuesta([
      appActionPart({ estado: "hecha", resultado: ACTION_RESULT, confirmada: true }),
      texto("Listo. ¿Seguimos con el guion?"),
    ]),
  },
};

export const Preparandose: Story = {
  name: "Preparando el cambio (en vivo)",
  args: {
    message: respuesta([{ ...appActionPart(), state: "input-available", output: undefined }]),
    streamingNow: true,
  },
};

const OTRA = "a1b2c3d4-1290-4a00-8000-000000000002";
const FIJAR = "Fijar este chat";

export const DosCambios: Story = {
  name: "Dos cambios en una respuesta",
  args: {
    message: respuesta([
      appActionPart(),
      {
        ...appActionPart({ accionId: OTRA, accion: "fijar_chat", resumen: FIJAR }),
        toolCallId: "accion-2",
      },
      texto("Te dejé los dos para que los confirmes."),
    ]),
  },
  parameters: {
    assistantActions: [
      assistantAction("done"),
      assistantAction("pending", { id: OTRA, action: "fijar_chat", title: FIJAR }),
    ],
  },
};
