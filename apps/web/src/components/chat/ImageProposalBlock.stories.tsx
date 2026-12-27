import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import type { ImageBlockValues } from "../../lib/chat-image/block.js";
import { IMAGES_CONFIG, TRES_GENERADORES } from "../../stories/fixtures/cards.js";
import { DESCRIPCION_CITA, VERSION_ITEMS } from "../../stories/fixtures/chat-image.js";
import { LIBRARY_GENERATED_ASSET_ID, QUOTA_EXHAUSTED } from "../../stories/fixtures/library.js";
import { ImageProposalView, type ImageProposalViewProps } from "./ImageProposalBlock.js";

// La imagen que el asistente propone en el chat (F12 PR11a-2), estado por
// estado, sin store: la descripción y la proporción se pueden tocar. Las que
// viven conectadas (dos propuestas, una vieja) están en "Chat/Respuesta con
// imagen". Para ver los dos temas, "Lado a lado" en la barra.

function BlockStory(props: Partial<ImageProposalViewProps> & { initial?: ImageBlockValues }) {
  const [values, setValues] = useState<ImageBlockValues>(
    props.initial ?? { description: DESCRIPCION_CITA, aspectRatio: "4:5" },
  );
  const [editing, setEditing] = useState(props.editing ?? false);
  return (
    <MemoryRouter>
      <ImageProposalView
        stage="propuesta"
        percent={2}
        generators={IMAGES_CONFIG.generators}
        defaultGenerator={IMAGES_CONFIG.defaultGenerator}
        retryGenerator={IMAGES_CONFIG.defaultGenerator}
        busy={false}
        outcome={null}
        dateLabel={null}
        assetId={null}
        onGenerate={() => undefined}
        versions={[]}
        chosenId={undefined}
        onChoose={() => undefined}
        onNewVersion={() => undefined}
        {...props}
        values={values}
        onValues={setValues}
        editing={editing}
        onEditing={setEditing}
      />
    </MemoryRouter>
  );
}

