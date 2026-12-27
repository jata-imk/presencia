import { LoaderCircle, MicOff, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { MAX_VOICE_SECONDS } from "@presencia/shared";
import { formatMinSec } from "../../lib/format-duration.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import type { VoiceControl } from "../../lib/voice/use-voice-note.js";
import {
  LIMIT_NOTICE_SECONDS,
  type MicProblem,
  type StopReason,
} from "../../lib/voice/voice-note.js";

// Lo que ocupa la fila de abajo del composer mientras hay una nota de voz: el
// lugar del ＋ y del micrófono. El botón de enviar lo sigue poniendo el
// composer, en su sitio de siempre.

const PROBLEMS: Record<MicProblem, string> = {
  denied:
    "El micrófono está bloqueado. Actívalo en los permisos de este sitio, en tu navegador, y vuelve a intentar.",
  "no-mic": "No encontramos un micrófono. Conecta uno y vuelve a intentar.",
  "in-use": "No pudimos usar tu micrófono. Cierra la app que lo esté usando y vuelve a intentar.",
  unsupported: "Este navegador no puede grabar audio. Prueba con otro o escribe tu mensaje.",
};

const STOPPED: Record<StopReason, string> = {
  limit: `Llegaste a los ${String(MAX_VOICE_SECONDS / 60)} minutos`,
  interrupted: "Se cortó el micrófono",
};

export function VoiceBar({ voice }: { voice: VoiceControl }) {
  const { note } = voice;
  switch (note.state) {
    case "idle":
      return null;
    case "asking":
      return (
        <Bar onDiscard={voice.onDiscard}>
          <Status>Permite el micrófono en tu navegador…</Status>
        </Bar>
      );
    case "recording":
      return (
        <Bar onDiscard={voice.onDiscard}>
          <Status hidden>Grabando tu nota de voz</Status>
          <span
            className="size-2 shrink-0 animate-pulse rounded-full bg-error motion-reduce:animate-none"
            aria-hidden
          />
          <Elapsed startedAt={note.startedAt} />
          <LevelBars level={voice.level} />
        </Bar>
      );
    case "stopped":
      return (
        <Bar onDiscard={voice.onDiscard}>
          <Status>
            {STOPPED[note.reason]}
            {note.reason === "interrupted" && (
              <>
                {" · "}
                <Time>{formatMinSec(Math.floor(note.seconds))}</Time>
              </>
            )}
          </Status>
        </Bar>
      );
    case "transcribing":
      return (
        <Bar onDiscard={voice.onDiscard}>
          <LoaderCircle
            size={14}
            className="shrink-0 animate-spin text-fg-muted motion-reduce:animate-none"
            aria-hidden
          />
          <Status>
            Transcribiendo tu nota… <Time>{formatMinSec(Math.floor(note.seconds))}</Time>
          </Status>
        </Bar>
      );
    case "failed":
      return (
        <Bar>
          <Status error>{note.message}</Status>
          <span className="ml-auto flex shrink-0 items-center gap-1">
            <BarButton onClick={voice.onDiscard}>Descartar</BarButton>
            {note.canRetry ? (
              <BarButton primary onClick={voice.onRetry}>
                Reintentar
              </BarButton>
            ) : (
              <BarButton primary onClick={voice.onStart}>
                Grabar otra
              </BarButton>
            )}
          </span>
        </Bar>
      );
    case "silent":
      return (
        <Bar onDiscard={voice.onDiscard}>
          <Status error>No alcancé a oír nada. Revisa tu micrófono.</Status>
          <span className="ml-auto shrink-0">
            <BarButton primary onClick={voice.onStart}>
              Grabar otra
            </BarButton>
          </span>
        </Bar>
      );
    case "blocked":
      return (
        <Bar onDiscard={voice.onDiscard} discardLabel="Cerrar aviso">
          <MicOff size={14} strokeWidth={1.75} className="shrink-0 text-error" aria-hidden />
          <Status error>{PROBLEMS[note.problem]}</Status>
        </Bar>
      );
  }
}

function Bar({
  onDiscard,
  discardLabel = "Descartar nota de voz",
  children,
}: {
  onDiscard?: () => void;
  discardLabel?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`mr-1.5 flex min-h-[30px] min-w-0 flex-1 items-center gap-2 ${onDiscard ? "" : "pl-1"}`}
    >
      {onDiscard && (
        <button
          type="button"
          aria-label={discardLabel}
          onClick={onDiscard}
          className="flex size-[30px] shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary-hover hover:text-fg"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      )}
      {children}
    </div>
  );
}

/** Lo que pasa, también para un lector de pantalla. El tiempo que corre no va aquí: se leería cada segundo. */
function Status({
  hidden = false,
  error = false,
  children,
}: {
  hidden?: boolean;
  error?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      role="status"
      className={
        hidden
          ? "sr-only"
          : `min-w-0 text-[13px] leading-snug ${error ? "text-error-fg" : "text-fg"}`
      }
    >
      {children}
    </span>
  );
}

function Time({ children }: { children: ReactNode }) {
  return <span className="text-fg-muted tabular-nums">{children}</span>;
}

function BarButton({
  primary = false,
  onClick,
  children,
}: {
  primary?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-[30px] rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
        primary
          ? "bg-primary text-primary-fg"
          : "text-fg-secondary hover:bg-secondary-hover hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

/** El tiempo que lleva. Se cuenta aquí y no en la pantalla: re-pintaría la conversación cada segundo. */
function Elapsed({ startedAt }: { startedAt: number }) {
  const read = () => Math.max(0, Math.floor((performance.now() - startedAt) / 1000));
  const [seconds, setSeconds] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(read()), 250);
    return () => clearInterval(timer);
  }, [startedAt]);
  const ending = seconds >= LIMIT_NOTICE_SECONDS;
  return (
    <span
      className={`shrink-0 text-[13px] font-semibold tabular-nums ${ending ? "text-warning-fg" : "text-fg"}`}
    >
      {formatMinSec(seconds)}
      {ending && ` / ${formatMinSec(MAX_VOICE_SECONDS)}`}
    </span>
  );
}

const BARS = 48;
const BAR_MS = 100;

/** Lo que oye el micrófono, de derecha a izquierda. Quietas si se pidió menos movimiento. */
function LevelBars({ level }: { level: () => number }) {
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [levels, setLevels] = useState<number[]>(() => Array<number>(BARS).fill(0));
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setLevels((prev) => [...prev.slice(1), level()]), BAR_MS);
    return () => clearInterval(timer);
  }, [still, level]);
  return (
    <span
      aria-hidden
      className="flex h-5 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden"
    >
      {levels.map((value, i) => (
        <span
          key={i}
          className="w-[3px] shrink-0 rounded-full bg-fg-muted"
          style={{ height: `${String(Math.max(15, Math.round(value * 100)))}%` }}
        />
      ))}
    </span>
  );
}
