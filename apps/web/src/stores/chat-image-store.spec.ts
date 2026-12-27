import type { LibraryGenerationDto } from "@presencia/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

// El store de la imagen del chat (F12 PR11a-2): el POST contra el stream, el
// 402 y el 409 que se quedan en el bloque, y que un GET lento no regrese lo
// que el stream ya dijo.

const apiFetch = vi.fn<(path: string, init?: unknown) => Promise<unknown>>();
vi.mock("../lib/api.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/api.js")>()),
  apiFetch: (path: string, init?: unknown) => apiFetch(path, init),
}));
const showToast = vi.fn<(options: unknown) => void>();
vi.mock("./toast-store.js", () => ({
  showToast: (o: unknown) => {
    showToast(o);
  },
}));

const { ApiError } = await import("../lib/api.js");
const { useChatImageStore, resetChatImageStore } = await import("./chat-image-store.js");

const CHAT = "c1";
const PATH = `/api/chats/${CHAT}/image-generations`;
const VALUES = { description: "Fondo de acuarela", aspectRatio: "4:5" as const };

const gen = (over: Partial<LibraryGenerationDto> = {}): LibraryGenerationDto => ({
  id: "row-b1",
  batchId: "b1",
  status: "generating",
  origin: "chat",
  chatId: CHAT,
  requestId: "p1",
  description: "Fondo de acuarela",
  aspectRatio: "4:5",
  style: "foto",
  generator: "fake:uno",
  drawnBy: null,
  insteadOf: null,
  assetId: null,
  createdAt: "2026-12-02T12:00:00.000Z",
  settledAt: null,
  chosenAt: null,
  ...over,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const store = () => useChatImageStore.getState();

beforeEach(() => {
  apiFetch.mockReset();
  showToast.mockReset();
  resetChatImageStore();
});

describe("generate", () => {
  it("pide con la propuesta y deja la generación en vuelo", async () => {
    apiFetch.mockResolvedValueOnce(gen());
    await store().generate(CHAT, "p1", VALUES);
    expect(apiFetch).toHaveBeenCalledWith(PATH, {
      method: "POST",
      body: { requestId: "p1", ...VALUES },
    });
    expect(store().byRequest.p1?.status).toBe("generating");
    expect(store().sending).toEqual({});
  });

  it("manda el generador del selector", async () => {
    apiFetch.mockResolvedValueOnce(gen());
    await store().generate(CHAT, "p1", VALUES, "fake:dos");
    expect(apiFetch).toHaveBeenCalledWith(PATH, {
      method: "POST",
      body: { requestId: "p1", ...VALUES, generator: "fake:dos" },
    });
  });

  it("si el stream avisó que salió antes de que contestara el POST, se queda lista", async () => {
    const post = deferred<LibraryGenerationDto>();
    apiFetch.mockReturnValueOnce(post.promise);
    const pending = store().generate(CHAT, "p1", VALUES);
    expect(store().sending.p1).toBe(true);
    store().apply(gen({ status: "done", assetId: "a1" }));
    post.resolve(gen());
    await pending;
    expect(store().byRequest.p1).toMatchObject({ status: "done", assetId: "a1" });
  });

  it("sin cuota, el 402 se queda en el bloque y no hay toast", async () => {
    const quota = { percentUsed: 100, renewsAt: "2027-01-01T00:00:00.000Z" };
    apiFetch.mockRejectedValueOnce(
      new ApiError("Sin cuota", 402, { code: "quota_exhausted", quota }),
    );
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1).toEqual({ kind: "quota", quota });
    expect(showToast).not.toHaveBeenCalled();
  });

  it("el 409 deja su mensaje y vuelve a pedir el chat; el siguiente intento lo limpia", async () => {
    const tope = "Ya tienes 3 imágenes generándose. Espera a que termine una.";
    apiFetch
      .mockRejectedValueOnce(new ApiError(tope, 409, { message: tope }))
      .mockResolvedValueOnce({ generations: [] });
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1).toEqual({ kind: "conflict", message: tope });
    expect(apiFetch).toHaveBeenLastCalledWith(PATH, undefined);

    apiFetch.mockResolvedValueOnce(gen());
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1).toBeUndefined();
  });

  it("el 410 (la imagen de partida ya no está) se queda en el bloque, también al recargar el chat", async () => {
    const message = "La imagen de la que partía ya no está.";
    apiFetch.mockResolvedValueOnce({ generations: [] });
    await store().load(CHAT);
    apiFetch.mockRejectedValueOnce(new ApiError(message, 410, { message }));
    await store().generate(CHAT, "p1", VALUES, undefined, false, true);
    expect(JSON.stringify(apiFetch.mock.lastCall)).toContain("withReference");
    apiFetch.mockResolvedValueOnce({ generations: [] });
    await store().load(CHAT);
    expect(store().outcome.p1).toEqual({ kind: "gone", message });
    expect(showToast).not.toHaveBeenCalled();
  });

  it("sin cuota se limpia al volver a cargar el chat (pudo subir de plan)", async () => {
    apiFetch
      .mockRejectedValueOnce(
        new ApiError("Sin cuota", 402, { code: "quota_exhausted", quota: { percentRemaining: 0 } }),
      )
      .mockResolvedValueOnce({ generations: [] });
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1?.kind).toBe("quota");
    await store().load(CHAT);
    expect(store().outcome).toEqual({});
  });

  it("el aviso del tope sobrevive al fin del turno; otro chat lo limpia (review del PR 14)", async () => {
    const tope = "Ya tienes 3 imágenes generándose. Espera a que termine una.";
    apiFetch
      .mockResolvedValueOnce({ generations: [] })
      .mockRejectedValueOnce(new ApiError(tope, 409, { message: tope }))
      .mockResolvedValue({ generations: [] });
    await store().load(CHAT);
    await store().generate(CHAT, "p1", VALUES);
    await store().load(CHAT);
    expect(store().outcome.p1).toEqual({ kind: "conflict", message: tope });
    await store().load("otro-chat");
    expect(store().outcome).toEqual({});
  });

  it("el aviso del tope se va cuando otra deja de generarse (review de #247)", async () => {
    const tope = "Ya tienes 3 imágenes generándose. Espera a que termine una.";
    store().apply(gen({ requestId: "p2", id: "row-b2", batchId: "b2" }));
    apiFetch
      .mockRejectedValueOnce(new ApiError(tope, 409, { message: tope }))
      .mockResolvedValue({ generations: [] });
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1?.kind).toBe("conflict");
    store().apply(
      gen({ requestId: "p2", id: "row-b2", batchId: "b2", status: "done", assetId: "a2" }),
    );
    expect(store().outcome.p1).toBeUndefined();
  });

  it("«acaba de terminar» con la imagen ya lista por el stream: el aviso no se queda", async () => {
    const msg = "Tu imagen anterior acaba de terminar. Inténtalo de nuevo.";
    const lista = gen({ status: "done", assetId: "a1" });
    store().apply(lista);
    apiFetch
      .mockRejectedValueOnce(new ApiError(msg, 409, { message: msg }))
      .mockResolvedValue({ generations: [lista] });
    await store().generate(CHAT, "p1", VALUES);
    await vi.waitFor(() => expect(store().outcome.p1).toBeUndefined());
  });

  it("«acaba de terminar»: el GET trae la imagen y el aviso del 409 se va", async () => {
    const msg = "Tu imagen anterior acaba de terminar. Inténtalo de nuevo.";
    const recarga = deferred<{ generations: LibraryGenerationDto[] }>();
    apiFetch
      .mockRejectedValueOnce(new ApiError(msg, 409, { message: msg }))
      .mockReturnValueOnce(recarga.promise);
    await store().generate(CHAT, "p1", VALUES);
    expect(store().outcome.p1?.kind).toBe("conflict");
    recarga.resolve({ generations: [gen({ status: "done", assetId: "a1" })] });
    await vi.waitFor(() => expect(store().byRequest.p1?.status).toBe("done"));
    expect(store().outcome.p1).toBeUndefined();
  });

  it("un 409 que llega después de salir del chat no lo vuelve a abrir", async () => {
    const post = deferred<LibraryGenerationDto>();
    apiFetch
      .mockResolvedValueOnce({ generations: [] })
      .mockReturnValueOnce(post.promise)
      .mockResolvedValue({ generations: [] });
    await store().load(CHAT);
    const pending = store().generate(CHAT, "p1", VALUES);
    store().unload(CHAT);
    post.reject(new ApiError("Ya tienes 3 imágenes generándose.", 409, null));
    await pending;
    expect(store().chatId).toBeNull();
    expect(store().outcome.p1?.kind).toBe("conflict");
  });

  it("otro error: toast, sin aviso en el bloque", async () => {
    apiFetch.mockRejectedValueOnce(new ApiError("boom", 500, null));
    await store().generate(CHAT, "p1", VALUES);
    expect(showToast).toHaveBeenCalledOnce();
    expect(store().outcome).toEqual({});
  });

  it("un segundo clic con el POST en vuelo no pide otra", async () => {
    const post = deferred<LibraryGenerationDto>();
    apiFetch.mockReturnValueOnce(post.promise);
    const first = store().generate(CHAT, "p1", VALUES);
    await store().generate(CHAT, "p1", VALUES);
    post.resolve(gen());
    await first;
    expect(apiFetch).toHaveBeenCalledOnce();
  });
});

