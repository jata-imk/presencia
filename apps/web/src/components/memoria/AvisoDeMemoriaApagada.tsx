import { Link } from "react-router";
import { Aviso } from "../configuracion/primitivas.js";

/** «Recordar entre chats» apagada: lo mismo en el resumen y en sus entradas. */
export function AvisoDeMemoriaApagada() {
  return (
    <div className="mb-4">
      <Aviso>
        Tienes apagada «Recordar entre chats»: nada de esto se usa en tus chats y no se guarda nada
        nuevo. Puedes revisarlo y quitar lo que quieras.{" "}
        <Link to="/configuracion/voz-de-marca" className="font-semibold underline">
          Prenderla en tu Voz de marca
        </Link>
      </Aviso>
    </div>
  );
}
