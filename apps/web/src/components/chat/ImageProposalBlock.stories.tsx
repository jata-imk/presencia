import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import type { ImageBlockValues } from "../../lib/chat-image/block.js";
import { IMAGES_CONFIG } from "../../stories/fixtures/cards.js";
import { DESCRIPCION_CITA } from "../../stories/fixtures/chat-image.js";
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
        generatorCount={IMAGES_CONFIG.generatorCount}
        generatorStrengths={IMAGES_CONFIG.generatorStrengths}
        retryGenerator={1}
        busy={false}
        outcome={null}
        dateLabel={null}
        assetId={null}
        onGenerate={() => undefined}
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
  name: "Falló · con el generador 2",
  args: { stage: "fallo", retryGenerator: 2 },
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

export const UnGenerador: Story = {
  name: "Propuesta · un solo generador (sin «Con otro generador»)",
  args: { generatorCount: 1 },
};

export const TresGeneradores: Story = {
  name: "Propuesta · tres generadores (lista)",
  args: {
    generatorCount: 3,
    generatorStrengths: [...IMAGES_CONFIG.generatorStrengths, null],
  },
};

export const RechazadaTres: Story = {
  name: "Rechazada · tres generadores",
  args: {
    stage: "rechazada",
    generatorCount: 3,
    generatorStrengths: [...IMAGES_CONFIG.generatorStrengths, null],
  },
};

export const PropuestaVieja: Story = {
  name: "Propuesta del 9 de nov",
  args: { dateLabel: "9 de nov" },
};
