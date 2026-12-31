import { randomUUID } from "node:crypto";
import "reflect-metadata";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfirmAppConnectionDto } from "@presencia/shared";
import type { DbService as DbServiceType } from "../db/db.service.js";
import { appConnections, users } from "../db/schema.js";
import type { BossService } from "../jobs/boss.service.js";
import type { AppConnectionsService as AppConnectionsServiceType } from "./app-connections.service.js";
import { ExternalAppsRejectedError, ExternalAppsUnavailableError } from "./errors.js";
import type {
  ExternalAccount,
  ExternalAppsProvider,
  ReleaseOptions,
  ReleaseOutcome,
} from "./external-apps.provider.js";

// Conectar y desconectar contra Postgres real, con un proveedor que se puede
// romper en cada paso. Lo que se cuida: que nadie use la conexión de otro, y que
// ninguna con permiso se quede viva sin una fila que la nombre.

const T = { timeout: 30_000 };

class StubProvider implements ExternalAppsProvider {
  accounts = new Map<string, ExternalAccount>();
  /** Código de regreso → conexión y quién la empezó, como el verificador de Composio. */
  sessions = new Map<string, { ref: string; ownerId: string }>();
  released: string[] = [];
  /** Las que se borraron sin tocar el permiso en la app. */
  notRevoked: string[] = [];
  outcome: ReleaseOutcome = "released";
  down = false;
  /** Cuántas lecturas fallan antes de contestar. */
  failReads = 0;
  /** La app no contesta al retirar el permiso; Composio sí. */
  revokeFails = false;
  listComplete = true;
  callbackUrl = "";

  private check() {
    if (this.down) throw new ExternalAppsUnavailableError("Composio no contestó bien");
  }
  async createLink(input: { app: string; ownerId: string; callbackUrl: string }) {
    await Promise.resolve(this.check());
    const ref = `ca_${randomUUID()}`;
    this.callbackUrl = input.callbackUrl;
    this.accounts.set(ref, {
      ref,
      ownerId: input.ownerId,
      app: input.app,
      status: "waiting",
      label: null,
      missingPermission: false,
    });
    return { ref, redirectUrl: `https://connect.test/${ref}` };
  }
  async completeSession(sessionUri: string, ownerId: string) {
    await Promise.resolve(this.check());
    const session = this.sessions.get(sessionUri);
    this.sessions.delete(sessionUri);
    if (session?.ownerId !== ownerId) throw new ExternalAppsRejectedError("no coincide", 400);
    this.grant(session.ref);
    return { ref: session.ref };
  }
  async getAccount(ref: string) {
    await Promise.resolve(this.check());
    if (this.failReads-- > 0) throw new ExternalAppsUnavailableError("Composio no contestó bien");
    return this.accounts.get(ref) ?? null;
  }
  async listAccounts(ownerId: string) {
    await Promise.resolve(this.check());
    const accounts = [...this.accounts.values()].filter((a) => a.ownerId === ownerId);
    return { accounts, complete: this.listComplete };
  }
  async release(
    ref: string,
    { force = false, revoke = true }: ReleaseOptions = {},
  ): Promise<ReleaseOutcome> {
    await Promise.resolve(this.check());
    if (this.revokeFails && !force) throw new ExternalAppsUnavailableError("no se pudo retirar");
    this.accounts.delete(ref);
    this.released.push(ref);
    if (!revoke) this.notRevoked.push(ref);
    return this.revokeFails ? "unconfirmed" : this.outcome;
  }
  /** El creator dio permiso en la página de la app. */
  grant(ref: string, extra: Partial<ExternalAccount> = {}) {
    this.accounts.set(ref, {
      ...this.accounts.get(ref)!,
      status: "active",
      label: "Notion de Ana",
      ...extra,
    });
  }
}

let dbService: DbServiceType;
let Service: typeof AppConnectionsServiceType;
let Repository: new () => ConstructorParameters<typeof AppConnectionsServiceType>[1];
let service: AppConnectionsServiceType;
let provider: StubProvider;
let enqueue: ReturnType<typeof vi.fn>;
let userA: string;
let userB: string;

const rows = (user = userA) =>
  dbService.runWithTenant(user, (tx) => tx.select().from(appConnections));
const row = async (app = "notion", user = userA) => (await rows(user)).find((r) => r.app === app)!;
const start = async (app = "notion", user = userA) => {
  await service.start(user, app);
  return row(app, user);
};
const connect = async (app = "notion", user = userA) => {
  const pending = await start(app, user);
  provider.grant(pending.providerRef);
  const done = await service.confirm(user, { connectionId: pending.id });
  expect(done.result).toBe("connected");
  return row(app, user);
};
const app = (dto: ConfirmAppConnectionDto) => ("app" in dto ? dto.app : dto.connection.app);

