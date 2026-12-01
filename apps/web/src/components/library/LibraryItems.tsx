import { Check, Copy, Download, Loader2, Maximize2, Sparkles, Upload } from "lucide-react";
import { memo } from "react";
import { assetContentUrl, type ImageAspectRatio, type LibraryAssetDto } from "@presencia/shared";
import { Tooltip } from "../ui/Tooltip.js";
import { formatSize } from "../../lib/attachments/attachments.js";
import {
  ORIGIN_LABELS,
  STATUS_LABELS,
  assetName,
  chatLabel,
  copyablePrompt,
  displayCard,
  networkLabel,
  pickLabel,
  shortDate,
  statusKind,
  type CardMatch,
  type LibraryGroup,
  type LibraryStatusKind,
} from "../../lib/library/library.js";

// La cuadrícula y la lista de Biblioteca (F12, Claude Design "Presencia -
// Biblioteca" §01 y §02). Las dos pintan los mismos grupos de fecha; cambia
// la forma. Los anchos salen del contenedor (`@container` en la pantalla), no
// de la ventana: con el sidebar abierto o el drawer de programar, el espacio
// real es otro.
//
// Selección múltiple (PR 4): cada imagen tiene su casilla. Mientras hay
// alguna marcada, tocar una imagen la marca en vez de abrirla (lore doc §3).

export interface LibraryItemActions {
  onOpen: (asset: LibraryAssetDto) => void;
  onCopyPrompt: (asset: LibraryAssetDto) => void;
  onDownload: (asset: LibraryAssetDto) => void;
  onToggleSelect: (asset: LibraryAssetDto) => void;
}

/** Lo marcado. Un `Set` nuevo en cada cambio: así `memo` ve que cambió. */
export type LibrarySelection = ReadonlySet<string>;

interface ItemsProps extends LibraryItemActions {
  groups: LibraryGroup[];
  /**
   * Quedan páginas por pedir: el último grupo puede estar incompleto, así
   * que no dice cuántas tiene (diría las que hay cargadas, no las que son).
   */
  hasMore: boolean;
  /**
   * Los filtros de red y de estado que están puestos: una imagen que está en
   * varias cards se describe con la que los cumple.
   */
  match: CardMatch;
  timeZone: string;
  now: Date;
  selection: LibrarySelection;
}

const DOT: Record<LibraryStatusKind, string> = {
  draft: "bg-fg-muted",
  scheduled: "bg-info-fg",
  published: "bg-success",
};

const PILL: Record<LibraryStatusKind, string> = {
  draft: "bg-secondary text-fg-secondary",
  scheduled: "bg-info-bg text-info-fg",
  published: "bg-success-bg text-success-fg",
};

function statusOf(asset: LibraryAssetDto, match: CardMatch): LibraryStatusKind | null {
  const card = displayCard(asset, match);
  return card ? statusKind(card.status) : null;
}

function OriginIcon({ asset, size }: { asset: LibraryAssetDto; size: number }) {
  const Icon = asset.origin === "generated" ? Sparkles : Upload;
  return (
    <Icon
      size={size}
      strokeWidth={1.75}
      className="shrink-0 text-accent"
      role="img"
      aria-label={ORIGIN_LABELS[asset.origin]}
    />
  );
}

/**
 * La imagen completa, con su proporción real, dentro de un cuadro. La
 * horizontal manda en ancho y la vertical en alto; el cuadro tiene tamaño
 * definido (`absolute inset-*`), así que el `h-full` de la vertical sí tiene
 * contra qué medirse.
 */
function FittedImage({
  asset,
  alt,
  radius,
}: {
  asset: LibraryAssetDto;
  alt: string;
  radius: string;
}) {
  const landscape = asset.width >= asset.height;
  return (
    <img
      src={assetContentUrl(asset.id)}
      alt={alt}
      loading="lazy"
      decoding="async"
      width={asset.width}
      height={asset.height}
      style={{ aspectRatio: `${String(asset.width)} / ${String(asset.height)}` }}
      className={`${radius} object-cover ${landscape ? "h-auto w-full" : "h-full w-auto"}`}
    />
  );
}

const ACTION_CLASS =
  "flex size-7 items-center justify-center rounded-md bg-lib-action text-brand shadow-md transition-colors hover:bg-card";

/**
 * La casilla de selección. Redonda en la cuadrícula (24 px), cuadrada en la
 * lista (18 px). Marcada: fondo primario y palomita.
 */
