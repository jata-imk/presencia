// Los errores del puerto, como en publishing/errors.ts. Sus mensajes llegan a los
// logs, a pg-boss y a las alertas: nunca llevan la referencia de una conexión ni
// el cuerpo de la respuesta, que la trae escrita.

/** El proveedor dijo que no: no hizo nada. */
export class ExternalAppsRejectedError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ExternalAppsRejectedError";
  }
}

/** Un corte, un 5xx, un límite o nuestra llave: no se sabe si lo hizo. */
export class ExternalAppsUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExternalAppsUnavailableError";
  }
}
