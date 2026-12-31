import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  APP_CONNECTIONS_PATH,
  externalApp,
  type AppConnectionDto,
  type AppConnectionStatus,
  type AppConnectionsDto,
  type ConfirmAppConnectionDto,
  type ConfirmAppConnectionInput,
  type DisconnectAppDto,
  type StartAppConnectionDto,
} from "@presencia/shared";
import { DbService } from "../db/db.service.js";
import { isUniqueViolation } from "../db/pg-error.js";
import { env } from "../env.js";
import { BossService } from "../jobs/boss.service.js";
import { AppConnectionsRepository, type AppConnectionRow } from "./app-connections.repository.js";
import { ExternalAppsRejectedError } from "./errors.js";
import {
  EXTERNAL_APPS_PROVIDER,
  type ExternalAppsProvider,
  type ReleaseOptions,
} from "./external-apps.provider.js";

// Conectar y desconectar apps externas (F12.9 PR8, ADR-035).
//
// La red va siempre fuera de la transacción, así que entre un paso y otro pueden
// pasar cosas (otra pestaña, la limpieza). Lo que ordena todo es la fila: cada
// conexión del proveedor tiene la suya mientras pueda tener permiso, y la fila
// solo se borra cuando el proveedor confirma que ya no existe.

export const APPS_RELEASE_QUEUE = "apps.release";
export const APPS_RELEASE_EXPIRE_SECONDS = 2 * 60;
/** El enlace de Composio dura 10 minutos; a los 30 nadie va a volver. */
const ABANDONED_AFTER_SECONDS = 30 * 60;
const RETRY_AFTER_SECONDS = 60;
/**
 * Cuánto se insiste en que la app retire el permiso. Después se borra de todos
 * modos en Composio, que es donde alguien podría usarlo. Cabe dentro de los
 * reintentos del job, que duran alrededor de una hora.
 */
const FORCE_RELEASE_AFTER_MS = 20 * 60 * 1000;
/** Cuántas veces se lee una conexión recién aprobada: su código ya no sirve otra vez. */
const READ_ATTEMPTS = 3;

/** Lo que viaja en el job. Declarado como tipo: `enqueue<T>` infiere T del literal. */
export interface AppsReleaseJob {
  userId: string;
  connectionId: string;
}

const UNAVAILABLE =
  "No pudimos comunicarnos con el servicio que conecta las apps. Inténtalo de nuevo en un momento.";

