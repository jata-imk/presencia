import type { ChatSharePreviewDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { ENLACE, VISTA_PREVIA } from "../../stories/fixtures/chat-compartido.js";
import { ModalCompartir } from "./ModalCompartir.js";

// Compartir un chat (F12.9 PR7, ADR-034): se revisa y luego se crea el enlace.
// Vive en un portal: revísalo con el tema "Oscuro", no "Lado a lado".

const RUTA = `/api/chats/${ENLACE.chatId}/share`;
const REVISAR = `${RUTA}/preview`;

const conMensajes = (messages: ChatSharePreviewDto["content"]["messages"]) => ({
  [REVISAR]: { body: { ...VISTA_PREVIA, content: { ...VISTA_PREVIA.content, messages } } },
});

const meta = {
  title: "Compartir/Modal",
  component: ModalCompartir,
  args: { chatId: ENLACE.chatId, mode: "share", onClose: fn() },
  parameters: { api: { [REVISAR]: { body: VISTA_PREVIA } } },
} satisfies Meta<typeof ModalCompartir>;

export default meta;
type Story = StoryObj<typeof meta>;

const tocar =
  (name: string): NonNullable<Story["play"]> =>
  async () => {
    const boton = await within(document.body).findByRole("button", { name });
    // Se prende cuando llega la vista previa.
    await within(document.body).findByRole("region", { name: "Vista previa" });
    await userEvent.click(boton);
  };

export const Revisar: Story = { name: "Vista previa" };

export const SinAdjuntos: Story = {
  name: "Sin adjuntos",
  parameters: {
    api: conMensajes([
      { role: "user", parts: [{ type: "text", text: "¿Qué publico hoy?" }] },
      { role: "assistant", parts: [{ type: "text", text: "Algo corto sobre el taller." }] },
    ]),
  },
};

export const ChatVacio: Story = { name: "Chat vacío", parameters: { api: conMensajes([]) } };

export const Cargando: Story = {
  parameters: { api: { [REVISAR]: { pending: true, body: null } } },
};

export const NoCargo: Story = {
  name: "No cargó",
  parameters: { api: { [REVISAR]: { status: 500, body: { message: "Algo falló." } } } },
};

/** Ya no se cancela: el enlace se está creando. */
export const Creando: Story = {
  name: "Creando el enlace",
  parameters: {
    api: { [REVISAR]: { body: VISTA_PREVIA }, [RUTA]: { pending: true, body: null } },
  },
  play: tocar("Crear enlace"),
};

export const EnlaceListo: Story = {
  name: "Enlace listo",
  parameters: { api: { [REVISAR]: { body: VISTA_PREVIA }, [RUTA]: { body: ENLACE } } },
  play: tocar("Crear enlace"),
};

export const CambioMientras: Story = {
  name: "El chat cambió mientras lo revisabas",
  parameters: {
    api: {
      [REVISAR]: { body: VISTA_PREVIA },
      [RUTA]: {
        status: 409,
        body: {
          message: "El chat cambió mientras lo revisabas. Revisa cómo quedó antes de compartirlo.",
        },
      },
    },
  },
  play: tocar("Crear enlace"),
};

export const Actualizar: Story = { args: { mode: "update" } };

export const VerEnlace: Story = {
  name: "Ver el enlace",
  args: { mode: "view" },
  parameters: { api: { [RUTA]: { body: { share: ENLACE } } } },
};

export const YaNoCompartido: Story = {
  name: "Ver uno que ya se quitó",
  args: { mode: "view" },
  parameters: { api: { [RUTA]: { body: { share: null } } } },
};
