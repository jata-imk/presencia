import {
  Check,
  Loader2,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Plus,
  ScrollText,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  FOLDER_INSTRUCTIONS_MAX,
  type ChatSummary,
  type FolderDto,
  type UpdateFolderBody,
} from "@presencia/shared";
import { FOLDER_ICONS } from "../components/folders/FolderIconPicker.js";
import { ModalDeleteFolder } from "../components/folders/ModalDeleteFolder.js";
import { Campo, Seccion, SkeletonDePagina } from "../components/configuracion/primitivas.js";
import { buttonClass } from "../components/ui/Button.js";
import { Menu, MENU_ITEM_CLASS } from "../components/ui/Menu.js";
import { Textarea } from "../components/ui/Textarea.js";
import { ApiError } from "../lib/api.js";
import { haceCuanto } from "../lib/relative-time.js";
import { useAutoguardado } from "../lib/use-autoguardado.js";
import { useChatsStore } from "../stores/chats-store.js";
import { useFoldersStore } from "../stores/folders-store.js";

// La pantalla de una carpeta (F12.7 PR2): su nombre e ícono, las
// instrucciones que viajan en cada turno de sus chats (PR1), con qué voz
// escriben, sus chats y «Nuevo chat en esta carpeta». La voz propia llega en
// el PR3, y la memoria «solo esta carpeta», con su interruptor, en el PR4.
//
// Se arma con las piezas de Configuración (Seccion, Campo, autoguardado):
// es el mismo tipo de pantalla, ajustar algo que se guarda solo, aunque vive
// dentro del shell de la app, con el sidebar donde está la carpeta.
//
// La carpeta sale de la lista que ya tiene el sidebar (GET /folders trae
// todo), y sus chats, de la de chats: cero requests nuevos para pintarla.

const TOPE = FOLDER_INSTRUCTIONS_MAX.toLocaleString("es-MX");

export function CarpetaPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const folders = useFoldersStore((s) => s.folders);
  const loadFailed = useFoldersStore((s) => s.loadFailed);
  const refreshFolders = useFoldersStore((s) => s.refresh);
  const chats = useChatsStore((s) => s.chats);
  const refreshChats = useChatsStore((s) => s.refresh);
  // Al confirmar el borrado, la carpeta sale de la lista antes de navegar:
  // el modal vive aquí, con la copia de la carpeta, para que no se desmonte
  // a media confirmación ni asome "Esta carpeta ya no existe".
  const [deleting, setDeleting] = useState<FolderDto | null>(null);

  useEffect(() => {
    if (!folders) void refreshFolders();
  }, [folders, refreshFolders]);
  useEffect(() => {
    if (!chats) void refreshChats();
  }, [chats, refreshChats]);

  const folder = folders?.find((f) => f.id === id);
  const folderChats = chats?.filter((c) => c.folderId === id) ?? null;

  let content;
  if (folders === null) {
    content = loadFailed ? (
      <NoCargo
        mensaje="No pudimos cargar tus carpetas."
        onRetry={refreshFolders}
        className="rounded-lg border border-line bg-card p-6"
      />
    ) : (
      <SkeletonDePagina />
    );
  } else if (folder) {
    content = (
      // key: el autoguardado y lo escrito son de UNA carpeta. Pasar de una a
      // otra (sidebar, buscador) sin desmontar mandaría lo pendiente de la
      // anterior a la nueva.
      <PantallaDeCarpeta
        key={folder.id}
        folder={folder}
        chats={folderChats}
        onDeleteRequest={() => setDeleting(folder)}
      />
    );
  } else if (!deleting) content = <CarpetaQueNoExiste />;

  return (
    <div className="mx-auto w-full max-w-(--content-max-w) px-4 py-6 md:px-6">
      {content}
      {deleting && (
        <ModalDeleteFolder
          folderId={deleting.id}
          folderName={deleting.name}
          chatCount={deleting.chatCount}
          onClose={() => setDeleting(null)}
          onDeleted={() => void navigate("/chats", { replace: true })}
        />
      )}
    </div>
  );
}

/**
 * Una carga que falló, con «Reintentar». Sin esto la pantalla se quedaba en
 * esqueleto para siempre: los stores no vuelven a pedir solos.
 */
function NoCargo({
  mensaje,
  onRetry,
  className = "",
}: {
  mensaje: string;
  onRetry: () => Promise<void>;
  className?: string;
}) {
  const [retrying, setRetrying] = useState(false);
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <p role="alert" className="text-sm text-error-fg">
        {mensaje}
      </p>
      <button
        type="button"
        disabled={retrying}
        onClick={() => {
          setRetrying(true);
          void onRetry().finally(() => setRetrying(false));
        }}
        className={buttonClass("secondary")}
      >
        {retrying ? "Reintentando…" : "Reintentar"}
      </button>
    </div>
  );
}

