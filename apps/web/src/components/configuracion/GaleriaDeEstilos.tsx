import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  IMAGE_STYLES,
  imageStyleDef,
  type BrandVoiceDto,
  type ImageStyle,
  type ImageStyleDef,
  STYLES_WITH_FOOD_EXAMPLE,
} from "@presencia/shared";
import { ApiError, apiFetch } from "../../lib/api.js";
import { forgetImagesConfig } from "../../lib/use-images-config.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import type { RutaDeVoz } from "../../lib/voz/ruta-de-voz.js";
import { showToast } from "../../stores/toast-store.js";
import { BottomSheet } from "../calendar/BottomSheet.js";
import { Modal } from "../ui/Modal.js";
import { SkeletonDePagina } from "./primitivas.js";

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
  const archivo = escena === "comida" && !STYLES_WITH_FOOD_EXAMPLE.has(id) ? "base" : escena;
  return `/assets/estilos/${id}-${archivo}.webp`;
}

interface GaleriaDeEstilosProps {
  /** De qué voz es el estilo. */
  ruta: RutaDeVoz;
  /** Lo que dice el toast al guardar, con el nombre del estilo. */
  avisoAlGuardar: (nombre: string) => string;
  /** La insignia del elegido. */
  insignia: string;
  /** A la izquierda de las flechas, en la misma fila (el título de la página). */
  encabezado?: ReactNode;
  onElegido?: (id: ImageStyle) => void;
}

