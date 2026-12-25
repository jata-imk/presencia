// Las tabs de la pantalla de una carpeta y su lugar en la URL
// (presencia-chat.md, "Las carpetas tipo Projects").
//
// Van en `?seccion=` y no en la ruta: `/carpetas/:id/voz` y
// `/carpetas/:id/memoria` ya son las pantallas donde se editan.

export const FOLDER_TABS = [
  { id: "chats", label: "Chats" },
  { id: "instrucciones", label: "Instrucciones" },
  { id: "archivos", label: "Archivos" },
  { id: "voz", label: "Voz" },
  { id: "memoria", label: "Memoria" },
] as const;

export type FolderTab = (typeof FOLDER_TABS)[number]["id"];

/** La tab con la que abre una carpeta: no se escribe en la URL. */
const DEFAULT_TAB: FolderTab = "chats";
const PARAM = "seccion";

/** La tab que pide la URL. Una que no existe (enlace viejo o a mano) es Chats. */
export function readFolderTab(params: URLSearchParams): FolderTab {
  const value = params.get(PARAM);
  return FOLDER_TABS.find((tab) => tab.id === value)?.id ?? DEFAULT_TAB;
}

export function writeFolderTab(params: URLSearchParams, tab: FolderTab): URLSearchParams {
  const next = new URLSearchParams(params);
  if (tab === DEFAULT_TAB) next.delete(PARAM);
  else next.set(PARAM, tab);
  return next;
}

/** La ruta de una carpeta, abierta en una tab. */
export function folderPath(folderId: string, tab: FolderTab = DEFAULT_TAB): string {
  const query = writeFolderTab(new URLSearchParams(), tab).toString();
  return `/carpetas/${folderId}${query ? `?${query}` : ""}`;
}

/** Si esa dirección es la de una carpeta, abierta en esa tab. */
export function isAtFolderTab(
  location: { pathname: string; search: string },
  folderId: string,
  tab: FolderTab,
): boolean {
  return (
    location.pathname === folderPath(folderId) &&
    readFolderTab(new URLSearchParams(location.search)) === tab
  );
}
