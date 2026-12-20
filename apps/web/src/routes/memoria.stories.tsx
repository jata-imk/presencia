import type {
  FolderDto,
  MemoryAnswerDto,
  MemoryHistoryItem,
  MemorySummaryDto,
} from "@presencia/shared";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { ToastViewport } from "../components/ui/Toast.js";
import { useFoldersStore } from "../stores/folders-store.js";
import { CarpetaMemoriaPage } from "./carpeta-memoria.js";
import { MemoriaEntradasPage, MemoriaPage } from "./configuracion/memoria.js";

// Las pantallas del Resumen de memoria (F12.7 PR7 y PR7a-2). La que se lee:
// redactada, redactando, sin poder redactar, vacía, apagada, «Pregunta o
// actualiza», el historial y la de una carpeta. Y la de sus entradas, «Ver y
// editar lo que guardé»: la lista, editando, quitando y sin poder actualizarse.

const haceHoras = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const RESUMEN: MemorySummaryDto = {
  enabled: true,
  updatedAt: haceHoras(3),
  questionsLeft: 20,
  prose: {
    writtenAt: haceHoras(2),
    sections: [
      {
        title: "Panorama",
        text: "Desde Mérida haces contenido de productividad para creators y freelancers, tres veces por semana. Los martes temprano son para grabar. Y aparte de tus videos tienes otro frente: tu curso de automatización.",
      },
      {
        title: "Curso de automatización",
        text: "Lo lanzas en línea en febrero de 2027, con cupo para 40 personas y preventa en enero. A quien todavía lo está pensando lo recibes en una clase abierta y gratis, el primer martes de cada mes.",
      },
      { title: "Personal", text: "Canela, tu gata, a veces sale en tus videos." },
    ],
  },
  entries: [
    {
      id: "e1",
      section: "Panorama",
      text: "Vive en Mérida y hace contenido de productividad para creators y freelancers",
      source: "inferred",
    },
    { id: "e2", section: "Panorama", text: "Publica tres veces por semana", source: "inferred" },
    {
      id: "e3",
      section: "Panorama",
      text: "Prefiere grabar los martes temprano",
      source: "creator",
    },
    {
      id: "e4",
      section: "Curso de automatización",
      text: "Lanza un curso en línea de automatización en febrero de 2027, con cupo para 40 personas, preventa en enero y una clase abierta gratis el primer martes de cada mes para quien todavía lo está pensando",
      source: "inferred",
    },
    {
      id: "e5",
      section: "Personal",
      text: "Su gata se llama Canela y a veces sale en sus videos",
      source: "inferred",
    },
  ],
};

/** Las entradas cambiaron desde el último resumen. */
const SIN_REDACTAR: MemorySummaryDto = { ...RESUMEN, prose: null };

const CHAT = { id: "chat-1", title: "Ideas para el curso" };

const HISTORIAL: MemoryHistoryItem[] = [
  {
    entryId: "e3",
    kind: "changed",
    at: haceHoras(3),
    by: "creator",
    section: "Panorama",
    text: "Prefiere grabar los martes temprano",
    before: ["Graba los lunes"],
    chat: CHAT,
  },
  {
    entryId: "h1",
    kind: "removed",
    at: haceHoras(20),
    by: "creator",
    section: "Personal",
    text: "Está a dieta",
    before: [],
    chat: null,
  },
  {
    entryId: "h2",
    kind: "ended",
    at: haceHoras(50),
    by: "inferred",
    section: "Gimnasio Titán",
    text: "Lleva las redes de Gimnasio Titán",
    before: [],
    chat: CHAT,
  },
  {
    entryId: "e2",
    kind: "changed",
    at: haceHoras(200),
    by: "inferred",
    section: "Panorama",
    text: "Publica tres veces por semana",
    before: ["Publica dos veces por semana", "Los jueves no publica"],
    chat: CHAT,
  },
  {
    entryId: "e5",
    kind: "added",
    at: haceHoras(300),
    by: "inferred",
    section: "Personal",
    text: "Su gata se llama Canela y a veces sale en sus videos",
    before: [],
    chat: CHAT,
  },
];

const CARPETA: FolderDto = {
  id: "carpeta-ceiba",
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions: null,
  memoryScope: "folder",
  brandVoiceId: null,
  chatCount: 3,
  fileCount: 0,
  createdAt: "2026-12-15T17:00:00.000Z",
};

const api = (over: Record<string, unknown> = {}) => ({
  "/api/memoria": { body: RESUMEN },
  "/api/memoria/historial": { body: HISTORIAL },
  ...over,
});

