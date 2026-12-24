import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CardContent, CardImageJob, PublicationCardDto } from "@presencia/shared";
import { card, CONTENIDO, IMAGEN_DEMO } from "../../stories/fixtures/cards.js";
import { DrawerPreview } from "./DrawerPreview.js";

// La vista previa de arriba del drawer de programación (F12 PR12), por
// arquetipo, con y sin imagen, generando y en lote. Recibe las cards por
// props: no lee el store.
//
// El ancho es el del cuerpo del drawer: 520 px menos su padding en
// escritorio, y la hoja de 390 menos el suyo en móvil (`parameters.ancho`).

const ESCRITORIO = 480;
const MOVIL = 350;

// En el futuro a propósito: pasados 5 min (IMAGE_JOB_STALE_MS) un trabajo
// "generando" se da por muerto, y la historia queda abierta horas.
const GENERANDO: CardImageJob = {
  id: "job-demo",
  status: "generating",
  kind: "generate",
  aspectRatio: "4:5",
  assetIds: [],
  startedAt: "2099-01-01T00:00:00.000Z",
};

const slide = (n: number, assetId?: string) => ({
  id: `a1b2c3d4-0000-4000-8000-00000000000${String(n)}`,
  ...(assetId ? { assetId } : {}),
});

const CARRUSEL: CardContent = {
  ...CONTENIDO.instagram,
  assetIds: [IMAGEN_DEMO, IMAGEN_DEMO, IMAGEN_DEMO],
  slides: [slide(1, IMAGEN_DEMO), slide(2, IMAGEN_DEMO), slide(3, IMAGEN_DEMO)],
};

const LARGO_LINKEDIN =
  "Organizar una semana de contenido no es tener más ideas: es decidir cuándo grabas, cuándo editas y cuándo publicas. " +
  "Lo aprendí después de tres meses publicando a la carrera, un martes con todo y un jueves con nada. " +
  "Hoy bloqueo el lunes para grabar, el miércoles para editar y dejo que Presencia programe el resto.";

const ig = (over: Partial<PublicationCardDto> = {}) => card("ig", over);
const fb = (over: Partial<PublicationCardDto> = {}) => card("fb", { network: "facebook", ...over });
const li = (over: Partial<PublicationCardDto> = {}) =>
  card("li", { network: "linkedin", content: CONTENIDO.linkedin, ...over });
const tt = card("tt", { network: "tiktok", content: CONTENIDO.tiktok });

