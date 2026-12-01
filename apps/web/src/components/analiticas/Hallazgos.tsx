import { useState, type ReactNode } from "react";
import {
  Activity,
  ArrowLeftRight,
  CalendarDays,
  CircleCheck,
  Info,
  MessageSquare,
  PenLine,
  Sparkles,
  Telescope,
  type LucideIcon,
} from "lucide-react";
import {
  STYLE_NOTES_MAX,
  type AnaliticasHallazgoDto,
  type AnaliticasHallazgosDto,
  type HallazgoFormatoDto,
  type HallazgoVozDto,
  type SocialNetwork,
} from "@presencia/shared";
import { baseDeHallazgo, fraseDeHallazgo } from "../../lib/analiticas/formato.js";
import { errorDeAgregar, type ResultadoDeAgregar } from "../../lib/voz/agregar-rasgo.js";
import { EncabezadoSeccion, VacioSeccion } from "./Seccion.js";

// "Hallazgos" (lore doc §3 y §5): hasta tres diferencias que aguantaron las
// pruebas del motor (`hallazgosDe`, reglas 14 y 15 del addendum F12 de
// ADR-022). Miran siempre 90 días, sin importar el periodo de arriba, y el
// subtítulo lo dice. Cada tarjeta lleva su red y su base, y una acción:
// - formato → "Crear en Chat": un chat nuevo con la idea escrita en la caja,
//   sin mandarla (el tema lo pone el creator);
// - día de la semana → "Ver en Ritmo", en esa red;
// - voz → lo que dice contra «Así escribes» (5d–5h de AnaliticasAjustes):
//   "Agregar a «Así escribes»" / "No" si lo propone, solo la confirmación si
//   ya lo dice, "Revisar mi voz" si lo contradice y "Ver mi voz" si está llena.
//   El estado lo da el servidor (`propuesta.voz`); aquí no se evalúa ninguna
//   regex.

const SIN_MUESTRA = "Con unas publicaciones más encontraremos patrones en tu contenido.";
const SIN_DIFERENCIA = "Todavía no hay una diferencia que se sostenga en tus últimos 90 días.";

/** Lo que el hallazgo de voz le pide a la pantalla. */
export interface AccionesDeVozProps {
  /** Suma el rasgo a «Así escribes» y anota la decisión. */
  onAgregarRasgo: (hallazgo: HallazgoVozDto) => Promise<ResultadoDeAgregar>;
  /** Anota el "No". Si falla, lanza: la tarjeta se queda y lo dice. */
  onDescartar: (hallazgo: HallazgoVozDto) => Promise<void>;
  /** «Así escribes» en Configuración. */
  onVerMiVoz: () => void;
}

