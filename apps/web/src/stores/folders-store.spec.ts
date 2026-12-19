import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FolderDto } from "@presencia/shared";
import { loadImagesConfig } from "../lib/use-images-config.js";
import { useFoldersStore } from "./folders-store.js";

const { apiFetch } = vi.hoisted(() => ({
  apiFetch: vi.fn<(path: string, init?: unknown) => Promise<unknown>>(() =>
    Promise.resolve(undefined),
  ),
}));
vi.mock("../lib/api.js", () => ({ apiFetch }));

const folder = (id: string, extra: Partial<FolderDto> = {}): FolderDto => ({
  id,
  name: "Carpeta",
  icon: null,
  instructions: null,
  memoryScope: "shared",
  brandVoiceId: null,
  chatCount: 0,
  fileCount: 0,
  createdAt: "2026-12-15T10:00:00.000Z",
  ...extra,
});

// F12.7: la pantalla de carpeta guarda por partes (nombre, ícono,
// instrucciones) con un PATCH parcial.
describe("folders-store · update", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    useFoldersStore.setState({ folders: [folder("a"), folder("b")] });
  });

  it("manda solo lo que cambió y reemplaza la carpeta en la lista", async () => {
    apiFetch.mockResolvedValueOnce(folder("b", { instructions: "Tutea siempre." }));
    await useFoldersStore.getState().update("b", { instructions: "Tutea siempre." });
    expect(apiFetch).toHaveBeenCalledWith("/api/folders/b", {
      method: "PATCH",
      body: { instructions: "Tutea siempre." },
    });
    const folders = useFoldersStore.getState().folders;
    expect(folders?.map((f) => f.id)).toEqual(["a", "b"]);
    expect(folders?.[1]?.instructions).toBe("Tutea siempre.");
  });

  it("dos respuestas cruzadas no se pisan", async () => {
    let contestar: (f: FolderDto) => void = () => {};
    apiFetch.mockReturnValueOnce(new Promise<FolderDto>((resolve) => (contestar = resolve)));
    const lento = useFoldersStore.getState().update("a", { instructions: "Tutea." });
    apiFetch.mockResolvedValueOnce(folder("a", { memoryScope: "folder" }));
    await useFoldersStore.getState().update("a", { memoryScope: "folder" });
    // Se leyó antes de que se guardara el alcance, y llega al final.
    contestar(folder("a", { instructions: "Tutea.", memoryScope: "shared" }));
    await lento;
    expect(useFoldersStore.getState().folders?.[0]).toMatchObject({
      instructions: "Tutea.",
      memoryScope: "folder",
    });
  });

  it("si el PATCH falla, la lista no cambia", async () => {
    apiFetch.mockRejectedValueOnce(new Error("503"));
    await expect(useFoldersStore.getState().update("a", { name: "Otra" })).rejects.toThrow();
    expect(useFoldersStore.getState().folders?.[0]?.name).toBe("Carpeta");
  });
});

// F12.7 PR5b: la pantalla y el banner leen el mismo conteo.
describe("folders-store · setFileCount", () => {
  it("cambia solo el conteo de esa carpeta, y sin cambio no avisa a nadie", () => {
    useFoldersStore.setState({ folders: [folder("a", { name: "Café" }), folder("b")] });
    useFoldersStore.getState().setFileCount("a", 3);
    const { folders } = useFoldersStore.getState();
    expect(folders?.[0]).toMatchObject({ name: "Café", fileCount: 3 });
    expect(folders?.[1]?.fileCount).toBe(0);
    useFoldersStore.getState().setFileCount("a", 3);
    useFoldersStore.getState().setFileCount("no-existe", 3);
    expect(useFoldersStore.getState().folders).toBe(folders);
  });
});

