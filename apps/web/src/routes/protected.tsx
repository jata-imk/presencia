import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useMatches } from "react-router";
import { Sidebar } from "../components/layout/Sidebar.js";
import { Topbar } from "../components/layout/Topbar.js";
import { CommandPalette } from "../components/search/CommandPalette.js";
import { LiveCards } from "../components/realtime/LiveCards.js";
import { ScheduleDrawer } from "../components/schedule/ScheduleDrawer.js";
import { ToastViewport } from "../components/ui/Toast.js";
import { authClient } from "../lib/auth-client.js";
import { recordarRutaDeLaApp } from "../lib/ultima-ruta.js";
import { registrarSesion, sesionExpiro } from "../lib/auth/sesion.js";
import { AppLoading } from "../components/ui/AppLoading.js";
import { ReconnectScreen } from "../components/ui/ReconnectScreen.js";

/** Cada cuánto se vuelve a preguntar por la sesión mientras la API no contesta. */
const REINTENTOS_MS = [3_000, 6_000, 12_000, 24_000, 30_000];

/**
 * Mientras `activo`, vuelve a pedir la sesión con espera creciente (3 s hasta
 * 30 s). Better Auth ya reintenta solo al volver el foco o la red; esto cubre
 * la pestaña abierta mientras el contenedor termina de arrancar. Devuelve el
 * "Reintentar ahora": pregunta ya y la espera vuelve a empezar en 3 s.
 */
