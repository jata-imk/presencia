import type { QuotaStatusDto } from "@presencia/shared";
import { Link } from "react-router";
import { formatShortDate } from "../lib/format-date.js";
import { Button } from "./ui/Button.js";
import { Modal } from "./ui/Modal.js";

// Primer overlay real de la app — ahora sobre el shell compartido
// components/ui/Modal.tsx (F6 PR8 follow-up: este componente tenía su
// propia trampa de foco de ~25 líneas escrita a mano; ese motor se
// centralizó en lib/floating/use-dialog.ts + FloatingFocusManager, ver
// el plan de arquitectura de portales). Tono empático, sin rojo agresivo
// ni "Error 402" — "Se te acabó la cuota" en vez de jerga técnica.
export function QuotaExhaustedModal({
  quota,
  onDismiss,
}: {
  quota: QuotaStatusDto;
  onDismiss: () => void;
}) {
  return (
    <Modal onClose={onDismiss} labelledBy="quota-exhausted-title" maxWidth="max-w-sm">
      <QuotaExhaustedContent quota={quota} onDismiss={onDismiss} />
    </Modal>
  );
}

/**
 * El cuerpo, sin el portal: Storybook lo pinta en línea para revisarlo en
 * "Lado a lado", que no tiñe lo que va en un portal a `<body>`.
 */
export function QuotaExhaustedContent({
  quota,
  onDismiss,
}: {
  quota: QuotaStatusDto;
  onDismiss: () => void;
}) {
  // Un lote de imágenes puede no caber aunque quede cuota (2026-12-24): ahí
  // «se te acabó» y «0 publicaciones» serían mentira.
  const left = quota.state === "exhausted" ? 0 : quota.publicationsRemaining;
  return (
    <div className="text-center">
      <h2 id="quota-exhausted-title" className="text-lg font-bold text-fg">
        {left > 0
          ? "No te alcanza la cuota de este mes para esto"
          : "Se te acabó la cuota de este mes"}
      </h2>
      <p className="mt-2 text-sm text-fg-secondary">
        Te alcanza para {left} {left === 1 ? "publicación" : "publicaciones"} más. Renueva el{" "}
        {formatShortDate(quota.renewsAt)}.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <Link
          to="/configuracion/plan"
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
        >
          Ver opciones de upgrade
        </Link>
        <Button variant="secondary" onClick={onDismiss}>
          Esperar al próximo ciclo
        </Button>
      </div>
    </div>
  );
}
