import {
  Check,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Plus,
  ScrollText,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  FOLDER_INSTRUCTIONS_MAX,
  type ChatSummary,
  type FolderDto,
  type UpdateFolderBody,
} from "@presencia/shared";
import { FOLDER_ICONS } from "../components/folders/FolderIconPicker.js";
import { SeccionDeArchivos } from "../components/folders/ArchivosDeCarpeta.js";
import { CarpetaQueNoExiste, NoCargo } from "../components/folders/EstadosDeCarpeta.js";
import { MemoriaDeCarpeta } from "../components/folders/MemoriaDeCarpeta.js";
import { ModalDeleteFolder } from "../components/folders/ModalDeleteFolder.js";
import { VozDeCarpeta } from "../components/folders/VozDeCarpeta.js";
import { Campo, Seccion, SkeletonDePagina } from "../components/configuracion/primitivas.js";
import { buttonClass } from "../components/ui/Button.js";
import { Menu, MENU_ITEM_CLASS } from "../components/ui/Menu.js";
import { TabPanel, Tabs } from "../components/ui/Tabs.js";
import { Textarea } from "../components/ui/Textarea.js";
import { ApiError } from "../lib/api.js";
import {
  FOLDER_TABS,
  readFolderTab,
  writeFolderTab,
  type FolderTab,
} from "../lib/folders/folder-tabs.js";
import { useFolderFiles } from "../lib/folders/use-folder-files.js";
import { haceCuanto } from "../lib/relative-time.js";
import { useAutoguardado } from "../lib/use-autoguardado.js";
import { useChatsStore } from "../stores/chats-store.js";
import { useFoldersStore } from "../stores/folders-store.js";

// La pantalla de una carpeta (F12.7 PR2): su nombre e ícono, «Nuevo chat en
// esta carpeta» y, en tabs, sus chats, las instrucciones que viajan en cada
// turno de ellos (PR1), los archivos que el asistente puede abrir (PR5b), con
// qué voz escriben (la del creator o una propia, PR3) y con quién comparten
// memoria (PR4). Abre en Chats: apilada, la configuración los enterraba.
//
// Se arma con las piezas de Configuración (Seccion, Campo, autoguardado):
// es el mismo tipo de pantalla, ajustar algo que se guarda solo, aunque vive
// dentro del shell de la app, con el sidebar donde está la carpeta.
//
// La carpeta sale de la lista que ya tiene el sidebar (GET /folders trae
// todo), y sus chats, de la de chats. Aparte se piden sus archivos y la voz
// propia, si la tiene, para resumirla.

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
    <div className="mx-auto w-full max-w-[calc(var(--content-max-w)+3rem)] px-4 py-6 md:px-6">
      {content}
      {deleting && (
        <ModalDeleteFolder
          folderId={deleting.id}
          folderName={deleting.name}
          chatCount={deleting.chatCount}
          fileCount={deleting.fileCount}
          hasVoice={deleting.brandVoiceId !== null}
          isolated={deleting.memoryScope === "folder"}
          onClose={() => setDeleting(null)}
          onDeleted={() => void navigate("/chats", { replace: true })}
        />
      )}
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
  const idBase = useId();
  const [params, setParams] = useSearchParams();
  const tab = readFolderTab(params);
  // `replace`, como la lente de Analíticas: cambiar de tab no es navegar.
  // «Atrás» saca de la carpeta, y al volver de editar la voz o la memoria se
  // cae en la tab de donde se salió.
  function changeTab(next: FolderTab) {
    // Lo que falló en Voz o en Memoria ya se deshizo solo: visto el error, no
    // queda nada pendiente que marcar. Lo de Instrucciones y Archivos sí.
    if (tab === "voz") setVoiceError(null);
    if (tab === "memoria") setMemoryError(null);
    setParams((current) => writeFolderTab(current, next), { replace: true });
  }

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
  const archivos = useFolderFiles(folder.id);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [memoryError, setMemoryError] = useState<string | null>(null);

  // El aviso de cada tab: lo que el creator pidió ahí y no se pudo, porque el
  // error pudo salir mientras veía otra. Por eso esos errores viven aquí y no
  // en su tarjeta. Van todas las tabs, para que una nueva decida el suyo; Chats
  // no guarda nada.
  const alerts: Record<FolderTab, string | false> = {
    chats: false,
    instrucciones: auto.estado("instructions")?.tipo === "error" && "no se guardaron",
    archivos: archivos.uploads.some((u) => u.status === "error") && "algo no se subió",
    voz: voiceError !== null && "no se creó",
    memoria: memoryError !== null && "no se guardó el cambio",
  };
  const panel = (id: FolderTab) => ({ idBase, id, active: tab === id });

  return (
    <>
      <Encabezado folder={folder} onDeleteRequest={onDeleteRequest} />

      <Tabs
        idBase={idBase}
        label="Secciones de la carpeta"
        tabs={FOLDER_TABS.map((t) => ({ ...t, alert: alerts[t.id] || undefined }))}
        active={tab}
        onChange={changeTab}
        className="mb-4"
      />

      <TabPanel {...panel("chats")}>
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
      </TabPanel>

      <TabPanel {...panel("instrucciones")}>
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
                  {folder.brandVoiceId
                    ? "Mandan sobre la voz de la carpeta y sus datos fijos."
                    : "Mandan sobre tu Voz de marca y tus datos fijos."}{" "}
                  El asistente sigue tuteando y nunca inventa datos.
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
      </TabPanel>

      <TabPanel {...panel("archivos")}>
        <SeccionDeArchivos folder={folder} archivos={archivos} />
      </TabPanel>

      <TabPanel {...panel("voz")}>
        <VozDeCarpeta folder={folder} error={voiceError} onError={setVoiceError} />
      </TabPanel>

      <TabPanel {...panel("memoria")}>
        <MemoriaDeCarpeta folder={folder} error={memoryError} onError={setMemoryError} />
      </TabPanel>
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
