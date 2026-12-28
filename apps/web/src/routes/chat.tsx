import { Chat, useChat } from "@ai-sdk/react";
import { MAX_MESSAGE_CHARS, type QuotaStatusDto } from "@presencia/shared";
import type { FileUIPart } from "ai";
import { ArrowDown } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { BannerDeCarpeta } from "../components/chat/BannerDeCarpeta.js";
import { Composer } from "../components/chat/Composer.js";
import { DropOverlay } from "../components/chat/DropOverlay.js";
import { attachmentsState, useAttachments } from "../lib/attachments/use-attachments.js";
import { useFileDrop } from "../lib/attachments/use-file-drop.js";
import { PublicationPanel } from "../components/panel/PublicationPanel.js";
import { SelectionBar } from "../components/chat/SelectionBar.js";
import { AssistantMessage } from "../components/chat/AssistantMessage.js";
import type { MessageInputHandle } from "../components/chat/MessageInput.js";
import { MessageUser } from "../components/chat/MessageUser.js";
import { TurnStatusCard } from "../components/chat/TurnStatusCard.js";
import { TypingDots } from "../components/chat/TypingDots.js";
import { QuotaBanner } from "../components/QuotaBanner.js";
import { chatTransport } from "../lib/chat-transport.js";
import { QuotaExhaustedModal } from "../components/QuotaExhaustedModal.js";
import { ConfirmDeleteModal } from "../components/ui/ConfirmDeleteModal.js";
import { fetchCardVersions } from "../lib/cards-api.js";
import { apiFetch } from "../lib/api.js";
import { parseApiErrorMessage, parseQuotaExhaustedError } from "../lib/chat-error.js";
import { fetchChatMessages, isAnswering, openChat } from "../lib/chat-messages.js";
import {
  appActionCardOf,
  hasUnsettledAction,
  isAppActionPart,
  isCardToolPart,
  messageFiles,
  messageText,
  type ChatUIMessage,
} from "../lib/chat-types.js";
import { turnNotices, type TurnNotice, type TurnStatus } from "../lib/turn-status.js";
import { useMessageExtras, type MessageExtras } from "../lib/use-message-extras.js";
import { useQuota } from "../lib/use-quota.js";
import { useResponseStyle } from "../lib/use-response-style.js";
import { uuid } from "../lib/uuid.js";
import { useVoiceNote } from "../lib/voice/use-voice-note.js";
import { withSpoken, type VoiceMark } from "../lib/voice/voice-note.js";
import { useCardsStore } from "../stores/cards-store.js";
import { useAssistantActionsStore } from "../stores/assistant-actions-store.js";
import { useChatImageStore } from "../stores/chat-image-store.js";
import { useChatsStore } from "../stores/chats-store.js";
import { useToastStore } from "../stores/toast-store.js";
import { ChatLoading } from "../components/chat/ChatLoading.js";
import { Tooltip } from "../components/ui/Tooltip.js";

/** Cuánto del texto que llega queda a la vista encima de una imagen alta: unas cuatro líneas. */
const TEXT_ABOVE_IMAGE_PX = 120;

/** Cada cuánto se revisa un turno que corre en otro lado, por si su aviso se perdió. */
const ANSWERING_REFRESH_MS = 5_000;

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Awaited<ReturnType<typeof openChat>> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setInitial(null);
    setLoadError(null);
    if (!id) {
      setLoadError("No se pudo cargar el chat.");
      return;
    }
    // Al pasar rápido de un chat a otro, lo del anterior puede llegar después.
    let current = true;
    openChat(id)
      .then((opened) => {
        if (current) setInitial(opened);
      })
      .catch(() => {
        if (current) setLoadError("No se pudo cargar el chat.");
      });
    return () => {
      current = false;
    };
  }, [id]);

  if (loadError) {
    return (
      <main className="flex h-full flex-col items-center justify-center gap-3 p-8">
        <p className="text-sm text-error">{loadError}</p>
        <Link to="/chats" className="text-sm underline">
          Volver a tus chats
        </Link>
      </main>
    );
  }
  if (!id || initial === null) {
    return <ChatLoading />;
  }
  return (
    <ChatView
      key={id}
      chatId={id}
      initialMessages={initial.messages}
      initiallyAnswering={initial.answering}
    />
  );
}

