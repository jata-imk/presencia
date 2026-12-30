import { Unlink } from "lucide-react";
import { useChatsStore } from "../../stores/chats-store.js";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal.js";

/** F12.9 PR7: apagar el enlace público de un chat, desde su menú o desde Configuración. */
export function ModalDejarDeCompartir({
  chatId,
  onClose,
  onStopped,
}: {
  chatId: string;
  onClose: () => void;
  onStopped: () => void;
}) {
  const stopSharing = useChatsStore((s) => s.stopSharing);
  return (
    <ConfirmDeleteModal
      titleId="dejar-de-compartir-titulo"
      title="¿Dejar de compartir este chat?"
      description="El enlace deja de abrir en este momento, también para quien ya lo tiene. Si lo compartes otra vez, será un enlace nuevo."
      icon={Unlink}
      confirmLabel="Dejar de compartir"
      confirmingLabel="Quitando…"
      errorFallback="No se pudo dejar de compartir. El enlace sigue abierto."
      onClose={onClose}
      onConfirm={() => stopSharing(chatId)}
      onConfirmed={onStopped}
    />
  );
}