function CarpetaQueNoExiste() {
  return (
    <div className="rounded-lg border border-line bg-card p-6 text-center">
      <p className="font-display text-md font-semibold text-fg">Esta carpeta ya no existe</p>
      <p className="mt-1 text-sm text-fg-secondary">Pudo haberse eliminado en otra pestaña.</p>
      <Link to="/chats" className={`${buttonClass("secondary")} mt-4 inline-block`}>
        Ir a Chats
      </Link>
    </div>
  );
}

function PantallaDeCarpeta({
  folder,
  chats,
  onDeleteRequest,
}: {
  folder: FolderDto;
  chats: ChatSummary[] | null;
  onDeleteRequest: () => void;
}) {
  const update = useFoldersStore((s) => s.update);
  // Lo escrito vive aquí y no en el store: la respuesta del PATCH actualiza
  // la carpeta de la lista, y pisar la caja con ella borraría lo que se
  // tecleó mientras viajaba.
  const [instructions, setInstructions] = useState(folder.instructions ?? "");

  const auto = useAutoguardado<UpdateFolderBody>({
    combinar: (anterior, nuevo) => ({ ...anterior, ...nuevo }),
    enviar: async (parche) => {
      await update(folder.id, parche);
    },
  });

  return (
    <>
      <Encabezado folder={folder} onDeleteRequest={onDeleteRequest} />

      <Seccion
        icono={ScrollText}
        titulo="Instrucciones"
        subtitulo="Lo que el asistente debe saber y seguir en los chats de esta carpeta."
      >
        <Campo
          label="Instrucciones de la carpeta"
          htmlFor="folder-instructions"
          estado={auto.estado("instructions")}
          hint={
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Mandan sobre tu Voz de marca y tus datos fijos. El asistente sigue tuteando y nunca
                inventa datos.
              </span>
              <span className="tabular-nums">
                {instructions.length.toLocaleString("es-MX")} / {TOPE}
              </span>
            </span>
          }
        >
          <Textarea
            id="folder-instructions"
            maxLength={FOLDER_INSTRUCTIONS_MAX}
            value={instructions}
            onChange={(e) => {
              setInstructions(e.target.value);
              // "" -> null: vaciarlas es quitarlas.
              auto.programar("instructions", { instructions: e.target.value.trim() || null });
            }}
            rows={6}
            placeholder="Ej. Es la cuenta de Café La Ceiba, una cafetería en Mérida. Su WhatsApp es 999 555 0101 y sus posts cierran con #CaféLaCeiba."
          />
        </Campo>
      </Seccion>

      <Seccion icono={Mic} titulo="Voz">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">Usa tu Voz de marca</p>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">
              Sus chats escriben como tú. Si algo choca, mandan las instrucciones de la carpeta.
            </p>
          </div>
          <Link
            to="/configuracion/voz-de-marca"
            className="shrink-0 text-sm font-semibold text-accent hover:underline"
          >
            Ver tu Voz de marca
          </Link>
        </div>
      </Seccion>

      <Seccion
        icono={MessageSquare}
        titulo="Chats"
        accion={
          chats && chats.length > 0 ? (
            <span className="text-xs text-fg-muted tabular-nums">{chats.length}</span>
          ) : undefined
        }
      >
        <ListaDeChats chats={chats} />
      </Seccion>
    </>
  );
}

