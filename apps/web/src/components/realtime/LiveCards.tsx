import { useEffect } from "react";
import type { ChatSummary, LibraryGenerationDto, PublicationCardDto } from "@presencia/shared";
import { useAssistantActionsStore } from "../../stores/assistant-actions-store.js";
import { useCardsStore } from "../../stores/cards-store.js";
import { useChatImageStore } from "../../stores/chat-image-store.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { useLibraryGenerationStore } from "../../stores/library-generation-store.js";

const RECONNECT_MIN_MS = 3_000;
const RECONNECT_MAX_MS = 60_000;
/**
 * Sin ningún evento en este tiempo, la conexión se da por muerta. El servidor
 * manda `ping` cada 20 s (HEARTBEAT_MS en la API): 50 s tolera que se pierda
 * uno sin reconectar de más.
 */
const STALE_MS = 50_000;

/**
 * Mantiene las cards al día sin recargar (F8.6, addenda de ADR-006 y
 * ADR-018). Abre `GET /api/stream` mientras el shell autenticado está
 * montado y aplica cada evento al store normalizado. No renderiza nada.
 *
 * Tres caminos llevan a `revalidate` (volver a pedir lo que está en
 * pantalla), porque NOTIFY no se encola y lo que pasó sin stream no vuelve:
 * - el servidor avisa `resync` (su listener de Postgres se reconectó);
 * - el stream se reconecta después de un corte (deploy, red, laptop dormida);
 * - la pestaña vuelve a ser visible.
 *
 * Vive dentro del shell y no en ProtectedLayout: ahí los hooks correrían
 * antes de saber si hay sesión, y en onboarding no hay cards que mirar.
 * Cerrar sesión desmonta el shell y el cleanup cierra el stream.
 *
 * F10.8: el mismo stream trae los chats cuyo título cambió (el automático, o
 * un renombre en otra pestaña). Cuando el stream se cortó (reconexión o
 * `resync`) se vuelven a pedir también las listas de chats que ya estaban
 * cargadas. Al volver a la pestaña, solo las cards: con la pestaña oculta el
 * stream sigue abierto y los eventos de chat llegan, y si la laptop se durmió
 * el watchdog reconecta, que ya revalida todo.
 *
 * F12 PR10b: también trae `image-batch`, la imagen suelta de Biblioteca
 * (`library-generation-store`). Revalidar incluye preguntar por la que va en
 * vuelo: un `done` perdido en el corte dejaría la celda "Generando…" colgada.
 *
 * F12 PR11a-2: las del chat (`origin: "chat"`) van además a
 * `chat-image-store`, por propuesta, y revalidar vuelve a pedir las del chat
 * abierto: un `done` perdido dejaría su bloque en "Generando tu imagen…".
 *
 * F12.9: un `chat` también avisa que una de sus acciones cambió (se confirmó en
 * otra pestaña): si es el abierto y tiene tarjetas, se vuelven a pedir.
 */
