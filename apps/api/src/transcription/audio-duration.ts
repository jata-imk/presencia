import { BufferSource, Input, MP4, OGG, WEBM } from "mediabunny";

// Cuánto dura una nota grabada en la web. De aquí sale el cobro, así que no se
// le cree al navegador: se recorren los paquetes del audio y cuenta hasta
// dónde llega el último. No basta con leer el encabezado: MediaRecorder graba
// en vivo, y el webm de Chrome no trae la duración escrita. Lo que no cubre: un
// archivo fabricado con los tiempos de sus paquetes alterados (ADR-030).
//
// Lo que graban los navegadores: webm con opus (Chrome, Firefox, Safari desde
// 18.4), mp4 (Safari anterior) y ogg (Firefox viejo).
const FORMATS = [WEBM, MP4, OGG];

/** Los segundos, hacia arriba. `null` si no es un audio que se pueda leer. */
export async function measureVoiceSeconds(audio: Uint8Array): Promise<number | null> {
  const input = new Input({ source: new BufferSource(audio), formats: FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) return null;
    const seconds = await track.computeDuration();
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
  } catch {
    // Un formato que no es ninguno de los tres, o un archivo cortado.
    return null;
  } finally {
    input.dispose();
  }
}
