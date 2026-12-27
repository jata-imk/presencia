import {
  Check,
  CircleAlert,
  CircleCheck,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useId, useRef, useState, type RefObject } from "react";
import {
  DEFAULT_IMAGE_STYLE_ID,
  IMAGE_STYLES,
  assetContentUrl,
  imageStyleDef,
  repeatableGenerator,
  type ImageAspectRatio,
  type ImageGeneratorDto,
  type ImageStyle,
  type LibraryGenerationDto,
  type QuotaStatusDto,
} from "@presencia/shared";
import { AspectRatioPicker } from "../images/AspectRatioPicker.js";
import { OtherGeneratorButton } from "../images/OtherGenerator.js";
import { Modal } from "../ui/Modal.js";
import { ApiError } from "../../lib/api.js";
import { cuotaAgotadaDe } from "../../lib/cuota-agotada.js";
import {
  GENERATION_NOT_DONE_COPY,
  stageOf,
  type GenerationStage,
} from "../../lib/library/generation.js";
import { generateButtonLabel, useImagesConfig } from "../../lib/use-images-config.js";
import { useLibraryGenerationStore } from "../../stores/library-generation-store.js";
import { showToast } from "../../stores/toast-store.js";

// "Generar imagen" en Biblioteca (F12 PR10b; Claude Design "Presencia -
// Biblioteca", `BibliotecaApp.dc.html`). Una imagen sin card ni borrador que
// se guarda en Biblioteca. El lote vive en `library-generation-store`: el
// modal se puede cerrar a media generación y la imagen llega igual (la celda
// "Generando…" de la cuadrícula lo reabre).
//
// Sin cuota no es un estado de este modal: un 402 lo cierra y abre el modal
// de cuota del resto de la app (decisión de Jose, 2026-11-30).

/** Lo que el creator elige. `style: null` = el de su Voz de marca. */
export interface GenerateImageValues {
  description: string;
  aspectRatio: ImageAspectRatio;
  style: ImageStyle | null;
}

export const EMPTY_GENERATE_VALUES: GenerateImageValues = {
  description: "",
  aspectRatio: "1:1",
  style: null,
};

const DESCRIPTION_MAX = 2000;
/** Desde aquí se ve cuánto queda. */
const COUNT_FROM = 1800;
/** Lo mínimo que acepta la API (`generateLibraryImageBodySchema`). */
const DESCRIPTION_MIN = 3;

const ASPECT_CLASS: Record<ImageAspectRatio, string> = {
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "16:9": "aspect-video",
};

/**
 * La imagen lista llena su cuadro en su proporción: la horizontal manda en
 * ancho y las demás en alto (como `FittedImage` de la cuadrícula).
 */
const FILL: Record<ImageAspectRatio, string> = {
  "1:1": "aspect-square h-full",
  "4:5": "aspect-[4/5] h-full",
  "16:9": "aspect-video w-full",
};

const BUTTON =
  "flex h-11 items-center justify-center gap-2 rounded-md px-4 font-display text-sm font-semibold transition-colors sm:h-[38px]";
const PRIMARY = `${BUTTON} bg-primary text-primary-fg hover:bg-primary-hover`;
const SECONDARY = `${BUTTON} border border-line bg-card text-brand hover:bg-secondary`;
/**
 * "Con otro generador": sin borde y más chico, en su fila bajo "Generar"
 * (el mismo trato que en el bloque del chat).
 */
const GHOST =
  "flex h-10 items-center justify-center gap-1.5 rounded-md px-2 font-display text-xs font-semibold whitespace-nowrap text-fg-secondary transition-colors hover:bg-secondary hover:text-brand sm:h-8";
/** En móvil los dos botones del pie se reparten el ancho; el principal, más. */
const SECONDARY_SLOT = "flex-1 sm:flex-none";
const PRIMARY_SLOT = "flex-[1.7] sm:flex-none";

export function valuesFrom(dto: LibraryGenerationDto): GenerateImageValues {
  return { description: dto.description, aspectRatio: dto.aspectRatio, style: dto.style };
}

const NOTICES: Partial<
  Record<
    GenerationStage,
    { tone: string; iconTone: string; Icon: typeof CircleAlert; text: string }
  >
