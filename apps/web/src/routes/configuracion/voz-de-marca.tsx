import { EditorDeVoz } from "../../components/configuracion/EditorDeVoz.js";
import { EncabezadoDePagina } from "../../components/configuracion/primitivas.js";

// Configuración › Voz de marca: la voz del creator, la de todo lo que no está
// en una carpeta con voz propia (F12.7). El editor es el mismo para las dos.

export function VozDeMarcaPage() {
  return (
    <div>
      {/* Doc §1: dónde se ajusta cómo contesta el asistente, siempre a la vista. */}
      <EncabezadoDePagina
        titulo="Voz de marca"
        subtitulo="Así suena todo lo que escribimos por ti. Para cambiar cómo te contesta el asistente en un solo chat, usa «Estilo de respuesta» en su menú ＋."
      />
      <EditorDeVoz destino={{ tipo: "default" }} />
    </div>
  );
}
