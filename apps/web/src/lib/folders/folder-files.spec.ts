import { describe, expect, it } from "vitest";
import { ATTACHMENT_MAX_BYTES, FOLDER_FILES_MAX } from "@presencia/shared";
import {
  IMAGES_FROM_LIBRARY,
  documentCount,
  documentProblem,
  fileMeta,
  fileNote,
  filesLabel,
  folderDropVerdict,
  folderRoom,
  savedDocument,
  uploadLine,
} from "./folder-files.js";
import { documento } from "../../stories/fixtures/folder-files.js";

const file = (name: string, type = "", size = 1000) => ({ name, type, size });

describe("savedDocument", () => {
  const sent = file("menu.md", "", 4200);
  const row = documento("menu.md", { id: "nuevo", sizeBytes: 4200 });

  it("reconoce el que sí se guardó aunque la respuesta no llegara", () => {
    expect(savedDocument([row], new Set(), sent)?.id).toBe("nuevo");
    const largo = "a".repeat(300);
    expect(
      savedDocument([{ ...row, filename: largo.slice(0, 200) }], new Set(), {
        name: largo,
        size: 4200,
      }),
    ).toBeDefined();
  });

  it("no confunde uno igual que ya estaba, otro archivo ni una imagen", () => {
    expect(savedDocument([row], new Set(["nuevo"]), sent)).toBeUndefined();
    expect(savedDocument([{ ...row, sizeBytes: 4201 }], new Set(), sent)).toBeUndefined();
    expect(savedDocument([{ ...row, filename: "otro.md" }], new Set(), sent)).toBeUndefined();
    expect(savedDocument([{ ...row, assetId: "a" }], new Set(), sent)).toBeUndefined();
  });
});

describe("documentProblem", () => {
  it("pasan los documentos, aunque el navegador no sepa su tipo", () => {
    expect(documentProblem(file("menu.md"))).toBeNull();
    expect(documentProblem(file("PRECIOS.CSV", "application/vnd.ms-excel"))).toBeNull();
    expect(documentProblem(file("guia.pdf", "application/pdf"))).toBeNull();
    expect(documentProblem(file("datos.json", "application/json"))).toBeNull();
  });

  it("una imagen manda a Biblioteca, no a un error de tipo", () => {
    expect(documentProblem(file("foto.jpg", "image/jpeg"))).toBe(IMAGES_FROM_LIBRARY);
  });

  it("lo demás, vacío o muy pesado, dice por qué", () => {
    expect(documentProblem(file("guion.docx"))).toContain("no se puede guardar en una carpeta");
    expect(documentProblem(file("menu.md", "", 0))).toBe("Este archivo está vacío.");
    expect(documentProblem(file("menu.pdf", "application/pdf", ATTACHMENT_MAX_BYTES + 1))).toBe(
      "Muy grande: el límite es 25 MB.",
    );
    expect(documentProblem(file("menu.pdf", "application/pdf", ATTACHMENT_MAX_BYTES))).toBeNull();
  });
});

describe("folderRoom y folderDropVerdict", () => {
  it("cuántos caben nunca baja de cero", () => {
    expect(folderRoom(0)).toBe(FOLDER_FILES_MAX);
    expect(folderRoom(FOLDER_FILES_MAX)).toBe(0);
    expect(folderRoom(FOLDER_FILES_MAX + 3)).toBe(0);
  });

  it("llena manda sobre el tipo; solo se rechaza si nada sirve", () => {
    expect(folderDropVerdict(["application/pdf"], 0)).toBe("limit");
    expect(folderDropVerdict(["image/png", "video/mp4"], 5)).toBe("type");
    expect(folderDropVerdict(["image/png", "application/pdf"], 5)).toBe("accept");
    // El tipo de un .md depende del sistema: se deja soltar.
    expect(folderDropVerdict([""], 5)).toBe("accept");
  });
});

describe("lo que dice cada fila", () => {
  it("qué es, con sus páginas y su peso", () => {
    expect(fileMeta({ kind: "pdf", pages: 1, sizeBytes: 2048 })).toBe("PDF · 1 página · 2 KB");
    expect(fileMeta({ kind: "pdf", pages: 12, sizeBytes: 1_258_291 })).toBe(
      "PDF · 12 páginas · 1.2 MB",
    );
    expect(fileMeta({ kind: "text", pages: null, sizeBytes: 900 })).toBe("Archivo de texto · 1 KB");
    expect(fileMeta({ kind: "image", pages: null, sizeBytes: 2048 })).toBe(
      "Imagen de Biblioteca · 2 KB",
    );
  });

  it("avisa de un escaneado y de uno recortado", () => {
    expect(fileNote({ scanned: true, truncated: false })).toContain("escaneado");
    expect(fileNote({ scanned: false, truncated: true })).toContain("una parte");
    expect(fileNote({ scanned: false, truncated: false })).toBeNull();
  });

  it("la subida: un documento se lee, una imagen se agrega", () => {
    expect(uploadLine({ status: "uploading", percent: 40, kind: "pdf" })).toBe("Subiendo 40%");
    expect(uploadLine({ status: "reading", percent: 100, kind: "pdf" })).toBe("Leyendo…");
    expect(uploadLine({ status: "reading", percent: 100, kind: "image" })).toBe("Agregando…");
  });

  it("cuenta documentos aparte de las imágenes de Biblioteca", () => {
    expect(documentCount([{ assetId: null }, { assetId: "a" }, { assetId: null }])).toBe(2);
    expect(filesLabel(1)).toBe("1 archivo");
    expect(filesLabel(3)).toBe("3 archivos");
  });
});
