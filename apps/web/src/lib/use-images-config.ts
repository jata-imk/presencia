import { useEffect, useState, useSyncExternalStore } from "react";
import type { ImagesConfigDto } from "@presencia/shared";
import { ApiError, apiFetch } from "./api.js";

// El precio de "Generar imagen" y con qué generadores (F10). Una sola
// petición por sesión aunque haya diez cards en pantalla: la promesa se
// comparte. El precio solo cambia si cambia el plan, y eso recarga la app.
//
// F12.7: una por chat, para quien muestra el estilo por defecto. Es el de la
// voz de ese chat (la de su carpeta o la Voz de marca), y la card lo MANDA al
// generar: con el de otro chat se dibujaría en el estilo equivocado.
const pending = new Map<string, Promise<ImagesConfigDto | null>>();

// Sube con cada `forgetImagesConfig`: quien está montado lo vuelve a pedir.
let version = 0;
const listeners = new Set<() => void>();

/** La petición compartida de un chat (o de la Voz de marca, con `null`). */
export function loadImagesConfig(chatId: string | null): Promise<ImagesConfigDto | null> {
  const key = chatId ?? "";
  const known = pending.get(key);
  if (known) return known;
  const request = apiFetch<ImagesConfigDto>(
    chatId ? `/api/images/config?chatId=${chatId}` : "/api/images/config",
  ).catch(() => {
    // Sin precio no se ofrece generar (la card sigue sirviendo para subir),
    // y el siguiente intento vuelve a pedirlo en vez de quedarse con el fallo.
    if (pending.get(key) === request) pending.delete(key);
    return null;
  });
  pending.set(key, request);
  return request;
}

/**
 * F10.6: el config trae el estilo y el generador por defecto, que SÍ cambian
 * sin recargar: el generador, en Configuración; el estilo, al elegir otro en una voz y, desde F12.7, al crear o quitar la voz de una
 * carpeta, al eliminarla o al mover un chat. Quien lo cambia llama esto.
 */
export function forgetImagesConfig(): void {
  pending.clear();
  version += 1;
  for (const listener of listeners) listener();
}

/**
 * Un pedido de imagen lleva el id que enseña el selector. Si ese generador salió
 * de la lista con la pestaña abierta (un deploy), la API contesta 400: se relee
 * la lista, para que el siguiente intento no choque con lo mismo.
 */
export async function withGeneratorList<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) forgetImagesConfig();
    throw error;
  }
}

// F12 PR11b: la etiqueta vive en shared; el bot de Telegram la usa igual.
export { generateButtonLabel } from "@presencia/shared";

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * `chatId`: de qué chat es la voz del estilo por defecto; `null`, la Voz de
 * marca. `enabled: false` no pide nada (la card compacta no genera).
 */
export function useImagesConfig(
  chatId: string | null = null,
  { enabled = true }: { enabled?: boolean } = {},
): ImagesConfigDto | null {
  const current = useSyncExternalStore(subscribe, () => version);
  const [loaded, setLoaded] = useState<{
    chatId: string | null;
    config: ImagesConfigDto | null;
  } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void loadImagesConfig(chatId).then((config) => {
      if (!alive) return;
      // Si releerlo falla, se queda el que había del mismo chat: sin config la
      // card abierta perdía sus controles de imagen hasta volver a abrirla.
      setLoaded((prev) => (config === null && prev?.chatId === chatId ? prev : { chatId, config }));
    });
    return () => {
      alive = false;
    };
  }, [chatId, enabled, current]);
  // El de otro chat no sirve ni un instante: trae otro estilo.
  return enabled && loaded?.chatId === chatId ? loaded.config : null;
}
