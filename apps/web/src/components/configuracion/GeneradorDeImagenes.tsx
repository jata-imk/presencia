import { WandSparkles } from "lucide-react";
import { useRef, useState } from "react";
import type { ImageGeneratorDto, SetImageGeneratorBody } from "@presencia/shared";
import { ApiError, apiFetch } from "../../lib/api.js";
import { strengthNote } from "../../lib/image-generators.js";
import { forgetImagesConfig, useImagesConfig } from "../../lib/use-images-config.js";
import { showToast } from "../../stores/toast-store.js";
import { Seccion } from "./primitivas.js";

// Configuración › Estilo visual › Generador de imágenes (2026-12-26): con cuál
// se hacen las imágenes cuando no se pide otro. Es del creator y no de la voz:
// una carpeta con voz propia usa el mismo.
//
// Se guarda al elegir, como el estilo de arriba.

export function GeneradorDeImagenes() {
  const config = useImagesConfig();
  // Lo que eligió en esta visita; sin nada, lo que dice el servidor.
  const [elegido, setElegido] = useState<string | null>(null);
  // Igual que la galería: los guardados salen en fila, solo el último avisa, y
  // si falla se regresa a lo último que el servidor sí aceptó.
  const cola = useRef<Promise<void>>(Promise.resolve());
  const ultimo = useRef(0);
  const confirmado = useRef<string | null>(null);

  // Con uno solo no hay nada que elegir.
  if (!config || config.generators.length < 2) return null;

  const actual = elegido ?? config.defaultGenerator;
  const retirado = elegido === null ? config.retiredGenerator : null;
  const nombreDelActual = config.generators.find(({ id }) => id === actual)?.name;

  const yaEligio = elegido !== null || config.generatorChosen;

  function elegir({ id, name }: ImageGeneratorDto) {
    // Si nunca eligió, o el suyo salió de la lista, el marcado es el principal:
    // tocarlo sí se guarda, y ya no cambia si el orden de la lista cambia.
    if (id === actual && yaEligio) return;
    const turno = ++ultimo.current;
    setElegido(id);
    cola.current = cola.current.then(async () => {
      try {
        await apiFetch<SetImageGeneratorBody>("/api/images/generator", {
          method: "PUT",
          body: { generator: id } satisfies SetImageGeneratorBody,
        });
        confirmado.current = id;
        forgetImagesConfig();
        if (turno === ultimo.current) {
          showToast({
            title: `Guardado. Haremos tus imágenes con ${name}.`,
            tone: "success",
            durationMs: 2600,
          });
        }
      } catch (e) {
        if (turno !== ultimo.current) return;
        setElegido(confirmado.current);
        showToast({
          title: "No se guardó el generador",
          description:
            e instanceof ApiError ? e.message : "Revisa tu conexión e inténtalo de nuevo.",
        });
      }
    });
  }

  return (
    <div className="mt-8">
      <Seccion
        icono={WandSparkles}
        titulo="Generador de imágenes"
        subtitulo="Con cuál hacemos tus imágenes cuando no pides otro. Todos cuestan lo mismo."
      >
        <div
          role="radiogroup"
          aria-label="Generador de imágenes"
          className="grid gap-2.5 md:grid-cols-2"
        >
          {config.generators.map((generador) => (
            <Opcion
              key={generador.id}
              generador={generador}
              activo={generador.id === actual}
              onElegir={() => elegir(generador)}
            />
          ))}
        </div>
        {retirado && (
          <p className="text-sm text-fg-secondary">
            {retirado} ya no está disponible. Mientras tanto usamos {nombreDelActual}; elige otro si
            prefieres.
          </p>
        )}
      </Seccion>
    </div>
  );
}

function Opcion({
  generador,
  activo,
  onElegir,
}: {
  generador: ImageGeneratorDto;
  activo: boolean;
  onElegir: () => void;
}) {
  const nota = strengthNote(generador.strength);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activo}
      onClick={onElegir}
      className={`flex items-start gap-3 rounded-lg border-[1.5px] p-3.5 text-left transition-colors ${
        activo ? "border-line-focus bg-tint-plum" : "border-line bg-card hover:bg-secondary"
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 size-4.5 shrink-0 rounded-full bg-card ${
          activo ? "border-5 border-primary" : "border-2 border-fg-muted"
        }`}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-semibold text-fg">{generador.name}</span>
        {nota && <span className="mt-0.5 block text-xs text-fg-secondary">{nota}</span>}
      </span>
    </button>
  );
}
