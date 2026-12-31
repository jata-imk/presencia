import { randomUUID } from "node:crypto";
import { ExternalAppsRejectedError } from "./errors.js";
import type {
  ExternalAccount,
  ExternalAppsProvider,
  ReleaseOutcome,
} from "./external-apps.provider.js";

/**
 * Apps de mentira, para dev y tests: «dar permiso» regresa de inmediato a la
 * pantalla ya conectado. Vive en memoria, así que al reiniciar olvida sus
 * conexiones: por eso su lista nunca dice estar completa, y ninguna se marca
 * vencida por no aparecer.
 */
export class FakeExternalAppsProvider implements ExternalAppsProvider {
  private readonly accounts = new Map<string, ExternalAccount>();

  createLink({ app, ownerId, callbackUrl }: { app: string; ownerId: string; callbackUrl: string }) {
    const ref = `fake_${randomUUID()}`;
    this.accounts.set(ref, {
      ref,
      ownerId,
      app,
      status: "active",
      label: "Cuenta de prueba",
      missingPermission: false,
    });
    const back = new URL(callbackUrl);
    back.searchParams.set("status", "success");
    return Promise.resolve({ ref, redirectUrl: back.href });
  }

  completeSession(): Promise<{ ref: string }> {
    return Promise.reject(new ExternalAppsRejectedError("El de prueba no usa códigos", 404));
  }

  getAccount(ref: string) {
    return Promise.resolve(this.accounts.get(ref) ?? null);
  }

  listAccounts(ownerId: string) {
    const accounts = [...this.accounts.values()].filter((account) => account.ownerId === ownerId);
    return Promise.resolve({ accounts, complete: false });
  }

  release(ref: string): Promise<ReleaseOutcome> {
    this.accounts.delete(ref);
    return Promise.resolve("released");
  }
}
