import { ChevronDown, Lock } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { FolderDto } from "@presencia/shared";
import { useMemoryEnabled } from "../../lib/use-memory-enabled.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { useFoldersStore } from "../../stores/folders-store.js";

// Con qué contexto escribe este chat (F12.7 PR4, presencia-chat.md "El banner
// de contexto"): una línea fija arriba del hilo, solo si el chat está en una
// carpeta. Siempre entra plegada; abierta dice qué instrucciones, qué voz y qué
// memoria usa. Va fuera de la caja que hace scroll: el chat abre hasta abajo, y
// dentro nunca se vería en uno largo.
//
// Las dos listas las pide ChatCrumb (la Topbar del chat). Como ahí, un chat
// archivado no está en la lista y no muestra su carpeta.

export function BannerDeCarpeta({ chatId }: { chatId: string }) {
  const folderId = useChatsStore((s) => s.chats?.find((c) => c.id === chatId)?.folderId ?? null);
  const folder = useFoldersStore((s) =>
    folderId ? s.folders?.find((f) => f.id === folderId) : undefined,
  );
  return folder ? <Franja folder={folder} /> : null;
}

function Franja({ folder }: { folder: FolderDto }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const memoryEnabled = useMemoryEnabled();
  const isolated = folder.memoryScope === "folder";
  const ownVoice = folder.brandVoiceId !== null;
  const memory =
    memoryEnabled === false
      ? { short: "memoria apagada", long: "Apagada en tu Voz de marca: no recuerda otros chats." }
      : isolated
        ? {
            short: "memoria solo de esta carpeta",
            long: "Solo de esta carpeta: recuerda sus chats, y los demás no ven nada de aquí.",
          }
        : { short: "memoria compartida", long: "Compartida con tus otros chats." };

  return (
    <section
      aria-label="Contexto de la carpeta"
      className="shrink-0 border-b border-line-subtle bg-surface"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="mx-auto flex h-9 w-full max-w-[732px] items-center gap-1.5 px-4 text-left text-xs text-fg-secondary transition-colors hover:text-fg"
      >
        <span aria-hidden>{folder.icon ?? "📁"}</span>
        <span className="min-w-0 truncate font-semibold text-fg">{folder.name}</span>
        {/* En el cel no cabe el detalle: queda el candado, y lo demás al abrir. */}
        <span className="hidden shrink-0 sm:inline">
          · {ownVoice ? "voz propia" : "tu Voz de marca"} · {memory.short}
        </span>
        {isolated && memoryEnabled !== false && (
          <Lock
            size={12}
            strokeWidth={2}
            className="shrink-0 text-fg-muted sm:hidden"
            aria-label="Memoria solo de esta carpeta"
          />
        )}
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden
          className={`ml-auto shrink-0 text-fg-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          id={panelId}
          className="mx-auto flex max-h-60 w-full max-w-[732px] flex-col gap-2.5 overflow-y-auto px-4 pt-1.5 pb-3 text-[12.5px] leading-snug"
        >
          <dl className="flex flex-col gap-2.5">
            <Dato titulo="Instrucciones">
              {folder.instructions ? (
                <span className="line-clamp-4">{folder.instructions}</span>
              ) : (
                <span className="text-fg-muted">Todavía no tiene.</span>
              )}
            </Dato>
            <Dato titulo="Voz">{ownVoice ? "La propia de esta carpeta." : "Tu Voz de marca."}</Dato>
            <Dato titulo="Memoria">{memory.long}</Dato>
          </dl>
          <Link
            to={`/carpetas/${folder.id}`}
            className="self-start font-semibold text-accent hover:underline"
          >
            Ver carpeta
          </Link>
        </div>
      )}
    </section>
  );
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="shrink-0 text-fg-secondary sm:w-24">{titulo}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}
