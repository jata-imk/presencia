import type { FolderDto } from "@presencia/shared";

type Carpeta = Pick<FolderDto, "id" | "name" | "memoryScope">;

/**
 * F12.7 PR4: qué pasa con lo que se recuerda de un chat al moverlo. Su memoria
 * va con él, también lo viejo, así que entrar o salir de una carpeta con
 * memoria propia cambia quién lo puede recordar. `null` si no cambia nada.
 */
export function avisoDeMemoriaAlMover(
  origen: Carpeta | undefined,
  destino: Carpeta | undefined,
): string | null {
  if (origen?.id === destino?.id) return null;
  const sale = origen?.memoryScope === "folder" ? origen.name : null;
  const entra = destino?.memoryScope === "folder" ? destino.name : null;
  if (entra && sale) {
    return `Lo que se dijo aquí lo van a recordar los chats de «${entra}», y ya no los de «${sale}».`;
  }
  if (entra) {
    return `«${entra}» tiene su propia memoria: tus otros chats ya no van a recordar lo que se dijo aquí.`;
  }
  if (sale) {
    return `Fuera de «${sale}», tus otros chats van a poder recordar todo lo que se dijo aquí.`;
  }
  return null;
}
