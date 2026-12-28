import { describe, expect, it } from "vitest";
import { updateToolPermissionsBodySchema } from "@presencia/shared";

const valid = (permissions: unknown) =>
  updateToolPermissionsBodySchema.safeParse({ permissions }).success;

describe("updateToolPermissionsBodySchema", () => {
  it("acepta solo los que cambian", () => {
    expect(valid({ archivar_chat: "never" })).toBe(true);
    expect(valid({ fijar_chat: "always", mover_chat: "ask" })).toBe(true);
  });

  it("rechaza una acción o un modo que no existen", () => {
    expect(valid({ borrar_chat: "always" })).toBe(false);
    expect(valid({ archivar_chat: "a veces" })).toBe(false);
    expect(valid(undefined)).toBe(false);
  });
});
