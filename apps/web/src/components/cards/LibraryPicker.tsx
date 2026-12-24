import { useEffect, useId, useRef, useState } from "react";
import { Check, ImageIcon, Loader2, Search, Upload, X } from "lucide-react";
import {
  ASSET_UPLOAD_MIME_TYPES,
  assetContentUrl,
  LIBRARY_SEARCH_MAX,
  type LibraryAssetDto,
  type LibraryOrigin,
} from "@presencia/shared";
import {
  assetName,
  NO_FILTERS,
  ORIGIN_LABELS,
  plural,
  queryString,
  toQuery,
} from "../../lib/library/library.js";
import { useDebouncedValue, useLibraryItems, useLoadMore } from "../../lib/library/use-library.js";
import { Modal } from "../ui/Modal.js";

// "Elegir de Biblioteca" (F12 PR5, Claude Design "Presencia - Biblioteca" →
// ElegirDeBiblioteca): cualquier imagen del creator, para dejarla como la de
// la card o la de un slide. Lo elige él (ADR-005). El mismo buscador que la
// pantalla, sin los filtros de red y estado: aquí se busca una imagen, no se
// administra la Biblioteca. Modal centrado, igual que "Usar una que
// adjuntaste", por la misma razón (ver ChatImagePicker).
//
// F12.7 PR5b: también la abre la pantalla de una carpeta, y ahí se marcan
// varias (`LibraryMultiSource`).

/** Lo que la card ofrece para traer una imagen de Biblioteca. */
export interface LibraryImageSource {
  /** "Para la imagen de tu card de Instagram", "Para el slide 3 de tu carrusel…". */
  subtitle: string;
  /** Resuelve `true` si quedó como la imagen (el toast ya avisó si no). */
  use: (assetId: string) => Promise<boolean>;
  /** Una línea para el pie: qué le pasa a la imagen (el recorte de un carrusel). */
  note?: string;
  /** Lo que dice el botón; "Usar esta imagen" si no viene. */
  action?: string;
}

/**
 * F12.7 PR5b: lo que ofrece una carpeta. Aquí se marcan varias a la vez: el
 * material de un cliente son varias fotos, y abrir el modal por cada una cansa
 * (Jose, 2026-12-19).
 */
export interface LibraryMultiSource {
  subtitle: string;
  /** Las que ya están en la carpeta: salen marcadas y no se pueden quitar desde aquí. */
  already: ReadonlySet<string>;
  /** Cuántas caben todavía. */
  room: number;
  /**
   * Las agrega en orden. Resuelve con el motivo si alguna no entró, o null.
   * Cerrar el modal aborta `signal`: las que faltan ya no se agregan.
   */
  add: (assets: LibraryAssetDto[], signal: AbortSignal) => Promise<string | null>;
  /** "Subir desde tu equipo": a Biblioteca y, de ahí, a la carpeta. */
  upload: (files: File[]) => void;
}

type Tab = "all" | LibraryOrigin;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "generated", label: "Generadas con IA" },
  { value: "uploaded", label: "Subidas por ti" },
];

/** La consulta del modal: el texto y la pestaña, nada más. */
export function pickerQuery(tab: Tab, text: string): string {
  return queryString(toQuery({ ...NO_FILTERS, origin: tab === "all" ? null : tab }, text.trim()));
}

