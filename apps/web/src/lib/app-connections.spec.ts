import { describe, expect, it } from "vitest";
import { afterDisconnect, notConnectedMessage, readAppReturn } from "./app-connections.js";

const ID = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";

describe("el regreso de conectar una app", () => {
  it("el código de un solo uso manda sobre lo demás", () => {
    expect(readAppReturn(`?conexion=${ID}&status=success&session_uri=abc`)).toEqual({
      sessionUri: "abc",
    });
  });

  it("sin código, vale la conexión que se empezó, también si canceló", () => {
    expect(readAppReturn(`?conexion=${ID}&status=failed&error=access_denied`)).toEqual({
      connectionId: ID,
    });
  });

  it("un regreso que falló sin decir de cuál no se pierde", () => {
    expect(readAppReturn("?status=failed&error=access_denied")).toBe("failed");
  });

  it("abrir la pantalla no es un regreso", () => {
    expect(readAppReturn("")).toBeNull();
    expect(readAppReturn("?status=success&connected_account_id=ca_1")).toBeNull();
  });
});

it("dice qué app no quedó, o lo dice sin nombre si no se sabe", () => {
  expect(notConnectedMessage({ result: "cancelled", app: "notion" })).toMatch(/^Notion no quedó/);
  expect(notConnectedMessage({ result: "cancelled", app: null })).toMatch(/^La app no quedó/);
  expect(notConnectedMessage({ result: "missing_permission", app: "googledrive" })).toMatch(
    /^Google Drive .*casilla/,
  );
});

describe("afterDisconnect", () => {
  const of = (id: string) => ({
    id,
    app: "notion",
    status: "active" as const,
    accountLabel: null,
    connectedAt: null,
  });
  const data = { enabled: true, connections: [of("1"), of("2")] };

  it.each([
    ["disconnected", { "2": "active" }],
    ["pending", { "1": "disconnecting", "2": "active" }],
    ["check_app", { "1": "check_app", "2": "active" }],
  ] as const)("%s", (result, expected) => {
    const { connections } = afterDisconnect(data, "1", result);
    expect(Object.fromEntries(connections.map((c) => [c.id, c.status]))).toEqual(expected);
  });
});
