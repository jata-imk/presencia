import type { ChatSummary, FolderDto } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { userEvent, within } from "storybook/test";
import { useChatsStore } from "../stores/chats-store.js";
import { useFoldersStore } from "../stores/folders-store.js";
import {
  RUTA_VOZ,
  VOZ_COMPLETA,
  VOZ_ID,
  VOZ_RECIEN_CREADA,
} from "../stories/fixtures/voz-de-carpeta.js";
import { folderPath, type FolderTab } from "../lib/folders/folder-tabs.js";
import { ARCHIVOS, CARPETA_ID, GUIA, RUTA_ARCHIVOS } from "../stories/fixtures/folder-files.js";
import { CarpetaPage } from "./carpeta.js";

// La pantalla de una carpeta (F12.7 PR2), en tabs. Primero una historia por tab
// con la carpeta completa; luego los estados de cada una, en su tab. El menú y
// los modales viven en un portal: revísalos con el tema "Oscuro", no "Lado a
// lado". Los estados de una subida están en Carpetas/Archivos.

const ID = CARPETA_ID;
const HACE_UNA_HORA = new Date(Date.now() - 60 * 60 * 1000).toISOString();
const AYER = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();
const HACE_UNA_SEMANA = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

const carpeta = (over: Partial<FolderDto> = {}): FolderDto => ({
  id: ID,
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions:
    "Es la cuenta de Café La Ceiba, una cafetería de especialidad en el centro de Mérida. Escribe cercano y con orgullo local, sin exagerar.\n\nSu WhatsApp es 999 555 0101: úsalo en vez del mío. Cierra cada post con #CaféLaCeiba.",
  memoryScope: "shared",
  brandVoiceId: null,
  chatCount: 3,
  fileCount: ARCHIVOS.length,
  createdAt: "2026-12-15T17:00:00.000Z",
  ...over,
});

const chat = (id: string, title: string, lastMessageAt: string): ChatSummary => ({
  id,
  title,
  folderId: ID,
  archivedAt: null,
  pinnedAt: null,
  responseStyle: null,
  lastMessageAt,
  createdAt: lastMessageAt,
  channels: [],
  shared: false,
});

const CHATS = [
  chat("chat-1", "Lanzamiento del cold brew de temporada", HACE_UNA_HORA),
  chat("chat-2", "Carrusel: cómo tostamos nuestro café", AYER),
  chat("chat-3", "Promo de diciembre para el WhatsApp", HACE_UNA_SEMANA),
];

/**
 * Los stores que lee la pantalla: `parameters.folders` y `parameters.chats`
 * (null = todavía cargando). El preview no los resetea, así que cada historia
 * los pone. `parameters.tab` es la tab con la que abre; sin ella, Chats.
 */
const conStores: Decorator = (Story, { parameters }) => {
  const { folders, chats, tab } = parameters as {
    folders?: FolderDto[] | null;
    chats?: ChatSummary[] | null;
    tab?: FolderTab;
  };
  useFoldersStore.setState({
    folders: folders === undefined ? [carpeta()] : folders,
    loadFailed: false,
  });
  useChatsStore.setState({ chats: chats === undefined ? CHATS : chats, error: null });
  return (
    <MemoryRouter initialEntries={[folderPath(ID, tab)]}>
      <Routes>
        <Route path="/carpetas/:id" element={<Story />} />
        <Route path="*" element={<p className="p-6 text-sm text-fg-muted">Otra pantalla.</p>} />
      </Routes>
    </MemoryRouter>
  );
};

const meta = {
  title: "Carpetas/Pantalla de carpeta",
  component: CarpetaPage,
  decorators: [conStores],
  parameters: {
    layout: "fullscreen",
    api: {
      [`/api/folders/${ID}`]: { body: carpeta() },
      [RUTA_ARCHIVOS]: { body: ARCHIVOS },
    },
  },
} satisfies Meta<typeof CarpetaPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const conVoz = [carpeta({ brandVoiceId: VOZ_ID })];
const aislada = [carpeta({ memoryScope: "folder" })];

// Una por tab.

/** Con la que abre la carpeta. */
export const Chats: Story = {};

export const Instrucciones: Story = { parameters: { tab: "instrucciones" } };

export const Archivos: Story = { parameters: { tab: "archivos" } };

export const Voz: Story = {
  parameters: { tab: "voz", folders: conVoz, api: { [RUTA_VOZ]: { body: VOZ_COMPLETA } } },
};

export const Memoria: Story = { parameters: { tab: "memoria", folders: aislada } };

// Los estados de cada una.

const vacia = {
  folders: [
    carpeta({
      icon: null,
      name: "Cliente Acme",
      instructions: null,
      chatCount: 0,
      fileCount: 0,
    }),
  ],
  chats: [],
  api: { [RUTA_ARCHIVOS]: { body: [] } },
};

/** Sin chats, archivos ni instrucciones. */
export const Vacia: Story = { name: "Vacía", parameters: vacia };

/** Lo primero que se ve al crear una carpeta desde el sidebar. */
export const RecienCreada: Story = {
  name: "Recién creada",
  parameters: { ...vacia, tab: "instrucciones" },
};

const escribir: Story["play"] = async ({ canvasElement }) => {
  const caja = await within(canvasElement).findByLabelText("Instrucciones de la carpeta");
  await userEvent.type(caja, " Los domingos no abren.");
};

/** El PATCH nunca vuelve: «Guardando…» junto al label. */
export const Guardando: Story = {
  parameters: {
    tab: "instrucciones",
    api: { [`/api/folders/${ID}`]: { body: null, pending: true } },
  },
  play: escribir,
};

