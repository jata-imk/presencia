import {
  CircleAlert,
  Download,
  Gauge,
  Hourglass,
  ImageIcon,
  ImageOff,
  ImagePlus,
  Library,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  assetContentUrl,
  attachmentContentUrl,
  retryableGenerator,
  type ImageAspectRatio,
  type ImageReference,
} from "@presencia/shared";
import {
  imageBlockState,
  imagesClosing,
  initialValues,
  isEditableStage,
  isValidDescription,
  type ImageBlockOutcome,
  type ImageBlockStage,
  type ImageBlockValues,
  type ImageProposal,
} from "../../lib/chat-image/block.js";
import { useTimezone } from "../../lib/calendar/use-timezone.js";
import { GENERATION_NOT_DONE_COPY } from "../../lib/library/generation.js";
import { dayMonthLabel } from "../../lib/library/library.js";
import { generateButtonLabel, useImagesConfig } from "../../lib/use-images-config.js";
import { useChatImageStore } from "../../stores/chat-image-store.js";
import { AspectRatioPicker } from "../images/AspectRatioPicker.js";
import { OtherGeneratorButton } from "../images/OtherGenerator.js";
import { VersionStrip, type VersionStripItem } from "../images/VersionStrip.js";
import { ExpandableText } from "../ui/ExpandableText.js";
import { ImageViewer } from "../ui/ImageViewer.js";
import { Tooltip } from "../ui/Tooltip.js";

// La imagen que el asistente propone en el chat (F12 PR11a-2; Claude Design
// "Presencia - Chat", `rd-image.jsx`). Más ligera que una card: un borde, sin
// red ni estado de publicación ni panel. Nada se cobra sin clic: el precio va
// en el botón, y una propuesta nunca caduca (se genera días después).
//
// Cada estado se entiende quieto (sobrevive a recargar): el GET del chat y
// `image-batch` lo llenan en `chat-image-store`.

/** El ancho de la imagen en escritorio, por proporción (en móvil, todo el bloque). */
const FRAME: Record<ImageAspectRatio, string> = {
  "1:1": "aspect-square sm:w-[300px]",
  "4:5": "aspect-[4/5] sm:w-[272px]",
  "16:9": "aspect-video sm:w-[420px]",
};

const BUTTON =
  "flex items-center justify-center gap-2 rounded-md font-display text-sm font-semibold whitespace-nowrap transition-colors";
const PRIMARY = `${BUTTON} h-10 w-full px-4 sm:h-9 sm:w-auto`;
const GHOST = `${BUTTON} h-8 shrink-0 px-2 text-xs text-fg-secondary hover:bg-secondary hover:text-brand`;
/** "Reintentar" y "Con otro generador": el secundario, a lo ancho en móvil como "Generar". */
const SECONDARY = `${BUTTON} h-10 w-full border border-line bg-card px-4 text-brand hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto`;

export interface ImageProposalViewProps {
  stage: ImageBlockStage;
  values: ImageBlockValues;
  onValues: (values: ImageBlockValues) => void;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  /** El precio de una imagen; null mientras llega el config. */
  percent: number | null;
  /** Cuántos generadores hay (con 2 o más, "Con otro generador"); 1 mientras llega el config. */
  generatorCount: number;
  /** Para qué es mejor cada uno (índice = generador − 1). */
  generatorStrengths: (string | null)[];
  /** El POST va en vuelo. */
  busy: boolean;
  outcome: ImageBlockOutcome | null;
  /** "9 de nov" si la propuesta no es de hoy. */
  dateLabel: string | null;
  /** La imagen de la que parte (pulido post-F12.7), si alguna. */
  reference?: ImageReference;
  /** La imagen, cuando está lista. */
  assetId: string | null;
  /**
   * El generador de la que se muestra: "Reintentar" (la que falló) y «Otra
   * versión» (la elegida) repiten ese.
   */
  retryGenerator: number;
  /** "Generar" pide el 1; "Reintentar", `retryGenerator`; "Con otro generador", el elegido. */
  onGenerate: (generator: number) => void;
  /**
   * Post-F12 PR3: las versiones que salieron y siguen en Biblioteca (id = la
   * generación), de la más vieja a la más nueva.
   */
  versions: VersionStripItem[];
  /** La elegida (la que se ve en "lista"). */
  chosenId: string | undefined;
  /** Tocar una versión en la tira: la vuelve la elegida. */
  onChoose: (generationId: string) => void;
  /** «Otra versión» o «Con otro generador» con la imagen lista. */
  onNewVersion: (generator: number) => void;
}

