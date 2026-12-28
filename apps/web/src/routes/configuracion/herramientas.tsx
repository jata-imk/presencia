import { Activity, MessagesSquare, Send } from "lucide-react";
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

/** Las que no son de los chats. Lo que no esté aquí sale en «Tus chats». */
const DE_RITMO: readonly AppActionName[] = ["cambiar_meta"];
const DE_PUBLICACIONES: readonly AppActionName[] = [
  "programar_borrador",
  "generar_imagenes",
  "poner_imagen",
];
const DE_CHATS = APP_ACTION_NAMES.filter(
  (accion) => !DE_RITMO.includes(accion) && !DE_PUBLICACIONES.includes(accion),
);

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

  const filas = (acciones: readonly AppActionName[], modos: ToolPermissionsDto["permissions"]) =>
    acciones.map((accion) => (
      <PermisoDeAccion
        key={accion}
        accion={accion}
        modo={modos[accion]}
        estado={auto.estado(accion)}
        onCambiar={(modo) => cambiar(accion, modo)}
      />
    ));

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
        documento, te pregunta aunque hayas elegido Siempre, menos para poner tus propias imágenes.
      </NotaInfo>
      <Seccion icono={MessagesSquare} titulo="Tus chats" subtitulo="Para tenerlos en orden.">
        {filas(DE_CHATS, permisos)}
      </Seccion>
      <Seccion
        icono={Send}
        titulo="Tus publicaciones"
        subtitulo="Programar siempre pide tu confirmación. Generar imágenes gasta de tu cuota."
      >
        {filas(DE_PUBLICACIONES, permisos)}
      </Seccion>
      <Seccion icono={Activity} titulo="Tu ritmo" subtitulo="Lo que ves en Ritmo.">
        {filas(DE_RITMO, permisos)}
      </Seccion>
      <p className="text-[12.5px] leading-relaxed text-fg-secondary">
        Cancelar una publicación, borrar chats o carpetas, desconectar cuentas y cambiar tu plan
        solo lo haces tú, en su pantalla.
      </p>
    </div>
  );
}
