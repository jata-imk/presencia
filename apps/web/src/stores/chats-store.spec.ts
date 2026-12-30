import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatSummary } from "@presencia/shared";
import { loadImagesConfig } from "../lib/use-images-config.js";
import { responseStyleSaved, useChatsStore } from "./chats-store.js";

// Borrar o crear un chat llama a la API y recalcula las carpetas: ambos de
// mentira, y espiados para ver qué se mandó.
const { apiFetch, refreshFolders } = vi.hoisted(() => ({
  apiFetch: vi.fn<(path: string, init?: unknown) => Promise<unknown>>(() =>
    Promise.resolve(undefined),
  ),
  refreshFolders: vi.fn(() => Promise.resolve()),
}));
vi.mock("../lib/api.js", () => ({ apiFetch }));
vi.mock("./folders-store.js", () => ({
  useFoldersStore: { getState: () => ({ refresh: refreshFolders }) },
}));

// F11: el evento en vivo de un chat trae el id de su último mensaje. La
// pestaña que tiene el chat abierto lo compara con sus mensajes para saber si
// llegó un turno por otro canal (Telegram).

const chat = (id: string, extra: Partial<ChatSummary> = {}): ChatSummary => ({
  id,
  title: "Chat",
  folderId: null,
  archivedAt: null,
  pinnedAt: null,
  responseStyle: null,
  lastMessageAt: "2026-11-02T10:00:00.000Z",
  createdAt: "2026-11-01T10:00:00.000Z",
  channels: [],
  shared: false,
  ...extra,
});

describe("chats-store · applyRemote y el último mensaje", () => {
  beforeEach(() => {
    useChatsStore.setState({ chats: [chat("a")], archivedChats: null, lastMessageIdByChat: {} });
  });

  // F12.7: otra carpeta puede ser otra voz, y otro estilo de imagen.
  it("un chat movido en otra pestaña olvida el estilo por defecto; un renombre, no", async () => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue({ defaultStyle: "foto" });
    await loadImagesConfig("a");
    useChatsStore.getState().applyRemote(chat("a", { title: "Otro" }));
    await loadImagesConfig("a");
    expect(apiFetch).toHaveBeenCalledTimes(1);

    useChatsStore.getState().applyRemote(chat("a", { folderId: "carpeta-1" }));
    await loadImagesConfig("a");
    expect(apiFetch).toHaveBeenCalledTimes(2);
  });

  it("guarda el último mensaje del chat que llega en vivo", () => {
    useChatsStore.getState().applyRemote(chat("a", { lastMessageId: "m-2" }));
    expect(useChatsStore.getState().lastMessageIdByChat).toEqual({ a: "m-2" });
  });

  it("lo guarda aunque el chat no esté en las listas (archivado abierto por URL)", () => {
    useChatsStore
      .getState()
      .applyRemote(chat("b", { lastMessageId: "m-9", archivedAt: "2026-11-01T12:00:00.000Z" }));
    const state = useChatsStore.getState();
    expect(state.lastMessageIdByChat).toEqual({ b: "m-9" });
    // Un archivado que la pestaña no conoce no entra a ninguna lista.
    expect(state.chats?.map((c) => c.id)).toEqual(["a"]);
    expect(state.archivedChats).toBeNull();
  });

  it("un chat nuevo de otro lado (un tema de Telegram) entra a Recientes en vivo", () => {
    useChatsStore
      .getState()
      .applyRemote(chat("t", { lastMessageAt: "2026-11-02T11:00:00.000Z", lastMessageId: "m-1" }));
    expect(useChatsStore.getState().chats?.map((c) => c.id)).toEqual(["t", "a"]);
    // El mismo aviso otra vez no lo duplica.
    useChatsStore.getState().applyRemote(chat("t", { lastMessageAt: "2026-11-02T11:00:00.000Z" }));
    expect(useChatsStore.getState().chats?.map((c) => c.id)).toEqual(["t", "a"]);
  });

  it("un chat que esta pestaña borró no revive por un aviso que ya venía en camino", async () => {
    useChatsStore.setState({ chats: [chat("a"), chat("borrado")] });
    await useChatsStore.getState().remove("borrado");
    useChatsStore.getState().applyRemote(chat("borrado", { title: "Título automático" }));
    expect(useChatsStore.getState().chats?.map((c) => c.id)).toEqual(["a"]);
  });

  // F12.9: el asistente (u otra pestaña) puede mover el chat a una carpeta que
  // acaba de crear: sin esto, el sidebar no la enseñaba hasta recargar.
  it("las carpetas se piden de nuevo solo si el chat cambió de lugar", () => {
    const apply = (extra: Partial<ChatSummary>) => {
      refreshFolders.mockClear();
      useChatsStore.getState().applyRemote(chat("a", extra));
      return refreshFolders.mock.calls.length;
    };
    expect(apply({ title: "Otro" })).toBe(0);
    expect(apply({ folderId: "f1" })).toBe(1);
    expect(apply({ folderId: "f1", title: "Otro más" })).toBe(0);
    expect(apply({ folderId: "f1", archivedAt: "2026-12-27T10:00:00.000Z" })).toBe(1);
  });

  it("con Recientes sin cargar no inventa la lista", () => {
    useChatsStore.setState({ chats: null });
    useChatsStore.getState().applyRemote(chat("t"));
    expect(useChatsStore.getState().chats).toBeNull();
  });

  it("sin lastMessageId (un renombre de antes de F11) no toca lo guardado", () => {
    useChatsStore.getState().applyRemote(chat("a", { lastMessageId: "m-2" }));
    useChatsStore.getState().applyRemote(chat("a", { title: "Otro" }));
    expect(useChatsStore.getState().lastMessageIdByChat).toEqual({ a: "m-2" });
    expect(useChatsStore.getState().chats?.[0]?.title).toBe("Otro");
  });
});

