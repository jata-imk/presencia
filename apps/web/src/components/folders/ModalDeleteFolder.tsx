import { useEffect, useState } from "react";
import { fetchFolderFiles } from "../../lib/folders/folder-files-api.js";
import { documentCount } from "../../lib/folders/folder-files.js";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal.js";
import { Toggle } from "../ui/Toggle.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { useFoldersStore } from "../../stores/folders-store.js";

// F12.7: eliminar una carpeta desde su pantalla. Sus chats no se borran:
// `chats.folder_id` es onDelete "set null" (schema.ts), así que vuelven a
// Recientes. Las instrucciones y la voz propia sí se van con la carpeta.
//
// Con memoria propia (PR4) hay que decidir qué pasa con lo que se dijo ahí:
// fuera de la carpeta, sus chats se recordarían como cualquier otro. El switch
// entra prendido (olvidar): lo aislado no se abre por borrar la carpeta (Jose,
// 2026-12-19).
//
// Sus documentos se borran con ella y sus imágenes se quedan en Biblioteca
// (PR5). `fileCount` junta los dos, así que para decir cuántos se pierden se
// pide la lista al abrir.

/** Qué pasa con sus documentos. `documents` es null mientras no se sabe cuántos son. */
function documentsLine(documents: number | null, fileCount: number): string | null {
  if (documents === null) {
    return fileCount > 0 ? "También se eliminan los documentos que le hayas subido." : null;
  }
  if (documents === 0) return null;
  return documents === 1
    ? "También se elimina su documento."
    : `También se eliminan sus ${String(documents)} documentos.`;
}

export function ModalDeleteFolder({
  folderId,
  folderName,
  chatCount,
  fileCount,
  hasVoice,
  isolated,
  onClose,
  onDeleted,
}: {
  folderId: string;
  folderName: string;
  chatCount: number;
  /** Documentos e imágenes juntos. */
  fileCount: number;
  /** Tiene voz propia: se borra con ella. */
  hasVoice: boolean;
  /** Su memoria es solo de la carpeta: se pregunta qué hacer con ella. */
  isolated: boolean;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const remove = useFoldersStore((s) => s.remove);
  const refreshChats = useChatsStore((s) => s.refresh);
  const [forget, setForget] = useState(true);
  const [documents, setDocuments] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetchFolderFiles(folderId)
      .then((files) => {
        if (alive) setDocuments(documentCount(files));
      })
      // Se queda el aviso sin número.
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [folderId]);

  return (
    <ConfirmDeleteModal
      titleId="delete-folder-title"
      title={`¿Eliminar «${folderName}»?`}
      description={
        <>
          {hasVoice
            ? "Se borran la carpeta, sus instrucciones y su voz propia."
            : "Se borran la carpeta y sus instrucciones."}{" "}
          {documentsLine(documents, fileCount)}
        </>
      }
      warning={
        chatCount === 0
          ? undefined
          : chatCount === 1
            ? "Su conversación no se borra: vuelve a Recientes y ya no usa el contexto de la carpeta."
            : `Sus ${String(chatCount)} conversaciones no se borran: vuelven a Recientes y ya no usan el contexto de la carpeta.`
      }
      errorFallback="No se pudo eliminar la carpeta."
      onClose={onClose}
      onConfirm={async () => {
        await remove(folderId, isolated ? (forget ? "forget" : "share") : undefined);
        // Los chats que tenía siguen en la lista con su folderId viejo: hasta
        // pedirlos de nuevo, no saldrían ni en la carpeta ni en Recientes.
        await refreshChats();
      }}
      onConfirmed={onDeleted}
    >
      {isolated && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-3.5 py-2.5">
          <div>
            <p className="text-sm font-semibold text-fg">Olvidar lo que se dijo en sus chats</p>
            <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
              {forget
                ? "Su memoria se borra y tus otros chats nunca la ven. No se puede deshacer."
                : "Tus otros chats van a poder recordar lo que se dijo en ellos."}
            </p>
          </div>
          <Toggle
            checked={forget}
            onChange={setForget}
            label="Olvidar lo que se dijo en sus chats"
          />
        </div>
      )}
    </ConfirmDeleteModal>
  );
}
