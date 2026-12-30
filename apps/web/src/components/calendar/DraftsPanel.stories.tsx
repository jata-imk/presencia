import type { ChatSummary, FolderDto, PublicationCardDto } from "@presencia/shared";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import type { CalendarFilters } from "../../lib/cards-api.js";
import { useDraftGroups } from "../../lib/calendar/use-draft-groups.js";
import { card, CONTENIDO } from "../../stories/fixtures/cards.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { DraftsPanel } from "./DraftsPanel.js";

// La bandeja de borradores del Calendario, en mazos por conversación. Usa el
// hook de la ruta con chats de ejemplo en el store, así que abrir y cerrar
// funciona de verdad. La hoja móvil se pinta en un portal: revísala con el
// ancho "Móvil 390" y un solo tema.

const chat = (id: string, title: string, over: Partial<ChatSummary> = {}): ChatSummary => ({
  id,
  title,
  folderId: null,
  archivedAt: null,
  pinnedAt: null,
  responseStyle: null,
  lastMessageAt: "2026-12-24T18:00:00.000Z",
  createdAt: "2026-12-24T17:00:00.000Z",
  channels: [],
  shared: false,
  ...over,
});

const CEIBA: FolderDto = {
  id: "carpeta-ceiba",
  name: "Cliente: Café La Ceiba",
  icon: "☕",
  instructions: null,
  memoryScope: "shared",
  brandVoiceId: null,
  chatCount: 1,
  fileCount: 0,
  createdAt: "2026-12-01T17:00:00.000Z",
};

const CHATS = [
  chat("semana", "Ideas para la semana"),
  chat("ceiba", "Café La Ceiba: frappé de temporada", { folderId: CEIBA.id }),
  chat("largo", "Hilo larguísimo sobre cómo reutilizo un solo post en cuatro formatos distintos"),
];

const linkedin = (id: string, chatId: string | null) =>
  card(id, { chatId, network: "linkedin", content: CONTENIDO.linkedin });
const instagram = (id: string, chatId: string | null) => card(id, { chatId });
const tiktok = (id: string, chatId: string | null) =>
  card(id, { chatId, network: "tiktok", content: CONTENIDO.tiktok });

const DE_LA_SEMANA = [linkedin("s1", "semana"), instagram("s2", "semana"), tiktok("s3", "semana")];
const MUCHOS = [
  ...DE_LA_SEMANA,
  instagram("c1", "ceiba"),
  linkedin("c2", "ceiba"),
  linkedin("l1", "largo"),
  instagram("h1", null),
  tiktok("h2", null),
];

const TODAS_LAS_REDES = (
  ["linkedin", "instagram", "tiktok", "x", "facebook", "youtube", "threads"] as const
).map((network) =>
  card(`r-${network}`, { chatId: "semana", network, content: CONTENIDO.linkedin }),
);

function Bandeja({
  drafts,
  filters = {},
  collapsed = false,
  asSheet = false,
  arrastrando = false,
}: {
  drafts: PublicationCardDto[];
  filters?: CalendarFilters;
  collapsed?: boolean;
  asSheet?: boolean;
  /** Un post programado viaja sobre la grilla: la bandeja se ofrece como destino. */
  arrastrando?: boolean;
}) {
  const bandeja = useDraftGroups(drafts, filters);
  const [plegada, setPlegada] = useState(collapsed);
  return (
    <div className="flex h-[640px] bg-surface">
      <DraftsPanel
        bandeja={bandeja}
        folders={[CEIBA]}
        filtered={Object.keys(filters).length > 0}
        collapsed={plegada}
        onToggle={() => setPlegada((antes) => !antes)}
        onStartDrag={asSheet ? undefined : fn()}
        onSchedule={asSheet ? fn() : undefined}
        draggingId={null}
        asSheet={asSheet}
        dropTarget={arrastrando ? "idle" : undefined}
      />
    </div>
  );
}

const meta = {
  title: "Calendario/Bandeja de borradores",
  component: Bandeja,
  args: { drafts: MUCHOS },
  parameters: { layout: "fullscreen" },
  beforeEach: ({ parameters }) => {
    useChatsStore.setState({
      chats: parameters.sinChats ? null : CHATS,
      archivedChats: parameters.sinChats ? null : [],
    });
  },
} satisfies Meta<typeof Bandeja>;

export default meta;
type Story = StoryObj<typeof meta>;

/** La más reciente abierta, una en carpeta, un título largo y los huérfanos al final. */
export const Muchas: Story = { name: "Muchas conversaciones" };

export const Una: Story = { name: "Una conversación", args: { drafts: DE_LA_SEMANA } };

/** El abanico más ancho posible: los siete naipes tienen que caber en la columna. */
export const TodasLasRedes: Story = {
  name: "Una conversación con todas las redes",
  args: { drafts: TODAS_LAS_REDES },
};

export const EnCarpeta: Story = {
  name: "En una carpeta (filtrada)",
  args: { filters: { folderId: CEIBA.id } },
};

export const SinConversacion: Story = {
  name: "Solo sin conversación",
  args: { drafts: [instagram("h1", null), tiktok("h2", null)] },
};

/** La lista de chats todavía no llega: título genérico, sin mover nada de lugar. */
export const CargandoTitulos: Story = {
  name: "Cargando los títulos",
  parameters: { sinChats: true },
};

export const Vacia: Story = { name: "Vacía", args: { drafts: [] } };

export const VaciaPorFiltros: Story = {
  name: "Vacía por los filtros",
  args: { filters: { network: ["youtube"] } },
};

export const ComoDestino: Story = {
  name: "Destino de un arrastre",
  args: { arrastrando: true },
};

export const Rail: Story = { name: "Plegada (rail)", args: { collapsed: true } };

export const HojaMovil: Story = {
  name: "Hoja móvil",
  args: { asSheet: true },
  globals: { viewport: { value: "movil" } },
};
