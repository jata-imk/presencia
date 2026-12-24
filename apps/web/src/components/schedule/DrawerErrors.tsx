import type { PublicationCardDto } from "@presencia/shared";
import { NETWORK_META } from "../cards/NetworkLogos.js";

export interface CardError {
  cardId: string;
  network: PublicationCardDto["network"] | null;
  message: string;
}

/**
 * Por qué no se programó, en el pie del drawer y junto al botón. Al final del
 * formulario quedaba fuera de la vista: en el teléfono, tras «Generar y
 * programar» con la hora vencida, se volvía al formulario sin nada que lo
 * explicara (2026-12-24).
 */
export function DrawerErrors({
  formError,
  cardErrors,
  isBatch,
}: {
  formError: string | null;
  cardErrors: CardError[];
  isBatch: boolean;
}) {
  if (!formError && cardErrors.length === 0) return null;
  return (
    <div role="alert" className="mb-3 max-h-32 overflow-y-auto text-sm text-error">
      {formError && <p>{formError}</p>}
      {cardErrors.length > 0 && (
        <ul className="flex flex-col gap-1">
          {cardErrors.map((e) => (
            <li key={e.cardId}>
              {isBatch && e.network && (
                <span className="font-semibold">{NETWORK_META[e.network].label}: </span>
              )}
              {e.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