/** `parameters.ruta` y `parameters.folders`: qué pantalla y qué carpetas hay. */
const enSuRuta: Decorator = (_Story, { parameters }) => {
  const { ruta = "/configuracion/voz-de-marca/memoria", folders = [CARPETA] } = parameters as {
    ruta?: string;
    folders?: FolderDto[];
  };
  useFoldersStore.setState({ folders, loadFailed: false });
  return (
    <MemoryRouter initialEntries={[ruta]}>
      <div className="mx-auto max-w-(--content-max-w)">
        <Routes>
          <Route path="/configuracion/voz-de-marca/memoria" element={<MemoriaPage />} />
          <Route
            path="/configuracion/voz-de-marca/memoria/entradas"
            element={<MemoriaEntradasPage />}
          />
          <Route path="/carpetas/:id/memoria" element={<CarpetaMemoriaPage />} />
          <Route path="/carpetas/:id/memoria/entradas" element={<CarpetaMemoriaPage entradas />} />
          <Route path="*" element={<p className="text-sm text-fg-muted">Otra pantalla.</p>} />
        </Routes>
      </div>
      <ToastViewport />
    </MemoryRouter>
  );
};

const meta = {
  title: "Configuración/Resumen de memoria",
  component: MemoriaPage,
  decorators: [enSuRuta],
  parameters: { api: api() },
} satisfies Meta<typeof MemoriaPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const ENTRADAS = "/configuracion/voz-de-marca/memoria/entradas";

export const Redactado: Story = {};

export const Redactando: Story = {
  parameters: {
    api: api({
      "/api/memoria": { body: SIN_REDACTAR },
      "/api/memoria/resumen": { body: null, pending: true },
    }),
  },
};

export const NoSePudoRedactar: Story = {
  name: "No se pudo redactar",
  parameters: {
    api: api({
      "/api/memoria": { body: SIN_REDACTAR },
      "/api/memoria/resumen": { status: 503, body: { message: "x" } },
    }),
  },
};

export const Vacia: Story = {
  name: "Vacía",
  parameters: {
    api: api({
      "/api/memoria": { body: { ...RESUMEN, entries: [], prose: null, updatedAt: null } },
    }),
    folders: [],
  },
};

export const Cargando: Story = {
  parameters: { api: api({ "/api/memoria": { body: null, pending: true } }) },
};

export const NoCargo: Story = {
  name: "No cargó",
  parameters: { api: api({ "/api/memoria": { status: 500, body: { message: "x" } } }) },
};

export const Apagada: Story = {
  name: "Con la memoria apagada (el resumen todavía vale)",
  parameters: { api: api({ "/api/memoria": { body: { ...RESUMEN, enabled: false } } }) },
};

export const ApagadaSinResumen: Story = {
  name: "Con la memoria apagada (algo cambió, no redacta otro)",
  parameters: { api: api({ "/api/memoria": { body: { ...SIN_REDACTAR, enabled: false } } }) },
};

export const Entradas: Story = {
  name: "Lo que guardé",
  parameters: { ruta: ENTRADAS },
};

export const EntradasVacia: Story = {
  name: "Lo que guardé (nada)",
  parameters: {
    ruta: ENTRADAS,
    api: api({
      "/api/memoria": { body: { ...SIN_REDACTAR, entries: [], updatedAt: null } },
    }),
  },
};

export const EntradasApagada: Story = {
  name: "Lo que guardé, con la memoria apagada (solo ver y quitar)",
  parameters: {
    ruta: ENTRADAS,
    api: api({ "/api/memoria": { body: { ...RESUMEN, enabled: false } } }),
  },
};

export const Editando: Story = {
  name: "Lo que guardé (editando)",
  parameters: { ruta: ENTRADAS },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Editar: Prefiere/ }));
  },
};

export const EditarFallo: Story = {
  name: "Lo que guardé (no se pudo guardar)",
  parameters: {
    ruta: ENTRADAS,
    api: api({
      "/api/memoria/entradas/e3": {
        status: 400,
        body: { message: "Por seguridad no guardo contraseñas ni números de tarjetas o cuentas." },
      },
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Editar: Prefiere/ }));
    await userEvent.type(await canvas.findByRole("textbox", { name: /^Editar/ }), ". Otra cosa");
    await userEvent.click(canvas.getByRole("button", { name: "Guardar" }));
  },
};

export const Quitada: Story = {
  name: "Lo que guardé (recién quitada, con «Deshacer»)",
  parameters: { ruta: ENTRADAS, api: api({ "/api/memoria/entradas/e5": { body: {} } }) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Quitar: Su gata/ }));
  },
};

/** El cambio se guardó y la recarga no: la lista de abajo puede ser la de antes. */
export const NoSeActualizo: Story = {
  name: "Lo que guardé (la lista no se pudo actualizar)",
  parameters: {
    ruta: ENTRADAS,
    api: api({
      "/api/memoria": { body: RESUMEN, despues: { status: 500, body: { message: "x" } } },
      "/api/memoria/entradas/e5": { body: {} },
    }),
  },
  play: Quitada.play,
};

