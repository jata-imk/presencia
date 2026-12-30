import { sharedChatPath, type ChatShareDto } from "@presencia/shared";
import { ExternalLink, Link2, Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  EncabezadoDePagina,
  Seccion,
  SkeletonDePagina,
} from "../../components/configuracion/primitivas.js";
import { ModalDejarDeCompartir } from "../../components/share/ModalDejarDeCompartir.js";
import { CopyLinkButton } from "../../components/share/ShareLinkField.js";
import { ApiError } from "../../lib/api.js";
import { fetchShares } from "../../lib/chat-shares.js";
import { formatDayMonthYear } from "../../lib/format-date.js";
import { showToast } from "../../stores/toast-store.js";

// Configuración › Enlaces compartidos (F12.9 PR7, ADR-034): qué chats tienen un
// enlace abierto, para que ninguno se olvide. Trae también los archivados:
// archivar un chat no apaga su enlace.

const ACTION =
  "inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-card px-3 py-1.75 font-display text-[12.5px] font-semibold text-fg-secondary transition-colors hover:bg-secondary";

export function EnlacesCompartidosPage() {
  const [shares, setShares] = useState<ChatShareDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stopping, setStopping] = useState<string | null>(null);

  const load = useCallback((signal?: AbortSignal) => {
    setError(null);
    fetchShares(signal)
      .then((found) => {
        if (!signal?.aborted) setShares(found.shares);
      })
      .catch((e: unknown) => {
        if (signal?.aborted) return;
        setError(e instanceof ApiError ? e.message : "No se pudieron cargar tus enlaces.");
      });
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    load(abort.signal);
    return () => abort.abort();
  }, [load]);

  if (error) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p role="alert" className="text-sm text-error-fg">
          {error}
        </p>
        <button
          type="button"
          onClick={() => load()}
          className="text-xs text-fg-secondary underline underline-offset-2 hover:text-fg"
        >
          Reintentar
        </button>
      </div>
    );
  }
  if (!shares) return <SkeletonDePagina />;

  return (
    <div>
      <EncabezadoDePagina
        titulo="Enlaces compartidos"
        subtitulo="Los chats que cualquiera con el enlace puede ver. Los compartes desde el menú de cada chat."
      />
      <Seccion icono={Link2} titulo="Chats compartidos">
        {shares.length === 0 ? (
          <p className="text-sm text-fg-muted">No tienes chats compartidos.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {shares.map((share) => (
              <li
                key={share.chatId}
                className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/chats/${share.chatId}`}
                    className="block truncate font-display text-base font-semibold text-fg hover:underline"
                  >
                    {share.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-fg-muted">
                    Copia del {formatDayMonthYear(share.updatedAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CopyLinkButton
                    token={share.token}
                    label="Copiar"
                    onFail={() => showToast({ title: "No se pudo copiar el enlace" })}
                    className={ACTION}
                  />
                  <a
                    href={sharedChatPath(share.token)}
                    target="_blank"
                    rel="noreferrer"
                    className={ACTION}
                  >
                    <ExternalLink size={13} aria-hidden />
                    Ver
                  </a>
                  <button
                    type="button"
                    aria-label={`Dejar de compartir «${share.title}»`}
                    onClick={() => setStopping(share.chatId)}
                    className={ACTION}
                  >
                    <Unlink size={13} aria-hidden />
                    Dejar de compartir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
      {stopping && (
        <ModalDejarDeCompartir
          chatId={stopping}
          onClose={() => setStopping(null)}
          onStopped={() => {
            setShares((all) => all?.filter((share) => share.chatId !== stopping) ?? null);
            setStopping(null);
          }}
        />
      )}
    </div>
  );
}
