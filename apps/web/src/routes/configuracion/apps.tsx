import {
  externalApp,
  type AppConnectionDto,
  type AppConnectionStatus,
  type AppConnectionsDto,
  type ExternalApp,
} from "@presencia/shared";
import { Blocks, LoaderCircle, Plus, Unplug } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { AppLogo } from "../../components/configuracion/AppLogo.js";
import { AppPicker } from "../../components/configuracion/AppPicker.js";
import { ConnectAppModal } from "../../components/configuracion/ConnectAppModal.js";
import {
  Aviso,
  EncabezadoDePagina,
  NotaInfo,
  Seccion,
  SkeletonDePagina,
} from "../../components/configuracion/primitivas.js";
import { ConfirmDeleteModal } from "../../components/ui/ConfirmDeleteModal.js";
import { ApiError } from "../../lib/api.js";
import {
  afterDisconnect,
  appName,
  confirmAppConnection,
  disconnectApp,
  fetchAppConnections,
  notConnectedMessage,
  readAppReturn,
} from "../../lib/app-connections.js";
import { formatDayMonthYear } from "../../lib/format-date.js";
import { showToast } from "../../stores/toast-store.js";

// Configuración › Apps conectadas (F12.9 PR8, ADR-035). Conectar sale de
// Presencia a dar el permiso y regresa aquí con el resultado en la dirección: se
// lee una vez, se borra de la barra y se confirma en el servidor.

const ACTION =
  "inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-card px-3 py-1.75 font-display text-[12.5px] font-semibold text-fg-secondary transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50";

export function AppsConectadasPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [returned] = useState(() => readAppReturn(location.search));
  const [confirming, setConfirming] = useState(returned !== null);
  const confirmed = useRef(false);
  const [data, setData] = useState<AppConnectionsDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [picked, setPicked] = useState<ExternalApp | null>(null);
  const [disconnecting, setDisconnecting] = useState<AppConnectionDto | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await fetchAppConnections());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudieron cargar tus apps.");
    }
  }, []);

  useEffect(() => {
    // Una sola vez: StrictMode repite el efecto, y el código no sirve dos veces.
    if (confirmed.current) return;
    confirmed.current = true;
    void (async () => {
      if (returned) {
        void navigate(location.pathname, { replace: true });
        try {
          const done =
            returned === "failed"
              ? ({ result: "cancelled", app: null } as const)
              : await confirmAppConnection(returned);
          if (done.result === "connected")
            showToast({
              title: `${appName(done.connection.app)} quedó conectada`,
              tone: "success",
            });
          else setNotice(notConnectedMessage(done));
        } catch (e) {
          setNotice(e instanceof ApiError ? e.message : "No se pudo terminar de conectar la app.");
        }
        setConfirming(false);
      }
      await load();
    })();
  }, [load, location.pathname, navigate, returned]);

  // «Atrás» desde la página del permiso puede traer esta tal como quedó, con el
  // diálogo abierto en «Abriendo…» y sin la conexión que se empezó.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setPicked(null);
      void load();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [load]);

  async function disconnect(connection: AppConnectionDto) {
    setNotice(null);
    const name = appName(connection.app);
    try {
      const { result } = await disconnectApp(connection);
      setData((shown) => shown && afterDisconnect(shown, connection.id, result));
      if (result === "disconnected") {
        const wasInUse = connection.status === "active" || connection.status === "disconnecting";
        showToast({
          title: wasInUse ? `${name} quedó desconectada` : `Quitamos ${name}`,
          tone: "success",
        });
      }
    } finally {
      // También si falló: pudo cambiar en otra pestaña.
      await load();
    }
  }

  /** Todo lo que no es cortar una en uso: no pide confirmar. */
  async function disconnectNow(connection: AppConnectionDto) {
    setBusy(connection.id);
    try {
      await disconnect(connection);
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : "No se pudo quitar. Inténtalo de nuevo.");
    }
    setBusy(null);
  }

  function pick(app: ExternalApp | undefined) {
    setNotice(null);
    setPicked(app ?? null);
  }

  if (confirming) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-fg-secondary">
        <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />
        Terminando de conectar…
      </p>
    );
  }
  const loadError = error && (
    <div className="mb-4 flex flex-col items-start gap-2">
      <p role="alert" className="text-sm text-error-fg">
        {error}
      </p>
      <button
        type="button"
        onClick={() => void load()}
        className="text-xs text-fg-secondary underline underline-offset-2 hover:text-fg"
      >
        Reintentar
      </button>
    </div>
  );
  if (loadError && !data) {
    return (
      <div className="flex flex-col gap-2">
        {notice && <Aviso>{notice}</Aviso>}
        {loadError}
      </div>
    );
  }
  if (!data) return <SkeletonDePagina />;

  const statuses = new Map(data.connections.map(({ app, status }) => [app, status]));

  return (
    <div>
      <EncabezadoDePagina
        titulo="Apps conectadas"
        subtitulo="Las apps donde guardas tus documentos, tu agenda y tus ideas."
      />
      {data.enabled ? (
        <>
          <NotaInfo>
            Por ahora puedes conectarlas y desconectarlas. Todavía no puedes usarlas desde el chat.
          </NotaInfo>
          {notice && (
            <div role="alert" className="mb-4">
              <Aviso>{notice}</Aviso>
            </div>
          )}
          {loadError}
          <Seccion icono={Blocks} titulo="Conectadas">
            {data.connections.length === 0 ? (
              <p className="text-sm text-fg-muted">Todavía no conectas ninguna app.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.connections.map((connection) => (
                  <ConnectionRow
                    key={connection.id}
                    connection={connection}
                    busy={busy === connection.id}
                    onConnect={() => pick(externalApp(connection.app))}
                    onDisconnect={() =>
                      connection.status === "active"
                        ? setDisconnecting(connection)
                        : void disconnectNow(connection)
                    }
                  />
                ))}
              </ul>
            )}
          </Seccion>
          <Seccion icono={Plus} titulo="Conectar una app">
            <AppPicker statusOf={(app) => statuses.get(app)} onPick={pick} />
          </Seccion>
        </>
      ) : (
        <Aviso>Conectar apps no está disponible por ahora.</Aviso>
      )}

      {picked && (
        <ConnectAppModal app={picked} onClose={() => setPicked(null)} onFail={() => void load()} />
      )}
      {disconnecting && (
        <ConfirmDeleteModal
          titleId="desconectar-app-titulo"
          title={`¿Desconectar ${appName(disconnecting.app)}?`}
          description={`Presencia deja de tener acceso a tu cuenta. Lo que tienes en ${appName(disconnecting.app)} no se borra.`}
          warning={googleWarning(data.connections, disconnecting)}
          icon={Unplug}
          confirmLabel="Desconectar"
          confirmingLabel="Desconectando…"
          errorFallback="No se pudo desconectar. Inténtalo de nuevo."
          onClose={() => setDisconnecting(null)}
          onConfirm={() => disconnect(disconnecting)}
          onConfirmed={() => setDisconnecting(null)}
        />
      )}
    </div>
  );
}