export function LiveCards(): null {
  const apply = useCardsStore((s) => s.apply);
  const remove = useCardsStore((s) => s.remove);
  const revalidateCards = useCardsStore((s) => s.revalidate);
  const applyChat = useChatsStore((s) => s.applyRemote);
  const refreshChats = useChatsStore((s) => s.refresh);
  const refreshArchived = useChatsStore((s) => s.refreshArchived);

  useEffect(() => {
    // Las listas de chats solo si ya se cargaron: no adelanta la carga del
    // sidebar ni la de Archivados.
    const revalidate = (withChats: boolean) => {
      const { chats, archivedChats } = useChatsStore.getState();
      return Promise.all([
        revalidateCards(),
        useLibraryGenerationStore.getState().load(),
        useChatImageStore.getState().revalidate(),
        useAssistantActionsStore.getState().revalidate(),
        withChats && chats ? refreshChats() : Promise.resolve(),
        withChats && archivedChats ? refreshArchived() : Promise.resolve(),
      ]);
    };
    let source: EventSource | null = null;
    let disposed = false;
    // Arranca en true: la primera apertura también revalida. Las pantallas
    // cargan sus cards por su lado, y lo que cambie entre esa carga y que el
    // servidor registre este stream no llega por ningún evento.
    let lostConnection = true;
    let lastSeen = Date.now();
    let reconnectDelay = RECONNECT_MIN_MS;
    let reconnectTimer: number | null = null;
    // Coalescida, pero sin tragarse pedidos: si llega uno mientras otra
    // revalidación está en vuelo, se corre UNA más al terminar. Reusar la que
    // está en vuelo no alcanza: pudo haber leído antes del corte que motivó el
    // pedido nuevo, y lo perdido en ese corte se quedaría sin recuperar.
    let inFlight = false;
    let pending = false;
    let pendingWithChats = false;
    const revalidateOnce = (withChats = true) => {
      if (inFlight) {
        pending = true;
        pendingWithChats ||= withChats;
        return;
      }
      inFlight = true;
      void revalidate(withChats).finally(() => {
        inFlight = false;
        if (pending && !disposed) {
          const next = pendingWithChats;
          pending = false;
          pendingWithChats = false;
          revalidateOnce(next);
        }
      });
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer !== null) return;
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        open();
      }, reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_MAX_MS);
    };

    const open = () => {
      if (disposed) return;
      source?.close();
      const es = new EventSource("/api/stream");
      source = es;
      lastSeen = Date.now();
      const seen = () => {
        lastSeen = Date.now();
      };

      es.addEventListener("ping", seen);
      es.addEventListener("card", (event) => {
        seen();
        apply(JSON.parse((event as MessageEvent<string>).data) as PublicationCardDto);
      });
      es.addEventListener("card-deleted", (event) => {
        seen();
        remove((JSON.parse((event as MessageEvent<string>).data) as { id: string }).id);
      });
      es.addEventListener("chat", (event) => {
        seen();
        const chat = JSON.parse((event as MessageEvent<string>).data) as ChatSummary;
        applyChat(chat);
        void useAssistantActionsStore.getState().revalidate(chat.id);
      });
      es.addEventListener("image-batch", (event) => {
        seen();
        const dto = JSON.parse((event as MessageEvent<string>).data) as LibraryGenerationDto;
        // Biblioteca recibe todas: de las del chat solo cuenta el `done`, para
        // recargar su cuadrícula (lib/library/generation.ts).
        useLibraryGenerationStore.getState().apply(dto);
        if (dto.origin === "chat") useChatImageStore.getState().apply(dto);
      });
      es.addEventListener("resync", () => {
        seen();
        revalidateOnce();
      });

      es.onopen = () => {
        seen();
        reconnectDelay = RECONNECT_MIN_MS;
        if (lostConnection) {
          lostConnection = false;
          revalidateOnce();
        }
      };
      es.onerror = () => {
        lostConnection = true;
        // Un corte de red lo reconecta EventSource solo (queda CONNECTING).
        // Pero si la respuesta no fue un stream —un 502 de nginx durante un
        // deploy, un 401— lo cierra para siempre: ahí se reintenta a mano,
        // con espera creciente para no martillar un servidor caído.
        if (es.readyState !== EventSource.CLOSED) return;
        es.close();
        scheduleReconnect();
      };
    };

    // Watchdog: una conexión medio abierta (laptop dormida, un proxy que no
    // propaga el cierre del servidor) no dispara `error` nunca. Sin pings, se
    // cierra y se abre otra.
    const watchdog = window.setInterval(() => {
      if (disposed || reconnectTimer !== null) return;
      if (Date.now() - lastSeen < STALE_MS) return;
      lostConnection = true;
      source?.close();
      open();
    }, 10_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") revalidateOnce(false);
    };

    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      window.clearInterval(watchdog);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      source?.close();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [apply, remove, revalidateCards, applyChat, refreshChats, refreshArchived]);

  return null;
}
