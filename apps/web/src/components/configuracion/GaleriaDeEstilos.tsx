import { Check, Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  IMAGE_STYLES,
  imageStyleDef,
  type BrandVoiceDto,
  type ImageStyle,
  type ImageStyleDef,
} from "@presencia/shared";
import { ApiError, apiFetch } from "../../lib/api.js";
import { forgetImagesConfig } from "../../lib/use-images-config.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import type { RutaDeVoz } from "../../lib/voz/ruta-de-voz.js";
import { showToast } from "../../stores/toast-store.js";
import { BottomSheet } from "../calendar/BottomSheet.js";
import { Modal } from "../ui/Modal.js";
import { NotaInfo, SkeletonDePagina } from "./primitivas.js";

// La galería de estilos de imagen (F10.6, diseño "Configuracion v2" de Claude
// Design). La usan Configuración › Estilo visual y, desde F12.7, la voz propia
// de una carpeta: el estilo vive en la voz (`brand_voices.image_style`, null =
// nunca eligió), así que cambia la ruta y nada más.
//
// El catálogo, los nombres y el texto que se le pide al generador son UNO
// solo en shared (IMAGE_STYLES), así que lo que dice esta galería es lo que la
// API compone. Ver el addendum de ADR-025.
//
// Los ejemplos son imágenes fijas (public/assets/estilos), generadas con el
// prompt real por scripts/image-bakeoff/estilos.ts: misma escena en cada
// estilo para que la galería compare estilos y no escenas.
//
// Se guarda al elegir, sin botón: un solo valor, y el toast dice en qué se
// van a generar las imágenes a partir de ahora.

const EJEMPLOS = [
  { escena: "comida", label: "Comida" },
  { escena: "persona", label: "Persona" },
  { escena: "producto", label: "Producto" },
] as const;

function srcDe(id: ImageStyle, escena: string): string {
  return `/assets/estilos/${id}-${escena}.webp`;
}

interface GaleriaDeEstilosProps {
  /** De qué voz es el estilo. */
  ruta: RutaDeVoz;
  /** Lo que se lee mientras nunca eligió uno. */
  notaSinElegir: ReactNode;
  /** Lo que dice el toast al guardar, con el nombre del estilo. */
  avisoAlGuardar: (nombre: string) => string;
  /** La insignia del elegido. */
  insignia: string;
  onElegido?: (id: ImageStyle) => void;
}

