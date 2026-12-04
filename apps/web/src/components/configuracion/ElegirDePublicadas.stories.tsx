import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import { PUBLICADAS } from "../../stories/fixtures/cards.js";
import { textoDeEjemplo } from "../../lib/voz/ejemplo-de-publicada.js";
import { ElegirDePublicadas } from "./ElegirDePublicadas.js";

// "Elegir de tus publicadas" (F12 PR13), derivado del modal "Elegir de
// Biblioteca". La API de ejemplo responde siempre lo mismo a /api/cards. Es un
// modal en un portal: "Lado a lado" no lo pinta en los dos temas (ver
// preview.tsx); cada tema se revisa con su opción de la barra. Para ver el
// móvil de verdad hay que achicar la ventana a 390: el iframe no aplica el
// viewport de la historia.

const CON_PUBLICADAS = { "/api/cards": { body: PUBLICADAS } };

async function elegirLaPrimera() {
  const [first] = await within(document.body).findAllByRole("button", { pressed: false });
  if (first) await userEvent.click(first);
}

const meta = {
  title: "Configuración/Elegir de tus publicadas",
  component: ElegirDePublicadas,
  args: {
    numero: 1,
    onUsar: fn(),
    onClose: fn(),
  },
  parameters: { api: CON_PUBLICADAS },
} satisfies Meta<typeof ElegirDePublicadas>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Una de cada arquetipo, un concepto en dos redes, la de LinkedIn larga (avisa
 * el recorte) y la de TikTok que ya es el ejemplo 2 (apagada).
 */
export const ConPublicadas: Story = {
  name: "Con publicadas",
  args: { otroSourceCardId: "pub-tiktok" },
};

/**
 * El ejemplo 2 es un texto pegado igual al de la publicada de Instagram: esa
 * fila sale apagada como si fuera la misma (review del PR 14).
 */
export const MismoTextoQueElOtro: Story = {
  name: "Mismo texto que el otro ejemplo",
  args: {
    numero: 1,
    otroTexto: textoDeEjemplo(PUBLICADAS[0]!.content)?.text ?? "",
  },
};

export const ConUnaElegida: Story = {
  name: "Con una elegida",
  args: { otroSourceCardId: "pub-tiktok" },
  play: elegirLaPrimera,
};

export const SinPublicadas: Story = {
  name: "Sin publicadas",
  parameters: { api: { "/api/cards": { body: [] } } },
};

export const SinResultados: Story = {
  name: "Sin resultados",
  play: async () => {
    const search = await within(document.body).findByLabelText("Buscar en tus publicadas");
    await userEvent.type(search, "tacos al pastor");
  },
};

/** Una sola red: sin pestañas, porque "Todas" e "Instagram" serían lo mismo. */
export const UnaSolaRed: Story = {
  name: "Una sola red",
  parameters: {
    api: { "/api/cards": { body: PUBLICADAS.filter((c) => c.network === "instagram") } },
  },
};

export const Cargando: Story = {
  parameters: { api: { "/api/cards": { body: null, pending: true } } },
};

export const ErrorAlCargar: Story = {
  name: "Error al cargar",
  parameters: {
    api: { "/api/cards": { status: 500, body: { message: "Algo falló." } } },
  },
};

/** A 390 ocupa toda la pantalla (`fullScreenOnMobile`). */
export const Movil: Story = {
  name: "Móvil",
  args: { otroSourceCardId: "pub-tiktok" },
  globals: { viewport: { value: "movil" } },
};
