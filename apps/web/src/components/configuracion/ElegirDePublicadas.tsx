import { CalendarCheck, Check, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import {
  BRAND_VOICE_EXAMPLE_MAX,
  MAX_CALENDAR_RANGE_DAYS,
  normalizeExpression,
  type BrandVoiceReferenceExample,
  type PublicationCardDto,
  type SocialNetwork,
} from "@presencia/shared";
import { fechaCorta } from "../../lib/analiticas/formato.js";
import { coverAssetId } from "../../lib/cards/card-image.js";
import { useTimezone } from "../../lib/calendar/use-timezone.js";
import { fetchCardsInRange } from "../../lib/cards-api.js";
import { textoDeEjemplo, type EjemploDePublicada } from "../../lib/voz/ejemplo-de-publicada.js";
import { Thumb } from "../cards/CompactCard.js";
import { NETWORK_META } from "../cards/NetworkLogos.js";
import { Modal } from "../ui/Modal.js";

// "Elegir de tus publicadas" (F12 PR13): una publicación ya publicada se
// vuelve ejemplo de voz. No tiene diseño propio: sale del modal "Elegir de
// Biblioteca" (`cards/LibraryPicker.tsx`, mismo encabezado, buscador y pie) con
// las filas de la vista previa del drawer (`schedule/DrawerPreview.tsx`),
// porque aquí se elige un texto, no una imagen.
//
// Solo los últimos 100 días (Jose, 2026-12-03): es una llamada al mismo
// listado del Calendario, que no deja pedir más de una vez. Casi nadie tiene
// publicadas en Presencia de antes, y el pie lo dice.

const VENTANA_MS = MAX_CALENDAR_RANGE_DAYS * 24 * 60 * 60 * 1000;
const TOPE = BRAND_VOICE_EXAMPLE_MAX.toLocaleString("es-MX");

interface Publicada {
  card: PublicationCardDto;
  ejemplo: EjemploDePublicada;
}

/** Cuándo salió: la misma fecha ordena la lista y se muestra en la fila. */
function cuando(card: PublicationCardDto): string {
  return card.publishedAt ?? card.scheduledAt ?? card.updatedAt;
}

/** La más reciente primero. Sin texto no hay ejemplo, así que no sale. */
export function publicadasParaElegir(cards: PublicationCardDto[]): Publicada[] {
  return cards
    .filter((card) => card.status === "published")
    .flatMap((card) => {
      const ejemplo = textoDeEjemplo(card.content);
      return ejemplo ? [{ card, ejemplo }] : [];
    })
    .sort((a, b) => Date.parse(cuando(b.card)) - Date.parse(cuando(a.card)));
}

function usePublicadas() {
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<{ items: Publicada[] | null; error: boolean }>({
    items: null,
    error: false,
  });

  useEffect(() => {
    const control = new AbortController();
    const hasta = new Date();
    const desde = new Date(hasta.getTime() - VENTANA_MS);
    fetchCardsInRange(desde, hasta, { status: ["published"] }, control.signal)
      .then((cards) => setEstado({ items: publicadasParaElegir(cards), error: false }))
      .catch(() => {
        if (!control.signal.aborted) setEstado({ items: null, error: true });
      });
    return () => control.abort();
  }, [intento]);

  return {
    ...estado,
    reintentar: () => {
      setEstado({ items: null, error: false });
      setIntento((n) => n + 1);
    },
  };
}

type Pestana = "todas" | SocialNetwork;

export function ElegirDePublicadas({
  numero,
  otroSourceCardId,
  otroTexto,
  onUsar,
  onClose,
}: {
  /** La ranura que se llena. */
  numero: 1 | 2;
  /** La publicada que ya es el otro ejemplo: sale apagada. */
  otroSourceCardId?: string;
  /**
   * El texto del otro ejemplo: una publicada con ese mismo texto también sale
   * apagada. Un concepto multi-red tiene una card por red con el mismo texto,
   * y el ejemplo viajaba doble en cada generación (review del PR 14).
   */
  otroTexto?: string;
  onUsar: (ejemplo: BrandVoiceReferenceExample) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const timeZone = useTimezone();
  const lista = usePublicadas();
  const [texto, setTexto] = useState("");
  const [pestana, setPestana] = useState<Pestana>("todas");
  const [elegida, setElegida] = useState<Publicada | null>(null);

  const redes = useMemo(
    () => [...new Set((lista.items ?? []).map(({ card }) => card.network))],
    [lista.items],
  );
  const visibles = useMemo(() => {
    const buscado = normalizeExpression(texto);
    return (lista.items ?? []).filter(
      ({ card, ejemplo }) =>
        (pestana === "todas" || card.network === pestana) &&
        (!buscado || normalizeExpression(ejemplo.text).includes(buscado)),
    );
  }, [lista.items, texto, pestana]);
  const filtrado = texto.trim() !== "" || pestana !== "todas";
  const otroNumero = numero === 1 ? 2 : 1;
  const textoDelOtro = otroTexto ? normalizeExpression(otroTexto) : null;
  const esElOtro = (publicada: Publicada) =>
    publicada.card.id === otroSourceCardId ||
    (textoDelOtro !== null && normalizeExpression(publicada.ejemplo.text) === textoDelOtro);

  function usar(publicada = elegida) {
    if (!publicada || esElOtro(publicada)) return;
    onUsar({ text: publicada.ejemplo.text, sourceCardId: publicada.card.id });
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      labelledBy={titleId}
      maxWidth="max-w-[640px]"
      fullScreenOnMobile
      // Alto fijo desde `sm` para que filtrar no haga saltar el modal. Con `!`
      // porque `fullScreenOnMobile` ya pone `sm:h-auto` y las dos compiten.
      panelClassName="flex flex-col overflow-hidden sm:h-[min(640px,88vh)]!"
    >
      <div className="flex items-start gap-3 pt-5 pr-3 pb-3 pl-5 sm:pl-6">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-semibold text-brand">
            Elegir de tus publicadas
          </h2>
          <p className="mt-0.5 text-[13px] text-fg-secondary">
            Para tu ejemplo {numero}. Usamos el texto, sin hashtags.
          </p>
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
        <label className="flex h-9 min-w-0 flex-[1_1_220px] items-center gap-2 rounded-md border border-line bg-secondary px-3 focus-within:border-line-focus">
          <Search size={15} className="shrink-0 text-fg-muted" aria-hidden />
          <input
            type="text"
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            aria-label="Buscar en tus publicadas"
            placeholder="Busca por el texto del post"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-muted"
          />
          {texto && (
            <button
              type="button"
              aria-label="Borrar búsqueda"
              onClick={() => setTexto("")}
              className="flex shrink-0 text-fg-muted hover:text-fg"
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </label>
        {/* Las pestañas solo si hay de dónde elegir: con una red, "Todas" e
            "Instagram" serían lo mismo. */}
        {redes.length > 1 && (
          <div
            role="group"
            aria-label="Red"
            // A 390 no caben cinco: se desliza, sin barra (la pestaña cortada
            // ya dice que hay más), como las otras tiras del repo.
            className="flex max-w-full [scrollbar-width:none] overflow-x-auto rounded-md border border-line bg-secondary p-0.5"
          >
            {(["todas", ...redes] as const).map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={pestana === valor}
                onClick={() => setPestana(valor)}
                className={`flex h-7.5 shrink-0 items-center rounded-sm px-3 font-display text-[13px] font-medium whitespace-nowrap transition-colors ${
                  pestana === valor
                    ? "bg-card text-brand shadow-md"
                    : "text-fg-secondary hover:text-fg"
                }`}
              >
                {valor === "todas" ? "Todas" : NETWORK_META[valor].label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-line px-5 pt-3.5 pb-5 sm:px-6">
        {lista.error ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <p className="text-sm text-fg-secondary">No pudimos cargar tus publicaciones.</p>
            <button
              type="button"
              onClick={lista.reintentar}
              className="text-xs font-semibold text-accent underline-offset-2 hover:underline"
            >
              Reintentar
            </button>
          </div>
        ) : !lista.items ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="h-17 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : visibles.length === 0 ? (
          filtrado ? (
            <p className="px-4 py-14 text-center text-sm text-fg-secondary">
              Sin resultados. Prueba con otras palabras.
            </p>
          ) : (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-fg-muted">
                <CalendarCheck size={22} aria-hidden />
              </span>
              <p className="font-display text-sm font-bold text-fg">
                Sin publicaciones en los últimos {MAX_CALENDAR_RANGE_DAYS} días
              </p>
              <p className="max-w-[300px] text-xs leading-relaxed text-fg-secondary">
                Lo que publiques desde Presencia aparece aquí. Mientras, pega un post tuyo con
                «Pegar texto».
              </p>
            </div>
          )
        ) : (
          // Botones con `aria-pressed`, no un radiogroup: ese pide moverse con
          // las flechas, y aquí se avanza con Tab (review del PR 14).
          <div role="group" aria-labelledby={titleId} className="flex flex-col gap-2">
            {visibles.map((publicada) => (
              <Fila
                key={publicada.card.id}
                publicada={publicada}
                fecha={fechaCorta(new Date(cuando(publicada.card)), timeZone)}
                marcada={publicada.card.id === elegida?.card.id}
                usadaEn={esElOtro(publicada) ? otroNumero : null}
                onElegir={() =>
                  setElegida(publicada.card.id === elegida?.card.id ? null : publicada)
                }
                onUsar={() => {
                  setElegida(publicada);
                  usar(publicada);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line bg-app px-5 py-3.5 sm:px-6">
        <p className="min-w-0 flex-[1_1_200px] text-xs text-fg-muted">
          Tus publicaciones de los últimos {MAX_CALENDAR_RANGE_DAYS} días
        </p>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9.5 rounded-md border border-line bg-card px-4 font-display text-[13px] font-semibold text-brand hover:bg-secondary"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => usar()}
            disabled={!elegida}
            className="flex h-9.5 items-center gap-1.5 rounded-md bg-primary px-4 font-display text-[13px] font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-secondary disabled:text-fg-muted"
          >
            Usar de ejemplo
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Fila({
  publicada: { card, ejemplo },
  fecha,
  marcada,
  usadaEn,
  onElegir,
  onUsar,
}: {
  publicada: Publicada;
  fecha: string;
  marcada: boolean;
  /** El número del otro ejemplo si ya es ese: no se puede elegir dos veces. */
  usadaEn: 1 | 2 | null;
  onElegir: () => void;
  onUsar: () => void;
}) {
  const { content } = card;
  const meta = NETWORK_META[card.network];
  return (
    <button
      type="button"
      aria-pressed={marcada}
      disabled={usadaEn !== null}
      onClick={onElegir}
      onDoubleClick={onUsar}
      className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        marcada
          ? "border-accent bg-tint-plum ring-1 ring-accent"
          : "border-line bg-card enabled:hover:border-accent"
      }`}
    >
      <Thumb
        kind={content.archetype}
        assetId={coverAssetId(content)}
        images={
          content.archetype !== "video_script" && content.slides ? content.assetIds.length : 0
        }
        generating={false}
        size={44}
      />
      <span className="min-w-0 flex-1">
        <span className="mb-1 flex items-center gap-1.5">
          <meta.Logo size={12} />
          <span className="truncate text-xs font-semibold" style={{ color: meta.color }}>
            {meta.label}
          </span>
          <span className="ml-auto shrink-0 text-[11px] text-fg-muted tabular-nums">{fecha}</span>
        </span>
        <span className="line-clamp-2 text-xs leading-normal text-fg-secondary">
          {ejemplo.text}
        </span>
        {usadaEn !== null ? (
          <span className="mt-1 block text-[11px] text-fg-muted">Ya es tu ejemplo {usadaEn}</span>
        ) : (
          ejemplo.recortado && (
            <span className="mt-1 block text-[11px] text-fg-muted">
              {/* El corte cae en un fin de oración antes del tope: "los
                  primeros 1,200" prometía más de lo que se guarda. */}
              Es largo: usaremos el inicio, hasta {TOPE} caracteres
            </span>
          )
        )}
      </span>
      <span
        aria-hidden
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${
          marcada ? "border-primary bg-primary text-primary-fg" : "border-line bg-card"
        }`}
      >
        {marcada && <Check size={12} strokeWidth={3} />}
      </span>
    </button>
  );
}
