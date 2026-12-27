// La regla de cobro de una nota de voz (F11, ADR-030). Lo más larga que puede
// ser está en @presencia/shared (`MAX_VOICE_SECONDS`): la web también la usa.

/** Minutos que se cobran: por minuto iniciado, y al menos uno (Telegram redondea a segundos enteros). */
export function billedMinutes(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}