function useReintentoDeSesion(activo: boolean, refetch: () => Promise<void>): () => void {
  const [ronda, setRonda] = useState(0);
  useEffect(() => {
    if (!activo) return;
    // El refetch en curso puede terminar después del cleanup (otro render,
    // otra ronda, la pantalla se desmontó): sin la bandera programaría un
    // timer que ya nadie limpia.
    let cancelado = false;
    let intento = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const preguntar = () => {
      if (cancelado) return;
      intento++;
      void refetch().finally(programar);
    };
    const programar = () => {
      if (cancelado) return;
      const espera = REINTENTOS_MS[Math.min(intento, REINTENTOS_MS.length - 1)]!;
      timer = setTimeout(preguntar, espera);
    };
    if (ronda > 0) preguntar();
    else programar();
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [activo, refetch, ronda]);
  return () => setRonda((n) => n + 1);
}

/**
 * La API no contestó: un fallo de red (sin status) o un 5xx, lo que se ve
 * mientras un deploy reinicia el contenedor. Cualquier otro error (un 403 de
 * Cloudflare, un 404 por una ruta mal puesta) no se arregla esperando: va a
 * /login como antes, en vez de dejar a alguien reintentando para siempre.
 */
function esApiCaida(error: { status?: number } | null): boolean {
  if (!error) return false;
  return error.status === undefined || error.status >= 500;
}

// Layout de rutas autenticadas: sin sesión → /login. Con sesión pero sin
// onboarding completo → /onboarding (excepto en la propia ruta, para no
// hacer loop). onboardingCompletedAt llega tipado como Date | null gracias
// al plugin inferAdditionalFields de auth-client.ts.
//
// ScheduleDrawer/ToastViewport (F6 PR4) se montan acá, no en App.tsx: usan
// <Link> de react-router, que necesita el contexto del Router — App.tsx los
// renderizaba como hermanos de <RouterProvider>, fuera de ese contexto
// ("Cannot destructure property 'basename'... as it is null"), crash real
// detectado por Jose al abrir el drawer. Acá adentro, dentro del árbol que
// <RouterProvider> sí controla, funciona. Además solo tiene sentido en
// rutas autenticadas (login/signup no programan nada).
//
// Onboarding no lleva el shell (Sidebar/Topbar/Drawer): todavía no hay
// "Chats" que navegar ni nada que programar — es una pantalla propia.
//
// App Shell (F6 PR5, Chat Conversation.html): una sola zona de scroll de
// contenido por pantalla — h-dvh overflow-hidden acá arriba fija
// Sidebar/Topbar, y un solo contenedor overflow-y-auto envuelve el
// <Outlet/> (así las páginas viejas no necesitan saber nada de esto).
// ScheduleDrawer es hermano flex del contenido, no un overlay fixed: empuja
// en vez de taparlo — eso es lo que de raíz evita el doble scroll
// encimado que reportó Jose. Ver ADR-014.
/**
 * Lo que una ruta declara sobre el shell (ver App.tsx).
 *
 * - `ownScroll`: maneja su propio alto; se apaga el contenedor con scroll
 *   (ADR-018).
 * - `ownShell`: trae su propio shell entero y no lleva Sidebar, Topbar ni
 *   Drawer. Configuración desde F9.7.
 */
interface RouteHandle {
  ownScroll?: boolean;
  ownShell?: boolean;
}

export function ProtectedLayout() {
  const { data: session, isPending, error, refetch } = authClient.useSession();
  // F10.8.4: "no hay sesión" y "no pude preguntar" no son lo mismo. Una API
  // caída (red, 5xx: un deploy reiniciando el contenedor) muestra la pantalla
  // de reconexión; lo demás (401, respuesta sin sesión) manda a /login.
  // Better Auth conserva la sesión si ya la tenía, así que esto solo pasa al
  // abrir o recargar con la API abajo.
  const caida = !session && esApiCaida(error);
  // Al reintentar, Better Auth vuelve a isPending y borra el error: sin esto
  // la pantalla parpadearía a vacío en cada intento. Se ajusta en el render
  // (no en un efecto) para no pintar ni un frame de <Navigate>.
  const [reconectando, setReconectando] = useState(false);
  if (caida && !reconectando) setReconectando(true);
  if (reconectando && !caida && !isPending) setReconectando(false);
  const reintentarAhora = useReintentoDeSesion(reconectando, refetch);
  const location = useLocation();
  const handles = useMatches().map((match) => match.handle as RouteHandle | undefined);
  const ownScroll = handles.some((handle) => handle?.ownScroll);
  const ownShell = handles.some((handle) => handle?.ownShell);

  // Para la flecha de "volver" de Configuración (lib/ultima-ruta.ts).
  useEffect(() => {
    recordarRutaDeLaApp(location.pathname, location.search);
  }, [location.pathname, location.search]);

  // Cada página abre desde arriba: el contenedor con scroll es el mismo para
  // todas, y un enlace a media página dejaba la siguiente a esa altura.
  const contenido = useRef<HTMLDivElement>(null);
  useEffect(() => {
    contenido.current?.scrollTo(0, 0);
  }, [location.pathname]);

  if (!session && reconectando) {
    return <ReconnectScreen reintentando={isPending} onReintentar={reintentarAhora} />;
  }
  if (isPending) {
    return <AppLoading />;
  }
  if (!session) {
    // F10.8.4: después de entrar se vuelve a esta ruta, y si en esta pestaña
    // había sesión (y no se cerró a propósito) el login avisa que expiró.
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search, expired: sesionExpiro() }}
      />
    );
  }
  registrarSesion();

  const needsOnboarding = session.user.onboardingCompletedAt === null;
  const onOnboardingRoute = location.pathname === "/onboarding";
  if (needsOnboarding && !onOnboardingRoute) {
    return <Navigate to="/onboarding" replace />;
  }
  if (!needsOnboarding && onOnboardingRoute) {
    return <Navigate to="/chats" replace />;
  }

  if (onOnboardingRoute) {
    return <Outlet />;
  }

  // La paleta de comandos (⌘K) y los toasts siguen valiendo dentro de un
  // shell propio; el Drawer de programación no, ahí no hay nada que programar.
  if (ownShell) {
    return (
      <>
        <Outlet />
        <CommandPalette />
        <ToastViewport />
        <LiveCards />
      </>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-app">
      <Sidebar />
      <div className="flex min-w-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Topbar />
          {/* Zona de scroll por defecto — las páginas viejas (la lista de
              chats pre-PR6) no necesitan saber nada de esto,
              heredan el scroll de acá sin tocar su propio markup.
              Las pantallas que manejan su propio alto lo dicen con
              `handle: { ownScroll: true }` en su ruta y acá se apaga: si no,
              quedarían dos ejes verticales en la misma región, que es
              exactamente el bug que corrigió ADR-014. El Calendario (F7) es
              el primer caso; chat.tsx sigue funcionando adentro porque su
              raíz es h-full y nunca desborda. */}
          <div
            ref={contenido}
            className={`min-h-0 flex-1 ${ownScroll ? "overflow-hidden" : "overflow-y-auto"}`}
          >
            <Outlet />
          </div>
        </div>
        <ScheduleDrawer />
      </div>
      <CommandPalette />
      <ToastViewport />
      {/* Stream de eventos de cards (F8.6): no pinta nada. */}
      <LiveCards />
    </div>
  );
}
