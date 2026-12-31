import type { ExternalApp } from "@presencia/shared";
import { useState } from "react";
import { ApiError } from "../../lib/api.js";
import { startAppConnection } from "../../lib/app-connections.js";
import { Button } from "../ui/Button.js";
import { Modal } from "../ui/Modal.js";
import { AppLogo } from "./AppLogo.js";

/**
 * Lo que va a pasar, antes de salir de Presencia: la app no dice «Presencia» sino
 * «Composio», y sin este aviso parecería otra cosa.
 */
export function ConnectAppModal({
  app,
  onClose,
  onFail,
}: {
  app: ExternalApp;
  onClose: () => void;
  /** No se pudo empezar, y el servidor pudo haber quitado ya la conexión anterior. */
  onFail: () => void;
}) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setOpening(true);
    setError(null);
    try {
      const { redirectUrl } = await startAppConnection(app.slug);
      window.location.assign(redirectUrl);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "No se pudo abrir la página. Revisa tu conexión.",
      );
      setOpening(false);
      onFail();
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="conectar-app-titulo" maxWidth="max-w-md">
      <div className="flex items-center gap-3">
        <AppLogo app={app.slug} />
        <h2 id="conectar-app-titulo" className="min-w-0 text-lg font-bold text-fg">
          Conectar {app.name}
        </h2>
      </div>
      <ul className="mt-4 flex list-disc flex-col gap-2 pl-4.5 text-sm text-fg-secondary marker:text-fg-muted">
        <li>
          Vas a salir a otra página para dar el permiso. Ahí verás el nombre{" "}
          <strong className="font-semibold text-fg">Composio</strong>: es el servicio que guarda ese
          permiso por nosotros.
        </li>
        {app.asksMore && (
          <li>
            Primero te pedirá un dato de tu cuenta, como la región o el subdominio. Esa parte está
            en inglés.
          </li>
        )}
        <li>Revisa qué permiso pide antes de aceptar: puede abarcar toda tu cuenta.</li>
        {app.google && (
          <li>
            Google trae la casilla del permiso{" "}
            <strong className="font-semibold text-fg">sin marcar</strong>. Márcala: sin ella no se
            conecta.
          </li>
        )}
        <li>Presencia nunca ve tu contraseña, y puedes desconectarla cuando quieras.</li>
      </ul>
      {error && (
        <p role="alert" className="mt-4 text-sm text-error-fg">
          {error}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <Button variant="secondary" onClick={onClose} disabled={opening} className="flex-1">
          Cancelar
        </Button>
        <Button onClick={() => void go()} disabled={opening} className="flex-1">
          {opening ? "Abriendo…" : "Continuar"}
        </Button>
      </div>
    </Modal>
  );
}
