import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import type { Request } from "express";
import { eq, inArray } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  FIRST_SLIDE_ID,
  slidesOf,
  withSlides,
  type CardContent,
  type CardImageJob,
  type SocialNetwork,
} from "@presencia/shared";
import {
  assets,
  chats,
  imageGenerations,
  messageAttachments,
  messages,
  publicationCards,
  users,
} from "../db/schema.js";
import { solidPng } from "../images/fake-image.provider.js";
import { LocalAssetStorage } from "../assets/asset-storage.js";
import { readRawBody } from "../assets/read-body.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { AssetsService as AssetsServiceType } from "../assets/assets.service.js";
import type { AttachmentsService as AttachmentsServiceType } from "../attachments/attachments.service.js";
import type { CardMediaService as CardMediaServiceType } from "./card-media.service.js";

// "Subir propia" (F10 PR2) contra Postgres real: lo que se prueba es que la
// fila del asset y la imagen de la card cambian juntas, que el RLS no deja
// ver ni tocar lo ajeno, y que la card avisa al stream. El storage es el de
// disco, en una carpeta temporal.

let dbService: DbServiceType;
let assetsService: AssetsServiceType;
let attachmentsService: AttachmentsServiceType;
let media: CardMediaServiceType;
let storageDir: string;
let userA: string;
let userB: string;
let chatA: string;

const PNG = solidPng(40, 50, [200, 80, 120]);

const VISUAL: CardContent = { archetype: "visual_first", caption: "c", hashtags: [], assetIds: [] };
const TEXT: CardContent = { archetype: "text_first", body: "b", hashtags: [], assetIds: [] };
const VIDEO: CardContent = {
  archetype: "video_script",
  hook: "h",
  script: "s",
  caption: "c",
  hashtags: [],
  assetIds: [],
};

async function createCard(
  content: CardContent,
  status: "draft" | "scheduled" = "draft",
  network?: SocialNetwork,
): Promise<string> {
  return dbService.runWithTenant(userA, async (tx) => {
    const [row] = await tx
      .insert(publicationCards)
      .values({
        userId: userA,
        chatId: chatA,
        network: network ?? (content.archetype === "text_first" ? "linkedin" : "instagram"),
        archetype: content.archetype,
        content,
        status,
        scheduledAt: status === "scheduled" ? new Date(Date.now() + 3_600_000) : null,
      })
      .returning({ id: publicationCards.id });
    if (!row) throw new Error("No se pudo crear la card de prueba");
    return row.id;
  });
}

