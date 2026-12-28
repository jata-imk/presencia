import { useId } from "react";
import { APP_ACTIONS, type AppActionName, type ToolPermissionMode } from "@presencia/shared";
import type { EstadoDeCampo } from "../../lib/autoguardado.js";
import { MarcaDeGuardado } from "./primitivas.js";

// Una acción del asistente con su permiso (F12.9 PR2, ADR-033). Radios nativos
// con la píldora de los segmentados: las flechas y el lector de pantalla ya
// funcionan solos.

const OPCIONES: { modo: ToolPermissionMode; label: string }[] = [
  { modo: "always", label: "Siempre" },
  { modo: "ask", label: "Preguntar" },
  { modo: "never", label: "Nunca" },
];

export function PermisoDeAccion({
  accion,
  modo,
  estado,
  onCambiar,
}: {
  accion: AppActionName;
  modo: ToolPermissionMode;
  estado: EstadoDeCampo | undefined;
  onCambiar: (modo: ToolPermissionMode) => void;
}) {
  const id = useId();
  const { label, allowsAlways } = APP_ACTIONS[accion];
  const opciones = OPCIONES.filter((opcion) => allowsAlways || opcion.modo !== "always");
  return (
    <div
      role="radiogroup"
      aria-labelledby={id}
      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5">
          <span id={id} className="font-display text-sm font-medium text-fg">
            {label.charAt(0).toUpperCase() + label.slice(1)}
          </span>
          <MarcaDeGuardado estado={estado} />
        </div>
        {estado?.tipo === "error" && (
          <p role="alert" className="mt-0.5 text-xs text-error-fg">
            {estado.mensaje}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-0.5 rounded-full border border-line bg-surface p-[3px]">
        {opciones.map((opcion) => (
          <label key={opcion.modo} className="flex-1 cursor-pointer sm:flex-none">
            <input
              type="radio"
              name={id}
              checked={modo === opcion.modo}
              onChange={() => onCambiar(opcion.modo)}
              // Si no se guardó, volver a tocar la misma lo reintenta: un radio ya
              // marcado no dispara onChange.
              onClick={() => {
                if (modo === opcion.modo && estado?.tipo === "error") onCambiar(opcion.modo);
              }}
              className="peer sr-only"
            />
            <span className="block rounded-full px-3.5 py-1.5 text-center font-display text-[13px] font-medium text-fg-secondary transition-colors peer-checked:bg-primary peer-checked:font-semibold peer-checked:text-primary-fg peer-focus-visible:shadow-[0_0_0_1px_var(--color-card),0_0_0_3px_var(--color-line-focus)] hover:text-fg peer-checked:hover:text-primary-fg">
              {opcion.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