describe("load y apply", () => {
  it("un GET lento no regresa a «generando» lo que el stream ya dio por lista", async () => {
    const get = deferred<{ generations: LibraryGenerationDto[] }>();
    apiFetch.mockReturnValueOnce(get.promise);
    const loading = store().load(CHAT);
    store().apply(gen({ status: "done", assetId: "a1" }));
    get.resolve({ generations: [gen()] });
    await loading;
    expect(store().byRequest.p1?.status).toBe("done");
  });

  it("ignora los avisos de Biblioteca", () => {
    store().apply(gen({ origin: "library", requestId: null }));
    expect(store().byRequest).toEqual({});
  });

  it("revalidar pide el chat cargado, y nada si no hay", async () => {
    await store().revalidate();
    expect(apiFetch).not.toHaveBeenCalled();
    apiFetch.mockResolvedValue({ generations: [gen({ status: "deleted" })] });
    await store().load(CHAT);
    await store().revalidate();
    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(store().byRequest.p1?.status).toBe("deleted");
  });
});

describe("versiones (post-F12 PR3)", () => {
  const lista = (n: number, over: Partial<LibraryGenerationDto> = {}) =>
    gen({
      id: `row-b${String(n)}`,
      batchId: `b${String(n)}`,
      status: "done",
      assetId: `a${String(n)}`,
      createdAt: `2026-12-02T12:0${String(n)}:00.000Z`,
      settledAt: `2026-12-02T12:0${String(n)}:30.000Z`,
      ...over,
    });

  it("otra versión manda newVersion y guarda las dos por lote", async () => {
    store().apply(lista(1));
    apiFetch.mockResolvedValueOnce(
      gen({ id: "row-b2", batchId: "b2", createdAt: "2026-12-02T12:05:00.000Z" }),
    );
    await store().generate(CHAT, "p1", VALUES, "fake:dos", true);
    expect(apiFetch).toHaveBeenCalledWith(PATH, {
      method: "POST",
      body: { requestId: "p1", ...VALUES, generator: "fake:dos", newVersion: true },
    });
    expect(Object.keys(store().byBatch.p1 ?? {})).toEqual(["b1", "b2"]);
    expect(store().byRequest.p1?.batchId).toBe("b2");
  });

  it("elegir se ve al instante y guarda lo que contesta el servidor", async () => {
    store().apply(lista(1));
    store().apply(lista(2));
    const answer = deferred<unknown>();
    apiFetch.mockReturnValueOnce(answer.promise);
    const done = store().choose(CHAT, lista(1));
    expect(store().byBatch.p1?.b1?.chosenAt).not.toBeNull();
    expect(apiFetch).toHaveBeenCalledWith(`${PATH}/row-b1/choose`, { method: "POST" });
    answer.resolve(lista(1, { chosenAt: "2099-01-01T00:00:00.000Z" }));
    await done;
    expect(store().byBatch.p1?.b1?.chosenAt).toBe("2099-01-01T00:00:00.000Z");
  });

  it("lo que contesta el servidor reemplaza al optimista aunque el reloj del navegador vaya adelantado", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));
    try {
      store().apply(lista(1));
      store().apply(lista(2));
      apiFetch.mockResolvedValueOnce(lista(1, { chosenAt: "2026-12-02T12:10:00.000Z" }));
      await store().choose(CHAT, lista(1));
      expect(store().byBatch.p1?.b1?.chosenAt).toBe("2026-12-02T12:10:00.000Z");
    } finally {
      vi.useRealTimers();
    }
  });

  it("el tope con «Otra versión» sobre una lista deja su aviso (review)", async () => {
    store().apply(lista(1));
    apiFetch
      .mockRejectedValueOnce(
        new ApiError("Ya tienes 3 imágenes generándose. Espera a que termine una.", 409),
      )
      .mockResolvedValueOnce({ generations: [lista(1)] });
    await store().generate(CHAT, "p1", VALUES, undefined, true);
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(store().outcome.p1).toMatchObject({ kind: "conflict" });
  });

  it("si elegir falla, vuelve la de antes, avisa y relee el chat", async () => {
    store().apply(lista(1));
    apiFetch
      .mockRejectedValueOnce(new ApiError("No encontramos esa versión de la imagen.", 404))
      .mockResolvedValueOnce({ generations: [lista(1)] });
    await store().choose(CHAT, lista(1));
    expect(store().byBatch.p1?.b1?.chosenAt).toBeNull();
    expect(showToast).toHaveBeenCalledTimes(1);
    expect(apiFetch).toHaveBeenLastCalledWith(PATH, undefined);
  });

  it("el GET quita de la tira la versión que ya no trae (se borró de Biblioteca)", async () => {
    store().apply(lista(1));
    store().apply(lista(2));
    apiFetch.mockResolvedValueOnce({ generations: [lista(2)] });
    await store().load(CHAT);
    expect(Object.keys(store().byBatch.p1 ?? {})).toEqual(["b2"]);
  });
});