/** La vista, sin store: las historias la pintan en cada estado. */
export function ImageProposalView({
  stage,
  values,
  onValues,
  editing,
  onEditing,
  percent,
  generatorCount,
  generatorStrengths,
  busy,
  outcome,
  dateLabel,
  reference,
  assetId,
  retryGenerator,
  onGenerate,
  versions,
  chosenId,
  onChoose,
  onNewVersion,
}: ImageProposalViewProps) {
  const [viewing, setViewing] = useState(false);
  const editable = isEditableStage(stage);
  // Sin cuota, o sin la imagen de la que partía: pedirla otra vez daría lo mismo.
  const stuck = outcome?.kind === "quota" || outcome?.kind === "gone";
  // La descripción de una edición es el cambio («quita el fondo»), no lo que se ve.
  const alt =
    reference?.use === "edit"
      ? `Tu imagen, con este cambio: ${values.description}`
      : values.description;
  const ready = isValidDescription(values.description) && !busy;

  const generateButton = (
    <button
      type="button"
      onClick={() => onGenerate(1)}
      disabled={!ready}
      aria-busy={busy}
      className={`${PRIMARY} ${
        ready
          ? "bg-primary text-primary-fg hover:bg-primary-hover"
          : "cursor-not-allowed bg-secondary text-fg-muted"
      }`}
    >
      {busy ? (
        <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden />
      ) : (
        <Sparkles size={15} aria-hidden />
      )}
      {generateButtonLabel(percent)}
    </button>
  );

  const controls = (
    // Mientras se edita, un clic aquí no le quita el foco al área de texto:
    // si se encogiera en el mousedown, "Generar" se movería antes del mouseup
    // y el clic caería fuera (el clic sí llega, y "Generar" cierra la edición).
    <div
      className="flex flex-col gap-1"
      onMouseDown={(event) => {
        if (editing) event.preventDefault();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <AspectRatioPicker
          size="sm"
          label="Proporción"
          value={values.aspectRatio}
          onChange={(aspectRatio) => onValues({ ...values, aspectRatio })}
          disabled={busy}
        />
        <span className="hidden flex-1 sm:block" />
        {!stuck && generateButton}
      </div>
      {/* En su fila y discreto, bajo "Generar": en los 460 px del bloque no
          caben la proporción y los dos botones en una línea. */}
      {!stuck && generatorCount > 1 && (
        <div className="flex justify-center sm:justify-end">
          <OtherGeneratorButton
            count={generatorCount}
            strengths={generatorStrengths}
            disabled={!ready}
            onPick={onGenerate}
            className={`${GHOST} disabled:cursor-not-allowed disabled:opacity-50`}
            iconSize={14}
          />
        </div>
      )}
    </div>
  );

  // Post-F12 PR3: la tira. En "lista", la elegida marcada y con dos o más
  // (con una no hay de qué elegir). En los demás estados (otra versión en
  // camino, falló o la rechazaron) desde una, sin marcar: es para volver a
  // una que sí salió.
  const strip = (
    <VersionStrip
      items={versions}
      selectedId={stage === "lista" ? chosenId : undefined}
      onPick={onChoose}
      disabled={busy || stage === "generando"}
      minItems={stage === "lista" ? 2 : 1}
    />
  );

  let body: ReactNode;
  if (stage === "generando") {
    body = (
      <>
        <div
          aria-busy="true"
          className={`flex w-full max-w-full flex-col items-center justify-center gap-2.5 rounded-[10px] border border-line bg-secondary text-sm text-fg-secondary ${FRAME[values.aspectRatio]}`}
        >
          <Loader2 size={18} className="text-accent motion-safe:animate-spin" aria-hidden />
          <span role="status">
            {versions.length > 0 ? "Generando otra versión…" : "Generando tu imagen…"}
          </span>
        </div>
        <Description text={values.description} />
        {strip}
      </>
    );
  } else if (stage === "lista" && assetId) {
    body = (
      <>
        <button
          type="button"
          aria-label="Abrir imagen"
          onClick={() => setViewing(true)}
          className={`relative block w-full max-w-full cursor-zoom-in overflow-hidden rounded-[10px] border border-line bg-secondary ${FRAME[values.aspectRatio]}`}
        >
          {/* Absoluta: el tamaño natural del archivo no empuja el ancho del
              bloque (lo manda el marco en su proporción). */}
          <img
            src={assetContentUrl(assetId)}
            alt={alt}
            className="absolute inset-0 size-full object-cover"
          />
        </button>
        {/* Por versión: elegir otra vuelve a empezar recortada. */}
        <ExpandableText
          key={assetId}
          text={values.description}
          lines={2}
          className="text-[13px] leading-normal text-fg-secondary"
        />
        <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
          <Link to={`/biblioteca?imagen=${encodeURIComponent(assetId)}`} className={GHOST}>
            <Library size={14} aria-hidden />
            Ver en Biblioteca
          </Link>
          <a href={`${assetContentUrl(assetId)}?download=1`} className={GHOST}>
            <Download size={14} aria-hidden />
            Descargar
          </a>
        </div>
        {strip}
        {/* Post-F12 PR3: otra imagen con la misma descripción. Cambiarla es
            pedírselo al asistente (otro bloque), así que aquí no se edita. */}
        {!stuck && (
          <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
            <Tooltip
              label={
                percent === null
                  ? "Otra imagen con la misma descripción"
                  : `Otra imagen con la misma descripción · ${percent.toLocaleString("es-MX", { maximumFractionDigits: 1 })}% de tu cuota`
              }
            >
              <button
                type="button"
                onClick={() => onNewVersion(retryGenerator)}
                disabled={busy}
                aria-busy={busy}
                className={`${GHOST} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {busy ? (
                  <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden />
                ) : (
                  <ImagePlus size={14} aria-hidden />
                )}
                Otra versión
              </button>
            </Tooltip>
            <OtherGeneratorButton
              count={generatorCount}
              strengths={generatorStrengths}
              current={retryGenerator}
              disabled={busy}
              onPick={onNewVersion}
              className={`${GHOST} disabled:cursor-not-allowed disabled:opacity-50`}
              iconSize={14}
            />
          </div>
        )}
        {viewing && (
          <ImageViewer items={[{ assetId, alt }]} onClose={() => setViewing(false)} downloadable />
        )}
      </>
    );
  } else if (stage === "fallo") {
    body = (
      <>
        <Description text={values.description} />
        <Notice kind="error">{GENERATION_NOT_DONE_COPY.failed}</Notice>
        {!stuck && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onGenerate(retryGenerator)}
              disabled={busy}
              aria-busy={busy}
              className={SECONDARY}
            >
              {busy ? (
                <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden />
              ) : (
                <RefreshCw size={15} aria-hidden />
              )}
              Reintentar
            </button>
            <OtherGeneratorButton
              count={generatorCount}
              strengths={generatorStrengths}
              current={retryGenerator}
              disabled={busy}
              onPick={onGenerate}
              className={SECONDARY}
              wrapperClassName="flex w-full sm:w-auto"
              iconSize={15}
            />
          </div>
        )}
        {strip}
      </>
    );
  } else {
    // Propuesta, rechazada y eliminada: se edita y se genera.
    body = (
      <>
        {stage === "rechazada" && (
          <Notice kind="blocked">{GENERATION_NOT_DONE_COPY.blocked}</Notice>
        )}
        {stage === "eliminada" && (
          <Notice kind="deleted">La eliminaste de tu Biblioteca. Puedes generarla otra vez.</Notice>
        )}
        <Description
          text={values.description}
          editable={editable && !busy}
          editing={editing}
          onEditing={onEditing}
          onChange={(description) => onValues({ ...values, description })}
        />
        {controls}
        {strip}
      </>
    );
  }

  return (
    <section
      aria-label="Imagen propuesta"
      // El chat lo busca para no tapar el texto que llega arriba (routes/chat.tsx).
      data-chat-image
      className="flex w-full max-w-[460px] flex-col gap-2.5 rounded-xl border border-line bg-card p-3"
    >
      <div className="flex items-center gap-1.5 font-display text-xs font-semibold text-fg-muted">
        <ImageIcon size={13} aria-hidden />
        Imagen
        <span className="flex-1" />
        {dateLabel && <span className="font-medium">Propuesta del {dateLabel}</span>}
        {(stage === "generando" || stage === "lista") && (
          <span className="font-medium">{values.aspectRatio}</span>
        )}
      </div>
      {reference && <ReferenceLine reference={reference} />}
      {body}
      {outcome?.kind === "quota" && (
        <Notice kind="quota">
          Te quedaste sin cuota este mes.{" "}
          <Link
            to="/configuracion/plan"
            className="font-semibold text-accent underline underline-offset-[3px]"
          >
            Ver plan
          </Link>
        </Notice>
      )}
      {outcome?.kind === "conflict" && <Notice kind="conflict">{outcome.message}</Notice>}
      {outcome?.kind === "gone" && <Notice kind="gone">{outcome.message}</Notice>}
    </section>
  );
}

/**
 * Pulido post-F12.7: de qué imagen parte, en todos los estados. Se ve antes de
 * generar, que es cuando todavía se puede notar que el asistente tomó otra. Si
 * el archivo ya no carga (se borró), queda el ícono.
 */
function ReferenceLine({ reference }: { reference: ImageReference }) {
  const src = reference.attachmentId
    ? attachmentContentUrl(reference.attachmentId)
    : assetContentUrl(reference.assetId!);
  const [broken, setBroken] = useState(false);
  return (
    <div className="flex items-center gap-2 text-[13px] leading-normal text-fg-secondary">
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-secondary">
        {broken ? (
          <ImageOff size={14} aria-hidden className="text-fg-muted" />
        ) : (
          <img
            src={src}
            alt=""
            className="size-full object-cover"
            onError={() => setBroken(true)}
          />
        )}
      </span>
      {reference.use === "edit" ? "A partir de tu imagen" : "Inspirada en tu imagen"}
    </div>
  );
}

const NOTICE_ICON = {
  error: { Icon: CircleAlert, tone: "text-error-fg" },
  blocked: { Icon: ShieldAlert, tone: "text-warning-fg" },
  quota: { Icon: Gauge, tone: "text-warning-fg" },
  conflict: { Icon: Hourglass, tone: "text-fg-secondary" },
  deleted: { Icon: Trash2, tone: "text-fg-secondary" },
  gone: { Icon: ImageOff, tone: "text-fg-secondary" },
} as const;

function Notice({ kind, children }: { kind: keyof typeof NOTICE_ICON; children: ReactNode }) {
  const { Icon, tone } = NOTICE_ICON[kind];
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className="flex items-start gap-2 text-[13px] leading-normal text-fg-secondary"
    >
      <Icon size={14} aria-hidden className={`mt-0.5 shrink-0 ${tone}`} />
      <span className="flex-1 text-pretty">{children}</span>
    </div>
  );
}

/**
 * La descripción. Editable: un botón con lápiz que se vuelve área de texto
 * (Esc deshace lo de esta edición; salir del campo la conserva).
 */
function Description({
  text,
  editable = false,
  editing = false,
  onEditing,
  onChange,
}: {
  text: string;
  editable?: boolean;
  editing?: boolean;
  onEditing?: (editing: boolean) => void;
  onChange?: (text: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const before = useRef(text);

  useEffect(() => {
    const area = ref.current;
    if (!editing || !area) return;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }, [editing]);

  // El área crece con el texto: una descripción no se lee con scroll.
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight}px`;
  }, [text, editing]);

  if (editable && editing) {
    return (
      <textarea
        ref={ref}
        aria-label="Descripción de la imagen"
        value={text}
        maxLength={2000}
        rows={2}
        onChange={(event) => onChange?.(event.target.value)}
        onBlur={() => onEditing?.(false)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          onChange?.(before.current);
          onEditing?.(false);
        }}
        className="w-full resize-none overflow-hidden rounded-[9px] border border-accent bg-card px-2.5 py-2 text-sm leading-[1.55] text-fg ring-3 ring-accent/20 outline-none"
      />
    );
  }
  if (editable) {
    return (
      <button
        type="button"
        title="Toca para editar"
        aria-label={`Editar la descripción: ${text}`}
        onClick={() => {
          before.current = text;
          onEditing?.(true);
        }}
        className="cursor-text text-left text-sm leading-[1.55] text-pretty text-fg"
      >
        {text}
        <Pencil size={12} aria-hidden className="ml-1.5 inline align-[-1px] text-fg-muted" />
      </button>
    );
  }
  return <p className="text-sm leading-[1.55] text-pretty text-fg">{text}</p>;
}

/** El bloque conectado: la propuesta del part y cómo va en `chat-image-store`. */
export function ImageProposalBlock({
  chatId,
  proposal,
}: {
  chatId: string;
  proposal: ImageProposal;
}) {
  const key = proposal.proposalId;
  const batches = useChatImageStore((s) => s.byBatch[key]);
  const outcome = useChatImageStore((s) => s.outcome[key]) ?? null;
  const busy = useChatImageStore((s) => s.sending[key] === true);
  const generate = useChatImageStore((s) => s.generate);
  const choose = useChatImageStore((s) => s.choose);
  // Post-F12 PR3: lo que pinta el bloque sale de todas las generaciones de
  // la propuesta: la elegida o el último intento (lo último que pasó manda).
  const directa = proposal.directa === true;
  const state = useMemo(
    () => imageBlockState(batches ? Object.values(batches) : [], directa),
    [batches, directa],
  );
  const generation = state.shown;
  const config = useImagesConfig(chatId);
  const timeZone = useTimezone();

  const [values, setValues] = useState(() => initialValues(proposal, generation));
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(editing);
  editingRef.current = editing;
  // Cuando llega otra generación (el GET después de montar, un reintento),
  // el bloque muestra lo que se pidió en ella. Solo con un lote nuevo (un
  // aviso del mismo lote no cambia nada). Si llega a media edición, la
  // generación arrancó en otro lado (otra pestaña, Telegram, "genera la de
  // arriba"): el editor se cierra, porque lo escrito ya no es lo que se
  // pidió. Antes se saltaba el lote, `editing` quedaba pegado y "Reintentar"
  // mandaba texto que nadie pidió (review del PR 14 y de #247).
  const batchId = generation?.batchId;
  useEffect(() => {
    if (!batchId) return;
    if (editingRef.current) setEditing(false);
    setValues(initialValues(proposal, generation));
  }, [batchId]);
  const stage = state.stage;
  const versions = useMemo(
    () =>
      state.versions.map((version, index) => ({
        id: version.id,
        assetId: version.assetId!,
        label: `Versión ${String(index + 1)}`,
      })),
    [state.versions],
  );

  const dateLabel = useMemo(
    () => dayMonthLabel(proposal.proposedAt, timeZone, new Date()),
    [proposal.proposedAt, timeZone],
  );

  return (
    <ImageProposalView
      stage={stage}
      values={values}
      onValues={setValues}
      editing={editing}
      onEditing={setEditing}
      percent={config?.generatePercent ?? null}
      generatorCount={config?.generatorCount ?? 1}
      generatorStrengths={config?.generatorStrengths ?? []}
      busy={busy}
      outcome={outcome}
      dateLabel={dateLabel}
      reference={proposal.reference}
      assetId={generation?.assetId ?? null}
      retryGenerator={retryableGenerator(generation?.generator, config?.generatorCount ?? 1)}
      onGenerate={(generator) => {
        setEditing(false);
        void generate(
          chatId,
          key,
          { description: values.description.trim(), aspectRatio: values.aspectRatio },
          generator,
          false,
          proposal.reference !== undefined,
        );
      }}
      versions={versions}
      chosenId={state.chosen?.id}
      onChoose={(generationId) => {
        const version = state.versions.find((v) => v.id === generationId);
        if (version) void choose(chatId, version);
      }}
      onNewVersion={(generator) => {
        // La elegida, tal cual: en "lista" no se edita.
        const chosen = state.chosen;
        if (!chosen) return;
        void generate(
          chatId,
          key,
          { description: chosen.description, aspectRatio: chosen.aspectRatio },
          generator,
          true,
          proposal.reference !== undefined,
        );
      }}
    />
  );
}

/**
 * La línea al pie de las imágenes de una respuesta: avisa que ya quedaron y que
 * se les puede pedir un cambio (`imagesClosing`). Sale del store, como los
 * bloques: al recargar, el GET del chat la vuelve a poner.
 */
export function ImagesClosing({ proposals }: { proposals: readonly ImageProposal[] }) {
  const closing = useChatImageStore((s) =>
    imagesClosing(
      proposals.map(
        (proposal) =>
          imageBlockState(
            Object.values(s.byBatch[proposal.proposalId] ?? {}),
            proposal.directa === true,
          ).stage,
      ),
    ),
  );
  if (!closing) return null;
  return (
    <p role="status" className="text-[15px] leading-[1.68] text-pretty text-fg">
      {closing}
    </p>
  );
}
