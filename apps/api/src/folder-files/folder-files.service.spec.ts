import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { MockLanguageModelV4 } from "ai/test";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FOLDER_FILES_MAX } from "@presencia/shared";
import { LocalAssetStorage } from "../assets/asset-storage.js";
import type { AssetsService as AssetsServiceType } from "../assets/assets.service.js";
import { digestDue } from "../attachments/attachment-digest.js";
import type { CreditsService as CreditsServiceType } from "../credits/credits.service.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import { aiUsageEvents, chats, creditLedger, folderFiles, folders, users } from "../db/schema.js";
import type { FoldersService as FoldersServiceType } from "../folders/folders.service.js";
import { solidPng } from "../images/fake-image.provider.js";
import type { LibraryService as LibraryServiceType } from "../library/library.service.js";
import { pdfWithPages } from "../test-support/pdf.js";
import type { FolderFileDigestService as DigestServiceType } from "./folder-file-digest.service.js";
import type { FolderFilesService as FolderFilesServiceType } from "./folder-files.service.js";

// Los archivos de una carpeta (F12.7) contra Postgres real: los topes con dos
// subidas a la vez, qué alcanza un chat, y qué se borra con la carpeta y con
// la imagen de Biblioteca.

const USAGE = {
  inputTokens: { total: 900, noCache: 900, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 40, text: 40, reasoning: undefined },
};

let dbService: DbServiceType;
let service: FolderFilesServiceType;
let foldersService: FoldersServiceType;
let assets: AssetsServiceType;
let library: LibraryServiceType;
let credits: CreditsServiceType;
let digests: (respuesta: string, vistos: unknown[]) => DigestServiceType;
const enqueued = vi.fn<(queue: string, job: { fileId: string }) => Promise<void>>(() =>
  Promise.resolve(),
);
let storageDir: string;
const usuarios: string[] = [];
let userId: string;
let folderId: string;

const bytes = (text: string) => new TextEncoder().encode(text);
const upload = (filename: string, data: Uint8Array, folder = folderId, user = userId) =>
  service.upload({ userId: user, folderId: folder, data, filename });

async function crearUsuario(): Promise<string> {
  const [user] = await dbService.db
    .insert(users)
    .values({ name: "Archivos", email: `archivos-${randomUUID()}@test.local` })
    .returning({ id: users.id });
  usuarios.push(user!.id);
  return user!.id;
}

const crearChat = (folder: string | null) =>
  dbService.runWithTenant(userId, async (tx) => {
    const [chat] = await tx
      .insert(chats)
      .values({ userId, folderId: folder })
      .returning({ id: chats.id });
    return chat!.id;
  });

const filas = (folder = folderId) =>
  dbService.runWithTenant(userId, (tx) =>
    tx.select().from(folderFiles).where(eq(folderFiles.folderId, folder)),
  );

/** Una imagen en Biblioteca, como la que se sube ahí. */
async function imagen(name = "fachada.png", user = userId): Promise<string> {
  const dto = await library.upload(user, solidPng(2000, 1000, [10, 120, 200]), name);
  return dto.id;
}

/** Los documentos que hay en el storage del creator. */
async function enDisco(user = userId): Promise<string[]> {
  const dir = path.join(storageDir, user, "carpetas");
  return existsSync(dir) ? readdir(dir) : [];
}

