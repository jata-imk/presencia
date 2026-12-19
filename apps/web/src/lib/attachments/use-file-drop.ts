import { useRef, useState, type DragEvent } from "react";
import { ATTACHMENT_IMAGE_MIME_TYPES } from "@presencia/shared";
import { room } from "./attachments.js";

/** Qué pasa si se suelta lo que se está arrastrando. */
export type DropVerdict = "accept" | "type" | "limit";

// Arrastrar y soltar archivos sobre una zona (F10.9): la columna del chat, no
// toda la ventana; desde F12, también la pantalla de Biblioteca. Mientras se arrastra, el navegador NO deja leer los nombres
// de los archivos, solo sus tipos: con eso se adelanta el rechazo de lo que
// seguro no se acepta (video, audio, una imagen en otro formato, un
// comprimido). Lo demás pasa: el tipo de un .csv o un .md depende del sistema
// ("application/vnd.ms-excel" con Excel instalado, "application/octet-stream")
// y la API los acepta por extensión; si no eran texto, su chip lo dice al
// soltar.

const IMAGE_TYPES = new Set<string>(ATTACHMENT_IMAGE_MIME_TYPES);
const ARCHIVE = /zip|rar|7z|tar|gzip|compressed/;

/** Lo que ninguna zona acepta, con solo ver su tipo. */
export function surelyRejected(type: string): boolean {
  if (type.startsWith("video/") || type.startsWith("audio/")) return true;
  if (type.startsWith("image/")) return !IMAGE_TYPES.has(type);
  return ARCHIVE.test(type);
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes("Files");
}

/** El veredicto de lo que se arrastra, con lo que el navegador deja ver. */
export function dropVerdict(types: string[], current: number): DropVerdict {
  if (room(current) === 0) return "limit";
  return types.length > 0 && types.every(surelyRejected) ? "type" : "accept";
}

export function useFileDrop({
  current = 0,
  onFiles,
  disabled = false,
  judge,
}: {
  /** Cuántos adjuntos tiene ya el composer. */
  current?: number;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  /**
   * F12: el veredicto de otra zona (Biblioteca, que solo acepta imágenes y no
   * tiene tope por lote). Sin esto vale el del composer del chat.
   */
  judge?: (types: string[]) => DropVerdict;
}) {
  const [drag, setDrag] = useState<{ verdict: DropVerdict; count: number } | null>(null);
  // El veredicto también en un ref: los dragover que llegan antes del
  // siguiente render todavía verían `drag` en null y negarían el drop.
  const verdict = useRef<DropVerdict | null>(null);
  // dragenter/dragleave se disparan también al pasar sobre cada hijo: se
  // cuenta la profundidad para saber cuándo se salió de verdad de la zona.
  const depth = useRef(0);

  const handlers = {
    onDragEnter(event: DragEvent) {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      const items = Array.from(event.dataTransfer.items).filter((item) => item.kind === "file");
      const types = items.map((item) => item.type);
      verdict.current = judge ? judge(types) : dropVerdict(types, current);
      setDrag({ verdict: verdict.current, count: items.length });
    },
    onDragOver(event: DragEvent) {
      if (disabled || !hasFiles(event)) return;
      // Sin esto, el navegador abre el archivo en la pestaña al soltarlo.
      event.preventDefault();
      event.dataTransfer.dropEffect = verdict.current === "accept" ? "copy" : "none";
    },
    onDragLeave(event: DragEvent) {
      if (disabled || !hasFiles(event)) return;
      depth.current = Math.max(depth.current - 1, 0);
      if (depth.current === 0) {
        verdict.current = null;
        setDrag(null);
      }
    },
    onDrop(event: DragEvent) {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      depth.current = 0;
      const last = verdict.current;
      verdict.current = null;
      setDrag(null);
      if (last === "limit") return;
      onFiles(Array.from(event.dataTransfer.files));
    },
  };

  return { drag, handlers };
}
