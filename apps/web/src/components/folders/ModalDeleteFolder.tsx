import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal.js";
import { useChatsStore } from "../../stores/chats-store.js";
import { useFoldersStore } from "../../stores/folders-store.js";

// F12.7: eliminar una carpeta desde su pantalla. Sus chats no se borran:
// `chats.folder_id` es onDelete "set null" (schema.ts), así que vuelven a
// Recientes. Las instrucciones y la voz propia sí se van con la carpeta.
export function ModalDeleteFolder({
  folderId,
  folderName,
  chatCount,
  hasVoice,
  onClose,
  onDeleted,
}: {
  folderId: string;
  folderName: string;
  chatCount: number;
  /** Tiene voz propia: se borra con ella. */
  hasVoice: boolean;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const remove = useFoldersStore((s) => s.remove);
  const refreshChats = useChatsStore((s) => s.refresh);

  return (
    <ConfirmDeleteModal
      titleId="delete-folder-title"
      title={`¿Eliminar «${folderName}»?`}
      description={
        hasVoice
          ? "Se borran la carpeta, sus instrucciones y su voz propia."
          : "Se borran la carpeta y sus instrucciones."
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
        await remove(folderId);
        // Los chats que tenía siguen en la lista con su folderId viejo: hasta
        // pedirlos de nuevo, no saldrían ni en la carpeta ni en Recientes.
        await refreshChats();
      }}
      onConfirmed={onDeleted}
    />
  );
}