describe("FolderFilesService", { timeout: 30_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    const { AssetsService } = await import("../assets/assets.service.js");
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const { LibraryRepository } = await import("../library/library.repository.js");
    const { LibraryService } = await import("../library/library.service.js");
    const { FoldersRepository } = await import("../folders/folders.repository.js");
    const { FoldersService } = await import("../folders/folders.service.js");
    const { AiUsageRepository } = await import("../ai/ai-usage.repository.js");
    const { AiUsageService } = await import("../ai/ai-usage.service.js");
    const { CreditsRepository } = await import("../credits/credits.repository.js");
    const { CreditsService } = await import("../credits/credits.service.js");
    const { FolderFilesRepository } = await import("./folder-files.repository.js");
    const { FolderFilesService } = await import("./folder-files.service.js");
    const { FolderFileDigestService } = await import("./folder-file-digest.service.js");

    storageDir = await mkdtemp(path.join(tmpdir(), "presencia-carpetas-"));
    const storage = new LocalAssetStorage(storageDir);
    dbService = new DbService();
    const repo = new FolderFilesRepository();
    assets = new AssetsService(dbService, new AssetsRepository(), storage);
    library = new LibraryService(dbService, new LibraryRepository(), assets, new CardsRepository());
    const aiUsage = new AiUsageService(dbService, new AiUsageRepository());
    credits = new CreditsService(dbService, new CreditsRepository());
    digests = (respuesta, vistos) => {
      const model = new MockLanguageModelV4({
        doGenerate: (options) => {
          vistos.push(options.prompt);
          return Promise.resolve({
            content: [{ type: "text", text: respuesta }],
            finishReason: { unified: "stop", raw: undefined },
            usage: USAGE,
            warnings: [],
          });
        },
      });
      const ai = {
        resolveForTask: () => ({
          model,
          id: "openai:mock-utility",
          provider: "openai",
          modelName: "mock-utility",
        }),
      };
      return new FolderFileDigestService(
        dbService,
        repo,
        ai as never,
        aiUsage,
        credits,
        { enqueue: enqueued } as never,
        storage,
      );
    };
    service = new FolderFilesService(dbService, repo, assets, digests("", []), storage);
    foldersService = new FoldersService(
      dbService,
      new FoldersRepository(),
      { deleteOwn: () => Promise.resolve() } as never,
      service,
    );
  }, 30_000);

  beforeEach(async () => {
    enqueued.mockClear();
    userId = await crearUsuario();
    folderId = (await foldersService.createFolder(userId, "Café La Ceiba")).id;
  });

  afterAll(async () => {
    if (usuarios.length > 0) await dbService.db.delete(users).where(inArray(users.id, usuarios));
    await dbService.onModuleDestroy();
    await rm(storageDir, { recursive: true, force: true });
  }, 30_000);

  it("sube un documento usable al momento, y encola su descripción", async () => {
    const dto = await upload("menú.md", bytes("# Menú\nFrappé de horchata: $75"));
    expect(dto).toMatchObject({
      kind: "text",
      filename: "menú.md",
      assetId: null,
      description: null,
      describing: true,
      url: `/api/folders/${folderId}/files/${dto.id}/content`,
    });
    expect(await service.readText(userId, folderId, dto.id)).toMatchObject({
      text: "# Menú\nFrappé de horchata: $75",
    });
    expect(await service.list(userId, folderId)).toEqual([dto]);
    expect((await foldersService.listFolders(userId))[0]).toMatchObject({
      chatCount: 0,
      fileCount: 1,
    });
    expect(enqueued.mock.calls[0]?.[1]).toMatchObject({ userId, fileId: dto.id });
  });

  it("sin cuota, el archivo se guarda pero no se llama al modelo", async () => {
    // Abre el ciclo del mes: solo cuenta lo que se gasta después.
    await credits.getQuotaStatus(userId);
    await dbService.runWithTenant(userId, (tx) =>
      tx.insert(creditLedger).values({
        userId,
        delta: -1_000_000,
        reason: "chat_message",
        rateCardVersion: 2,
      }),
    );
    const assetId = await imagen();
    for (let i = 0; i < 2; i++) {
      const { id } = await service.addFromLibrary(userId, folderId, assetId);
      await service.remove(userId, folderId, id);
    }
    const dto = await upload("menu.md", bytes("Latte: $58"));
    expect(await service.list(userId, folderId)).toMatchObject([{ id: dto.id }]);
    expect(enqueued).not.toHaveBeenCalled();
  });

  it("una imagen subida se manda a Biblioteca, y lo que no se puede leer no deja nada", async () => {
    await expect(upload("foto.png", solidPng(40, 30, [1, 2, 3]))).rejects.toThrow(
      "Elegir de Biblioteca",
    );
    await expect(upload("app.exe", bytes("MZ\u0000"))).rejects.toThrow("no se puede guardar");
    await expect(upload("roto.pdf", bytes("%PDF-1.4 roto"))).rejects.toThrow("No pudimos leer");
    expect(await filas()).toHaveLength(0);
    expect(await enDisco()).toHaveLength(0);
  });

  it("dos subidas a la vez no pasan el tope, y la que sobra no deja bytes", async () => {
    await dbService.runWithTenant(userId, (tx) =>
      tx.insert(folderFiles).values(
        Array.from({ length: FOLDER_FILES_MAX - 1 }, (_, i) => ({
          userId,
          folderId,
          kind: "text" as const,
          filename: `${String(i)}.md`,
          mimeType: "text/markdown",
          sizeBytes: 1,
          storageKey: `${userId}/carpetas/seed-${String(i)}.md`,
        })),
      ),
    );
    const results = await Promise.allSettled([
      upload("a.md", bytes("a")),
      upload("b.md", bytes("b")),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await filas()).toHaveLength(FOLDER_FILES_MAX);
    expect(await enDisco()).toHaveLength(1);
    // Las imágenes cuentan en el mismo tope.
    await expect(service.addFromLibrary(userId, folderId, await imagen())).rejects.toThrow(
      "ya tiene 20 archivos",
    );
  });

  it("elegir de Biblioteca cita la imagen; otra vez no la duplica", async () => {
    const assetId = await imagen();
    const [a, b] = await Promise.all([
      service.addFromLibrary(userId, folderId, assetId),
      service.addFromLibrary(userId, folderId, assetId),
    ]);
    expect(a).toMatchObject({ kind: "image", filename: "fachada.png", assetId });
    expect(a.url).toBe(`/api/assets/${assetId}/content`);
    expect(b.id).toBe(a.id);
    expect(await filas()).toHaveLength(1);
    expect(enqueued).toHaveBeenCalledTimes(1);

    const detail = await library.detail(userId, assetId);
    expect(detail).toMatchObject({
      folders: [{ id: folderId, name: "Café La Ceiba" }],
      // Estar en una carpeta no es estar en una publicación.
      uses: [],
      state: "unused",
    });
  });

  it("no acepta un recorte de carrusel ni la imagen de otro creator", async () => {
    const stored = await assets.storeImage({
      userId,
      cardId: null,
      chatId: null,
      data: solidPng(40, 40, [9, 9, 9]),
      source: "uploaded",
      metadata: { croppedFrom: await imagen() },
    });
    await dbService.runWithTenant(userId, (tx) => assets.record(tx, stored));
    await expect(service.addFromLibrary(userId, folderId, stored.id)).rejects.toThrow("original");

    const ajena = await imagen("ajena.png", await crearUsuario());
    await expect(service.addFromLibrary(userId, folderId, ajena)).rejects.toThrow(
      "ya no está en tu Biblioteca",
    );
    expect(await filas()).toHaveLength(0);
  });

  it("una generada sin nombre de archivo se llama como lo que muestra", async () => {
    const stored = await assets.storeImage({
      userId,
      cardId: null,
      chatId: null,
      data: solidPng(40, 40, [9, 9, 9]),
      source: "generated",
      metadata: { alt: "Taza de café sobre madera, luz 7/8." },
    });
    await dbService.runWithTenant(userId, (tx) => assets.record(tx, stored));
    const dto = await service.addFromLibrary(userId, folderId, stored.id);
    expect(dto.filename).toBe("Taza de café sobre madera, luz 7-8.png");
  });

  it("eliminarla de Biblioteca la saca de la carpeta; quitarla de la carpeta no la toca", async () => {
    const quitada = await imagen("quitada.png");
    const dto = await service.addFromLibrary(userId, folderId, quitada);
    await service.remove(userId, folderId, dto.id);
    expect(await library.detail(userId, quitada)).toMatchObject({ id: quitada, folders: [] });

    const eliminada = await imagen("eliminada.png");
    await service.addFromLibrary(userId, folderId, eliminada);
    expect(await library.remove(userId, [eliminada])).toMatchObject({ deleted: [eliminada] });
    expect(await service.list(userId, folderId)).toEqual([]);
  });

  it("quitar un documento borra sus bytes; quitarlo otra vez no hace nada", async () => {
    const dto = await upload("menu.md", bytes("hola"));
    expect(await enDisco()).toHaveLength(1);
    await service.remove(userId, folderId, dto.id);
    await service.remove(userId, folderId, dto.id);
    expect(await enDisco()).toHaveLength(0);
    expect(await service.deliver(userId, folderId, dto.id)).toBeNull();
  });

  it("eliminar la carpeta se lleva sus documentos y deja las imágenes en Biblioteca", async () => {
    const assetId = await imagen();
    await upload("menu.md", bytes("hola"));
    await upload("guia.pdf", pdfWithPages(["Uno", "Dos"]));
    await service.addFromLibrary(userId, folderId, assetId);
    const otra = (await foldersService.createFolder(userId, "Otra")).id;
    const queda = await upload("queda.md", bytes("sigo aquí"), otra);

    await foldersService.deleteFolder(userId, folderId);
    expect(await filas()).toHaveLength(0);
    expect(await enDisco()).toEqual([`${queda.id}.md`]);
    expect(await library.detail(userId, assetId)).toMatchObject({ id: assetId, folders: [] });
    await expect(upload("tarde.md", bytes("tarde"))).rejects.toThrow("Esa carpeta no existe");
  });

  describe("lo que alcanza un chat", () => {
    it("los de su carpeta, por id o por nombre; los de otra, ni con el id", async () => {
      const menu = await upload("Menú de temporada.md", bytes("Frappé: $75"));
      const otra = (await foldersService.createFolder(userId, "Otra")).id;
      const dentro = await crearChat(folderId);
      const enOtra = await crearChat(otra);
      const suelto = await crearChat(null);

      expect(await service.findForView(userId, dentro, menu.id)).toMatchObject({ id: menu.id });
      expect(await service.findForView(userId, dentro, '"menú de temporada.md"')).toMatchObject({
        extractedText: "Frappé: $75",
      });
      for (const chat of [enOtra, suelto]) {
        expect(await service.indexForChat(userId, chat)).toEqual([]);
        expect(await service.findForView(userId, chat, menu.id)).toBeNull();
        expect(await service.findForView(userId, chat, "Menú de temporada.md")).toBeNull();
      }

      // Un chat que se mueve ve los de la carpeta en la que está.
      await dbService.runWithTenant(userId, (tx) =>
        tx.update(chats).set({ folderId: otra }).where(eq(chats.id, dentro)),
      );
      expect(await service.findForView(userId, dentro, menu.id)).toBeNull();
    });

    it("el índice trae el principio solo mientras no haya descripción", async () => {
      const chat = await crearChat(folderId);
      const dto = await upload("menu.md", bytes("x".repeat(1_000)));
      const [antes] = await service.indexForChat(userId, chat);
      expect(antes).toMatchObject({ id: dto.id, description: null });
      expect(antes!.excerpt).toHaveLength(400);
      expect(digestDue(antes!)).toBe(true);

      await digests("Menú con precios.", []).describe({ userId, fileId: dto.id });
      expect((await service.indexForChat(userId, chat))[0]).toMatchObject({
        description: "Menú con precios.",
        excerpt: null,
      });
    });

    it("una imagen de Biblioteca llega al modelo reducida", async () => {
      const chat = await crearChat(folderId);
      const { id } = await service.addFromLibrary(userId, folderId, await imagen());
      const row = await service.findForView(userId, chat, id);
      const { data, mediaType } = await service.modelData(row!);
      const { inspectImage } = await import("../assets/image-inspect.js");
      expect(mediaType).toBe("image/png");
      expect(await inspectImage(Buffer.from(data, "base64"))).toMatchObject({ width: 1568 });
    });
  });

  it("otro creator no lista, no lee, no sube ni quita", async () => {
    const dto = await upload("menu.md", bytes("secreto"));
    const intruso = await crearUsuario();
    await expect(service.list(intruso, folderId)).rejects.toThrow("Esa carpeta no existe");
    await expect(upload("x.md", bytes("x"), folderId, intruso)).rejects.toThrow(
      "Esa carpeta no existe",
    );
    expect(await service.deliver(intruso, folderId, dto.id)).toBeNull();
    expect(await service.readText(intruso, folderId, dto.id)).toBeNull();
    await service.remove(intruso, folderId, dto.id);
    expect(await filas()).toHaveLength(1);
  });

  describe("la descripción", () => {
    const cobros = (id: string) =>
      dbService.runWithTenant(userId, (tx) =>
        tx
          .select()
          .from(creditLedger)
          .where(and(eq(creditLedger.reason, "content_digest"), eq(creditLedger.referenceId, id))),
      );

    it("se guarda y se cobra una sola vez, con tope de 300 caracteres", async () => {
      const dto = await upload("menu.md", bytes("Frappé de horchata: $75"));
      const vistos: unknown[] = [];
      await digests("m".repeat(500), vistos).describe({ userId, fileId: dto.id });
      await digests("Otra", vistos).describe({ userId, fileId: dto.id });

      expect(vistos).toHaveLength(1);
      expect(JSON.stringify(vistos[0])).toContain("Frappé de horchata: $75");
      const [row] = await filas();
      expect(row!.description).toBe("m".repeat(300));
      const [cobro, ...mas] = await cobros(dto.id);
      expect(mas).toHaveLength(0);
      expect(cobro).toMatchObject({ referenceType: "folder_file" });
      const usos = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(aiUsageEvents).where(eq(aiUsageEvents.userId, userId)),
      );
      expect(usos).toMatchObject([{ taskKind: "content_digest", chatId: null }]);
    });

    it("si no sale, no cobra y no se vuelve a pedir en un día; una ya quitada no llama", async () => {
      const dto = await upload("menu.md", bytes("algo"));
      await expect(digests("  ", []).describe({ userId, fileId: dto.id })).rejects.toThrow(
        "no describió",
      );
      const [row] = await filas();
      expect(row!.description).toBeNull();
      expect(digestDue(row!)).toBe(false);
      expect((await service.list(userId, folderId))[0]).toMatchObject({ describing: false });
      expect(await cobros(dto.id)).toHaveLength(0);

      await service.remove(userId, folderId, dto.id);
      const vistos: unknown[] = [];
      await digests("Menú", vistos).describe({ userId, fileId: dto.id });
      expect(vistos).toHaveLength(0);
    });

    it("una imagen viaja como archivo a quien la describe", async () => {
      const { id } = await service.addFromLibrary(userId, folderId, await imagen());
      const vistos: unknown[] = [];
      await digests("Una fachada azul.", vistos).describe({ userId, fileId: id });
      expect(JSON.stringify(vistos[0])).toContain('"mediaType":"image/png"');
    });
  });

  it("la base no admite una fila con las dos fuentes, ni con ninguna", async () => {
    const assetId = await imagen();
    const base = {
      userId,
      folderId,
      kind: "image" as const,
      filename: "x",
      mimeType: "image/png",
      sizeBytes: 1,
    };
    for (const fuente of [{ assetId, storageKey: "x" }, {}]) {
      const error: unknown = await dbService
        .runWithTenant(userId, (tx) => tx.insert(folderFiles).values({ ...base, ...fuente }))
        .catch((e: unknown) => e);
      expect(String((error as Error).cause)).toMatch(/folder_files_one_source/);
    }
    // La carpeta sigue ahí.
    const quedan = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(folders).where(eq(folders.id, folderId)),
    );
    expect(quedan).toHaveLength(1);
  });
});
