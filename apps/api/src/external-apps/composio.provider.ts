import { z } from "zod";
import { ExternalAppsRejectedError, ExternalAppsUnavailableError } from "./errors.js";
import type {
  ExternalAccount,
  ExternalAppsProvider,
  ReleaseOptions,
  ReleaseOutcome,
} from "./external-apps.provider.js";

// Composio por REST (ADR-035). Su SDK pide un Node más nuevo y es solo ESM.
//
// No usa ProviderHttpClient (publishing): aquel guarda el cuerpo del error para
// explicarlo, y el de Composio repite el id de la conexión.

const BASE_URL = "https://backend.composio.dev/api/v3.1";
/** Revocar y borrar son dos llamadas seguidas dentro de un clic. */
const TIMEOUT_MS = 15_000;
/** Las lecturas van dentro de una pantalla que espera. */
const READ_TIMEOUT_MS = 5_000;
const LIST_LIMIT = 200;
const LABEL_MAX = 120;

const errorSchema = z.object({ error: z.object({ slug: z.string().regex(/^\w{1,80}$/) }) });
const authConfigSchema = z.object({ id: z.string(), status: z.string() });
const authConfigsSchema = z.object({ items: z.array(authConfigSchema) });
const createdConfigSchema = z.object({ auth_config: z.object({ id: z.string() }) });
const linkSchema = z.object({
  connected_account_id: z.string().min(1),
  // Va a `location.assign` en el navegador.
  redirect_url: z.url({ protocol: /^https$/ }),
});
const completedSchema = z.object({ connected_account_id: z.string().min(1) });
const accountSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  status: z.string(),
  status_reason: z.string().nullish(),
  toolkit: z.object({ slug: z.string() }),
  requested_scopes: z.array(z.string()).nullish(),
  state: z
    .object({
      val: z.object({ displayName: z.unknown(), scope: z.unknown() }).partial().nullish(),
    })
    .nullish(),
});
const accountsSchema = z.object({
  items: z.array(accountSchema),
  next_cursor: z.string().nullish(),
});

const GOOGLE_SCOPE = /^https:\/\/(www\.googleapis\.com\/auth|mail\.google\.com)\//;
const IDENTITY_SCOPE = /\/auth\/userinfo\./;

/**
 * Google enseña cada permiso con su casilla: sin marcarla, la conexión queda
 * activa y no sirve para nada. Dar solo algunos sí vale: lo decidió el creator.
 */
function lacksPermission(requested: readonly string[], granted: unknown): boolean {
  const needed = requested.filter((s) => GOOGLE_SCOPE.test(s) && !IDENTITY_SCOPE.test(s));
  if (needed.length === 0 || typeof granted !== "string") return false;
  const given = new Set(granted.split(/\s+/));
  return !needed.some((scope) => given.has(scope));
}

function toAccount(raw: z.infer<typeof accountSchema>): ExternalAccount {
  const { displayName, scope } = raw.state?.val ?? {};
  return {
    ref: raw.id,
    ownerId: raw.user_id,
    app: raw.toolkit.slug,
    status:
      raw.status === "ACTIVE"
        ? "active"
        : raw.status === "INITIALIZING" || raw.status === "INITIATED"
          ? "waiting"
          : "ended",
    label:
      typeof displayName === "string" && displayName.trim()
        ? displayName.trim().slice(0, LABEL_MAX)
        : null,
    missingPermission: lacksPermission(raw.requested_scopes ?? [], scope),
  };
}

const NOTHING_GRANTED = new Set(["INITIALIZING", "INITIATED", "FAILED", "REVOKED"]);

/**
 * Consta que la app no tiene un permiso que retirar. `EXPIRED` es tanto un enlace
 * que nadie terminó como una conexión que venció: solo el motivo los distingue. Si
 * su texto cambia, se avisa de más, no de menos.
 */
const nothingGranted = ({ status, status_reason }: z.infer<typeof accountSchema>): boolean =>
  NOTHING_GRANTED.has(status) ||
  (status === "EXPIRED" && /before authorization|not completed/i.test(status_reason ?? ""));

const accountPath = (ref: string) => `/connected_accounts/${encodeURIComponent(ref)}`;

export class ComposioProvider implements ExternalAppsProvider {
  constructor(private readonly apiKey: string) {}

  async createLink({
    app,
    ownerId,
    callbackUrl,
  }: {
    app: string;
    ownerId: string;
    callbackUrl: string;
  }) {
    const authConfigId = await this.authConfigFor(app);
    const link = await this.request("POST", "/connected_accounts/link", linkSchema, {
      body: { auth_config_id: authConfigId, user_id: ownerId, callback_url: callbackUrl },
    });
    const redirect = new URL(link.redirect_url);
    redirect.searchParams.set("locale", "es");
    return { ref: link.connected_account_id, redirectUrl: redirect.href };
  }

  async completeSession(sessionUri: string, ownerId: string) {
    const done = await this.request("POST", "/connected_accounts/complete_auth", completedSchema, {
      body: { session_uri: sessionUri, user_id: ownerId },
    });
    return { ref: done.connected_account_id };
  }