beforeAll(async () => {
  try {
    process.loadEnvFile("../../.env");
  } catch {
    // En CI las variables llegan por entorno.
  }
  const { DbService } = await import("../db/db.service.js");
  ({ AppConnectionsService: Service } = await import("./app-connections.service.js"));
  ({ AppConnectionsRepository: Repository } = await import("./app-connections.repository.js"));
  dbService = new DbService();
  const created = await dbService.db
    .insert(users)
    .values(["a", "b"].map((n) => ({ name: n, email: `apps-${n}-${randomUUID()}@test.local` })))
    .returning({ id: users.id });
  [userA, userB] = created.map(({ id }) => id) as [string, string];
}, 30_000);

afterAll(async () => {
  await dbService.db.delete(users).where(inArray(users.id, [userA, userB]));
  await dbService.onModuleDestroy();
}, 30_000);

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  for (const user of [userA, userB])
    await dbService.runWithTenant(user, (tx) => tx.delete(appConnections));
  provider = new StubProvider();
  enqueue = vi.fn().mockResolvedValue(true);
  service = new Service(dbService, new Repository(), provider, {
    enqueue,
  } as unknown as BossService);
  service.requireSession = false;
  service.readPauseMs = 0;
}, 30_000);

describe("conectar", () => {
  it(
    "queda a medias, con su limpieza a los 30 minutos, hasta que vuelve con permiso",
    T,
    async () => {
      const pending = await start();
      expect(pending.status).toBe("pending");
      expect(new URL(provider.callbackUrl).pathname).toBe("/configuracion/apps");
      expect(new URL(provider.callbackUrl).searchParams.get("conexion")).toBe(pending.id);
      expect(enqueue).toHaveBeenCalledWith(
        "apps.release",
        { userId: userA, connectionId: pending.id },
        expect.objectContaining({ startAfterSeconds: 1800 }),
      );

      provider.grant(pending.providerRef);
      const done = await service.confirm(userA, { connectionId: pending.id });
      expect(done).toMatchObject({
        result: "connected",
        connection: { app: "notion", status: "active", accountLabel: "Notion de Ana" },
      });
      // Recargar la página al volver no la rompe.
      expect((await service.confirm(userA, { connectionId: pending.id })).result).toBe("connected");
      expect(provider.released).toEqual([]);
    },
  );

  it("nada de lo que se responde trae la referencia del proveedor", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef);
    const answers = [
      await service.confirm(userA, { connectionId: pending.id }),
      await service.list(userA),
      await service.disconnect(userA, pending.id, "active"),
    ];
    expect(JSON.stringify(answers)).not.toContain(pending.providerRef);
  });

  it("una app conectada no se conecta dos veces", T, async () => {
    await connect();
    await expect(service.start(userA, "notion")).rejects.toThrow("Ya tienes conectada");
    expect(provider.accounts.size).toBe(1);
  });

  it("empezar de nuevo retira la que estaba a medias", T, async () => {
    const first = await start();
    const second = await start();
    expect(provider.released).toEqual([first.providerRef]);
    expect(second.id).not.toBe(first.id);
    expect(await rows()).toHaveLength(1);
  });

  it("dos clics a la vez dejan una sola conexión, y la otra se retira", T, async () => {
    const results = await Promise.allSettled([
      service.start(userA, "notion"),
      service.start(userA, "notion"),
    ]);
    const [saved] = await rows();
    expect(await rows()).toHaveLength(1);
    expect([...provider.accounts.keys()]).toEqual([saved!.providerRef]);
    expect(results.some((r) => r.status === "fulfilled")).toBe(true);
  });

  it("sin cola que la limpie, no se entrega el enlace", T, async () => {
    enqueue.mockRejectedValue(new Error("no hay cola"));
    await expect(service.start(userA, "notion")).rejects.toThrow("No pudimos comunicarnos");
    expect(provider.accounts.size).toBe(0);
    expect(await rows()).toEqual([]);
  });

  it("«Continuar» en otra pestaña no tumba la que se acaba de conectar", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef);
    // La otra pestaña leyó «sin terminar» justo antes de que esta terminara.
    const repo = (service as unknown as { repo: InstanceType<typeof Repository> }).repo;
    vi.spyOn(repo, "findByApp").mockImplementationOnce(async () => {
      await service.confirm(userA, { connectionId: pending.id });
      return pending;
    });
    await expect(service.start(userA, "notion")).rejects.toThrow("otra pestaña");
    expect((await row()).status).toBe("active");
    expect([...provider.accounts.keys()]).toEqual([pending.providerRef]);
  });

  it("si cancela, no queda nada", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef, { status: "ended" });
    expect(await service.confirm(userA, { connectionId: pending.id })).toEqual({
      result: "cancelled",
      app: "notion",
    });
    expect(await rows()).toEqual([]);
    expect(provider.accounts.size).toBe(0);
  });

  it("sin la casilla de Google no se da por buena", T, async () => {
    const pending = await start("googledrive");
    provider.grant(pending.providerRef, { missingPermission: true });
    const done = await service.confirm(userA, { connectionId: pending.id });
    expect(done).toEqual({ result: "missing_permission", app: "googledrive" });
    expect(provider.released).toEqual([pending.providerRef]);
    expect(provider.notRevoked).toEqual([]);
  });

  it("olvidar la casilla en una de Google no corta las otras de Google", T, async () => {
    await connect("googledrive");
    const pending = await start("googledocs");
    provider.grant(pending.providerRef, { missingPermission: true });
    const done = await service.confirm(userA, { connectionId: pending.id });
    expect(done.result).toBe("missing_permission");
    expect(provider.notRevoked).toEqual([pending.providerRef]);
    expect((await rows()).map((r) => [r.app, r.status])).toEqual([["googledrive", "active"]]);
  });

  it.each([
    ["de otro usuario", () => ({ ownerId: userB })],
    ["de otra app", () => ({ app: "googledrive" })],
  ])("si el proveedor dice que es %s, se retira", T, async (_, extra) => {
    const pending = await start();
    provider.grant(pending.providerRef, extra());
    const done = await service.confirm(userA, { connectionId: pending.id });
    expect(done.result).toBe("rejected");
    expect(provider.released).toEqual([pending.providerRef]);
    expect(await rows()).toEqual([]);
  });

  it("si el proveedor no contesta al volver, no se pierde: se puede repetir", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef);
    provider.down = true;
    await expect(service.confirm(userA, { connectionId: pending.id })).rejects.toThrow(
      "No pudimos comunicarnos",
    );
    provider.down = false;
    expect((await service.confirm(userA, { connectionId: pending.id })).result).toBe("connected");
  });
});

