import {
  externalApp,
  type AppConnectionDto,
  type AppConnectionsDto,
  type ConfirmAppConnectionDto,
  type ConfirmAppConnectionInput,
  type DisconnectAppDto,
  type StartAppConnectionDto,
} from "@presencia/shared";
import { apiFetch } from "./api.js";

// Las apps conectadas del creator (F12.9 PR8, ADR-035).

const BASE = "/api/app-connections";

export const fetchAppConnections = (signal?: AbortSignal) =>
  apiFetch<AppConnectionsDto>(BASE, { signal });

export const startAppConnection = (app: string) =>
  apiFetch<StartAppConnectionDto>(BASE, { method: "POST", body: { app } });

export const confirmAppConnection = (input: ConfirmAppConnectionInput) =>
  apiFetch<ConfirmAppConnectionDto>(`${BASE}/confirm`, { method: "POST", body: input });

/** Dice cómo se veía: si ya cambió en otra pestaña, el servidor no la toca. */
export const disconnectApp = ({ id, status }: Pick<AppConnectionDto, "id" | "status">) =>
  apiFetch<DisconnectAppDto>(`${BASE}/${id}?seen=${status}`, { method: "DELETE" });

/** La lista con lo que contestó desconectar, sin esperar a que se vuelva a cargar. */
export function afterDisconnect(
  data: AppConnectionsDto,
  id: string,
  result: DisconnectAppDto["result"],
): AppConnectionsDto {
  if (result === "disconnected") {
    return { ...data, connections: data.connections.filter((c) => c.id !== id) };
  }
  const status = result === "pending" ? "disconnecting" : result;
  return {
    ...data,
    connections: data.connections.map((c) => (c.id === id ? { ...c, status } : c)),
  };
}

export const appName = (slug: string): string => externalApp(slug)?.name ?? slug;

/**
 * Con qué volvió el creator de dar permiso, o `null` si solo abrió la pantalla.
 * El código de un solo uso manda: en producción es lo único que vale. `"failed"`
 * es un regreso que falló y no dice de cuál conexión.
 */
export function readAppReturn(search: string): ConfirmAppConnectionInput | "failed" | null {
  const params = new URLSearchParams(search);
  const sessionUri = params.get("session_uri");
  if (sessionUri) return { sessionUri };
  const connectionId = params.get("conexion");
  if (connectionId) return { connectionId };
  return params.get("status") === "failed" ? "failed" : null;
}

/** Lo que se le dice cuando volvió y no quedó conectada. */
export function notConnectedMessage({
  result,
  app,
}: Exclude<ConfirmAppConnectionDto, { result: "connected" }>): string {
  const name = app ? appName(app) : "La app";
  switch (result) {
    case "cancelled":
      return `${name} no quedó conectada porque no se dio el permiso. Puedes intentarlo otra vez.`;
    case "missing_permission":
      return `${name} no quedó conectada: faltó marcar la casilla del permiso en la página de Google. Conéctala otra vez y márcala.`;
    case "rejected":
      return "No pudimos comprobar que esa conexión sea de tu cuenta, así que no la guardamos. Empieza de nuevo desde aquí.";
  }
}
