import { BrainCircuit } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { FolderDto } from "@presencia/shared";
import { ApiError } from "../../lib/api.js";
import { useMemoryEnabled } from "../../lib/use-memory-enabled.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { Aviso, Seccion } from "../configuracion/primitivas.js";
import { Toggle } from "../ui/Toggle.js";

// Con quién comparten memoria los chats de una carpeta (F12.7 PR4). Compartida
// es el default. «Solo esta carpeta» la aísla en los dos sentidos, para que lo
// de un cliente no salga en el chat de otro. Se puede cambiar cuando sea: la
// API lo resuelve al buscar, así que vale también para lo que ya se dijo.

/** El error lo guarda la pantalla, que con él marca la tab. */
export function MemoriaDeCarpeta({
  folder,
  error,
  onError,
}: {
  folder: FolderDto;
  error: string | null;
  onError: (error: string | null) => void;
}) {
  const update = useFoldersStore((s) => s.update);
  const memoryEnabled = useMemoryEnabled();
  // Lo que se acaba de elegir, mientras viaja. Como en MemoriaSeccion, el
  // switch espera: dos clics rápidos con uno que falla dejaban la pantalla
  // diciendo lo contrario del servidor.
  const [saving, setSaving] = useState<boolean | null>(null);
  const isolated = saving ?? folder.memoryScope === "folder";

  async function change(next: boolean) {
    setSaving(next);
    onError(null);
    try {
      await update(folder.id, { memoryScope: next ? "folder" : "shared" });
    } catch (e) {
      onError(e instanceof ApiError ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <Seccion
      icono={BrainCircuit}
      titulo="Memoria"
      subtitulo="Qué recuerdan entre sí los chats de esta carpeta y los demás."
    >
      <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-3.5 py-2.5">
        <div>
          <p className="font-display text-sm font-semibold text-fg">Solo esta carpeta</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-fg-secondary">
            {isolated
              ? "Lo que se dice y se aprende aquí no sale a tus otros chats. Lo que Presencia ya sabe de ti sí entra."
              : "Apagado: sus chats y los demás se recuerdan entre sí. Préndelo para que lo de este cliente o proyecto no salga de aquí."}
          </p>
        </div>
        <Toggle
          checked={isolated}
          disabled={saving !== null}
          onChange={(next) => void change(next)}
          label="Memoria solo de esta carpeta"
        />
      </div>
      <Link
        to={
          folder.memoryScope === "folder"
            ? `/carpetas/${folder.id}/memoria`
            : "/configuracion/voz-de-marca/memoria"
        }
        className="self-start text-sm font-semibold text-accent hover:underline"
      >
        {folder.memoryScope === "folder"
          ? "Ver lo que aprendí en esta carpeta"
          : "Ver lo que recuerdo de ti"}
      </Link>
      {memoryEnabled === false && (
        <p className="text-[12.5px] text-fg-muted">
          Tienes apagada «Recordar entre chats», así que hoy ningún chat recuerda a otro.{" "}
          <Link
            to="/configuracion/voz-de-marca"
            className="font-semibold text-accent hover:underline"
          >
            Cambiarlo en tu Voz de marca
          </Link>
        </p>
      )}
      {error && <Aviso tono="error">{error}</Aviso>}
    </Seccion>
  );
}
