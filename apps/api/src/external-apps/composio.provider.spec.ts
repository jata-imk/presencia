import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComposioProvider } from "./composio.provider.js";
import { ExternalAppsRejectedError, ExternalAppsUnavailableError } from "./errors.js";

// Las respuestas son las que dio Composio en la sonda del 2026-12-30.

const OWNER = "11111111-2222-4333-8444-555555555555";
const REF = "ca_de-prueba-1";
const DRIVE = "https://www.googleapis.com/auth/drive";
const EMAIL = "https://www.googleapis.com/auth/userinfo.email";

let fetchMock: ReturnType<typeof vi.fn>;
let provider: ComposioProvider;

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const fail = (status: number, slug: string) =>
  json(status, { error: { message: `Connection "${REF}" algo`, slug, status } });
const answer = (...responses: Response[]) => {
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
};
const calls = () =>
  fetchMock.mock.calls.map(([url, init]) => {
    const { method, body } = init as { method: string; body?: string };
    const { pathname, search } = new URL(url as string);
    return {
      call: `${method} ${pathname.replace("/api/v3.1", "")}`,
      search,
      body: body ? (JSON.parse(body) as unknown) : undefined,
    };
  });
const account = (extra: object = {}) => ({
  id: REF,
  user_id: OWNER,
  status: "ACTIVE",
  toolkit: { slug: "notion" },
  requested_scopes: [],
  state: { authScheme: "OAUTH2", val: { status: "ACTIVE", access_token: "REDACTED" } },
  ...extra,
});

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  provider = new ComposioProvider("llave-de-prueba");
});
afterEach(() => vi.unstubAllGlobals());

describe("createLink", () => {
  const input = { app: "notion", ownerId: OWNER, callbackUrl: "https://app.test/regreso" };
  const link = json(201, {
    link_token: "lk_1",
    redirect_url: "https://connect.composio.dev/link/lk_1",
    expires_at: "2026-12-31T04:41:08.576Z",
    connected_account_id: REF,
  });

  it("reusa la configuración que ya hay y manda solo el id de Presencia", async () => {
    answer(json(200, { items: [{ id: "ac_1", status: "ENABLED" }] }), link.clone());
    expect(await provider.createLink(input)).toEqual({
      ref: REF,
      redirectUrl: "https://connect.composio.dev/link/lk_1?locale=es",
    });
    expect(calls()[1]).toMatchObject({
      call: "POST /connected_accounts/link",
      body: { auth_config_id: "ac_1", user_id: OWNER, callback_url: input.callbackUrl },
    });
  });

  it("la crea la primera vez", async () => {
    answer(json(200, { items: [] }), json(201, { auth_config: { id: "ac_2" } }), link.clone());
    await provider.createLink(input);
    expect(calls()[1]).toMatchObject({
      call: "POST /auth_configs",
      body: { toolkit: { slug: "notion" }, auth_config: { type: "use_composio_managed_auth" } },
    });
  });

  it("una app apagada en el panel no se conecta, ni se crea otra vez", async () => {
    answer(json(200, { items: [{ id: "ac_1", status: "DISABLED" }] }));
    await expect(provider.createLink(input)).rejects.toThrow(ExternalAppsRejectedError);
    expect(calls()).toHaveLength(1);
    expect(calls()[0]?.search).toContain("show_disabled=true");
  });

  it("si quedaron dos configuraciones, apagar una basta", async () => {
    answer(
      json(200, {
        items: [
          { id: "ac_1", status: "ENABLED" },
          { id: "ac_2", status: "DISABLED" },
        ],
      }),
    );
    await expect(provider.createLink(input)).rejects.toThrow(ExternalAppsRejectedError);
  });

  it("no entrega una dirección que no sea https", async () => {
    answer(
      json(200, { items: [{ id: "ac_1", status: "ENABLED" }] }),
      json(201, { connected_account_id: REF, redirect_url: "javascript:alert(1)" }),
    );
    await expect(provider.createLink(input)).rejects.toThrow(ExternalAppsUnavailableError);
  });
});

describe("getAccount", () => {
  it("lee el dueño, la app, el estado y el nombre de la cuenta", async () => {
    answer(
      json(200, account({ state: { val: { displayName: " Notion de Ana ", scope: undefined } } })),
    );
    expect(await provider.getAccount(REF)).toEqual({
      ref: REF,
      ownerId: OWNER,
      app: "notion",
      status: "active",
      label: "Notion de Ana",
      missingPermission: false,
    });
  });

  it.each([
    ["INITIATED", "waiting"],
    ["FAILED", "ended"],
    ["EXPIRED", "ended"],
    ["REVOKED", "ended"],
    ["ALGO_NUEVO", "ended"],
  ])("%s es %s", async (status, expected) => {
    answer(json(200, account({ status })));
    expect((await provider.getAccount(REF))?.status).toBe(expected);
  });

  it.each([
    ["sin marcar la casilla de Drive", `${EMAIL} openid`, true],
    ["con la casilla marcada", `${DRIVE} ${EMAIL} openid`, false],
  ])("Google %s", async (_, scope, missing) => {
    answer(json(200, account({ requested_scopes: [DRIVE, EMAIL], state: { val: { scope } } })));
    expect((await provider.getAccount(REF))?.missingPermission).toBe(missing);
  });

  it("una app que no es de Google no se juzga por sus permisos", async () => {
    answer(
      json(
        200,
        account({ requested_scopes: ["user", "user:email"], state: { val: { scope: "" } } }),
      ),
    );
    expect((await provider.getAccount(REF))?.missingPermission).toBe(false);
  });

  it("una que ya no existe es null", async () => {
    answer(fail(404, "ConnectedAccount_ResourceNotFound"));
    expect(await provider.getAccount(REF)).toBeNull();
  });
});

