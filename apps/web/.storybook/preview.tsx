import type {
  AssistantActionDto,
  LibraryGenerationDto,
  PublicationCardDto,
} from "@presencia/shared";
import type { Decorator, Preview } from "@storybook/react-vite";
import { forgetImagesConfig } from "../src/lib/use-images-config.js";
import { useAssistantActionsStore } from "../src/stores/assistant-actions-store.js";
import { useCardSelectionStore } from "../src/stores/card-selection-store.js";
import { useCardsStore } from "../src/stores/cards-store.js";
import { resetChatImageStore, useChatImageStore } from "../src/stores/chat-image-store.js";
import { useImageDraftStore } from "../src/stores/image-draft-store.js";
import { resetLibraryGenerationStore } from "../src/stores/library-generation-store.js";
import { usePublicationPanelStore } from "../src/stores/publication-panel-store.js";
import { resetTelegramLinkStore } from "../src/stores/telegram-link-store.js";
import { useToastStore } from "../src/stores/toast-store.js";
import "../src/styles/app.css";
import { installMockApi, usarRespuestas, type RespuestaDeHistoria } from "./mock-api.js";

// Las pocas rutas de /api/* que piden los componentes conectados (ADR-027).
installMockApi();

type Tema = "light" | "dark" | "ambos";

/**
 * El tema, con el mismo mecanismo que la app (ADR-016): `data-theme` y
 * `colorScheme` en `<html>`. "Lado a lado" pinta la historia dos veces: cada
 * mitad lleva `data-theme` y `data-theme-scope`, y los tokens semánticos se
 * declaran también en `[data-theme-scope]` (tokens.css), así que cada mitad
 * los recalcula para su subárbol, también los derivados (`color-mix` de otro
 * token), igual que el variant `dark:` (app.css). Sirve para revisar claro y
 * oscuro de un vistazo: el dark mode existió desde F1 sin correr nunca.
 *
 * Límites conocidos de "Lado a lado":
 * - Lo que se pinta en un portal a `<body>` (tooltips, menús, modales) queda
 *   en claro aun en la mitad oscura, porque `<html>` es claro. Usa "Oscuro".
 * - Las dos copias comparten los stores (cards, panel, selección): abrir el
 *   panel o seleccionar en una mitad cambia también la otra. Para interactuar,
 *   usa un solo tema.
 */
const withTema: Decorator = (Story, context) => {
  const tema = (context.globals.tema ?? "light") as Tema;
  const base = tema === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = base;
  document.documentElement.style.colorScheme = base;
  if (tema !== "ambos") return <Story />;
  return (
    <div className="grid gap-px bg-line md:grid-cols-2">
      <div
        data-theme="light"
        data-theme-scope
        className="bg-app p-4 text-fg"
        style={{ colorScheme: "light" }}
      >
        <Story />
      </div>
      <div
        data-theme="dark"
        data-theme-scope
        className="bg-app p-4 text-fg"
        style={{ colorScheme: "dark" }}
      >
        <Story />
      </div>
    </div>
  );
};

const viewport = (
  name: string,
  width: number,
  height: number,
  type: "mobile" | "tablet" | "desktop",
) => ({
  name,
  styles: { width: `${String(width)}px`, height: `${String(height)}px` },
  type,
});

const preview: Preview = {
  decorators: [withTema],
  // Cada historia arranca con los stores limpios: lo que una dejó (el panel que
  // abrió el auto-abrir de CardBlock, una selección, un toast, sus cards) no se
  // cuela en la siguiente. Las cards vivas de la historia (`parameters.cards`) van al store
  // normalizado, con su lista por chat. Antes de pintar, no durante: un
  // setState en el render avisaría que se actualiza otro componente.
  beforeEach: ({ parameters }) => {
    usarRespuestas((parameters.api ?? {}) as Record<string, RespuestaDeHistoria>);
    // Se guarda por sesión: sin esto, una historia pintaba los generadores de otra.
    forgetImagesConfig();
    usePublicationPanelStore.setState(usePublicationPanelStore.getInitialState(), true);
    useCardSelectionStore.setState(useCardSelectionStore.getInitialState(), true);
    useToastStore.setState(useToastStore.getInitialState(), true);
    useImageDraftStore.setState(useImageDraftStore.getInitialState(), true);
    resetTelegramLinkStore();
    resetLibraryGenerationStore();
    // F12 PR11a-2: cómo va cada imagen propuesta en el chat
    // (`parameters.chatImages`), por su propuesta.
    resetChatImageStore();
    const chatImages = (parameters.chatImages ?? []) as LibraryGenerationDto[];
    // Post-F12 PR3: varias por propuesta (versiones) van en `byBatch`.
    const byBatch: Record<string, Record<string, LibraryGenerationDto>> = {};
    for (const g of chatImages) (byBatch[g.requestId ?? g.id] ??= {})[g.batchId] = g;
    useChatImageStore.setState({
      byRequest: Object.fromEntries(chatImages.map((g) => [g.requestId ?? g.id, g])),
      byBatch,
    });
    // F12.9: cómo va cada cambio propuesto (`parameters.assistantActions`). Ya
    // cargados, para que la tarjeta enseñe sus botones.
    const actions = (parameters.assistantActions ?? []) as AssistantActionDto[];
    useAssistantActionsStore.setState(
      {
        ...useAssistantActionsStore.getInitialState(),
        loadedChat: "chat-demo",
        byId: Object.fromEntries(actions.map((a) => [a.id, a])),
      },
      true,
    );
    const cards = (parameters.cards ?? []) as PublicationCardDto[];
    const chatIds: Record<string, string[]> = {};
    for (const c of cards) if (c.chatId) (chatIds[c.chatId] ??= []).push(c.id);
    useCardsStore.setState(
      {
        ...useCardsStore.getInitialState(),
        byId: Object.fromEntries(cards.map((c) => [c.id, c])),
        chatIds,
      },
      true,
    );
  },
  globalTypes: {
    tema: {
      description: "Tema de la interfaz",
      toolbar: {
        title: "Tema",
        icon: "mirror",
        items: [
          { value: "light", title: "Claro" },
          { value: "dark", title: "Oscuro" },
          { value: "ambos", title: "Lado a lado" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { tema: "light" },
  parameters: {
    layout: "padded",
    // Los anchos que revisa cada PR de UI (AGENTS.md, flujo de una fase).
    viewport: {
      options: {
        movil: viewport("Móvil · 390", 390, 844, "mobile"),
        tablet: viewport("Tablet · 768", 768, 1024, "tablet"),
        laptop: viewport("Laptop · 1024", 1024, 800, "desktop"),
        escritorio: viewport("Escritorio · 1440", 1440, 900, "desktop"),
      },
    },
    controls: { expanded: true },
  },
};

export default preview;
