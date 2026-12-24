import { ImageIcon, Loader2 } from "lucide-react";
import { NETWORKS_REQUIRING_MEDIA, type PublicationCardDto } from "@presencia/shared";
import {
  describeAsIs,
  describeMissing,
  describeObstacle,
  type MissingItem,
  type MissingPlan,
} from "../../lib/cards/missing-plan.js";
import { percentLabel } from "../../lib/cards/price-label.js";
import type { ImagePrice } from "../../lib/cards/use-image-quote.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { Button } from "../ui/Button.js";
import { Modal } from "../ui/Modal.js";

// «Faltan N imágenes» (2026-12-24, presencia-calendario.md): programar con
// imágenes pendientes ya no se apaga ni publica en silencio solo el texto. Se
// pregunta, y cada salida dice antes del clic qué cuesta o qué quita.
//
// Recibe todo por props: no lee stores ni llama a la API.

interface MissingImagesProps {
  plan: MissingPlan;
  price: ImagePrice;
  /** Un clic en camino: los botones se apagan. */
  busy: boolean;
  onGenerate: () => void;
  onPublishAsIs: () => void;
  /** Abrir una card que no se puede generar, para arreglarla. */
  onOpenCard: (card: PublicationCardDto) => void;
  /** Soltar la imagen de referencia que ya no existe, sin salir de aquí. */
  onDropReference: (card: PublicationCardDto) => void;
  onCancel: () => void;
}

export function MissingImagesDialog(props: MissingImagesProps) {
  return (
    <Modal
      onClose={props.onCancel}
      labelledBy="missing-images-title"
      maxWidth="max-w-[420px]"
      panelClassName="flex max-h-[calc(100dvh-2rem)] flex-col overflow-y-auto p-5"
    >
      <MissingImagesContent {...props} />
    </Modal>
  );
}