const meta = {
  title: "Programación/Vista previa",
  component: DrawerPreview,
  args: { cards: [ig()] },
  decorators: [
    (Story, { parameters }) => (
      <div
        style={{ width: (parameters.ancho as number | undefined) ?? ESCRITORIO }}
        className="rounded-xl border border-line bg-surface"
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DrawerPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisualConImagen: Story = {
  name: "Visual con imagen",
  args: { cards: [ig({ content: { ...CONTENIDO.instagram, assetIds: [IMAGEN_DEMO] } })] },
};

export const VisualSinImagenFacebook: Story = {
  name: "Visual sin imagen (Facebook)",
  args: { cards: [fb()] },
};

// La card trae su imagen descrita y todavía no se genera: falta generarla,
// no "no lleva imagen" (prod, 2026-12-23).
export const VisualDescritaSinGenerarFacebook: Story = {
  name: "Visual descrita sin generar (Facebook)",
  args: {
    cards: [
      fb({ content: { ...CONTENIDO.instagram, imagePrompt: "Una taza de café en la ventana." } }),
    ],
  },
};

export const TextoDescritoSinGenerar: Story = {
  name: "Texto descrito sin generar (LinkedIn)",
  args: {
    cards: [li({ content: { ...CONTENIDO.linkedin, imagePrompt: "Un diagrama en una libreta." } })],
  },
};

export const Carrusel: Story = {
  args: { cards: [ig({ content: CARRUSEL })] },
};

export const CarruselIncompleto: Story = {
  name: "Carrusel incompleto",
  args: {
    cards: [
      ig({
        content: {
          ...CONTENIDO.instagram,
          assetIds: [IMAGEN_DEMO],
          slides: [slide(1, IMAGEN_DEMO), slide(2), slide(3)],
        },
      }),
    ],
  },
};

// Con el slide 2 en camino, el aviso calla: la miniatura ya lo dice.
export const CarruselIncompletoGenerando: Story = {
  name: "Carrusel incompleto generando",
  args: {
    cards: [
      ig({
        imageJob: GENERANDO,
        content: {
          ...CONTENIDO.instagram,
          assetIds: [IMAGEN_DEMO],
          slides: [slide(1, IMAGEN_DEMO), slide(2)],
        },
      }),
    ],
  },
};

export const VisualGenerando: Story = {
  name: "Visual generando",
  args: { cards: [ig({ imageJob: GENERANDO })] },
};

export const TextoSinImagen: Story = {
  name: "Texto sin imagen (LinkedIn)",
  args: { cards: [li({ content: { ...CONTENIDO.linkedin, body: LARGO_LINKEDIN } })] },
};

export const TextoConImagen: Story = {
  name: "Texto con imagen",
  args: {
    cards: [
      li({ content: { ...CONTENIDO.linkedin, body: LARGO_LINKEDIN, assetIds: [IMAGEN_DEMO] } }),
    ],
  },
};

export const TextoGenerando: Story = {
  name: "Texto generando",
  args: { cards: [li({ imageJob: GENERANDO })] },
};

export const TextoPasadoDelTope: Story = {
  name: "Texto pasado del tope (X)",
  args: {
    cards: [
      card("x", {
        network: "x",
        content: { ...CONTENIDO.linkedin, body: LARGO_LINKEDIN },
      }),
    ],
  },
};

export const Guion: Story = {
  name: "Guion (TikTok)",
  args: { cards: [tt] },
};

export const Lote: Story = {
  name: "Lote de tres redes",
  args: {
    cards: [ig({ content: { ...CONTENIDO.instagram, assetIds: [IMAGEN_DEMO] } }), li(), tt],
  },
};

export const LoteConUnaGenerando: Story = {
  name: "Lote con una generando",
  args: { cards: [ig({ imageJob: GENERANDO }), fb(), li()] },
};

export const LoteMovil: Story = {
  name: "Lote en móvil",
  args: {
    cards: [
      ig({ content: CARRUSEL }),
      li({ content: { ...CONTENIDO.linkedin, body: LARGO_LINKEDIN } }),
      tt,
    ],
  },
  parameters: { ancho: MOVIL },
};

export const TextoMovil: Story = {
  name: "Texto con imagen en móvil",
  args: {
    cards: [
      li({ content: { ...CONTENIDO.linkedin, body: LARGO_LINKEDIN, assetIds: [IMAGEN_DEMO] } }),
    ],
  },
  parameters: { ancho: MOVIL },
};

export const ReprogramarSinImagen: Story = {
  name: "Reprogramar una que va sin su imagen",
  args: {
    cards: [
      li({
        status: "scheduled",
        content: { ...CONTENIDO.linkedin, imagePrompt: "Una libreta con la semana planeada." },
      }),
    ],
  },
};

export const LoteMismaRed: Story = {
  name: "Lote de la misma red",
  args: {
    cards: [
      card("ig-a", { content: { ...CONTENIDO.instagram, assetIds: [IMAGEN_DEMO] } }),
      card("ig-b", { content: CARRUSEL }),
    ],
  },
};

export const CarruselSinPortada: Story = {
  name: "Carrusel sin portada",
  args: {
    cards: [
      ig({
        content: {
          ...CONTENIDO.instagram,
          assetIds: [IMAGEN_DEMO, IMAGEN_DEMO],
          slides: [slide(1), slide(2, IMAGEN_DEMO), slide(3, IMAGEN_DEMO)],
        },
      }),
    ],
  },
};

export const CarruselDeTexto: Story = {
  name: "Carrusel de texto (LinkedIn)",
  args: {
    cards: [
      li({
        content: {
          ...CONTENIDO.linkedin,
          assetIds: [IMAGEN_DEMO, IMAGEN_DEMO, IMAGEN_DEMO],
          slides: [slide(1, IMAGEN_DEMO), slide(2, IMAGEN_DEMO), slide(3, IMAGEN_DEMO)],
        },
      }),
    ],
  },
};
