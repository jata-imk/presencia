import { describe, expect, it, vi } from "vitest";
import type { AppActionInput, RitmoMetaDto } from "@presencia/shared";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import type { RitmoService } from "./ritmo.service.js";
import { RitmoActions } from "./ritmo-actions.js";

// F12.9 PR5 (ADR-033): la meta semanal, pedida en el chat.

vi.mock("./ritmo.service.js", () => ({ RitmoService: class {} }));

const CONTEXT = { userId: "u", chatId: "c" };
const METAS: RitmoMetaDto[] = [
  { network: "instagram", meta: 3, sugerido: true },
  { network: "facebook", meta: 1, sugerido: false },
];

function setup() {
  const registry = new ActionRegistry();
  const guardarMeta = vi.fn(() => Promise.resolve());
  const ritmo = { metas: () => Promise.resolve(METAS), guardarMeta };
  new RitmoActions(registry, ritmo as unknown as RitmoService).onModuleInit();
  const handler = registry.get("cambiar_meta")!;
  const prepare = (input: Partial<AppActionInput>) =>
    handler.prepare(
      { ...CONTEXT, findImage: () => Promise.resolve("no-encontrada" as const) },
      { accion: "cambiar_meta", pedido: "", ...input },
    );
  return { handler, prepare, guardarMeta };
}

describe("cambiar_meta", () => {
  it("dice de cuánto a cuánto, y guarda", async () => {
    const { handler, prepare, guardarMeta } = setup();
    const ready = await prepare({ red: "instagram", meta: 5 });
    expect(ready).toMatchObject({
      kind: "ready",
      title: "Cambiar tu meta en Instagram de 3 a 5 publicaciones por semana",
    });
    const done = await handler.run(CONTEXT, { network: "instagram", meta: 1 });
    expect(guardarMeta).toHaveBeenCalledWith("u", "instagram", 1);
    expect(done.result).toBe("Tu meta en Instagram ahora es de 1 publicación por semana.");
  });

  it("igual que la suya: no hace falta; igual que la sugerida, la hace suya", async () => {
    const { prepare } = setup();
    expect(await prepare({ red: "facebook", meta: 1 })).toMatchObject({ kind: "unchanged" });
    expect(await prepare({ red: "instagram", meta: 3 })).toMatchObject({
      kind: "ready",
      title: "Dejar fija tu meta en Instagram: 3 publicaciones por semana",
    });
  });

  it("dice qué falta: la red, el número, la conexión o el tope", async () => {
    const { prepare } = setup();
    expect(await prepare({ meta: 3 })).toMatchObject({ kind: "invalid" });
    expect(await prepare({ red: "instagram" })).toMatchObject({ kind: "invalid" });
    expect(await prepare({ red: "instagram", meta: 51 })).toMatchObject({ kind: "invalid" });
    expect(await prepare({ red: "instagram", meta: 2.5 })).toMatchObject({ kind: "invalid" });
    expect(await prepare({ red: "tiktok", meta: 2 })).toMatchObject({
      kind: "invalid",
      reason: expect.stringContaining("/configuracion/canales") as string,
    });
  });
});
