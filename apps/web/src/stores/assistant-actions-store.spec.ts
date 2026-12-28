import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantActionDto } from "@presencia/shared";
import { useAssistantActionsStore } from "./assistant-actions-store.js";

const { apiFetch, showToast } = vi.hoisted(() => ({
  apiFetch: vi.fn<(path: string, init?: unknown) => Promise<unknown>>(),
  showToast: vi.fn(),
}));
vi.mock("../lib/api.js", () => ({ apiFetch }));
vi.mock("./toast-store.js", () => ({ showToast }));

const action = (status: AssistantActionDto["status"], id = "a"): AssistantActionDto => ({
  id,
  chatId: "chat",
  action: "fijar_chat",
  title: "Fijar este chat",
  status,
  result: null,
  link: null,
  cardId: null,
  createdAt: "2026-12-27T18:00:00.000Z",
});
const store = () => useAssistantActionsStore.getState();
const list = (...actions: AssistantActionDto[]) => Promise.resolve({ actions });

/** Una respuesta que llega cuando la prueba quiere. */
function later<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

describe("assistant-actions-store", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    showToast.mockReset();
    useAssistantActionsStore.setState(useAssistantActionsStore.getInitialState(), true);
  });

  it("carga las del chat, y hasta entonces no hay botones", async () => {
    apiFetch.mockReturnValueOnce(list(action("pending")));
    const loading = store().load("chat");
    expect(store().loadedChat).toBeNull();
    await loading;
    expect(store()).toMatchObject({ loadedChat: "chat", byId: { a: { status: "pending" } } });
  });

  it("si la lectura falla, los botones salen igual: la API sabe cómo va", async () => {
    apiFetch.mockRejectedValueOnce(new Error("sin red"));
    await store().load("chat");
    expect(store().loadedChat).toBe("chat");
  });

  it("«Hacerlo» guarda lo que contestó el servidor, y el permiso solo si se marcó", async () => {
    apiFetch.mockResolvedValue(action("done"));
    await store().confirm("a", false);
    expect(apiFetch).toHaveBeenLastCalledWith("/api/assistant-actions/a/confirm", {
      method: "POST",
      body: {},
    });
    await store().confirm("a", true);
    expect(apiFetch).toHaveBeenLastCalledWith("/api/assistant-actions/a/confirm", {
      method: "POST",
      body: { always: true },
    });
    expect(store()).toMatchObject({ byId: { a: { status: "done" } }, sending: {} });
  });

  it("un doble clic manda uno", async () => {
    const answer = later<AssistantActionDto>();
    apiFetch.mockReturnValueOnce(answer.promise);
    const first = store().confirm("a", false);
    await store().confirm("a", false);
    await store().decline("a");
    answer.resolve(action("done"));
    await first;
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });

  it("una lectura de antes del clic no regresa la tarjeta", async () => {
    apiFetch.mockReturnValueOnce(list(action("pending")));
    await store().load("chat");
    const old = later<{ actions: AssistantActionDto[] }>();
    apiFetch
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce(action("done"))
      .mockReturnValueOnce(list(action("done"), action("pending", "b")));
    const loading = store().revalidate();
    await store().confirm("a", false);
    old.resolve({ actions: [action("pending")] });
    await loading;
    // Y lo demás que traía esa lectura no se pierde: se vuelve a pedir.
    await vi.waitFor(() => {
      expect(store().byId).toMatchObject({ a: { status: "done" }, b: { status: "pending" } });
    });
  });

  it("un clic en otro chat no le quita la lectura al que se acaba de abrir", async () => {
    apiFetch.mockReturnValueOnce(list(action("pending")));
    await store().load("chat");
    const click = later<AssistantActionDto>();
    const other = later<{ actions: AssistantActionDto[] }>();
    apiFetch.mockReturnValueOnce(click.promise).mockReturnValueOnce(other.promise);
    const confirming = store().confirm("a", false);
    const loading = store().load("otro");
    click.resolve(action("done"));
    await confirming;
    other.resolve({ actions: [{ ...action("pending", "b"), chatId: "otro" }] });
    await loading;
    expect(store()).toMatchObject({ loadedChat: "otro", byId: { b: { status: "pending" } } });
    expect(apiFetch).toHaveBeenCalledTimes(3);
  });

  it("sin red avisa, suelta el botón y vuelve a leer", async () => {
    apiFetch.mockReturnValueOnce(list(action("pending")));
    await store().load("chat");
    apiFetch.mockRejectedValueOnce(new Error("sin red")).mockReturnValueOnce(list(action("done")));
    await store().confirm("a", false);
    expect(showToast).toHaveBeenCalledOnce();
    expect(store().sending).toEqual({});
    await vi.waitFor(() => {
      expect(store().byId.a?.status).toBe("done");
    });
  });

  it("revalida solo el chat abierto", async () => {
    await store().revalidate();
    apiFetch.mockReturnValueOnce(list());
    await store().load("chat");
    await store().revalidate("otro");
    expect(apiFetch).toHaveBeenCalledTimes(1);
    store().unload("chat");
    await store().revalidate("chat");
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});