const meta = {
  title: "Chat/Imagen propuesta",
  component: BlockStory,
  decorators: [
    (Story) => (
      <div className="max-w-[732px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BlockStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Propuesta: Story = {};

export const Editando: Story = {
  name: "Propuesta · editando la descripción",
  args: { editing: true },
};

export const Enviando: Story = {
  name: "Propuesta · pidiéndola",
  args: { busy: true },
};

export const Generando: Story = { args: { stage: "generando" } };

export const Lista: Story = {
  args: { stage: "lista", assetId: LIBRARY_GENERATED_ASSET_ID },
};

export const ListaConDescripcionLarga: Story = {
  name: "Lista · descripción larga (Ver más)",
  args: {
    stage: "lista",
    assetId: LIBRARY_GENERATED_ASSET_ID,
    initial: {
      description: `${DESCRIPCION_CITA} Trazos sueltos con bordes que se difuminan, papel de algodón con textura visible y un par de salpicaduras pequeñas en la esquina inferior, sin letras ni figuras.`,
      aspectRatio: "4:5",
    },
  },
};

export const ListaCuadrada: Story = {
  name: "Lista · 1:1",
  args: {
    stage: "lista",
    assetId: LIBRARY_GENERATED_ASSET_ID,
    initial: { description: DESCRIPCION_CITA, aspectRatio: "1:1" },
  },
};

export const ListaHorizontal: Story = {
  name: "Lista · 16:9",
  args: {
    stage: "lista",
    assetId: LIBRARY_GENERATED_ASSET_ID,
    initial: { description: DESCRIPCION_CITA, aspectRatio: "16:9" },
  },
};

export const Fallo: Story = { name: "Falló", args: { stage: "fallo" } };

/** "Reintentar" repite el 2; "Con otro generador" ofrece el principal. */
export const FalloConOtro: Story = {
  name: "Falló · con Nano Banana 3",
  args: { stage: "fallo", retryGenerator: "google:gemini-nano-banana-3" },
};

export const Rechazada: Story = { args: { stage: "rechazada" } };

export const SinCuota: Story = {
  name: "Sin cuota",
  args: { outcome: { kind: "quota", quota: QUOTA_EXHAUSTED } },
};

export const Eliminada: Story = { args: { stage: "eliminada" } };

export const Tope: Story = {
  name: "Tope de 3 en vuelo",
  args: {
    outcome: {
      kind: "conflict",
      message: "Ya tienes 3 imágenes generándose. Espera a que termine una.",
    },
  },
};

// Pulido post-F12.7: la imagen parte de otra (una foto del creator, o una que
// ya se generó en el chat). La línea se ve en todos los estados.
const EDITAR = { use: "edit" as const, assetId: VERSION_ITEMS[1]!.assetId };
const QUITAR_FONDO = {
  description: "Quita el fondo y deja el producto sobre un fondo blanco liso.",
  aspectRatio: "4:5" as const,
};

export const ConReferencia: Story = {
  name: "Propuesta · a partir de tu imagen",
  args: { reference: EDITAR, initial: QUITAR_FONDO },
};

export const ConEstilo: Story = {
  name: "Propuesta · inspirada en tu imagen",
  args: { reference: { ...EDITAR, use: "inspire" } },
};

export const ConReferenciaGenerando: Story = {
  name: "Generando · a partir de tu imagen",
  args: { stage: "generando", reference: EDITAR, initial: QUITAR_FONDO },
};

export const ConReferenciaLista: Story = {
  name: "Lista · a partir de tu imagen",
  args: {
    stage: "lista",
    assetId: LIBRARY_GENERATED_ASSET_ID,
    reference: EDITAR,
    initial: QUITAR_FONDO,
  },
};

export const ConReferenciaFallo: Story = {
  name: "Falló · a partir de tu imagen",
  args: { stage: "fallo", reference: EDITAR, initial: QUITAR_FONDO },
};

/** El archivo ya no carga y el servidor contestó que ya no está: sin botón. */
export const ReferenciaBorrada: Story = {
  name: "Propuesta · la imagen de partida ya no está",
  args: {
    reference: { use: "edit", attachmentId: "00000000-0000-4000-8000-000000000000" },
    initial: QUITAR_FONDO,
    outcome: {
      kind: "gone",
      message: "La imagen de la que partía ya no está. Adjúntala de nuevo y pídela otra vez.",
    },
  },
};

export const UnGenerador: Story = {
  name: "Propuesta · un solo generador (sin «Con otro generador»)",
  args: { generators: IMAGES_CONFIG.generators.slice(0, 1) },
};

export const TresGeneradores: Story = {
  name: "Propuesta · tres generadores (lista)",
  args: {
    generators: TRES_GENERADORES,
  },
};

export const RechazadaTres: Story = {
  name: "Rechazada · tres generadores",
  args: {
    stage: "rechazada",
    generators: TRES_GENERADORES,
  },
};

export const PropuestaVieja: Story = {
  name: "Propuesta del 9 de nov",
  args: { dateLabel: "9 de nov" },
};

// ── Post-F12 PR3: versiones ───────────────────────────────────────────────

/** «Otra versión» y «Con otro generador» con la imagen lista; sin tira (una sola). */
export const ListaUnaVersion: Story = {
  name: "Lista · otra versión (una sola)",
  args: {
    stage: "lista",
    assetId: VERSION_ITEMS[0]!.assetId,
    versions: VERSION_ITEMS.slice(0, 1),
    chosenId: VERSION_ITEMS[0]!.id,
  },
};

/** Tres versiones, la elegida es la 2.ª (hecha con el generador 2). */
export const ListaConVersiones: Story = {
  name: "Lista · tres versiones, elegida la 2.ª",
  args: {
    stage: "lista",
    assetId: VERSION_ITEMS[1]!.assetId,
    versions: VERSION_ITEMS,
    chosenId: VERSION_ITEMS[1]!.id,
    retryGenerator: "google:gemini-nano-banana-3",
  },
};

export const ListaVersionesUnGenerador: Story = {
  name: "Lista · versiones con un solo generador",
  args: {
    stage: "lista",
    assetId: VERSION_ITEMS[1]!.assetId,
    versions: VERSION_ITEMS.slice(0, 2),
    chosenId: VERSION_ITEMS[1]!.id,
    generators: IMAGES_CONFIG.generators.slice(0, 1),
  },
};

export const PidiendoOtraVersion: Story = {
  name: "Lista · pidiendo otra versión",
  args: {
    stage: "lista",
    assetId: VERSION_ITEMS[0]!.assetId,
    versions: VERSION_ITEMS.slice(0, 2),
    chosenId: VERSION_ITEMS[0]!.id,
    busy: true,
  },
};

/** La tira se ve (deshabilitada) mientras se dibuja la nueva. */
export const GenerandoOtraVersion: Story = {
  name: "Generando otra versión",
  args: { stage: "generando", versions: VERSION_ITEMS.slice(0, 2), chosenId: VERSION_ITEMS[1]!.id },
};

/** Falló la nueva: el bloque dice que falló y la tira deja volver a una que salió. */
export const FalloConVersiones: Story = {
  name: "Falló otra versión · con tira para volver",
  args: { stage: "fallo", versions: VERSION_ITEMS.slice(0, 1), chosenId: VERSION_ITEMS[0]!.id },
};

export const RechazadaConVersiones: Story = {
  name: "Rechazada otra versión · con tira para volver",
  args: { stage: "rechazada", versions: VERSION_ITEMS.slice(0, 2), chosenId: VERSION_ITEMS[1]!.id },
};