> = {
  failed: {
    tone: "bg-error-bg",
    iconTone: "text-error-fg",
    Icon: CircleAlert,
    text: GENERATION_NOT_DONE_COPY.failed,
  },
  blocked: {
    tone: "bg-warning-bg",
    iconTone: "text-warning-fg",
    Icon: ShieldAlert,
    text: GENERATION_NOT_DONE_COPY.blocked,
  },
};

/**
 * La vista, sin portal ni store: encabezado, cuerpo con scroll y pie. Las
 * historias la pintan en línea (en "Lado a lado" un portal no toma el tema).
 */
export function GenerateImagePanel({
  titleId,
  stage,
  values,
  onValues,
  defaultStyle,
  percent,
  generators = [],
  defaultGenerator = "",
  retryGenerator,
  busy = false,
  assetId,
  textareaRef,
  onGenerate,
  onAnother,
  onClose,
}: {
  titleId: string;
  stage: GenerationStage;
  values: GenerateImageValues;
  onValues: (values: GenerateImageValues) => void;
  /** El estilo de la Voz de marca. */
  defaultStyle: ImageStyle;
  /** Lo que cuesta, en % del mes; null mientras llega la configuración. */
  percent: number | null;
  /** Los generadores que hay (con dos o más se ofrece otro). */
  generators?: readonly ImageGeneratorDto[];
  /** El que usa "Generar". */
  defaultGenerator?: string;
  /** El generador de la que falló: "Reintentar" repite ese. Sin él, el predeterminado. */
  retryGenerator?: string | undefined;
  /** El pedido va en camino. */
  busy?: boolean;
  /** La imagen, en "lista". */
  assetId: string | null;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  /** "Generar" no dice cuál (va el predeterminado); "Reintentar" repite `retryGenerator`. */
  onGenerate: (generator?: string) => void;
  onAnother: () => void;
  onClose: () => void;
}) {
  const promptId = useId();
  const style = values.style ?? defaultStyle;
  const overridden = style !== defaultStyle;
  const locked = stage === "generating" || busy;
  const length = values.description.length;
  const ready = values.description.trim().length >= DESCRIPTION_MIN && !locked;
  const notice = NOTICES[stage];
  const styleName = imageStyleDef(style).name;

  return (
    <>
      <div className="flex shrink-0 items-start gap-3 py-3 pr-2 pl-4 sm:pt-5 sm:pr-4 sm:pb-4 sm:pl-6">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-semibold text-brand">
            Generar imagen
          </h2>
          <p className="mt-0.5 text-sm text-pretty text-fg-secondary">
            Se guarda en tu Biblioteca para usarla en cualquier publicación.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="flex size-11 shrink-0 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-secondary sm:size-9"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-1 pb-5 sm:px-6 sm:pb-6">
        {notice && (
          <div
            role="alert"
            className={`flex shrink-0 gap-2.5 rounded-md px-3.5 py-3 text-sm leading-normal ${notice.tone}`}
          >
            <notice.Icon size={16} aria-hidden className={`mt-0.5 shrink-0 ${notice.iconTone}`} />
            <span className="text-pretty text-fg">{notice.text}</span>
          </div>
        )}

        {stage === "done" ? (
          <>
            <div className="flex h-[440px] shrink-0 items-center justify-center rounded-xl bg-lib-tile p-4 sm:h-[380px]">
              {assetId && (
                <img
                  src={assetContentUrl(assetId)}
                  alt={values.description}
                  className={`max-h-full max-w-full rounded-md object-cover shadow-md ${FILL[values.aspectRatio]}`}
                />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm leading-relaxed text-pretty text-fg-secondary">
                {values.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[values.aspectRatio, styleName].map((pill) => (
                  <span
                    key={pill}
                    className="flex h-6 items-center rounded-full bg-tint-plum px-2.5 text-xs font-medium text-brand"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div
            // Mientras genera, el formulario se ve (es lo que se pidió) pero
            // no se toca.
            className={`flex flex-col gap-5 transition-opacity duration-250 ${
              locked ? "pointer-events-none opacity-55" : ""
            }`}
          >
            <div className="flex flex-col gap-2">
              <label htmlFor={promptId} className="font-display text-sm font-semibold text-brand">
                Describe la imagen que quieres
              </label>
              <textarea
                ref={textareaRef}
                id={promptId}
                value={values.description}
                onChange={(event) => onValues({ ...values, description: event.target.value })}
                readOnly={locked}
                maxLength={DESCRIPTION_MAX}
                placeholder="Una taza de café sobre una mesa de madera, con luz de la mañana"
                className="h-40 w-full resize-none rounded-md border border-line bg-secondary px-3.5 py-3 text-base leading-relaxed text-fg outline-none placeholder:text-fg-muted focus:border-accent sm:h-[136px]"
              />
              {length > COUNT_FROM && (
                <div
                  className={`self-end text-xs ${length >= DESCRIPTION_MAX ? "text-error-fg" : "text-fg-secondary"}`}
                >
                  {length.toLocaleString("es-MX")} / {DESCRIPTION_MAX.toLocaleString("es-MX")}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <span
                id={`${promptId}-ratio`}
                className="font-display text-sm font-semibold text-brand"
              >
                Proporción
              </span>
              <AspectRatioPicker
                value={values.aspectRatio}
                onChange={(aspectRatio) => onValues({ ...values, aspectRatio })}
                labelledBy={`${promptId}-ratio`}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span
                  id={`${promptId}-style`}
                  className="font-display text-sm font-semibold text-brand"
                >
                  Estilo
                </span>
                {overridden && (
                  <button
                    type="button"
                    onClick={() => onValues({ ...values, style: null })}
                    className="text-xs text-accent hover:underline"
                  >
                    Usar el de tu Voz de marca
                  </button>
                )}
              </div>
              <p className="text-sm text-fg-secondary">
                <span className="font-medium text-fg">{styleName}</span> ·{" "}
                {overridden ? "solo para esta imagen" : "de tu Voz de marca"}
              </p>
              <div
                role="radiogroup"
                aria-labelledby={`${promptId}-style`}
                className="mt-0.5 flex flex-wrap gap-2"
              >
                {IMAGE_STYLES.map((option) => {
                  const on = option.id === style;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() =>
                        onValues({
                          ...values,
                          // El de la voz no es una excepción: se guarda como "el de la voz".
                          style: option.id === defaultStyle ? null : option.id,
                        })
                      }
                      className={`flex h-10 items-center gap-1.5 rounded-full border px-3 font-display text-sm font-medium whitespace-nowrap transition-colors hover:border-accent sm:h-8 ${
                        on
                          ? "border-accent bg-tint-plum text-brand"
                          : "border-line bg-card text-fg-secondary"
                      }`}
                    >
                      {on && <Check size={13} aria-hidden />}
                      {option.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {stage === "generating" ? (
        <div
          aria-live="polite"
          className="flex shrink-0 items-center gap-4 border-t border-line bg-app px-4 pt-3 pb-4 sm:px-6 sm:py-4"
        >
          <div
            className={`flex h-20 shrink-0 items-center justify-center rounded-md border border-dashed border-accent bg-secondary sm:h-[104px] ${ASPECT_CLASS[values.aspectRatio]}`}
          >
            <Loader2 size={20} className="animate-spin text-accent" aria-hidden />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-sm leading-snug font-medium text-pretty text-fg">
              Generando tu imagen… suele tardar menos de un minuto.
            </p>
            <p className="text-xs leading-normal text-pretty text-fg-secondary">
              Puedes cerrar esta ventana: la imagen llega igual a tu Biblioteca.
            </p>
          </div>
        </div>
      ) : stage === "done" ? (
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-line px-4 pt-3 pb-4 sm:px-6 sm:py-4">
          <div className="flex gap-2">
            <button type="button" onClick={onAnother} className={`${SECONDARY} flex-1`}>
              <Sparkles size={15} aria-hidden />
              Generar otra
            </button>
            <button type="button" onClick={onClose} className={`${PRIMARY} flex-1`}>
              Cerrar
            </button>
          </div>
          <p className="flex items-center justify-center gap-1.5 text-xs text-fg-secondary">
            <CircleCheck size={14} aria-hidden className="text-success-fg" />
            Guardada en tu Biblioteca.
          </p>
        </div>
      ) : (
        <div className="flex shrink-0 flex-col gap-1 border-t border-line px-4 pt-3 pb-4 sm:px-6 sm:py-4">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={`${SECONDARY} ${SECONDARY_SLOT}`}>
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onGenerate(stage === "failed" ? retryGenerator : undefined)}
              disabled={!ready}
              aria-busy={busy}
              className={`${BUTTON} ${PRIMARY_SLOT} whitespace-nowrap ${
                ready
                  ? "bg-primary text-primary-fg hover:bg-primary-hover"
                  : "cursor-not-allowed bg-secondary text-fg-muted"
              }`}
            >
              {busy ? (
                <Loader2 size={15} className="animate-spin" aria-hidden />
              ) : stage === "failed" ? (
                <RefreshCw size={15} aria-hidden />
              ) : (
                <Sparkles size={15} aria-hidden />
              )}
              {stage === "failed" ? "Reintentar" : generateButtonLabel(percent)}
            </button>
          </div>
          {/* En su fila y discreto, como en el bloque del chat: en los 512 px
              del pie no caben los tres en una línea. */}
          {generators.length > 1 && (
            <div className="flex justify-center sm:justify-end">
              <OtherGeneratorButton
                generators={generators}
                current={(stage === "failed" ? retryGenerator : undefined) ?? defaultGenerator}
                disabled={!ready}
                onPick={onGenerate}
                className={`${GHOST} disabled:cursor-not-allowed disabled:opacity-50`}
                iconSize={14}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}

/**
 * El modal conectado: el lote del store, el precio y el estilo de la voz de
 * `/api/images/config`. Al abrirse a media generación (la celda, otra pestaña,
 * una recarga) muestra la que va.
 */
export function GenerateImageModal({
  onClose,
  onQuotaExhausted,
}: {
  onClose: () => void;
  /** 402: la página cierra este modal y abre el de cuota. */
  onQuotaExhausted: (quota: QuotaStatusDto) => void;
}) {
  const titleId = useId();
  const config = useImagesConfig();
  const current = useLibraryGenerationStore((s) => s.current);
  const start = useLibraryGenerationStore((s) => s.start);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const inFlight = current?.status === "generating" ? current : null;
  // El lote que este modal muestra. Uno que termina con el modal cerrado ya
  // lo anunció un toast: al reabrir se empieza de cero.
  const [shown, setShown] = useState<string | null>(inFlight?.batchId ?? null);
  const [values, setValues] = useState<GenerateImageValues>(
    inFlight ? valuesFrom(inFlight) : EMPTY_GENERATE_VALUES,
  );
  const [busy, setBusy] = useState(false);
  const stage = stageOf(current, shown);

  async function generate(generator?: string) {
    if (busy) return;
    setBusy(true);
    const description = values.description.trim();
    try {
      const dto = await start({
        description,
        aspectRatio: values.aspectRatio,
        ...(values.style ? { style: values.style } : {}),
        ...(generator ? { generator } : {}),
      });
      setShown(dto.batchId);
      // Ya iba otra (de otra pestaña): se muestra esa, con lo que pidió. Sin
      // estilo elegido, el que resolvió el servidor es el de la voz.
      const same =
        dto.description === description &&
        dto.aspectRatio === values.aspectRatio &&
        dto.style === (values.style ?? dto.style);
      if (!same) setValues(valuesFrom(dto));
    } catch (error) {
      const quota = cuotaAgotadaDe(error);
      if (quota) onQuotaExhausted(quota);
      else
        showToast({
          title:
            error instanceof ApiError
              ? error.message
              : "No pudimos pedir tu imagen. Inténtalo de nuevo.",
        });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      labelledBy={titleId}
      maxWidth="sm:max-w-[560px]"
      fullScreenOnMobile
      initialFocus={textarea}
      panelClassName="flex flex-col overflow-hidden p-0 sm:max-h-[calc(100dvh-2rem)]"
    >
      <GenerateImagePanel
        titleId={titleId}
        stage={stage}
        values={values}
        onValues={setValues}
        defaultStyle={config?.defaultStyle ?? DEFAULT_IMAGE_STYLE_ID}
        percent={config?.generatePercent ?? null}
        generators={config?.generators ?? []}
        defaultGenerator={config?.defaultGenerator ?? ""}
        retryGenerator={repeatableGenerator(
          current?.batchId === shown ? current.generator : undefined,
          config?.generators ?? [],
        )}
        busy={busy}
        assetId={stage === "done" ? (current?.assetId ?? null) : null}
        textareaRef={textarea}
        onGenerate={(generator) => void generate(generator)}
        onAnother={() => {
          setShown(null);
          setValues((prev) => ({ ...prev, description: "" }));
        }}
        onClose={onClose}
      />
    </Modal>
  );
}