/** Lo mismo en la que se lee: el texto de antes no se enseña. */
export const NoSePudoActualizar: Story = {
  name: "Tras un cambio (no se pudo actualizar)",
  parameters: {
    api: api({
      "/api/memoria": { body: RESUMEN, despues: { status: 500, body: { message: "x" } } },
      "/api/memoria/pregunta": {
        body: {
          answer: "Listo, ya no lo recuerdo.",
          changes: [
            {
              kind: "removed",
              text: "Su gata se llama Canela y a veces sale en sus videos",
              before: [],
            },
          ],
          questionsLeft: 19,
        } satisfies MemoryAnswerDto,
      },
    }),
  },
  play: (context) => preguntar("Olvida lo de mi gata")?.(context),
};

/** Escribe en «Pregunta o actualiza» y lo manda. */
const preguntar = (text: string): Story["play"] =>
  async function play({ canvas, userEvent }) {
    await userEvent.type(await canvas.findByRole("textbox", { name: /Cuéntame/ }), text);
    await userEvent.click(canvas.getByRole("button", { name: "Enviar" }));
  };

const respuesta = (over: Partial<MemoryAnswerDto>) =>
  api({
    "/api/memoria/pregunta": {
      body: { answer: "", changes: [], questionsLeft: 19, ...over } satisfies MemoryAnswerDto,
    },
  });

export const Esperando: Story = {
  name: "Pregunta o actualiza (esperando)",
  parameters: { api: api({ "/api/memoria/pregunta": { body: null, pending: true } }) },
  play: preguntar("¿Qué sabes de mi gata?"),
};

export const Contesto: Story = {
  name: "Pregunta o actualiza (contestó, sin cambios)",
  parameters: {
    api: respuesta({ answer: "Tu gata se llama Canela y a veces sale en tus videos." }),
  },
  play: preguntar("¿Qué sabes de mi gata?"),
};

export const CambioAlgo: Story = {
  name: "Pregunta o actualiza (guardó cambios, se redacta otra vez)",
  parameters: {
    api: {
      ...respuesta({
        answer:
          "Va. Ojo: tus datos fijos dicen que publicas dos veces por semana, y esos mandan. Cámbialos en tu Voz de marca.",
        changes: [
          {
            kind: "changed",
            text: "Publica cuatro veces por semana",
            before: ["Publica tres veces por semana"],
          },
          { kind: "added", text: "Su perro se llama Taco", before: [] },
          { kind: "removed", text: "Prefiere grabar los martes temprano", before: [] },
        ],
      }),
      "/api/memoria": { body: RESUMEN, despues: { body: SIN_REDACTAR } },
      "/api/memoria/resumen": { body: null, pending: true },
    },
  },
  play: preguntar("Publico cuatro veces, tengo un perro, Taco, y ya no grabo los martes"),
};

export const PreguntaFallo: Story = {
  name: "Pregunta o actualiza (falló)",
  parameters: {
    api: api({
      "/api/memoria/pregunta": {
        status: 503,
        body: { message: "No pudimos contestarte. Inténtalo de nuevo." },
      },
    }),
  },
  play: preguntar("¿Qué sabes de mi gata?"),
};

export const QuedanPocas: Story = {
  name: "Pregunta o actualiza (le quedan 2 hoy)",
  parameters: { api: api({ "/api/memoria": { body: { ...RESUMEN, questionsLeft: 2 } } }) },
};

export const Tope: Story = {
  name: "Pregunta o actualiza (tope del día)",
  parameters: { api: api({ "/api/memoria": { body: { ...RESUMEN, questionsLeft: 0 } } }) },
};

const abrirHistorial: Story["play"] = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole("button", { name: /Historial/ }));
};

export const Historial: Story = { play: abrirHistorial };

export const HistorialVacio: Story = {
  name: "Historial vacío",
  parameters: { api: api({ "/api/memoria/historial": { body: [] } }) },
  play: abrirHistorial,
};

export const HistorialNoCargo: Story = {
  name: "Historial (no cargó)",
  parameters: { api: api({ "/api/memoria/historial": { status: 500, body: { message: "x" } } }) },
  play: abrirHistorial,
};

export const DeUnaCarpeta: Story = {
  name: "De una carpeta",
  parameters: {
    ruta: `/carpetas/${CARPETA.id}/memoria`,
    api: api({
      "/api/memoria": {
        body: {
          ...RESUMEN,
          prose: {
            writtenAt: haceHoras(2),
            sections: [
              {
                title: "Café La Ceiba",
                text: "Aquí nada sale sin que lo apruebe Rosa, la dueña. Y hay algo que no quiere ver: memes ni bromas sobre el precio.",
              },
            ],
          },
          entries: [
            {
              id: "c1",
              section: "Café La Ceiba",
              text: "La dueña se llama Rosa y aprueba cada publicación",
              source: "inferred",
            },
            {
              id: "c2",
              section: "Café La Ceiba",
              text: "No quiere memes ni bromas sobre el precio",
              source: "creator",
            },
          ],
        } satisfies MemorySummaryDto,
      },
    }),
  },
};

export const CarpetaCompartida: Story = {
  name: "De una carpeta que comparte la memoria",
  parameters: {
    ruta: `/carpetas/${CARPETA.id}/memoria`,
    folders: [{ ...CARPETA, memoryScope: "shared" }],
  },
};