export function GaleriaDeEstilos({
  ruta,
  notaSinElegir,
  avisoAlGuardar,
  insignia,
  onElegido,
}: GaleriaDeEstilosProps) {
  const [guardado, setGuardado] = useState<ImageStyle | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<ImageStyle | null>(null);
  // Los PATCH salen en fila, uno detrás de otro: si dos viajaran a la vez,
  // el servidor podría aplicarlos al revés y quedarse con el que NO se ve.
  // `ultimo` distingue el más reciente (el único que avisa), y `confirmado`
  // es lo último que el servidor aceptó: a eso se regresa si algo falla, no
  // al valor anterior en pantalla, que pudo no haberse guardado nunca.
  const cola = useRef<Promise<void>>(Promise.resolve());
  const ultimo = useRef(0);
  const confirmado = useRef<ImageStyle | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    apiFetch<BrandVoiceDto>(ruta, { signal: abort.signal })
      .then((voz) => {
        confirmado.current = voz.imageStyle;
        setGuardado(voz.imageStyle);
      })
      .catch((e: unknown) => {
        if (abort.signal.aborted) return;
        setLoadError(e instanceof ApiError ? e.message : "No se pudo cargar el estilo.");
      });
    return () => abort.abort();
  }, [ruta]);

  if (loadError) return <p className="text-sm text-error-fg">{loadError}</p>;
  if (guardado === undefined) return <SkeletonDePagina />;

  // null = nunca eligió: se genera en Fotográfico natural, y la página lo dice.
  const actual = imageStyleDef(guardado).id;

  function elegir(estilo: ImageStyleDef) {
    const id = estilo.id;
    if (id === actual && guardado !== null) return;
    const turno = ++ultimo.current;
    setGuardado(id);
    cola.current = cola.current.then(async () => {
      try {
        await apiFetch<BrandVoiceDto>(ruta, {
          method: "PATCH",
          body: { imageStyle: id },
        });
        confirmado.current = id;
        onElegido?.(id);
        forgetImagesConfig();
        if (turno === ultimo.current) {
          showToast({
            title: avisoAlGuardar(estilo.name),
            tone: "success",
            durationMs: 2600,
          });
        }
      } catch (e) {
        if (turno !== ultimo.current) return;
        setGuardado(confirmado.current);
        showToast({
          title: "No se guardó el estilo",
          description:
            e instanceof ApiError ? e.message : "Revisa tu conexión e inténtalo de nuevo.",
        });
      }
    });
  }

  const abierto = detalle ? imageStyleDef(detalle) : null;

  return (
    <>
      {guardado === null && (
        <div className="max-w-155">
          <NotaInfo>{notaSinElegir}</NotaInfo>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label={insignia}
        className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:gap-5"
      >
        {IMAGE_STYLES.map((estilo) => (
          <TarjetaDeEstilo
            key={estilo.id}
            estilo={estilo}
            elegido={estilo.id === actual}
            insignia={insignia}
            onElegir={() => elegir(estilo)}
            onAbrir={() => setDetalle(estilo.id)}
          />
        ))}
      </div>

      {abierto && (
        <DetalleDeEstilo
          estilo={abierto}
          elegido={abierto.id === actual}
          insignia={insignia}
          onUsar={() => {
            elegir(abierto);
            setDetalle(null);
          }}
          onClose={() => setDetalle(null)}
        />
      )}
    </>
  );
}

function TarjetaDeEstilo({
  estilo,
  elegido,
  insignia,
  onElegir,
  onAbrir,
}: {
  estilo: ImageStyleDef;
  elegido: boolean;
  insignia: string;
  onElegir: () => void;
  onAbrir: () => void;
}) {
  const id = estilo.id;
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-lg border border-line bg-card transition-shadow duration-150 hover:shadow-md ${
        elegido ? "ring-2 ring-line-focus dark:ring-accent-cta" : ""
      }`}
    >
      <div className="relative aspect-4/5 w-full bg-tint-plum">
        <img
          src={srcDe(id, "base")}
          alt={`Ejemplo en estilo ${estilo.name}`}
          loading="lazy"
          className="size-full object-cover"
        />
        {elegido && <InsigniaElegido texto={insignia} className="absolute top-2.5 left-2.5" />}
        <button
          type="button"
          role="radio"
          aria-checked={elegido}
          aria-label={estilo.name}
          title="Elegir este estilo"
          onClick={onElegir}
          className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-card/90 shadow-sm"
        >
          <span
            aria-hidden
            className={`size-4.5 rounded-full bg-card transition-[border] duration-150 ${
              elegido ? "border-5 border-primary" : "border-2 border-fg-muted"
            }`}
          />
        </button>
        <button
          type="button"
          aria-label={`Ver ejemplos de ${estilo.name}`}
          title="Ver ejemplos"
          onClick={onAbrir}
          className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-md bg-card/90 text-brand shadow-sm"
        >
          <Maximize2 size={15} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
      {/* El texto también abre el detalle, como en el diseño; el botón de
          arriba es el camino con teclado, así que este no entra al tab. */}
      <div
        onClick={onAbrir}
        className="flex flex-1 cursor-pointer flex-col gap-1 px-3.5 pt-3 pb-3.5"
      >
        <p className="font-display text-base font-semibold text-fg">{estilo.name}</p>
        <p className="text-xs leading-normal text-pretty text-fg-secondary">{estilo.desc}</p>
        <p className="mt-1 text-xs leading-normal text-pretty text-fg-muted">
          <span className="font-semibold text-fg-secondary">Funciona bien para</span>{" "}
          {estilo.goodFor}
        </p>
      </div>
    </div>
  );
}

function InsigniaElegido({ texto, className = "" }: { texto: string; className?: string }) {
  return (
    <span
      className={`pointer-events-none inline-flex items-center gap-1 rounded-full bg-primary py-1 pr-2.5 pl-2 font-display text-[11px] font-semibold whitespace-nowrap text-primary-fg ${className}`}
    >
      <Check size={12} strokeWidth={2.4} aria-hidden />
      {texto}
    </span>
  );
}

function DetalleDeEstilo({
  estilo,
  elegido,
  insignia,
  onUsar,
  onClose,
}: {
  estilo: ImageStyleDef;
  elegido: boolean;
  insignia: string;
  onUsar: () => void;
  onClose: () => void;
}) {
  const esMovil = !useMediaQuery("(min-width: 768px)");
  const id = estilo.id;
  const tituloId = "estilo-detalle-titulo";

  const contenido = (
    <>
      <div className="flex items-start gap-3 border-b border-line px-5 pt-4.5 pb-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={tituloId} className="font-display text-lg font-bold text-fg">
              {estilo.name}
            </h2>
            {elegido && <InsigniaElegido texto={insignia} />}
          </div>
          <p className="mt-1 text-sm leading-normal text-fg-secondary">{estilo.desc}</p>
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-md text-fg-secondary hover:bg-secondary"
        >
          <X size={16} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {/* Móvil: tira con scroll horizontal y snap; escritorio: tres columnas. */}
        <div className="-mx-5 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
          {EJEMPLOS.map((ejemplo) => (
            <figure key={ejemplo.escena} className="w-[72%] shrink-0 snap-start md:w-auto">
              <div className="aspect-4/5 w-full overflow-hidden rounded-md bg-tint-plum">
                <img
                  src={srcDe(id, ejemplo.escena)}
                  alt={`${ejemplo.label} en estilo ${estilo.name}`}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>
              <figcaption className="mt-2 font-display text-sm font-medium text-fg-secondary">
                {ejemplo.label}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-4 text-sm leading-normal text-fg-secondary">
          <span className="font-semibold text-fg">Funciona bien para</span> {estilo.goodFor}
        </p>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-line bg-surface px-5 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-md border-[1.5px] border-line bg-card px-4 font-display text-sm font-semibold text-fg-secondary hover:bg-secondary"
        >
          Cerrar
        </button>
        <button
          type="button"
          onClick={onUsar}
          disabled={elegido}
          className="h-10 rounded-md bg-primary px-4.5 font-display text-sm font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-default disabled:opacity-50"
        >
          {elegido ? "Ya está elegido" : "Usar este estilo"}
        </button>
      </div>
    </>
  );

  if (esMovil) {
    return (
      <BottomSheet label={estilo.name} onClose={onClose}>
        <div className="flex min-h-0 flex-1 flex-col">{contenido}</div>
      </BottomSheet>
    );
  }
  return (
    <Modal
      onClose={onClose}
      labelledBy={tituloId}
      maxWidth="max-w-220"
      panelClassName="flex max-h-[90vh] flex-col overflow-hidden p-0"
    >
      {contenido}
    </Modal>
  );
}
