import { afterEach, describe, expect, it, vi } from "vitest";
import { removeMemoryEntry, watchMemory, writeMemoryProse } from "./memory-api.js";

afterEach(() => vi.unstubAllGlobals());

describe("watchMemory", () => {
  it("un cambio termina cuando la pantalla ya recargó, también si falló", async () => {
    const log: string[] = [];
    const stop = watchMemory(async () => {
      await Promise.resolve();
      log.push("recargó");
    });
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 204 })));
    await removeMemoryEntry("a");
    log.push("terminó");
    vi.stubGlobal("fetch", () => Promise.resolve(Response.json({}, { status: 409 })));
    await expect(removeMemoryEntry("a")).rejects.toThrow();
    expect(log).toEqual(["recargó", "terminó", "recargó"]);

    stop();
    await expect(removeMemoryEntry("a")).rejects.toThrow();
    expect(log).toHaveLength(3);
  });
});

describe("writeMemoryProse", () => {
  it("dos a la vez de lo mismo son una petición; después, otra", async () => {
    const prose = { sections: [], writtenAt: "2026-12-19T00:00:00.000Z" };
    const fetch = vi.fn(() => Promise.resolve(Response.json({ prose })));
    vi.stubGlobal("fetch", fetch);
    const both = await Promise.all([writeMemoryProse(null, "a,b"), writeMemoryProse(null, "a,b")]);
    expect(both).toEqual([prose, prose]);
    expect(fetch).toHaveBeenCalledTimes(1);
    await Promise.all([writeMemoryProse(null, "a"), writeMemoryProse("carpeta", "a")]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
