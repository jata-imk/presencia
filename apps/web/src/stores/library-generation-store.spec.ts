import type { LibraryGenerationDto } from "@presencia/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

// El store de "Generar imagen" (F12 PR10b): el toast cuando termina con el
// modal cerrado, la respuesta del POST que llega después del stream, y una
// lectura vieja de `GET current` que no pisa lo nuevo.

const apiFetch = vi.fn<(path: string, init?: unknown) => Promise<unknown>>();
vi.mock("../lib/api.js", () => ({
  apiFetch: (path: string, init?: unknown) => apiFetch(path, init),
}));
const showToast = vi.fn<(options: unknown) => void>();
vi.mock("./toast-store.js", () => ({
  showToast: (o: unknown) => {
    showToast(o);
  },
}));
vi.stubGlobal("window", { location: { pathname: "/chats" } });

const { useLibraryGenerationStore, resetLibraryGenerationStore } =
  await import("./library-generation-store.js");

const gen = (batchId: string, over: Partial<LibraryGenerationDto> = {}): LibraryGenerationDto => ({
  id: `row-${batchId}`,
  batchId,
  status: "generating",
  origin: "library",
  chatId: null,
  requestId: null,
  description: "Una taza de café",
  aspectRatio: "4:5",
  style: "foto",
  generator: "openai:gpt-image-2.6-sunburst",
  drawnBy: null,
  insteadOf: null,
  assetId: null,
  createdAt: "2026-11-30T12:00:00.000Z",
  settledAt: null,
  chosenAt: null,
  ...over,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const store = () => useLibraryGenerationStore.getState();

beforeEach(() => {
  apiFetch.mockReset();
  showToast.mockReset();
  resetLibraryGenerationStore();
});

describe("library-generation-store", () => {
  it("con el modal cerrado, un toast dice que llegó, con Ver fuera de Biblioteca", () => {
    store().apply(gen("a"));
    store().apply(gen("a", { status: "done", assetId: "img" }));
    expect(showToast).toHaveBeenCalledTimes(1);
    expect(showToast.mock.calls[0]![0]).toMatchObject({
      title: "Tu imagen ya está en tu Biblioteca",
      link: { label: "Ver", href: "/biblioteca" },
    });
  });

  it("con el modal abierto no hay toast: el modal lo muestra", () => {
    store().openModal();
    store().apply(gen("a"));
    store().apply(gen("a", { status: "failed" }));
    expect(showToast).not.toHaveBeenCalled();
    expect(store().current?.status).toBe("failed");
  });

  it("un done de otro lote no anuncia nada", () => {
    store().apply(gen("a"));
    store().apply(gen("viejo", { status: "done", assetId: "img" }));
    expect(showToast).not.toHaveBeenCalled();
    expect(store().current?.batchId).toBe("a");
    expect(store().doneSeq).toBe(1);
  });

  it("F12 PR11: una del chat no se vuelve la celda ni dispara el toast de Biblioteca", () => {
    const chat = { origin: "chat" as const, chatId: "chat-1", requestId: "prop-1" };
    store().apply(gen("c", chat));
    expect(store().current).toBeNull();
    store().apply(gen("c", { ...chat, status: "done", assetId: "img" }));
    expect(store().current).toBeNull();
    expect(showToast).not.toHaveBeenCalled();
    // Pero cuenta como llegada: la cuadrícula la muestra.
    expect(store().doneSeq).toBe(1);
  });

  it("F12 PR11: una del chat que termina durante el GET current no le tira la respuesta", async () => {
    const lectura = deferred<{ generation: LibraryGenerationDto | null }>();
    apiFetch.mockReturnValueOnce(lectura.promise);
    const loading = store().load();
    store().apply(
      gen("c", {
        origin: "chat",
        chatId: "chat-1",
        requestId: "prop-1",
        status: "done",
        assetId: "img",
      }),
    );
    lectura.resolve({ generation: gen("a") });
    await loading;
    expect(store().current?.batchId).toBe("a");
    expect(store().doneSeq).toBe(1);
  });

  it("si el stream avisó done antes que la respuesta del POST, se queda en done", async () => {
    const post = deferred<LibraryGenerationDto>();
    apiFetch.mockReturnValueOnce(post.promise);
    const started = store().start({ description: "Una taza de café", aspectRatio: "4:5" });
    const author = { drawnBy: "Nano Banana 3", insteadOf: "Sunburst" };
    store().apply(gen("a", { status: "done", assetId: "img", ...author }));
    post.resolve(gen("a"));
    await started;
    expect(store().current).toMatchObject({
      batchId: "a",
      status: "done",
      assetId: "img",
      ...author,
    });
  });

  it("si el stream ya adoptó el lote y avisó done, la respuesta del POST no lo regresa", async () => {
    const post = deferred<LibraryGenerationDto>();
    apiFetch.mockReturnValueOnce(post.promise);
    const started = store().start({ description: "Una taza de café", aspectRatio: "4:5" });
    store().apply(gen("a"));
    store().apply(gen("a", { status: "done", assetId: "img" }));
    post.resolve(gen("a"));
    await started;
    expect(store().current).toMatchObject({ batchId: "a", status: "done", assetId: "img" });
  });

  it("una lectura de GET current que salió antes del POST no lo deshace", async () => {
    const vieja = deferred<{ generation: LibraryGenerationDto | null }>();
    apiFetch.mockReturnValueOnce(vieja.promise);
    const loading = store().load();
    apiFetch.mockResolvedValueOnce(gen("a"));
    await store().start({ description: "Una taza de café", aspectRatio: "4:5" });
    vieja.resolve({ generation: null });
    await loading;
    expect(store().current?.batchId).toBe("a");
    expect(store().current?.status).toBe("generating");
  });
});