  async getAccount(ref: string): Promise<ExternalAccount | null> {
    const raw = await this.rawAccount(ref);
    return raw && toAccount(raw);
  }

  async listAccounts(ownerId: string) {
    const query = new URLSearchParams({ user_ids: ownerId, limit: String(LIST_LIMIT) });
    const page = await this.request("GET", `/connected_accounts?${query}`, accountsSchema, {
      timeoutMs: READ_TIMEOUT_MS,
    });
    return { accounts: page.items.map(toAccount), complete: !page.next_cursor };
  }

  /**
   * Primero revocar y luego borrar, como lo pide Composio: borrar también revoca,
   * pero en segundo plano y sin decir si pudo. Sus respuestas a revocar: 400, la
   * app no lo permite; 404, no existe o se borró su configuración en el panel; 409,
   * no está activa, y una vencida sí tuvo permiso; 500, no pudo.
   */
  async release(
    ref: string,
    { force = false, revoke = true }: ReleaseOptions = {},
  ): Promise<ReleaseOutcome> {
    if (!revoke) {
      await this.statusOf("DELETE", accountPath(ref), [404]);
      return "released";
    }
    let revoked: number;
    try {
      revoked = await this.statusOf("POST", `${accountPath(ref)}/revoke`, [400, 404, 409]);
    } catch (error) {
      if (!force) throw error;
      revoked = 500;
    }
    // Sin un sí de la app, solo cuenta como retirado si consta que no había permiso.
    // Una que ya no existe no lo prueba: pudo borrarla un intento cuya respuesta se
    // perdió.
    const left = revoked === 200 ? null : await this.rawAccount(ref);
    await this.statusOf("DELETE", accountPath(ref), [404]);
    const clean = revoked === 200 || (left !== null && nothingGranted(left));
    return clean ? "released" : "unconfirmed";
  }

  private async rawAccount(ref: string): Promise<z.infer<typeof accountSchema> | null> {
    try {
      return await this.request("GET", accountPath(ref), accountSchema, {
        timeoutMs: READ_TIMEOUT_MS,
      });
    } catch (error) {
      if (error instanceof ExternalAppsRejectedError && error.status === 404) return null;
      throw error;
    }
  }

  /** 200 si salió bien, o el rechazo si es uno de los esperados; cualquier otro lanza. */
  private async statusOf(method: string, path: string, expected: number[]): Promise<number> {
    try {
      await this.request(method, path, z.unknown());
      return 200;
    } catch (error) {
      if (error instanceof ExternalAppsRejectedError && expected.includes(error.status)) {
        return error.status;
      }
      throw error;
    }
  }

  /**
   * La configuración administrada de una app, una para todos los creators, o la
   * crea la primera vez. Apagarla en el panel de Composio es cómo se cierra una
   * app en un incidente, y Composio crea enlaces aunque esté apagada: por eso se
   * revisa en cada conexión, sin guardarla en memoria.
   */
  private async authConfigFor(app: string): Promise<string> {
    const query = new URLSearchParams({
      toolkit_slug: app,
      is_composio_managed: "true",
      show_disabled: "true",
    });
    const { items } = await this.request("GET", `/auth_configs?${query}`, authConfigsSchema);
    // Una apagada basta: dos creators que la estrenan a la vez pueden dejar dos.
    if (items.some((config) => config.status !== "ENABLED")) {
      throw new ExternalAppsRejectedError(`${app} está apagada en Composio`, 409);
    }
    if (items[0]) return items[0].id;
    const created = await this.request("POST", "/auth_configs", createdConfigSchema, {
      body: {
        toolkit: { slug: app },
        auth_config: { type: "use_composio_managed_auth", name: `presencia-${app}` },
      },
    });
    return created.auth_config.id;
  }

  private async request<T>(
    method: string,
    path: string,
    schema: z.ZodType<T>,
    { body, timeoutMs = TIMEOUT_MS }: { body?: unknown; timeoutMs?: number } = {},
  ): Promise<T> {
    let res: Response;
    let payload: unknown;
    try {
      res = await fetch(BASE_URL + path, {
        method,
        headers: {
          "x-api-key": this.apiKey,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      payload = text ? JSON.parse(text) : null;
    } catch (error) {
      const name = error instanceof Error ? error.name : "error";
      throw new ExternalAppsUnavailableError(`Composio no contestó bien (${name})`);
    }
    if (!res.ok) {
      const code = errorSchema.safeParse(payload).data?.error.slug ?? "sin código";
      const message = `Composio respondió ${res.status} (${code})`;
      // 401 y 403 hablan de nuestra llave, no de lo que pidió el creator.
      if (res.status >= 500 || [401, 403, 429].includes(res.status)) {
        throw new ExternalAppsUnavailableError(message);
      }
      throw new ExternalAppsRejectedError(message, res.status);
    }
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new ExternalAppsUnavailableError("Composio respondió algo que no se entiende");
    }
    return parsed.data;
  }
}
