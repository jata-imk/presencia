// El puerto de las apps externas (F12.9 PR8, ADR-035): quién guarda los permisos
// del creator y los usa. Lo implementan ComposioProvider y FakeExternalAppsProvider;
// nadie más habla con Composio (el mismo trato que PostFast, regla dura #3).

/** `null` cuando el servidor no tiene la llave: la pantalla dice que está apagado. */
export const EXTERNAL_APPS_PROVIDER = Symbol("EXTERNAL_APPS_PROVIDER");

export interface ExternalAccount {
  ref: string;
  /** El id de Presencia con el que se creó. Quien llama verifica que sea el suyo. */
  ownerId: string;
  app: string;
  /** `waiting`: falta el permiso. `ended`: cancelado, vencido o retirado. */
  status: "waiting" | "active" | "ended";
  /** Con qué cuenta se conectó, si la app lo dice. */
  label: string | null;
  /** Se conectó sin dar ninguno de los permisos que la app necesita. */
  missingPermission: boolean;
}

/**
 * - `released`: el permiso ya no existe, ni en la app ni en el proveedor.
 * - `unconfirmed`: el proveedor ya no lo tiene, pero no consta que la app lo haya
 *   retirado: puede seguir en sus ajustes hasta que el creator lo quite.
 */
export type ReleaseOutcome = "released" | "unconfirmed";

export interface ReleaseOptions {
  force?: boolean;
  revoke?: boolean;
}

export interface ExternalAppsProvider {
  /** Una conexión nueva, sin permiso todavía, y la página donde se da. */
  createLink(input: {
    app: string;
    ownerId: string;
    callbackUrl: string;
  }): Promise<{ ref: string; redirectUrl: string }>;

  /**
   * Termina la conexión con el código de un solo uso que trajo el navegador. El
   * proveedor la rechaza si no la empezó `ownerId`: así nadie liga su cuenta
   * abriendo el enlace de otra persona.
   */
  completeSession(sessionUri: string, ownerId: string): Promise<{ ref: string }>;

  getAccount(ref: string): Promise<ExternalAccount | null>;

  /** Las de un creator. `complete` es `false` si puede haber más de las que trae. */
  listAccounts(ownerId: string): Promise<{ accounts: ExternalAccount[]; complete: boolean }>;

  /**
   * Retira el permiso en la app y borra la conexión. Se puede repetir. Si no se
   * sabe si quedó, lanza `ExternalAppsUnavailableError`.
   *
   * Con `force`, si la app sigue sin contestar al retirar el permiso, la conexión
   * se borra de todos modos y cuenta como `unconfirmed`.
   *
   * Con `revoke: false` solo se borra la conexión: para una que no recibió nada y
   * comparte permiso con otra que sí se usa.
   */
  release(ref: string, options?: ReleaseOptions): Promise<ReleaseOutcome>;
}
