import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { EncabezadoDePagina, SkeletonDePagina } from "../components/configuracion/primitivas.js";
import { CarpetaQueNoExiste, NoCargo } from "../components/folders/EstadosDeCarpeta.js";
import { EntradasDeMemoria } from "../components/memoria/EntradasDeMemoria.js";
import { ResumenDeMemoria } from "../components/memoria/ResumenDeMemoria.js";
import { buttonClass } from "../components/ui/Button.js";
import { folderPath } from "../lib/folders/folder-tabs.js";
import { useFoldersStore } from "../stores/folders-store.js";

// La memoria propia de una carpeta (F12.7 PR7): la misma pantalla que la del
// creator, con lo que se aprendió en sus chats. Solo si está aislada: lo de una
// compartida vive en la memoria del creator.

/** `entradas`: «Ver y editar lo que guardé», en vez del resumen. */
export function CarpetaMemoriaPage({ entradas = false }: { entradas?: boolean }) {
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
          to={entradas ? `/carpetas/${folder.id}/memoria` : folderPath(folder.id, "memoria")}
          className="mb-3 inline-flex max-w-full items-center gap-1.5 rounded-md text-sm font-semibold text-accent hover:underline"
        >
          <ArrowLeft size={15} strokeWidth={2} className="shrink-0" aria-hidden />
          <span className="truncate">{entradas ? `Memoria de ${folder.name}` : folder.name}</span>
        </Link>
        {folder.memoryScope === "folder" ? (
          <>
            <EncabezadoDePagina
              titulo={entradas ? `Lo que guardé de ${folder.name}` : `Memoria de ${folder.name}`}
              subtitulo={
                entradas
                  ? "De aquí sale su resumen, y esto es lo que uso en sus chats. Lo que tú escribas aquí, yo no lo cambio."
                  : "Lo que aprendí en los chats de esta carpeta. No sale de ella."
              }
            />
            {/* key: lo escrito y la respuesta son de UNA memoria. */}
            {entradas ? (
              <EntradasDeMemoria key={folder.id} folderId={folder.id} />
            ) : (
              <ResumenDeMemoria key={folder.id} folderId={folder.id} />
            )}
          </>
        ) : (
          <div className="rounded-lg border border-line bg-card p-6 text-center">
            <p className="font-display text-md font-semibold text-fg">
              Esta carpeta comparte tu memoria
            </p>
            <p className="mt-1 text-sm text-fg-secondary">
              Lo que se aprende en sus chats está con lo demás que recuerdo de ti.
            </p>
            <Link
              to="/configuracion/voz-de-marca/memoria"
              className={`${buttonClass("secondary")} mt-4 inline-block`}
            >
              Ver lo que recuerdo de ti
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