// F12.7 PR4: al eliminar una carpeta con memoria propia viaja qué hacer con ella.
describe("folders-store · remove", () => {
  it("manda qué hacer con la memoria solo si se eligió, y la saca de la lista", async () => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue(undefined);
    useFoldersStore.setState({ folders: [folder("a"), folder("b"), folder("c")] });
    await useFoldersStore.getState().remove("a");
    expect(apiFetch).toHaveBeenLastCalledWith("/api/folders/a", { method: "DELETE" });
    await useFoldersStore.getState().remove("b", "share");
    expect(apiFetch).toHaveBeenLastCalledWith("/api/folders/b?memory=share", { method: "DELETE" });
    expect(useFoldersStore.getState().folders?.map((f) => f.id)).toEqual(["c"]);
  });
});

// F12.7 PR3: la voz propia.
describe("folders-store · voz propia", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    useFoldersStore.setState({ folders: [folder("a"), folder("b")] });
  });

  it("crearla y quitarla reemplazan la carpeta y olvidan el estilo por defecto", async () => {
    apiFetch.mockResolvedValue({ defaultStyle: "foto" });
    await loadImagesConfig("chat-1");
    await loadImagesConfig("chat-1");
    expect(apiFetch).toHaveBeenCalledTimes(1);

    apiFetch.mockResolvedValueOnce(folder("b", { brandVoiceId: "voz-b" }));
    await useFoldersStore.getState().createVoice("b");
    expect(apiFetch).toHaveBeenLastCalledWith("/api/folders/b/voz", { method: "POST" });
    expect(useFoldersStore.getState().folders?.map((f) => f.brandVoiceId)).toEqual([null, "voz-b"]);
    await loadImagesConfig("chat-1");
    expect(apiFetch).toHaveBeenCalledTimes(3);

    apiFetch.mockResolvedValueOnce(folder("b"));
    await useFoldersStore.getState().removeVoice("b");
    expect(apiFetch).toHaveBeenLastCalledWith("/api/folders/b/voz", { method: "DELETE" });
    expect(useFoldersStore.getState().folders?.[1]?.brandVoiceId).toBeNull();
    await loadImagesConfig("chat-1");
    expect(apiFetch).toHaveBeenCalledTimes(5);
  });
});

// Review del PR3: la voz se creó o se quitó en otra pestaña.
it("refrescar con otra voz olvida el estilo por defecto; sin cambios, no", async () => {
  apiFetch.mockReset();
  apiFetch.mockResolvedValue({ defaultStyle: "foto" });
  useFoldersStore.setState({ folders: [folder("a")] });
  await loadImagesConfig("chat-1");
  const pedidos = () =>
    apiFetch.mock.calls.filter(([path]) => path.startsWith("/api/images/config")).length;
  const antes = pedidos();

  apiFetch.mockResolvedValueOnce([folder("a", { chatCount: 2 })]);
  await useFoldersStore.getState().refresh();
  await loadImagesConfig("chat-1");
  expect(pedidos()).toBe(antes);

  apiFetch.mockResolvedValueOnce([folder("a", { brandVoiceId: "voz-a" })]);
  await useFoldersStore.getState().refresh();
  await loadImagesConfig("chat-1");
  expect(pedidos()).toBe(antes + 1);
});

// Review del PR2: la pantalla de carpeta necesita saber que la carga falló
// para ofrecer «Reintentar» en vez de un esqueleto eterno.
describe("folders-store · refresh", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    useFoldersStore.setState({ folders: null, loadFailed: false });
  });

  it("marca la falla y la limpia al cargar", async () => {
    apiFetch.mockRejectedValueOnce(new Error("503"));
    await useFoldersStore.getState().refresh();
    expect(useFoldersStore.getState()).toMatchObject({ folders: null, loadFailed: true });

    apiFetch.mockResolvedValueOnce([folder("a")]);
    await useFoldersStore.getState().refresh();
    expect(useFoldersStore.getState().loadFailed).toBe(false);
    expect(useFoldersStore.getState().folders?.map((f) => f.id)).toEqual(["a"]);
  });
});