function SelectBox({
  asset,
  selected,
  shape,
  className,
  onToggle,
}: {
  asset: LibraryAssetDto;
  selected: boolean;
  shape: "round" | "square";
  className: string;
  onToggle: (asset: LibraryAssetDto) => void;
}) {
  const box = shape === "round" ? "size-6 rounded-full" : "size-[18px] rounded-[5px]";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label={`Seleccionar ${assetName(asset)}`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle(asset);
      }}
      className={`flex items-center justify-center border transition-colors ${box} ${
        selected
          ? "border-primary bg-primary text-primary-fg"
          : "border-lib-select bg-lib-action text-transparent hover:border-accent"
      } ${className}`}
    >
      <Check size={shape === "round" ? 14 : 12} strokeWidth={3} aria-hidden />
    </button>
  );
}

function Tile({
  asset,
  match,
  selected,
  selecting,
  onOpen,
  onCopyPrompt,
  onDownload,
  onToggleSelect,
}: {
  asset: LibraryAssetDto;
  match: CardMatch;
  selected: boolean;
  /** Hay alguna marcada: todas muestran su casilla y tocar marca. */
  selecting: boolean;
} & LibraryItemActions) {
  const status = statusOf(asset, match);
  const name = assetName(asset);
  return (
    <li className="group flex min-w-0 flex-col gap-2">
      <div className="relative">
        <button
          type="button"
          onClick={() => (selecting ? onToggleSelect(asset) : onOpen(asset))}
          aria-label={
            selecting ? `${selected ? "Quitar" : "Seleccionar"} ${name}` : `Abrir ${name}`
          }
          className={`relative block aspect-square w-full rounded-lg transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus ${
            selected ? "bg-tint-plum ring-2 ring-accent" : "bg-lib-tile"
          }`}
        >
          <span
            className={`absolute flex items-center justify-center ${
              selected ? "inset-4 @lg:inset-[22px]" : "inset-2 @lg:inset-3"
            }`}
          >
            <FittedImage asset={asset} alt={asset.alt ?? ""} radius="rounded-[6px]" />
          </span>
        </button>
        {/* Sombra arriba para que los botones se lean sobre una imagen clara. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-lg bg-linear-to-b from-lib-shade to-transparent to-42% opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        />
        {/* Sin cursor (táctil) no hay hover: los botones se quedan sin
            recibir toques, para que un dedo en esa esquina abra la imagen y
            no descargue a ciegas. */}
        {/* Mientras se selecciona, las acciones de una sola imagen se apagan:
            tocar es marcar. */}
        <div
          className={`pointer-events-none absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity ${
            selecting
              ? ""
              : "group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100"
          }`}
        >
          <Tooltip label="Abrir">
            <button
              type="button"
              aria-label="Abrir"
              onClick={() => onOpen(asset)}
              className={ACTION_CLASS}
            >
              <Maximize2 size={14} aria-hidden />
            </button>
          </Tooltip>
          <Tooltip label="Descargar">
            <a
              // La API la sirve para guardar (Content-Disposition), igual que
              // en el visor: un `download` no sirve si redirige al bucket.
              href={`${assetContentUrl(asset.id)}?download=1`}
              aria-label="Descargar"
              onClick={() => onDownload(asset)}
              className={ACTION_CLASS}
            >
              <Download size={14} aria-hidden />
            </a>
          </Tooltip>
          {copyablePrompt(asset) && (
            <Tooltip label="Copiar prompt">
              <button
                type="button"
                aria-label="Copiar prompt"
                onClick={() => onCopyPrompt(asset)}
                className={ACTION_CLASS}
              >
                <Copy size={14} aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
        {/* La casilla: al pasar el cursor, en todas mientras hay selección, y
            siempre en pantallas sin cursor (sin hover no habría cómo empezar). */}
        <SelectBox
          asset={asset}
          selected={selected}
          shape="round"
          onToggle={onToggleSelect}
          className={`absolute top-2 left-2 shadow-md ${
            selecting
              ? ""
              : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          }`}
        />
        {asset.state === "chosen" && (
          <span className="pointer-events-none absolute bottom-2 left-2 flex h-[22px] items-center gap-1 rounded-full bg-lib-chosen px-2 font-display text-xs font-semibold text-lib-chosen-fg">
            <Check size={12} aria-hidden />
            Elegida
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <div className="truncate text-sm font-medium text-fg">{chatLabel(asset)}</div>
        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden text-xs whitespace-nowrap text-fg-secondary">
          <OriginIcon asset={asset} size={13} />
          <span>{networkLabel(asset, match)}</span>
          {status && (
            <>
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${DOT[status]}`} />
              <span className="truncate">{STATUS_LABELS[status]}</span>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

function GroupHeading({
  group,
  counted,
  extra = 0,
}: {
  group: LibraryGroup;
  counted: boolean;
  /** Celdas que no son imágenes todavía (la que se está generando). */
  extra?: number;
}) {
  return (
    <div className="mb-3.5 flex items-baseline gap-2">
      <h2 className="font-display text-[15px] font-semibold text-brand">{group.label}</h2>
      {counted && <span className="text-xs text-fg-muted">{group.items.length + extra}</span>}
    </div>
  );
}

/** La imagen que se está generando en Biblioteca (F12 PR10b): su celda. */
export interface PendingGeneration {
  aspectRatio: ImageAspectRatio;
  /** Reabre el modal en "Generando". */
  onOpen: () => void;
}

const PENDING_ASPECT: Record<ImageAspectRatio, string> = {
  "1:1": "aspect-square h-full",
  "4:5": "aspect-[4/5] h-full",
  "16:9": "aspect-video w-full",
};

/**
 * La celda "Generando…": el hueco con la proporción pedida, sin selección ni
 * acciones (todavía no hay imagen). Tocarla reabre el modal.
 */
function PendingTile({ pending }: { pending: PendingGeneration }) {
  return (
    <li className="flex min-w-0 flex-col gap-2">
      <button
        type="button"
        onClick={pending.onOpen}
        aria-label="Imagen generándose. Ver el progreso"
        className="relative block aspect-square w-full rounded-lg bg-lib-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus"
      >
        <span className="absolute inset-2 flex items-center justify-center @lg:inset-3">
          <span
            className={`flex max-h-full max-w-full items-center justify-center rounded-[6px] border border-dashed border-accent bg-secondary ${PENDING_ASPECT[pending.aspectRatio]}`}
          >
            <Loader2 size={20} className="animate-spin text-accent" aria-hidden />
          </span>
        </span>
      </button>
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <div className="truncate text-sm font-medium text-fg">Generando…</div>
        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden text-xs whitespace-nowrap text-fg-secondary">
          <Sparkles
            size={13}
            strokeWidth={1.75}
            className="shrink-0 text-accent"
            role="img"
            aria-label={ORIGIN_LABELS.generated}
          />
          <span>Sin card</span>
        </div>
      </div>
    </li>
  );
}

/** "Hoy" con la celda pendiente al frente; si no hay "Hoy", se crea. */
function withPending(groups: LibraryGroup[], pending: PendingGeneration | undefined) {
  if (!pending || groups[0]?.key === "today") return groups;
  return [{ key: "today", label: "Hoy", items: [] }, ...groups];
}

export const GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-4 @lg:grid-cols-[repeat(auto-fill,minmax(148px,1fr))] @lg:gap-x-4 @lg:gap-y-5";

// Memo en las dos vistas: el avance de una subida vuelve a pintar la pantalla
// varias veces por segundo, y sin esto arrastraría cientos de celdas.
export const LibraryGrid = memo(function LibraryGrid({
  groups,
  hasMore,
  match,
  selection,
  pending,
  ...actions
}: Omit<ItemsProps, "timeZone" | "now"> & {
  /** La que se está generando: va primera en "Hoy". Solo la cuadrícula la pinta. */
  pending?: PendingGeneration;
}) {
  const selecting = selection.size > 0;
  const shown = withPending(groups, pending);
  return (
    <>
      {shown.map((group, index) => (
        <section key={group.key} className="mb-8" aria-label={group.label}>
          <GroupHeading
            group={group}
            counted={!hasMore || index < shown.length - 1}
            extra={pending && index === 0 ? 1 : 0}
          />
          <ul className={GRID_CLASS}>
            {pending && index === 0 && <PendingTile pending={pending} />}
            {group.items.map((asset) => (
              <Tile
                key={asset.id}
                asset={asset}
                match={match}
                selected={selection.has(asset.id)}
                selecting={selecting}
                {...actions}
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
});

// Las columnas de la lista. En angosto solo miniatura y nombre; lo demás se
// resume en el segundo renglón del nombre.
// La casilla va encima de la fila (un botón no puede ir dentro de otro), en
// el hueco que le deja el padding izquierdo.
const LIST_PAD = "pr-4 pl-12";
const LIST_COLS =
  "grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3 @2xl:grid-cols-[40px_minmax(0,1.4fr)_minmax(0,1.2fr)_150px_84px_56px] @4xl:grid-cols-[40px_minmax(0,2fr)_minmax(0,1.6fr)_170px_90px_60px]";

function Row({
  asset,
  match,
  timeZone,
  now,
  selected,
  selecting,
  onOpen,
  onToggleSelect,
}: {
  asset: LibraryAssetDto;
  match: CardMatch;
  timeZone: string;
  now: Date;
  selected: boolean;
  selecting: boolean;
} & Pick<LibraryItemActions, "onOpen" | "onToggleSelect">) {
  const status = statusOf(asset, match);
  const card = displayCard(asset, match);
  const network = networkLabel(asset, match);
  const date = shortDate(asset.createdAt, timeZone, now);
  const wide = [ORIGIN_LABELS[asset.origin], pickLabel(asset)].filter(Boolean).join(" · ");
  const narrow = [chatLabel(asset), card ? network : null, date].filter(Boolean).join(" · ");
  return (
    <li className={`relative border-t border-line ${selected ? "bg-tint-plum" : ""}`}>
      <SelectBox
        asset={asset}
        selected={selected}
        shape="square"
        onToggle={onToggleSelect}
        className="absolute top-1/2 left-4 z-10 -translate-y-1/2"
      />
      <button
        type="button"
        onClick={() => (selecting ? onToggleSelect(asset) : onOpen(asset))}
        className={`${LIST_COLS} ${LIST_PAD} min-h-[60px] w-full py-2 text-left transition-colors focus-visible:outline-none ${
          selected ? "" : "hover:bg-secondary focus-visible:bg-secondary"
        }`}
      >
        <span className="relative block size-12 rounded-md bg-lib-tile @2xl:size-10">
          <span className="absolute inset-[3px] flex items-center justify-center">
            <FittedImage asset={asset} alt="" radius="rounded-sm" />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg">{assetName(asset)}</span>
          <span className="flex items-center gap-1.5 text-xs text-fg-secondary">
            <OriginIcon asset={asset} size={12} />
            <span className="truncate @2xl:hidden">{narrow}</span>
            <span className="hidden truncate @2xl:inline">{wide}</span>
          </span>
        </span>
        <span className="hidden truncate text-sm text-fg-secondary @2xl:block">
          {chatLabel(asset)}
        </span>
        <span className="hidden min-w-0 items-center gap-1.5 text-sm whitespace-nowrap text-fg-secondary @2xl:flex">
          <span>{network}</span>
          {status && (
            <span
              className={`flex h-5 items-center rounded-full px-[7px] text-xs font-medium ${PILL[status]}`}
            >
              {STATUS_LABELS[status]}
            </span>
          )}
        </span>
        <span className="hidden text-sm whitespace-nowrap text-fg-secondary @2xl:block">
          {date}
        </span>
        <span className="hidden text-right text-sm whitespace-nowrap text-fg-secondary @2xl:block">
          {formatSize(asset.sizeBytes)}
        </span>
      </button>
    </li>
  );
}

export const LibraryList = memo(function LibraryList({
  groups,
  hasMore,
  match,
  timeZone,
  now,
  selection,
  onOpen,
  onToggleSelect,
}: Omit<ItemsProps, "onCopyPrompt" | "onDownload">) {
  const selecting = selection.size > 0;
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card">
      <div
        aria-hidden
        className={`${LIST_COLS} ${LIST_PAD} hidden h-10 font-display text-xs font-semibold text-fg-secondary @2xl:grid`}
      >
        <span />
        <span>Nombre</span>
        <span>Chat</span>
        <span>Red</span>
        <span>Fecha</span>
        <span className="text-right">Peso</span>
      </div>
      {groups.map((group, index) => (
        <section key={group.key} aria-label={group.label}>
          {/* En angosto no hay fila de encabezados: el primer grupo va pegado
              al borde de la tabla y no lleva su propia línea. */}
          <h2
            className={`bg-surface px-4 pt-2.5 pb-2 font-display text-xs font-semibold text-fg-secondary ${
              index === 0 ? "@2xl:border-t @2xl:border-line" : "border-t border-line"
            }`}
          >
            {group.label}
            {(!hasMore || index < groups.length - 1) && ` · ${String(group.items.length)}`}
          </h2>
          <ul>
            {group.items.map((asset) => (
              <Row
                key={asset.id}
                asset={asset}
                match={match}
                timeZone={timeZone}
                now={now}
                selected={selection.has(asset.id)}
                selecting={selecting}
                onOpen={onOpen}
                onToggleSelect={onToggleSelect}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
});
