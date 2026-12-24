import { Check, ImageOff, Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { assetContentUrl, type PublicationCardDto } from "@presencia/shared";
import {
  describeObstacle,
  type MissingPlan,
  type ProgressRow,
  type ProgressSlot,
} from "../../lib/cards/missing-plan.js";
import type { ImagePrice } from "../../lib/cards/use-image-quote.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { FixLinks, MissingImagesChoices } from "./MissingImagesDialog.js";

// El avance de «Generar y programar» (2026-12-24): toma el lugar del formulario
// del drawer mientras las imágenes se dibujan. Las miniaturas aparecen conforme
// llegan (las cards vivas, por SSE). Si todas salen, el drawer programa solo;
// si alguna no, se detiene aquí y dice cuál.
//
// Recibe todo por props: no lee stores ni llama a la API.

export function GenerateProgress({
  phase,
  rows,
  when,
  plan,
  price,
  busy,
  onRetry,
  onPublishAsIs,
  onOpenCard,
  onDropReference,
  onBack,
}: {
  phase: "generating" | "ready" | "stopped";
  rows: ProgressRow[];
  /** "el martes 15 de diciembre a las 18:00", o "a la hora que elegiste para cada red". */
  when: string;
  /** Lo que sigue faltando; solo importa si se detuvo. */
  plan: MissingPlan | null;
  price: ImagePrice;
  busy: boolean;
  onRetry: () => void;
  onPublishAsIs: () => void;
  onOpenCard: (card: PublicationCardDto) => void;
  onDropReference: (card: PublicationCardDto) => void;
  /** Volver al formulario, sin programar. */
  onBack: () => void;
}) {
  const slots = rows.flatMap((row) => row.slots);
  const done = slots.filter((slot) => slot.assetId).length;
  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        <p className="font-display text-[15px] font-bold text-fg">
          {phase === "generating" && "Generando tus imágenes…"}
          {phase === "ready" && "Tus imágenes están listas. Programando…"}
          {phase === "stopped" && "No salieron todas las imágenes"}
        </p>
        <p className="mt-1 text-[12.5px] leading-snug text-fg-secondary">
          {phase === "generating" &&
            `${String(done)} de ${String(slots.length)} listas. Se programa sola ${when} en cuanto estén.`}
          {phase === "ready" && `Se programa ${when}.`}
          {phase === "stopped" &&
            `Todavía no se programó nada.${done > 0 ? " Las que sí salieron ya están en tu publicación." : ""}`}
        </p>
      </div>

      <ul className="flex flex-col gap-2.5">
        {rows.map((row) => (
          <Row
            key={row.cardId}
            row={row}
            item={
              phase === "stopped" ? plan?.items.find((i) => i.card.id === row.cardId) : undefined
            }
            onOpenCard={onOpenCard}
            onDropReference={onDropReference}
          />
        ))}
      </ul>

      {phase === "generating" && (
        <p className="text-[11.5px] leading-snug text-fg-muted">
          Si cierras, tus imágenes se siguen generando, pero no se programa nada.
        </p>
      )}

      {phase === "stopped" && plan && (
        <>
          <MissingImagesChoices
            plan={plan}
            price={price}
            busy={busy}
            generateLabel="Reintentar"
            onGenerate={onRetry}
            onPublishAsIs={onPublishAsIs}
          />
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className="self-center rounded-md px-3 py-1.5 font-display text-[12.5px] font-medium text-fg-muted hover:text-fg disabled:opacity-50"
          >
            Volver sin programar
          </button>
        </>
      )}
    </div>
  );
}

function Row({
  row,
  item,
  onOpenCard,
  onDropReference,
}: {
  row: ProgressRow;
  item: MissingPlan["items"][number] | undefined;
  onOpenCard: (card: PublicationCardDto) => void;
  onDropReference: (card: PublicationCardDto) => void;
}) {
  const meta = NETWORK_META[row.network];
  return (
    <li className="rounded-lg border border-line bg-card px-3 py-2.5">
      <div className="mb-2 flex items-center gap-1.5">
        <meta.Logo size={13} />
        <span className="flex-1 text-xs font-semibold" style={{ color: meta.color }}>
          {meta.label}
        </span>
        <RowState state={row.state} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {row.slots.map((slot, i) => (
          <Slot key={slot.id} slot={slot} position={row.slots.length > 1 ? i + 1 : null} />
        ))}
      </div>
      {row.problem && (
        <p className="mt-2 text-[11.5px] leading-snug text-warning-fg">
          {item?.obstacle ? describeObstacle(item.obstacle) : row.problem}{" "}
          {item && (
            <FixLinks item={item} onOpenCard={onOpenCard} onDropReference={onDropReference} />
          )}
        </p>
      )}
    </li>
  );
}

function RowState({ state }: { state: ProgressRow["state"] }) {
  if (state === "ready") {
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-success-fg">
        <Check size={13} aria-hidden="true" />
        Lista
      </span>
    );
  }
  if (state === "stopped") {
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-warning-fg">
        <TriangleAlert size={13} aria-hidden="true" />
        Incompleta
      </span>
    );
  }
  return <span className="text-[11.5px] text-fg-muted">Generando…</span>;
}

/** Un lugar: su imagen, girando, o el hueco de la que no salió. */
function Slot({ slot, position }: { slot: ProgressSlot; position: number | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  const name = position === null ? "La imagen" : `Slide ${String(position)}`;
  const state = slot.assetId ? "lista" : slot.generating ? "generándose" : "sin imagen";
  return (
    <span
      role="img"
      aria-label={`${name}: ${state}`}
      className={`relative inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border ${
        slot.assetId
          ? "border-line"
          : slot.generating
            ? "border-ai-border bg-ai-bg"
            : "border-warning-border bg-warning-bg"
      }`}
    >
      {slot.assetId && broken !== slot.assetId ? (
        <img
          src={assetContentUrl(slot.assetId)}
          alt=""
          onError={() => setBroken(slot.assetId)}
          className="size-full object-cover"
        />
      ) : slot.generating ? (
        <Loader2 size={17} className="animate-spin text-accent" aria-hidden="true" />
      ) : (
        <ImageOff
          size={16}
          className={slot.assetId ? "text-fg-muted" : "text-warning"}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
