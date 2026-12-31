// Las pantallas de la app a las que un texto puede llevar (F12.9 PR3). El
// asistente escribe enlaces internos («[Canales conectados](/configuracion/canales)»),
// y los dos canales los resuelven aquí: la web navega sin recargar, y Telegram los
// completa con la dirección de la app. Un modelo también puede inventar una ruta:
// la que no está en la lista se queda como texto, no como un enlace roto.
//
// Un test de la web compara esta lista con las rutas de `App.tsx`.

export const APP_PATHS = [
  "/chats",
  "/chats/archivados",
  "/chats/:id",
  "/carpetas/:id",
  "/carpetas/:id/voz",
  "/carpetas/:id/memoria",
  "/carpetas/:id/memoria/entradas",
  "/calendario",
  "/ritmo",
  "/biblioteca",
  "/analiticas",
  "/configuracion",
  "/configuracion/voz-de-marca",
  "/configuracion/voz-de-marca/memoria",
  "/configuracion/voz-de-marca/memoria/entradas",
  "/configuracion/tendencias",
  "/configuracion/estilo-visual",
  "/configuracion/mi-perfil",
  "/configuracion/enlaces-compartidos",
  "/configuracion/apariencia",
  "/configuracion/plan",
  "/configuracion/canales",
  "/configuracion/canales/desconectadas",
  "/configuracion/apps",
  "/configuracion/herramientas",
] as const;

const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const KNOWN = APP_PATHS.map((path) => new RegExp(`^${path.replaceAll(":id", ID)}$`, "i"));

/**
 * La ruta de la app a la que lleva un enlace, con sus parámetros, o `null` si no
 * es de la app o no existe. Solo rutas relativas: el modelo no sabe el dominio.
 */
export function internalPath(href: string | undefined): string | null {
  // «//otro.sitio» y «/\otro.sitio» salen de la app: el navegador los lee como dominio.
  if (!href || !/^\/(?![/\\])/.test(href)) return null;
  const [path = ""] = href.split(/[?#]/, 1);
  const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
  return KNOWN.some((pattern) => pattern.test(clean)) ? clean + href.slice(path.length) : null;
}
