import type { ToolPermissionsDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { HerramientasPage } from "./herramientas.js";

// Configuración › Herramientas (F12.9 PR2): los permisos del asistente.

const DE_FABRICA: ToolPermissionsDto["permissions"] = {
  renombrar_chat: "ask",
  fijar_chat: "ask",
  archivar_chat: "ask",
  mover_chat: "ask",
  cambiar_estilo: "ask",
  abrir_chat: "ask",
  continuar_en_telegram: "ask",
  cambiar_meta: "ask",
  programar_borrador: "ask",
  generar_imagenes: "always",
  poner_imagen: "always",
};
const api = (permissions = DE_FABRICA) => ({
  "/api/tool-permissions": { body: { permissions } satisfies ToolPermissionsDto },
});

const meta = {
  title: "Configuración/Herramientas",
  component: HerramientasPage,
  decorators: [
    (Story) => (
      <div className="max-w-(--content-max-w)">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof HerramientasPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DeFabrica: Story = { name: "De fábrica", parameters: { api: api() } };

export const ConCambios: Story = {
  name: "Con cambios",
  parameters: { api: api({ ...DE_FABRICA, fijar_chat: "always", archivar_chat: "never" }) },
};

export const NoCargo: Story = {
  name: "No cargó",
  parameters: {
    api: {
      "/api/tool-permissions": { status: 500, body: { message: "Algo falló de nuestro lado." } },
    },
  },
};

export const NoGuardo: Story = {
  name: "No se guardó",
  parameters: {
    api: {
      "/api/tool-permissions": {
        body: { permissions: DE_FABRICA } satisfies ToolPermissionsDto,
        despues: { status: 500, body: { message: "No pudimos guardar. Vuelve a intentarlo." } },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const [siempre] = await within(canvasElement).findAllByRole("radio", { name: "Siempre" });
    await userEvent.click(siempre!);
  },
};
