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
    action: "mover_chat",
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

const PROGRAMAR =
  "Programar en Instagram (Café La Ceiba): viernes 29 de enero, 19:00\n«El pan de muerto ya salió del horno, y este año trae relleno de cajeta.»";

/** Lo que va a pasar, y de qué publicación. Siempre pide el botón. */
export const Programar: Story = {
  args: {
    action: "programar_borrador",
    title: `${PROGRAMAR}\nCon tu foto «pan-de-muerto.jpg»`,
    alwaysLabel: undefined,
  },
};

/** Los avisos no impiden confirmar: dicen lo que conviene ver antes. */
export const ProgramarConAvisos: Story = {
  name: "Programar, con avisos",
  args: {
    action: "programar_borrador",
    title: `${PROGRAMAR}\n⚠ Su imagen se está generando: confírmala cuando la veas.\n⚠ Ya tienes otra en Instagram a esa misma hora: «Horarios de Día de Muertos».\n⚠ Ya tienes otra cerca de esa hora: Facebook, 19:15.`,
    alwaysLabel: undefined,
  },
};

export const Mover: Story = {
  name: "Mover una programada",
  args: {
    action: "programar_borrador",
    title:
      "Mover tu publicación de LinkedIn (Café La Ceiba): del jueves 28 de enero, 19:00 al viernes 29 de enero, 09:00\n«Lo que aprendí de cobrar por adelantado.»\n⚠ Sale solo con texto, sin imagen.",
    alwaysLabel: undefined,
  },
};

/** Confirmó antes de que estuviera la imagen: la misma tarjeta sirve después. */
export const ProgramarSinImagenAun: Story = {
  name: "Programar, falló porque falta la imagen",
  args: {
    action: "programar_borrador",
    title: `${PROGRAMAR}\n⚠ Su imagen se está generando: confírmala cuando la veas.`,
    status: "failed",
    result: "La imagen todavía se está generando. Confírmala cuando la veas en el borrador.",
    alwaysLabel: undefined,
  },
};

/** La red no contestó: repetirlo podría publicar dos veces. */
export const ProgramarEnDuda: Story = {
  name: "Programar, en duda",
  args: {
    action: "programar_borrador",
    title: PROGRAMAR,
    status: "unknown",
    result:
      "No pudimos confirmar si quedó programada. Revisa la publicación antes de pedirlo otra vez, para no duplicarla.",
    alwaysLabel: undefined,
  },
};

export const Programada: Story = {
  name: "Programada, con su día en el Calendario",
  decorators: HechoConEnlace.decorators,
  args: {
    action: "programar_borrador",
    status: "done",
    result: "Programé tu publicación de Instagram para el viernes 29 de enero, 19:00.",
    link: { href: "/calendario?d=2027-01-29", label: "Ver en el Calendario" },
  },
};

/** Lo que gasta, antes de gastarlo. */
export const GenerarImagenes: Story = {
  name: "Generar las imágenes de un carrusel",
  args: {
    action: "generar_imagenes",
    title:
      "Generar las 3 imágenes de tu borrador de Instagram (6% de tu cuota del mes)\n«Tres errores al ponerle precio a tu taller.»\nUn slide no dice qué imagen lleva y se queda sin ella.",
    alwaysLabel: "generar las imágenes de un borrador",
  },
};
