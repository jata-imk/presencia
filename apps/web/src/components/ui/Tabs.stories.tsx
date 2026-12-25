import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";
import { userEvent, within } from "storybook/test";
import { TabPanel, Tabs, type TabItem } from "./Tabs.js";

// Las tabs de una pantalla (la de una carpeta es la primera). Con el teclado:
// Tab entra a la activa, las flechas, Inicio y Fin cambian de sección, y otro
// Tab entra al panel.

const TABS: TabItem<string>[] = [
  { id: "chats", label: "Chats" },
  { id: "instrucciones", label: "Instrucciones" },
  { id: "archivos", label: "Archivos" },
  { id: "voz", label: "Voz" },
  { id: "memoria", label: "Memoria" },
];

function Ejemplo({ tabs, inicial }: { tabs: TabItem<string>[]; inicial: string }) {
  const idBase = useId();
  const [active, setActive] = useState(inicial);
  return (
    <>
      <Tabs
        idBase={idBase}
        label="Secciones de ejemplo"
        tabs={tabs}
        active={active}
        onChange={setActive}
        className="mb-4"
      />
      {tabs.map((tab) => (
        <TabPanel key={tab.id} idBase={idBase} id={tab.id} active={tab.id === active}>
          <p className="p-4 text-sm text-fg-secondary">Lo que va en {tab.label}.</p>
        </TabPanel>
      ))}
    </>
  );
}

const meta = {
  title: "UI/Tabs",
  component: Ejemplo,
  args: { tabs: TABS, inicial: "chats" },
} satisfies Meta<typeof Ejemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

/** Algo falló en una sección que no se está viendo: su tab lleva un punto. */
export const ConAviso: Story = {
  name: "Con aviso",
  args: {
    tabs: TABS.map((tab) =>
      tab.id === "instrucciones" ? { ...tab, alert: "no se guardaron" } : tab,
    ),
  },
};

/** No caben: la fila se desplaza y la activa se trae a la vista. */
export const SinEspacio: Story = {
  name: "Sin espacio",
  args: { inicial: "memoria" },
  decorators: [
    (Story) => (
      <div className="w-60">
        <Story />
      </div>
    ),
  ],
};

/** El anillo va por dentro: el scroll de la fila recortaría el de siempre. */
export const FocoConTeclado: Story = {
  name: "Foco con teclado",
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await within(canvasElement).findByRole("tab", { name: "Instrucciones", selected: true });
  },
};
