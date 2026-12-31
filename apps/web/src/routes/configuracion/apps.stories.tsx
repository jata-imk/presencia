import type { AppConnectionDto, ConfirmAppConnectionDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { userEvent, within } from "storybook/test";
import type { RespuestaDeHistoria } from "../../../.storybook/mock-api.js";
import { AppsConectadasPage } from "./apps.js";

// Configuración › Apps conectadas (F12.9 PR8, ADR-035).

const RUTA = "/api/app-connections";
const ID = "00000000-0000-4000-8000-00000000000";

const NOTION: AppConnectionDto = {
  id: `${ID}1`,
  app: "notion",
  status: "active",
  accountLabel: "Notion de Ana Canul",
  connectedAt: "2026-12-30T18:00:00.000Z",
};
const DRIVE: AppConnectionDto = {
  id: `${ID}2`,
  app: "googledrive",
  status: "active",
  accountLabel: null,
  connectedAt: "2026-12-12T18:00:00.000Z",
};
const CANVA: AppConnectionDto = { ...DRIVE, id: `${ID}3`, app: "canva", status: "expired" };
const TRELLO: AppConnectionDto = {
  id: `${ID}4`,
  app: "trello",
  status: "pending",
  accountLabel: null,
  connectedAt: null,
};
const BOX: AppConnectionDto = { ...DRIVE, id: `${ID}6`, app: "box", status: "check_app" };
const GITHUB: AppConnectionDto = { ...DRIVE, id: `${ID}5`, app: "github", status: "disconnecting" };

const con = (...connections: AppConnectionDto[]): Record<string, RespuestaDeHistoria> => ({
  [RUTA]: { body: { enabled: true, connections } },
});

/** Volver de dar permiso, con lo que contesta el servidor. */
const regreso = (done: ConfirmAppConnectionDto, ...connections: AppConnectionDto[]) => ({
  ruta: `/configuracion/apps?conexion=${ID}1&status=success`,
  api: { ...con(...connections), [`${RUTA}/confirm`]: { body: done } },
});

const meta = {
  title: "Configuración/Apps conectadas",
  component: AppsConectadasPage,
  decorators: [
    (Story, { parameters }) => (
      <MemoryRouter initialEntries={[(parameters.ruta as string) ?? "/configuracion/apps"]}>
        <div className="max-w-(--content-max-w)">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  parameters: { api: con() },
} satisfies Meta<typeof AppsConectadasPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SinApps: Story = { name: "Sin apps" };

export const Conectadas: Story = { parameters: { api: con(NOTION, DRIVE) } };

export const CadaEstado: Story = {
  name: "Cada estado",
  parameters: { api: con(NOTION, CANVA, TRELLO, GITHUB, BOX) },
};

export const Buscar: Story = {
  parameters: { api: con(NOTION) },
  play: async ({ canvasElement }) => {
    await userEvent.type(
      await within(canvasElement).findByRole("textbox", { name: "Buscar una app" }),
      "google",
    );
  },
};

export const SinResultados: Story = {
  name: "Buscar sin resultados",
  play: async ({ canvasElement }) => {
    await userEvent.type(
      await within(canvasElement).findByRole("textbox", { name: "Buscar una app" }),
      "instagram",
    );
  },
};

export const Todas: Story = {
  name: "Ver todas",
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", { name: "Ver todas" }));
  },
};

export const AntesDeSalir: Story = {
  name: "Antes de salir",
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", { name: "Notion" }));
  },
};

export const AntesDeSalirConTodo: Story = {
  name: "Antes de salir (Google, y pide un dato)",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByRole("textbox", { name: "Buscar una app" }),
      "google ads",
    );
    await userEvent.click(await canvas.findByRole("button", { name: "Google Ads" }));
  },
};

export const NoSePudoAbrir: Story = {
  name: "No se pudo abrir la página",
  parameters: {
    api: {
      [RUTA]: {
        body: { enabled: true, connections: [] },
        despues: {
          status: 503,
          body: {
            message:
              "No pudimos comunicarnos con el servicio que conecta las apps. Inténtalo de nuevo en un momento.",
          },
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", { name: "Notion" }));
    await userEvent.click(await within(document.body).findByRole("button", { name: "Continuar" }));
  },
};

export const Desconectar: Story = {
  parameters: { api: con(NOTION) },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Desconectar Notion" }),
    );
  },
};

/** Google retira juntos los permisos de varias apps: se avisa antes. */
export const DesconectarUnaDeGoogle: Story = {
  name: "Desconectar una de Google con otras conectadas",
  parameters: {
    api: con(
      { ...DRIVE, status: "active" },
      { ...DRIVE, id: `${ID}7`, app: "googledocs", status: "active" },
      { ...DRIVE, id: `${ID}8`, app: "gmail", status: "active" },
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Desconectar Google Drive" }),
    );
  },
};

/** Se desconectó, pero la lista ya no se pudo volver a cargar: no la enseña como conectada. */
export const NoRecargo: Story = {
  name: "Desconectar sin poder recargar la lista",
  parameters: {
    api: {
      [RUTA]: {
        body: { enabled: true, connections: [NOTION] },
        despues: { status: 503, body: { message: "No se pudieron cargar tus apps." } },
      },
      [`${RUTA}/${NOTION.id}`]: { body: { result: "pending" } },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(await page.findByRole("button", { name: "Desconectar Notion" }));
    await userEvent.click(await page.findByRole("button", { name: "Desconectar" }));
  },
};

/** La quitaron en otra pestaña: dice que ya no está, y la lista se actualiza. */
export const YaNoEstaba: Story = {
  name: "Ya no estaba conectada",
  parameters: {
    api: {
      [RUTA]: {
        body: { enabled: true, connections: [CANVA] },
        despues: { body: { enabled: true, connections: [] } },
      },
      [`${RUTA}/${CANVA.id}`]: {
        status: 404,
        body: { message: "Esta app ya no está conectada." },
      },
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Quitar Canva" }),
    );
  },
};

export const TerminandoDeConectar: Story = {
  name: "Terminando de conectar",
  parameters: {
    ruta: `/configuracion/apps?conexion=${ID}1`,
    api: { ...con(), [`${RUTA}/confirm`]: { body: null, pending: true } },
  },
};

export const VolvioConectada: Story = {
  name: "Volvió conectada",
  parameters: regreso({ result: "connected", connection: NOTION }, NOTION),
};

export const Cancelo: Story = {
  name: "Volvió sin dar permiso",
  parameters: regreso({ result: "cancelled", app: "notion" }),
};

export const SinCasilla: Story = {
  name: "Volvió sin marcar la casilla",
  parameters: regreso({ result: "missing_permission", app: "googledrive" }),
};

export const Rechazada: Story = {
  name: "No se pudo comprobar",
  parameters: regreso({ result: "rejected", app: null }),
};

export const Apagado: Story = {
  parameters: { api: { [RUTA]: { body: { enabled: false, connections: [] } } } },
};

export const NoCargo: Story = {
  name: "No cargó",
  parameters: { api: { [RUTA]: { status: 500, body: { message: "Algo falló." } } } },
};

export const Cargando: Story = {
  parameters: { api: { [RUTA]: { body: null, pending: true } } },
};
