import { useState } from "react";
import { Link } from "react-router";
import { buttonClass } from "../ui/Button.js";

// Lo que se ve cuando una carpeta no está: no cargó, o ya no existe. Lo
// comparten su pantalla y la de su voz (F12.7).

/**
 * Una carga que falló, con «Reintentar». Sin esto la pantalla se quedaba en
 * esqueleto para siempre: los stores no vuelven a pedir solos.
 */
export function NoCargo({
  mensaje,
  onRetry,
  className = "",
}: {
  mensaje: string;
  onRetry: () => Promise<unknown>;
  className?: string;
}) {
  const [retrying, setRetrying] = useState(false);
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <p role="alert" className="text-sm text-error-fg">
        {mensaje}
      </p>
      <button
        type="button"
        disabled={retrying}
        onClick={() => {
          setRetrying(true);
          void onRetry().finally(() => setRetrying(false));
        }}
        className={buttonClass("secondary")}
      >
        {retrying ? "Reintentando…" : "Reintentar"}
      </button>
    </div>
  );
}

export function CarpetaQueNoExiste() {
  return (
    <div className="rounded-lg border border-line bg-card p-6 text-center">
      <p className="font-display text-md font-semibold text-fg">Esta carpeta ya no existe</p>
      <p className="mt-1 text-sm text-fg-secondary">Pudo haberse eliminado en otra pestaña.</p>
      <Link to="/chats" className={`${buttonClass("secondary")} mt-4 inline-block`}>
        Ir a Chats
      </Link>
    </div>
  );
}
