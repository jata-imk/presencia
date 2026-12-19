import {
  Ban,
  CircleAlert,
  Download,
  Files,
  Images,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import {
  ATTACHMENT_MAX_BYTES,
  FOLDER_FILES_MAX,
  FOLDER_FILE_EXTENSIONS,
  type FolderDto,
  type FolderFileDto,
} from "@presencia/shared";
import { formatSize, middleEllipsis } from "../../lib/attachments/attachments.js";
import { useFileDrop, type DropVerdict } from "../../lib/attachments/use-file-drop.js";
import { folderFilesPath } from "../../lib/folders/folder-files-api.js";
import {
  fileMeta,
  fileNote,
  folderDropVerdict,
  uploadLine,
  type FolderUpload,
} from "../../lib/folders/folder-files.js";
import { useFolderFiles, type FolderFilesController } from "../../lib/folders/use-folder-files.js";
import { LibraryPicker } from "../cards/LibraryPicker.js";
import { AttachmentDocViewer } from "../chat/AttachmentDocViewer.js";
import { FileTile } from "../chat/FileTile.js";
import { Seccion } from "../configuracion/primitivas.js";
import { buttonClass } from "../ui/Button.js";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal.js";
import { ImageViewer } from "../ui/ImageViewer.js";
import { NoCargo } from "./EstadosDeCarpeta.js";

// Los archivos de una carpeta (F12.7 PR5b, presencia-chat.md "Las carpetas tipo
// Projects"): documentos que se suben aquí e imágenes que se eligen de
// Biblioteca. El asistente ve la lista en cada turno de sus chats y abre el que
// necesita (ADR-029). Un archivo se puede usar en cuanto sube; su descripción
// llega después.

const ACCEPTED = `PDF, .md, .txt, .csv o .json de hasta ${formatSize(ATTACHMENT_MAX_BYTES)}`;

export function ArchivosDeCarpeta({ folder }: { folder: FolderDto }) {
  const archivos = useFolderFiles(folder.id);
  return <SeccionDeArchivos folder={folder} archivos={archivos} />;
}

/** La sección sin su red: las historias le pasan las subidas, que viajan por XHR. */
export function SeccionDeArchivos({
  folder,
  archivos,
}: {
  folder: FolderDto;
  archivos: FolderFilesController;
}) {
  const { files, uploads, room } = archivos;
  const input = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const [viewing, setViewing] = useState<FolderFileDto | null>(null);
  const [removing, setRemoving] = useState<FolderFileDto | null>(null);
  const hintId = useId();
  const { drag, handlers } = useFileDrop({
    onFiles: archivos.addDocuments,
    disabled: files === null,
    judge: (types) => folderDropVerdict(types, room),
  });

  const full = files !== null && room === 0;

  let list: ReactNode;
  if (files === null) {
    list = archivos.failed ? (
      <NoCargo mensaje="No pudimos cargar los archivos." onRetry={archivos.reload} />
    ) : (
      <div aria-busy="true" aria-label="Cargando los archivos" className="flex flex-col gap-2">
        {[0, 1].map((i) => (
          <div key={i} className="skeleton h-14 rounded-md" />
        ))}
      </div>
    );
  } else if (files.length === 0 && uploads.length === 0) {
    list = (
      <p className="text-sm text-fg-muted">
        Todavía no hay archivos. Guarda aquí el menú, la lista de precios o la guía de marca, y no
        tendrás que adjuntarlos en cada chat.
      </p>
    );
  } else {
    list = (
      <ul className="-my-1 divide-y divide-line">
        {files.map((file) => (
          <FilaDeArchivo
            key={file.id}
            file={file}
            onView={() => setViewing(file)}
            onRemove={() => setRemoving(file)}
          />
        ))}
        {uploads.map((upload) => (
          <FilaDeSubida
            key={upload.key}
            upload={upload}
            onDismiss={() => archivos.dismiss(upload.key)}
            onRetry={() => archivos.retry(upload.key)}
          />
        ))}
      </ul>
    );
  }

  const addButton = `${buttonClass("secondary")} inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap sm:flex-none`;

  // Los modales van fuera de la zona de arrastre: React burbujea los eventos por
  // el portal, y soltar un archivo sobre un modal lo subía a la carpeta de atrás.
  return (
    <>
      <div className="relative" {...handlers}>
        <Seccion
          icono={Files}
          titulo="Archivos"
          subtitulo="Lo que el asistente puede abrir en los chats de esta carpeta cuando le haga falta."
          accion={
            files && files.length > 0 ? (
              <span className="shrink-0 text-xs text-fg-muted tabular-nums">
                {files.length} de {FOLDER_FILES_MAX}
              </span>
            ) : undefined
          }
        >
          {list}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={files === null || full}
                aria-describedby={hintId}
                onClick={() => input.current?.click()}
                className={addButton}
              >
                <Upload size={15} aria-hidden />
                Subir documento
              </button>
              <button
                type="button"
                disabled={files === null || full}
                aria-describedby={hintId}
                onClick={() => setPicking(true)}
                className={addButton}
              >
                <Images size={15} aria-hidden />
                Elegir de Biblioteca
              </button>
            </div>
            <p id={hintId} className="text-[12.5px] leading-snug text-fg-muted">
              {full
                ? `Llegaste al máximo de ${String(FOLDER_FILES_MAX)} archivos. Quita alguno para agregar otro.`
                : `${ACCEPTED}. Las imágenes se eligen de tu Biblioteca.`}
            </p>
          </div>
          <input
            ref={input}
            type="file"
            multiple
            accept={FOLDER_FILE_EXTENSIONS.join(",")}
            aria-label="Subir documento a la carpeta"
            className="hidden"
            tabIndex={-1}
            onChange={(event) => {
              const chosen = Array.from(event.target.files ?? []);
              // Vaciarlo deja volver a elegir el mismo archivo.
              event.target.value = "";
              if (chosen.length > 0) archivos.addDocuments(chosen);
            }}
          />
        </Seccion>
        {drag && <VeloDeArchivos verdict={drag.verdict} />}
      </div>

      {picking && files && (
        <LibraryPicker
          source={{
            subtitle: `Para los archivos de ${folder.name}`,
            already: new Set(files.flatMap((file) => (file.assetId ? [file.assetId] : []))),
            room,
            add: archivos.addFromLibrary,
            upload: archivos.addImages,
          }}
          onClose={() => setPicking(false)}
        />
      )}
      {viewing?.kind === "image" && (
        <ImageViewer
          items={[
            {
              assetId: viewing.assetId ?? viewing.id,
              src: viewing.url,
              alt: viewing.description ?? viewing.filename,
              label: viewing.filename,
            },
          ]}
          subtitle="De tu Biblioteca"
          downloadable
          onClose={() => setViewing(null)}
        />
      )}
      {viewing && viewing.kind !== "image" && (
        <AttachmentDocViewer
          doc={{
            name: viewing.filename,
            mediaType: viewing.mediaType,
            url: viewing.url,
            textUrl: `${folderFilesPath(folder.id)}/${viewing.id}/text`,
            origin: "de esta carpeta",
          }}
          onClose={() => setViewing(null)}
        />
      )}
      {removing && (
        <ConfirmarQuitar
          file={removing}
          onRemove={archivos.remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}

const ROW_ACTION =
  "flex size-9 shrink-0 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-secondary-hover hover:text-fg";

function FilaDeArchivo({
  file,
  onView,
  onRemove,
}: {
  file: FolderFileDto;
  onView: () => void;
  onRemove: () => void;
}) {
  const note = fileNote(file);
  return (
    <li className="flex items-start gap-3 py-2.5">
      <button
        type="button"
        onClick={onView}
        title={`Ver ${file.filename}`}
        className="group flex min-w-0 flex-1 items-start gap-3 rounded-md text-left"
      >
        {file.kind === "image" ? (
          <img
            src={file.url}
            alt=""
            loading="lazy"
            className="size-10 shrink-0 rounded-lg border border-line bg-lib-tile object-cover"
          />
        ) : (
          <FileTile name={file.filename} kind={file.kind} size={40} />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-fg group-hover:underline">
            {file.filename}
          </span>
          <span className="block text-xs text-fg-muted">{fileMeta(file)}</span>
          {file.description ? (
            <span className="mt-1 line-clamp-3 text-[12.5px] leading-snug break-words text-fg-secondary">
              {file.description}
            </span>
          ) : (
            <span className="mt-1 flex items-center gap-1.5 text-[12.5px] leading-snug text-fg-muted">
              {file.describing && (
                <Loader2 size={12} className="shrink-0 animate-spin" aria-hidden />
              )}
              {file.describing
                ? "Preparando la descripción… Ya lo puedes usar."
                : "Sin descripción por ahora. El asistente lo puede abrir igual."}
            </span>
          )}
          {note && (
            <span className="mt-1 block text-[12.5px] leading-snug text-warning-fg">{note}</span>
          )}
        </span>
      </button>
      <div className="flex shrink-0">
        <a
          href={`${file.url}?download=1`}
          aria-label={`Descargar ${file.filename}`}
          title="Descargar"
          className={ROW_ACTION}
        >
          <Download size={16} strokeWidth={1.75} aria-hidden />
        </a>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar ${file.filename}`}
          title="Quitar"
          className={ROW_ACTION}
        >
          <Trash2 size={16} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </li>
  );
}

function FilaDeSubida({
  upload,
  onDismiss,
  onRetry,
}: {
  upload: FolderUpload;
  onDismiss: () => void;
  onRetry: () => void;
}) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <FileTile name={upload.name} kind={upload.kind} size={40} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">{upload.name}</p>
        {upload.status === "error" ? (
          <>
            <p
              role="alert"
              className="mt-0.5 flex items-start gap-1.5 text-[12.5px] leading-snug text-error-fg"
            >
              <CircleAlert size={13} className="mt-px shrink-0" aria-hidden />
              <span className="min-w-0">{upload.error}</span>
            </p>
            <div className="mt-1 flex gap-4 text-[12.5px] font-semibold">
              {upload.retryable && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="py-1 text-accent hover:underline"
                >
                  Reintentar
                </button>
              )}
              <button
                type="button"
                onClick={onDismiss}
                className="py-1 text-fg-secondary hover:text-fg hover:underline"
              >
                Quitar
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs text-fg-muted tabular-nums">{uploadLine(upload)}</p>
            <div
              role="progressbar"
              aria-label={`Subida de ${upload.name}`}
              aria-valuenow={upload.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-1 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className={`h-full rounded-full bg-accent transition-[width] ${
                  upload.status === "reading" ? "animate-pulse" : ""
                }`}
                style={{ width: `${String(upload.percent)}%` }}
              />
            </div>
          </>
        )}
      </div>
      {/* Ya en la API no hay qué cancelar: el archivo se guardaría igual. */}
      {(upload.status === "queued" || upload.status === "uploading") && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Cancelar la subida de ${upload.name}`}
          title="Cancelar"
          className={ROW_ACTION}
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </li>
  );
}

/** Siempre se confirma, también una imagen (Jose, 2026-12-19). */
function ConfirmarQuitar({
  file,
  onRemove,
  onClose,
}: {
  file: FolderFileDto;
  onRemove: (fileId: string) => Promise<void>;
  onClose: () => void;
}) {
  const image = file.assetId !== null;
  return (
    <ConfirmDeleteModal
      titleId="quitar-archivo-titulo"
      title={image ? "¿Quitar esta imagen?" : "¿Quitar este documento?"}
      description={
        <>
          <span className="font-medium break-words text-fg">
            {middleEllipsis(file.filename, 60)}
          </span>{" "}
          {image
            ? "sale de la carpeta y se queda en tu Biblioteca. Los chats de esta carpeta ya no la podrán abrir."
            : "se borra y no se puede recuperar. Los chats de esta carpeta ya no lo podrán abrir."}
        </>
      }
      confirmLabel="Quitar"
      confirmingLabel="Quitando…"
      errorFallback="No se pudo quitar. Revisa tu conexión e inténtalo de nuevo."
      onClose={onClose}
      onConfirm={() => onRemove(file.id)}
      onConfirmed={onClose}
    />
  );
}

const VELO: Record<DropVerdict, { title: string; detail: string }> = {
  accept: { title: "Suelta para guardarlo en la carpeta", detail: ACCEPTED },
  type: {
    title: "Esto no se puede subir aquí",
    detail:
      "Solo PDF, .md, .txt, .csv o .json. Las imágenes se agregan con «Elegir de Biblioteca».",
  },
  limit: {
    title: "La carpeta está llena",
    detail: "Quita algún archivo para agregar otro.",
  },
};

/** Al arrastrar sobre la sección: si se puede soltar, o por qué no, antes de soltar. */
export function VeloDeArchivos({ verdict }: { verdict: DropVerdict }) {
  const reject = verdict !== "accept";
  const { title, detail } = VELO[verdict];
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed bg-app/95 p-4 text-center ${
        reject ? "border-error" : "border-line-focus"
      }`}
    >
      {reject ? (
        <Ban size={24} className="text-error" aria-hidden />
      ) : (
        <Upload size={24} className="text-accent" aria-hidden />
      )}
      <p className="font-display text-md font-semibold text-fg">{title}</p>
      <p className={`text-[12.5px] leading-snug ${reject ? "text-error-fg" : "text-fg-secondary"}`}>
        {detail}
      </p>
    </div>
  );
}
