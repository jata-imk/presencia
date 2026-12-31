import { MotionConfig } from "motion/react";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { useThemeSync } from "./lib/use-theme.js";
import { AnaliticasPage } from "./routes/analiticas.js";
import { ArchivedChatsPage } from "./routes/archived-chats.js";
import { LibraryPage } from "./routes/biblioteca.js";
import { CalendarioPage } from "./routes/calendario.js";
import { CarpetaPage } from "./routes/carpeta.js";
import { CarpetaMemoriaPage } from "./routes/carpeta-memoria.js";
import { CarpetaVozPage } from "./routes/carpeta-voz.js";
import { CompartidoPage } from "./routes/compartido.js";
import { RitmoPage } from "./routes/ritmo.js";
import { ChatPage } from "./routes/chat.js";
import { ChatsPage } from "./routes/chats.js";
import { AparienciaPage } from "./routes/configuracion/apariencia.js";
import { AppsConectadasPage } from "./routes/configuracion/apps.js";
import { CanalesDesconectadasPage } from "./routes/configuracion/canales-desconectadas.js";
import { CanalesPage } from "./routes/configuracion/canales.js";
import { EnlacesCompartidosPage } from "./routes/configuracion/enlaces-compartidos.js";
import { HerramientasPage } from "./routes/configuracion/herramientas.js";
import { ConfiguracionLayout } from "./routes/configuracion/layout.js";
import { MemoriaEntradasPage, MemoriaPage } from "./routes/configuracion/memoria.js";
import { MiPerfilPage } from "./routes/configuracion/mi-perfil.js";
import { PlanPage } from "./routes/configuracion/plan.js";
import { ProximamentePage } from "./routes/configuracion/proximamente.js";
import { TendenciasPage } from "./routes/configuracion/tendencias.js";
import { EstiloVisualPage } from "./routes/configuracion/estilo-visual.js";
import { VozDeMarcaPage } from "./routes/configuracion/voz-de-marca.js";
import { LoginPage } from "./routes/login.js";
import { OnboardingPage } from "./routes/onboarding.js";
import { ProtectedLayout } from "./routes/protected.js";
import { RecuperarPage } from "./routes/recuperar.js";
import { SignupPage } from "./routes/signup.js";
import { VerifyEmailPage } from "./routes/verify-email.js";

// Rutas F1 sin diseño: el App Shell real llega con el import de
// pantallas de Claude Design post-F1.
const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  { path: "/verify-email", element: <VerifyEmailPage /> },
  { path: "/recuperar", element: <RecuperarPage /> },
  // Sin sesión (F12.9 PR7, ADR-034): la copia de un chat compartido.
  { path: "/compartido/:token", element: <CompartidoPage /> },
  {
    element: <ProtectedLayout />,
    children: [
      { path: "/", element: <Navigate to="/chats" replace /> },
      { path: "/chats", element: <ChatsPage /> },
      { path: "/chats/archivados", element: <ArchivedChatsPage /> },
      { path: "/chats/:id", element: <ChatPage /> },
      // F12.7: la pantalla de una carpeta, en tabs (`?seccion=`). Su voz y su
      // memoria se editan en las rutas de abajo.
      { path: "/carpetas/:id", element: <CarpetaPage /> },
      { path: "/carpetas/:id/voz", element: <CarpetaVozPage /> },
      { path: "/carpetas/:id/memoria", element: <CarpetaMemoriaPage /> },
      { path: "/carpetas/:id/memoria/entradas", element: <CarpetaMemoriaPage entradas /> },
      // handle.ownScroll: el Calendario se hace cargo de su propio alto y de
      // sus regiones de scroll, así que ProtectedLayout apaga el contenedor
      // genérico `overflow-y-auto`. Declarativo en la ruta y no en un
      // contexto nuevo: es información estática de la pantalla, y react-router
      // ya la propaga con useMatches(). Ver ADR-018.
      { path: "/calendario", element: <CalendarioPage />, handle: { ownScroll: true } },
      { path: "/ritmo", element: <RitmoPage /> },
      // ownScroll: Biblioteca deja fijos su encabezado y su barra de
      // herramientas, y ancla el velo de arrastre y el panel de subida a lo
      // que se ve.
      { path: "/biblioteca", element: <LibraryPage />, handle: { ownScroll: true } },
      // ownScroll: el panel de detalle de Analíticas se ancla a lo que se ve,
      // no al final de una página larga (mismo patrón que Biblioteca).
      { path: "/analiticas", element: <AnaliticasPage />, handle: { ownScroll: true } },
      { path: "/onboarding", element: <OnboardingPage /> },
      {
        path: "/configuracion",
        element: <ConfiguracionLayout />,
        // Shell propio (F9.7): header + sub-sidebar en vez del de la app.
        handle: { ownShell: true },
        children: [
          // Voz de marca es la sub-sección más importante (overview §3) —
          // default al entrar a /configuracion sin sub-ruta.
          {
            path: "/configuracion",
            element: <Navigate to="/configuracion/voz-de-marca" replace />,
          },
          { path: "/configuracion/voz-de-marca", element: <VozDeMarcaPage /> },
          { path: "/configuracion/voz-de-marca/memoria", element: <MemoriaPage /> },
          {
            path: "/configuracion/voz-de-marca/memoria/entradas",
            element: <MemoriaEntradasPage />,
          },
          { path: "/configuracion/tendencias", element: <TendenciasPage /> },
          { path: "/configuracion/estilo-visual", element: <EstiloVisualPage /> },
          { path: "/configuracion/mi-perfil", element: <MiPerfilPage /> },
          { path: "/configuracion/apariencia", element: <AparienciaPage /> },
          { path: "/configuracion/enlaces-compartidos", element: <EnlacesCompartidosPage /> },
          { path: "/configuracion/plan", element: <PlanPage /> },
          { path: "/configuracion/canales", element: <CanalesPage /> },
          { path: "/configuracion/apps", element: <AppsConectadasPage /> },
          {
            path: "/configuracion/canales/desconectadas",
            element: <CanalesDesconectadasPage />,
          },
          { path: "/configuracion/herramientas", element: <HerramientasPage /> },
          { path: "/configuracion/plantillas", element: <ProximamentePage /> },
          { path: "/configuracion/facturacion", element: <ProximamentePage /> },
        ],
      },
    ],
  },
]);

// ScheduleDrawer/ToastViewport (F6 PR4) se montan dentro de ProtectedLayout,
// no acá — necesitan el contexto de <RouterProvider> (usan <Link>), que no
// llega a hermanos renderizados fuera de él.
//
// MotionConfig con reducedMotion="user" (ADR-014): respeta
// prefers-reduced-motion del SO en todo motion.* de la app de un solo
// lugar — ningún componente individual tiene que acordarse de chequearlo.
export function App() {
  // Proyecta la preferencia de tema al <html> (ADR-016). Una sola llamada
  // en toda la app: el script inline de index.html ya lo pintó antes del
  // primer paint, esto se hace cargo de los cambios en vivo.
  useThemeSync();

  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  );
}
