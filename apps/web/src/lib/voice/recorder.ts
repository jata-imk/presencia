import { pickMimeType, RECORDING_LIMIT_SECONDS, type StopReason } from "./voice-note.js";

// El micrófono y MediaRecorder, detrás de una interfaz chica. Todo lo que se
// prende aquí (micrófono, medidor, pantalla despierta) se apaga en `release`:
// un micrófono olvidado deja el punto rojo del navegador encendido.

/** ~3.6 MB por 10 minutos: de sobra para voz, y sube rápido con datos. */
const BITS_PER_SECOND = 48_000;
const METER_MS = 100;
/** Menos que esto en toda la grabación es un micrófono silenciado, no alguien hablando bajito. */
const SILENCE_PEAK = 0.003;
/** Con menos muestras no se puede decir que hubo silencio. */
const MIN_SAMPLES = 5;
/** Más corta es un doble clic, no una nota. */
const MIN_SECONDS = 0.5;

export interface RecordedAudio {
  blob: Blob;
  seconds: number;
  /** false: el micrófono no recibió nada (silenciado, o un clic doble). */
  heard: boolean;
}

export interface Recording {
  startedAt: number;
  /** Qué tan fuerte se oye ahora, de 0 a 1. */
  level: () => number;
  /** Termina de grabar y suelta el micrófono. Se puede llamar aunque ya se haya detenido. */
  finish: () => Promise<RecordedAudio>;
  cancel: () => void;
}

export function canRecord(): boolean {
  // Sin https (el dev server por la IP de la red) `mediaDevices` no existe.
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof (navigator.mediaDevices as MediaDevices | undefined)?.getUserMedia === "function"
  );
}

/**
 * Pide el micrófono y empieza a grabar. Lanza el error de `getUserMedia` si no
 * se puede (micProblemOf). `onStopped`: se detuvo sin que nadie la mandara (el
 * tope, una llamada, un micrófono desconectado); lo grabado está en `finish`.
 */
export async function startRecording(onStopped: (reason: StopReason) => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type));
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: BITS_PER_SECOND });
  } catch (error) {
    for (const track of stream.getTracks()) track.stop();
    throw error;
  }
  const meter = startMeter(stream);
  const wakeLock = keepScreenOn();

  const chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => chunks.push(event.data));
  const startedAt = performance.now();
  let endedAt: number | null = null;
  let released = false;
  // Quién la detuvo: `wanted` si fue `finish` o `cancel`; si no, este motivo.
  let wanted = false;
  let reason: StopReason = "interrupted";

  const ended = new Promise<void>((resolve) => {
    recorder.addEventListener(
      "stop",
      () => {
        endedAt ??= performance.now();
        release();
        resolve();
        if (!wanted) onStopped(reason);
      },
      { once: true },
    );
  });
  function release() {
    if (released) return;
    released = true;
    clearTimeout(limit);
    for (const track of stream.getTracks()) track.stop();
    meter.stop();
    wakeLock.release();
  }
  function stop() {
    if (recorder.state === "inactive") return;
    endedAt = performance.now();
    recorder.stop();
  }

  const limit = setTimeout(() => {
    reason = "limit";
    stop();
  }, RECORDING_LIMIT_SECONDS * 1000);
  // Una llamada en el iPhone silencia la pista: lo que sigue sería silencio, y
  // lo grabado se queda. Si el micrófono se desconecta, el grabador se detiene
  // solo.
  for (const track of stream.getAudioTracks()) track.addEventListener("mute", stop);
  // Sin intervalo: un solo archivo al terminar, que todos los navegadores
  // escriben bien.
  try {
    recorder.start();
  } catch (error) {
    release();
    throw error;
  }

  return {
    startedAt,
    level: meter.level,
    finish: async () => {
      wanted = true;
      stop();
      await ended;
      const seconds = ((endedAt ?? performance.now()) - startedAt) / 1000;
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType });
      return { blob, seconds, heard: blob.size > 0 && seconds >= MIN_SECONDS && meter.heard() };
    },
    cancel: () => {
      wanted = true;
      stop();
      release();
    },
  };
}

/** El nivel del micrófono, para las barras y para saber si se oyó algo. */
function startMeter(stream: MediaStream) {
  let level = 0;
  let peak = 0;
  let samples = 0;
  let stop = () => {};
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    context.createMediaStreamSource(stream).connect(analyser);
    void context.resume();
    const wave = new Float32Array(analyser.fftSize);
    const timer = setInterval(() => {
      if (context.state !== "running") return;
      analyser.getFloatTimeDomainData(wave);
      const loudest = wave.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
      samples += 1;
      peak = Math.max(peak, loudest);
      // La raíz levanta la voz normal (0.05–0.2) a algo que se ve.
      level = Math.min(1, Math.sqrt(loudest) * 1.4);
    }, METER_MS);
    stop = () => {
      clearInterval(timer);
      void context.close();
    };
  } catch {
    // Sin medidor se graba igual: las barras se quedan quietas.
  }
  return {
    level: () => level,
    // Si el medidor no corrió, no se puede decir que no se oyó.
    heard: () => samples < MIN_SAMPLES || peak >= SILENCE_PEAK,
    stop,
  };
}

/** Un teléfono apaga la pantalla a los 30 s sin tocarla, y con ella el micrófono. */
function keepScreenOn(): { release: () => void } {
  const lock = (navigator.wakeLock as WakeLock | undefined)?.request("screen").catch(() => null);
  return { release: () => void lock?.then((held) => held?.release()) };
}
