import { useEffect, useState } from "react";
import type { ProfileDto } from "@presencia/shared";
import { apiFetch } from "./api.js";

/**
 * ¿Está prendida «Recordar entre chats» (Configuración › Voz de marca)? Apagada,
 * lo que diga una carpeta sobre su memoria no aplica, y la pantalla de carpeta y
 * el banner del chat lo dicen. `null` mientras carga o si falló: entonces solo
 * se cuenta lo de la carpeta. Se lee al montar, porque se cambia en otra
 * pantalla.
 */
export function useMemoryEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    apiFetch<ProfileDto>("/api/me", { signal: abort.signal })
      .then((me) => setEnabled(me.memoryEnabled))
      .catch(() => undefined);
    return () => abort.abort();
  }, []);
  return enabled;
}