const NO_GUARDA = {
  [`/api/folders/${ID}`]: {
    status: 503,
    body: { message: "No pudimos guardar. Vuelve a intentarlo." },
  },
};

/** El PATCH falla: el aviso junto al label y el mensaje debajo de la caja. */
export const ErrorAlGuardar: Story = {
  name: "Error al guardar",
  parameters: { tab: "instrucciones", api: NO_GUARDA },
  play: escribir,
};

/** El mismo error, visto desde otra tab: la suya lleva un punto. */
export const ErrorDesdeOtraTab: Story = {
  name: "Error al guardar, desde otra tab",
  parameters: { tab: "instrucciones", api: NO_GUARDA },
  play: async (context) => {
    await escribir(context);
    await userEvent.click(within(context.canvasElement).getByRole("tab", { name: "Voz" }));
  },
};

/** La lista de carpetas todavía no llega. */
export const Cargando: Story = {
  parameters: { folders: null, api: { "/api/folders": { body: null, pending: true } } },
};

/** Los chats todavía no llegan; la carpeta sí. */
export const ChatsCargando: Story = {
  name: "Chats cargando",
  parameters: { chats: null, api: { "/api/chats": { body: null, pending: true } } },
};

/** La lista de carpetas no cargó: «Reintentar» en vez de esqueleto para siempre. */
export const ErrorAlCargar: Story = {
  name: "Error al cargar",
  parameters: {
    folders: null,
    api: { "/api/folders": { status: 503, body: { message: "Servicio no disponible" } } },
  },
};

/** La carpeta sí, sus chats no. */
export const ChatsConError: Story = {
  name: "Chats con error",
  parameters: {
    chats: null,
    api: { "/api/chats": { status: 503, body: { message: "Servicio no disponible" } } },
  },
};

/** El id no está en la lista: se borró en otra pestaña, o el enlace es viejo. */
export const NoExiste: Story = {
  name: "No existe",
  parameters: { folders: [] },
};

/** La del creator, que es el default. */
export const VozDelCreator: Story = { name: "Voz del creator", parameters: { tab: "voz" } };

export const VozPropiaSinDatos: Story = {
  name: "Voz propia (recién creada, sin datos fijos)",
  parameters: { tab: "voz", folders: conVoz, api: { [RUTA_VOZ]: { body: VOZ_RECIEN_CREADA } } },
};

/** Compartida con los demás chats, que es el default (F12.7 PR4). */
export const MemoriaCompartida: Story = {
  name: "Memoria compartida",
  parameters: { tab: "memoria" },
};

/** «Recordar entre chats» apagada manda: la sección lo dice. */
export const MemoriaApagadaEnGeneral: Story = {
  name: "Memoria (apagada en general)",
  parameters: {
    tab: "memoria",
    folders: aislada,
    api: { "/api/me": { body: { memoryEnabled: false } } },
  },
};

/** El PATCH falla: el switch regresa a como estaba. */
export const ErrorAlCambiarMemoria: Story = {
  name: "Error al cambiar la memoria",
  parameters: { tab: "memoria", api: NO_GUARDA },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("switch", { name: "Memoria solo de esta carpeta" }),
    );
  },
};

const elegirPropia: Story["play"] = async ({ canvasElement }) => {
  await userEvent.click(
    await within(canvasElement).findByRole("radio", { name: /Voz propia de esta carpeta/ }),
  );
};

/** El POST nunca vuelve. */
export const CreandoVoz: Story = {
  name: "Creando la voz",
  parameters: { tab: "voz", api: { [`/api/folders/${ID}/voz`]: { body: null, pending: true } } },
  play: elegirPropia,
};

export const ErrorAlCrearVoz: Story = {
  name: "Error al crear la voz",
  parameters: {
    tab: "voz",
    api: {
      [`/api/folders/${ID}/voz`]: {
        status: 404,
        body: { message: "Aún no configuras tu voz de marca." },
      },
    },
  },
  play: elegirPropia,
};

/** Volver a la del creator borra la propia: se confirma. */
export const VolverAMiVoz: Story = {
  name: "Volver a mi Voz de marca",
  parameters: { tab: "voz", folders: conVoz, api: { [RUTA_VOZ]: { body: VOZ_COMPLETA } } },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("radio", { name: /Usar mi Voz de marca/ }),
    );
  },
};

/** Las cinco caben en 390 px. */
export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
};

export const MenuDeIconos: Story = {
  name: "Menú de íconos",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Cambiar ícono de la carpeta" }),
    );
  },
};

export const Eliminar: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: "Opciones de la carpeta" }),
    );
    await userEvent.click(
      await within(document.body).findByRole("menuitem", { name: "Eliminar carpeta" }),
    );
  },
};

/** Un solo documento: las imágenes se quedan en Biblioteca y no se cuentan. */
export const EliminarConUnDocumento: Story = {
  name: "Eliminar (un documento)",
  parameters: { api: { [RUTA_ARCHIVOS]: { body: [GUIA] } } },
  play: Eliminar.play,
};

/** La lista no cargó: el aviso va sin número. */
export const EliminarSinSaberCuantos: Story = {
  name: "Eliminar (no se sabe cuántos documentos)",
  parameters: {
    api: { [RUTA_ARCHIVOS]: { status: 503, body: { message: "Servicio no disponible" } } },
  },
  play: Eliminar.play,
};

/** Con memoria propia, el modal pregunta qué hacer con ella; olvidar es el default. */
export const EliminarConMemoriaPropia: Story = {
  name: "Eliminar (memoria solo de la carpeta)",
  parameters: { folders: aislada },
  play: Eliminar.play,
};
