import { sharedChatPath, type ChatShareDto, type ChatSharePreviewDto } from "@presencia/shared";
import { ExternalLink, Paperclip, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../lib/api.js";
import { fetchShare, fetchSharePreview, sharedFiles } from "../../lib/chat-shares.js";
import { formatDayMonthYear } from "../../lib/format-date.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { Aviso } from "../configuracion/primitivas.js";
import { Button, buttonClass } from "../ui/Button.js";
import { Modal } from "../ui/Modal.js";
import { ShareLinkField } from "./ShareLinkField.js";
import { SharedChatView } from "./SharedChatView.js";

// Compartir un chat (F12.9 PR7, ADR-034): primero se revisa lo que va a salir y
// después se crea el enlace. Se comparte completo o se cancela: no hay «quitar
// este mensaje» (decisión de Jose). «Actualizar» pasa por la misma revisión,
// porque lo nuevo también puede decir algo de la memoria.

export type ShareMode = "share" | "update" | "view";

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;

export function ModalCompartir({
  chatId,
  mode,
  onClose,
}: {
  chatId: string;
  mode: ShareMode;
  onClose: () => void;
}) {
  const share = useChatsStore((s) => s.share);
  const [link, setLink] = useState<ChatShareDto | null>(null);
  const [preview, setPreview] = useState<ChatSharePreviewDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoadError(null);
      try {
        if (mode === "view") {
          const found = await fetchShare(chatId, signal);
          if (signal?.aborted) return;
          if (found.share) setLink(found.share);
          else setLoadError("Este chat ya no está compartido.");
        } else {
          const next = await fetchSharePreview(chatId, signal);
          if (!signal?.aborted) setPreview(next);
        }
      } catch (error) {
        if (!signal?.aborted)
          setLoadError(errorText(error, "No se pudo abrir. Inténtalo de nuevo."));
      }
    },
    [chatId, mode],
  );

  useEffect(() => {
    const abort = new AbortController();
    void load(abort.signal);
    return () => abort.abort();
  }, [load]);

  async function save() {
    if (!preview) return;
    setSaving(true);
    setSaveError(null);
    try {
      setLink(await share(chatId, preview.fingerprint));
    } catch (error) {
      setSaveError(errorText(error, "No se pudo compartir. Inténtalo de nuevo."));
      // El chat cambió: se vuelve a revisar, con el motivo a la vista.
      if (error instanceof ApiError && error.status === 409) {
        setPreview(null);
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  // Guardando ya no hay vuelta atrás: cerrar aquí se vería como cancelar, y el
  // enlace se crearía igual. Se espera a que diga cómo quedó.
  const close = () => {
    if (!saving) onClose();
  };

  if (link) return <LinkReady link={link} mode={mode} onClose={onClose} />;

  const empty = preview?.content.messages.length === 0;
  return (
    <Modal
      onClose={close}
      labelledBy="compartir-titulo"
      maxWidth="max-w-[720px]"
      panelClassName="flex flex-col overflow-hidden sm:max-h-[86vh]"
      fullScreenOnMobile
    >
      <Header
        title={
          mode === "update"
            ? "Actualizar el enlace"
            : mode === "view"
              ? "Enlace del chat"
              : "Compartir este chat"
        }
        onClose={close}
        closeDisabled={saving}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {saveError && (
          <div role="alert" className="mb-4">
            <Aviso tono="error">{saveError}</Aviso>
          </div>
        )}
        {loadError ? (
          <div className="flex flex-col items-start gap-2 py-6">
            <p role="alert" className="text-sm text-error-fg">
              {loadError}
            </p>
            {mode !== "view" && (
              <button
                type="button"
                onClick={() => void load()}
                className="text-xs text-fg-secondary underline underline-offset-2 hover:text-fg"
              >
                Reintentar
              </button>
            )}
          </div>
        ) : !preview ? (
          <PreviewSkeleton />
        ) : empty ? (
          <p className="py-6 text-sm text-fg-secondary">
            Este chat todavía no tiene nada que compartir.
          </p>
        ) : (
          <Review preview={preview} />
        )}
      </div>
      {mode !== "view" && (
        <div className="flex gap-2 border-t border-line px-5 py-3.5 sm:justify-end">
          <Button
            variant="secondary"
            onClick={close}
            disabled={saving}
            className="flex-1 sm:flex-none"
          >
            Cancelar
          </Button>
          <Button
            onClick={() => void save()}
            disabled={!preview || empty || saving}
            className="flex-1 sm:flex-none"
          >
            {mode === "update"
              ? saving
                ? "Actualizando…"
                : "Actualizar enlace"
              : saving
                ? "Creando…"
                : "Crear enlace"}
          </Button>
        </div>
      )}
    </Modal>
  );
}

/** Lo que va a salir: el aviso, la lista de adjuntos y la conversación tal como se verá. */
function Review({ preview }: { preview: ChatSharePreviewDto }) {
  const { content, fileUrls } = preview;
  const files = sharedFiles(content);
  return (
    <div className="flex flex-col gap-4">
      <Aviso>
        Cualquiera con el enlace podrá ver esto sin iniciar sesión. Revisa que ninguna respuesta
        diga algo personal: el asistente a veces menciona lo que recuerda de ti.
      </Aviso>
      <section aria-label="Adjuntos">
        <h3 className="mb-1.5 flex items-center gap-1.5 font-display text-[13px] font-semibold text-fg">
          <Paperclip size={14} strokeWidth={1.75} className="text-fg-muted" aria-hidden />
          {files.length === 0
            ? "Sin adjuntos"
            : files.length === 1
              ? "1 adjunto, que se podrá abrir y descargar"
              : `${String(files.length)} adjuntos, que se podrán abrir y descargar`}
        </h3>
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {files.map((file) => (
              <li
                key={file.id}
                className="max-w-full truncate rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-fg-secondary"
              >
                {file.name}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section
        aria-label="Vista previa"
        className="rounded-xl border border-line bg-app px-4 py-5 sm:px-5"
      >
        <h3 className="mb-5 font-display text-lg font-bold text-fg">{content.title}</h3>
        <SharedChatView messages={content.messages} fileUrl={(id) => fileUrls[id] ?? ""} />
      </section>
    </div>
  );
}

function LinkReady({
  link,
  mode,
  onClose,
}: {
  link: ChatShareDto;
  mode: ShareMode;
  onClose: () => void;
}) {
  const title = {
    share: "Tu enlace está listo",
    update: "Enlace actualizado",
    view: "Enlace del chat",
  };
  return (
    <Modal
      onClose={onClose}
      labelledBy="compartir-titulo"
      maxWidth="max-w-[520px]"
      panelClassName="overflow-hidden"
    >
      <Header title={title[mode]} onClose={onClose} />
      <div className="flex flex-col gap-3 px-5 py-4">
        <ShareLinkField token={link.token} />
        <p className="text-sm text-fg-secondary">
          Enseña el chat como estaba el {formatDayMonthYear(link.updatedAt)}. Lo que escribas
          después no aparece hasta que toques «Actualizar enlace» en el menú del chat.
        </p>
        <a
          href={sharedChatPath(link.token)}
          target="_blank"
          rel="noreferrer"
          className={`${buttonClass("secondary")} inline-flex items-center gap-1.5 self-start`}
        >
          <ExternalLink size={14} aria-hidden />
          Ver como lo ven
        </a>
      </div>
    </Modal>
  );
}

function Header({
  title,
  onClose,
  closeDisabled = false,
}: {
  title: string;
  onClose: () => void;
  closeDisabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-line py-3 pr-3 pl-5">
      <h2
        id="compartir-titulo"
        className="min-w-0 flex-1 truncate font-display text-md font-bold text-fg"
      >
        {title}
      </h2>
      <button
        type="button"
        onClick={onClose}
        disabled={closeDisabled}
        aria-label="Cerrar"
        className="flex size-8 items-center justify-center rounded-md text-fg-secondary hover:bg-surface hover:text-fg disabled:opacity-50"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

export function PreviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el chat" className="flex flex-col gap-4 py-1">
      <div className="skeleton h-14 rounded-md" />
      <div className="skeleton h-11 w-3/5 self-end rounded-xl" />
      <div className="skeleton h-4 w-4/5 rounded-md" />
      <div className="skeleton h-4 w-3/5 rounded-md" />
      <div className="skeleton h-36 rounded-xl" />
    </div>
  );
}
