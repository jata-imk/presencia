import { Loader2, Mic } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import {
  formalityZoneLabel,
  imageStyleDef,
  type BrandVoiceDto,
  type FolderDto,
} from "@presencia/shared";
import { ApiError, apiFetch } from "../../lib/api.js";
import { isAtFolderTab } from "../../lib/folders/folder-tabs.js";
import { rutaDeVozDeCarpeta } from "../../lib/voz/ruta-de-voz.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { Seccion } from "../configuracion/primitivas.js";
import { ConfirmDeleteModal } from "../ui/ConfirmDeleteModal.js";

// Con qué voz escriben los chats de una carpeta (F12.7 PR3): la del creator o
// una propia, para quien lleva la cuenta de un cliente. Aquí solo se elige y
// se resume; se edita en su página (`/carpetas/:id/voz`), con el editor
// completo de Configuración.
//
// Elegir la propia la crea con el estilo de la Voz de marca y sin sus datos, y
// abre el editor. Volver a la del creator la borra, así que se confirma.

/** El error lo guarda la pantalla, que con él marca la tab. */
export function VozDeCarpeta({
  folder,
  error,
  onError,
}: {
  folder: FolderDto;
  error: string | null;
  onError: (error: string | null) => void;
}) {
  const navigate = useNavigate();
  const createVoice = useFoldersStore((s) => s.createVoice);
  const removeVoice = useFoldersStore((s) => s.removeVoice);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const own = folder.brandVoiceId !== null;
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function create() {
    setCreating(true);
    onError(null);
    try {
      await createVoice(folder.id);
      // Quien ya se fue a otra pantalla (aunque haya vuelto) o a otra tab no
      // debe acabar en el editor. La tab se le pregunta a la URL y no a lo
      // pintado: react-router pinta el cambio un momento después del clic.
      if (mounted.current && isAtFolderTab(window.location, folder.id, "voz")) {
        void navigate(`/carpetas/${folder.id}/voz`);
      }
    } catch (e) {
      onError(e instanceof ApiError ? e.message : "No se pudo crear la voz de la carpeta.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Seccion
      icono={Mic}
      titulo="Voz"
      subtitulo="Con qué voz escribimos en los chats de esta carpeta."
    >
      <div role="radiogroup" aria-label="Voz de la carpeta" className="flex flex-col gap-2.5">
        <Opcion
          titulo="Usar mi Voz de marca"
          detalle="Sus chats escriben como tú."
          elegida={!own}
          deshabilitada={creating}
          onElegir={() => setConfirming(true)}
          accion={
            own ? undefined : (
              <Link to="/configuracion/voz-de-marca" className={LINK_CLASS}>
                Ver tu Voz de marca
              </Link>
            )
          }
        />
        <Opcion
          titulo="Voz propia de esta carpeta"
          detalle={
            folder.brandVoiceId ? (
              <ResumenDeVoz key={folder.brandVoiceId} voiceId={folder.brandVoiceId} />
            ) : (
              "Para un cliente o un proyecto que suena distinto a ti. Empieza con tu estilo, sin tus datos."
            )
          }
          elegida={own}
          deshabilitada={creating}
          onElegir={() => void create()}
          accion={
            own ? (
              <Link to={`/carpetas/${folder.id}/voz`} className={LINK_CLASS}>
                Editar voz
              </Link>
            ) : creating ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-muted"
              >
                <Loader2 size={14} className="animate-spin" aria-hidden />
                Creando…
              </span>
            ) : undefined
          }
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-error-fg">
          {error}
        </p>
      )}
      {confirming && (
        <ConfirmDeleteModal
          titleId="remove-folder-voice-title"
          title="¿Volver a tu Voz de marca?"
          description={`Se borra la voz propia de «${folder.name}», con todo lo que le ajustaste. No se puede deshacer.`}
          warning="Sus chats y las instrucciones de la carpeta se quedan como están. Desde el siguiente mensaje escriben con tu Voz de marca."
          confirmLabel="Borrar y volver"
          confirmingLabel="Borrando…"
          errorFallback="No se pudo quitar la voz de la carpeta."
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await removeVoice(folder.id);
          }}
          onConfirmed={() => setConfirming(false)}
        />
      )}
    </Seccion>
  );
}

// El margen la alinea con el texto de la opción cuando baja a otra línea.
const LINK_CLASS = "ml-7 shrink-0 text-sm font-semibold text-accent hover:underline";

function Opcion({
  titulo,
  detalle,
  elegida,
  deshabilitada,
  onElegir,
  accion,
}: {
  titulo: string;
  detalle: ReactNode;
  elegida: boolean;
  deshabilitada: boolean;
  onElegir: () => void;
  accion?: ReactNode;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-md border-[1.5px] px-3.5 py-2.5 ${
        elegida ? "border-line-focus bg-surface" : "border-line bg-card"
      }`}
    >
      {/* Sin flechas de radio nativo: elegir aquí crea o borra una voz, y no
          debe pasar por moverse con el teclado. */}
      <button
        type="button"
        role="radio"
        aria-checked={elegida}
        disabled={deshabilitada}
        onClick={() => {
          if (!elegida) onElegir();
        }}
        className="flex min-w-0 flex-1 basis-60 items-start gap-2.5 rounded-md text-left disabled:cursor-default"
      >
        <span
          aria-hidden
          className={`mt-0.5 size-4.5 shrink-0 rounded-full bg-card ${
            elegida ? "border-5 border-primary" : "border-2 border-fg-muted"
          }`}
        />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-fg">{titulo}</span>
          <span className="mt-0.5 block text-[12.5px] text-fg-secondary">{detalle}</span>
        </span>
      </button>
      {accion}
    </div>
  );
}

/** Registro, rasgos y estilo de la voz propia, y lo que le falta. */
function ResumenDeVoz({ voiceId }: { voiceId: string }) {
  const [voz, setVoz] = useState<BrandVoiceDto | null>(null);
  const [fallo, setFallo] = useState(false);
  const edits = useFoldersStore((s) => s.voiceEdits[voiceId] ?? 0);
  useEffect(() => {
    const abort = new AbortController();
    apiFetch<BrandVoiceDto>(rutaDeVozDeCarpeta(voiceId), { signal: abort.signal })
      .then((data) => {
        setVoz(data);
        setFallo(false);
      })
      .catch(() => {
        if (!abort.signal.aborted) setFallo(true);
      });
    return () => abort.abort();
  }, [voiceId, edits]);

  // El resumen es un extra: sin él, la opción y «Editar voz» siguen sirviendo.
  if (fallo) return "Suena distinto a tu Voz de marca.";
  if (!voz) return <span className="skeleton block h-4 w-48 rounded-sm" />;
  const rasgos = voz.styleNotes.length;
  return (
    <>
      {formalityZoneLabel(voz.formality)} · {rasgos} {rasgos === 1 ? "rasgo" : "rasgos"} · Imágenes
      en {imageStyleDef(voz.imageStyle).name}
      {!voz.businessFacts && (
        <span className="mt-0.5 block text-fg-muted">
          Faltan sus datos fijos: horario, contacto, precios.
        </span>
      )}
    </>
  );
}
