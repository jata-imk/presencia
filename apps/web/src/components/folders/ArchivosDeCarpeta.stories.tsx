import type { FolderDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import type { FolderUpload } from "../../lib/folders/folder-files.js";
import type { FolderFilesController } from "../../lib/folders/use-folder-files.js";
import {
  ARCHIVOS,
  CARPETA_ID,
  GUIA,
  MENU,
  VEINTE,
  documento,
  imagen,
} from "../../stories/fixtures/folder-files.js";
import { LIBRARY_PAGE } from "../../stories/fixtures/library.js";
import { SeccionDeArchivos, VeloDeArchivos } from "./ArchivosDeCarpeta.js";

// Los archivos de una carpeta (F12.7 PR5b) en cada estado. La sección recibe
// su controlador: las subidas viajan por XHR, que el stub de la red no cubre.
// Los modales viven en un portal: cada tema se revisa con su opción de la
// barra, no con "Lado a lado".

const CARPETA: FolderDto = {
  id: CARPETA_ID,
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions: null,
  memoryScope: "folder",
  brandVoiceId: null,
  chatCount: 1,
  fileCount: 3,
  createdAt: "2026-12-15T17:00:00.000Z",
};

const archivos = (over: Partial<FolderFilesController> = {}): FolderFilesController => ({
  files: ARCHIVOS,
  failed: false,
  uploads: [],
  room: 17,
  reload: () => new Promise(() => {}),
  addDocuments: fn(),
  addImages: fn(),
  addFromLibrary: () => new Promise(() => {}),
  remove: () => new Promise(() => {}),
  dismiss: fn(),
  retry: fn(),
  ...over,
});

const subida = (over: Partial<FolderUpload>): FolderUpload => ({
  key: over.name ?? "subida",
  name: "lista-de-precios.csv",
  size: 18_000,
  kind: "text",
  status: "uploading",
  percent: 0,
  error: null,
  retryable: false,
  ...over,
});

const meta = {
  title: "Carpetas/Archivos",
  component: SeccionDeArchivos,
  args: { folder: CARPETA, archivos: archivos() },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-(--content-max-w)">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SeccionDeArchivos>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConArchivos: Story = { name: "Con archivos" };

export const Vacia: Story = {
  name: "Vacía",
  args: { archivos: archivos({ files: [], room: 20 }) },
};

export const Cargando: Story = {
  args: { archivos: archivos({ files: null, room: 20 }) },
};

export const ErrorAlCargar: Story = {
  name: "Error al cargar",
  args: { archivos: archivos({ files: null, failed: true, room: 20 }) },
};

/** Suben de uno en uno: uno va, los demás esperan. */
export const Subiendo: Story = {
  args: {
    archivos: archivos({
      files: [MENU],
      uploads: [
        subida({ name: "guia-de-marca-2026.pdf", kind: "pdf", percent: 40 }),
        subida({ name: "lista-de-precios.csv", status: "queued" }),
      ],
    }),
  },
};

/** Ya subió completo y la API lo está leyendo: no hay qué cancelar. */
export const Leyendo: Story = {
  args: {
    archivos: archivos({
      files: [MENU],
      uploads: [
        subida({ name: "guia-de-marca-2026.pdf", kind: "pdf", status: "reading", percent: 100 }),
      ],
    }),
  },
};

/** Una imagen de «Subir desde tu equipo»: ya está en Biblioteca y falta la carpeta. */
export const AgregandoImagen: Story = {
  name: "Agregando una imagen subida",
  args: {
    archivos: archivos({
      files: [MENU],
      uploads: [subida({ name: "terraza.jpg", kind: "image", status: "reading", percent: 100 })],
    }),
  },
};

/** Recién subido: ya se puede usar, su descripción viene en camino. */
export const PreparandoDescripcion: Story = {
  name: "Preparando la descripción",
  args: {
    archivos: archivos({
      files: [MENU, documento("guia-de-marca-2026.pdf", { describing: true })],
    }),
  },
};

/** No llegó (sin cuota, o la cola caída): el siguiente turno la vuelve a pedir. */
export const SinDescripcion: Story = {
  name: "Sin descripción",
  args: { archivos: archivos({ files: [MENU, documento("guia-de-marca-2026.pdf")] }) },
};

export const EscaneadoYRecortado: Story = {
  name: "Escaneado y leído a medias",
  args: {
    archivos: archivos({
      files: [
        documento("recetario-escaneado.pdf", {
          scanned: true,
          description: "Recetas escritas a mano de las bebidas de temporada.",
        }),
        documento("ventas-2026.csv", {
          truncated: true,
          sizeBytes: 5_400_000,
          description: "Ventas por día y por producto de todo el año.",
        }),
      ],
    }),
  },
};

export const Llena: Story = {
  args: { archivos: archivos({ files: VEINTE, room: 0 }) },
};

/** El motivo viene de la API (415, 422 o 409): reintentar no cambia nada. */
export const NoSePudoLeer: Story = {
  name: "No se pudo leer",
  args: {
    archivos: archivos({
      files: [MENU],
      uploads: [
        subida({
          name: "contrato-protegido.pdf",
          kind: "pdf",
          status: "error",
          error: "Este PDF tiene contraseña. Quítasela y vuelve a subirlo.",
        }),
        subida({
          name: "terraza.jpg",
          kind: "image",
          status: "error",
          error: "Las imágenes se agregan con «Elegir de Biblioteca».",
        }),
      ],
    }),
  },
};

export const FalloLaRed: Story = {
  name: "Falló la red",
  args: {
    archivos: archivos({
      files: [MENU],
      uploads: [
        subida({
          name: "guia-de-marca-2026.pdf",
          kind: "pdf",
          status: "error",
          error: "No se pudo subir. Revisa tu conexión e inténtalo de nuevo.",
          retryable: true,
        }),
      ],
    }),
  },
};

const velo = (verdict: "accept" | "type" | "limit"): Story["render"] =>
  function Velo(args) {
    return (
      <div className="relative">
        <SeccionDeArchivos {...args} />
        <VeloDeArchivos verdict={verdict} />
      </div>
    );
  };

export const Arrastrando: Story = { render: velo("accept") };

export const ArrastrandoNoVa: Story = {
  name: "Arrastrando algo que no va",
  render: velo("type"),
};

export const ArrastrandoLlena: Story = {
  name: "Arrastrando con la carpeta llena",
  args: { archivos: archivos({ files: VEINTE, room: 0 }) },
  render: velo("limit"),
};

/** En el cel: los nombres se cortan, los botones de cada fila no. */
export const Movil: Story = {
  name: "Móvil",
  globals: { viewport: { value: "movil" } },
  args: {
    archivos: archivos({
      files: [
        ...ARCHIVOS,
        documento("lista-de-precios-mayoreo-para-restaurantes-y-hoteles-2026.csv", {
          description: GUIA.description,
        }),
      ],
      uploads: [subida({ percent: 65 })],
    }),
  },
};

const clic =
  (name: RegExp): Story["play"] =>
  async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole("button", { name }));
  };

