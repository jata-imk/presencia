import type { Meta, StoryObj } from "@storybook/react-vite";
import type { PublicationCardDto } from "@presencia/shared";
import { MemoryRouter } from "react-router";
import { batchPhase, planMissing } from "../../lib/cards/missing-plan.js";
import type { ImagePrice } from "../../lib/cards/use-image-quote.js";
import { IMAGEN_DEMO } from "../../stories/fixtures/cards.js";
import {
  carrusel,
  facebook,
  idDeSlide,
  instagram,
  linkedin,
  REFERENCIA_BORRADA,
  trabajo,
} from "../../stories/fixtures/faltan-imagenes.js";
import { QUOTA_EXHAUSTED } from "../../stories/fixtures/library.js";
import { QuotaExhaustedContent } from "../QuotaExhaustedModal.js";
import { Button } from "../ui/Button.js";
import { DrawerErrors } from "./DrawerErrors.js";
import { GenerateProgress } from "./GenerateProgress.js";
import { MissingImagesContent } from "./MissingImagesDialog.js";

// Programar con imágenes pendientes (2026-12-24): el diálogo «Faltan N
// imágenes» y el avance de «Generar y programar» dentro del drawer. Los dos van
// sin portal ni stores, así que se revisan en «Lado a lado».

const meta = {
  title: "Programación/Faltan imágenes",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const noop = () => {};
const precio = (percent: number, over: Partial<Extract<ImagePrice, { status: "ready" }>> = {}) =>
  ({ status: "ready", count: 1, percent, quota: null, ...over }) satisfies ImagePrice;

function Dialogo({
  cards,
  price = precio(4.7),
  busy = false,
}: {
  cards: PublicationCardDto[];
  price?: ImagePrice;
  busy?: boolean;
}) {
  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-line bg-card p-5 shadow-lg">
      <MissingImagesContent
        plan={planMissing(cards, Date.now())!}
        price={price}
        busy={busy}
        onGenerate={noop}
        onPublishAsIs={noop}
        onOpenCard={noop}
        onDropReference={noop}
        onCancel={noop}
      />
    </div>
  );
}

export const UnCarrusel: Story = {
  name: "Diálogo · un carrusel",
  render: () => (
    <Dialogo cards={[instagram(carrusel("imagen", "descrito", "descrito", "imagen"))]} />
  ),
};

export const UnaSuelta: Story = {
  name: "Diálogo · una imagen suelta (LinkedIn)",
  render: () => <Dialogo cards={[linkedin()]} price={precio(2.3)} />,
};

export const Lote: Story = {
  name: "Diálogo · un lote",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("imagen", "descrito", "descrito")),
        facebook(carrusel("descrito", "descrito", "descrito")),
        linkedin(),
      ]}
      price={precio(14)}
    />
  ),
};

export const CalculandoPrecio: Story = {
  name: "Diálogo · calculando el precio",
  render: () => (
    <Dialogo cards={[instagram(carrusel("imagen", "descrito"))]} price={{ status: "loading" }} />
  ),
};

export const PrecioNoCargo: Story = {
  name: "Diálogo · el precio no cargó",
  render: () => (
    <Dialogo
      cards={[instagram(carrusel("imagen", "descrito"))]}
      price={{ status: "error", retry: noop }}
    />
  ),
};

export const NoAlcanza: Story = {
  name: "Diálogo · no alcanza la cuota",
  render: () => (
    <Dialogo
      cards={[facebook(carrusel("descrito", "descrito", "descrito")), linkedin()]}
      price={precio(9.3, { quota: QUOTA_EXHAUSTED })}
    />
  ),
};

export const NoAlcanzaModal: Story = {
  name: "Modal de cuota · queda algo, pero no para todas",
  render: () => (
    <MemoryRouter>
      <div className="w-full max-w-sm rounded-2xl border border-line bg-card p-6 shadow-lg">
        <QuotaExhaustedContent
          quota={{
            ...QUOTA_EXHAUSTED,
            state: "critical",
            percentRemaining: 6,
            publicationsRemaining: 4,
          }}
          onDismiss={noop}
        />
      </div>
    </MemoryRouter>
  ),
};

export const ReferenciaBorrada: Story = {
  name: "Diálogo · la referencia ya no está",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("imagen", "descrito", "descrito")),
        linkedin({ styleReferenceState: REFERENCIA_BORRADA }),
      ]}
    />
  ),
};

export const ReferenciaBorradaSinChat: Story = {
  name: "Diálogo · la referencia ya no está, y el chat se eliminó",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("descrito", "descrito"), {
          chatId: null,
          styleReferenceState: REFERENCIA_BORRADA,
        }),
      ]}
    />
  ),
};

export const SlideSinDescripcion: Story = {
  name: "Diálogo · un slide no dice qué lleva",
  render: () => <Dialogo cards={[facebook(carrusel("imagen", "descrito", "vacio"))]} />,
};

export const InstagramSinNinguna: Story = {
  name: "Diálogo · Instagram sin ninguna imagen",
  render: () => <Dialogo cards={[instagram(carrusel("descrito", "descrito"))]} />,
};