export function LibraryPicker({
  source,
  busy = false,
  onUploadOwn,
  onClose,
}: {
  source: LibraryImageSource | LibraryMultiSource;
  /** La card está ocupada (generando, subiendo): no se puede cambiar la imagen ahora. */
  busy?: boolean;
  /**
   * "Subir desde tu equipo" en una card: el mismo camino que "Subir la mía"
   * (nace en la card). Una carpeta trae el suyo en `source.upload`. Sin
   * ninguno (al elegir de cuál tomar el estilo) no se ofrece subir.
   */
  onUploadOwn?: (file: File) => void;
  onClose: () => void;
}) {
  const multi = "add" in source ? source : null;
  const canUpload = multi !== null || onUploadOwn !== undefined;
  const titleId = useId();
  const [text, setText] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [marked, setMarked] = useState<LibraryAssetDto[]>([]);
  const [using, setUsing] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const adding = useRef<AbortController | null>(null);
  useEffect(() => () => adding.current?.abort(), []);

  const debounced = useDebouncedValue(text, 250);
  const list = useLibraryItems(pickerQuery(tab, debounced));
  const { items } = list;
  const canLoadMore = list.hasMore && !list.stale && !list.moreFailed;
  const { scroller, sentinel } = useLoadMore(canLoadMore, list.loadMore, items);
  const filtered = text.trim() !== "" || tab !== "all";

  // Lo que se va agregando deja de contar como marcado: si una falla, lo que
  // queda marcado es lo que falta.
  const selected = multi ? marked.filter((asset) => !multi.already.has(asset.id)) : marked;
  const [only] = selected;
  const roomLeft = multi ? Math.max(multi.room - selected.length, 0) : 0;
  const full = multi !== null && roomLeft === 0;

  function use(asset = only) {
    if (!asset || using || busy) return;
    setUsing(true);
    if ("use" in source) {
      void source.use(asset.id).then((ok) => {
        setUsing(false);
        if (ok) onClose();
      });
      return;
    }
    setAddError(null);
    const { signal } = (adding.current = new AbortController());
    void source.add(selected, signal).then((error) => {
      // Se cerró a medias: este modal ya no está, y otro pudo abrirse.
      if (signal.aborted) return;
      setUsing(false);
      setAddError(error);
      if (!error) onClose();
    });
  }

  function toggle(asset: LibraryAssetDto) {
    if (using) return;
    const isMarked = selected.some((item) => item.id === asset.id);
    setAddError(null);
    if (isMarked) setMarked(selected.filter((item) => item.id !== asset.id));
    else if (!multi) setMarked([asset]);
    else if (!full) setMarked([...selected, asset]);
  }

  function uploadOwn() {
    fileInput.current?.click();
  }

  return (
    <Modal
      onClose={onClose}
      labelledBy={titleId}
      maxWidth="max-w-[760px]"
      panelClassName="flex h-[min(640px,88vh)] flex-col overflow-hidden"
    >
      <input
        ref={fileInput}
        type="file"
        accept={ASSET_UPLOAD_MIME_TYPES.join(",")}
        multiple={multi !== null}
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          const [file] = files;
          if (!file) return;
          if (multi) multi.upload(files);
          else onUploadOwn?.(file);
          onClose();
        }}
      />

      <div className="flex items-start gap-3 pt-5 pr-3 pb-3 pl-5 sm:pl-6">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-semibold text-brand">
            Elegir de Biblioteca
          </h2>
          <p className="mt-0.5 text-[13px] text-fg-secondary">{source.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="flex size-9 shrink-0 items-center justify-center rounded-md text-fg-secondary hover:bg-secondary hover:text-fg"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 px-5 pb-3.5 sm:px-6">
        <label className="flex h-9 min-w-0 flex-[1_1_240px] items-center gap-2 rounded-md border border-line bg-secondary px-3 focus-within:border-line-focus">
          <Search size={15} className="shrink-0 text-fg-muted" aria-hidden />
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="Buscar en tu Biblioteca"
            maxLength={LIBRARY_SEARCH_MAX}
            placeholder="Busca por prompt, texto alternativo o chat"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-muted"
          />
          {text && (
            <button
              type="button"
              aria-label="Borrar búsqueda"
              onClick={() => setText("")}
              className="flex shrink-0 text-fg-muted hover:text-fg"
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </label>
        <div
          role="group"
          aria-label="Origen"
          className="flex max-w-full overflow-x-auto rounded-md border border-line bg-secondary p-0.5"
        >
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`flex h-7.5 shrink-0 items-center rounded-sm px-3 font-display text-[13px] font-medium whitespace-nowrap transition-colors ${
                tab === value ? "bg-card text-brand shadow-md" : "text-fg-secondary hover:text-fg"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto border-t border-line px-5 pt-0.5 pb-5 sm:px-6"
      >
        {list.error && !items ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <p className="text-sm text-fg-secondary">
              No pudimos cargar tu Biblioteca. Tus imágenes siguen guardadas.
            </p>
            <button
              type="button"
              onClick={list.reload}
              className="text-xs font-semibold text-accent underline-offset-2 hover:underline"
            >
              Reintentar
            </button>
          </div>
        ) : !items ? (
          <div
            className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5 pt-3.5 sm:grid-cols-[repeat(auto-fill,minmax(108px,1fr))]"
            aria-busy="true"
            aria-label="Cargando"
          >
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="aspect-square animate-pulse rounded-md bg-lib-tile" />
            ))}
          </div>
        ) : items.length === 0 && !list.error ? (
          filtered ? (
            <p className="px-4 py-14 text-center text-sm text-fg-secondary">
              {/* Solo la pestaña filtra: no hay palabras que cambiar. Con la
                  respuesta en camino, lo vacío es de la pestaña anterior. */}
              {text.trim() === "" && tab !== "all" && !list.stale
                ? `Aún no tienes imágenes ${tab === "generated" ? "generadas con IA" : "subidas por ti"}.`
                : "Sin resultados. Prueba con otras palabras."}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-fg-muted">
                <ImageIcon size={22} aria-hidden />
              </span>
              <p className="font-display text-sm font-bold text-fg">
                Aún no tienes imágenes en tu Biblioteca
              </p>
              <p className="max-w-[300px] text-xs leading-relaxed text-fg-secondary">
                Aquí aparece cada imagen que generas o subes.
                {canUpload &&
                  ` Sube una desde tu equipo para usarla en ${multi ? "esta carpeta" : "esta publicación"}.`}
              </p>
            </div>
          )
        ) : (
          <>
            {/* La búsqueda o la pestaña falló después de la primera carga: lo
                de antes sigue a la vista, pero no es la respuesta (review del
                PR 14). */}
            {list.error && (
              <div
                role="alert"
                className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-secondary px-3 py-2 text-xs text-fg-secondary"
              >
                <span>No pudimos buscar en tu Biblioteca.</span>
                <button
                  type="button"
                  onClick={list.reload}
                  className="font-semibold text-accent underline-offset-2 hover:underline"
                >
                  Reintentar
                </button>
              </div>
            )}
            <div
              role={multi ? "group" : "radiogroup"}
              aria-labelledby={titleId}
              className={`grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5 pt-3.5 transition-opacity sm:grid-cols-[repeat(auto-fill,minmax(108px,1fr))] ${
                list.stale ? "opacity-60" : ""
              }`}
            >
              {items.map((asset) => {
                const added = multi?.already.has(asset.id) ?? false;
                const checked = selected.some((item) => item.id === asset.id);
                const name = assetName(asset);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    role={multi ? "checkbox" : "radio"}
                    aria-checked={checked || added}
                    aria-label={added ? `${name}, ya está en la carpeta` : name}
                    title={added ? `${name} (ya está en la carpeta)` : name}
                    disabled={added || (full && !checked)}
                    onClick={() => toggle(asset)}
                    // Con varias, dos clics son marcar y desmarcar.
                    onDoubleClick={
                      multi
                        ? undefined
                        : () => {
                            setMarked([asset]);
                            use(asset);
                          }
                    }
                    className={`relative flex aspect-square items-center justify-center rounded-md transition-[padding,background-color] duration-150 ease-out disabled:cursor-not-allowed ${
                      checked
                        ? "bg-tint-plum p-3.5 ring-2 ring-accent"
                        : added || full
                          ? "bg-lib-tile p-2 opacity-60"
                          : "bg-lib-tile p-2 hover:ring-1 hover:ring-accent"
                    }`}
                  >
                    <img
                      src={assetContentUrl(asset.id)}
                      alt=""
                      loading="lazy"
                      width={asset.width}
                      height={asset.height}
                      className="max-h-full max-w-full rounded-sm object-contain"
                    />
                    {checked && (
                      <span className="absolute top-1.5 left-1.5 flex size-5.5 items-center justify-center rounded-full bg-primary text-primary-fg">
                        <Check size={13} strokeWidth={3} aria-hidden />
                      </span>
                    )}
                    {added && (
                      <span
                        aria-hidden
                        className="absolute inset-x-1 bottom-1 truncate rounded-sm bg-card px-1 py-0.5 text-center text-[10px] font-semibold text-fg"
                      >
                        En la carpeta
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div ref={sentinel} aria-hidden className="h-px" />
            {list.loadingMore && (
              <div className="flex justify-center pt-4">
                <Loader2
                  size={18}
                  className="animate-spin text-fg-muted"
                  aria-label="Cargando más"
                />
              </div>
            )}
            {list.moreFailed && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={list.loadMore}
                  className="text-xs font-semibold text-accent underline-offset-2 hover:underline"
                >
                  No pudimos cargar más. Reintentar
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line bg-app px-5 py-3.5 sm:px-6">
        <div className="flex min-w-0 flex-[1_1_200px] items-center">
          {busy && !using ? (
            <span className="text-xs text-fg-muted">Espera a que termine la imagen en curso</span>
          ) : addError ? (
            <p role="alert" className="text-xs leading-snug text-error-fg">
              {addError}
            </p>
          ) : multi && only ? (
            <p className="text-[13px] text-fg-secondary" aria-live="polite">
              <span className="font-medium text-fg">
                {plural(selected.length, "elegida", "elegidas")}
              </span>
              {roomLeft === 0
                ? " · ya no caben más en la carpeta"
                : ` · ${roomLeft === 1 ? "cabe" : "caben"} ${String(roomLeft)} más`}
            </p>
          ) : multi?.room === 0 ? (
            <p className="text-xs leading-snug text-fg-secondary">
              La carpeta está llena. Quita algún archivo para agregar otro.
            </p>
          ) : only ? (
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-fg">{assetName(only)}</p>
              <p className="truncate text-xs text-fg-secondary">
                {`${String(only.width)} × ${String(only.height)} · ${ORIGIN_LABELS[only.origin]}`}
                {"note" in source && source.note ? ` · ${source.note}` : ""}
              </p>
            </div>
          ) : canUpload ? (
            <button
              type="button"
              onClick={uploadOwn}
              className="flex items-center gap-1.5 text-[13px] text-accent underline-offset-2 hover:underline"
            >
              <Upload size={14} aria-hidden />
              Subir desde tu equipo
            </button>
          ) : null}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9.5 rounded-md border border-line bg-card px-4 font-display text-[13px] font-semibold text-brand hover:bg-secondary"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => use()}
            disabled={!only || using || busy}
            className="flex h-9.5 items-center gap-1.5 rounded-md bg-primary px-4 font-display text-[13px] font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-secondary disabled:text-fg-muted"
          >
            {using && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {multi
              ? using
                ? "Agregando…"
                : selected.length > 1
                  ? `Agregar ${String(selected.length)} imágenes`
                  : "Agregar imagen"
              : using
                ? "Usando…"
                : ("action" in source && source.action) || "Usar esta imagen"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