function ChatView({
  chatId,
  initialMessages,
  initiallyAnswering,
}: {
  chatId: string;
  initialMessages: ChatUIMessage[];
  /** El servidor ya le estaba contestando al abrirlo. */
  initiallyAnswering: boolean;
}) {
  const [input, setInput] = useState("");
  // «Buscar en la web» o «Crear una imagen» del menú ＋, solo para el próximo mensaje.
  const { composer: composerExtras, extras, clear: clearExtras } = useMessageExtras(chatId);
  const responseStyle = useResponseStyle(chatId);
  // F10.8.2: los turnos que se quedaron sin respuesta completa. `localStatus`
  // es lo que pasó en esta sesión (la respuesta en pantalla de un turno en
  // vivo no trae metadata); al recargar manda lo que guardó el servidor.
  const [localStatus, setLocalStatus] = useState<ReadonlyMap<string, TurnStatus>>(new Map());
  const [failedAgain, setFailedAgain] = useState(false);
  const retryingId = useRef<string | null>(null);
  function markTurn(userId: string, status: TurnStatus | null) {
    setLocalStatus((prev) => {
      const next = new Map(prev);
      if (status) next.set(userId, status);
      else next.delete(userId);
      return next;
    });
  }
  // F10.8.4: el Chat es nuestro, uno por montaje (ChatView lleva key={id}).
  // Desde @ai-sdk/react 4.0.1xx, useChat le hace stop() al Chat que crea él
  // cuando se desmonta, y eso rompía dos cosas: en dev, el desmontaje falso
  // de StrictMode abortaba el prompt inicial antes de salir; en prod, salir
  // del chat a media respuesta cortaba el turno (el servidor lo guardaba
  // como detenido). Un Chat que le pasamos (`useChat({ chat })`) no se
  // detiene al desmontar: el stream sigue en segundo plano y la respuesta
  // está al volver, como antes. useState y no useMemo: React puede tirar un
  // memo, y un Chat nuevo perdería el stream en curso.
  const [chat] = useState(
    () =>
      new Chat<ChatUIMessage>({
        id: chatId,
        messages: initialMessages,
        // Solo el último mensaje viaja al servidor (lib/chat-transport.ts).
        transport: chatTransport(chatId),
        // uuid (F10.8.2): el servidor guarda el mensaje con este mismo id, así
        // "Regenerar" lo encuentra sin recargar. Con el id por default del SDK
        // (no es uuid) la base le ponía otro, y regenerar daba 404.
        generateId: uuid,
        // F10.8.2: cómo terminó el turno, para su card de estado. Sin `finish` no
        // terminó: se cortó (Detener, la red) o el stream se cerró de golpe (el
        // servidor se reinició a media respuesta). Detener justo cuando terminaba
        // no es un corte: el servidor ya la guardó completa. Solo setters y refs:
        // el Chat se queda con este callback del primer render. No debe lanzar:
        // desde ai 7.0.1xx un error aquí rechaza el sendMessage.
        onFinish: ({ messages: all, isAbort, isDisconnect, isError, finishReason }) => {
          const userId = [...all].reverse().find((m) => m.role === "user")?.id;
          if (!userId) return;
          if (isError || !finishReason) {
            // Perder la red es un corte, como Detener: el servidor lo ve igual
            // (se cerró la conexión) y lo guarda como detenida. Marcarla fallida
            // aquí la haría cambiar de card al recargar.
            markTurn(userId, (isAbort && !isError) || isDisconnect ? "stopped" : "failed");
            if (isError && retryingId.current === userId) setFailedAgain(true);
            return;
          }
          // Salió bien: el siguiente fallo de este turno vuelve a ser el primero.
          if (retryingId.current === userId) {
            retryingId.current = null;
            setFailedAgain(false);
          }
        },
      }),
  );
  const { messages, sendMessage, regenerate, stop, status, error, setMessages, clearError } =
    useChat({ chat });
  const busyHere = status === "submitted" || status === "streaming";
  // F12.9 PR5: el turno corre en otro lado (un chat que abrió el asistente, Telegram,
  // o uno de aquí mismo del que se salió a media respuesta). Aquí no llega su texto:
  // se ven los puntos y «Detener», y al terminar se relee.
  const [answering, setAnswering] = useState(initiallyAnswering);
  const busyElsewhere = answering && !busyHere && messages.at(-1)?.role === "user";
  const busy = busyHere || busyElsewhere;
  // Auto-scroll (F10.6.2): el chat sigue a la respuesta SOLO si estabas en
  // el final. Antes bajaba en cada mensaje aunque estuvieras leyendo arriba.
  // `stick` es un ref (lo lee el ResizeObserver sin re-suscribirse) y
  // `atBottom` el estado que pinta el botón "Ir al final".
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  // Ver `imageBelowText`.
  const followText = useRef(true);
  const streamingRef = useRef(false);
  // Un "Ir al final" suave en camino: sus propios eventos de scroll (todavía
  // lejos del final) no deben apagar `stick` a medio viaje.
  const seeking = useRef(false);
  // Dónde estaba el scroll en el evento anterior: subir, aunque sea poco,
  // apaga el seguimiento (con el dedo en móvil un arrastre corto nunca salía
  // de la zona de 80 px y cada token te regresaba al final).
  const lastTop = useRef(0);
  const [atBottom, setAtBottom] = useState(true);
  const composerRef = useRef<MessageInputHandle>(null);

  // "Adaptar a otra red" del panel (F10.5): precarga el composer y le da el
  // foco — adaptar es pedirle otra card al chat (flujo 1), no un endpoint.
  function prefillComposer(text: string) {
    setInput(text);
    requestAnimationFrame(() => composerRef.current?.focusAtEnd());
  }

  // routes/chats.tsx crea el chat y navega acá con el prompt de la
  // sugerencia/composer grande en el state de router (no en la URL — no es
  // dato para compartir ni para persistir).
  //
  // Hay que mandarlo UNA sola vez, y eso pide dos guardas distintas porque
  // hay dos formas de duplicarlo, y la versión anterior solo cubría una:
  //
  //  - `sentInitialPrompt` cubre los re-renders y el doble efecto de
  //    StrictMode, que corren sobre la MISMA instancia y por eso ven el ref.
  //  - Borrar el state cubre lo otro: volver a entrar a esta URL o recargar.
  //    El ref no sirve ahí (cada mount estrena el suyo) y el prompt sigue
  //    disponible, porque `location.state` vive en el `history.state` del
  //    navegador y SÍ sobrevive a un refresh. Incidente 2026-09-06: una sola
  //    acción del usuario terminó creando tres pares de borradores, uno por
  //    cada vez que se volvió a abrir el chat.
  //
  // Se consume con `replace` ANTES de mandar: la entrada del historial deja
  // de tener prompt, así que ya no hay nada que reenviar aunque se recargue
  // a mitad del stream.
  //
  // F12: `borrador` llega del "Adaptar a otra red" de Analíticas. Precarga el
  // composer y NO se manda: el creator termina la frase con la red. Viaja por
  // el mismo camino y con las mismas dos guardas; aquí duplicarlo no crearía
  // cards, pero al recargar volvería a pisar lo que el creator ya escribió.
  const location = useLocation();
  const navigate = useNavigate();
  const initial = location.state as {
    initialPrompt?: string;
    initialFiles?: FileUIPart[];
    /** El chip del menú ＋ en la pantalla de chat nuevo. */
    initialExtras?: MessageExtras;
    /** Se grabó en la pantalla de chat nuevo: `initialPrompt` es lo que se dijo. */
    initialVoice?: VoiceMark;
    borrador?: string;
  } | null;
  const initialPrompt = initial?.initialPrompt ?? "";
  // F10.9: los adjuntos que se subieron en la pantalla de chat nuevo.
  const initialFiles = initial?.initialFiles ?? [];
  const sentInitialPrompt = useRef(false);
  useEffect(() => {
    if (sentInitialPrompt.current) return;
    const borrador = initial?.borrador;
    if (borrador) {
      sentInitialPrompt.current = true;
      void navigate(location.pathname, { replace: true, state: null });
      prefillComposer(borrador);
      return;
    }
    if (!initialPrompt && initialFiles.length === 0) return;
    sentInitialPrompt.current = true;
    void navigate(location.pathname, { replace: true, state: null });
    enviar(
      sendMessage(
        messageOf(initialPrompt, initialFiles, initial?.initialVoice),
        initial?.initialExtras ? { body: initial.initialExtras } : undefined,
      ),
    );
  }, []);

  // F5: % de cuota + traducción a publicaciones, nunca un número crudo de
  // créditos (addendum ADR-012). Se refresca al terminar cada turno —
  // charge() en la API ya cobró el turno para cuando el stream cierra.
  const { quota, refresh: refreshQuota } = useQuota();
  // F6: estado vivo de las cards (cards-store, PR4) — el tool part
  // persistido solo sabe cómo nació la card, nunca se actualiza solo.
  const loadChatCards = useCardsStore((s) => s.loadChat);
  const setOpenChat = useCardsStore((s) => s.setOpenChat);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [modalDismissed, setModalDismissed] = useState(false);

  // La lista de chats (chats-store, compartida con el Sidebar y el título de
  // la Topbar): si nadie la cargó todavía, refreshChats() (idempotente) la
  // trae.
  const chats = useChatsStore((s) => s.chats);
  const refreshChats = useChatsStore((s) => s.refresh);

  // Cards y chats en efectos separados: juntos, cada cambio de identidad de
  // `chats` (renombrar, fijar, archivar desde el sidebar) volvía a pedir las
  // cards del chat sin que nada de ellas hubiera cambiado.
  useEffect(() => {
    void loadChatCards(chatId);
    // F12 PR11a-2: cómo van las imágenes que el asistente propuso aquí.
    void useChatImageStore.getState().load(chatId);
    // `revalidate` solo recarga el chat en pantalla, no todos los visitados.
    setOpenChat(chatId);
    return () => {
      setOpenChat(null);
      useChatImageStore.getState().unload(chatId);
    };
  }, [chatId, loadChatCards, setOpenChat]);
  useEffect(() => {
    if (!chats) void refreshChats();
  }, [refreshChats, chats]);
  // F12.9: cómo van los cambios que el asistente propuso aquí. Un chat sin
  // ninguno, que es casi cualquiera, no los pide.
  const hasActions = messages.some((m) =>
    m.parts.some((p) => isAppActionPart(p) && appActionCardOf(p) !== null),
  );
  useEffect(() => {
    if (!hasActions) return;
    void useAssistantActionsStore.getState().load(chatId);
    return () => {
      useAssistantActionsStore.getState().unload(chatId);
    };
  }, [chatId, hasActions]);
  // Las imágenes, solo al terminar un turno: al abrir el chat `status` ya es
  // "ready" y el efecto de arriba ya las pidió (eran dos GET, review del PR 14).
  const prevStatus = useRef(status);
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (status === "ready") {
      refreshQuota();
      void loadChatCards(chatId);
      if (was !== "ready") {
        void useChatImageStore.getState().load(chatId);
        void useAssistantActionsStore.getState().revalidate(chatId);
      }
    }
  }, [status, chatId, refreshQuota, loadChatCards]);
  // El contenido crece por muchos lados (texto en streaming, cards que
  // llegan, imágenes que cargan): se observa su alto, no `messages`.
  useEffect(() => {
    const box = scrollRef.current;
    const content = contentRef.current;
    if (!box || !content) return;
    const follow = () => {
      if (!stick.current) return;
      const image = imageBelowText();
      box.scrollTop = image
        ? Math.min(
            box.scrollHeight - box.clientHeight,
            box.scrollTop +
              image.getBoundingClientRect().top -
              box.getBoundingClientRect().top -
              TEXT_ABOVE_IMAGE_PX,
          )
        : box.scrollHeight;
      // El salto es nuestro: la referencia de "subir" parte de aquí.
      lastTop.current = box.scrollTop;
    };
    follow();
    // También la caja: si se encoge (crece el composer, aparece un aviso
    // abajo) el final quedaría tapado sin que nadie hiciera scroll.
    const observer = new ResizeObserver(follow);
    observer.observe(content);
    observer.observe(box);
    const settle = () => {
      seeking.current = false;
      onScroll();
    };
    box.addEventListener("scrollend", settle);
    // Si la persona toma el scroll a medio viaje, el viaje ya no manda. Sin
    // esto, en navegadores sin `scrollend` (Safari < 26) `seeking` podía
    // quedarse prendido y arrastrarte al final para siempre.
    const takeOver = () => {
      seeking.current = false;
    };
    box.addEventListener("wheel", takeOver, { passive: true });
    box.addEventListener("touchstart", takeOver, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener("scrollend", settle);
      box.removeEventListener("wheel", takeOver);
      box.removeEventListener("touchstart", takeOver);
    };
  }, []);
  /**
   * La primera imagen de la respuesta que está llegando, si el chat debe
   * seguir al texto y no al final (pulido post-F12.7). Las imágenes van al pie
   * y el texto crece ARRIBA de ellas: en móvil, pegado al final, una imagen
   * alta llenaba la pantalla y lo que se iba escribiendo quedaba escondido.
   */
  function imageBelowText(): Element | null {
    if (!streamingRef.current || !followText.current) return null;
    return contentRef.current?.lastElementChild?.querySelector("[data-chat-image]") ?? null;
  }
  // Al terminar, si el final quedó lejos no se salta a él: todavía se está
  // leyendo el texto, y "Ir al final" lleva a la imagen. De layout, para correr
  // antes de que el observador siga al contenido.
  useLayoutEffect(() => {
    const image = imageBelowText();
    streamingRef.current = status === "streaming";
    const box = scrollRef.current;
    if (!image || streamingRef.current || !box || !stick.current) return;
    if (box.scrollHeight - box.scrollTop - box.clientHeight > 80) {
      stick.current = false;
      setAtBottom(false);
    }
  }, [status]);
  function onScroll() {
    const box = scrollRef.current;
    if (!box) return;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight <= 80;
    // Subir de verdad, no que el navegador baje scrollTop porque el contenido
    // se encogió (eso deja el scroll pegado al tope inferior).
    const atMax = box.scrollHeight - box.scrollTop - box.clientHeight <= 1;
    const up = box.scrollTop < lastTop.current - 1 && !atMax;
    const down = box.scrollTop > lastTop.current + 1;
    lastTop.current = box.scrollTop;
    // La persona movió el chat: en este turno ya no se sigue al texto (si baja
    // a ver la imagen, el siguiente token no la regresa arriba).
    if (up || down) followText.current = false;
    if (seeking.current) {
      if (near) seeking.current = false;
      return;
    }
    // Se vuelve a pegar al BAJAR dentro de la zona (o al tocar fondo), no
    // con cualquier evento cerca del final: el navegador a veces repite el
    // evento en la misma posición y eso volvía a pegarlo tras subir.
    if (up) stick.current = false;
    else if (atMax || (down && near)) stick.current = true;
    setAtBottom(stick.current);
  }
  function scrollToEnd(smooth: boolean) {
    stick.current = true;
    seeking.current = smooth;
    // Al mandar (sin animar) empieza otro turno; el botón pide ver el final.
    followText.current = !smooth;
    setAtBottom(true);
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }
  const toast = useToastStore((s) => s.show);
  // Termina con el aviso de siempre (`chat_changed`, más abajo). Este repaso es por si
  // se perdió: sin él, el chat se quedaría «respondiendo».
  useEffect(() => {
    if (!busyElsewhere) return;
    let current = true;
    const check = async () => {
      if (await isAnswering(chatId)) return;
      const saved = await fetchChatMessages(chatId);
      if (!current) return;
      setMessages(saved);
      setAnswering(false);
    };
    const timer = setInterval(() => {
      check().catch((err: unknown) => {
        console.error("[chat] No se pudo revisar el turno en curso:", err);
      });
    }, ANSWERING_REFRESH_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [busyElsewhere, chatId, setMessages]);
  // Lo mismo que se pide al terminar un turno de aquí.
  const wasElsewhere = useRef(busyElsewhere);
  useEffect(() => {
    const was = wasElsewhere.current;
    wasElsewhere.current = busyElsewhere;
    if (!was || busyElsewhere) return;
    setAnswering(false);
    refreshQuota();
    void loadChatCards(chatId);
    void useChatImageStore.getState().load(chatId);
  }, [busyElsewhere, chatId, refreshQuota, loadChatCards]);
  function stopTurn() {
    if (!busyElsewhere) {
      void stop();
      return;
    }
    apiFetch<undefined>(`/api/chats/${chatId}/turn/stop`, { method: "POST" }).catch(() => {
      toast({ title: "No se pudo detener", description: "Inténtalo de nuevo." });
    });
  }
  // Sin cuota para la nota de voz, que ni llegó a ser un turno. No es
  // `quotaExhaustedError`: aquel es el del último mensaje, y apaga sus acciones.
  const [voiceQuota, setVoiceQuota] = useState<QuotaStatusDto | null>(null);
  const quotaExhaustedError = parseQuotaExhaustedError(error);
  const apiErrorMessage = parseApiErrorMessage(error);

  // F10.9 (pendiente de F10.8.2): regenerar o editar quita la respuesta de la
  // pantalla ANTES de mandar (lo hace el SDK). Si la API lo rechaza (sin
  // cuota, 409, 413), el servidor conservó la original y la pantalla mentía:
  // se vuelve a leer lo guardado. El id del mensaje del creator mientras el
  // pedido no empieza a responder; con el stream en marcha, ya se aceptó.
  const resyncOnReject = useRef<string | null>(null);
  useEffect(() => {
    // Empezó a responder (se aceptó) o se detuvo antes: ya no hay rechazo
    // que esperar.
    if (status === "streaming" || status === "ready") resyncOnReject.current = null;
  }, [status]);
  useEffect(() => {
    const userId = resyncOnReject.current;
    if (!userId || status !== "error") return;
    // Otro error (la red, un 500): no se sabe qué guardó el servidor, y la
    // card de estado ofrece reintentar.
    if (!quotaExhaustedError && !apiErrorMessage) return;
    resyncOnReject.current = null;
    fetchChatMessages(chatId)
      .then((saved) => {
        // Mientras se releía, el creator ya mandó otra cosa: esa manda.
        if (chat.status !== "error") return;
        setMessages(saved);
        markTurn(userId, null);
        retryingId.current = null;
        setFailedAgain(false);
        // Sin cuota se queda el error: lo muestran el modal y el aviso. Los
        // demás ya no tienen card de estado donde verse (la respuesta volvió).
        if (apiErrorMessage) {
          toast({ title: "No se pudo completar", description: apiErrorMessage });
          clearError();
        }
      })
      .catch((err: unknown) => {
        // Se queda la card de estado con el rechazo: al menos dice qué pasó.
        console.error("[chat] No se pudo releer el chat tras el rechazo:", err);
      });
  }, [
    status,
    error,
    chat,
    chatId,
    quotaExhaustedError,
    apiErrorMessage,
    setMessages,
    clearError,
    toast,
  ]);

  // F11: un turno que entró por otro canal (Telegram) se guarda sin pasar por
  // esta pestaña. Al guardar cada respuesta el servidor avisa (`chat_changed`)
  // con el id del último mensaje del chat. Si esta pestaña no lo tiene y no hay
  // un turno en curso aquí, relee los mensajes. Es una comparación de estado,
  // no de eventos: un aviso que llega mientras aquí se responde se atiende al
  // quedar libre. El aviso de un turno propio trae un id que ya está (F10.8.2)
  // y no relee nada, salvo que se haya detenido con un cambio en la app a medias
  // (F12.9): ese aviso llega cuando ya se guardó cómo terminó.
  const remoteLastId = useChatsStore((s) => s.lastMessageIdByChat[chatId] ?? null);
  // El último id por el que ya se releyó: un aviso se atiende una vez.
  const syncedFor = useRef<string | null>(null);
  // Con el último turno de aquí en error también (review de cierre de F11):
  // el creator puede seguir por Telegram y esta pestaña nunca lo veía.
  const idle = status === "ready" || status === "error";
  useEffect(() => {
    if (!remoteLastId || !idle) return;
    if (syncedFor.current === remoteLastId) return;
    if (chat.messages.some((m) => m.id === remoteLastId && !hasUnsettledAction(m))) return;
    syncedFor.current = remoteLastId;
    fetchChatMessages(chatId)
      .then((saved) => {
        // Mientras se releía, el creator empezó a escribir aquí: esa manda, y
        // el aviso se vuelve a atender cuando esta pestaña quede libre.
        if (chat.status !== "ready" && chat.status !== "error") {
          syncedFor.current = null;
          return;
        }
        // Un turno de otro canal a medias (otro aviso, como un renombre, puede
        // llegar entre el mensaje del creator y su respuesta): se espera a la
        // respuesta, que avisa de nuevo. Pintarlo ahora sería "sin respuesta".
        if (saved.at(-1)?.role !== "assistant") return;
        const known = new Set(chat.messages.filter((m) => !hasUnsettledAction(m)).map((m) => m.id));
        if (!saved.some((m) => !known.has(m.id))) return;
        // Con un error aquí, un mensaje que falló antes de guardarse (sin
        // cuota, la red) solo existe en esta pestaña: releer lo borraría, con
        // su Reintentar. Se queda; lo de Telegram llega al reintentar o recargar.
        const savedIds = new Set(saved.map((m) => m.id));
        if (chat.status === "error" && chat.messages.some((m) => !savedIds.has(m.id))) {
          return;
        }
        setMessages(saved);
        // El error de aquí ya no es el del último turno.
        if (chat.status === "error") clearError();
        // El reintento que estuviera en curso aquí ya no es el último turno.
        retryingId.current = null;
        setFailedAgain(false);
      })
      .catch((err: unknown) => {
        syncedFor.current = null;
        console.error("[chat] No se pudo releer el chat tras un aviso del servidor:", err);
      });
  }, [remoteLastId, idle, chat, chatId, setMessages, clearError]);

  // Regenerar (y desde F10.8.2, editar el último mensaje) borra las cards de
  // la respuesta (ADR-006). Desde F10.5 una card puede traer trabajo del
  // usuario encima (ediciones, versiones): antes de tirarlo, se pregunta. Y
  // una que ya salió a la red no se toca (la API también lo impide): borrarla
  // dejaría un post programado sin card. `go` corre solo si de verdad se
  // reemplaza, no si el creator cancela la confirmación.
  // Los errores del stream los muestra el SDK en `error` (y su card de estado);
  // lo que rechaza la promesa es otra cosa: desde ai 7.0.1xx, un messageId que
  // ya no existe (la lista cambió entre el render y el clic). Sin esto sería
  // un rechazo sin manejar y el clic no haría nada visible.
  function enviar(envio: Promise<void>) {
    envio.catch((err: unknown) => {
      console.error("[chat] No se pudo enviar:", err);
      toast({
        title: "No pudimos enviar el mensaje",
        description: "Recarga el chat e inténtalo de nuevo.",
      });
    });
  }
  const [pendingReplace, setPendingReplace] = useState<{
    count: number;
    kind: ReplaceKind;
    go: () => void;
  } | null>(null);
  async function confirmReplace(kind: ReplaceKind, go: () => void) {
    const last = messages.at(-1);
    const ids =
      last?.role === "assistant"
        ? last.parts.flatMap((p) =>
            isCardToolPart(p) && p.state === "output-available" ? [p.output.cardId] : [],
          )
        : [];
    const byId = useCardsStore.getState().byId;
    if (ids.some((id) => byId[id]?.status === "scheduled" || byId[id]?.status === "published")) {
      toast(
        kind === "editar"
          ? {
              title: "No se puede editar este mensaje",
              description:
                "Su respuesta tiene publicaciones programadas o publicadas. Cancela la programación antes de editarlo.",
            }
          : {
              title: "No se puede regenerar esta respuesta",
              description:
                "Tiene publicaciones programadas o publicadas. Cancela la programación antes de regenerarla.",
            },
      );
      return;
    }
    const edited = await Promise.all(
      ids.map((id) =>
        fetchCardVersions(id)
          .then((list) => list.length > 1)
          .catch(() => false),
      ),
    );
    const count = edited.filter(Boolean).length;
    if (count > 0) setPendingReplace({ count, kind, go });
    else go();
  }
  function requestRegenerate(onGo?: () => void) {
    void confirmReplace("regenerar", () => {
      setEditingId(null);
      onGo?.();
      resyncOnReject.current = latestRef.current.lastUserId ?? null;
      enviar(regenerate());
    });
  }

  // F10.8.2: editar el último mensaje, en su burbuja. Enviar es ese turno de
  // nuevo con otro texto: el SDK reemplaza el mensaje y corta lo de después, y
  // el servidor reconoce el id (streamChat) y borra la respuesta vieja.
  const [editingId, setEditingId] = useState<string | null>(null);
  // Mientras se revisan las cards (una lectura de red), un segundo Enviar o un
  // mensaje del composer no deben colarse: se vuelve a revisar al enviar.
  const replacing = useRef(false);
  function submitEdit(userId: string, text: string) {
    if (replacing.current) return;
    replacing.current = true;
    void confirmReplace("editar", () => {
      const latest = latestRef.current;
      if (latest.busy || latest.lastUserId !== userId) return;
      setEditingId(null);
      markTurn(userId, null);
      retryingId.current = null;
      setFailedAgain(false);
      scrollToEnd(false);
      resyncOnReject.current = userId;
      // F10.9: editar cambia el texto, no los adjuntos: viajan los mismos.
      const original = messages.find((m) => m.id === userId);
      const files = original ? messageFiles(original) : [];
      // El chip del menú ＋ es del borrador del composer, no de una edición:
      // editar no lo usa ni lo apaga.
      enviar(sendMessage({ ...messageOf(text, files), messageId: userId }));
    }).finally(() => {
      replacing.current = false;
    });
  }

  const lastUserId = [...messages].reverse().find((m) => m.role === "user")?.id;
  // Lo de este render, para lo que corre después de un await.
  const latestRef = useRef({ busy, lastUserId });
  latestRef.current = { busy, lastUserId };
  const notices = turnNotices(messages, { busy, local: localStatus });
  // Un rechazo de la API no guardó nada: reintentarlo tal cual daría lo mismo.
  const turnApiError = quotaExhaustedError ? "Usaste toda tu cuota de este mes." : apiErrorMessage;

  // Con respuesta en pantalla, es regenerarla (mismas guardas de cards). Sin
  // ella, el mensaje se reenvía con su mismo id: si el servidor lo tiene, es
  // ese turno de nuevo; si el corte fue antes de que llegara, entra como nuevo.
  function retryTurn(userId: string, notice: TurnNotice) {
    const go = () => {
      markTurn(userId, null);
      retryingId.current = userId;
      scrollToEnd(false);
    };
    if (notice.hasReply) {
      requestRegenerate(go);
      return;
    }
    const message = messages.find((m) => m.id === userId);
    if (!message) return;
    const text = messageText(message);
    const files = messageFiles(message);
    if (!text && files.length === 0) return;
    go();
    // Con su metadata: si llegó por Telegram o como nota de voz, así se queda.
    const { metadata } = message;
    enviar(sendMessage({ ...messageOf(text, files), messageId: userId, metadata }));
  }

  function renderNotice(userId: string | undefined) {
    const notice = userId ? notices.get(userId) : undefined;
    if (!userId || !notice) return null;
    return (
      <TurnStatusCard
        notice={notice}
        failedAgain={failedAgain && notice.actionable}
        apiError={notice.actionable ? turnApiError : null}
        onRetry={() => retryTurn(userId, notice)}
        // Sin cuota, editar o continuar darían el mismo rechazo.
        onEdit={quotaExhaustedError ? undefined : () => setEditingId(userId)}
        onContinue={quotaExhaustedError ? undefined : continueTurn}
      />
    );
  }

  // F10.9: los adjuntos del composer. Se suben al adjuntar (con este chat) y
  // viajan como partes `file` al enviar.
  const attachments = useAttachments(chatId);
  const pending = attachmentsState(attachments.items);
  const { drag, handlers: dropHandlers } = useFileDrop({
    current: attachments.items.length,
    onFiles: attachments.add,
  });

  function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if ((!text && pending.parts.length === 0) || busy) return;
    if (pending.uploading || pending.blocked) return;
    setInput("");
    send(text, pending.parts);
    attachments.clear();
  }

  // La nota de voz se manda sola en cuanto se transcribe, con lo que haya en la
  // caja. Si justo no se puede (un archivo que sigue subiendo o que pesa de más,
  // otro turno, se pasa del tope), lo dicho se queda escrito en ella: no se pierde.
  const voice = useVoiceNote({
    onText: (spoken, mark) => {
      const text = withSpoken(input, spoken);
      const stuck = pending.uploading || pending.blocked || pending.tooHeavy;
      if (busy || stuck || text.length > MAX_MESSAGE_CHARS) {
        prefillComposer(text);
        return;
      }
      setInput("");
      send(text, pending.parts, { voice: mark });
      attachments.clear();
    },
    onQuota: setVoiceQuota,
  });

  // F10.9: "Continuar" en una respuesta detenida es escribir "Continúa" (como
  // en Claude): un mensaje visible más, con su respuesta. El modelo ve la
  // respuesta detenida marcada como tal (context-builder, F10.8.2) y retoma.
  function continueTurn() {
    if (busy) return;
    // El chip es para lo que el creator escriba, no para el "Continúa"
    // automático: se queda puesto para su siguiente mensaje.
    send("Continúa", [], { keepExtras: true });
  }

  function send(
    text: string,
    files: FileUIPart[] = [],
    { keepExtras = false, voice: mark }: { keepExtras?: boolean; voice?: VoiceMark } = {},
  ) {
    // Un mensaje nuevo no es el regenerar o editar de antes: su rechazo no
    // repone nada.
    resyncOnReject.current = null;
    setModalDismissed(false);
    setFailedAgain(false);
    retryingId.current = null;
    setEditingId(null);
    // Lo que tú mandas siempre se ve, aunque estuvieras leyendo arriba.
    scrollToEnd(false);
    // El chip vale para este mensaje y se va al enviar.
    const body = keepExtras ? undefined : extras;
    enviar(sendMessage(messageOf(text, files, mark), body ? { body } : undefined));
    if (body) clearExtras();
  }

  const lastMessage = messages.at(-1);
  const showTyping =
    busyElsewhere || (status === "submitted" && (!lastMessage || lastMessage.role !== "assistant"));

  return (
    // El panel de publicación (F10.5) es hermano del chat: en escritorio lo
    // empuja, abajo de 1024 se superpone dentro de esta misma caja (relative).
    <div className="relative flex h-full">
      {/* La columna del chat es la zona donde se sueltan archivos (F10.9): no
          el sidebar ni el panel de la card. */}
      <div className="relative flex h-full min-w-0 flex-1 flex-col" {...dropHandlers}>
        {drag && <DropOverlay verdict={drag.verdict} count={drag.count} />}
        <SelectionBar chatId={chatId} />
        {/* El título y el menú del chat viven en la Topbar (ChatCrumb, F10.6.2). */}
        <BannerDeCarpeta chatId={chatId} />

        <div className="relative min-h-0 flex-1">
          {/* `relative` aquí y no solo afuera: lo absoluto del contenido (el
              "Notas" sr-only de las notas al pie) se ancla DENTRO de la caja
              que hace scroll; anclado afuera estiraba el contenedor de la app
              y la página entera se desplazaba, composer incluido. */}
          <div ref={scrollRef} onScroll={onScroll} className="relative h-full overflow-y-auto">
            <div ref={contentRef} className="mx-auto flex max-w-[732px] flex-col gap-5 px-4 py-6">
              {messages.map((message, mi) => {
                const isLastMessage = mi === messages.length - 1;
                if (message.role === "user") {
                  // Sin respuesta en pantalla, la card de estado va aquí.
                  const noReply = messages[mi + 1]?.role !== "assistant";
                  const isLastUser = message.id === lastUserId;
                  return (
                    <div key={message.id} className="flex flex-col gap-[18px]">
                      <MessageUser
                        text={messageText(message)}
                        files={messageFiles(message)}
                        voice={message.metadata?.voice}
                        channel={message.metadata?.channel}
                        // Sin cuota, editar daría el mismo rechazo.
                        canEdit={isLastUser && !busy && !quotaExhaustedError}
                        editing={isLastUser && editingId === message.id && !busy}
                        onEdit={() => setEditingId(message.id)}
                        onCancelEdit={() => setEditingId(null)}
                        onSubmitEdit={(edited) => submitEdit(message.id, edited)}
                      />
                      {noReply && renderNotice(message.id)}
                    </div>
                  );
                }
                const userId = messages[mi - 1]?.role === "user" ? messages[mi - 1]!.id : undefined;
                const hasNotice = userId !== undefined && notices.has(userId);
                return (
                  <div key={message.id} className="flex flex-col gap-3 empty:hidden">
                    <AssistantMessage
                      message={message}
                      chatId={chatId}
                      isLast={isLastMessage}
                      streamingNow={status === "streaming"}
                      // Con card de estado, "Reintentar" ya está en ella.
                      canRegenerate={isLastMessage && !busy && !hasNotice}
                      onRegenerate={() => requestRegenerate()}
                    />
                    {renderNotice(userId)}
                  </div>
                );
              })}
              {showTyping && <TypingDots />}
            </div>
          </div>
          {!atBottom && (
            <Tooltip label="Ir al final">
              <button
                type="button"
                aria-label="Ir al final"
                onClick={() => scrollToEnd(true)}
                className="absolute bottom-3 left-1/2 flex size-10 -translate-x-1/2 items-center justify-center rounded-full border border-line-subtle bg-card text-fg shadow-lg ring-4 ring-app transition-colors hover:bg-secondary-hover hover:text-fg"
              >
                <ArrowDown size={17} strokeWidth={2} />
              </button>
            </Tooltip>
          )}
        </div>

        <div className="shrink-0 px-4 pb-4">
          <div className="mx-auto flex max-w-[752px] flex-col gap-2">
            {quota && !bannerDismissed && (
              <QuotaBanner quota={quota} onDismiss={() => setBannerDismissed(true)} />
            )}
            {pendingReplace !== null && (
              <ConfirmDeleteModal
                titleId="reemplazar-titulo"
                title={
                  pendingReplace.kind === "editar"
                    ? "¿Enviar tu mensaje editado?"
                    : "¿Regenerar la respuesta?"
                }
                description={
                  pendingReplace.count === 1
                    ? "Uno de sus borradores tiene ediciones tuyas."
                    : `${String(pendingReplace.count)} de sus borradores tienen ediciones tuyas.`
                }
                warning={`${pendingReplace.kind === "editar" ? "Editar tu mensaje" : "Regenerar"} borra los borradores de esta respuesta, con sus versiones, y crea otros nuevos.`}
                confirmLabel={pendingReplace.kind === "editar" ? "Enviar" : "Regenerar"}
                confirmingLabel={pendingReplace.kind === "editar" ? "Enviando…" : "Regenerando…"}
                errorFallback="No se pudo completar."
                onClose={() => setPendingReplace(null)}
                // Sin await: el turno resuelve cuando termina TODA la
                // respuesta, y el modal se quedaba encima mientras llegaba.
                // Un error del turno lo muestra el chat, como cualquier otro.
                onConfirm={() => {
                  pendingReplace.go();
                  return Promise.resolve();
                }}
                onConfirmed={() => setPendingReplace(null)}
              />
            )}
            {quotaExhaustedError && !modalDismissed && (
              <QuotaExhaustedModal
                quota={quotaExhaustedError}
                onDismiss={() => setModalDismissed(true)}
              />
            )}
            {voiceQuota && (
              <QuotaExhaustedModal quota={voiceQuota} onDismiss={() => setVoiceQuota(null)} />
            )}
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={handleSubmit}
              busy={busy}
              onStop={stopTurn}
              inputRef={composerRef}
              attachments={{
                items: attachments.items,
                onAdd: attachments.add,
                onRemove: attachments.remove,
                onRetry: attachments.retry,
              }}
              voice={voice}
              responseStyle={responseStyle}
              {...composerExtras}
            />
          </div>
        </div>
      </div>
      <PublicationPanel chatId={chatId} onAdapt={prefillComposer} />
    </div>
  );
}

/** Lo que se manda: texto, adjuntos o los dos (F10.9: un mensaje puede ser solo adjuntos). */
function messageOf(text: string, files: FileUIPart[], voice?: VoiceMark) {
  if (voice) return { text, files, metadata: { voice } };
  if (files.length === 0) return { text };
  return text ? { text, files } : { files };
}

/** Lo que reemplaza la última respuesta (F10.8.2): mismas guardas de cards. */
type ReplaceKind = "regenerar" | "editar";