/** El cuerpo, sin el portal: así Storybook lo pinta en «Lado a lado». */
export function MissingImagesContent({
  plan,
  price,
  busy,
  onGenerate,
  onPublishAsIs,
  onOpenCard,
  onDropReference,
  onCancel,
}: MissingImagesProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning-bg">
          <ImageIcon size={17} strokeWidth={2} className="text-warning" aria-hidden="true" />
        </span>
        <h2 id="missing-images-title" className="font-display text-[15px] font-bold text-fg">
          {plan.count === 1 ? "Falta 1 imagen" : `Faltan ${String(plan.count)} imágenes`}
        </h2>
      </div>

      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
        {plan.items.map((item) => {
          const meta = NETWORK_META[item.card.network];
          return (
            <li key={item.card.id} className="flex items-start gap-2.5 px-3 py-2.5">
              <span className="mt-0.5 shrink-0">
                <meta.Logo size={14} />
              </span>
              <div className="min-w-0 flex-1 text-[12.5px] leading-snug">
                <p className="text-fg">
                  <strong className="font-semibold">{meta.label}.</strong> {describeMissing(item)}
                </p>
                {/* Qué se va a dibujar, cuando es una sola y cabe: se programa
                    sin otro paso para revisarla. */}
                {item.request?.prompt && (
                  <p className="mt-0.5 line-clamp-2 text-fg-secondary">«{item.request.prompt}»</p>
                )}
                {item.obstacle && (
                  <p className="mt-1 text-warning-fg">
                    {describeObstacle(item.obstacle)}{" "}
                    {item.obstacle.kind !== "busy" && (
                      <FixLinks
                        item={item}
                        onOpenCard={onOpenCard}
                        onDropReference={onDropReference}
                      />
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <MissingImagesChoices
        plan={plan}
        price={price}
        busy={busy}
        generateLabel="Generar y programar"
        onGenerate={onGenerate}
        onPublishAsIs={onPublishAsIs}
      />

      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="self-center rounded-md px-3 py-1.5 font-display text-[12.5px] font-medium text-fg-muted hover:text-fg disabled:opacity-50"
      >
        Cancelar
      </button>
    </div>
  );
}

/**
 * Cómo arreglar lo que no deja generar. «Abrir la publicación» necesita su
 * chat: un borrador cuyo chat se eliminó solo puede soltar la referencia.
 */
export function FixLinks({
  item,
  onOpenCard,
  onDropReference,
}: {
  item: MissingItem;
  onOpenCard: (card: PublicationCardDto) => void;
  onDropReference: (card: PublicationCardDto) => void;
}) {
  const link = "font-semibold whitespace-nowrap underline underline-offset-2";
  const gone = item.obstacle?.kind === "reference_gone";
  return (
    <>
      {gone && (
        <button type="button" onClick={() => onDropReference(item.card)} className={link}>
          Quitar la referencia
        </button>
      )}
      {gone && item.card.chatId && " o "}
      {item.card.chatId && (
        <button type="button" onClick={() => onOpenCard(item.card)} className={link}>
          {gone ? "abrir la publicación" : "Abrir la publicación"}
        </button>
      )}
    </>
  );
}

/**
 * Las dos salidas, con lo que cuesta una y lo que quita la otra. Las comparten
 * el diálogo y el avance cuando se detiene: ahí generar es «Reintentar».
 */
export function MissingImagesChoices({
  plan,
  price,
  busy,
  generateLabel,
  onGenerate,
  onPublishAsIs,
}: {
  plan: MissingPlan;
  price: ImagePrice;
  busy: boolean;
  generateLabel: string;
  onGenerate: () => void;
  onPublishAsIs: () => void;
}) {
  const nothingLeft = plan.items.every((item) => item.left === 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <GenerateButton
          plan={plan}
          price={price}
          busy={busy}
          label={generateLabel}
          onClick={onGenerate}
        />
        <GenerateNote plan={plan} price={price} />
      </div>

      {plan.canPublishAsIs ? (
        <div className="flex flex-col gap-1.5">
          <Button variant="secondary" onClick={onPublishAsIs} disabled={busy}>
            {nothingLeft ? "Publicar solo el texto" : "Publicar con las que hay"}
          </Button>
          <ul className="text-[11.5px] leading-snug text-fg-secondary">
            {plan.items.map((item) => (
              <li key={item.card.id}>{describeAsIs(item)}</li>
            ))}
          </ul>
        </div>
      ) : (
        !plan.waiting && <NeedsImage plan={plan} />
      )}
    </div>
  );
}

function GenerateButton({
  plan,
  price,
  busy,
  label,
  onClick,
}: {
  plan: MissingPlan;
  price: ImagePrice;
  busy: boolean;
  label: string;
  onClick: () => void;
}) {
  // Todas se están generando ya: no se pide ni se cobra nada, solo se espera.
  if (plan.canGenerate && plan.toRequest === 0) {
    return (
      <Button onClick={onClick} disabled={busy}>
        Programar cuando estén
      </Button>
    );
  }
  const ready = plan.canGenerate && price.status === "ready";
  return (
    <Button
      onClick={onClick}
      disabled={busy || !ready}
      className="inline-flex items-center justify-center gap-1.5"
    >
      {label}
      {ready && <span className="font-medium opacity-80">· {percentLabel(price.percent)}</span>}
      {plan.canGenerate && price.status === "loading" && (
        <Loader2 size={14} className="animate-spin" aria-label="Calculando el precio" />
      )}
    </Button>
  );
}

const NOTE_CLASS = "text-[11.5px] leading-snug text-fg-muted";

function GenerateNote({ plan, price }: { plan: MissingPlan; price: ImagePrice }) {
  if (!plan.canGenerate) {
    const onlyWait = plan.items.every((item) => !item.obstacle || item.obstacle.kind === "busy");
    return (
      <p className={NOTE_CLASS}>
        {onlyWait
          ? "Espera a que termine la que se está generando."
          : "Arregla lo de arriba para poder generarlas."}
      </p>
    );
  }
  if (plan.toRequest === 0) {
    return <p className={NOTE_CLASS}>Se programa sola en cuanto terminen.</p>;
  }
  if (price.status === "error") {
    return (
      <p role="alert" className={NOTE_CLASS}>
        No pudimos calcular el precio.{" "}
        <button
          type="button"
          onClick={price.retry}
          className="font-semibold text-accent underline underline-offset-2"
        >
          Reintentar
        </button>
      </p>
    );
  }
  if (price.status === "ready" && price.quota) {
    return (
      <p className="text-[11.5px] leading-snug text-warning-fg">
        Este mes no te alcanza la cuota para{" "}
        {plan.toRequest === 1 ? "generarla" : `las ${String(plan.toRequest)}`}.
      </p>
    );
  }
  // El precio es de las que se piden: las que ya van en camino no se repiten.
  const already = plan.count - plan.toRequest;
  return (
    <p className={NOTE_CLASS}>
      {already > 0 && "Las que ya se están generando no se cobran otra vez. "}
      De tu cuota del mes. Se programa sola cuando estén.
    </p>
  );
}

/** Por qué no se ofrece publicar así: hay redes que no aceptan solo texto. */
function NeedsImage({ plan }: { plan: MissingPlan }) {
  const networks = [
    ...new Set(
      plan.needImage
        .filter((item) => NETWORKS_REQUIRING_MEDIA.has(item.card.network))
        .map((item) => NETWORK_META[item.card.network].label),
    ),
  ].join(" y ");
  return (
    <p className="text-[11.5px] leading-snug text-fg-secondary">
      {networks} necesita al menos una imagen.
      {plan.items.length > plan.needImage.length &&
        " Para programar las demás sin generar, déjala en borrador."}
    </p>
  );
}
