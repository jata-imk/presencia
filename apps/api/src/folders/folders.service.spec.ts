import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { brandVoices, chats, folders, publicationCards, users } from "../db/schema.js";
import type { BrandVoiceService as BrandVoiceServiceType } from "../brand-voice/brand-voice.service.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { FoldersService as FoldersServiceType } from "./folders.service.js";

// La voz propia de una carpeta (F12.7) contra Postgres real: lo que se prueba
// es que haya una sola, que nazca con el estilo y sin los datos del creator, y
// que no quede ninguna suelta.

let dbService: DbServiceType;
let service: FoldersServiceType;
let voices: BrandVoiceServiceType;
const usuarios: string[] = [];
let userId: string;
let folderId: string;

async function crearUsuario(): Promise<string> {
  const [user] = await dbService.db
    .insert(users)
    .values({ name: "Carpetas", email: `carpetas-${randomUUID()}@test.local`, emailVerified: true })
    .returning({ id: users.id });
  usuarios.push(user!.id);
  return user!.id;
}

const todas = (id = userId) => dbService.runWithTenant(id, (tx) => tx.select().from(brandVoices));

describe("FoldersService — voz propia", { timeout: 20_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { BrandVoiceRepository } = await import("../brand-voice/brand-voice.repository.js");
    const { BrandVoiceService } = await import("../brand-voice/brand-voice.service.js");
    const { FoldersRepository } = await import("./folders.repository.js");
    const { FoldersService } = await import("./folders.service.js");
    dbService = new DbService();
    voices = new BrandVoiceService(dbService, new BrandVoiceRepository());
    service = new FoldersService(
      dbService,
      new FoldersRepository(),
      voices,
      // Sus archivos se prueban en folder-files.service.spec.ts.
      { documentKeys: () => Promise.resolve([]), deleteObjects: () => Promise.resolve() } as never,
    );
  }, 30_000);

  beforeEach(async () => {
    userId = await crearUsuario();
    await dbService.runWithTenant(userId, (tx) =>
      tx.insert(brandVoices).values({
        userId,
        name: "Mi voz",
        isDefault: true,
        marketRegion: "Yucatán",
        niche: ["marketing"],
        audience: "dueños de negocio",
        register: "informal",
        formality: 35,
        allowedExpressions: ["qué padre"],
        bannedExpressions: ["naco"],
        useAnglicisms: false,
        keyTopics: ["agencia"],
        preferredCtas: ["Escríbeme"],
        referenceExamples: [{ text: "Un post mío" }],
        styleNotes: ["Frases cortas"],
        businessFacts: "WhatsApp 999 000 0000",
        imageStyle: "ilus",
        trendPrompt: "agencias",
        modo: "crecer",
        extras: { goals: ["Vender más"] },
        lastVoiceExample: { text: "x", generatedAt: "2026-01-01T00:00:00.000Z" },
        voiceProposalDecisions: { emojis: { decision: "descartada", at: "2026-01-01" } },
      }),
    );
    folderId = (await service.createFolder(userId, "Café La Ceiba", "☕")).id;
  });

  afterAll(async () => {
    if (usuarios.length > 0) await dbService.db.delete(users).where(inArray(users.id, usuarios));
    await dbService.onModuleDestroy();
  }, 30_000);

  it("nace con el estilo del creator y sin lo que es suyo", async () => {
    const carpeta = await service.createVoice(userId, folderId);
    const propia = (await todas()).find((v) => v.id === carpeta.brandVoiceId);
    expect(propia).toMatchObject({
      name: "Café La Ceiba",
      isDefault: false,
      marketRegion: "Yucatán",
      niche: ["marketing"],
      register: "informal",
      formality: 35,
      allowedExpressions: ["qué padre"],
      bannedExpressions: ["naco"],
      useAnglicisms: false,
      preferredCtas: ["Escríbeme"],
      styleNotes: ["Frases cortas"],
      imageStyle: "ilus",
      // Nada de esto es del cliente.
      audience: null,
      keyTopics: [],
      referenceExamples: [],
      businessFacts: null,
      lastVoiceExample: null,
      voiceProposalDecisions: {},
      trendPrompt: null,
      modo: null,
      extras: {},
    });
  });

  it("dos clics a la vez dejan una sola voz", async () => {
    const [a, b] = await Promise.all([
      service.createVoice(userId, folderId),
      service.createVoice(userId, folderId),
    ]);
    expect(a.brandVoiceId).toBe(b.brandVoiceId);
    expect(await todas()).toHaveLength(2);
  });

  it("editar la de la carpeta no toca la default, y una borrada da 404", async () => {
    const { brandVoiceId } = await service.createVoice(userId, folderId);
    await voices.update(userId, brandVoiceId, { styleNotes: ["Cuenta historias"] });
    expect((await voices.get(userId, null)).styleNotes).toEqual(["Frases cortas"]);
    expect((await voices.get(userId, brandVoiceId)).styleNotes).toEqual(["Cuenta historias"]);

    expect((await service.removeVoice(userId, folderId)).brandVoiceId).toBeNull();
    // Un autoguardado que llega tarde no escribe en la Voz de marca.
    await expect(voices.update(userId, brandVoiceId, { styleNotes: ["Tarde"] })).rejects.toThrow(
      "Esa voz ya no existe",
    );
    expect((await voices.get(userId, null)).styleNotes).toEqual(["Frases cortas"]);
    expect(await todas()).toHaveLength(1);
    // Quitarla otra vez no hace nada.
    expect((await service.removeVoice(userId, folderId)).brandVoiceId).toBeNull();
  });

  it("eliminar la carpeta borra su voz y suelta sus chats", async () => {
    await service.createVoice(userId, folderId);
    await dbService.runWithTenant(userId, (tx) => tx.insert(chats).values({ userId, folderId }));
    await service.deleteFolder(userId, folderId);
    expect((await todas()).map((v) => v.isDefault)).toEqual([true]);
    const sueltos = await dbService.runWithTenant(userId, (tx) => tx.select().from(chats));
    expect(sueltos).toMatchObject([{ folderId: null }]);
  });

  it("una card anota la voz con la que nació, y la conserva al quitarla", async () => {
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const cards = new CardsRepository();
    const chatId = await dbService.runWithTenant(userId, async (tx) => {
      const [chat] = await tx
        .insert(chats)
        .values({ userId, folderId })
        .returning({ id: chats.id });
      return chat!.id;
    });
    const crearCard = () =>
      dbService.runWithTenant(userId, (tx) =>
        cards.insertCard(tx, {
          userId,
          chatId,
          network: "linkedin",
          content: { archetype: "text_first", body: "Ya hay frappé", hashtags: [], assetIds: [] },
        }),
      );
    expect((await crearCard()).folderVoiceId).toBeNull();
    const { brandVoiceId } = await service.createVoice(userId, folderId);
    const conVoz = await crearCard();
    expect(conVoz.folderVoiceId).toBe(brandVoiceId);
    await service.removeVoice(userId, folderId);
    const [despues] = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(publicationCards).where(eq(publicationCards.id, conVoz.id)),
    );
    expect(despues?.folderVoiceId).toBe(brandVoiceId);
  });

  it("otro tenant no ve ni la carpeta ni su voz", async () => {
    const { brandVoiceId } = await service.createVoice(userId, folderId);
    const intruso = await crearUsuario();
    await expect(service.createVoice(intruso, folderId)).rejects.toThrow("Esa carpeta no existe");
    await expect(service.removeVoice(intruso, folderId)).rejects.toThrow("Esa carpeta no existe");
    await expect(voices.get(intruso, brandVoiceId)).rejects.toThrow("Esa voz ya no existe");
    const [carpeta] = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(folders).where(eq(folders.id, folderId)),
    );
    expect(carpeta?.brandVoiceId).toBe(brandVoiceId);
  });
});
