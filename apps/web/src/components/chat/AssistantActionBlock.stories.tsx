import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn, userEvent, within } from "storybook/test";
import { ACTION_RESULT, ACTION_TITLE } from "../../stories/fixtures/assistant-actions.js";
import { AssistantActionView } from "./AssistantActionBlock.js";

// La tarjeta de permiso (F12.9 PR1, ADR-033), un estado por historia. La vista
// no toca el store: en la app los llena el GET del chat.

const meta = {
  title: "Chat/Cambio en Presencia",
  component: AssistantActionView,
  args: {
    title: ACTION_TITLE,
    status: "pending",
    result: null,
    alwaysLabel: "mover chats de carpeta",
    busy: false,
    ready: true,
    onConfirm: fn(),
    onDecline: fn(),
  },
} satisfies Meta<typeof AssistantActionView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorConfirmar: Story = { name: "Por confirmar" };

/** Dice dónde se deshace. */
export const SinVolverAPreguntar: Story = {
  name: "Por confirmar, sin volver a preguntar",
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("checkbox"));
  },
};

/** Las que siempre preguntan no ofrecen dejar de hacerlo. */
export const SiemprePregunta: Story = {
  name: "Por confirmar (siempre pregunta)",
  args: { alwaysLabel: undefined },
};

export const TituloLargo: Story = {
  name: "Por confirmar, con nombres largos",
  args: {
    title:
      "Cambiar el nombre del chat «Ideas para la campaña de Día de Muertos con las recetas de la abuela» a «Campaña de octubre: pan de muerto, hanal pixán y altares de clientes»",
    alwaysLabel: "cambiar el nombre de un chat",
  },
};

/** El creator autoriza ese texto: se lee completo antes de aceptar. */
export const AbrirChat: Story = {
  name: "Por confirmar, abrir un chat con su mensaje",
  args: {
    title:
      "Abrir un chat nuevo en la carpeta «Cliente: Café La Ceiba», con este mensaje:\nDame 5 ideas de reels para el café.\n\nQue salgan Rosa, la marquesita de cajeta y el patio, y que cada una se grabe en menos de una hora.",
    alwaysLabel: "abrir chats nuevos",
  },
};

export const Enviando: Story = { name: "Con el clic en camino", args: { busy: true } };

/** Al recargar, antes de saber cómo va: sin botones que ya no sirvan. */
export const Cargando: Story = { name: "Antes de saber cómo va", args: { ready: false } };

/** Se confirmó en otra pestaña. */
export const Haciendose: Story = { name: "Haciéndose", args: { status: "running" } };

export const Hecho: Story = { args: { status: "done", result: ACTION_RESULT } };

export const HechoConEnlace: Story = {
  name: "Hecho, con a dónde ir",
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    status: "done",
    result: "Abrí un chat nuevo en la carpeta «Clientes» y ya estoy contestando ahí.",
    link: { href: "/chats/chat-nuevo", label: "Abrir chat" },
  },
};

export const HechoEnTelegram: Story = {
  name: "Hecho, con enlace de fuera",
  args: {
    status: "done",
    result: "Este chat ya está en tu Telegram: el bot te escribió ahí.",
    link: { href: "https://t.me/presencia_bot", label: "Abrir Telegram" },
  },
};

export const Fallo: Story = {
  name: "Falló",
  args: { status: "failed", result: "No se pudo hacer el cambio. Inténtalo de nuevo." },
};

export const EnDuda: Story = { name: "Se cortó a la mitad", args: { status: "unknown" } };

export const Descartado: Story = { name: "El creator dijo que no", args: { status: "declined" } };