// F12.7: «Nuevo chat en esta carpeta». El chat nace dentro (folderId en el
// POST), y el conteo de la carpeta en el sidebar se pide de nuevo.
describe("chats-store · create en una carpeta", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    refreshFolders.mockClear();
    useChatsStore.setState({ chats: [chat("a")] });
  });

  it("manda el folderId y recalcula las carpetas", async () => {
    apiFetch.mockResolvedValueOnce(chat("n", { folderId: "f-1" }));
    await useChatsStore.getState().create({ folderId: "f-1" });
    expect(apiFetch).toHaveBeenCalledWith("/api/chats", {
      method: "POST",
      body: { folderId: "f-1" },
    });
    expect(refreshFolders).toHaveBeenCalledOnce();
    expect(useChatsStore.getState().chats?.map((c) => c.id)).toEqual(["n", "a"]);
  });

  it("sin carpeta no toca las carpetas", async () => {
    apiFetch.mockResolvedValueOnce(chat("n"));
    await useChatsStore.getState().create();
    expect(refreshFolders).not.toHaveBeenCalled();
  });
});

// F12.9 PR4: el estilo se ve en seguida, y el siguiente mensaje espera a que quede.
describe("chats-store · setResponseStyle", () => {
  const styleOf = () => useChatsStore.getState().chats?.[0]?.responseStyle;

  beforeEach(() => {
    apiFetch.mockReset();
    useChatsStore.setState({ chats: [chat("a")], archivedChats: null });
  });

  it("se pinta de inmediato, y quien manda un mensaje espera a que se guarde", async () => {
    let save: (value?: unknown) => void = () => undefined;
    apiFetch.mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    const saving = useChatsStore.getState().setResponseStyle("a", "conciso");
    expect(styleOf()).toBe("conciso");

    let sent = false;
    const sending = responseStyleSaved("a").then(() => (sent = true));
    await new Promise((r) => setTimeout(r, 0));
    expect(sent).toBe(false);
    save();
    await Promise.all([saving, sending]);
    expect(sent).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith("/api/chats/a/response-style", {
      method: "PATCH",
      body: { responseStyle: "conciso" },
    });
  });

  it("si falla, vuelve al de antes y no detiene el mensaje", async () => {
    apiFetch.mockRejectedValueOnce(new Error("sin red"));
    const saving = useChatsStore.getState().setResponseStyle("a", "conciso");
    await expect(responseStyleSaved("a")).resolves.toBeUndefined();
    await expect(saving).rejects.toThrow("sin red");
    expect(styleOf()).toBeNull();
  });

  it("dos seguidos: se guardan en orden y queda el último, aunque el primero falle", async () => {
    apiFetch.mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce(undefined);
    const first = useChatsStore.getState().setResponseStyle("a", "conciso");
    const second = useChatsStore.getState().setResponseStyle("a", "creativo");
    await expect(first).rejects.toThrow("sin red");
    await second;
    expect(styleOf()).toBe("creativo");
    expect(apiFetch).toHaveBeenCalledTimes(2);
  });

  it("dos seguidos que fallan: vuelve al que tiene el servidor, no al primero", async () => {
    apiFetch.mockRejectedValue(new Error("sin red"));
    const first = useChatsStore.getState().setResponseStyle("a", "conciso");
    const second = useChatsStore.getState().setResponseStyle("a", "creativo");
    await expect(first).rejects.toThrow("sin red");
    await expect(second).rejects.toThrow("sin red");
    expect(styleOf()).toBeNull();
  });

  it("una fila leída antes de guardar no borra el estilo elegido", async () => {
    let save: (value?: unknown) => void = () => undefined;
    apiFetch.mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    const saving = useChatsStore.getState().setResponseStyle("a", "conciso");
    useChatsStore.getState().applyRemote(chat("a"));
    await new Promise((r) => setTimeout(r, 0));
    save();
    await saving;
    expect(styleOf()).toBe("conciso");
  });
});