export function GaleriaDeEstilos({
  ruta,
  avisoAlGuardar,
  insignia,
  encabezado,
  onElegido,
}: GaleriaDeEstilosProps) {
  const [guardado, setGuardado] = useState<ImageStyle | null | undefined>(undefined);
  // El nombre del que tenía, si salió del catálogo: se avisa hasta que elija.
  const [retirado, setRetirado] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<ImageStyle | null>(null);
  // Los PATCH salen en fila, uno detrás de otro: si dos viajaran a la vez,
  // el servidor podría aplicarlos al revés y quedarse con el que NO se ve.
  // `ultimo` distingue el más reciente (el único que avisa), y `confirmado`
  // es lo último que el servidor aceptó: a eso se regresa si algo falla, no
  // al valor anterior en pantalla, que pudo no haberse guardado nunca.
  const cola = useRef<Promise<void>>(Promise.resolve());
  const ultimo = useRef(0);
  const confirmado = useRef<{ estilo: ImageStyle | null; retirado: string | null }>({
    estilo: null,
    retirado: null,
  });

  useEffect(() => {
    const abort = new AbortController();
    apiFetch<BrandVoiceDto>(ruta, { signal: abort.signal })
      .then((voz) => {
        confirmado.current = { estilo: voz.imageStyle, retirado: voz.retiredImageStyle };
        setGuardado(voz.imageStyle);
        setRetirado(voz.retiredImageStyle);
      })
      .catch((e: unknown) => {
        if (abort.signal.aborted) return;
        setLoadError(e instanceof ApiError ? e.message : "No se pudo cargar el estilo.");
      });
    return () => abort.abort();
  }, [ruta]);

  if (loadError) return <p className="text-sm text-error-fg">{loadError}</p>;
  if (guardado === undefined) return <SkeletonDePagina />;

  // null = nunca eligió: se genera en Fotográfico natural, y lleva la insignia.
  const actual = imageStyleDef(guardado).id;

  function elegir(estilo: ImageStyleDef) {
    const id = estilo.id;
    // Con el suyo retirado, elegir el reemplazo sí se guarda: es confirmarlo.
    if (id === actual && guardado !== null && !retirado) return;
    const turno = ++ultimo.current;
    setGuardado(id);
    // Al elegir y no al guardar: el aviso nombra al que está puesto, y ya no
    // sería el que lo reemplazó.
    setRetirado(null);
    cola.current = cola.current.then(async () => {
      try {
        await apiFetch<BrandVoiceDto>(ruta, {
          method: "PATCH",
          body: { imageStyle: id },
        });
        confirmado.current = { estilo: id, retirado: null };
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
        setGuardado(confirmado.current.estilo);
        setRetirado(confirmado.current.retirado);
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
      <TiraDeEstilos
        actual={actual}
        insignia={insignia}
        encabezado={encabezado}
        onElegir={elegir}
        onAbrir={(estilo) => setDetalle(estilo.id)}
      />
      {retirado && (
        <p className="mt-1 text-sm text-fg-secondary">
          Quitamos {retirado} del catálogo. Las imágenes nuevas salen en{" "}
          {imageStyleDef(actual).name}, el más parecido; elige otro si prefieres.
        </p>
      )}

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

/**
 * Los estilos en una línea (pulido post-F12.7; antes una cuadrícula de cuatro
 * columnas): una línea aguanta más estilos sin crecer hacia abajo. Tarjetas de
 * 180 px: caben cuatro en el ancho útil de Configuración. Se desliza, y las
 * flechas van arriba a la derecha, para no tapar ninguna tarjeta: avanzan de una
 * en una y dicen cuáles se ven ("2–5 de 7"). La tira siempre queda alineada a
 * una tarjeta, sin ninguna cortada a la izquierda. Abre con el elegido a la vista.
 */
function TiraDeEstilos({
  actual,
  insignia,
  encabezado,
  onElegir,
  onAbrir,
}: {
  actual: ImageStyle;
  insignia: string;
  encabezado: ReactNode;
  onElegir: (estilo: ImageStyleDef) => void;
  onAbrir: (estilo: ImageStyleDef) => void;
}) {
  const tira = useRef<HTMLDivElement>(null);

  // El elegido se trae a la vista con el scroll de la tira, no con
  // scrollIntoView, que también movería la página. Al abrir, lo más al centro
  // que se pueda sin cortar ninguna y sin animar, en cuanto la tira tenga ancho: en la voz de una carpeta puede
  // montarse dentro de una sección plegada.
  const colocada = useRef(false);
  useLayoutEffect(() => {
    const fila = tira.current;
    if (!fila) return;
    const tarjeta = () => fila.querySelector<HTMLElement>('[data-elegido="true"]');
    const colocar = () => {
      const el = tarjeta();
      if (colocada.current || fila.clientWidth === 0 || !el) return;
      colocada.current = true;
      fila.scrollLeft = alineadoA(fila, el);
    };
    if (colocada.current) {
      // Después, solo si quedó cortado: elegir desde el detalle, o una
      // elección que no se guardó y regresa a la de antes.
      const el = tarjeta();
      if (el) mostrar(fila, el, comoDeslizar());
      return;
    }
    colocar();
    const observador = new ResizeObserver(colocar);
    observador.observe(fila);
    return () => observador.disconnect();
  }, [actual]);

  // Cuáles se ven completas, de cuántas, y si hay más a cada lado. Las
  // flechas y el contador salen de la misma medida: no se contradicen.
  const [vista, setVista] = useState<Vista>({
    primera: 1,
    ultima: 1,
    total: 1,
    alInicio: true,
    alFinal: true,
  });
  useEffect(() => {
    const fila = tira.current;
    if (!fila) return;
    const medir = () => {
      const m = medidas(fila);
      if (!m) return;
      const nueva = vistaDe(fila, m);
      setVista((v) =>
        (Object.keys(nueva) as (keyof Vista)[]).every((k) => v[k] === nueva[k]) ? v : nueva,
      );
    };
    medir();
    fila.addEventListener("scroll", medir, { passive: true });
    const observador = new ResizeObserver(medir);
    observador.observe(fila);
    return () => {
      fila.removeEventListener("scroll", medir);
      observador.disconnect();
    };
    // Cuántos estilos hay: si cambia, el ancho de la fila no, y hay que medir.
  }, [IMAGE_STYLES.length]);

  /** Una tarjeta a la vez, desde la primera que se ve completa. */
  function avanzar(sentido: 1 | -1) {
    const fila = tira.current;
    const m = fila && medidas(fila);
    if (!fila || !m) return;
    const destino = Math.min(Math.max(vistaDe(fila, m).primera - 1 + sentido, 0), m.total - 1);
    fila.scrollTo({ left: destino * m.paso, behavior: comoDeslizar() });
  }

  return (
    <div>
      {/* Las flechas le quitan ancho al título, en su misma fila, alineadas
          con su última línea. */}
      <div className={`flex items-end gap-4 ${encabezado ? "mb-4" : "mb-3"}`}>
        <div className="min-w-0 flex-1">{encabezado}</div>
        {!(vista.alInicio && vista.alFinal) && (
          <div className="flex shrink-0 items-center gap-2">
            <span className="mr-1 text-sm font-medium text-fg-muted tabular-nums">
              {vista.primera === vista.ultima
                ? `${String(vista.primera)} de ${String(vista.total)}`
                : `${String(vista.primera)}–${String(vista.ultima)} de ${String(vista.total)}`}
            </span>
            <Flecha sentido="anteriores" disabled={vista.alInicio} onClick={() => avanzar(-1)} />
            <Flecha sentido="siguientes" disabled={vista.alFinal} onClick={() => avanzar(1)} />
          </div>
        )}
      </div>
      {/* El padding deja ver el anillo del elegido y la sombra, que el scroll
          recortaría; el margen negativo lo compensa. */}
      <div
        ref={tira}
        role="radiogroup"
        aria-label={insignia}
        // Con Tab se ve la tarjeta entera, no solo el botón que recibió el
        // foco. Sin animar, como el salto que da el navegador. Con el mouse
        // no: se movería a medio clic.
        onFocus={(event) => {
          if (!event.target.matches(":focus-visible")) return;
          const el = event.target.closest<HTMLElement>("[data-elegido]");
          if (el) mostrar(event.currentTarget, el, "auto");
        }}
        className={`-mx-1 flex scroll-px-1 [scrollbar-width:thin] gap-3 overflow-x-auto px-1 pt-1 pb-3 max-md:snap-x max-md:snap-mandatory`}
      >
        {IMAGE_STYLES.map((estilo) => (
          <TarjetaDeEstilo
            key={estilo.id}
            estilo={estilo}
            elegido={estilo.id === actual}
            insignia={insignia}
            onElegir={() => onElegir(estilo)}
            onAbrir={() => onAbrir(estilo)}
          />
        ))}
      </div>
    </div>
  );
}

interface Medidas {
  /** De una tarjeta a la siguiente, con el hueco. */
  paso: number;
  /** Cuántas caben completas, al menos una. */
  caben: number;
  total: number;
  /** El scroll máximo. */
  max: number;
  /** Hasta dónde llega lo visible, medido desde el borde de la tarjeta del scroll, con un hueco de más. */
  alcance: number;
}

function medidas(fila: HTMLElement): Medidas | null {
  const [primera, segunda] = fila.children;
  if (!(primera instanceof HTMLElement) || !(segunda instanceof HTMLElement)) return null;
  const paso = segunda.offsetLeft - primera.offsetLeft;
  const hueco = paso - primera.offsetWidth;
  // El ancho de la tira sin su padding (el que deja ver el anillo).
  const relleno = primera.offsetLeft - fila.offsetLeft;
  const util = fila.clientWidth - 2 * relleno;
  return {
    paso,
    caben: Math.max(1, Math.floor((util + hueco) / paso)),
    total: fila.children.length,
    max: fila.scrollWidth - fila.clientWidth,
    alcance: fila.clientWidth - relleno + hueco,
  };
}

interface Vista {
  /** La primera y la última que se ven completas, desde 1. */
  primera: number;
  ultima: number;
  total: number;
  alInicio: boolean;
  alFinal: boolean;
}

function vistaDe(fila: HTMLElement, m: Medidas): Vista {
  const x = fila.scrollLeft;
  const primera = Math.min(m.total, Math.ceil((x - 2) / m.paso) + 1);
  const ultima = Math.max(primera, Math.min(m.total, Math.floor((x + m.alcance + 2) / m.paso)));
  return { primera, ultima, total: m.total, alInicio: x <= 2, alFinal: x >= m.max - 2 };
}

/** El scroll que deja la tarjeta lo más al centro posible, alineado a una tarjeta. */
function alineadoA(fila: HTMLElement, el: HTMLElement): number {
  const m = medidas(fila);
  if (!m) return 0;
  const indice = [...fila.children].indexOf(el);
  const primera = indice - Math.floor((m.caben - 1) / 2);
  return Math.min(Math.max(primera, 0), Math.max(0, m.total - m.caben)) * m.paso;
}

/** La trae a la vista, solo si se ve cortada. */
function mostrar(fila: HTMLElement, el: HTMLElement, behavior: ScrollBehavior): void {
  const izquierda = el.offsetLeft - fila.offsetLeft;
  const cortada =
    izquierda < fila.scrollLeft || izquierda + el.offsetWidth > fila.scrollLeft + fila.clientWidth;
  if (cortada) fila.scrollTo({ left: alineadoA(fila, el), behavior });
}

function comoDeslizar(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Arriba a la derecha de la tira. En una orilla se apaga pero no se va (así no
 * se mueve la fila) y no suelta el foco: con `disabled`, el foco del teclado
 * caería al body justo al llegar al final.
 */
function Flecha({
  sentido,
  disabled,
  onClick,
}: {
  sentido: "anteriores" | "siguientes";
  disabled: boolean;
  onClick: () => void;
}) {
  const Icono = sentido === "anteriores" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={`Ver estilos ${sentido}`}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="flex size-10 items-center justify-center rounded-full border border-line bg-card text-fg transition-colors hover:bg-secondary aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-card"
    >
      <Icono size={20} strokeWidth={2} aria-hidden />
    </button>
  );
}

/**
 * Una tarjeta chica con solo el nombre sobre la imagen, en un degradado oscuro
 * en los dos temas (el del visor de imágenes): la descripción tapaba la imagen,
 * y está en el detalle. Toda la tarjeta abre el detalle; el círculo de la
 * esquina lo elige. Ver no elige: elegir cambia todas las imágenes que vienen.
 */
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
      data-elegido={elegido}
      className={`group relative aspect-4/5 w-45 shrink-0 snap-start overflow-hidden rounded-lg bg-tint-plum transition-shadow duration-150 hover:shadow-md ${
        elegido ? "ring-2 ring-line-focus dark:ring-accent-cta" : ""
      }`}
    >
      <img
        src={srcDe(id, "base")}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-viewer/85 via-viewer/35 to-transparent"
      />
      <button
        type="button"
        aria-label={`Ver ejemplos de ${estilo.name}`}
        title="Ver ejemplos"
        onClick={onAbrir}
        className="absolute inset-0 flex cursor-pointer flex-col justify-end p-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-on-viewer"
      >
        <span className="font-display text-sm font-semibold text-on-viewer">{estilo.name}</span>
      </button>
      {elegido && <InsigniaElegido texto={insignia} className="absolute top-2 left-2" />}
      <button
        type="button"
        role="radio"
        aria-checked={elegido}
        aria-label={estilo.name}
        title="Elegir este estilo"
        onClick={onElegir}
        className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-card/90 shadow-sm"
      >
        <span
          aria-hidden
          className={`size-4.5 rounded-full bg-card transition-[border] duration-150 ${
            elegido ? "border-5 border-primary" : "border-2 border-fg-muted"
          }`}
        />
      </button>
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
