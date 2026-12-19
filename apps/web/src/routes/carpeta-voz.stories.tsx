import type { FolderDto } from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { userEvent, within } from "storybook/test";
import { useFoldersStore } from "../stores/folders-store.js";
import {
  CARPETA_CON_VOZ,
  CON_PROPUESTA,
  RUTA_VOZ,
  SIN_PROPUESTAS,
  VOZ_COMPLETA,
  VOZ_RECIEN_CREADA,
} from "../stories/fixtures/voz-de-carpeta.js";
import { CarpetaVozPage } from "./carpeta-voz.js";

// La voz propia de una carpeta (F12.7 PR3): recién creada, completa con una
// propuesta, su estilo de imagen, sin voz propia y cuando no carga. Las piezas
// del editor tienen sus historias en "Configuración/Voz de marca v3".

const conStores: Decorator = (Story, { parameters }) => {
  const { folders } = parameters as { folders?: FolderDto[] };
  useFoldersStore.setState({ folders: folders ?? [CARPETA_CON_VOZ], loadFailed: false });
  return (
    <MemoryRouter initialEntries={[`/carpetas/${CARPETA_CON_VOZ.id}/voz`]}>
      <Routes>
        <Route path="/carpetas/:id/voz" element={<Story />} />
        <Route path="*" element={<p className="p-6 text-sm text-fg-muted">Otra pantalla.</p>} />
      </Routes>
    </MemoryRouter>
  );
};

const completa = {
  [RUTA_VOZ]: { body: VOZ_COMPLETA },
  [`${RUTA_VOZ}/propuestas`]: { body: CON_PROPUESTA },
};

const meta = {
  title: "Carpetas/Voz de carpeta",
  component: CarpetaVozPage,
  decorators: [conStores],
  parameters: { layout: "fullscreen", api: completa },
} satisfies Meta<typeof CarpetaVozPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Trae el estilo del creator; sus datos fijos, ejemplos y audiencia, no. */
export const RecienCreada: Story = {
  name: "Recién creada",
  parameters: {
    api: {
      [RUTA_VOZ]: { body: VOZ_RECIEN_CREADA },
      [`${RUTA_VOZ}/propuestas`]: { body: SIN_PROPUESTAS },
    },
  },
};

export const Completa: Story = {};

export const EstiloDeImagen: Story = {
  name: "Estilo de imagen",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: /Estilo de imagen/ }),
    );
  },
};

/** El enlace es viejo, o la voz se quitó en otra pestaña. */
export const SinVozPropia: Story = {
  name: "Sin voz propia",
  parameters: { folders: [{ ...CARPETA_CON_VOZ, brandVoiceId: null }] },
};

export const ErrorAlCargar: Story = {
  name: "Error al cargar",
  parameters: {
    api: { [RUTA_VOZ]: { status: 404, body: { message: "Esa voz ya no existe." } } },
  },
};

export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
};
