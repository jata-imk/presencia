import type { QuotaStatusDto } from "@presencia/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError } from "../api.js";
import { canRecord, startRecording, type Recording } from "./recorder.js";
import { transcribeVoice } from "./transcribe.js";
import { micProblemOf, type VoiceMark, type VoiceNote } from "./voice-note.js";

// Una nota de voz en la caja del chat: grabar, transcribir y entregar el texto
// (`onText`), que la pantalla manda como cualquier mensaje. Sin paso para
// revisar (decisión de Jose, 2026-12-27): mandar un audio es lo más rápido que
// hay. La grabación vive en memoria hasta que se transcribe o se descarta;
// salir de la pantalla la tira y suelta el micrófono.

/** Lo que el composer pinta y sus acciones. */
export interface VoiceControl {
  note: VoiceNote;
  /** Qué tan fuerte se oye ahora, de 0 a 1. */
  level: () => number;
  onStart: () => void;
  onSend: () => void;
  onRetry: () => void;
  onDiscard: () => void;
}

const FAILED = "No pudimos transcribir tu nota.";

export function useVoiceNote({
  onText,
  onQuota,
}: {
  onText: (text: string, mark: VoiceMark) => void;
  /** Sin cuota. La nota se queda, por si el creator la recupera. */
  onQuota: (quota: QuotaStatusDto) => void;
}): VoiceControl {
  const [note, setNote] = useState<VoiceNote>({ state: "idle" });
  const recording = useRef<Recording | null>(null);
  const audio = useRef<{ blob: Blob; seconds: number } | null>(null);
  const request = useRef<AbortController | null>(null);
  // Cada nota tiene su número: lo que llega tarde de una ya descartada (el
  // permiso, la transcripción) no toca a la que sigue.
  const turn = useRef(0);
  // Los de este render: la transcripción llega varios renders después.
  const latest = useRef({ onText, onQuota });
  latest.current = { onText, onQuota };

  const actions = useMemo(() => {
    function reset() {
      turn.current += 1;
      request.current?.abort();
      request.current = null;
      recording.current?.cancel();
      recording.current = null;
      audio.current = null;
    }

    async function start() {
      reset();
      const mine = turn.current;
      if (!canRecord()) {
        setNote({ state: "blocked", problem: "unsupported" });
        return;
      }
      setNote({ state: "asking" });
      try {
        const started = await startRecording((reason) => {
          if (turn.current !== mine) return;
          void started.finish().then(({ seconds }) => {
            if (turn.current === mine) setNote({ state: "stopped", reason, seconds });
          });
        });
        if (turn.current !== mine) {
          started.cancel();
          return;
        }
        recording.current = started;
        setNote({ state: "recording", startedAt: started.startedAt });
      } catch (error) {
        if (turn.current !== mine) return;
        setNote({ state: "blocked", problem: micProblemOf(error) });
      }
    }

    async function send() {
      const current = recording.current;
      if (!current) return;
      // Fuera ya: un segundo clic no manda dos.
      recording.current = null;
      const mine = turn.current;
      const { blob, seconds, heard } = await current.finish();
      if (turn.current !== mine) return;
      // Whisper inventa texto cuando no hay voz, y aquí nadie lo revisa antes
      // de mandarlo: una grabación muda no sale (ni se cobra).
      if (!heard) {
        setNote({ state: "silent" });
        return;
      }
      audio.current = { blob, seconds };
      await transcribe();
    }

    async function transcribe() {
      const recorded = audio.current;
      if (!recorded) return;
      const mine = turn.current;
      const controller = new AbortController();
      request.current = controller;
      setNote({ state: "transcribing", seconds: recorded.seconds });
      try {
        const { text, seconds } = await transcribeVoice(recorded.blob, controller.signal);
        if (turn.current !== mine) return;
        reset();
        setNote(text ? { state: "idle" } : { state: "silent" });
        if (text) latest.current.onText(text, { seconds });
      } catch (error) {
        if (turn.current !== mine) return;
        const rejected = error instanceof ApiError ? error : null;
        const quota = (rejected?.body as { quota?: QuotaStatusDto } | null | undefined)?.quota;
        if (rejected?.status === 402 && quota) {
          // Una nota larga puede no caber aunque quede cuota (como en
          // QuotaExhaustedContent).
          const usedUp = quota.state === "exhausted" || quota.publicationsRemaining === 0;
          setNote({
            state: "failed",
            message: usedUp
              ? "Usaste tu cuota de este mes."
              : "No te alcanza la cuota de este mes para esta nota.",
            canRetry: true,
          });
          latest.current.onQuota(quota);
          return;
        }
        // 400 y 413 hablan de la grabación misma: mandarla otra vez daría lo
        // mismo. Lo demás (la red, el proveedor) puede salir al reintentar.
        const final = rejected?.status === 400 || rejected?.status === 413;
        setNote({
          state: "failed",
          message: (final && rejected?.message) || FAILED,
          canRetry: !final,
        });
      }
    }

    return {
      level: () => recording.current?.level() ?? 0,
      onStart: () => void start(),
      onSend: () => void send(),
      onRetry: () => void transcribe(),
      onDiscard: () => {
        reset();
        setNote({ state: "idle" });
      },
      reset,
    };
  }, []);

  useEffect(() => actions.reset, [actions]);

  return useMemo(() => {
    const { level, onStart, onSend, onRetry, onDiscard } = actions;
    return { note, level, onStart, onSend, onRetry, onDiscard };
  }, [note, actions]);
}
