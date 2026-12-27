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

/** Con la línea de cierre al pie (pulido post-F12.7). */
export const Lista: Story = {
  name: "Imagen lista",
  parameters: { chatImages: [chatGeneration("done")] },
};

const DOS = respuesta([
  texto("Aquí van dos direcciones."),
  imagePart(),
  imagePart({ proposalId: "propuesta-kraft", description: DESCRIPCION_KRAFT }),
]);
const deKraft = (status: Parameters<typeof chatGeneration>[0]) =>
  chatGeneration(status, { requestId: "propuesta-kraft", description: DESCRIPCION_KRAFT });

/** Un solo cierre para las dos, en plural. */
export const DosListas: Story = {
  name: "Dos imágenes listas (un cierre)",
  args: { message: DOS },
  parameters: { chatImages: [chatGeneration("done"), deKraft("done")] },
};

export const UnaListaUnaEnCamino: Story = {
  name: "Una lista y otra en camino (sin cierre)",
  args: { message: DOS },
  parameters: { chatImages: [chatGeneration("done"), deKraft("generating")] },
};

export const UnaListaUnaFallo: Story = {
  name: "Una lista y otra que falló (cierre de una)",
  args: { message: DOS },
  parameters: { chatImages: [chatGeneration("done"), deKraft("failed")] },
};

export const TodasFallaron: Story = {
  name: "Todas fallaron (sin cierre)",
  args: { message: DOS },
  parameters: { chatImages: [chatGeneration("failed"), deKraft("blocked")] },
};

/** La imagen ya está pintada y el texto sigue llegando: entra arriba de ella. */
export const TextoLlegando: Story = {
  name: "El texto llega con la imagen ya pintada",
  args: {
    message: respuesta([
      imagePart(),
      { type: "text", text: "Te propongo un fondo suave, sin nada que", state: "streaming" },
    ]),
    streamingNow: true,
    canRegenerate: false,
  },
};

// Post-F12 PR3: varias versiones de la misma propuesta, cruzadas por el store
// como en la app (la elegida a mano manda sobre la más nueva).
const minutosAntes = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const version = (n: number, assetId: string, over: Parameters<typeof chatGeneration>[1] = {}) =>
  chatGeneration("done", {
    id: `gen-v${String(n)}`,
    batchId: `lote-v${String(n)}`,
    assetId,
    createdAt: minutosAntes(60 - n * 10),
    settledAt: minutosAntes(59 - n * 10),
    ...over,
  });
const VERSIONES = [
  version(1, "a1b2c3d4-0008-4a00-8000-000000000008", { chosenAt: minutosAntes(5) }),
  version(2, "a1b2c3d4-0006-4a00-8000-000000000006", { generator: "google:gemini-nano-banana-3" }),
  version(3, "a1b2c3d4-0007-4a00-8000-000000000007"),
];

export const ConVersiones: Story = {
  name: "Imagen con versiones (elegida la 1.ª)",
  parameters: {
    chatImages: VERSIONES,
    api: {
      [PATH]: { body: chatGeneration("generating", { id: "gen-v4", batchId: "lote-v4" }) },
      [`${PATH}/gen-v2/choose`]: { body: { ...VERSIONES[1], chosenAt: new Date().toISOString() } },
      [`${PATH}/gen-v3/choose`]: { body: { ...VERSIONES[2], chosenAt: new Date().toISOString() } },
    },
  },
};

export const VersionQueFallo: Story = {
  name: "Otra versión que falló (tira para volver)",
  parameters: {
    chatImages: [
      version(1, "a1b2c3d4-0008-4a00-8000-000000000008"),
      chatGeneration("failed", {
        id: "gen-v2",
        batchId: "lote-v2",
        createdAt: minutosAntes(10),
        settledAt: minutosAntes(9),
      }),
    ],
    api: {
      [`${PATH}/gen-v1/choose`]: {
        body: {
          ...version(1, "a1b2c3d4-0008-4a00-8000-000000000008"),
          chosenAt: new Date().toISOString(),
        },
      },
    },
  },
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
