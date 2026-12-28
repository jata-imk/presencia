import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { fn } from "storybook/test";
import type { ChatUIMessage } from "../../lib/chat-types.js";
import { ayuda, revision } from "../../stories/fixtures/app-reads.js";
import { texto } from "../../stories/fixtures/web.js";
import { AssistantMessage } from "./AssistantMessage.js";

// Una respuesta que consultó la ayuda de Presencia o la cuenta del creator (F12.9
// PR3): un paso más de la lista única, y sus enlaces a pantallas de la app.

const respuesta = (parts: unknown[]) =>
  ({ id: "respuesta-consulta", role: "assistant", parts }) as ChatUIMessage;

const meta = {
  title: "Chat/Respuesta que consulta Presencia",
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

export const Revisando: Story = {
  args: {
    message: respuesta([revision("programadas", { state: "input-available" })]),
    streamingNow: true,
    canRegenerate: false,
  },
};

export const RevisoLoProgramado: Story = {
  name: "Revisó lo programado",
  args: {
    message: respuesta([
      revision("programadas"),
      texto(
        "Mañana salen dos en Instagram:\n\n- **09:00** · Tres errores al ponerle precio a tu taller\n- **18:00** · Frappé de temporada\n\nLas ves en tu [Calendario](/calendario?d=2026-12-28).",
      ),
    ]),
  },
};

export const ConsultoLaAyuda: Story = {
  name: "Consultó la ayuda",
  args: {
    message: respuesta([
      ayuda(["conectar_redes"]),
      texto(
        "En [Canales conectados](/configuracion/canales):\n\n1. Toca **Conectar red**; se abre una pestaña nueva.\n2. Elige LinkedIn e inicia sesión.\n3. Regresa y toca **Ya conecté mi cuenta**.",
      ),
    ]),
  },
};

/** Tres temas en un teléfono: el paso no se corta. */
export const VariosTemas: Story = {
  args: {
    message: respuesta([
      ayuda(["mover_o_cancelar_programadas", "publicacion_fallida", "calendario"]),
      texto("Ábrela en tu [Calendario](/calendario) y toca **Reprogramar**."),
    ]),
  },
};

export const VariosPasos: Story = {
  args: {
    message: respuesta([
      revision("resultados"),
      revision("ritmo"),
      ayuda(["metas_y_horarios"]),
      texto("Tu mejor hora en Instagram son los jueves de 18 a 21 h."),
    ]),
  },
};

export const NoSePudo: Story = {
  name: "No se pudo",
  args: {
    message: respuesta([
      revision("cuenta", { ok: false }),
      texto(
        "No pude consultar tu cuota en este momento. La ves en [Créditos y plan](/configuracion/plan).",
      ),
    ]),
  },
};

export const Detenida: Story = {
  args: { message: respuesta([revision("borradores", { state: "input-available" })]) },
};

/** Una pantalla que el modelo inventó se queda como texto; una página de fuera abre otra pestaña. */
export const Enlaces: Story = {
  args: {
    message: respuesta([
      texto(
        "Existe: [Ritmo](/ritmo). Inventada: [Equipo](/configuracion/equipo). De fuera: [Instagram](https://www.instagram.com/).",
      ),
    ]),
  },
};