/** Google retira juntos los permisos de varias de sus apps: se dice antes de cortar. */
function googleWarning(connections: AppConnectionDto[], leaving: AppConnectionDto) {
  if (!externalApp(leaving.app)?.google) return undefined;
  const others = connections
    .filter((c) => c.id !== leaving.id && c.status === "active" && externalApp(c.app)?.google)
    .map((c) => appName(c.app));
  if (others.length === 0) return undefined;
  const names = new Intl.ListFormat("es-MX").format(others);
  return others.length === 1
    ? `Google puede cortar también ${names}. Si deja de funcionar, conéctala otra vez.`
    : `Google puede cortar también ${names}. Si dejan de funcionar, conéctalas otra vez.`;
}

const STATUS_TEXT: Record<Exclude<AppConnectionStatus, "active">, (name: string) => string> = {
  pending: () => "Quedó sin terminar.",
  expired: () => "La app dejó de aceptar el permiso. Conéctala otra vez.",
  disconnecting: () =>
    "Presencia ya no la usa, pero falta confirmar que se cortó el acceso. Si sigue aquí en unos minutos, toca «Reintentar».",
  check_app: (name) =>
    `Presencia ya no tiene acceso, pero el permiso puede seguir en ${name}. Revísalo ahí: busca «Composio» entre las apps con acceso a tu cuenta.`,
};

const DISCONNECT_LABEL: Record<AppConnectionStatus, string> = {
  active: "Desconectar",
  pending: "Quitar",
  expired: "Quitar",
  disconnecting: "Reintentar",
  check_app: "Ya lo quité",
};

function ConnectionRow({
  connection: { app, status, accountLabel, connectedAt },
  busy,
  onConnect,
  onDisconnect,
}: {
  connection: AppConnectionDto;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const name = appName(app);
  const since = connectedAt && `Desde el ${formatDayMonthYear(connectedAt)}`;
  return (
    <li className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AppLogo app={app} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold text-fg">{name}</p>
          {status === "active" ? (
            <p className="mt-0.5 text-xs break-words text-fg-muted">
              {[accountLabel, since].filter(Boolean).join(" · ")}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-warning-fg">{STATUS_TEXT[status](name)}</p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(status === "pending" || status === "expired") && externalApp(app) && (
          <button type="button" onClick={onConnect} disabled={busy} className={ACTION}>
            {status === "pending" ? "Continuar" : "Conectar otra vez"}
          </button>
        )}
        <button
          type="button"
          aria-label={`${DISCONNECT_LABEL[status]} ${name}`}
          onClick={onDisconnect}
          disabled={busy}
          className={ACTION}
        >
          {status === "active" && <Unplug size={13} aria-hidden />}
          {busy ? "Un momento…" : DISCONNECT_LABEL[status]}
        </button>
      </div>
    </li>
  );
}
