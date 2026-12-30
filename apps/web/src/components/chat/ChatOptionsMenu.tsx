import {
  Archive,
  Download,
  FolderInput,
  Link2,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  RefreshCw,
  Send,
  Trash2,
  Unlink,
} from "lucide-react";
import type { Placement } from "@floating-ui/react";
import { useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { ModalCompartir, type ShareMode } from "../share/ModalCompartir.js";
import { ModalDejarDeCompartir } from "../share/ModalDejarDeCompartir.js";
import { MENU_CONTENT_CLASS, MENU_ITEM_CLASS, Menu } from "../ui/Menu.js";
import { ModalDeleteChat } from "./ModalDeleteChat.js";
import { ModalMoveToFolder } from "./ModalMoveToFolder.js";
import { ApiError } from "../../lib/api.js";
import { isShared, useChatsStore } from "../../stores/chats-store.js";
import { useTelegramLinkStore } from "../../stores/telegram-link-store.js";
import { showToast } from "../../stores/toast-store.js";

const TRIGGER_CLASS =
  "flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-secondary-hover";
const ITEM_CLASS = MENU_ITEM_CLASS;
const CONTENT_CLASS = MENU_CONTENT_CLASS;

// Menú "···" de un chat (Renombrar/Mover a carpeta/Exportar/Archivar/
// Eliminar) — reusado en ChatCrumb (el "Título ▾" de la Topbar, F10.6.2; antes
// ConvHeader) y en cada
// fila de "Recientes" del Sidebar (F6 PR8 follow-up: Jose pidió las
// mismas opciones ahí, no solo dentro de la conversación abierta). Sobre
// <Menu> (components/ui/Menu.tsx) desde el rework a floating-ui — antes
// tenía su propio getBoundingClientRect()/openUpward a mano para no
// cortarse contra el borde del sidebar; ahora lo resuelve flip()+shift().
//
// Renombrar es la única acción que no vive acá: cada layout (header a
// ancho completo, fila angosta del sidebar) edita el título distinto —
// `onRenameRequest` deja que el caller decida qué significa "empezar a
// editar" en su propio layout.
export function ChatOptionsMenu({
  chatId,
  folderId,
  onRenameRequest,
  trigger,
  triggerClassName = TRIGGER_CLASS,
  triggerLabel = "Más opciones",
  placement,
}: {
  chatId: string;
  folderId: string | null;
  onRenameRequest: () => void;
  /** F10.6.2: lo que se ve en el disparador; sin él, "···". */
  trigger?: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
  placement?: Placement;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const chats = useChatsStore((s) => s.chats);
  const archive = useChatsStore((s) => s.archive);
  const setPinned = useChatsStore((s) => s.setPinned);
  const [showMove, setShowMove] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  // F12.9 PR7: el enlace público (ADR-034).
  const shared = useChatsStore((s) => isShared(s, chatId));
  const [sharing, setSharing] = useState<ShareMode | null>(null);
  const [stopping, setStopping] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [pinning, setPinning] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  // F11 PR7b: "Continuar en Telegram". Sin bot en el servidor (o sin saber
  // todavía), no se ofrece.
  const telegramState = useTelegramLinkStore((s) => s.status?.state);
  const continueChat = useTelegramLinkStore((s) => s.continueChat);
  const [continuing, setContinuing] = useState(false);

  const chat = chats?.find((c) => c.id === chatId);
  const title = chat?.title ?? "";
  const isPinned = chat?.pinnedAt != null;
  // `chats` solo trae los NO archivados. Si el chat no está ahí, o es
  // archivado (se llega desde /chats/archivados) o la lista todavía no
  // cargó — en ninguno de los dos casos tiene sentido ofrecer "Fijar":
  // el backend responde 409 para un archivado y el usuario no vería nada.
  const canPin = chat !== undefined;
  const isCurrentChat = location.pathname === `/chats/${chatId}`;

  async function handleTogglePin() {
    setPinning(true);
    setPinError(null);
    try {
      await setPinned(chatId, !isPinned);
    } catch (err) {
      // Mismo criterio que handleArchive: un fallo se muestra, no se
      // traga como unhandled rejection.
      setPinError(err instanceof ApiError ? err.message : "No se pudo fijar.");
    } finally {
      setPinning(false);
    }
  }

  async function handleContinueInTelegram() {
    setContinuing(true);
    try {
      const { url } = await continueChat(chatId);
      showToast({
        tone: "success",
        title: "Listo: este chat ya está en Telegram",
        description: "Lo encuentras como tema en el bot.",
        link: { label: "Abrir Telegram", href: url },
        durationMs: 8000,
      });
    } catch (err) {
      showToast({
        title: "No se pudo abrir en Telegram",
        description: err instanceof ApiError ? err.message : "Inténtalo de nuevo en un rato.",
      });
    } finally {
      setContinuing(false);
    }
  }

  async function handleArchive() {
    setArchiving(true);
    setArchiveError(null);
    try {
      await archive(chatId);
      if (isCurrentChat) void navigate("/chats");
    } catch {
      setArchiveError("No se pudo archivar.");
    } finally {
      setArchiving(false);
    }
  }

  return (
    <>
      <Menu placement={placement}>
        <Menu.Trigger aria-label={triggerLabel} className={triggerClassName}>
          {trigger ?? <MoreHorizontal size={16} strokeWidth={1.75} />}
        </Menu.Trigger>
        <Menu.Content className={CONTENT_CLASS}>
          {canPin && (
            <Menu.Item
              onClick={() => void handleTogglePin()}
              disabled={pinning}
              className={ITEM_CLASS}
            >
              {isPinned ? (
                <PinOff size={13} strokeWidth={1.75} />
              ) : (
                <Pin size={13} strokeWidth={1.75} />
              )}
              {isPinned ? "Quitar de fijados" : "Fijar"}
            </Menu.Item>
          )}
          {pinError && <p className="px-2.5 py-1 text-[11px] text-error">{pinError}</p>}
          <Menu.Item onClick={onRenameRequest} className={ITEM_CLASS}>
            <Pencil size={13} strokeWidth={1.75} />
            Renombrar
          </Menu.Item>
          <Menu.Item onClick={() => setShowMove(true)} className={ITEM_CLASS}>
            <FolderInput size={13} strokeWidth={1.75} />
            Mover a carpeta
          </Menu.Item>
          {/* F11 PR7b (Claude Design "Chat Telegram" §2.2). Sin Telegram
              conectado lleva a Configuración; un chat archivado no se ofrece
              (mismo criterio que Fijar). */}
          {canPin && telegramState && telegramState !== "unavailable" && (
            <Menu.Item
              {...(telegramState === "connected"
                ? { onClick: () => void handleContinueInTelegram() }
                : { href: "/configuracion/canales" })}
              disabled={continuing}
              className={`${ITEM_CLASS} items-start`}
            >
              <Send size={13} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span className="flex flex-col">
                {continuing ? "Abriendo en Telegram…" : "Continuar en Telegram"}
                <span className="text-[11px] leading-snug text-fg-muted">
                  {telegramState === "connected"
                    ? "Abre este chat como tema del bot"
                    : "Primero conecta Telegram en Configuración"}
                </span>
              </span>
            </Menu.Item>
          )}
          {shared ? (
            <>
              <Menu.Item onClick={() => setSharing("view")} className={ITEM_CLASS}>
                <Link2 size={13} strokeWidth={1.75} />
                Ver enlace
              </Menu.Item>
              <Menu.Item onClick={() => setSharing("update")} className={ITEM_CLASS}>
                <RefreshCw size={13} strokeWidth={1.75} />
                Actualizar enlace
              </Menu.Item>
              <Menu.Item onClick={() => setStopping(true)} className={ITEM_CLASS}>
                <Unlink size={13} strokeWidth={1.75} />
                Dejar de compartir
              </Menu.Item>
            </>
          ) : (
            <Menu.Item onClick={() => setSharing("share")} className={ITEM_CLASS}>
              <Link2 size={13} strokeWidth={1.75} />
              Compartir
            </Menu.Item>
          )}
          <Menu.Item disabled title="Próximamente" className={`${ITEM_CLASS} text-fg-muted`}>
            <Download size={13} strokeWidth={1.75} />
            Exportar
          </Menu.Item>
          <Menu.Item
            onClick={() => void handleArchive()}
            disabled={archiving}
            className={ITEM_CLASS}
          >
            <Archive size={13} strokeWidth={1.75} />
            {archiving ? "Archivando…" : "Archivar"}
          </Menu.Item>
          {archiveError && <p className="px-2.5 py-1 text-[11px] text-error">{archiveError}</p>}
          <div className="my-1 h-px bg-line" />
          <Menu.Item
            onClick={() => setShowDelete(true)}
            className={`${ITEM_CLASS} text-error hover:bg-error-bg`}
          >
            <Trash2 size={13} strokeWidth={1.75} />
            Eliminar
          </Menu.Item>
        </Menu.Content>
      </Menu>

      {showMove && (
        <ModalMoveToFolder
          chatId={chatId}
          chatTitle={title}
          currentFolderId={folderId}
          onClose={() => setShowMove(false)}
          onMoved={() => setShowMove(false)}
        />
      )}
      {sharing && (
        <ModalCompartir chatId={chatId} mode={sharing} onClose={() => setSharing(null)} />
      )}
      {stopping && (
        <ModalDejarDeCompartir
          chatId={chatId}
          onClose={() => setStopping(false)}
          onStopped={() => setStopping(false)}
        />
      )}
      {showDelete && (
        <ModalDeleteChat
          chatId={chatId}
          onClose={() => setShowDelete(false)}
          onDeleted={() => {
            if (isCurrentChat) void navigate("/chats");
          }}
        />
      )}
    </>
  );
}