@Injectable()
export class AppConnectionsService {
  /**
   * En producción solo vale volver con el código de un solo uso, que prueba que
   * quien dio el permiso es quien empezó. En dev no hay URL pública a la cual
   * mandarlo, y basta con volver a la conexión propia.
   */
  requireSession = env.NODE_ENV === "production";
  readPauseMs = 1_000;

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(AppConnectionsRepository) private readonly repo: AppConnectionsRepository,
    @Inject(EXTERNAL_APPS_PROVIDER) private readonly provider: ExternalAppsProvider | null,
    @Inject(BossService) private readonly boss: BossService,
  ) {}

  async list(userId: string): Promise<AppConnectionsDto> {
    if (!this.provider) return { enabled: false, connections: [] };
    const rows = await this.dbService.runWithTenant(userId, (tx) => this.repo.list(tx));
    const live = await this.checkLive(this.provider, userId, rows);
    return {
      enabled: true,
      connections: rows.map((row) => toDto({ ...row, status: live.get(row.id) ?? row.status })),
    };
  }

  async start(userId: string, app: string): Promise<StartAppConnectionDto> {
    const provider = this.requireProvider();
    const existing = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.findByApp(tx, app),
    );
    if (existing?.status === "active") {
      throw new ConflictException("Ya tienes conectada esta app. Actualiza la página para verla.");
    }
    if (existing) await this.clearForReconnect(userId, existing);

    const id = randomUUID();
    const back = new URL(APP_CONNECTIONS_PATH, env.WEB_URL);
    back.searchParams.set("conexion", id);
    const link = await this.fromProvider(() =>
      provider.createLink({ app, ownerId: userId, callbackUrl: back.href }),
    );
    try {
      await this.dbService.runWithTenant(userId, async (tx) => {
        // El aviso de la anterior se cambia por la nueva solo si ya hay enlace, y
        // regresa si esta no se llega a conectar.
        const leftoverPermission =
          existing !== undefined && (await this.repo.remove(tx, existing.id, ["check_app"]));
        await this.repo.insertPending(tx, {
          id,
          userId,
          app,
          providerRef: link.ref,
          leftoverPermission,
          // De qué cuenta era el permiso que quedó, para comparar al conectar.
          accountLabel: leftoverPermission ? existing.accountLabel : null,
        });
      });
    } catch (error) {
      // Nadie recibió este enlace, así que no puede llegar a tener permiso.
      await this.discard(provider, link.ref);
      if (!isUniqueViolation(error, "app_connections_one_per_app")) throw error;
      throw new ConflictException(
        "Ya estabas conectando esta app en otra pestaña. Termina ahí o actualiza la página.",
      );
    }
    // Sin quien la limpie, un permiso que nadie confirma se quedaría vivo: mejor no
    // entregar el enlace.
    if (!(await this.enqueueRelease(userId, id, `abandoned:${id}`, ABANDONED_AFTER_SECONDS))) {
      await this.release(userId, id, ["pending"]);
      throw new ServiceUnavailableException(UNAVAILABLE);
    }
    return { redirectUrl: link.redirectUrl };
  }

  /** El regreso del creator después de dar permiso, o de no darlo. */
  async confirm(
    userId: string,
    input: ConfirmAppConnectionInput,
  ): Promise<ConfirmAppConnectionDto> {
    const provider = this.requireProvider();
    if ("connectionId" in input) {
      const row = await this.dbService.runWithTenant(userId, (tx) =>
        this.repo.findById(tx, input.connectionId),
      );
      return this.finish(provider, userId, row, { unverified: this.requireSession });
    }

    let ref: string;
    try {
      ({ ref } = await provider.completeSession(input.sessionUri, userId));
    } catch (error) {
      if (!(error instanceof ExternalAppsRejectedError)) throw unavailable(error);
      // Venció, ya se usó, o la empezó otra cuenta. En ese caso Composio da por
      // muerta la conexión entera, y la limpieza se lleva la fila.
      console.warn("[apps] No se aceptó un código de regreso:", reason(error));
      return { result: "rejected", app: null };
    }
    const row = await this.dbService.runWithTenant(userId, (tx) => this.repo.findByRef(tx, ref));
    // Acaba de recibir permiso y no es de ninguna fila: que no se quede viva.
    if (!row) await this.discard(provider, ref);
    return this.finish(provider, userId, row, { attempts: READ_ATTEMPTS });
  }

  /**
   * `seen` es lo que decía la pantalla. Con eso, quitar una «sin terminar» no corta
   * la que otra pestaña acaba de conectar, y «Reintentar» no borra un aviso que
   * todavía nadie leyó.
   */
  async disconnect(
    userId: string,
    id: string,
    seen: AppConnectionStatus,
  ): Promise<DisconnectAppDto> {
    this.requireProvider();
    if (seen === "check_app") {
      const read = await this.dbService.runWithTenant(userId, (tx) =>
        this.repo.remove(tx, id, ["check_app"]),
      );
      if (read) return { result: "disconnected" };
    } else {
      const from: AppConnectionStatus[] = [seen, "disconnecting"];
      if (seen === "active") from.push("expired");
      const result = await this.release(userId, id, from);
      if (result) return { result };
    }
    const row = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, id));
    if (!row) throw new NotFoundException("Esta app ya no está conectada.");
    if (row.status === "check_app") return { result: "check_app" };
    throw new ConflictException("Esta conexión cambió hace un momento. Revisa cómo quedó.");
  }

  /** El trabajo `apps.release`: termina lo que quedó a medias. Si falla, la cola lo repite. */
  async finishRelease({ userId, connectionId }: AppsReleaseJob): Promise<void> {
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.startRelease(tx, connectionId, ["pending", "disconnecting"]),
    );
    if (!row) return;
    if (!this.provider) throw new Error("Falta COMPOSIO_API_KEY para terminar de desconectar");
    await this.releaseRow(this.provider, row);
  }

  /**
   * La de antes no puede seguir viva sin una fila que la nombre. Queda sin fila, o
   * con el aviso de quitar el permiso en la app.
   */
  private async clearForReconnect(userId: string, { id, status }: AppConnectionRow): Promise<void> {
    if (status === "check_app") return;
    const result = await this.release(userId, id, ["pending", "expired", "disconnecting"]);
    if (result === "pending") {
      throw new ServiceUnavailableException(
        "Todavía estamos terminando de quitar la conexión anterior. Inténtalo de nuevo en unos minutos.",
      );
    }
  }

  /** Decide si una conexión que volvió se da por buena; si no, la retira. */
  private async finish(
    provider: ExternalAppsProvider,
    userId: string,
    row: AppConnectionRow | undefined,
    { unverified = false, attempts = 1 }: { unverified?: boolean; attempts?: number },
  ): Promise<ConfirmAppConnectionDto> {
    // Recargar la página al volver no la rompe.
    if (row?.status === "active") return { result: "connected", connection: toDto(row) };
    if (row?.status !== "pending") return { result: "rejected", app: row?.app ?? null };

    const account = await this.fromProvider(() => this.read(provider, row.providerRef, attempts));
    const refuse = async (
      result: "cancelled" | "missing_permission" | "rejected",
      options?: ReleaseOptions,
    ) => {
      await this.release(userId, row.id, ["pending"], options);
      return { result, app: row.app };
    };
    if (account?.status !== "active") return refuse("cancelled");
    if (account.ownerId !== userId || account.app !== row.app) return refuse("rejected");
    if (unverified) {
      console.error(
        `[apps] ${row.app} volvió con permiso y sin código de verificación: falta el verificador en el panel de Composio (docs/how-to/desplegar.md)`,
      );
      return refuse("rejected");
    }
    if (account.missingPermission) {
      // Google retira juntos todos los permisos que la cuenta le dio a un proyecto, y
      // varias apps comparten el de Composio: revocar esta, que no recibió nada,
      // cortaría las que sí están en uso.
      const rows = await this.dbService.runWithTenant(userId, (tx) => this.repo.list(tx));
      const shared = rows.some(
        ({ app, status }) => status === "active" && externalApp(app)?.google,
      );
      return refuse("missing_permission", { revoke: !shared });
    }

    const active = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.activate(tx, row.id, account.label),
    );
    // La limpieza o un «Quitar» llegaron primero, y ya la están retirando.
    if (!active) return { result: "rejected", app: row.app };
    return { result: "connected", connection: toDto(active) };
  }

  private async read(provider: ExternalAppsProvider, ref: string, attempts: number) {
    for (let left = attempts - 1; ; left--) {
      try {
        return await provider.getAccount(ref);
      } catch (error) {
        if (left <= 0) throw error;
        await sleep(this.readPauseMs);
      }
    }
  }

  /**
   * `null` si no existe, es de otro, o cambió de estado: quien llama dice desde
   * cuáles, para no retirar una que otra pestaña acaba de terminar de conectar.
   */
  private async release(
    userId: string,
    id: string,
    from: readonly AppConnectionStatus[],
    options?: ReleaseOptions,
  ): Promise<DisconnectAppDto["result"] | null> {
    const provider = this.requireProvider();
    const row = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.startRelease(tx, id, from),
    );
    if (!row) return null;
    try {
      return await this.releaseRow(provider, row, options);
    } catch (error) {
      console.error(`[apps] ${row.app} no terminó de desconectarse:`, reason(error));
      await this.enqueueRelease(userId, row.id, `release:${row.id}`, RETRY_AFTER_SECONDS);
      return "pending";
    }
  }

  /** Retira una que ya está en `disconnecting`. Lanza si no se sabe si quedó. */
  private async releaseRow(
    provider: ExternalAppsProvider,
    { id, userId, providerRef, updatedAt, leftoverPermission }: AppConnectionRow,
    options?: ReleaseOptions,
  ): Promise<"disconnected" | "check_app"> {
    const force = Date.now() - updatedAt.getTime() > FORCE_RELEASE_AFTER_MS;
    const outcome = await provider.release(providerRef, { force, ...options });
    return this.dbService.runWithTenant(userId, async (tx) => {
      // Dos pueden retirarla a la vez (la cola y «Reintentar»): la que tuvo el sí de
      // la app manda sobre la que ya no la encontró.
      if (outcome === "released" && !leftoverPermission) {
        await this.repo.remove(tx, id, ["disconnecting", "check_app"]);
        return "disconnected";
      }
      await this.repo.markCheckApp(tx, id);
      return (await this.repo.findById(tx, id)) ? "check_app" : "disconnected";
    });
  }

  /** Una conexión sin fila. Si falla no hay quien la repita: queda en el log. */
  private async discard(provider: ExternalAppsProvider, ref: string): Promise<void> {
    try {
      await provider.release(ref);
    } catch (error) {
      console.error("[apps] Quedó una conexión sin dueño en Composio:", reason(error));
    }
  }

  /** Pregunta cuáles siguen vivas. Si no se puede, se queda lo guardado. */
  private async checkLive(
    provider: ExternalAppsProvider,
    userId: string,
    rows: AppConnectionRow[],
  ): Promise<Map<string, "active" | "expired">> {
    const changed = new Map<string, "active" | "expired">();
    const known = rows.filter((row) => row.status === "active" || row.status === "expired");
    if (known.length === 0) return changed;
    try {
      const { accounts, complete } = await provider.listAccounts(userId);
      const byRef = new Map(accounts.map((account) => [account.ref, account]));
      for (const row of known) {
        const account = byRef.get(row.providerRef);
        if (!account && !complete) continue;
        const status = account?.status === "active" ? "active" : "expired";
        if (status !== row.status) changed.set(row.id, status);
      }
      if (changed.size > 0) {
        await this.dbService.runWithTenant(userId, async (tx) => {
          for (const [id, status] of changed) await this.repo.setLive(tx, id, status === "active");
        });
      }
    } catch (error) {
      console.warn("[apps] No se pudo revisar el estado de las conexiones:", reason(error));
    }
    return changed;
  }

  /** `false` si la cola falló: nadie va a terminarla sola. */
  private async enqueueRelease(
    userId: string,
    connectionId: string,
    singletonKey: string,
    startAfterSeconds: number,
  ): Promise<boolean> {
    const job: AppsReleaseJob = { userId, connectionId };
    try {
      await this.boss.enqueue(APPS_RELEASE_QUEUE, job, {
        singletonKey,
        startAfterSeconds,
        expireInSeconds: APPS_RELEASE_EXPIRE_SECONDS,
        throwOnError: true,
      });
      return true;
    } catch (error) {
      console.error("[apps] No se pudo encolar apps.release:", reason(error));
      return false;
    }
  }

  private requireProvider(): ExternalAppsProvider {
    if (this.provider) return this.provider;
    throw new ServiceUnavailableException("Conectar apps no está disponible por ahora.");
  }

  private async fromProvider<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      throw unavailable(error);
    }
  }
}

const reason = (error: unknown): string => (error instanceof Error ? error.message : "desconocido");

function unavailable(error: unknown): ServiceUnavailableException {
  console.error("[apps] El proveedor falló:", reason(error));
  return new ServiceUnavailableException(
    error instanceof ExternalAppsRejectedError
      ? "Esta app no se puede conectar por ahora. Inténtalo más tarde."
      : UNAVAILABLE,
  );
}

function toDto(row: AppConnectionRow): AppConnectionDto {
  return {
    id: row.id,
    app: row.app,
    status: row.status,
    accountLabel: row.accountLabel,
    connectedAt: row.connectedAt?.toISOString() ?? null,
  };
}
