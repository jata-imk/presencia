import { CalendarCheck, ClipboardPaste, X } from "lucide-react";
import { useState } from "react";
import { BRAND_VOICE_EXAMPLE_MAX, type BrandVoiceReferenceExample } from "@presencia/shared";
import { ElegirDePublicadas } from "./ElegirDePublicadas.js";

// Una de las dos ranuras de "Ejemplos de referencia" (doc §2 bloque D, mock
// de Claude Design). Tres estados: vacía (invita a elegir o pegar), pegando
// (textarea con Cancelar/Guardar) y llena (tarjeta con el texto y quitar).
//
// Pegar tiene su propio "Guardar" aunque el resto de la página se guarde
// solo: un post pegado a medias no es un ejemplo, y mandarlo por debounce
// mientras se pega guardaría basura que después alimenta cada generación.
//
// "Elegir de tus publicadas" (F12 PR13) abre un selector y guarda al usar,
// con el `sourceCardId` de la publicación. El mock decía "Elegir de
// Biblioteca", pero Biblioteca quedó de imágenes y un ejemplo es un post.

interface RanuraEjemploProps {
  numero: 1 | 2;
  ejemplo: BrandVoiceReferenceExample | null;
  /** La publicada que ya es el otro ejemplo, para no elegirla dos veces. */
  otroSourceCardId?: string;
  /** El texto del otro ejemplo: tampoco se elige una publicada con el mismo. */
  otroTexto?: string;
  onGuardar: (ejemplo: BrandVoiceReferenceExample) => void;
  onQuitar: () => void;
}

export function RanuraEjemplo({
  numero,
  ejemplo,
  otroSourceCardId,
  otroTexto,
  onGuardar,
  onQuitar,
}: RanuraEjemploProps) {
  const [pegando, setPegando] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const [borrador, setBorrador] = useState("");

  if (pegando) {
    const guardar = () => {
      const limpio = borrador.trim();
      if (limpio) onGuardar({ text: limpio });
      setPegando(false);
      setBorrador("");
    };
    return (
      <div className="flex min-h-42.5 flex-col rounded-lg border-[1.5px] border-line-focus bg-card p-3">
        <textarea
          value={borrador}
          onChange={(e) => setBorrador(e.target.value)}
          autoFocus
          // El tope del schema (brandVoiceReferenceExampleSchema). Sin él, un
          // caption largo se veía guardado y el PATCH volvía con 400.
          maxLength={BRAND_VOICE_EXAMPLE_MAX}
          aria-label={`Texto del ejemplo ${String(numero)}`}
          placeholder="Pega aquí el texto de tu post…"
          className="min-h-24 w-full flex-1 resize-none bg-transparent text-sm leading-relaxed text-fg outline-none placeholder:text-fg-muted"
        />
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setPegando(false);
              setBorrador("");
            }}
            className="rounded-md border-[1.5px] border-line bg-card px-3 py-1.75 font-display text-[12.5px] font-semibold text-fg-secondary hover:bg-secondary"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={guardar}
            disabled={!borrador.trim()}
            className="rounded-md bg-primary px-3.5 py-1.75 font-display text-[12.5px] font-semibold text-primary-fg hover:bg-primary-hover disabled:opacity-50"
          >
            Guardar
          </button>
        </div>
      </div>
    );
  }

  if (ejemplo) {
    return (
      <div className="relative min-h-42.5 rounded-lg border border-line bg-surface p-4">
        <button
          type="button"
          onClick={onQuitar}
          aria-label={`Quitar ejemplo ${String(numero)}`}
          title="Quitar"
          className="absolute top-2.5 right-2.5 flex size-6.5 items-center justify-center rounded-md bg-card text-fg-muted shadow-xs hover:text-fg"
        >
          <X size={14} strokeWidth={2} aria-hidden />
        </button>
        <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 pr-8">
          <span className="inline-flex rounded-full bg-secondary px-2.25 py-0.75 text-[10px] font-semibold text-accent">
            Ejemplo {numero}
          </span>
          {ejemplo.sourceCardId && (
            <span className="inline-flex items-center gap-1 text-[11px] text-fg-muted">
              <CalendarCheck size={12} strokeWidth={1.8} aria-hidden />
              De tus publicadas
            </span>
          )}
        </div>
        <p className="line-clamp-8 pr-6 text-[12.5px] leading-relaxed whitespace-pre-wrap text-fg-secondary">
          {ejemplo.text}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-42.5 flex-col items-center justify-center rounded-lg border-[1.5px] border-dashed border-line-focus bg-surface px-4.5 py-5.5 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-secondary">
        <CalendarCheck size={19} strokeWidth={1.7} className="text-ai" aria-hidden />
      </div>
      <p className="mb-3.5 max-w-56 text-sm leading-normal text-fg-secondary">
        Elige una de tus publicaciones o pega un post tuyo.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setEligiendo(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.25 py-2 font-display text-[12.5px] font-semibold text-primary-fg hover:bg-primary-hover"
        >
          <CalendarCheck size={14} strokeWidth={1.8} aria-hidden />
          Elegir de tus publicadas
        </button>
        <button
          type="button"
          onClick={() => setPegando(true)}
          className="inline-flex items-center gap-1.5 rounded-md border-[1.5px] border-line bg-card px-3.25 py-2 font-display text-[12.5px] font-semibold text-fg-secondary hover:bg-secondary"
        >
          <ClipboardPaste size={14} strokeWidth={1.8} aria-hidden />
          Pegar texto
        </button>
      </div>
      {eligiendo && (
        <ElegirDePublicadas
          numero={numero}
          otroSourceCardId={otroSourceCardId}
          {...(otroTexto ? { otroTexto } : {})}
          onUsar={onGuardar}
          onClose={() => setEligiendo(false)}
        />
      )}
    </div>
  );
}