export const LoteConInstagramSinNinguna: Story = {
  name: "Diálogo · lote con Instagram sin ninguna",
  render: () => (
    <Dialogo cards={[instagram(carrusel("descrito", "descrito")), linkedin()]} price={precio(7)} />
  ),
};

export const YaSeGenera: Story = {
  name: "Diálogo · ya se está generando",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("imagen", "descrito"), {
          imageJob: trabajo({ slideIds: [idDeSlide(2)] }),
        }),
      ]}
      price={precio(0, { count: 0 })}
    />
  ),
};

export const SeGeneraSoloUna: Story = {
  name: "Diálogo · se genera una y faltan otras de la misma",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("descrito", "descrito", "descrito"), {
          imageJob: trabajo({ slideIds: [idDeSlide(1)] }),
        }),
      ]}
    />
  ),
};

export const UnaSeGeneraYOtraNo: Story = {
  name: "Diálogo · una se genera y otra no",
  render: () => (
    <Dialogo
      cards={[
        instagram(carrusel("imagen", "descrito"), {
          imageJob: trabajo({ slideIds: [idDeSlide(2)] }),
        }),
        linkedin(),
      ]}
      price={precio(2.3)}
    />
  ),
};

function Avance({
  cards,
  price = precio(2.3),
  when = "el martes 15 de diciembre a las 18:00",
  requesting = false,
}: {
  cards: PublicationCardDto[];
  price?: ImagePrice;
  when?: string;
  requesting?: boolean;
}) {
  const batch = batchPhase(
    cards.map((c) => c.id),
    Object.fromEntries(cards.map((c) => [c.id, c])),
    { now: Date.now(), requesting, rejected: {} },
  );
  if (batch.phase === "changed") throw new Error("La historia tiene una card que no es borrador");
  return (
    <div className="w-full max-w-[520px] border border-line bg-surface px-5 py-4">
      <GenerateProgress
        phase={batch.phase}
        rows={batch.rows}
        when={when}
        plan={planMissing(cards, Date.now())}
        price={price}
        busy={false}
        onRetry={noop}
        onPublishAsIs={noop}
        onOpenCard={noop}
        onDropReference={noop}
        onBack={noop}
      />
    </div>
  );
}

const TRES = [idDeSlide(1), idDeSlide(2), idDeSlide(3)];
const LINKEDIN_LISTA = linkedin({
  content: { ...linkedin().content, assetIds: [IMAGEN_DEMO] },
});

export const Generando: Story = {
  name: "Avance · generando",
  render: () => (
    <Avance
      cards={[
        instagram(carrusel("imagen", "descrito", "descrito"), {
          imageJob: trabajo({ slideIds: TRES }),
        }),
        LINKEDIN_LISTA,
      ]}
    />
  ),
};

export const GenerandoPorRed: Story = {
  name: "Avance · generando, cada red a su hora",
  render: () => (
    <Avance
      cards={[facebook(carrusel("descrito", "descrito")), linkedin()]}
      requesting
      when="a la hora que elegiste para cada red"
    />
  ),
};

export const Listas: Story = {
  name: "Avance · listas, programando",
  render: () => (
    <Avance cards={[instagram(carrusel("imagen", "imagen", "imagen")), LINKEDIN_LISTA]} />
  ),
};

export const UnaFallo: Story = {
  name: "Avance · una falló",
  render: () => (
    <Avance
      cards={[
        instagram(carrusel("imagen", "imagen", "descrito"), {
          imageJob: trabajo({ status: "done", slideIds: TRES }),
        }),
        LINKEDIN_LISTA,
      ]}
    />
  ),
};

export const UnaRechazada: Story = {
  name: "Avance · el generador la rechazó",
  render: () => <Avance cards={[linkedin({ imageJob: trabajo({ status: "blocked" }) })]} />,
};

/** De vuelta en el formulario: el pie del drawer, junto a «Programar». */
export const HoraVencida: Story = {
  name: "Pie · las imágenes están, pero la hora ya pasó",
  render: () => (
    <div className="w-full max-w-[420px] border-t border-line bg-surface px-5 py-4">
      <DrawerErrors
        formError="Tus imágenes están listas, pero la hora que elegiste ya pasó o falta muy poco. Elige otra."
        cardErrors={[]}
        isBatch={false}
      />
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1">
          Cancelar
        </Button>
        <Button className="flex-1">Programar</Button>
      </div>
    </div>
  ),
};

export const NoSeProgramaronTodas: Story = {
  name: "Pie · un lote, y dos redes no se programaron",
  render: () => (
    <div className="w-full max-w-[420px] border-t border-line bg-surface px-5 py-4">
      <DrawerErrors
        formError={null}
        cardErrors={[
          {
            cardId: "ig",
            network: "instagram",
            message: "Instagram necesita al menos una imagen o video.",
          },
          { cardId: "li", network: "linkedin", message: "Esta cuenta ya no está conectada." },
        ]}
        isBatch
      />
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1">
          Cancelar
        </Button>
        <Button className="flex-1">Programar</Button>
      </div>
    </div>
  ),
};

export const SeFueLaReferencia: Story = {
  name: "Avance · la referencia se borró a la mitad",
  render: () => <Avance cards={[linkedin({ styleReferenceState: REFERENCIA_BORRADA })]} />,
};
