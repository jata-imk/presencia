import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { EditorDeVoz } from "../components/configuracion/EditorDeVoz.js";
import { EncabezadoDePagina, SkeletonDePagina } from "../components/configuracion/primitivas.js";
import { CarpetaQueNoExiste, NoCargo } from "../components/folders/EstadosDeCarpeta.js";
import { buttonClass } from "../components/ui/Button.js";
import { folderPath } from "../lib/folders/folder-tabs.js";
import { useFoldersStore } from "../stores/folders-store.js";

// La voz propia de una carpeta (F12.7 PR3): el mismo editor de Configuración ›
// Voz de marca, sobre la voz de la carpeta. Se llega desde «Editar voz» en su
// pantalla, que es donde se crea y se quita.

export function CarpetaVozPage() {
  const { id = "" } = useParams();
  const folders = useFoldersStore((s) => s.folders);
  const loadFailed = useFoldersStore((s) => s.loadFailed);
  const refreshFolders = useFoldersStore((s) => s.refresh);

  useEffect(() => {
    if (!folders) void refreshFolders();
  }, [folders, refreshFolders]);

  const folder = folders?.find((f) => f.id === id);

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
  } else if (!folder) {
    content = <CarpetaQueNoExiste />;
  } else {
    content = (
      <>
        <Link
          to={folderPath(folder.id, "voz")}
          className="mb-3 inline-flex max-w-full items-center gap-1.5 rounded-md text-sm font-semibold text-accent hover:underline"
        >
          <ArrowLeft size={15} strokeWidth={2} className="shrink-0" aria-hidden />
          <span className="truncate">{folder.name}</span>
        </Link>
        {folder.brandVoiceId ? (
          <>
            <EncabezadoDePagina
              titulo={`Voz de ${folder.name}`}
              subtitulo="Así suenan los chats de esta carpeta. Lo que cambies aquí no toca tu Voz de marca."
            />
            {/* key: lo escrito y lo que falta por guardar son de UNA voz. */}
            <EditorDeVoz
              key={folder.brandVoiceId}
              destino={{ tipo: "carpeta", voiceId: folder.brandVoiceId, folderId: folder.id }}
            />
          </>
        ) : (
          <div className="rounded-lg border border-line bg-card p-6 text-center">
            <p className="font-display text-md font-semibold text-fg">
              Esta carpeta usa tu Voz de marca
            </p>
            <p className="mt-1 text-sm text-fg-secondary">
              Puedes darle una voz propia desde su pantalla.
            </p>
            <Link
              to={folderPath(folder.id, "voz")}
              className={`${buttonClass("secondary")} mt-4 inline-block`}
            >
              Ir a la carpeta
            </Link>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[calc(var(--content-max-w)+3rem)] px-4 py-6 md:px-6">
      {content}
    </div>
  );
}
