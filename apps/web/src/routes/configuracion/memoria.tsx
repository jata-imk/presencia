import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { EncabezadoDePagina } from "../../components/configuracion/primitivas.js";
import { EntradasDeMemoria } from "../../components/memoria/EntradasDeMemoria.js";
import { ResumenDeMemoria } from "../../components/memoria/ResumenDeMemoria.js";

// Configuración › Voz de marca › Memoria (F12.7 PR7): lo que Presencia recuerda
// del creator, y las entradas de donde sale. La de una carpeta con memoria
// propia vive en su pantalla.

const VOLVER =
  "mb-3 inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-accent hover:underline";

export function MemoriaPage() {
  return (
    <div>
      <Link to="/configuracion/voz-de-marca" className={VOLVER}>
        <ArrowLeft size={15} strokeWidth={2} aria-hidden />
        Voz de marca
      </Link>
      <EncabezadoDePagina
        titulo="Lo que recuerdo de ti"
        subtitulo="Lo aprendo en tus chats y lo uso para que no tengas que repetirlo."
      />
      <ResumenDeMemoria />
    </div>
  );
}

export function MemoriaEntradasPage() {
  return (
    <div>
      <Link to="/configuracion/voz-de-marca/memoria" className={VOLVER}>
        <ArrowLeft size={15} strokeWidth={2} aria-hidden />
        Lo que recuerdo de ti
      </Link>
      <EncabezadoDePagina
        titulo="Lo que guardé de ti"
        subtitulo="De aquí sale tu resumen, y esto es lo que uso en tus chats. Lo que tú escribas aquí, yo no lo cambio."
      />
      <EntradasDeMemoria />
    </div>
  );
}
