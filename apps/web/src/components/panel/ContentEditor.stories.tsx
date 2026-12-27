import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { CONTENIDO, card } from "../../stories/fixtures/cards.js";
import { ContentEditor } from "./ContentEditor.js";

// Editar el texto y los hashtags de una card. Lo que cambia entre estas
// historias es el tope de hashtags (2026-12-26): 5 por publicación, y una card
// de cuando cabían 30 se queda con los suyos hasta que el creator los quite.

const conHashtags = (hashtags: string[]) =>
  card(`editor-${String(hashtags.length)}`, {
    content: { ...CONTENIDO.instagram, hashtags },
  });

const OCHO = [
  "Marquesitas",
  "Mérida",
  "Yucatán",
  "QuesoDeBola",
  "SantaAna",
  "AntojosYucatecos",
  "PlanDeDomingo",
  "Nutella",
];

const meta = {
  title: "Panel/Editor de contenido",
  component: ContentEditor,
  args: {
    card: conHashtags(OCHO.slice(0, 3)),
    onSaved: fn(),
    onSaveState: fn(),
    flushRef: { current: null },
  },
  decorators: [
    (Story) => (
      <div className="max-w-[560px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ContentEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TresHashtags: Story = { name: "3 hashtags" };

export const EnElTope: Story = {
  name: "5 hashtags, en el tope",
  args: { card: conHashtags(OCHO.slice(0, 5)) },
};

/** Pegar cinco cuando solo caben dos: entran los primeros y dice cuáles no. */
export const PegarDeMas: Story = {
  name: "Pegar más de los que caben",
  args: { card: conHashtags(OCHO.slice(0, 3)) },
  play: async ({ canvasElement }) => {
    const [caja] = canvasElement.querySelectorAll("input");
    await userEvent.type(caja!, "#Centro #Nieve #Parque #Tarde #Familia{Enter}");
    await within(canvasElement).findByText(/No cupieron: #Parque #Tarde #Familia/);
  },
};

export const PasadaDelTope: Story = {
  name: "Card vieja con 8 hashtags",
  args: { card: conHashtags(OCHO) },
};
