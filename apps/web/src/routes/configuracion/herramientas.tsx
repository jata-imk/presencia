import { MessagesSquare } from "lucide-react";
import { useEffect, useState } from "react";
import {
  APP_ACTION_NAMES,
  type AppActionName,
  type ToolPermissionMode,
  type ToolPermissionsDto,
  type UpdateToolPermissionsBody,
} from "@presencia/shared";
import { PermisoDeAccion } from "../../components/configuracion/PermisoDeAccion.js";
import {
  EncabezadoDePagina,
  NotaInfo,
  Seccion,
  SkeletonDePagina,
} from "../../components/configuracion/primitivas.js";
import { ApiError, apiFetch } from "../../lib/api.js";
import { useAutoguardado } from "../../lib/use-autoguardado.js";

// Configuración › Herramientas (F12.9 PR2, ADR-033): qué puede hacer el
// asistente en la app sin preguntar. Aquí se deshace el «No volver a preguntar»
// de la tarjeta del chat, y el botón de Telegram.

const RUTA = "/api/tool-permissions";

export function HerramientasPage() {
  const [permisos, setPermisos] = useState<ToolPermissionsDto["permissions"] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const auto = useAutoguardado<UpdateToolPermissionsBody["permissions"]>({
    combinar: (anterior, nuevo) => ({ ...anterior, ...nuevo }),
    enviar: async (permissions) => {
      await apiFetch(RUTA, { method: "PATCH", body: { permissions } });
    },
  });

  useEffect(() => {
    const abort = new AbortController();
    apiFetch<ToolPermissionsDto>(RUTA, { signal: abort.signal })
      .then(({ permissions }) => setPermisos(permissions))
      .catch((e: unknown) => {
        if (abort.signal.aborted) return;
        setLoadError(e instanceof ApiError ? e.message : "No se pudieron cargar tus permisos.");
      });
    return () => abort.abort();
  }, []);

  function cambiar(accion: AppActionName, modo: ToolPermissionMode) {
    setPermisos((actuales) => actuales && { ...actuales, [accion]: modo });
    auto.programar(accion, { [accion]: modo }, { inmediato: true });
  }

  if (loadError) return <p className="text-sm text-error-fg">{loadError}</p>;
  if (!permisos) return <SkeletonDePagina />;

  return (
    <div>
      <EncabezadoDePagina
        titulo="Herramientas"
        subtitulo="Qué puede cambiar el asistente en Presencia cuando se lo pides en un chat."
      />
      <NotaInfo>
        Con <b>Siempre</b>, lo hace en cuanto se lo pides. Con <b>Preguntar</b>, te deja una tarjeta
        para que confirmes. Con <b>Nunca</b>, no lo hace. Si en esa respuesta leyó una página o un
        archivo, te pregunta aunque hayas elegido Siempre.
      </NotaInfo>
      <Seccion icono={MessagesSquare} titulo="Tus chats" subtitulo="Para tenerlos en orden.">
        {APP_ACTION_NAMES.map((accion) => (
          <PermisoDeAccion
            key={accion}
            accion={accion}
            modo={permisos[accion]}
            estado={auto.estado(accion)}
            onCambiar={(modo) => cambiar(accion, modo)}
          />
        ))}
      </Seccion>
      <p className="text-[12.5px] leading-relaxed text-fg-secondary">
        Borrar chats o carpetas, desconectar cuentas y cambiar tu plan solo lo haces tú, en su
        pantalla.
      </p>
    </div>
  );
}