describe("release", () => {
  const ok = () => json(200, { success: true });

  it("revoca antes de borrar", async () => {
    answer(json(200, { revoked_tokens: ["access_token", "refresh_token"] }), ok());
    expect(await provider.release(REF)).toBe("released");
    expect(calls().map(({ call }) => call)).toEqual([
      `POST /connected_accounts/${REF}/revoke`,
      `DELETE /connected_accounts/${REF}`,
    ]);
  });

  it("si la app no deja retirar el permiso, borra y lo dice", async () => {
    answer(fail(400, "ConnectedAccount_BadRequest"), json(200, account()), ok());
    expect(await provider.release(REF)).toBe("unconfirmed");
  });

  it("si existía y no se pudo revocar porque falta su configuración, también lo dice", async () => {
    answer(fail(404, "ConnectedAccount_ResourceNotFound"), json(200, account()), ok());
    expect(await provider.release(REF)).toBe("unconfirmed");
  });

  it.each(["INITIATED", "FAILED", "REVOKED"])(
    "sin permiso (%s) no hay nada que quitar allá",
    async (status) => {
      answer(fail(400, "ConnectedAccount_BadRequest"), json(200, account({ status })), ok());
      expect(await provider.release(REF)).toBe("released");
    },
  );

  it("con force, si la app no contesta se borra de todos modos y lo dice", async () => {
    answer(fail(500, "ConnectedAccount_RevokeFailed"), json(200, account()), ok());
    expect(await provider.release(REF, { force: true })).toBe("unconfirmed");
    expect(calls().at(-1)?.call).toBe(`DELETE /connected_accounts/${REF}`);
  });

  it("sin revocar, solo borra la conexión", async () => {
    answer(ok());
    expect(await provider.release(REF, { revoke: false })).toBe("released");
    expect(calls().map(({ call }) => call)).toEqual([`DELETE /connected_accounts/${REF}`]);
  });

  it("con force y Composio caído, sigue en duda", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(provider.release(REF, { force: true })).rejects.toThrow(
      ExternalAppsUnavailableError,
    );
  });

  it.each([
    ["INITIATED", "released"],
    ["EXPIRED", "unconfirmed"],
    ["INACTIVE", "unconfirmed"],
  ])("si no está activa (%s), depende de si tuvo permiso", async (status, outcome) => {
    answer(fail(409, "ConnectedAccount_NonRevokableState"), json(200, account({ status })), ok());
    expect(await provider.release(REF)).toBe(outcome);
  });

  // Los dos textos son de Composio, medidos el 2026-12-30.
  it.each([
    "Connection expired before authorization was started",
    "Authorization was started but not completed within 10 minutes",
  ])("un enlace que nadie terminó vence sin dejar nada que quitar (%s)", async (status_reason) => {
    answer(
      fail(409, "ConnectedAccount_NonRevokableState"),
      json(200, account({ status: "EXPIRED", status_reason })),
      ok(),
    );
    expect(await provider.release(REF)).toBe("released");
  });

  it("si ya no existe, no da por hecho que la app retiró el permiso", async () => {
    answer(fail(404, "x"), fail(404, "x"), fail(404, "x"));
    expect(await provider.release(REF)).toBe("unconfirmed");
  });

  it.each([
    ["500", () => Promise.resolve(fail(500, "ConnectedAccount_RevokeFailed"))],
    ["429", () => Promise.resolve(fail(429, "RateLimit"))],
    ["nuestra llave sin permiso", () => Promise.resolve(fail(403, "Auth_Forbidden"))],
    ["un corte", () => Promise.reject(new TypeError("fetch failed"))],
    ["una página de error", () => Promise.resolve(new Response("<html>", { status: 404 }))],
  ])("si revocar falla (%s) no borra: queda en duda", async (_, respond) => {
    fetchMock.mockReturnValueOnce(respond());
    await expect(provider.release(REF)).rejects.toThrow(ExternalAppsUnavailableError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("si revocó y falla al borrar, también queda en duda", async () => {
    answer(json(200, {}), fail(500, "x"));
    await expect(provider.release(REF)).rejects.toThrow(ExternalAppsUnavailableError);
  });
});

it("ningún error lleva la referencia, la llave ni el código de regreso", async () => {
  const session = "codigo-de-un-solo-uso";
  answer(fail(400, `raro ${REF}`), fail(500, "ConnectedAccount_X"), fail(400, "Mismatch"));
  const errors = await Promise.all([
    provider.getAccount(REF).catch(String),
    provider.getAccount(REF).catch(String),
    provider.completeSession(session, OWNER).catch(String),
  ]);
  const said = JSON.stringify(errors);
  expect(said).toContain("Composio respondió 500 (ConnectedAccount_X)");
  for (const secret of [REF, "llave-de-prueba", session, OWNER]) expect(said).not.toContain(secret);
});

it("la lista avisa cuando puede haber más", async () => {
  answer(json(200, { items: [account()], next_cursor: "2" }), json(200, { items: [account()] }));
  expect((await provider.listAccounts(OWNER)).complete).toBe(false);
  expect((await provider.listAccounts(OWNER)).complete).toBe(true);
  expect(calls()[0]?.search).toContain(`user_ids=${OWNER}`);
});