describe("en producción", () => {
  beforeEach(() => {
    service.requireSession = true;
  });

  it("volver con el código de quien empezó la conecta", T, async () => {
    const pending = await start();
    provider.sessions.set("codigo", { ref: pending.providerRef, ownerId: userA });
    expect((await service.confirm(userA, { sessionUri: "codigo" })).result).toBe("connected");
    // El código no sirve dos veces.
    expect((await service.confirm(userA, { sessionUri: "codigo" })).result).toBe("rejected");
    expect((await row()).status).toBe("active");
  });

  it("un tropiezo al leerla después de gastar el código no la pierde", T, async () => {
    const pending = await start();
    provider.sessions.set("codigo", { ref: pending.providerRef, ownerId: userA });
    provider.failReads = 2;
    expect((await service.confirm(userA, { sessionUri: "codigo" })).result).toBe("connected");
  });

  it("abrir el enlace de otra persona no le entrega la cuenta", T, async () => {
    // A empieza y le manda el enlace a B, que da permiso y vuelve con su sesión.
    const pending = await start();
    provider.sessions.set("codigo", { ref: pending.providerRef, ownerId: userA });
    expect(await service.confirm(userB, { sessionUri: "codigo" })).toEqual({
      result: "rejected",
      app: null,
    });
    expect((await row()).status).toBe("pending");
    expect(await rows(userB)).toEqual([]);
  });

  it("sin código no se acepta aunque ya tenga permiso, y se retira", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef);
    const done = await service.confirm(userA, { connectionId: pending.id });
    expect(done).toEqual({ result: "rejected", app: "notion" });
    expect(provider.released).toEqual([pending.providerRef]);
    expect(await rows()).toEqual([]);
  });

  it("un código bueno de una que ya se quitó aquí se retira allá", T, async () => {
    const pending = await start();
    provider.sessions.set("codigo", { ref: pending.providerRef, ownerId: userA });
    await dbService.runWithTenant(userA, (tx) => tx.delete(appConnections));
    expect((await service.confirm(userA, { sessionUri: "codigo" })).result).toBe("rejected");
    expect(provider.released).toEqual([pending.providerRef]);
  });
});