function Encabezado({
  folder,
  onDeleteRequest,
}: {
  folder: FolderDto;
  onDeleteRequest: () => void;
}) {
  const update = useFoldersStore((s) => s.update);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(folder.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(patch: UpdateFolderBody): Promise<boolean> {
    setError(null);
    try {
      await update(folder.id, patch);
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar el cambio.");
      return false;
    }
  }

  async function commitName() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === folder.name) {
      setEditing(false);
      return;
    }
    setSaving(true);
    const ok = await save({ name: trimmed });
    setSaving(false);
    if (ok) setEditing(false);
  }

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {/* El ícono es su propio botón: abre la grilla de emojis. */}
          <Menu placement="bottom-start">
            <Menu.Trigger
              aria-label="Cambiar ícono de la carpeta"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-tint-plum text-xl transition-colors hover:bg-secondary-hover"
            >
              {folder.icon ?? "📁"}
            </Menu.Trigger>
            {/* La piel de MENU_CONTENT_CLASS sin su ancho fijo: la grilla se
                mide sola. */}
            <Menu.Content className="grid grid-cols-6 gap-1 rounded-xl border border-line bg-card p-1.5 shadow-lg outline-none">
              {FOLDER_ICONS.map((icon) => (
                <Menu.Item
                  key={icon}
                  onClick={() => {
                    if (icon !== folder.icon) void save({ icon });
                  }}
                  title={icon === folder.icon ? "Ícono actual" : undefined}
                  className={`flex size-9 items-center justify-center rounded-lg text-lg transition-colors hover:bg-secondary-hover data-[active]:bg-secondary-hover ${
                    icon === folder.icon ? "bg-tint-plum ring-2 ring-line-focus" : ""
                  }`}
                >
                  {icon}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu>

          {editing ? (
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <input
                autoFocus
                aria-label="Nombre de la carpeta"
                onFocus={(e) => e.currentTarget.select()}
                value={draft}
                maxLength={80}
                disabled={saving}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void commitName();
                  if (e.key === "Escape") {
                    setEditing(false);
                    setError(null);
                  }
                }}
                className="min-w-0 flex-1 rounded-md border-[1.5px] border-line-focus bg-card px-2 py-1 font-display text-xl font-bold text-fg outline-none disabled:opacity-60"
              />
              {saving ? (
                <Loader2 size={16} className="shrink-0 animate-spin text-fg-muted" aria-hidden />
              ) : (
                <>
                  <button
                    type="button"
                    aria-label="Guardar nombre"
                    onClick={() => void commitName()}
                    className="shrink-0 rounded-md p-1 text-success hover:bg-secondary-hover"
                  >
                    <Check size={16} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancelar"
                    onClick={() => {
                      setEditing(false);
                      setError(null);
                    }}
                    className="shrink-0 rounded-md p-1 text-fg-muted hover:bg-secondary-hover"
                  >
                    <X size={16} strokeWidth={2} />
                  </button>
                </>
              )}
            </div>
          ) : (
            <h1 className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  setDraft(folder.name);
                  setEditing(true);
                }}
                title="Cambiar nombre"
                className="block max-w-full truncate rounded-md px-1 text-left font-display text-xl font-bold text-fg transition-colors hover:bg-secondary-hover"
              >
                {folder.name}
              </button>
            </h1>
          )}

          <Menu>
            <Menu.Trigger
              aria-label="Opciones de la carpeta"
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-secondary-hover"
            >
              <MoreHorizontal size={18} strokeWidth={1.75} />
            </Menu.Trigger>
            <Menu.Content>
              <Menu.Item
                onClick={onDeleteRequest}
                className={`${MENU_ITEM_CLASS} text-error hover:bg-error-bg data-[active]:bg-error-bg`}
              >
                <Trash2 size={14} strokeWidth={1.75} />
                Eliminar carpeta
              </Menu.Item>
            </Menu.Content>
          </Menu>
        </div>

        <Link
          to={`/chats?carpeta=${folder.id}`}
          className={`${buttonClass("primary")} inline-flex w-full items-center justify-center gap-1.5 sm:w-auto`}
        >
          <Plus size={15} strokeWidth={2.25} aria-hidden />
          Nuevo chat en esta carpeta
        </Link>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error-fg">
          {error}
        </p>
      )}
    </div>
  );
}

function ListaDeChats({ chats }: { chats: ChatSummary[] | null }) {
  const chatsError = useChatsStore((s) => s.error);
  const refreshChats = useChatsStore((s) => s.refresh);
  if (chats === null && chatsError) {
    return <NoCargo mensaje={chatsError} onRetry={refreshChats} />;
  }
  if (chats === null) {
    return (
      <div aria-busy="true" aria-label="Cargando los chats" className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-10 rounded-md" />
        ))}
      </div>
    );
  }
  if (chats.length === 0) {
    return (
      <p className="text-sm text-fg-muted">
        Todavía no hay chats aquí. Los que empieces en esta carpeta, o muevas a ella, usan sus
        instrucciones.
      </p>
    );
  }
  return (
    <ul className="-my-1 divide-y divide-line">
      {chats.map((chat) => (
        <li key={chat.id}>
          {/* truncate en el span interno, no en el Link: mismo arreglo del
              anillo de foco recortado que ChatListItem y Archivados. */}
          <Link
            to={`/chats/${chat.id}`}
            className="flex items-center gap-3 rounded-md px-1 py-2.5 transition-colors hover:bg-secondary-hover"
          >
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">
              {chat.title}
            </span>
            <span className="shrink-0 text-xs text-fg-muted">
              {haceCuanto(chat.lastMessageAt ?? chat.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
