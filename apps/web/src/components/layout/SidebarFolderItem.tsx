import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId } from "react";
import { Link, useLocation } from "react-router";
import type { ChatSummary, FolderDto } from "@presencia/shared";
import { ChatListItem } from "./ChatListItem.js";
import { folderPath } from "../../lib/folders/folder-tabs.js";
import { collapseSection } from "../../lib/motion.js";

// Fila de carpeta del sidebar, con su sublista desplegable (F6.5 PR3).
// Antes, hacer click en una carpeta REEMPLAZABA la lista entera de
// Recientes (el título cambiaba y aparecía una X para volver); ahora se
// expande en su lugar y Recientes sigue abajo.
//
// Los chats no se piden: chats-store ya trae todos los no archivados con
// su folderId y GET /chats no tiene LIMIT — el agrupado se hace en memoria
// en SidebarNav, así que expandir una carpeta cuesta cero requests.
export function SidebarFolderItem({
  folder,
  chats,
  expanded,
  onToggle,
  onOpen,
  onNavigate,
}: {
  folder: FolderDto;
  chats: ChatSummary[];
  expanded: boolean;
  onToggle: () => void;
  /** Al abrir su pantalla: la carpeta queda expandida. */
  onOpen: () => void;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const listId = useId();

  // F12.7: en su pantalla no hay chat abierto, así que la carpeta sí se pinta
  // como "estás aquí" (no se encima con el resaltado de un chat).
  const path = folderPath(folder.id);
  const onScreen = location.pathname === path;
  const here = onScreen || location.pathname.startsWith(`${path}/`);

  return (
    <li>
      {/* F12.7: dos blancos en la fila, como los proyectos de ChatGPT. El
          chevron solo expande o pliega; el nombre abre la pantalla de la
          carpeta (y la expande, para ver sus chats debajo). Mismo manejo de
          anillo de foco que ChatListItem: uno por fila, en el Link. */}
      <div
        // F10.6.2: la carpeta expandida no se pinta (era bg-tint-plum, el
        // mismo del chat activo, y los dos fondos se encimaban). Como en
        // ChatGPT: la carpeta es un encabezado, y el resaltado es del chat
        // activo, o de la carpeta cuando estás en su pantalla. Mismo tamaño
        // de letra que sus chats.
        className={`flex items-center rounded-md text-[13px] font-medium transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-line-focus ${
          here ? "bg-tint-plum text-brand" : "text-fg hover:bg-secondary-hover"
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={listId}
          aria-label={expanded ? `Plegar ${folder.name}` : `Expandir ${folder.name}`}
          className="flex shrink-0 items-center self-stretch rounded-md py-1.5 pr-1 pl-2.5 text-fg-muted transition-colors hover:text-fg"
        >
          <ChevronRight
            size={12}
            strokeWidth={2.25}
            aria-hidden="true"
            className={`transition-transform duration-(--duration-fast) ease-(--ease-out) ${
              expanded ? "rotate-90" : ""
            }`}
          />
        </button>
        <Link
          to={path}
          // Ya en su pantalla, regresa a la primera tab. Cambiar de tab no se
          // apila en el historial (carpeta.tsx), y esto tampoco.
          replace={onScreen}
          onClick={() => {
            onOpen();
            onNavigate?.();
          }}
          aria-current={here ? "page" : undefined}
          className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pr-2.5 pl-0.5 focus-visible:shadow-none"
        >
          {/* Los emojis de carpeta los elige el usuario: son iconos
              personalizables, no cromo de navegación (overview §"Nunca
              emojis en chrome de navegación"). */}
          <span className="shrink-0">{folder.icon ?? "📁"}</span>
          <span className="min-w-0 flex-1 truncate">{folder.name}</span>
          <span className="shrink-0 text-[10px] text-fg-muted tabular-nums">
            {folder.chatCount}
          </span>
        </Link>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={listId}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={collapseSection}
            className="overflow-hidden"
          >
            <ul className="pl-3">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <ChatListItem
                    chat={chat}
                    active={location.pathname === `/chats/${chat.id}`}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
              {chats.length === 0 && (
                <li className="px-2.5 py-1.5 text-[11px] text-fg-muted">
                  Esta carpeta está vacía.
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
