import { LayoutTemplate, Stamp, SwatchBook } from "lucide-react";
import { GaleriaDeEstilos } from "../../components/configuracion/GaleriaDeEstilos.js";
import { GeneradorDeImagenes } from "../../components/configuracion/GeneradorDeImagenes.js";
import { EncabezadoDePagina } from "../../components/configuracion/primitivas.js";
import { RUTA_DE_MI_VOZ } from "../../lib/voz/ruta-de-voz.js";

// Configuración › Estilo visual (F10.6): con qué estilo se generan las
// imágenes cuando el chat no pide otro, y con qué generador. Una carpeta con
// voz propia tiene su estilo, que se elige en su editor (F12.7) con la misma
// galería; el generador es uno para toda la cuenta.

export function EstiloVisualPage() {
  return (
    <div>
      <GaleriaDeEstilos
        encabezado={
          <EncabezadoDePagina
            className=""
            titulo="Estilo visual"
            subtitulo="Con qué estilo generamos tus imágenes cuando no pides otro. Puedes cambiarlo en cada imagen desde el chat."
          />
        }
        ruta={RUTA_DE_MI_VOZ}
        insignia="Tu estilo"
        avisoAlGuardar={(nombre) => `Guardado. Generaremos tus imágenes en ${nombre}.`}
      />
      <GeneradorDeImagenes />
      <IdentidadVisual />
    </div>
  );
}

/** Lo que viene después del estilo: se anuncia, no se puede tocar todavía. */
function IdentidadVisual() {
  const piezas = [
    { icono: Stamp, label: "Logo" },
    { icono: SwatchBook, label: "Colores de marca" },
    { icono: LayoutTemplate, label: "Plantillas visuales" },
  ];
  return (
    <section className="mt-10 rounded-lg border-[1.5px] border-dashed border-line-focus bg-surface px-6 py-5.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-display text-md font-semibold text-fg">Identidad visual</h2>
        <span className="rounded-full border border-line bg-tint-plum px-2.5 py-0.75 font-display text-[11px] font-semibold text-fg-secondary">
          Próximamente
        </span>
      </div>
      <p className="mt-1.5 mb-4 text-sm leading-normal text-pretty text-fg-secondary">
        Tu logo, tus colores y tus plantillas, aplicados a cada imagen que generemos.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        {piezas.map(({ icono: Icono, label }) => (
          <div
            key={label}
            className="flex items-center gap-2.5 rounded-md border border-line bg-card p-3.5 opacity-75"
          >
            <Icono size={17} strokeWidth={1.5} className="text-fg-muted" aria-hidden />
            <span className="text-sm text-fg-secondary">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