describe("CardMediaService.attachUpload", { timeout: 30_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { CardsRepository } = await import("./cards.repository.js");
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    const { AssetsService } = await import("../assets/assets.service.js");
    const { CardMediaService } = await import("./card-media.service.js");
    const { AttachmentsRepository } = await import("../attachments/attachments.repository.js");
    const { AttachmentsService } = await import("../attachments/attachments.service.js");

    storageDir = await mkdtemp(path.join(tmpdir(), "presencia-assets-"));
    dbService = new DbService();
    assetsService = new AssetsService(
      dbService,
      new AssetsRepository(),
      new LocalAssetStorage(storageDir),
    );
    const storage = new LocalAssetStorage(storageDir);
    attachmentsService = new AttachmentsService(dbService, new AttachmentsRepository(), storage);
    media = new CardMediaService(
      dbService,
      new CardsRepository(),
      assetsService,
      attachmentsService,
    );

    const [a, b] = await dbService.db
      .insert(users)
      .values([
        { name: "Media A", email: `media-a-${randomUUID()}@test.local` },
        { name: "Media B", email: `media-b-${randomUUID()}@test.local` },
      ])
      .returning({ id: users.id });
    if (!a || !b) throw new Error("No se pudieron crear los usuarios de prueba");
    userA = a.id;
    userB = b.id;
    chatA = await dbService.runWithTenant(userA, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId: userA }).returning({ id: chats.id });
      if (!chat) throw new Error("No se pudo crear el chat de prueba");
      return chat.id;
    });
  });

  afterAll(async () => {
    await dbService.db.delete(users).where(inArray(users.id, [userA, userB]));
    await dbService.onModuleDestroy();
    await rm(storageDir, { recursive: true, force: true });
  });

  it("guarda la imagen, la deja elegida en la card y avisa al stream", async () => {
    const cardId = await createCard(VISUAL);
    const listener = new pg.Client({ connectionString: process.env.APP_DATABASE_URL });
    const avisos: string[] = [];
    await listener.connect();
    listener.on("notification", (n) => avisos.push(n.payload ?? ""));
    await listener.query("LISTEN card_changed");

    try {
      const dto = await media.attachUpload(userA, cardId, PNG, "mi foto.png");

      expect(dto.content.assetIds).toHaveLength(1);
      const assetId = dto.content.assetIds[0]!;
      const row = await dbService.runWithTenant(userA, async (tx) => {
        const [found] = await tx.select().from(assets).where(eq(assets.id, assetId));
        return found;
      });
      expect(row).toMatchObject({
        cardId,
        chatId: chatA,
        source: "uploaded",
        mimeType: "image/png",
        // F10.9: se guarda recodificada (sin metadata), no los bytes tal cual.
        metadata: { width: 40, height: 50, originalName: "mi foto.png" },
      });
      expect(row?.storageKey).toBe(`${userA}/${assetId}.png`);
      expect(existsSync(path.join(storageDir, row!.storageKey))).toBe(true);

      await expect.poll(() => avisos.some((a) => a.includes(cardId))).toBe(true);
    } finally {
      await listener.end();
    }
  });

  it("una card de texto también acepta imagen (la acompañante de LinkedIn/X/Threads)", async () => {
    const cardId = await createCard(TEXT);
    const dto = await media.attachUpload(userA, cardId, PNG);
    expect(dto.content.archetype).toBe("text_first");
    expect(dto.content.assetIds).toHaveLength(1);
  });

  it("cambiar la imagen de una card vieja no le quita hashtags", async () => {
    const hashtags = Array.from({ length: 8 }, (_, i) => `t${String(i)}`);
    const cardId = await createCard({ ...VISUAL, hashtags });
    const dto = await media.attachUpload(userA, cardId, PNG);
    expect(dto.content.hashtags).toEqual(hashtags);
  });

  it("subir otra reemplaza la elegida", async () => {
    const cardId = await createCard(VISUAL);
    const first = await media.attachUpload(userA, cardId, PNG);
    const second = await media.attachUpload(userA, cardId, solidPng(10, 10, [1, 2, 3]));
    expect(second.content.assetIds).toHaveLength(1);
    expect(second.content.assetIds[0]).not.toBe(first.content.assetIds[0]);
  });

  it("subir la propia limpia el aviso de un intento fallido", async () => {
    const cardId = await createCard(VISUAL);
    await dbService.runWithTenant(userA, (tx) =>
      tx
        .update(publicationCards)
        .set({
          imageJob: {
            id: randomUUID(),
            status: "failed",
            kind: "generate",
            aspectRatio: "4:5",
            assetIds: [],
            startedAt: new Date().toISOString(),
          },
        })
        .where(eq(publicationCards.id, cardId)),
    );
    const dto = await media.attachUpload(userA, cardId, PNG);
    expect(dto.imageJob).toBeNull();
  });

  it("el historial trae todas las imágenes de la card, de la más vieja a la más nueva", async () => {
    const cardId = await createCard(VISUAL);
    const a = await media.attachUpload(userA, cardId, PNG, "uno.png");
    const b = await media.attachUpload(userA, cardId, solidPng(10, 10, [9, 9, 9]));
    const versions = await media.versions(userA, cardId);
    expect(versions.map((v) => v.assetId)).toEqual([a.content.assetIds[0], b.content.assetIds[0]]);
    expect(versions[0]).toMatchObject({ source: "uploaded", kind: null, alt: null });
    await expect(media.versions(userB, cardId)).rejects.toThrow(/No encontramos/);
  });

  it("el texto alternativo se guarda y no se puede tocar el ajeno", async () => {
    const cardId = await createCard(VISUAL);
    const dto = await media.attachUpload(userA, cardId, PNG);
    const assetId = dto.content.assetIds[0]!;
    expect(await assetsService.updateAlt(userB, assetId, "intruso")).toBeNull();
    expect(
      await assetsService.updateAlt(userA, assetId, "Taza de café en la barra"),
    ).not.toBeNull();
    const [version] = await media.versions(userA, cardId);
    expect(version!.alt).toBe("Taza de café en la barra");
  });

  it("subir o elegir otra borra un 'generando' que ya pasó el corte", async () => {
    const cardId = await createCard(VISUAL);
    const stale = {
      id: randomUUID(),
      status: "generating",
      kind: "generate",
      aspectRatio: "4:5",
      assetIds: [],
      startedAt: new Date(Date.now() - 6 * 60_000).toISOString(),
    };
    const setJob = () =>
      dbService.runWithTenant(userA, (tx) =>
        tx.update(publicationCards).set({ imageJob: stale }).where(eq(publicationCards.id, cardId)),
      );

    await setJob();
    const uploaded = await media.attachUpload(userA, cardId, PNG);
    expect(uploaded.imageJob).toBeNull();

    await setJob();
    const selected = await media.selectImage(userA, cardId, uploaded.content.assetIds[0]!);
    expect(selected.imageJob).toBeNull();
  });

  it("un guion de video no lleva imagen", async () => {
    const cardId = await createCard(VIDEO);
    await expect(media.attachUpload(userA, cardId, PNG)).rejects.toThrow(/guion de video/);
  });

  it("una card programada no cambia de imagen, y no deja fila huérfana", async () => {
    const cardId = await createCard(VISUAL, "scheduled");
    await expect(media.attachUpload(userA, cardId, PNG)).rejects.toThrow(/ya está programada/);
    const filas = await dbService.runWithTenant(userA, (tx) =>
      tx.select().from(assets).where(eq(assets.cardId, cardId)),
    );
    expect(filas).toHaveLength(0);
  });

  it("un archivo que no es imagen se rechaza aunque diga serlo", async () => {
    const cardId = await createCard(VISUAL);
    const falso = new TextEncoder().encode("<svg onload=alert(1)>no soy un png</svg>");
    await expect(media.attachUpload(userA, cardId, falso)).rejects.toThrow(/JPG, PNG o WebP/);
  });

  it("la card y la imagen de otro usuario no existen para él", async () => {
    const cardId = await createCard(VISUAL);
    await expect(media.attachUpload(userB, cardId, PNG)).rejects.toThrow(/No encontramos/);

    const dto = await media.attachUpload(userA, cardId, PNG);
    const assetId = dto.content.assetIds[0]!;
    await expect(assetsService.deliver(userB, assetId)).resolves.toBeNull();
    const propio = await assetsService.deliver(userA, assetId);
    expect(propio?.mimeType).toBe("image/png");
    expect(propio?.delivery).toMatchObject({ kind: "bytes" });
    if (propio?.delivery.kind === "bytes") {
      expect(await sharp(propio.delivery.data).metadata()).toMatchObject({ width: 40, height: 50 });
    }
  });

  it("guarda la foto sin EXIF (la ubicación GPS) y con la orientación aplicada", async () => {
    const cardId = await createCard(VISUAL);
    // 40×20 guardada con orientación 6 (girar 90°): se ve vertical, 20×40.
    const foto = await sharp({
      create: { width: 40, height: 20, channels: 3, background: { r: 9, g: 9, b: 9 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Copyright: "secreto", Artist: "GPS 20.97,-89.62" } })
      .toBuffer();
    expect((await sharp(foto).metadata()).exif).toBeDefined();

    const dto = await media.attachUpload(userA, cardId, new Uint8Array(foto));
    const guardada = await assetsService.deliver(userA, dto.content.assetIds[0]!);
    if (guardada?.delivery.kind !== "bytes") throw new Error("se esperaban los bytes");
    const meta = await sharp(guardada.delivery.data).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    expect(meta).toMatchObject({ width: 20, height: 40 });
  });

  // ── selectImage ──

  it("elige otra imagen de la misma card", async () => {
    const cardId = await createCard(VISUAL);
    const first = await media.attachUpload(userA, cardId, PNG);
    await media.attachUpload(userA, cardId, solidPng(10, 10, [1, 2, 3]));
    const back = await media.selectImage(userA, cardId, first.content.assetIds[0]!);
    expect(back.content.assetIds).toEqual(first.content.assetIds);
  });

  it("no acepta una imagen de otra card", async () => {
    const cardA = await createCard(VISUAL);
    const cardB = await createCard(VISUAL);
    const other = await media.attachUpload(userA, cardB, PNG);
    await expect(media.selectImage(userA, cardA, other.content.assetIds[0]!)).rejects.toThrow(
      /no es de esta publicación/,
    );
  });

  // ── F12 PR5: "Usar de Biblioteca" ──

  /** Una imagen subida directo a Biblioteca: sin card ni chat. */
  async function libraryUpload(data: Uint8Array = PNG, user = userA): Promise<string> {
    const stored = await assetsService.storeImage({
      userId: user,
      cardId: null,
      chatId: null,
      data,
      source: "uploaded",
    });
    await dbService.runWithTenant(user, (tx) => assetsService.record(tx, stored));
    return stored.id;
  }

  async function assetCount(): Promise<number> {
    return dbService.runWithTenant(userA, async (tx) => (await tx.select().from(assets)).length);
  }

  it("pone una imagen de otra card o de Biblioteca sin copiarla, y sigue en la tira al reemplazarla", async () => {
    const origen = await createCard(VISUAL);
    const deOtraCard = (await media.attachUpload(userA, origen, PNG)).content.assetIds[0]!;
    const suelta = await libraryUpload(solidPng(30, 30, [4, 4, 4]));
    const cardId = await createCard(VISUAL);
    const before = await assetCount();

    const dto = await media.useFromLibrary(userA, cardId, deOtraCard);
    expect(dto.content.assetIds).toEqual([deOtraCard]);
    expect(await assetCount()).toBe(before);
    // Otra imagen después: la traída se queda en el historial, en la portada.
    await media.useFromLibrary(userA, cardId, suelta);
    await media.attachUpload(userA, cardId, solidPng(10, 10, [7, 7, 7]));
    const versions = await media.versions(userA, cardId);
    const traida = versions.find((v) => v.assetId === deOtraCard);
    expect(traida?.slideId).toBe(FIRST_SLIDE_ID);
    expect(versions.map((v) => v.assetId)).toEqual(expect.arrayContaining([deOtraCard, suelta]));
    // Ordenada por cuándo entró, no por cuándo nació: después de su origen.
    expect(versions.findIndex((v) => v.assetId === deOtraCard)).toBeLessThan(
      versions.findIndex((v) => v.assetId === suelta),
    );
    // Y se puede volver a ella desde la tira.
    const back = await media.selectImage(userA, cardId, deOtraCard);
    expect(back.content.assetIds).toEqual([deOtraCard]);
    // La card de origen no se enteró.
    expect((await media.versions(userA, origen)).map((v) => v.assetId)).toEqual([deOtraCard]);
  });

  it("elegir desde la tira no acepta una imagen que nunca entró a la card", async () => {
    const cardId = await createCard(VISUAL);
    const suelta = await libraryUpload();
    await expect(media.selectImage(userA, cardId, suelta)).rejects.toThrow(
      /no es de esta publicación/,
    );
  });

  it("en un carrusel con otra proporción entra recortada, y el recorte se reutiliza", async () => {
    const cuadrada = await libraryUpload(solidPng(60, 60, [8, 8, 8]));
    const carrusel = async () => {
      const id = await createCard(VISUAL);
      const dto = await media.addSlide(userA, id, {});
      const slides = dto.content.archetype === "visual_first" ? dto.content.slides! : [];
      return { id, second: slides[1]!.id };
    };
    const one = await carrusel();
    const before = await assetCount();
    const dto = await media.useFromLibrary(userA, one.id, cuadrada, one.second);
    const placed = dto.content.assetIds[0]!;
    expect(placed).not.toBe(cuadrada);
    const meta = await dbService.runWithTenant(userA, async (tx) => {
      const [row] = await tx.select().from(assets).where(eq(assets.id, placed));
      return row!;
    });
    expect(meta.metadata).toMatchObject({ width: 48, height: 60, croppedFrom: cuadrada });
    expect(meta.cardId).toBe(one.id);
    expect(meta.slideId).toBe(one.second);
    expect(await assetCount()).toBe(before + 1);

    // Otro carrusel 4:5: el mismo recorte, sin archivo nuevo, anotado en su slide.
    const two = await carrusel();
    const again = await media.useFromLibrary(userA, two.id, cuadrada, two.second);
    expect(again.content.assetIds).toEqual([placed]);
    expect(await assetCount()).toBe(before + 1);
    const versions = await media.versions(userA, two.id);
    expect(versions.find((v) => v.assetId === placed)?.slideId).toBe(two.second);
  });

  it("si el carrusel cambia de proporción mientras se recorta, no entra nada (409)", async () => {
    const cuadrada = await libraryUpload(solidPng(60, 60, [3, 3, 3]));
    const id = await createCard(VISUAL);
    await media.addSlide(userA, id, {});
    const before = await assetCount();
    const real = assetsService.readBytes.bind(assetsService);
    // Mientras se leen los bytes para recortar a 4:5, otra pestaña lo pasa a 1:1.
    assetsService.readBytes = async (row) => {
      assetsService.readBytes = real;
      await media.setSlidesAspect(userA, id, "1:1");
      return real(row);
    };
    await expect(media.useFromLibrary(userA, id, cuadrada)).rejects.toThrow(/cambió/);
    expect(await assetCount()).toBe(before);
  });

  it("traer a un slide una imagen nacida en otro slide de la misma card la deja en su tira", async () => {
    const id = await createCard(VISUAL);
    await media.addSlide(userA, id, {});
    const dto = await media.addSlide(userA, id, {});
    const slides = dto.content.archetype === "visual_first" ? dto.content.slides! : [];
    const [s1, , s3] = slides.map((s) => s.id) as [string, string, string];
    const a = (await media.attachUpload(userA, id, PNG, undefined, s1)).content.assetIds[0]!;
    await media.useFromLibrary(userA, id, a, s3);
    await media.attachUpload(userA, id, solidPng(40, 50, [2, 2, 2]), undefined, s3);
    const versions = await media.versions(userA, id);
    const slidesOfA = versions.filter((v) => v.assetId === a).map((v) => v.slideId);
    expect(slidesOfA.sort()).toEqual([s1, s3].sort());
  });

  it("ajena, borrada, programada o guion de video: no entra", async () => {
    const cardId = await createCard(VISUAL);
    const ajena = await libraryUpload(PNG, userB);
    await expect(media.useFromLibrary(userA, cardId, ajena)).rejects.toThrow(
      /ya no está en tu Biblioteca/,
    );
    const suelta = await libraryUpload();
    const programada = await createCard(VISUAL, "scheduled");
    await expect(media.useFromLibrary(userA, programada, suelta)).rejects.toThrow(/programada/);
    const video = await createCard(VIDEO);
    await expect(media.useFromLibrary(userA, video, suelta)).rejects.toThrow(/guion de video/);
    await expect(media.useFromLibrary(userA, cardId, suelta, randomUUID())).rejects.toThrow(
      /slide/,
    );
  });

  it("eliminar la imagen la quita también del historial de la card que la trajo", async () => {
    const cardId = await createCard(VISUAL);
    const suelta = await libraryUpload();
    await media.useFromLibrary(userA, cardId, suelta);
    await media.attachUpload(userA, cardId, solidPng(10, 10, [6, 6, 6]));
    await dbService.runWithTenant(userA, (tx) => assetsService.deleteRows(tx, [suelta]));
    const versions = await media.versions(userA, cardId);
    expect(versions.map((v) => v.assetId)).not.toContain(suelta);
  });

  // ── F10.6: slides del carrusel ──

  /** Los slides de la card tal como quedaron en la DB. */
  async function slidesOfCard(cardId: string) {
    const content = await dbService.runWithTenant(userA, async (tx) => {
      const [row] = await tx.select().from(publicationCards).where(eq(publicationCards.id, cardId));
      return row!.content as CardContent;
    });
    return {
      assetIds: content.assetIds,
      slides: content.archetype === "video_script" ? undefined : content.slides,
      imagePrompt: "imagePrompt" in content ? content.imagePrompt : undefined,
    };
  }

  it("agregar un slide vuelve carrusel la imagen suelta, con lo que tenía de portada", async () => {
    const cardId = await createCard({ ...VISUAL, imagePrompt: "Tacos en la mesa" });
    const cover = (await media.attachUpload(userA, cardId, PNG)).content.assetIds[0]!;

    const dto = await media.addSlide(userA, cardId, { imagePrompt: "El trompo" });
    const slides = dto.content.archetype === "visual_first" ? dto.content.slides : undefined;
    expect(slides).toHaveLength(2);
    expect(slides![0]).toEqual({
      id: FIRST_SLIDE_ID,
      imagePrompt: "Tacos en la mesa",
      assetId: cover,
    });
    expect(slides![1]).toMatchObject({ imagePrompt: "El trompo" });
    expect(slides![1]!.assetId).toBeUndefined();
    // Un slide sin imagen no cuenta: assetIds sigue siendo solo la portada.
    expect(dto.content.assetIds).toEqual([cover]);
  });

  it("subir y elegir a un slide lo pone en ESE slide y rederiva assetIds en orden", async () => {
    const cardId = await createCard(VISUAL);
    await media.addSlide(userA, cardId, {});
    const second = (await media.addSlide(userA, cardId, {})).content;
    const slides = second.archetype === "visual_first" ? second.slides! : [];
    const [, s2, s3] = slides;

    const up3 = await media.attachUpload(userA, cardId, PNG, undefined, s3!.id);
    const a3 = up3.content.assetIds[0]!;
    const up2 = await media.attachUpload(
      userA,
      cardId,
      solidPng(10, 10, [9, 9, 9]),
      undefined,
      s2!.id,
    );
    const a2 = up2.content.assetIds.find((id) => id !== a3)!;
    expect(up2.content.assetIds).toEqual([a2, a3]);

    // Elegir la imagen del slide 3 para el slide 2: cada slide tiene la suya.
    const moved = await media.selectImage(userA, cardId, a3, s2!.id);
    expect(moved.content.assetIds).toEqual([a3, a3]);
    const after = await slidesOfCard(cardId);
    expect(after.slides![0]!.assetId).toBeUndefined();
  });

  it("reordenar cambia la portada y el orden de assetIds; un orden incompleto es 409", async () => {
    const cardId = await createCard(VISUAL);
    await media.addSlide(userA, cardId, {});
    const dto = await media.addSlide(userA, cardId, {});
    const slides = dto.content.archetype === "visual_first" ? dto.content.slides! : [];
    const [s1, s2, s3] = slides.map((s) => s.id) as [string, string, string];
    const a1 = (await media.attachUpload(userA, cardId, PNG, undefined, s1)).content.assetIds[0]!;
    const a3 = (await media.attachUpload(userA, cardId, PNG, undefined, s3)).content.assetIds.at(
      -1,
    )!;

    const reordered = await media.reorderSlides(userA, cardId, [s3, s1, s2]);
    expect(reordered.content.assetIds).toEqual([a3, a1]);

    await expect(media.reorderSlides(userA, cardId, [s1, s2])).rejects.toThrow(/cambió/);
    await expect(media.reorderSlides(userA, cardId, [s1, s1, s2])).rejects.toThrow(/cambió/);
  });

  it("respeta el tope de imágenes de la red", async () => {
    const cardId = await createCard(TEXT, "draft", "x");
    for (let i = 0; i < 3; i++) await media.addSlide(userA, cardId, {});
    await expect(media.addSlide(userA, cardId, {})).rejects.toThrow(/hasta 4 imágenes/);
  });

  it("cambia el prompt de un slide", async () => {
    const cardId = await createCard(VISUAL);
    const dto = await media.addSlide(userA, cardId, {});
    const id = dto.content.archetype === "visual_first" ? dto.content.slides![1]!.id : "";
    await media.updateSlide(userA, cardId, id, "Nuevo prompt");
    expect((await slidesOfCard(cardId)).slides![1]!.imagePrompt).toBe("Nuevo prompt");
    await expect(media.updateSlide(userA, cardId, randomUUID(), "x")).rejects.toThrow(/ya no está/);
  });

  it("quitar hasta dejar uno regresa a imagen suelta, con el prompt y la imagen del que quedó", async () => {
    const cardId = await createCard({ ...VISUAL, imagePrompt: "Portada" });
    const dto = await media.addSlide(userA, cardId, { imagePrompt: "Segundo" });
    const second = dto.content.archetype === "visual_first" ? dto.content.slides![1]! : null;
    const a2 = (await media.attachUpload(userA, cardId, PNG, undefined, second!.id)).content
      .assetIds[0]!;

    await media.deleteSlide(userA, cardId, FIRST_SLIDE_ID);
    const after = await slidesOfCard(cardId);
    expect(after.slides).toBeUndefined();
    expect(after.imagePrompt).toBe("Segundo");
    expect(after.assetIds).toEqual([a2]);
    // Una imagen suelta no es carrusel: no hay slide que quitar.
    await expect(media.deleteSlide(userA, cardId, FIRST_SLIDE_ID)).rejects.toThrow(
      /no es un carrusel/,
    );
  });

  it("no deja quitar un slide que se está generando", async () => {
    const cardId = await createCard(VISUAL);
    const dto = await media.addSlide(userA, cardId, {});
    const id = dto.content.archetype === "visual_first" ? dto.content.slides![1]!.id : "";
    const job: CardImageJob = {
      id: randomUUID(),
      status: "generating",
      kind: "generate",
      aspectRatio: "4:5",
      slideIds: [id],
      assetIds: [],
      startedAt: new Date().toISOString(),
    };
    await dbService.runWithTenant(userA, (tx) =>
      tx.update(publicationCards).set({ imageJob: job }).where(eq(publicationCards.id, cardId)),
    );
    await expect(media.deleteSlide(userA, cardId, id)).rejects.toThrow(/generándose/);
    // Tampoco otro: quitar la portada devolvería la card a imagen suelta y el
    // slide que genera perdería su lugar.
    await expect(media.deleteSlide(userA, cardId, FIRST_SLIDE_ID)).rejects.toThrow(/generándose/);
    // Agregar sí: no cambia el id de ningún slide.
    await expect(media.addSlide(userA, cardId, {})).resolves.toBeDefined();
  });

  // ── 2026-12-24: «Publicar con las que hay» ─────────────────────────

  /** Un carrusel con imagen solo en los lugares marcados. Las imágenes no hacen falta de verdad. */
  function carousel(...filled: boolean[]): CardContent {
    return withSlides(
      { ...VISUAL, imagePrompt: "Slide 1" },
      filled.map((has, i) => ({
        id: randomUUID(),
        imagePrompt: `Slide ${String(i + 1)}`,
        ...(has ? { assetId: randomUUID() } : {}),
      })),
    );
  }
  const emptyIds = (content: CardContent) =>
    slidesOf(content)
      .filter((s) => !s.assetId)
      .map((s) => s.id);

  const drop = async (userId: string, cardId: string, slideIds: string[]) =>
    (await media.dropEmptySlides(userId, [{ cardId, slideIds }]))[0]!;

  it("quita de una vez los slides sin imagen y deja los demás en su orden", async () => {
    const content = carousel(true, false, true, false);
    const cardId = await createCard(content);
    const dto = await drop(userA, cardId, emptyIds(content));
    const [a, , c] = slidesOf(content);
    expect(slidesOf(dto.content)).toEqual([a, c]);
    expect(dto.content.assetIds).toEqual([a!.assetId, c!.assetId]);
  });

  it("con una sola imagen deja de ser carrusel, y sin ninguna queda solo el texto", async () => {
    const one = carousel(false, true, false);
    const oneId = await createCard(one);
    const single = (await drop(userA, oneId, emptyIds(one))).content;
    expect(single).not.toHaveProperty("slides");
    expect(single).toMatchObject({ imagePrompt: "Slide 2", assetIds: [slidesOf(one)[1]!.assetId] });

    const none = carousel(false, false, false);
    const noneId = await createCard(none, "draft", "facebook");
    const text = (await drop(userA, noneId, emptyIds(none))).content;
    expect(text).not.toHaveProperty("slides");
    expect(text).toMatchObject({ imagePrompt: "Slide 1", assetIds: [] });
  });

  it("si los vacíos ya no son los que vio el creator, no quita ninguno (409)", async () => {
    const content = carousel(true, false, false);
    const cardId = await createCard(content);
    const [second, third] = emptyIds(content);
    // Otra pestaña ya llenó uno, o el diálogo no alcanzó a ver otro.
    await expect(drop(userA, cardId, [second!])).rejects.toThrow(/cambió/);
    await expect(drop(userA, cardId, [second!, third!, slidesOf(content)[0]!.id])).rejects.toThrow(
      /cambió/,
    );
    expect((await slidesOfCard(cardId)).slides).toHaveLength(3);
    // El segundo clic llega con lo ya quitado: tampoco toca nada.
    await drop(userA, cardId, [second!, third!]);
    await expect(drop(userA, cardId, [second!, third!])).rejects.toThrow(/cambió/);
  });

  it("un lote quita los de todas, o los de ninguna si una cambió", async () => {
    const [ig, fb] = [carousel(true, false, true), carousel(true, true, false)];
    const igId = await createCard(ig);
    const fbId = await createCard(fb, "draft", "facebook");
    const slidesLeft = async () =>
      Promise.all([igId, fbId].map(async (id) => (await slidesOfCard(id)).slides?.length));
    await expect(
      media.dropEmptySlides(userA, [
        { cardId: igId, slideIds: emptyIds(ig) },
        { cardId: fbId, slideIds: emptyIds(ig) },
      ]),
    ).rejects.toThrow(/carrusel de Facebook cambió/);
    expect(await slidesLeft()).toEqual([3, 3]);
    await media.dropEmptySlides(userA, [
      { cardId: igId, slideIds: emptyIds(ig) },
      { cardId: fbId, slideIds: emptyIds(fb) },
    ]);
    expect(await slidesLeft()).toEqual([2, 2]);
  });

  it("no quita slides de una card que genera, programada o ajena", async () => {
    const content = carousel(true, false);
    const cardId = await createCard(content);
    await expect(drop(userB, cardId, emptyIds(content))).rejects.toThrow(/No encontramos/);
    const job: CardImageJob = {
      id: randomUUID(),
      status: "generating",
      kind: "generate",
      aspectRatio: "4:5",
      slideIds: emptyIds(content),
      assetIds: [],
      startedAt: new Date().toISOString(),
    };
    await dbService.runWithTenant(userA, (tx) =>
      tx.update(publicationCards).set({ imageJob: job }).where(eq(publicationCards.id, cardId)),
    );
    await expect(drop(userA, cardId, emptyIds(content))).rejects.toThrow(/generándose/);
    const scheduled = await createCard(content, "scheduled");
    await expect(drop(userA, scheduled, emptyIds(content))).rejects.toThrow(/programada/);
  });

  it("el recorte del carrusel copia al centro lo que no está en la proporción y deja lo que sí", async () => {
    const cardId = await createCard(VISUAL);
    const dto = await media.addSlide(userA, cardId, {});
    const second = dto.content.archetype === "visual_first" ? dto.content.slides![1]! : null;
    const meta = async (id: string) =>
      dbService.runWithTenant(userA, async (tx) => {
        const [row] = await tx.select().from(assets).where(eq(assets.id, id));
        return row!.metadata as { width: number; height: number; croppedFrom?: string };
      });
    // Portada 40×50 (ya es 4:5, se coloca tal cual) y segundo 60×60, que al
    // subirse a un carrusel 4:5 se coloca recortado.
    const cover = (await media.attachUpload(userA, cardId, PNG)).content.assetIds[0]!;
    const placed = (
      await media.attachUpload(userA, cardId, solidPng(60, 60, [5, 5, 5]), undefined, second!.id)
    ).content.assetIds[1]!;
    expect(await meta(placed)).toMatchObject({ width: 48, height: 60 });

    // A 1:1: la portada se recorta (copia 40×40) y el segundo vuelve a su original cuadrada.
    const cropped = await media.setSlidesAspect(userA, cardId, "1:1");
    expect(cropped.content).toMatchObject({ slidesAspect: "1:1" });
    const [first, other] = cropped.content.assetIds;
    expect(first).not.toBe(cover);
    expect(await meta(first!)).toMatchObject({ width: 40, height: 40, croppedFrom: cover });
    expect(await meta(other!)).toMatchObject({ width: 60, height: 60 });
    // Las de antes siguen en las versiones.
    const versions = (await media.versions(userA, cardId)).map((v) => v.assetId);
    expect(versions).toEqual(expect.arrayContaining([cover, placed]));

    await expect(media.setSlidesAspect(userA, cardId, "16:9")).rejects.toThrow(/no se usa/);
    const single = await createCard(VISUAL);
    await expect(media.setSlidesAspect(userA, single, "1:1")).rejects.toThrow(/no es un carrusel/);
  });

  it("cada versión dice quién la dibujó; un recorte, quien hizo su original, y una subida, nadie", async () => {
    const cardId = await createCard(VISUAL);
    const dibujada = (await media.attachUpload(userA, cardId, solidPng(60, 60, [5, 5, 5]))).content
      .assetIds[0]!;
    await dbService.runWithTenant(userA, (tx) =>
      tx.insert(imageGenerations).values({
        userId: userA,
        cardId,
        batchId: randomUUID(),
        kind: "generate",
        providerSlot: "openai:gpt-image-2.6-sunburst",
        provider: "google",
        model: "gemini-nano-banana-3",
        prompt: "Una taza",
        origin: "card",
        aspectRatio: "1:1",
        slideId: FIRST_SLIDE_ID,
        status: "succeeded",
        assetId: dibujada,
        settledAt: new Date(),
      }),
    );
    await media.addSlide(userA, cardId, {});
    const recorte = (await media.setSlidesAspect(userA, cardId, "4:5")).content.assetIds[0]!;
    expect(recorte).not.toBe(dibujada);
    const subida = (await media.attachUpload(userA, cardId, solidPng(20, 20, [1, 2, 3]))).content
      .assetIds[0]!;

    const autores = new Map(
      (await media.versions(userA, cardId)).map(({ assetId, drawnBy, insteadOf }) => [
        assetId,
        { drawnBy, insteadOf },
      ]),
    );
    const respaldo = { drawnBy: "Nano Banana 3", insteadOf: "Sunburst" };
    expect(autores.get(dibujada)).toEqual(respaldo);
    expect(autores.get(recorte)).toEqual(respaldo);
    expect(autores.get(subida)).toEqual({ drawnBy: null, insteadOf: null });

    // Traída a otro carrusel, entra solo su recorte: el original no está en el
    // historial de esa card, y aun así dice quién la hizo.
    const otra = await createCard(VISUAL);
    const dto = await media.addSlide(userA, otra, {});
    const slides = dto.content.archetype === "visual_first" ? dto.content.slides! : [];
    const puesta = await media.useFromLibrary(userA, otra, dibujada, slides[1]!.id);
    const traida = (await media.versions(userA, otra)).find(
      ({ assetId }) => assetId === puesta.content.assetIds[0],
    )!;
    expect(traida).toMatchObject({ croppedFrom: dibujada, ...respaldo });
  });

  it("cada imagen queda anotada con su slide: subir, recortar y reordenar no mezclan historiales", async () => {
    const cardId = await createCard(VISUAL);
    // Imagen suelta: su slide es FIRST_SLIDE_ID, el que conserva al volverse carrusel.
    const cover = (await media.attachUpload(userA, cardId, PNG)).content.assetIds[0]!;
    const dto = await media.addSlide(userA, cardId, {});
    const s2 = dto.content.archetype === "visual_first" ? dto.content.slides![1]!.id : "";
    // 60×60 a un carrusel 4:5: se guardan la original y su recorte, las dos del slide 2.
    const placed = (
      await media.attachUpload(userA, cardId, solidPng(60, 60, [5, 5, 5]), undefined, s2)
    ).content.assetIds[1]!;
    // Recortar a 1:1 copia la portada: la copia es versión de la portada.
    const coverCrop = (await media.setSlidesAspect(userA, cardId, "1:1")).content.assetIds[0]!;
    // Reordenar no cambia de quién es cada versión.
    await media.reorderSlides(userA, cardId, [s2, FIRST_SLIDE_ID]);

    const bySlide = new Map<string | null, string[]>();
    for (const v of await media.versions(userA, cardId)) {
      bySlide.set(v.slideId, [...(bySlide.get(v.slideId) ?? []), v.assetId]);
    }
    expect(bySlide.get(FIRST_SLIDE_ID)).toEqual([cover, coverCrop]);
    expect(bySlide.get(s2)).toHaveLength(2);
    expect(bySlide.get(s2)).toContain(placed);
    expect(bySlide.has(null)).toBe(false);
  });

  it("el recorte es versión del slide donde está la imagen, no del que la generó", async () => {
    const cardId = await createCard(VISUAL);
    const dto = await media.addSlide(userA, cardId, {});
    const s2 = dto.content.archetype === "visual_first" ? dto.content.slides![1]!.id : "";
    // Una imagen del slide 2 que se pasa a la portada (se podía antes de F10.6.1)…
    const fromS2 = (
      await media.attachUpload(userA, cardId, solidPng(40, 50, [1, 2, 3]), undefined, s2)
    ).content.assetIds.at(-1)!;
    await media.selectImage(userA, cardId, fromS2, FIRST_SLIDE_ID);
    // …y el slide 2 cambia a otra: la imagen generada para él solo queda en la portada.
    await media.attachUpload(userA, cardId, solidPng(40, 50, [7, 7, 7]), undefined, s2);
    const cropped = await media.setSlidesAspect(userA, cardId, "1:1");
    const coverCrop = cropped.content.assetIds[0]!;
    expect(coverCrop).not.toBe(fromS2);
    const v = (await media.versions(userA, cardId)).find((x) => x.assetId === coverCrop);
    expect(v?.slideId).toBe(FIRST_SLIDE_ID);
  });

  it("recortar parte siempre de la original: 4:5 → 1:1 → 4:5 no corta dos veces", async () => {
    const cardId = await createCard(VISUAL);
    await media.addSlide(userA, cardId, {});
    // Una imagen suelta del carrusel, subida a la portada: 60×60 se coloca
    // recortada a 4:5 (la proporción del carrusel) y la original se guarda.
    const up = await media.attachUpload(userA, cardId, solidPng(60, 60, [7, 7, 7]));
    const placed = up.content.assetIds[0]!;
    const meta = async (id: string) =>
      dbService.runWithTenant(userA, async (tx) => {
        const [row] = await tx.select().from(assets).where(eq(assets.id, id));
        return row!.metadata as { width: number; height: number; croppedFrom?: string };
      });
    const first = await meta(placed);
    expect(first).toMatchObject({ width: 48, height: 60 });
    const original = first.croppedFrom!;
    expect(await meta(original)).toMatchObject({ width: 60, height: 60 });

    // A 1:1 regresa la original (ya es cuadrada), sin copia nueva.
    const square = await media.setSlidesAspect(userA, cardId, "1:1");
    expect(square.content.assetIds[0]).toBe(original);
    // Y de vuelta a 4:5 se recorta de la original: 48×60, no 48×48.
    const back = await media.setSlidesAspect(userA, cardId, "4:5");
    expect(await meta(back.content.assetIds[0]!)).toMatchObject({ width: 48, height: 60 });
    // Elegir otra vez la misma no hace copias.
    const again = await media.setSlidesAspect(userA, cardId, "4:5");
    expect(again.content.assetIds[0]).toBe(back.content.assetIds[0]);
  });

  it("al volverse carrusel, la proporción sale de la imagen que ya tenía", async () => {
    const cardId = await createCard(VISUAL);
    await media.attachUpload(userA, cardId, solidPng(60, 60, [8, 8, 8]));
    const dto = await media.addSlide(userA, cardId, {});
    expect(dto.content).toMatchObject({ slidesAspect: "1:1" });
  });

  it("subir o elegir a un slide que no existe es 404, no un 200 vacío", async () => {
    const cardId = await createCard(VISUAL);
    await expect(media.attachUpload(userA, cardId, PNG, undefined, randomUUID())).rejects.toThrow(
      /ya no está/,
    );
    const up = await media.attachUpload(userA, cardId, PNG);
    await expect(
      media.selectImage(userA, cardId, up.content.assetIds[0]!, randomUUID()),
    ).rejects.toThrow(/ya no está/);
    // La imagen suelta sí tiene su slide implícito.
    await expect(
      media.selectImage(userA, cardId, up.content.assetIds[0]!, FIRST_SLIDE_ID),
    ).resolves.toBeDefined();
  });

  it("los slides de otro usuario no existen para él, y una card programada no cambia", async () => {
    const cardId = await createCard(VISUAL);
    await expect(media.addSlide(userB, cardId, {})).rejects.toThrow(/No encontramos/);
    const scheduled = await createCard(VISUAL, "scheduled");
    await expect(media.addSlide(userA, scheduled, {})).rejects.toThrow(/programada/);
  });

  // ── F10.9: "Usar una que adjuntaste" ──────────────────────────────

  /** Sube una imagen al chat y, si `sent`, la deja enviada en un mensaje. */
  async function attachToChat(chatId: string, sent = true): Promise<string> {
    const dto = await attachmentsService.upload({
      userId: userA,
      chatId,
      data: PNG,
      filename: "del chat.png",
    });
    if (sent) {
      await dbService.runWithTenant(userA, async (tx) => {
        const messageId = randomUUID();
        await tx
          .insert(messages)
          .values({ id: messageId, chatId, userId: userA, role: "user", parts: [] });
        await tx
          .update(messageAttachments)
          .set({ messageId })
          .where(eq(messageAttachments.id, dto.id));
      });
    }
    return dto.id;
  }

  it("una imagen enviada en el chat se copia a assets y queda como la de la card", async () => {
    const cardId = await createCard(VISUAL);
    const attachmentId = await attachToChat(chatA);

    const dto = await media.attachFromAttachment(userA, cardId, attachmentId);

    const assetId = dto.content.assetIds[0]!;
    expect(assetId).not.toBe(attachmentId);
    const row = await dbService.runWithTenant(userA, async (tx) => {
      const [found] = await tx.select().from(assets).where(eq(assets.id, assetId));
      return found;
    });
    expect(row).toMatchObject({
      cardId,
      source: "uploaded",
      metadata: { originalName: "del chat.png", fromAttachmentId: attachmentId },
    });
    // Es una copia: el adjunto sigue en el chat.
    await expect(attachmentsService.sentImagesOfChat(userA, chatA)).resolves.toContainEqual(
      expect.objectContaining({ id: attachmentId }),
    );
  });

  it("el selector lista solo las imágenes enviadas del chat, la más nueva primero", async () => {
    const chatId = await dbService.runWithTenant(userA, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId: userA }).returning({ id: chats.id });
      return chat!.id;
    });
    const vieja = await attachToChat(chatId);
    const nueva = await attachToChat(chatId);
    await attachToChat(chatId, false); // en el composer: todavía no es del chat
    await attachmentsService.upload({
      userId: userA,
      chatId,
      data: new TextEncoder().encode("texto"),
      filename: "n.txt",
    });

    const list = await attachmentsService.sentImagesOfChat(userA, chatId);
    expect(list.map((a) => a.id)).toEqual([nueva, vieja]);
    await expect(attachmentsService.sentImagesOfChat(userB, chatId)).resolves.toEqual([]);
  });

  it("una imagen cuyos bytes ya no están es 404, no un 500", async () => {
    const cardId = await createCard(VISUAL);
    const attachmentId = await attachToChat(chatA);
    const key = await dbService.runWithTenant(userA, async (tx) => {
      const [row] = await tx
        .select({ key: messageAttachments.storageKey })
        .from(messageAttachments)
        .where(eq(messageAttachments.id, attachmentId));
      return row!.key;
    });
    await rm(path.join(storageDir, key));
    await expect(media.attachFromAttachment(userA, cardId, attachmentId)).rejects.toThrow(
      /ya no está en este chat/,
    );
  });

  // ── La imagen de la que toma el estilo (2026-12-24) ──

  const referenceOf = async (cardId: string) => {
    const row = await dbService.runWithTenant(userA, async (tx) => {
      const [found] = await tx
        .select({ content: publicationCards.content })
        .from(publicationCards)
        .where(eq(publicationCards.id, cardId));
      return found!;
    });
    return (row.content as { styleReference?: unknown }).styleReference;
  };

  it("se pone, se cambia y se quita, sin tocar la imagen de la card", async () => {
    const cardId = await createCard(TEXT);
    const attachmentId = await attachToChat(chatA);
    const puesta = await media.attachUpload(userA, cardId, PNG);
    const assetId = puesta.content.assetIds[0]!;

    const con = await media.setStyleReference(userA, cardId, { attachmentId });
    expect(con.content).toMatchObject({ assetIds: [assetId], styleReference: { attachmentId } });
    expect(con.styleReferenceState).toEqual({ available: true, assetIds: [] });

    const otra = await media.setStyleReference(userA, cardId, { assetId });
    expect(otra.content).toMatchObject({ assetIds: [assetId], styleReference: { assetId } });
    expect(otra.styleReferenceState).toEqual({ available: true, assetIds: [] });

    const sin = await media.setStyleReference(userA, cardId, null);
    expect(sin.content).not.toHaveProperty("styleReference");
    expect(sin.content.assetIds).toEqual([assetId]);
    expect(sin.styleReferenceState).toBeNull();
  });

  it("si se borra, la card la conserva y dice que ya no está", async () => {
    const cardId = await createCard(VISUAL);
    const attachmentId = await attachToChat(chatA);
    await media.setStyleReference(userA, cardId, { attachmentId });
    await dbService.runWithTenant(userA, (tx) =>
      tx.delete(messageAttachments).where(eq(messageAttachments.id, attachmentId)),
    );
    // Cualquier lectura de la card lo dice; esta la hace un cambio de imagen.
    const dto = await media.attachUpload(userA, cardId, PNG);
    expect(dto.content).toMatchObject({ styleReference: { attachmentId } });
    expect(dto.styleReferenceState).toEqual({ available: false, assetIds: [] });
    // Y quitarla sí se puede.
    expect((await media.setStyleReference(userA, cardId, null)).styleReferenceState).toBeNull();
  });

  it("no acepta un adjunto sin enviar, de otro chat o ajeno, ni una imagen que no existe", async () => {
    const cardId = await createCard(VISUAL);
    const buena = await attachToChat(chatA);
    await media.setStyleReference(userA, cardId, { attachmentId: buena });
    const otroChat = await dbService.runWithTenant(userA, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId: userA }).returning({ id: chats.id });
      return chat!.id;
    });
    for (const attachmentId of [
      await attachToChat(chatA, false),
      await attachToChat(otroChat),
      randomUUID(),
    ]) {
      await expect(media.setStyleReference(userA, cardId, { attachmentId })).rejects.toThrow(
        /ya no está en este chat/,
      );
    }
    await expect(
      media.setStyleReference(userA, cardId, { assetId: randomUUID() }),
    ).rejects.toMatchObject({ status: 404 });
    // El rechazo deshizo la escritura: sigue la que tenía.
    expect(await referenceOf(cardId)).toEqual({ attachmentId: buena });
    await expect(
      media.setStyleReference(userB, cardId, { attachmentId: buena }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("una card programada no cambia de referencia, y un guion de video no la lleva", async () => {
    const attachmentId = await attachToChat(chatA);
    const scheduled = await createCard(VISUAL, "scheduled");
    await expect(media.setStyleReference(userA, scheduled, { attachmentId })).rejects.toThrow(
      /programada/,
    );
    const video = await createCard(VIDEO);
    await expect(media.setStyleReference(userA, video, { attachmentId })).rejects.toThrow(
      /guion de video/,
    );
    expect(await referenceOf(scheduled)).toBeUndefined();
  });

  it("una card programada no cambia de imagen desde el chat", async () => {
    const scheduled = await createCard(VISUAL, "scheduled");
    const attachmentId = await attachToChat(chatA);
    await expect(media.attachFromAttachment(userA, scheduled, attachmentId)).rejects.toThrow(
      /programada/,
    );
  });

  it("no usa una imagen sin enviar, de otro chat o ajena", async () => {
    const cardId = await createCard(VISUAL);
    const sinEnviar = await attachToChat(chatA, false);
    await expect(media.attachFromAttachment(userA, cardId, sinEnviar)).rejects.toThrow(
      /ya no está en este chat/,
    );

    const otroChat = await dbService.runWithTenant(userA, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId: userA }).returning({ id: chats.id });
      return chat!.id;
    });
    const deOtroChat = await attachToChat(otroChat);
    await expect(media.attachFromAttachment(userA, cardId, deOtroChat)).rejects.toThrow(
      /ya no está en este chat/,
    );

    const propia = await attachToChat(chatA);
    await expect(media.attachFromAttachment(userB, cardId, propia)).rejects.toThrow(
      /No encontramos/,
    );

    // Una imagen de otro usuario no existe para él, ni con su id.
    const chatB = await dbService.runWithTenant(userB, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId: userB }).returning({ id: chats.id });
      return chat!.id;
    });
    const ajena = await attachmentsService.upload({
      userId: userB,
      chatId: chatB,
      data: PNG,
      filename: "ajena.png",
    });
    await expect(media.attachFromAttachment(userA, cardId, ajena.id)).rejects.toThrow(
      /ya no está en este chat/,
    );
  });
});