/** Un documento se borra para siempre. */
export const QuitarDocumento: Story = {
  name: "Quitar un documento",
  play: clic(/^Quitar menu/),
};

/** Una imagen solo sale de la carpeta. */
export const QuitarImagen: Story = {
  name: "Quitar una imagen",
  play: clic(/^Quitar fachada/),
};

// «Elegir de Biblioteca» desde una carpeta: varias a la vez. Los demás estados
// del selector están en "Cards/Elegir de Biblioteca".
const CON_BIBLIOTECA = { api: { "/api/library": { body: LIBRARY_PAGE } } };

const marcar =
  (cuantas: number): Story["play"] =>
  async (context) => {
    await clic(/Elegir de Biblioteca/)!(context);
    const casillas = await within(document.body).findAllByRole("checkbox");
    const libres = casillas.filter((c) => !c.hasAttribute("disabled"));
    for (const casilla of libres.slice(0, cuantas)) await userEvent.click(casilla);
  };

export const ElegirVarias: Story = {
  name: "Elegir de Biblioteca · varias",
  parameters: CON_BIBLIOTECA,
  play: marcar(3),
};

/** Caben dos: al marcarlas, las demás se apagan. */
export const ElegirSinLugar: Story = {
  name: "Elegir de Biblioteca · ya no caben más",
  parameters: CON_BIBLIOTECA,
  args: { archivos: archivos({ files: [MENU, imagen(1, "taza.png"), GUIA], room: 2 }) },
  play: marcar(2),
};

/** Una no entró: el motivo en el pie, y lo que falta sigue marcado. */
export const ElegirConError: Story = {
  name: "Elegir de Biblioteca · una no entró",
  parameters: CON_BIBLIOTECA,
  args: {
    archivos: archivos({
      addFromLibrary: () => Promise.resolve("Esa imagen ya no está en tu Biblioteca."),
    }),
  },
  play: async (context) => {
    await marcar(2)!(context);
    await userEvent.click(
      await within(document.body).findByRole("button", { name: "Agregar 2 imágenes" }),
    );
  },
};