describe("otro usuario", () => {
  it("no ve, no confirma y no desconecta la que no es suya", T, async () => {
    const pending = await start();
    provider.grant(pending.providerRef);
    expect((await service.list(userB)).connections).toEqual([]);
    const done = await service.confirm(userB, { connectionId: pending.id });
    expect([done.result, app(done)]).toEqual(["rejected", null]);
    await expect(service.disconnect(userB, pending.id, "pending")).rejects.toThrow(
      "ya no está conectada",
    );
    await service.finishRelease({ userId: userB, connectionId: pending.id });
    expect(provider.released).toEqual([]);
    expect((await row()).status).toBe("pending");
  });

  it("conecta la misma app sin tocar la del primero", T, async () => {
    const a = await connect("notion", userA);
    const b = await connect("notion", userB);
    expect(a.providerRef).not.toBe(b.providerRef);
    await service.disconnect(userB, b.id, "active");
    expect((await row()).status).toBe("active");
  });
});

describe("desconectar", () => {
  it("retira el permiso y borra la fila", T, async () => {
    const active = await connect();
    expect(await service.disconnect(userA, active.id, "active")).toEqual({
      result: "disconnected",
    });
    expect(provider.released).toEqual([active.providerRef]);
    expect(await rows()).toEqual([]);
  });

  it("si la app no deja retirarlo desde fuera, queda a la vista hasta que lo lea", T, async () => {
    const active = await connect();
    provider.outcome = "unconfirmed";
    expect(await service.disconnect(userA, active.id, "active")).toEqual({ result: "check_app" });
    expect((await service.list(userA)).connections.map((c) => c.status)).toEqual(["check_app"]);
    // Ya no existe allá: no se vuelve a pedir, ni se puede usar.
    provider.down = true;
    expect((await service.confirm(userA, { connectionId: active.id })).result).toBe("rejected");
    // Con la pantalla atrasada, «Reintentar» no borra un aviso que nadie leyó.
    expect(await service.disconnect(userA, active.id, "disconnecting")).toEqual({
      result: "check_app",
    });
    expect((await row()).status).toBe("check_app");
    expect(await service.disconnect(userA, active.id, "check_app")).toEqual({
      result: "disconnected",
    });
    expect(await rows()).toEqual([]);
  });

  it("«Quitar» en una pestaña vieja no corta la que se conectó en otra", T, async () => {
    const active = await connect();
    await expect(service.disconnect(userA, active.id, "pending")).rejects.toThrow("cambió");
    await expect(service.disconnect(userA, active.id, "expired")).rejects.toThrow("cambió");
    expect(provider.released).toEqual([]);
    expect((await row()).status).toBe("active");
  });

  it("si otro intento ya la terminó, no deja un aviso de más", T, async () => {
    const active = await connect();
    vi.spyOn(provider, "release").mockImplementationOnce(async () => {
      // Mientras este no la encontraba, el otro tuvo el sí de la app.
      await dbService.runWithTenant(userA, (tx) => tx.delete(appConnections));
      return "unconfirmed";
    });
    expect(await service.disconnect(userA, active.id, "active")).toEqual({
      result: "disconnected",
    });
  });

  describe("el aviso de quitar el permiso en la app", () => {
    beforeEach(async () => {
      const active = await connect();
      provider.outcome = "unconfirmed";
      await service.disconnect(userA, active.id, "active");
      provider.outcome = "released";
    }, 30_000);

    it("no se pierde si al reconectar no hay enlace", T, async () => {
      provider.down = true;
      await expect(service.start(userA, "notion")).rejects.toThrow("No pudimos comunicarnos");
      expect((await row()).status).toBe("check_app");
    });

    it("regresa si no se terminó de conectar", T, async () => {
      const again = await start();
      expect(again.status).toBe("pending");
      provider.grant(again.providerRef, { status: "ended" });
      const done = await service.confirm(userA, { connectionId: again.id });
      expect(done.result).toBe("cancelled");
      expect(await rows()).toHaveLength(1);
      expect((await row()).status).toBe("check_app");
    });

    it.each([
      ["otra cuenta", "Notion de Beto"],
      ["una cuenta que la app no dice", null],
    ])("vuelve al desconectar si se reconectó con %s", T, async (_, label) => {
      const again = await start();
      provider.grant(again.providerRef, { label });
      await service.confirm(userA, { connectionId: again.id });
      expect(await service.disconnect(userA, again.id, "active")).toEqual({
        result: "check_app",
      });
    });

    it("se va cuando la nueva se conecta con la misma cuenta", T, async () => {
      const again = await connect();
      expect(await service.disconnect(userA, again.id, "active")).toEqual({
        result: "disconnected",
      });
      expect(await rows()).toEqual([]);
    });
  });

  it("si la app nunca contesta, a los 20 minutos se borra en Composio y se avisa", T, async () => {
    const active = await connect();
    const job = { userId: userA, connectionId: active.id };
    provider.revokeFails = true;
    expect(await service.disconnect(userA, active.id, "active")).toEqual({ result: "pending" });
    const { updatedAt } = await row();
    await expect(service.finishRelease(job)).rejects.toThrow();
    // Repetir no reinicia la cuenta.
    expect((await row()).updatedAt).toEqual(updatedAt);

    await dbService.runWithTenant(userA, (tx) =>
      tx.update(appConnections).set({ updatedAt: new Date(Date.now() - 21 * 60_000) }),
    );
    await service.finishRelease(job);
    expect(provider.accounts.size).toBe(0);
    expect((await row()).status).toBe("check_app");
  });

  it("con el proveedor caído no dice que ya quedó, y la cola lo termina", T, async () => {
    const active = await connect();
    enqueue.mockClear();
    provider.down = true;
    expect(await service.disconnect(userA, active.id, "active")).toEqual({ result: "pending" });
    expect((await row()).status).toBe("disconnecting");
    const [queue, job] = enqueue.mock.calls[0] as [
      string,
      { userId: string; connectionId: string },
    ];
    expect([queue, job]).toEqual(["apps.release", { userId: userA, connectionId: active.id }]);

    // Mientras, no vuelve a quedar activa ni se conecta otra encima.
    expect((await service.confirm(userA, { connectionId: active.id })).result).toBe("rejected");
    // Sin cola tampoco se da por hecha: sigue en la lista, con «Reintentar».
    enqueue.mockRejectedValueOnce(new Error("no hay cola"));
    expect(await service.disconnect(userA, active.id, "disconnecting")).toEqual({
      result: "pending",
    });
    await expect(service.start(userA, "notion")).rejects.toThrow("Todavía estamos terminando");
    await expect(service.finishRelease(job)).rejects.toThrow("no contestó");
    expect((await row()).status).toBe("disconnecting");

    provider.down = false;
    await service.finishRelease(job);
    expect(provider.released).toEqual([active.providerRef]);
    expect(await rows()).toEqual([]);
    await service.finishRelease(job);
  });
});

