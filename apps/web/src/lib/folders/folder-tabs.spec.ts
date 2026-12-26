import { describe, expect, it } from "vitest";
import {
  FOLDER_TABS,
  folderPath,
  isAtFolderTab,
  readFolderTab,
  writeFolderTab,
} from "./folder-tabs.js";

const params = (query: string) => new URLSearchParams(query);

describe("readFolderTab", () => {
  it.each(FOLDER_TABS.map((tab) => tab.id))("lee %s de su propia ruta", (id) => {
    const query = folderPath("abc", id).split("?")[1] ?? "";
    expect(readFolderTab(params(query))).toBe(id);
  });

  it.each(["", "seccion=", "seccion=inventada", "seccion=Voz", "otra=voz"])(
    "con %j abre en Chats",
    (query) => {
      expect(readFolderTab(params(query))).toBe("chats");
    },
  );
});

describe("writeFolderTab", () => {
  it("Chats no se escribe, y quita la que había", () => {
    expect(writeFolderTab(params("seccion=voz"), "chats").toString()).toBe("");
  });

  it("conserva lo demás y no toca los originales", () => {
    const original = params("x=1&seccion=voz");
    expect(writeFolderTab(original, "memoria").toString()).toBe("x=1&seccion=memoria");
    expect(original.get("seccion")).toBe("voz");
  });
});

describe("folderPath", () => {
  it("sin tab es la ruta de siempre", () => {
    expect(folderPath("abc")).toBe("/carpetas/abc");
    expect(folderPath("abc", "instrucciones")).toBe("/carpetas/abc?seccion=instrucciones");
  });
});

describe("isAtFolderTab", () => {
  const at = (path: string) => {
    const { pathname, search } = new URL(path, "https://presencia.test");
    return isAtFolderTab({ pathname, search }, "abc", "voz");
  };

  it("solo en esa carpeta y en esa tab", () => {
    expect(at(folderPath("abc", "voz"))).toBe(true);
    expect(at(folderPath("abc", "memoria"))).toBe(false);
    expect(at(folderPath("abc"))).toBe(false);
    expect(at(folderPath("otra", "voz"))).toBe(false);
    // Su editor es otra pantalla.
    expect(at("/carpetas/abc/voz")).toBe(false);
    expect(at("/biblioteca?seccion=voz")).toBe(false);
  });
});
