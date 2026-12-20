import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { EncabezadoDePagina } from "../../components/configuracion/primitivas.js";
import { ResumenDeMemoria } from "../../components/memoria/ResumenDeMemoria.js";

// Configuración › Voz de marca › Memoria (F12.7 PR7): lo que Presencia recuerda
// del creator. La de una carpeta con memoria propia vive en su pantalla.

export function MemoriaPage() {
  return (
    <div>
      <Link
        to="/configuracion/voz-de-marca"
        className="mb-3 inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-accent hover:underline"
      >
        <ArrowLeft size={15} strokeWidth={2} aria-hidden />
        Voz de marca
      </Link>
      <EncabezadoDePagina
        titulo="Lo que recuerdo de ti"
        subtitulo="Lo aprendo en tus chats y lo uso para que no tengas que repetirlo. Lo que tú escribas aquí, yo no lo cambio."
      />
      <ResumenDeMemoria />
    </div>
  );
}