describe("la limpieza", () => {
  it("retira la que nadie confirmó", T, async () => {
    const pending = await start();
    await service.finishRelease({ userId: userA, connectionId: pending.id });
    expect(provider.released).toEqual([pending.providerRef]);
    expect(await rows()).toEqual([]);
  });

  it("no toca una que ya se conectó", T, async () => {
    const active = await connect();
    await service.finishRelease({ userId: userA, connectionId: active.id });
    expect(provider.released).toEqual([]);
    expect((await row()).status).toBe("active");
  });
});

describe("la lista", () => {
  const statuses = async () => (await service.list(userA)).connections.map((c) => c.status);

  it("marca vencida la que la app ya no acepta, y la regresa si vuelve", T, async () => {
    const active = await connect();
    provider.grant(active.providerRef, { status: "ended" });
    expect(await statuses()).toEqual(["expired"]);
    expect((await row()).status).toBe("expired");
    provider.grant(active.providerRef);
    expect(await statuses()).toEqual(["active"]);
  });

  it("si no se puede revisar, enseña lo guardado", T, async () => {
    const active = await connect();
    provider.accounts.delete(active.providerRef);
    provider.down = true;
    expect(await statuses()).toEqual(["active"]);
    provider.down = false;
    provider.listComplete = false;
    expect(await statuses()).toEqual(["active"]);
    provider.listComplete = true;
    expect(await statuses()).toEqual(["expired"]);
  });

  it("una vencida se conecta otra vez, y la de antes se retira", T, async () => {
    const old = await connect();
    provider.grant(old.providerRef, { status: "ended" });
    await service.list(userA);
    const fresh = await start();
    expect(provider.released).toEqual([old.providerRef]);
    expect(fresh.status).toBe("pending");
  });

  it("sin la llave dice que está apagado y no conecta", T, async () => {
    const off = new Service(dbService, new Repository(), null, {
      enqueue,
    } as unknown as BossService);
    expect(await off.list(userA)).toEqual({ enabled: false, connections: [] });
    await expect(off.start(userA, "notion")).rejects.toThrow("no está disponible");
  });
});