export function Hallazgos({
  hallazgos,
  onCrearEnChat,
  onVerEnRitmo,
  ...voz
}: {
  hallazgos: AnaliticasHallazgosDto;
  onCrearEnChat: (hallazgo: HallazgoFormatoDto) => void;
  onVerEnRitmo: (red: SocialNetwork) => void;
} & AccionesDeVozProps) {
  // Un "No" la quita de la vista; el hueco lo llena el siguiente hallazgo al
  // recargar (el servidor ya no la manda).
  const [descartados, setDescartados] = useState<ReadonlySet<string>>(new Set());
  const visibles = hallazgos.hallazgos.filter(
    (h) => h.tipo !== "voz" || !descartados.has(h.propuesta.id),
  );

  return (
    <SeccionHallazgos>
      {visibles.length === 0 ? (
        <VacioSeccion
          icono={Telescope}
          texto={hallazgos.hayMuestra ? SIN_DIFERENCIA : SIN_MUESTRA}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3 @4xl:gap-4">
          {visibles.map((hallazgo) => (
            <li key={llaveDe(hallazgo)} className="flex">
              <Tarjeta
                hallazgo={hallazgo}
                onCrearEnChat={onCrearEnChat}
                onVerEnRitmo={onVerEnRitmo}
                voz={{
                  ...voz,
                  onDescartar: async (h) => {
                    await voz.onDescartar(h);
                    setDescartados((antes) => new Set(antes).add(h.propuesta.id));
                  },
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </SeccionHallazgos>
  );
}

/** El marco de la sección, también para su esqueleto y su error. */
export function SeccionHallazgos({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="hallazgos-titulo" className="flex flex-col gap-3.5">
      <EncabezadoSeccion
        id="hallazgos-titulo"
        titulo="Hallazgos"
        subtitulo="En tus últimos 90 días"
      />
      {children}
    </section>
  );
}

/** Uno por (tipo, red): el motor no repite la pareja. */
function llaveDe(hallazgo: AnaliticasHallazgoDto): string {
  return `${hallazgo.tipo}:${hallazgo.network}`;
}

const ICONOS: Record<AnaliticasHallazgoDto["tipo"], LucideIcon> = {
  formato: Sparkles,
  dia: CalendarDays,
  voz: PenLine,
};

const CTA =
  "inline-flex items-center justify-center gap-[7px] rounded-full px-4 py-2 font-display text-[13px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60";
const CTA_PRIMARIO = `${CTA} bg-accent-cta text-accent-cta-fg hover:bg-accent-cta-hover`;
const CTA_BORDE = `${CTA} border border-line-focus bg-card text-brand hover:bg-surface`;
const CTA_TEXTO = `${CTA} text-fg-secondary hover:text-fg`;

function Tarjeta({
  hallazgo,
  onCrearEnChat,
  onVerEnRitmo,
  voz,
}: {
  hallazgo: AnaliticasHallazgoDto;
  onCrearEnChat: (hallazgo: HallazgoFormatoDto) => void;
  onVerEnRitmo: (red: SocialNetwork) => void;
  voz: AccionesDeVozProps;
}) {
  const { antes, numero, despues } = fraseDeHallazgo(hallazgo);
  const Icono = ICONOS[hallazgo.tipo];
  return (
    <article className="flex w-full flex-col gap-3 rounded-xl border border-line bg-card p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-[30px] items-center justify-center rounded-lg bg-tint-plum">
          <Icono size={16} strokeWidth={1.5} className="text-fg-secondary" aria-hidden />
        </span>
        {hallazgo.tipo === "voz" && (
          <span className="ml-auto font-display text-[11px] font-semibold tracking-[0.08em] text-fg-muted uppercase">
            Voz de marca
          </span>
        )}
      </div>
      <p className="text-[15px] leading-[1.55] text-pretty text-fg">
        {antes}
        <strong className="font-display font-semibold text-brand">{numero}</strong>
        {despues}
      </p>
      <p className="mt-auto text-xs text-fg-muted">{baseDeHallazgo(hallazgo)}</p>
      <Accion
        hallazgo={hallazgo}
        onCrearEnChat={onCrearEnChat}
        onVerEnRitmo={onVerEnRitmo}
        voz={voz}
      />
    </article>
  );
}

function Accion({
  hallazgo,
  onCrearEnChat,
  onVerEnRitmo,
  voz,
}: {
  hallazgo: AnaliticasHallazgoDto;
  onCrearEnChat: (hallazgo: HallazgoFormatoDto) => void;
  onVerEnRitmo: (red: SocialNetwork) => void;
  voz: AccionesDeVozProps;
}) {
  switch (hallazgo.tipo) {
    case "formato":
      return (
        <button
          type="button"
          onClick={() => onCrearEnChat(hallazgo)}
          className={`${CTA_PRIMARIO} self-start`}
        >
          <MessageSquare size={14} strokeWidth={1.75} aria-hidden />
          Crear en Chat
        </button>
      );
    case "dia":
      return (
        <button
          type="button"
          onClick={() => onVerEnRitmo(hallazgo.network)}
          className={`${CTA_BORDE} self-start`}
        >
          <Activity size={14} strokeWidth={1.75} aria-hidden />
          Ver en Ritmo
        </button>
      );
    case "voz":
      return <AccionesDeVoz hallazgo={hallazgo} {...voz} />;
    default: {
      // Un tipo nuevo tiene que decidir su acción aquí, no caer en otro.
      const nuevo: never = hallazgo;
      return nuevo;
    }
  }
}

/** Lo que el hallazgo propone sumar a «Así escribes». */
function SeSuma({ rasgo }: { rasgo: string }) {
  return (
    <p className="text-xs leading-normal text-fg-secondary">
      Se suma a «Así escribes»: <strong className="font-semibold text-brand">{rasgo}</strong>
    </p>
  );
}

/** La caja de 5f–5h: lo que la voz de hoy ya dice de este rasgo. */
function Caja({
  icono: IconoCaja,
  tono,
  children,
}: {
  icono: LucideIcon;
  tono: "ok" | "neutro";
  children: ReactNode;
}) {
  return (
    <p className="flex items-start gap-2.25 rounded-lg border border-line-subtle bg-tint-plum px-3 py-2.5 text-[13px] leading-normal text-fg">
      <IconoCaja
        size={16}
        strokeWidth={tono === "ok" ? 1.75 : 1.5}
        className={`mt-px shrink-0 ${tono === "ok" ? "text-success-fg" : "text-fg-secondary"}`}
        aria-hidden
      />
      <span>{children}</span>
    </p>
  );
}

function AccionesDeVoz({
  hallazgo,
  onAgregarRasgo,
  onDescartar,
  onVerMiVoz,
}: { hallazgo: HallazgoVozDto } & AccionesDeVozProps) {
  const { propuesta } = hallazgo;
  // "Agregado" solo vive en esta visita: al volver, el servidor ya lo ve como
  // "Tu voz ya lo dice" (5f).
  const [agregado, setAgregado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function agregar() {
    setEnviando(true);
    setError(null);
    const resultado = await onAgregarRasgo(hallazgo);
    setEnviando(false);
    if (resultado === "ok") setAgregado(true);
    else setError(errorDeAgregar(resultado));
  }

  async function descartar() {
    setEnviando(true);
    setError(null);
    try {
      // Si sale bien, la sección la quita de la vista y este componente se va.
      await onDescartar(hallazgo);
    } catch {
      setError("No pudimos guardar tu respuesta.");
      setEnviando(false);
    }
  }

  const no = (
    <button
      type="button"
      onClick={() => void descartar()}
      disabled={enviando}
      className={CTA_TEXTO}
    >
      No
    </button>
  );
  const alerta = error && (
    <p role="alert" className="text-xs text-error-fg">
      {error}
    </p>
  );

  // 5e
  if (agregado) {
    return (
      <div className="flex items-center gap-2 py-1" role="status">
        <CircleCheck
          size={16}
          strokeWidth={1.75}
          className="shrink-0 text-success-fg"
          aria-hidden
        />
        <span className="font-display text-sm font-semibold text-brand">Agregado a tu voz</span>
        <button
          type="button"
          onClick={onVerMiVoz}
          className="ml-auto text-[13px] font-semibold text-fg-secondary underline underline-offset-3 hover:text-fg"
        >
          Ver mi voz
        </button>
      </div>
    );
  }

  switch (propuesta.voz.estado) {
    // 5d
    case "propone":
      return (
        <>
          <SeSuma rasgo={propuesta.rasgo} />
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void agregar()}
              disabled={enviando}
              className={CTA_PRIMARIO}
            >
              Agregar a «Así escribes»
            </button>
            {no}
          </div>
          {alerta}
        </>
      );
    // 5f: sin botones, ya está.
    case "ya_lo_dice":
      return (
        <Caja icono={CircleCheck} tono="ok">
          Tu voz ya lo dice:{" "}
          <strong className="font-semibold text-brand">«{propuesta.voz.rasgo}»</strong>
        </Caja>
      );
    // 5g: nunca "Agregar"; dos rasgos que se contradicen confunden al modelo.
    case "contradice":
      return (
        <>
          <Caja icono={ArrowLeftRight} tono="neutro">
            Tu voz dice{" "}
            <strong className="font-semibold text-brand">«{propuesta.voz.rasgo}»</strong>
          </Caja>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={onVerMiVoz} className={CTA_BORDE}>
              Revisar mi voz
            </button>
            {no}
          </div>
          {alerta}
        </>
      );
    // 5h
    case "lleno":
      return (
        <>
          <SeSuma rasgo={propuesta.rasgo} />
          <Caja icono={Info} tono="neutro">
            Tu voz ya tiene {STYLE_NOTES_MAX} rasgos. Quita uno para agregar este.
          </Caja>
          <button type="button" onClick={onVerMiVoz} className={`${CTA_BORDE} mt-0.5 self-start`}>
            Ver mi voz
          </button>
        </>
      );
  }
}

/** Las tres tarjetas mientras llegan, con su forma (3e del diseño). */
export function HallazgosSkeleton() {
  return (
    <SeccionHallazgos>
      <div
        className="grid animate-pulse grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3 @4xl:gap-4"
        aria-hidden
      >
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className={`flex-col gap-3.5 rounded-xl border border-line bg-card p-5 ${
              i === 0 ? "flex" : i === 1 ? "hidden @lg:flex" : "hidden @4xl:flex"
            }`}
          >
            <div className="size-[30px] rounded-lg bg-secondary" />
            <div className="h-[13px] w-full rounded-md bg-secondary" />
            <div className="h-[13px] w-[72%] rounded-md bg-secondary" />
            <div className="h-[11px] w-[148px] max-w-full rounded-md bg-secondary" />
            <div className="h-9 w-[142px] rounded-full bg-secondary" />
          </div>
        ))}
      </div>
    </SeccionHallazgos>
  );
}