describe("readRawBody", () => {
  const req = (chunks: Buffer[], headers: Record<string, string> = {}) =>
    Object.assign(Readable.from(chunks), { headers }) as unknown as Request;

  it("junta el body completo", async () => {
    const body = await readRawBody(req([Buffer.from("ab"), Buffer.from("cd")]), 10);
    expect(Buffer.from(body).toString()).toBe("abcd");
  });

  it("corta antes de leer si el Content-Length ya se pasa, con el mensaje para el usuario", async () => {
    await expect(
      readRawBody(req([], { "content-length": String(14 * 1024 * 1024) }), 10 * 1024 * 1024),
    ).rejects.toMatchObject({
      response: {
        code: "file_too_large",
        message:
          "El límite es 10 MB. Tu archivo pesa 14 MB. Prueba comprimirlo o sube uno más pequeño.",
      },
    });
  });

  it("corta en cuanto se pasa aunque el Content-Length mienta", async () => {
    await expect(
      readRawBody(req([Buffer.alloc(6), Buffer.alloc(6)], { "content-length": "3" }), 10),
    ).rejects.toMatchObject({ status: 413 });
  });
});

describe("LocalAssetStorage", () => {
  it("no escribe fuera de su carpeta", async () => {
    const storage = new LocalAssetStorage(path.join(tmpdir(), "presencia-no-escape"));
    await expect(storage.put("../fuera.png", PNG)).rejects.toThrow(/Llave de asset inválida/);
  });
});
