import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import {
  FIRST_SLIDE_ID,
  IMAGE_JOB_STALE_MS,
  IMAGE_STYLE_IDS,
  imageStyleDef,
  CREATE_IMAGE_TOOL_NAME,
  STYLE_REFERENCE_GONE,
  type CardContent,
  type CardImageJob,
  type ImageReference,
  type ImageStyle,
  type StyleReference,
} from "@presencia/shared";
import { LocalAssetStorage } from "../assets/asset-storage.js";
import {
  aiUsageEvents,
  assets,
  brandVoices,
  chats,
  creditLedger,
  folders,
  imageGenerations,
  messageAttachments,
  messages,
  publicationCards,
  users,
} from "../db/schema.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { BossService } from "../jobs/boss.service.js";
import {
  FAKE_BLOCK_MARKER,
  FAKE_FALLBACK_MARKER,
  FakeImageProvider,
  solidPng,
} from "./fake-image.provider.js";
import { fitToAspect, nearestAspect, shrinkReference } from "./image-fit.js";
import {
  composeEditPrompt,
  composeImagePrompt,
  composeInspiredPrompt,
  composeStyleConvertPrompt,
  EDIT_NO_NEW_FRAME,
  FULL_BLEED,
  ONLY_REQUESTED_TEXT,
  STYLE_LEAD,
  SUBJECT_SAFE,
  withStyleReferences,
} from "./image-prompt.js";
import { describeGenerators } from "./image-models.js";
import { toLibraryGeneration } from "./library-generation.js";
import type { ImageProvider, ImageRequest, ImageResult } from "./image-provider.js";
import type {
  ImageGenerationJob,
  ImageGenerationService as ServiceType,
} from "./image-generation.service.js";

/** El tope del servicio; se lee en `beforeAll`, que es donde se importa (env). */
let MAX_CHAT_IN_FLIGHT: number;

// Generar la imagen de una card (F10 PR3) contra Postgres real y el generador
// de mentira. Lo que se prueba es el contrato de dinero y de estado: se cobra
// por imagen entregada y nada más, el doble click no duplica, y la card
// termina diciendo cómo terminó.

let dbService: DbServiceType;
let storageDir: string;
let storage: LocalAssetStorage;
let userId: string;
let chatId: string;
let enqueue: ReturnType<typeof vi.fn>;
/** Los ids de los generadores de `make`, por posición; en `ids` se pueden dar otros. */
const G1 = "fake:uno";
const G2 = "fake:dos";
let make: (providers: { generators: ImageProvider[]; ids?: string[] }) => ServiceType;

const VISUAL: CardContent = {
  archetype: "visual_first",
  caption: "Café Xtabay abre sus puertas",
  hashtags: [],
  imagePrompt: "Taza de café de olla en una mesa de madera",
  assetIds: [],
};

async function createCard(content: CardContent = VISUAL): Promise<string> {
  return dbService.runWithTenant(userId, async (tx) => {
    const [row] = await tx
      .insert(publicationCards)
      .values({ userId, chatId, network: "instagram", archetype: content.archetype, content })
      .returning({ id: publicationCards.id });
    return row!.id;
  });
}

async function card(cardId: string) {
  return dbService.runWithTenant(userId, async (tx) => {
    const [row] = await tx.select().from(publicationCards).where(eq(publicationCards.id, cardId));
    return row!;
  });
}

async function ledgerFor(ids: string[]) {
  if (ids.length === 0) return [];
  return dbService.runWithTenant(userId, (tx) =>
    tx
      .select()
      .from(creditLedger)
      .where(
        and(eq(creditLedger.reason, "image_generation"), inArray(creditLedger.referenceId, ids)),
      ),
  );
}

async function batchRows(batchId: string) {
  return dbService.runWithTenant(userId, (tx) =>
    tx.select().from(imageGenerations).where(eq(imageGenerations.batchId, batchId)),
  );
}

/** Genera la primera vez y truena la segunda: un slide sale y el otro no. */
class HalfFailingProvider extends FakeImageProvider {
  private calls = 0;
  override generate(request: ImageRequest): Promise<ImageResult> {
    this.calls += 1;
    if (this.calls % 2 === 0) return Promise.reject(new Error("proveedor caído"));
    return super.generate(request);
  }
}

const fake = () => ({ generators: [new FakeImageProvider()] });

describe("ImageGenerationService", { timeout: 30_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    const { AssetsService } = await import("../assets/assets.service.js");
    const { CreditsRepository } = await import("../credits/credits.repository.js");
    const { CreditsService } = await import("../credits/credits.service.js");
    const { AiUsageRepository } = await import("../ai/ai-usage.repository.js");
    const { AiUsageService } = await import("../ai/ai-usage.service.js");
    const { BrandVoiceRepository } = await import("../brand-voice/brand-voice.repository.js");
    const { ProfileRepository } = await import("../profile/profile.repository.js");
    const { ImageGenerationsRepository } = await import("./image-generations.repository.js");
    const { AttachmentsRepository } = await import("../attachments/attachments.repository.js");
    const { AttachmentsService } = await import("../attachments/attachments.service.js");
    const imageModule = await import("./image-generation.service.js");
    const { ImageGenerationService } = imageModule;
    MAX_CHAT_IN_FLIGHT = imageModule.MAX_CHAT_IN_FLIGHT;

    storageDir = await mkdtemp(path.join(tmpdir(), "presencia-images-"));
    storage = new LocalAssetStorage(storageDir);
    dbService = new DbService();
    const assetsService = new AssetsService(dbService, new AssetsRepository(), storage);
    const credits = new CreditsService(dbService, new CreditsRepository());
    const aiUsage = new AiUsageService(dbService, new AiUsageRepository());
    enqueue = vi.fn(() => Promise.resolve(true));
    make = ({ generators, ids = [G1, G2] }) =>
      new ImageGenerationService(
        dbService,
        new CardsRepository(),
        new ImageGenerationsRepository(),
        assetsService,
        new AttachmentsService(dbService, new AttachmentsRepository(), storage),
        credits,
        aiUsage,
        new BrandVoiceRepository(),
        new ProfileRepository(dbService),
        { enqueue } as unknown as BossService,
        {
          generators: describeGenerators(ids.slice(0, generators.length)).map((generator, i) => ({
            ...generator,
            provider: generators[i]!,
          })),
        },
      );

    const [user] = await dbService.db
      .insert(users)
      .values({ name: "Imágenes", email: `images-${randomUUID()}@test.local` })
      .returning({ id: users.id });
    userId = user!.id;
    chatId = await dbService.runWithTenant(userId, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
      return chat!.id;
    });
  });

  afterAll(async () => {
    await dbService.db.delete(users).where(eq(users.id, userId));
    await dbService.onModuleDestroy();
    await rm(storageDir, { recursive: true, force: true });
  });

  it("una card borrada mientras su trabajo esperaba liquida sus filas (review del PR 14)", async () => {
    const service = make(fake());
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: "Taza de café de olla",
      aspectRatio: "4:5",
    });
    await dbService.runWithTenant(userId, (tx) =>
      tx.delete(publicationCards).where(eq(publicationCards.id, cardId)),
    );

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    const rows = await batchRows(dto.imageJob!.id);
    expect(
      rows.every((r) => r.status === "failed" && r.errorMessage === "la card ya no existe"),
    ).toBe(true);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(0);
  });

  it("pedir deja la card generando, una fila pendiente y un job en la cola", async () => {
    const service = make(fake());
    const cardId = await createCard();
    enqueue.mockClear();

    const dto = await service.request(userId, cardId, {
      prompt: "Taza de café de olla, más cerca",
      aspectRatio: "4:5",
    });

    expect(dto.imageJob).toMatchObject({ status: "generating", generator: G1, assetIds: [] });
    // El prompt editado queda en la card: es lo que de verdad se generó.
    expect(dto.content).toMatchObject({ imagePrompt: "Taza de café de olla, más cerca" });
    const rows = await batchRows(dto.imageJob!.id);
    // F10.7: una imagen por clic.
    expect(rows).toHaveLength(1);
    expect(rows.every((r) => r.status === "pending" && r.aspectRatio === "4:5")).toBe(true);
    expect(rows[0]!.prompt).toContain("Taza de café de olla, más cerca");
    // Sin estilo elegido ni en la voz: el Fotográfico natural, y el trabajo lo
    // recuerda para "Regenerar".
    expect(rows[0]!.prompt).toContain(imageStyleDef("foto").prompt);
    expect(rows[0]!.prompt).toContain(ONLY_REQUESTED_TEXT);
    // F12: aparte del compuesto, lo que pidió tal cual. Es lo que Biblioteca
    // muestra y busca.
    expect(rows[0]!.description).toBe("Taza de café de olla, más cerca");
    expect(dto.imageJob).toMatchObject({ style: "foto" });
    expect(enqueue).toHaveBeenCalledTimes(1);
    expect(enqueue.mock.calls[0]![1]).toEqual({ userId, cardId, batchId: dto.imageJob!.id });
  });

  it("el doble click no duplica: devuelve la card generando sin encolar otra vez", async () => {
    const service = make(fake());
    const cardId = await createCard();
    enqueue.mockClear();
    const body = {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5" as const,
    };

    const [a, b] = await Promise.all([
      service.request(userId, cardId, body),
      service.request(userId, cardId, body),
    ]);

    expect(a.imageJob?.id).toBe(b.imageJob?.id);
    expect(enqueue).toHaveBeenCalledTimes(1);
    expect(await batchRows(a.imageJob!.id)).toHaveLength(1);
  });

  it("anuncia el cobro de una imagen antes de encolar", async () => {
    const service = make(fake());
    const cardId = await createCard();
    const credits = (service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } })
      .credits;
    const gate = vi.spyOn(credits, "assertQuotaOr402");
    await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    expect(gate).toHaveBeenCalledWith(userId, 700);
    gate.mockRestore();
  });

  it("correr el job guarda la imagen, la cobra una vez y la elige", async () => {
    const service = make(fake());
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    const job: ImageGenerationJob = { userId, cardId, batchId: dto.imageJob!.id };

    await service.run(job);

    const final = await card(cardId);
    const imageJob = final.imageJob as CardImageJob;
    expect(imageJob.status).toBe("done");
    expect(imageJob.assetIds).toHaveLength(1);
    expect((final.content as CardContent).assetIds).toEqual([imageJob.assetIds[0]]);

    const rows = await batchRows(job.batchId);
    expect(rows.every((r) => r.status === "succeeded" && r.assetId)).toBe(true);
    const ledger = await ledgerFor(rows.map((r) => r.id));
    expect(ledger).toHaveLength(1);
    expect(ledger.every((e) => e.delta === -700)).toBe(true);

    const stored = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(assets).where(inArray(assets.id, imageJob.assetIds)),
    );
    expect(stored.every((a) => a.source === "generated" && a.cardId === cardId)).toBe(true);

    const usage = await dbService.runWithTenant(userId, (tx) =>
      tx
        .select()
        .from(aiUsageEvents)
        .where(and(eq(aiUsageEvents.chatId, chatId), eq(aiUsageEvents.taskKind, "image_generate"))),
    );
    expect(usage.filter((u) => u.imagesCount === 1).length).toBeGreaterThanOrEqual(1);

    // Correrlo otra vez (pg-boss lo entregó dos veces) no vuelve a cobrar.
    await service.run(job);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(1);
  });

  it("un bloqueo del proveedor no cobra y la card lo dice", async () => {
    const service = make(fake());
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: `El logo de una marca famosa ${FAKE_BLOCK_MARKER}`,
      aspectRatio: "4:5",
    });
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    const final = await card(cardId);
    expect((final.imageJob as CardImageJob).status).toBe("blocked");
    expect((final.content as CardContent).assetIds).toEqual([]);
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.every((r) => r.status === "blocked")).toBe(true);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(0);
  });

  it("si un slide del lote falla, el otro se entrega y solo ese se cobra", async () => {
    const service = make({ generators: [new HalfFailingProvider()] });
    const cardId = await createCard(CAROUSEL);
    const dto = await service.request(userId, cardId, {
      aspectRatio: "4:5",
      slideIds: [S1, S2],
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    vi.mocked(console.error).mockRestore();

    const final = await card(cardId);
    expect((final.imageJob as CardImageJob).status).toBe("done");
    expect((final.imageJob as CardImageJob).assetIds).toHaveLength(1);
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.map((r) => r.status).sort()).toEqual(["failed", "succeeded"]);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(1);
  });

  it("un job que la card ya reemplazó no dibuja ni cobra", async () => {
    const primary = new FakeImageProvider();
    const service = make({ generators: [primary] });
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    // La cola se atrasó, la card lo dio por muerto y el usuario pidió otro.
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(publicationCards)
        .set({ imageJob: { ...dto.imageJob!, id: randomUUID() } })
        .where(eq(publicationCards.id, cardId)),
    );

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    expect(primary.requests).toHaveLength(0);
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.every((r) => r.status === "failed")).toBe(true);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(0);
  });

  it("un job que arranca ya pasado el corte no dibuja: la card ya lo mostró fallido", async () => {
    const primary = new FakeImageProvider();
    const service = make({ generators: [primary] });
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(publicationCards)
        .set({
          imageJob: {
            ...dto.imageJob!,
            startedAt: new Date(Date.now() - 6 * 60_000).toISOString(),
          },
        })
        .where(eq(publicationCards.id, cardId)),
    );

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    expect(primary.requests).toHaveLength(0);
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.every((r) => r.status === "failed")).toBe(true);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(0);
  });

  it("si el job se vuelve reemplazado mientras dibuja, guarda la imagen pero no la cobra", async () => {
    let cardId = "";
    // Mientras "dibuja", el usuario sube la suya: la card deja de tener
    // este trabajo como el vivo.
    class SupersededWhileDrawing extends FakeImageProvider {
      override async generate(request: ImageRequest): Promise<ImageResult> {
        await dbService.runWithTenant(userId, (tx) =>
          tx
            .update(publicationCards)
            .set({ imageJob: null })
            .where(eq(publicationCards.id, cardId)),
        );
        return super.generate(request);
      }
    }
    const service = make({ generators: [new SupersededWhileDrawing()] });
    cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.every((r) => r.status === "succeeded" && r.assetId)).toBe(true);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(0);
    // Y no pisa lo que la card tenga: el job ya no es el suyo.
    expect(((await card(cardId)).content as CardContent).assetIds).toEqual([]);
  });

  it("guardar el prompt editado no pisa la imagen que llegó después de leer la card", async () => {
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const cardId = await createCard();
    const subida = randomUUID();
    // Otra pestaña eligió una imagen entre la lectura y la escritura.
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(publicationCards)
        .set({ content: { ...VISUAL, assetIds: [subida] } })
        .where(eq(publicationCards.id, cardId)),
    );
    const job: CardImageJob = {
      id: randomUUID(),
      status: "generating",
      kind: "generate",
      aspectRatio: "4:5",
      assetIds: [],
      startedAt: new Date().toISOString(),
    };
    const row = await dbService.runWithTenant(userId, (tx) =>
      new CardsRepository().startImageJob(tx, cardId, job, "Prompt editado"),
    );
    expect(row?.content).toMatchObject({ imagePrompt: "Prompt editado", assetIds: [subida] });
  });

  it("'Probar con otro generador' sin uno configurado es un 400", async () => {
    const service = make(fake());
    const cardId = await createCard();
    await expect(
      service.request(userId, cardId, {
        generator: G2,
        prompt: VISUAL.imagePrompt!,
        aspectRatio: "4:5",
      }),
    ).rejects.toThrow(/Ese generador ya no está disponible/);
  });

  it("usa el generador que se pide, por su id", async () => {
    const segundo = new FakeImageProvider();
    const service = make({ generators: [new FakeImageProvider(), segundo] });
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      generator: G2,
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "1:1",
    });
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    expect(segundo.requests).toHaveLength(1);
    expect((await card(cardId)).imageJob).toMatchObject({ status: "done", generator: G2 });
  });

  // El que eligió en Configuración (2026-12-26). Se limpia al salir: la cuenta
  // es la misma de todos los tests.
  describe("el generador predeterminado", () => {
    const choose = (imageGenerator: string | null) =>
      dbService.db.update(users).set({ imageGenerator }).where(eq(users.id, userId));
    afterEach(() => choose(null));
    /** Una suelta en vuelo ocupa el candado: se cierra para poder pedir la siguiente. */
    const fail = (id: string) =>
      dbService.runWithTenant(userId, (tx) =>
        tx.update(imageGenerations).set({ status: "failed" }).where(eq(imageGenerations.id, id)),
      );

    it("sin elegir va el principal; elegido, va el suyo", async () => {
      const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
      expect(await service.config(userId)).toMatchObject({
        defaultGenerator: G1,
        generatorChosen: false,
      });
      expect(await service.setDefaultGenerator(userId, G2)).toBe(G2);
      expect(await service.config(userId)).toMatchObject({
        defaultGenerator: G2,
        generatorChosen: true,
        retiredGenerator: null,
      });
    });

    it("en la card, generar y ajustar van con él", async () => {
      const uno = new FakeImageProvider();
      const dos = new FakeImageProvider();
      const service = make({ generators: [uno, dos] });
      await choose(G2);
      const cardId = await createCard();
      const generada = await service.request(userId, cardId, {
        prompt: VISUAL.imagePrompt!,
        aspectRatio: "4:5",
      });
      expect(generada.imageJob).toMatchObject({ generator: G2 });
      await service.run({ userId, cardId, batchId: generada.imageJob!.id });
      const ajustada = await service.requestEdit(userId, cardId, { instruction: "Más cálida" });
      await service.run({ userId, cardId, batchId: ajustada.imageJob!.id });
      expect(uno.requests).toHaveLength(0);
      expect(dos.requests).toHaveLength(2);
    });

    it("la suelta también, y pedir otro a propósito le gana", async () => {
      const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
      await choose(G2);
      const suelta = { description: "Una taza de café", aspectRatio: "1:1" as const };
      const sinPedir = await service.requestLoose(userId, suelta);
      expect(sinPedir.generator).toBe(G2);
      await fail(sinPedir.id);
      const pidiendo = await service.requestLoose(userId, { ...suelta, generator: G1 });
      expect(pidiendo.generator).toBe(G1);
      await fail(pidiendo.id);
    });

    it("si responde un respaldo, la imagen dice quién la hizo y se repite el que se pidió", async () => {
      const sunburst = "openai:gpt-image-2.6-sunburst";
      const nano = "google:gemini-nano-banana-3";
      const ids = [sunburst, nano];
      const service = make({
        generators: ids.map(
          (asked, i) => new FakeImageProvider(0, { asked, drew: ids[(i + 1) % 2]! }),
        ),
        ids,
      });
      // Cuenta nueva: estas dos se cobran, y la de los demás tests ya va justa.
      const [fresh] = await dbService.db
        .insert(users)
        .values({ name: "Respaldo", email: `respaldo-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      const own = fresh!.id;
      onTestFinished(async () => {
        await dbService.db.delete(users).where(eq(users.id, own));
      });
      const pedir = async (description: string) => {
        const { batchId } = await service.requestLoose(own, { description, aspectRatio: "1:1" });
        await service.run({ userId: own, cardId: null, batchId });
        const [row] = await dbService.runWithTenant(own, (tx) =>
          tx.select().from(imageGenerations).where(eq(imageGenerations.batchId, batchId)),
        );
        return toLibraryGeneration(row!);
      };
      expect(await pedir(`Una taza ${FAKE_FALLBACK_MARKER}`)).toMatchObject({
        status: "done",
        generator: sunburst,
        drawnBy: "Nano Banana 3",
        insteadOf: "Sunburst",
      });
      expect(await pedir("Una taza")).toMatchObject({ drawnBy: "Sunburst", insteadOf: null });
    });

    it("reordenar la lista no cambia el elegido; si sale, va el principal y se dice; si vuelve, vuelve", async () => {
      const sunburst = "openai:gpt-image-2.6-sunburst";
      const nano = "google:gemini-nano-banana-3";
      const con = (...ids: string[]) =>
        make({ generators: ids.map(() => new FakeImageProvider()), ids });
      await con(sunburst, nano).setDefaultGenerator(userId, nano);

      expect((await con(nano, sunburst).config(userId)).defaultGenerator).toBe(nano);
      expect(await con(sunburst).config(userId)).toMatchObject({
        defaultGenerator: sunburst,
        generatorChosen: false,
        retiredGenerator: "Nano Banana 3",
      });
      expect(await con(sunburst, nano).config(userId)).toMatchObject({
        defaultGenerator: nano,
        retiredGenerator: null,
      });
    });

    it("fijar el snapshot fechado del que eligió no se lo quita", async () => {
      const sunburst = "openai:gpt-image-2.6-sunburst";
      const fechado = `${sunburst}-2026-12-01`;
      const ids = ["google:gemini-nano-banana-3", fechado];
      await choose(sunburst);
      const service = make({ generators: ids.map(() => new FakeImageProvider()), ids });
      expect(await service.config(userId)).toMatchObject({
        defaultGenerator: fechado,
        generatorChosen: true,
        retiredGenerator: null,
      });
    });

    it("elegir uno que no está en la lista es un 400 y no cambia nada", async () => {
      const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
      await service.setDefaultGenerator(userId, G2);
      await expect(service.setDefaultGenerator(userId, "fake:tres")).rejects.toThrow(
        /Ese generador ya no está disponible/,
      );
      expect((await service.config(userId)).defaultGenerator).toBe(G2);
    });

    it("una fila en cola que guardó una posición (de antes del cambio) se dibuja con el predeterminado", async () => {
      const uno = new FakeImageProvider();
      const dos = new FakeImageProvider();
      const service = make({ generators: [uno, dos] });
      await service.setDefaultGenerator(userId, G2);
      const suelta = await service.requestLoose(userId, {
        description: "Una taza de café",
        aspectRatio: "1:1",
        generator: G1,
      });
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ providerSlot: "1" })
          .where(eq(imageGenerations.id, suelta.id)),
      );
      await service.run({ userId, cardId: null, batchId: suelta.batchId });
      expect(uno.requests).toHaveLength(0);
      expect(dos.requests).toHaveLength(1);
    });
  });

  it("una proporción que la red no usa es un 400", async () => {
    const service = make(fake());
    const cardId = await createCard();
    await expect(
      service.request(userId, cardId, {
        prompt: VISUAL.imagePrompt!,
        aspectRatio: "16:9",
      }),
    ).rejects.toThrow(/proporción/);
  });

  it("si no se puede encolar, la card no se queda generando", async () => {
    const service = make(fake());
    const cardId = await createCard();
    enqueue.mockResolvedValueOnce(false);
    await expect(
      service.request(userId, cardId, {
        prompt: VISUAL.imagePrompt!,
        aspectRatio: "4:5",
      }),
    ).rejects.toThrow(/en cola/);
    const final = await card(cardId);
    const job = final.imageJob as CardImageJob;
    expect(job.status).toBe("failed");
    expect((await batchRows(job.id)).every((r) => r.status === "failed")).toBe(true);
  });

  it("editar sin imagen elegida es un 400", async () => {
    const service = make(fake());
    const cardId = await createCard();
    await expect(
      service.requestEdit(userId, cardId, { instruction: "Hazla más cálida" }),
    ).rejects.toThrow(/Primero genera o sube/);
  });

  it("editar manda la elegida como referencia, cobra una y la deja como hija", async () => {
    const primary = new FakeImageProvider();
    const service = make({ generators: [primary] });
    const cardId = await createCard();
    const generated = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
      style: "neo",
    });
    await service.run({ userId, cardId, batchId: generated.imageJob!.id });
    const parentId = ((await card(cardId)).content as CardContent).assetIds[0]!;

    const dto = await service.requestEdit(userId, cardId, {
      instruction: "Quita a las personas",
    });
    // F10.6: hereda el estilo del trabajo anterior (el chip arranca en él).
    expect(dto.imageJob).toMatchObject({
      kind: "edit",
      aspectRatio: "4:5",
      status: "generating",
      style: "neo",
    });
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      kind: "edit",
      instruction: "Quita a las personas",
      parentAssetId: parentId,
    });
    expect(rows[0]!.prompt).toContain("Conserva todo lo que no se pidió cambiar");
    // F12: una edición no describe una imagen; lo que pidió es la instrucción.
    expect(rows[0]!.description).toBeNull();

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });

    const last = primary.requests.at(-1)!;
    expect(last.references?.[0]?.mediaType).toBe("image/png");
    const final = await card(cardId);
    const job = final.imageJob as CardImageJob;
    expect(job).toMatchObject({ status: "done", kind: "edit", style: "neo" });
    expect((final.content as CardContent).assetIds).toEqual(job.assetIds);
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(1);

    const [child] = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(assets).where(eq(assets.id, job.assetIds[0]!)),
    );
    // La edición hereda el texto alternativo de su imagen de partida.
    expect(child!.metadata).toMatchObject({ alt: VISUAL.imagePrompt });

    const usage = await dbService.runWithTenant(userId, (tx) =>
      tx
        .select()
        .from(aiUsageEvents)
        .where(and(eq(aiUsageEvents.chatId, chatId), eq(aiUsageEvents.taskKind, "image_edit"))),
    );
    expect(usage.length).toBeGreaterThanOrEqual(1);
  });

  // ── F10.6: carrusel ──

  const S1 = randomUUID();
  const S2 = randomUUID();
  const S3 = randomUUID();
  const CAROUSEL: CardContent = {
    ...VISUAL,
    slides: [
      { id: S1, imagePrompt: "La portada: el local por fuera" },
      { id: S2, imagePrompt: "Un café de olla servido" },
      { id: S3 },
    ],
  };

  it("F12 PR5: ajustar una imagen traída de otra card la edita aquí, con su padre allá", async () => {
    const service = make(fake());
    const origen = await createCard();
    const generated = await service.request(userId, origen, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    await service.run({ userId, cardId: origen, batchId: generated.imageJob!.id });
    const parentId = ((await card(origen)).content as CardContent).assetIds[0]!;
    // Lo que deja "Usar de Biblioteca": la misma imagen puesta en otra card.
    const cardId = await createCard({ ...VISUAL, assetIds: [parentId] });

    const dto = await service.requestEdit(userId, cardId, {
      instruction: "Hazla más cálida",
    });
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows[0]).toMatchObject({ cardId, parentAssetId: parentId });
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    const job = (await card(cardId)).imageJob as CardImageJob;
    const [child] = await dbService.runWithTenant(userId, (tx) =>
      tx.select().from(assets).where(eq(assets.id, job.assetIds[0]!)),
    );
    expect(child!.cardId).toBe(cardId);
    // La card de origen no cambió.
    expect(((await card(origen)).content as CardContent).assetIds).toEqual([parentId]);
  });

  it("carrusel: un lote llena varios slides, una imagen cada uno (la portada también)", async () => {
    const service = make(fake());
    const cardId = await createCard(CAROUSEL);
    const dto = await service.request(userId, cardId, {
      aspectRatio: "4:5",
      slideIds: [S1, S2],
    });
    expect(dto.imageJob).toMatchObject({ status: "generating", slideIds: [S1, S2] });
    const rows = await batchRows(dto.imageJob!.id);
    expect(rows.map((r) => r.slideId).sort()).toEqual([S1, S2].sort());
    // Cada slide con SU prompt, y el estilo aparte.
    const second = rows.find((r) => r.slideId === S2)!;
    expect(second.prompt).toContain("Qué se ve: Un café de olla servido");
    expect(second.prompt).not.toContain("el local por fuera");
    expect(second.description).toContain("Un café de olla servido");
    expect(second.description).not.toContain("Qué se ve");

    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    const final = await card(cardId);
    const content = final.content as CardContent & { slides: { id: string; assetId?: string }[] };
    const [c1, c2, c3] = content.slides;
    expect(c1!.assetId).toBeDefined();
    expect(c2!.assetId).toBeDefined();
    // El slide que no se pidió no se toca.
    expect(c3!.assetId).toBeUndefined();
    expect(content.assetIds).toEqual([c1!.assetId, c2!.assetId]);
    // F10.6.1: cada imagen nace anotada con el slide de su fila (sus versiones).
    const born = await dbService.runWithTenant(userId, (tx) =>
      tx.select({ slideId: assets.slideId }).from(assets).where(eq(assets.cardId, cardId)),
    );
    expect(born.map((a) => a.slideId).sort()).toEqual([S1, S2].sort());
    // Se cobra por imagen entregada: dos.
    expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(2);
    expect(final.imageJob).toMatchObject({ status: "done", slideIds: [S1, S2] });
  });

  it("carrusel: una imagen suelta que se vuelve carrusel mientras genera llega a SU slide", async () => {
    const service = make(fake());
    const cardId = await createCard();
    const dto = await service.request(userId, cardId, {
      prompt: VISUAL.imagePrompt!,
      aspectRatio: "4:5",
    });
    expect(dto.imageJob).toMatchObject({ slideIds: [FIRST_SLIDE_ID] });
    // Mientras genera: se agrega un slide vacío y se pone de portada.
    const other = randomUUID();
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(publicationCards)
        .set({
          content: {
            ...VISUAL,
            slides: [{ id: other }, { id: FIRST_SLIDE_ID, imagePrompt: VISUAL.imagePrompt! }],
          },
        })
        .where(eq(publicationCards.id, cardId)),
    );
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    const content = (await card(cardId)).content as CardContent & {
      slides: { id: string; assetId?: string }[];
    };
    expect(content.slides[0]!.assetId).toBeUndefined();
    expect(content.slides[1]!.assetId).toBeDefined();
  });

  it("carrusel: generar un slide que no es la portada pide una sola imagen", async () => {
    const service = make(fake());
    const cardId = await createCard(CAROUSEL);
    const dto = await service.request(userId, cardId, {
      aspectRatio: "4:5",
      slideIds: [S2],
    });
    expect(await batchRows(dto.imageJob!.id)).toHaveLength(1);
  });

  it("carrusel: exige slides, y cada uno con su prompt", async () => {
    const service = make(fake());
    const cardId = await createCard(CAROUSEL);
    await expect(
      service.request(userId, cardId, { aspectRatio: "4:5", prompt: "x x x" }),
    ).rejects.toThrow(/Elige qué slides/);
    await expect(
      service.request(userId, cardId, { aspectRatio: "4:5", slideIds: [S3] }),
    ).rejects.toThrow(/slide 3 todavía no dice/);
    await expect(
      service.request(userId, cardId, {
        aspectRatio: "4:5",
        slideIds: [randomUUID()],
      }),
    ).rejects.toThrow(/ya no está/);

    const single = await createCard();
    await expect(
      service.request(userId, single, { aspectRatio: "4:5", slideIds: [S1] }),
    ).rejects.toThrow(/no es un carrusel/);
  });

  it("carrusel: si el slide se quitó mientras generaba, la imagen queda en versiones y no se coloca", async () => {
    const service = make(fake());
    const cardId = await createCard(CAROUSEL);
    const dto = await service.request(userId, cardId, {
      aspectRatio: "4:5",
      slideIds: [S2],
    });
    // Otro cambio quitó el slide 2 (la API no lo deja mientras genera; esto
    // simula una carrera con una escritura directa).
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(publicationCards)
        .set({
          content: {
            ...CAROUSEL,
            slides: [
              CAROUSEL.archetype === "visual_first" ? CAROUSEL.slides![0]! : null!,
              { id: S3 },
            ],
          },
        })
        .where(eq(publicationCards.id, cardId)),
    );
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    const final = await card(cardId);
    expect((final.content as CardContent).assetIds).toEqual([]);
    expect(final.imageJob).toMatchObject({ status: "done" });
  });

  it("carrusel: ajustar un slide usa SU imagen como referencia y vuelve a ese slide", async () => {
    const primary = new FakeImageProvider();
    const service = make({ generators: [primary] });
    const cardId = await createCard(CAROUSEL);
    const first = await service.request(userId, cardId, {
      aspectRatio: "4:5",
      slideIds: [S2],
    });
    await service.run({ userId, cardId, batchId: first.imageJob!.id });
    const before = (await card(cardId)).content as CardContent & {
      slides: { id: string; assetId?: string }[];
    };
    const parent = before.slides[1]!.assetId!;

    const dto = await service.requestEdit(userId, cardId, {
      instruction: "Más cálida",
      slideId: S2,
    });
    const [row] = await batchRows(dto.imageJob!.id);
    expect(row).toMatchObject({ parentAssetId: parent, slideId: S2 });
    await service.run({ userId, cardId, batchId: dto.imageJob!.id });
    const after = (await card(cardId)).content as CardContent & {
      slides: { id: string; assetId?: string }[];
    };
    expect(after.slides[1]!.assetId).not.toBe(parent);
    expect(after.slides[0]!.assetId).toBeUndefined();
  });

  // ── Pulido post-F12.7, PR C: «Aplicar a las N imágenes» ──

  // Cada test cobra hasta 4 imágenes: con un usuario propio, no le gastan la
  // cuota al del archivo (los tests del chat de abajo terminaban en 402). El
  // ledger no se borra, así que la cuota limpia es un usuario nuevo.
  function withOwnUser(name: string) {
    let sharedUserId: string;
    let sharedChatId: string;
    beforeEach(async () => {
      sharedUserId = userId;
      sharedChatId = chatId;
      const [user] = await dbService.db
        .insert(users)
        .values({ name, email: `carousel-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      userId = user!.id;
      chatId = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
    });
    afterEach(async () => {
      const own = userId;
      userId = sharedUserId;
      chatId = sharedChatId;
      await dbService.db.delete(users).where(eq(users.id, own));
    });
  }

  describe("aplicar a todo", () => {
    withOwnUser("Aplicar a todo");

    /** Un carrusel de 4 slides: tres con imagen generada y una foto subida (sin generación). */
    async function restyleFixture(service: ServiceType) {
      const R = [randomUUID(), randomUUID(), randomUUID(), randomUUID()] as const;
      const cardId = await createCard({
        ...VISUAL,
        slides: [
          { id: R[0], imagePrompt: "La portada: una marquesita" },
          { id: R[1], imagePrompt: "El puesto de noche" },
          { id: R[2], imagePrompt: "Marquesitas en la barra" },
          { id: R[3] },
        ],
      } as CardContent);
      const first = await service.request(userId, cardId, {
        aspectRatio: "4:5",
        slideIds: [R[0], R[1], R[2]],
      });
      await service.run({ userId, cardId, batchId: first.imageJob!.id });
      // La foto subida: un asset sin fila de generación, puesto en el slide 4.
      const data = solidPng(64, 80, [200, 120, 40]);
      const storageKey = `${userId}/${randomUUID()}.png`;
      await storage.put(storageKey, data);
      const uploadedId = await dbService.runWithTenant(userId, async (tx) => {
        const [row] = await tx
          .insert(assets)
          .values({
            userId,
            cardId,
            chatId,
            slideId: R[3],
            storageKey,
            mimeType: "image/png",
            sizeBytes: data.byteLength,
            source: "uploaded",
            metadata: { width: 64, height: 80, alt: "Foto del puesto" },
          })
          .returning({ id: assets.id });
        const current = await tx
          .select({ content: publicationCards.content })
          .from(publicationCards)
          .where(eq(publicationCards.id, cardId));
        const content = current[0]!.content as CardContent & {
          slides: { id: string; assetId?: string }[];
        };
        content.slides[3] = { ...content.slides[3]!, assetId: row!.id };
        content.assetIds = content.slides.flatMap((sl) => (sl.assetId ? [sl.assetId] : []));
        await tx.update(publicationCards).set({ content }).where(eq(publicationCards.id, cardId));
        return row!.id;
      });
      const before = (await card(cardId)).content as CardContent & {
        slides: { id: string; assetId?: string }[];
      };
      return { cardId, R, uploadedId, parents: before.slides.map((sl) => sl.assetId!) };
    }

    it("aplicar a todo: edita cada slide desde SU imagen, también la subida, y cobra una por slide", async () => {
      const primary = new FakeImageProvider();
      const service = make({ generators: [primary] });
      const { cardId, R, uploadedId, parents } = await restyleFixture(service);
      expect(parents[3]).toBe(uploadedId);

      const dto = await service.requestRestyle(userId, cardId, { style: "neo" });
      expect(dto.imageJob).toMatchObject({
        kind: "restyle",
        status: "generating",
        style: "neo",
        slideIds: [...R],
      });
      const rows = await batchRows(dto.imageJob!.id);
      expect(rows).toHaveLength(4);
      for (const [i, slideId] of R.entries()) {
        const row = rows.find((r) => r.slideId === slideId)!;
        // Una edición por slide, con SU imagen de partida: así Biblioteca la
        // muestra como versión de la anterior y no como imagen nueva.
        expect(row).toMatchObject({
          kind: "edit",
          parentAssetId: parents[i],
          instruction: `Estilo: ${imageStyleDef("neo").name}`,
          description: null,
        });
        expect(row.prompt).toContain(imageStyleDef("neo").prompt);
        expect(row.prompt).toContain("Conserva la escena");
      }

      primary.requests.length = 0;
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      // Cada pedido lleva su referencia: nada se dibuja de cero.
      expect(primary.requests).toHaveLength(4);
      expect(primary.requests.every((r) => r.references?.length === 1)).toBe(true);

      const final = await card(cardId);
      const job = final.imageJob as CardImageJob;
      expect(job).toMatchObject({ status: "done", kind: "restyle", style: "neo" });
      expect(job.failedSlideIds).toBeUndefined();
      const after = (final.content as CardContent & { slides: { assetId?: string }[] }).slides;
      after.forEach((slide, i) => expect(slide.assetId).not.toBe(parents[i]));
      expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(4);
      // La convertida hereda el alt de la anterior (la foto subida también).
      const [child] = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(assets).where(eq(assets.id, after[3]!.assetId!)),
      );
      expect(child!.metadata).toMatchObject({ alt: "Foto del puesto" });
    });

    it("aplicar a todo: si renovar el trabajo falla, las imágenes se dibujan y se colocan igual", async () => {
      const service = make(fake());
      const { cardId, parents } = await restyleFixture(service);
      const dto = await service.requestRestyle(userId, cardId, { style: "neo" });
      const cards = (
        service as unknown as {
          cards: { renewImageJob: (...args: unknown[]) => Promise<unknown> };
        }
      ).cards;
      const renew = vi
        .spyOn(cards, "renewImageJob")
        .mockRejectedValueOnce(new Error("corte de la base"));
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      } finally {
        renew.mockRestore();
        warn.mockRestore();
      }
      // Antes, el rechazo tumbaba el trabajo entero: quedaba "generando" con
      // imágenes cobradas y sin colocar.
      const final = await card(cardId);
      expect(final.imageJob).toMatchObject({ status: "done", kind: "restyle" });
      const after = (final.content as CardContent & { slides: { assetId?: string }[] }).slides;
      after.forEach((slide, i) => expect(slide.assetId).not.toBe(parents[i]));
    });

    it("aplicar a todo: no manda más de 3 a la vez al generador", async () => {
      let enVuelo = 0;
      let maximo = 0;
      class Lento extends FakeImageProvider {
        override async generate(request: ImageRequest): Promise<ImageResult> {
          enVuelo += 1;
          maximo = Math.max(maximo, enVuelo);
          // Más que lo que tarda leer la referencia (túnel a la base): así se enciman.
          await new Promise((resolve) => setTimeout(resolve, 600));
          enVuelo -= 1;
          return super.generate(request);
        }
      }
      const service = make({ generators: [new Lento()] });
      const { cardId } = await restyleFixture(service);
      maximo = 0;
      const dto = await service.requestRestyle(userId, cardId, { style: "ilus" });
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      expect(maximo).toBe(3);
      expect((await card(cardId)).imageJob).toMatchObject({ status: "done" });
    }, 90_000);

    it("aplicar a todo: cada imagen renueva el trabajo, así las tandas no pasan del corte (review)", async () => {
      class Lento extends FakeImageProvider {
        override async generate(request: ImageRequest): Promise<ImageResult> {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          return super.generate(request);
        }
      }
      const service = make({ generators: [new Lento()] });
      const { cardId, parents } = await restyleFixture(service);
      const dto = await service.requestRestyle(userId, cardId, { style: "neo" });
      // A un segundo del corte: sin renovar, ninguna imagen se cobraría ni se pondría.
      const casiVencido = new Date(Date.now() - IMAGE_JOB_STALE_MS + 1000).toISOString();
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(publicationCards)
          .set({ imageJob: { ...dto.imageJob!, startedAt: casiVencido } })
          .where(eq(publicationCards.id, cardId)),
      );
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      const rows = await batchRows(dto.imageJob!.id);
      expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(4);
      const after = await card(cardId);
      expect(after.imageJob).toMatchObject({ status: "done" });
      const slides = (after.content as { slides: { assetId?: string }[] }).slides;
      expect(slides.map((s) => s.assetId).filter((id) => parents.includes(id!))).toHaveLength(0);
    }, 90_000);

    it("aplicar a todo: la que falla conserva su imagen, no se cobra y queda para reintentar", async () => {
      const service = make({ generators: [new HalfFailingProvider()] });
      const { cardId, R, parents } = await restyleFixture(service);
      vi.spyOn(console, "error").mockImplementation(() => {});
      const dto = await service.requestRestyle(userId, cardId, { style: "pop" });
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      vi.mocked(console.error).mockRestore();

      const rows = await batchRows(dto.imageJob!.id);
      const failed = rows.filter((r) => r.status === "failed");
      expect(failed.length).toBeGreaterThan(0);
      const final = await card(cardId);
      const job = final.imageJob as CardImageJob;
      expect(job.status).toBe("done");
      expect([...job.failedSlideIds!].sort()).toEqual(failed.map((r) => r.slideId).sort());
      const slides = (final.content as CardContent & { slides: { id: string; assetId?: string }[] })
        .slides;
      for (const row of failed) {
        const i = R.indexOf(row.slideId as (typeof R)[number]);
        expect(slides[i]!.assetId).toBe(parents[i]);
      }
      expect(await ledgerFor(rows.map((r) => r.id))).toHaveLength(rows.length - failed.length);

      // «Reintentar las que no salieron»: solo esos slides.
      const retry = await service.requestRestyle(userId, cardId, {
        style: "pop",
        slideIds: job.failedSlideIds,
      });
      const retryRows = await batchRows(retry.imageJob!.id);
      expect(retryRows.map((r) => r.slideId).sort()).toEqual([...job.failedSlideIds!].sort());
    });

    it("aplicar a todo: sin cuota es un 402 antes de encolar, por todas las imágenes", async () => {
      const { HttpException } = await import("@nestjs/common");
      const service = make(fake());
      const { cardId } = await restyleFixture(service);
      const credits = (
        service as unknown as {
          credits: { assertQuotaOr402: (u: string, n: number) => Promise<void> };
        }
      ).credits;
      const gate = vi
        .spyOn(credits, "assertQuotaOr402")
        .mockRejectedValueOnce(new HttpException({ code: "quota_exhausted" }, 402));
      enqueue.mockClear();
      await expect(service.requestRestyle(userId, cardId, { style: "neo" })).rejects.toMatchObject({
        status: 402,
      });
      // Pidió el precio de las 4 de una vez.
      const { quoteFlatAction } = await import("../credits/rate-card.js");
      expect(gate).toHaveBeenCalledWith(userId, quoteFlatAction("image_generation") * 4);
      expect(enqueue).not.toHaveBeenCalled();
      expect((await card(cardId)).imageJob).toMatchObject({ status: "done", kind: "generate" });
      gate.mockRestore();
    });

    it("aplicar a todo: fuera de un carrusel, o sin imágenes, es un 400", async () => {
      const service = make(fake());
      const suelta = await createCard();
      await expect(service.requestRestyle(userId, suelta, { style: "neo" })).rejects.toMatchObject({
        status: 400,
      });
      const vacio = await createCard(CAROUSEL);
      await expect(service.requestRestyle(userId, vacio, { style: "neo" })).rejects.toMatchObject({
        status: 400,
      });
      await expect(
        service.requestRestyle(userId, vacio, {
          style: "neo",
          slideIds: [randomUUID()],
        }),
      ).rejects.toMatchObject({ status: 404 });
    });
  });

  // ── Referencias del mismo estilo al generar slides (2026-12-23) ──

  describe("referencias de estilo", () => {
    withOwnUser("Referencias de estilo");

    type Slides = { id: string; imagePrompt?: string; assetId?: string }[];
    const S5 = randomUUID();

    /**
     * Tres slides en foto, una foto subida y un quinto sin imagen. Escrito
     * directo en la base: generarlos con el servicio son decenas de idas, y
     * aquí solo importa qué estilo guardó cada una.
     */
    async function fixture() {
      const primary = new FakeImageProvider();
      const service = make({ generators: [primary] });
      const R = Array.from({ length: 4 }, () => randomUUID());
      const parents = R.map(() => randomUUID());
      const data = solidPng(64, 80, [200, 120, 40]);
      const keyOf = (id: string) => `${userId}/${id}.png`;
      await Promise.all(parents.map((id) => storage.put(keyOf(id), data)));
      const cardId = await dbService.runWithTenant(userId, async (tx) => {
        const [row] = await tx
          .insert(publicationCards)
          .values({
            userId,
            chatId,
            network: "instagram",
            archetype: "visual_first",
            content: {
              ...VISUAL,
              slides: [
                ...R.map((id, i) => ({ id, imagePrompt: "El puesto", assetId: parents[i]! })),
                { id: S5, imagePrompt: "El cierre: la fila de gente" },
              ],
              assetIds: parents,
            },
          })
          .returning({ id: publicationCards.id });
        await tx.insert(assets).values(
          parents.map((id, i) => ({
            id,
            userId,
            cardId: row!.id,
            chatId,
            slideId: R[i]!,
            storageKey: keyOf(id),
            mimeType: "image/png",
            sizeBytes: data.byteLength,
            source: i === 3 ? ("uploaded" as const) : ("generated" as const),
            metadata: { width: 64, height: 80 },
          })),
        );
        await tx.insert(imageGenerations).values(
          parents.slice(0, 3).map((assetId, i) => ({
            userId,
            cardId: row!.id,
            batchId: randomUUID(),
            kind: "generate" as const,
            providerSlot: "1",
            provider: "fake",
            model: "solid-png",
            prompt: "El puesto",
            aspectRatio: "4:5",
            slideId: R[i]!,
            status: "succeeded" as const,
            assetId,
            style: "foto",
          })),
        );
        return row!.id;
      });
      return { cardId, R, parents, uploadedId: parents[3]!, primary, service };
    }

    async function editSlides(cardId: string, change: (slides: Slides) => Slides) {
      const content = (await card(cardId)).content as CardContent & { slides: Slides };
      const slides = change(content.slides);
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(publicationCards)
          .set({
            content: {
              ...content,
              slides,
              assetIds: slides.flatMap((sl) => (sl.assetId ? [sl.assetId] : [])),
            },
          })
          .where(eq(publicationCards.id, cardId)),
      );
    }

    const ask = (
      service: ServiceType,
      cardId: string,
      slideIds: string[],
      style: ImageStyle = "foto",
    ) => service.request(userId, cardId, { aspectRatio: "4:5", slideIds, style });

    it("un slide nuevo lleva los de su estilo, la portada primero y sin la foto subida", async () => {
      const { service, primary, cardId, parents, uploadedId } = await fixture();
      const dto = await ask(service, cardId, [S5]);
      // La card dice lo mismo que se manda: con esto la web pinta las miniaturas.
      expect(dto.assetStyles).toEqual({
        [parents[0]!]: "foto",
        [parents[1]!]: "foto",
        [parents[2]!]: "foto",
      });
      expect(dto.assetStyles).not.toHaveProperty(uploadedId);

      const [row] = await batchRows(dto.imageJob!.id);
      expect(row).toMatchObject({ style: "foto", styleReferenceAssetIds: parents.slice(0, 3) });
      // El prompt guardado es el del slide; la línea de las referencias la pone
      // el worker, con las que carguen.
      expect(row!.prompt.startsWith(STYLE_LEAD)).toBe(true);

      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      const [request] = primary.requests;
      expect(request!.references).toHaveLength(3);
      expect(request!.references!.every((r) => r.mediaType === "image/jpeg")).toBe(true);
      expect(request!.prompt).toBe(withStyleReferences(row!.prompt, 3));
      expect(await ledgerFor([row!.id])).toHaveLength(1);
    });

    it("si ninguna es de ese estilo, se genera solo con su texto", async () => {
      const { service, primary, cardId } = await fixture();
      const dto = await ask(service, cardId, [S5], "neo");
      const [row] = await batchRows(dto.imageJob!.id);
      expect(row).toMatchObject({ style: "neo", styleReferenceAssetIds: [] });
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      expect(primary.requests[0]!.references).toBeUndefined();
      expect(primary.requests[0]!.prompt).toBe(row!.prompt);
    });

    it("regenerar un slide no lo usa como referencia de sí mismo", async () => {
      const { service, cardId, R, parents } = await fixture();
      const dto = await ask(service, cardId, [R[0]!]);
      const [row] = await batchRows(dto.imageJob!.id);
      expect(row!.styleReferenceAssetIds).toEqual([parents[1], parents[2]]);
    });

    it("la que se borró antes de dibujar se salta, y el prompt no la cuenta", async () => {
      const { service, primary, cardId, parents } = await fixture();
      const borrar = (ids: string[]) =>
        dbService.runWithTenant(userId, (tx) => tx.delete(assets).where(inArray(assets.id, ids)));

      const una = await ask(service, cardId, [S5]);
      await borrar([parents[1]!]);
      await service.run({ userId, cardId, batchId: una.imageJob!.id });
      expect(primary.requests[0]!.references).toHaveLength(2);
      expect(primary.requests[0]!.prompt).toContain("Las 2 imágenes adjuntas");

      await editSlides(cardId, (slides) =>
        slides.map((sl) => (sl.id === S5 ? { id: S5, imagePrompt: sl.imagePrompt } : sl)),
      );
      const ninguna = await ask(service, cardId, [S5]);
      await borrar([parents[0]!, parents[2]!]);
      await service.run({ userId, cardId, batchId: ninguna.imageJob!.id });
      expect(primary.requests[1]!.references).toBeUndefined();
      expect(primary.requests[1]!.prompt).not.toContain("adjunta");
      // Sin referencias sí se puede dibujar: el slide sale y se cobra.
      expect((await card(cardId)).imageJob).toMatchObject({ status: "done" });
    });

    /** Ajusta la portada con esa instrucción y pide el quinto slide en foto. */
    async function adjustCoverAndAsk(instruction: string) {
      const { service, cardId, R, parents } = await fixture();
      const dto = await service.requestEdit(userId, cardId, {
        instruction,
        slideId: R[0],
      });
      const [adjusted] = await batchRows(dto.imageJob!.id);
      await service.run({ userId, cardId, batchId: dto.imageJob!.id });
      const content = (await card(cardId)).content as CardContent & { slides: Slides };
      const next = await ask(service, cardId, [S5]);
      const [row] = await batchRows(next.imageJob!.id);
      return {
        adjusted: adjusted!,
        cover: content.slides[0]!.assetId!,
        references: row!.styleReferenceAssetIds,
        parents,
      };
    }

    it("una portada ajustada sigue contando", async () => {
      const r = await adjustCoverAndAsk("Hazla más cálida, con luz dorada.");
      expect(r.adjusted).toMatchObject({ style: "foto", styleReferenceAssetIds: [] });
      expect(r.cover).not.toBe(r.parents[0]);
      expect(r.references).toEqual([r.cover, r.parents[1], r.parents[2]]);
    });

    it("pasada a ilustración con el atajo, ya no cuenta", async () => {
      const r = await adjustCoverAndAsk("Conviértela en una ilustración, conservando la escena.");
      expect(r.adjusted.style).toBeNull();
      expect(r.references).toEqual([r.parents[1], r.parents[2]]);
    });

    it("un recorte cuenta con el estilo de su original, y una card que no se edita no los trae", async () => {
      const { service, cardId, R, parents } = await fixture();
      const crop = await dbService.runWithTenant(userId, async (tx) => {
        const [row] = await tx
          .insert(assets)
          .values({
            userId,
            cardId,
            chatId,
            slideId: R[0],
            storageKey: `${userId}/${randomUUID()}.png`,
            mimeType: "image/png",
            sizeBytes: 1,
            source: "generated",
            metadata: { width: 64, height: 64, croppedFrom: parents[0]! },
          })
          .returning({ id: assets.id });
        return row!.id;
      });
      await editSlides(cardId, (slides) =>
        slides.map((sl) => (sl.id === R[0] ? { ...sl, assetId: crop } : sl)),
      );
      const dto = await ask(service, cardId, [S5]);
      const [row] = await batchRows(dto.imageJob!.id);
      expect(row!.styleReferenceAssetIds).toEqual([crop, parents[1], parents[2]]);

      const { toDtos } = await import("../cards/cards.service.js");
      const { CardsRepository } = await import("../cards/cards.repository.js");
      const current = await card(cardId);
      const [draft, published] = await dbService.runWithTenant(userId, (tx) =>
        toDtos(tx, new CardsRepository(), [current, { ...current, status: "published" }]),
      );
      expect(draft!.assetStyles).toEqual(dto.assetStyles);
      expect(published!.assetStyles).toEqual({});
    });

    // ── La imagen que eligió el creator (2026-12-24) ──

    describe("con una imagen de referencia en la card", () => {
      /** Una foto enviada en el chat de la card. */
      async function photo(): Promise<string> {
        const data = solidPng(1200, 900, [30, 120, 200]);
        const storageKey = `adjuntos/${randomUUID()}.png`;
        await storage.put(storageKey, data);
        return dbService.runWithTenant(userId, async (tx) => {
          const [message] = await tx
            .insert(messages)
            .values({ chatId, userId, role: "user", parts: [] })
            .returning({ id: messages.id });
          const [row] = await tx
            .insert(messageAttachments)
            .values({
              userId,
              chatId,
              messageId: message!.id,
              kind: "image",
              filename: "estilo.png",
              mimeType: "image/png",
              sizeBytes: data.length,
              storageKey,
              width: 1200,
              height: 900,
              tokenEstimate: 100,
            })
            .returning({ id: messageAttachments.id });
          return row!.id;
        });
      }

      /** La card con esa referencia, y las imágenes que se hicieron con ella. */
      async function refer(cardId: string, styleReference: StyleReference, madeWith: string[]) {
        const { content } = await card(cardId);
        await dbService.runWithTenant(userId, async (tx) => {
          await tx
            .update(publicationCards)
            .set({ content: { ...(content as CardContent), styleReference } })
            .where(eq(publicationCards.id, cardId));
          if (madeWith.length === 0) return;
          await tx
            .update(imageGenerations)
            .set({
              style: null,
              referenceUse: "inspire",
              ...("attachmentId" in styleReference
                ? { referenceAttachmentId: styleReference.attachmentId }
                : { parentAssetId: styleReference.assetId }),
            })
            .where(inArray(imageGenerations.assetId, madeWith));
        });
      }

      const removePhoto = (id: string) =>
        dbService.runWithTenant(userId, (tx) =>
          tx.delete(messageAttachments).where(eq(messageAttachments.id, id)),
        );

      it("va primero y con hasta 2 slides hechos con ella; el estilo pedido no cuenta", async () => {
        const { service, primary, cardId, parents } = await fixture();
        const attachmentId = await photo();
        await refer(cardId, { attachmentId }, parents.slice(0, 3));

        const dto = await ask(service, cardId, [S5], "neo");
        expect(dto.styleReferenceState).toEqual({
          available: true,
          assetIds: parents.slice(0, 3),
        });
        expect(dto.imageJob).toMatchObject({ status: "generating", fromReference: true });
        expect(dto.imageJob).not.toHaveProperty("style");
        const [row] = await batchRows(dto.imageJob!.id);
        expect(row).toMatchObject({
          kind: "generate",
          style: null,
          referenceUse: "inspire",
          referenceAttachmentId: attachmentId,
          parentAssetId: null,
          styleReferenceAssetIds: parents.slice(0, 2),
          prompt: composeInspiredPrompt("El cierre: la fila de gente", null),
        });

        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
        const [request] = primary.requests;
        expect(request!.references).toHaveLength(3);
        // La suya, primero y reducida: es apaisada, y los slides son 4:5.
        const first = await sharp(request!.references![0]!.data).metadata();
        expect([first.width, first.height]).toEqual([768, 576]);
        expect(request!.prompt).toBe(withStyleReferences(row!.prompt, 2, { chosen: true }));
        expect(await ledgerFor([row!.id])).toHaveLength(1);
        // El trabajo terminado lo sigue diciendo, y el slide nuevo ya cuenta.
        expect((await card(cardId)).imageJob).toMatchObject({
          status: "done",
          fromReference: true,
        });
      });

      it("las hechas en un estilo no cuentan: va sola, con el prompt sin tocar", async () => {
        const { service, primary, cardId, parents } = await fixture();
        // Una de Biblioteca, que aquí es también la portada: no va dos veces.
        await refer(cardId, { assetId: parents[0]! }, []);
        const dto = await ask(service, cardId, [S5]);
        const [row] = await batchRows(dto.imageJob!.id);
        expect(row).toMatchObject({
          referenceUse: "inspire",
          referenceAttachmentId: null,
          parentAssetId: parents[0],
          styleReferenceAssetIds: [],
        });
        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
        expect(primary.requests[0]!.references).toHaveLength(1);
        expect(primary.requests[0]!.prompt).toBe(row!.prompt);
      });

      it("vale para la imagen suelta, no solo para un carrusel", async () => {
        const primary = new FakeImageProvider();
        const service = make({ generators: [primary] });
        const cardId = await createCard();
        const attachmentId = await photo();
        await refer(cardId, { attachmentId }, []);
        const dto = await service.request(userId, cardId, {
          aspectRatio: "4:5",
          prompt: VISUAL.imagePrompt!,
          style: "neo",
        });
        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
        expect(primary.requests[0]!.references).toHaveLength(1);
        expect(primary.requests[0]!.prompt).toBe(composeInspiredPrompt(VISUAL.imagePrompt!, null));
        expect((await card(cardId)).imageJob).toMatchObject({ status: "done" });
      });

      it("un ajuste de una hecha con ella sigue contando, salvo que le cambie el estilo", async () => {
        const { service, cardId, R, parents } = await fixture();
        await refer(cardId, { attachmentId: await photo() }, parents.slice(0, 3));
        const adjust = async (slideId: string, instruction: string) => {
          const dto = await service.requestEdit(userId, cardId, {
            instruction,
            slideId,
          });
          // El trabajo del ajuste también dice que viene de una referencia.
          expect(dto.imageJob).toMatchObject({ kind: "edit" });
          await service.run({ userId, cardId, batchId: dto.imageJob!.id });
          const content = (await card(cardId)).content as CardContent & { slides: Slides };
          return content.slides.find((slide) => slide.id === slideId)!.assetId!;
        };
        const warmer = await adjust(R[0]!, "Hazla más cálida, con luz dorada.");
        await adjust(R[1]!, "Conviértela en una ilustración, conservando la escena.");

        const dto = await ask(service, cardId, [S5]);
        expect(dto.styleReferenceState!.assetIds).toEqual([warmer, parents[2]]);
        const [row] = await batchRows(dto.imageJob!.id);
        expect(row!.styleReferenceAssetIds).toEqual([warmer, parents[2]]);
      });

      it("borrada antes de pedir: 410, sin fila, sin job y sin cobro", async () => {
        const { service, cardId, parents } = await fixture();
        const attachmentId = await photo();
        await refer(cardId, { attachmentId }, parents.slice(0, 3));
        await removePhoto(attachmentId);
        enqueue.mockClear();
        await expect(ask(service, cardId, [S5])).rejects.toMatchObject({
          status: 410,
          message: STYLE_REFERENCE_GONE,
        });
        expect(enqueue).not.toHaveBeenCalled();
        const after = await card(cardId);
        expect(after.imageJob).toBeNull();
        // No se quita sola: la card dice que ya no está.
        expect(after.content).toMatchObject({ styleReference: { attachmentId } });
        const rows = await dbService.runWithTenant(userId, (tx) =>
          tx.select().from(imageGenerations).where(eq(imageGenerations.cardId, cardId)),
        );
        expect(rows).toHaveLength(3);
      });

      it("cambiada mientras se pedía: 409, sin fila, sin job y sin cobro", async () => {
        const { service, cardId, parents } = await fixture();
        await refer(cardId, { attachmentId: await photo() }, []);
        // El cupo se revisa entre leer la card y arrancar el trabajo: ahí entra
        // el «Cambiar» de otra pestaña.
        const { credits } = service as unknown as {
          credits: { assertQuotaOr402: () => Promise<void> };
        };
        const gate = vi.spyOn(credits, "assertQuotaOr402").mockImplementationOnce(async () => {
          await refer(cardId, { assetId: parents[0]! }, []);
        });
        enqueue.mockClear();
        await expect(ask(service, cardId, [S5])).rejects.toMatchObject({ status: 409 });
        gate.mockRestore();
        expect(enqueue).not.toHaveBeenCalled();
        const after = await card(cardId);
        expect(after.imageJob).toBeNull();
        expect(after.content).toMatchObject({ styleReference: { assetId: parents[0] } });
        const rows = await dbService.runWithTenant(userId, (tx) =>
          tx.select().from(imageGenerations).where(eq(imageGenerations.cardId, cardId)),
        );
        expect(rows).toHaveLength(3);
      });

      it("borrada entre pedir y dibujar: falla sin llamar al generador ni cobrar", async () => {
        const { service, primary, cardId, parents } = await fixture();
        const attachmentId = await photo();
        await refer(cardId, { attachmentId }, parents.slice(0, 3));
        const dto = await ask(service, cardId, [S5]);
        await removePhoto(attachmentId);
        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
        // Quedaban dos slides hechos con ella, y aun así no se dibuja sin ella.
        expect(primary.requests).toHaveLength(0);
        const [row] = await batchRows(dto.imageJob!.id);
        expect(row!.status).toBe("failed");
        expect(await ledgerFor([row!.id])).toHaveLength(0);
        expect((await card(cardId)).imageJob).toMatchObject({ status: "failed" });
      });

      it("un slide borrado sí se salta, y el prompt no lo cuenta", async () => {
        const { service, primary, cardId, parents } = await fixture();
        await refer(cardId, { attachmentId: await photo() }, parents.slice(0, 2));
        const dto = await ask(service, cardId, [S5]);
        const [row] = await batchRows(dto.imageJob!.id);
        await dbService.runWithTenant(userId, (tx) =>
          tx.delete(assets).where(eq(assets.id, parents[1]!)),
        );
        await service.run({ userId, cardId, batchId: dto.imageJob!.id });
        expect(primary.requests[0]!.references).toHaveLength(2);
        expect(primary.requests[0]!.prompt).toBe(
          withStyleReferences(row!.prompt, 1, { chosen: true }),
        );
      });
    });
  });

  it("el config anuncia el precio en %, nunca en unidades, y los generadores por su nombre", async () => {
    const config = await make({
      generators: [new FakeImageProvider(), new FakeImageProvider()],
      ids: ["openai:gpt-image-2.6-sunburst", "xai:grok-imagine-image-2.0"],
    }).config(userId);
    // Plan creator: 30,000 unidades; una imagen, 700 = 2.3%.
    expect(config).toEqual({
      generatePercent: 2.3,
      editPercent: 2.3,
      generators: [
        {
          id: "openai:gpt-image-2.6-sunburst",
          name: "Sunburst",
          strength: "Dibujo y colores vivos",
        },
        { id: "xai:grok-imagine-image-2.0", name: "Generador 2", strength: null },
      ],
      defaultGenerator: "openai:gpt-image-2.6-sunburst",
      generatorChosen: false,
      retiredGenerator: null,
      // n imágenes redondeadas UNA vez: 3 son 7.0%, no 3 × 2.3 = 6.9%.
      batchPercents: [2.3, 4.7, 7, 9.3, 11.7, 14, 16.3, 18.7, 21, 23.3],
      defaultStyle: "foto",
    });
  });

  it("cotiza un lote más grande que una card, y dice si la cuota no alcanza para todas", async () => {
    // Cuenta nueva: el saldo de la de los demás tests ya se movió.
    const [fresh] = await dbService.db
      .insert(users)
      .values({ name: "Cotiza", email: `cotiza-${randomUUID()}@test.local` })
      .returning({ id: users.id });
    try {
      const service = make(fake());
      // 14 × 700 de 30,000: 32.7%, redondeado una vez (14 × 2.3 daría 32.2%).
      expect(await service.quote(fresh!.id, 14)).toEqual({ count: 14, percent: 32.7, quota: null });
      const short = await service.quote(fresh!.id, 43);
      expect(short.percent).toBe(100.3);
      expect(short.quota).toMatchObject({ tier: "creator", percentRemaining: 100 });
      // Preguntar no cobra ni aparta nada.
      expect((await service.quote(fresh!.id, 42)).quota).toBeNull();
    } finally {
      await dbService.db.delete(users).where(eq(users.id, fresh!.id));
    }
  });

  // ── F12.7: la voz de la carpeta decide el estilo y el nicho ─────────
  it("un chat en una carpeta con voz propia dibuja con el estilo y el nicho de esa voz", async () => {
    const service = make(fake());
    const { folderChat, cardId } = await dbService.runWithTenant(userId, async (tx) => {
      const [voice] = await tx
        .insert(brandVoices)
        .values({
          userId,
          name: "Café",
          isDefault: false,
          niche: ["cafetería"],
          imageStyle: "ilus",
        })
        .returning({ id: brandVoices.id });
      const [folder] = await tx
        .insert(folders)
        .values({ userId, name: "Café", brandVoiceId: voice!.id })
        .returning({ id: folders.id });
      const [chat] = await tx
        .insert(chats)
        .values({ userId, folderId: folder!.id })
        .returning({ id: chats.id });
      const [card] = await tx
        .insert(publicationCards)
        .values({
          userId,
          chatId: chat!.id,
          network: "instagram",
          archetype: "visual_first",
          content: {
            archetype: "visual_first",
            caption: "Frappé",
            hashtags: [],
            imagePrompt: "Un frappé",
            assetIds: [],
          },
        })
        .returning({ id: publicationCards.id });
      return { folderChat: chat!.id, cardId: card!.id };
    });

    expect((await service.config(userId, folderChat)).defaultStyle).toBe("ilus");
    expect((await service.config(userId, chatId)).defaultStyle).toBe("foto");
    expect((await service.config(userId)).defaultStyle).toBe("foto");

    const dto = await service.request(userId, cardId, {
      prompt: "Un frappé",
      aspectRatio: "4:5",
    });
    expect(dto.imageJob).toMatchObject({ style: "ilus" });
    const [deCard] = await batchRows(dto.imageJob!.id);
    expect(deCard!.prompt).toContain("cafetería");

    const suelta = await service.requestFromChat(userId, folderChat, {
      requestId: randomUUID(),
      description: "Un frappé de horchata",
      aspectRatio: "1:1",
    });
    expect(suelta.style).toBe("ilus");
    expect((await batchRows(suelta.batchId))[0]!.prompt).toContain("cafetería");
  });

  // ── F12 PR10: la imagen suelta (Biblioteca, sin card) ───────────────
  describe("imagen suelta", () => {
    /** Las sueltas del usuario de prueba. Una por lote. */
    async function looseRows() {
      return dbService.runWithTenant(userId, (tx) =>
        tx.select().from(imageGenerations).where(eq(imageGenerations.origin, "library")),
      );
    }

    /** Hace vieja una fila: pasó el corte de "generando". */
    async function backdate(id: string) {
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ createdAt: new Date(Date.now() - 6 * 60_000) })
          .where(eq(imageGenerations.id, id)),
      );
    }

    // El candado es por usuario y el usuario es uno para todo el archivo:
    // cada prueba arranca sin una suelta en vuelo.
    beforeEach(async () => {
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ status: "failed", settledAt: new Date() })
          .where(
            and(eq(imageGenerations.origin, "library"), eq(imageGenerations.status, "pending")),
          ),
      );
      enqueue.mockClear();
    });

    const BODY = {
      description: "Una taza de café de olla sobre una mesa de madera",
      aspectRatio: "4:5",
      style: "ilus",
    } as const;

    it("pedir deja una fila suelta pendiente, sin card, y encola con cardId null", async () => {
      const service = make(fake());
      const credits = (service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } })
        .credits;
      const gate = vi.spyOn(credits, "assertQuotaOr402");

      const dto = await service.requestLoose(userId, BODY);

      expect(dto).toMatchObject({
        status: "generating",
        description: BODY.description,
        aspectRatio: "4:5",
        style: "ilus",
        assetId: null,
      });
      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({
        id: dto.id,
        origin: "library",
        cardId: null,
        slideId: null,
        style: "ilus",
        description: BODY.description,
        status: "pending",
      });
      // El compuesto lleva el estilo elegido, no el de la voz.
      expect(row!.prompt).toContain(imageStyleDef("ilus").prompt);
      expect(gate).toHaveBeenCalledWith(userId, 700);
      expect(enqueue).toHaveBeenCalledTimes(1);
      expect(enqueue.mock.calls[0]![1]).toEqual({ userId, cardId: null, batchId: dto.batchId });
      gate.mockRestore();
    });

    it("sin estilo, el de la Voz de marca", async () => {
      const dto = await make(fake()).requestLoose(userId, {
        description: BODY.description,
        aspectRatio: "1:1",
      });
      expect(dto.style).toBe("foto");
      expect((await batchRows(dto.batchId))[0]!.style).toBe("foto");
    });

    it("dos pedidos a la vez (doble click, dos pestañas): una fila, un job, la misma respuesta", async () => {
      const service = make(fake());
      const [a, b] = await Promise.all([
        service.requestLoose(userId, BODY),
        service.requestLoose(userId, { ...BODY, description: "Otra cosa distinta" }),
      ]);
      expect(a.batchId).toBe(b.batchId);
      expect(enqueue).toHaveBeenCalledTimes(1);
      expect((await looseRows()).filter((r) => r.status === "pending")).toHaveLength(1);
    });

    it("con una suelta en vuelo, otro pedido contesta esa y no cobra otra", async () => {
      const service = make(fake());
      const first = await service.requestLoose(userId, BODY);
      const second = await service.requestLoose(userId, { ...BODY, aspectRatio: "16:9" });
      expect(second).toMatchObject({ id: first.id, aspectRatio: "4:5" });
      expect(enqueue).toHaveBeenCalledTimes(1);
      expect(await service.currentLoose(userId)).toMatchObject({ id: first.id });
    });

    it("una suelta muerta no ocupa el candado: el siguiente pedido la da por fallida", async () => {
      const service = make(fake());
      const old = await service.requestLoose(userId, BODY);
      await backdate(old.id);
      // Vencida ya no va "en vuelo".
      expect(await service.currentLoose(userId)).toBeNull();

      const fresh = await service.requestLoose(userId, BODY);

      expect(fresh.id).not.toBe(old.id);
      const [oldRow] = await batchRows(old.batchId);
      expect(oldRow).toMatchObject({ status: "failed", errorMessage: "se dio por muerta" });
    });

    it("correr el job guarda la imagen en Biblioteca, sin card ni chat, y la cobra una vez", async () => {
      const service = make(fake());
      const dto = await service.requestLoose(userId, BODY);

      await service.run({ userId, cardId: null, batchId: dto.batchId });

      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ status: "succeeded" });
      const [asset] = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(assets).where(eq(assets.id, row!.assetId!)),
      );
      expect(asset).toMatchObject({ cardId: null, chatId: null, source: "generated" });
      expect((asset!.metadata as { alt?: string }).alt).toBe(BODY.description);
      // 4:5 de verdad, recortado como en una card.
      const meta = asset!.metadata as { width: number; height: number };
      expect(meta.width / meta.height).toBeCloseTo(4 / 5, 1);
      const ledger = await ledgerFor([row!.id]);
      expect(ledger).toHaveLength(1);
      expect(ledger[0]!.delta).toBe(-700);
      // Ya no va en vuelo, y lo que ve el navegador dice "lista" con su imagen.
      expect(await service.currentLoose(userId)).toBeNull();

      // Correrlo otra vez (la cola lo entregó dos veces) no cobra de nuevo.
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      expect(await ledgerFor([row!.id])).toHaveLength(1);
    });

    it("rechazada por el generador: blocked y sin cobro", async () => {
      const service = make(fake());
      const dto = await service.requestLoose(userId, {
        ...BODY,
        description: `Algo que no quiere ${FAKE_BLOCK_MARKER}`,
      });
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      const [row] = await batchRows(dto.batchId);
      expect(row!.status).toBe("blocked");
      expect(await ledgerFor([row!.id])).toHaveLength(0);
    });

    it("si el generador truena: failed y sin cobro", async () => {
      class Broken extends FakeImageProvider {
        override generate(): Promise<ImageResult> {
          return Promise.reject(new Error("proveedor caído"));
        }
      }
      const service = make({ generators: [new Broken()] });
      const dto = await service.requestLoose(userId, BODY);
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      const [row] = await batchRows(dto.batchId);
      expect(row!.status).toBe("failed");
      expect(await ledgerFor([row!.id])).toHaveLength(0);
    });

    it("un job que arranca ya pasado el corte no dibuja: el modal ya la mostró fallida", async () => {
      const primary = new FakeImageProvider();
      const service = make({ generators: [primary] });
      const dto = await service.requestLoose(userId, BODY);
      await backdate(dto.id);

      await service.run({ userId, cardId: null, batchId: dto.batchId });

      expect(primary.requests).toHaveLength(0);
      const [row] = await batchRows(dto.batchId);
      expect(row!.status).toBe("failed");
      expect(await ledgerFor([row!.id])).toHaveLength(0);
    });

    it("si se da por muerta mientras dibuja, la imagen queda en Biblioteca pero no se cobra", async () => {
      let rowId = "";
      class DiesWhileDrawing extends FakeImageProvider {
        override async generate(request: ImageRequest): Promise<ImageResult> {
          await backdate(rowId);
          return super.generate(request);
        }
      }
      const service = make({ generators: [new DiesWhileDrawing()] });
      const dto = await service.requestLoose(userId, BODY);
      rowId = dto.id;

      await service.run({ userId, cardId: null, batchId: dto.batchId });

      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ status: "succeeded" });
      expect(row!.assetId).toBeTruthy();
      expect(await ledgerFor([row!.id])).toHaveLength(0);
    });

    it("si no se puede encolar, la fila no se queda ocupando el candado", async () => {
      const service = make(fake());
      enqueue.mockResolvedValueOnce(false);
      await expect(service.requestLoose(userId, BODY)).rejects.toThrow(/en cola/);
      expect((await looseRows()).filter((r) => r.status === "pending")).toHaveLength(0);
      expect(await service.currentLoose(userId)).toBeNull();
    });

    it("sin cuota es un 402 y no deja fila", async () => {
      const { HttpException } = await import("@nestjs/common");
      const service = make(fake());
      const credits = (service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } })
        .credits;
      const gate = vi
        .spyOn(credits, "assertQuotaOr402")
        .mockRejectedValueOnce(new HttpException({ code: "quota_exhausted" }, 402));
      const before = (await looseRows()).length;
      await expect(service.requestLoose(userId, BODY)).rejects.toMatchObject({ status: 402 });
      expect(await looseRows()).toHaveLength(before);
      expect(enqueue).not.toHaveBeenCalled();
      gate.mockRestore();
    });

    it("con una en vuelo y la cuota justa, el segundo click ve la que va, no un 402", async () => {
      const { HttpException } = await import("@nestjs/common");
      const service = make(fake());
      const first = await service.requestLoose(userId, BODY);
      const credits = (service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } })
        .credits;
      const gate = vi
        .spyOn(credits, "assertQuotaOr402")
        .mockRejectedValue(new HttpException({ code: "quota_exhausted" }, 402));
      await expect(service.requestLoose(userId, BODY)).resolves.toMatchObject({ id: first.id });
      expect(gate).not.toHaveBeenCalled();
      gate.mockRestore();
    });

    it("una proporción fuera de las tres es un 400", async () => {
      await expect(
        make(fake()).requestLoose(userId, { ...BODY, aspectRatio: "9:16" as "1:1" }),
      ).rejects.toThrow(/proporción/);
    });

    it("una suelta en vuelo no frena la imagen de una card, ni al revés", async () => {
      const service = make(fake());
      const cardId = await createCard();
      const cardDto = await service.request(userId, cardId, {
        prompt: VISUAL.imagePrompt!,
        aspectRatio: "4:5",
      });
      const loose = await service.requestLoose(userId, BODY);
      expect(cardDto.imageJob?.status).toBe("generating");
      expect(loose.status).toBe("generating");
      expect(enqueue).toHaveBeenCalledTimes(2);
      // Y la de la card sigue su camino: termina en la card, no como suelta.
      await service.run({ userId, cardId, batchId: cardDto.imageJob!.id });
      expect(((await card(cardId)).imageJob as CardImageJob).status).toBe("done");
      expect((await batchRows(cardDto.imageJob!.id))[0]!.origin).toBe("card");
    });
  });

  // ── F12 PR11: la imagen de una propuesta del chat ───────────────────
  describe("imagen del chat", () => {
    const body = (requestId: string = randomUUID()) => ({
      requestId,
      description: "Fondo de acuarela en lila y azul cielo, con espacio para el texto",
      aspectRatio: "4:5" as const,
    });

    /** Las del chat de prueba, en cualquier estado. */
    async function chatRows() {
      return dbService.runWithTenant(userId, (tx) =>
        tx.select().from(imageGenerations).where(eq(imageGenerations.origin, "chat")),
      );
    }

    async function settleRow(id: string, status: "failed" | "succeeded", assetId?: string) {
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ status, assetId: assetId ?? null, settledAt: new Date() })
          .where(eq(imageGenerations.id, id)),
      );
    }

    // Cada prueba arranca sin nada en vuelo: ni del chat ni de Biblioteca.
    beforeEach(async () => {
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ status: "failed", settledAt: new Date() })
          .where(
            and(
              inArray(imageGenerations.origin, ["chat", "library"]),
              eq(imageGenerations.status, "pending"),
            ),
          ),
      );
      enqueue.mockClear();
    });

    it("pedir deja una fila del chat, con su chat y su propuesta, y el estilo de la voz", async () => {
      const service = make(fake());
      const b = body();
      const dto = await service.requestFromChat(userId, chatId, b);

      expect(dto).toMatchObject({
        status: "generating",
        origin: "chat",
        chatId,
        requestId: b.requestId,
        description: b.description,
        aspectRatio: "4:5",
        style: "foto",
      });
      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({
        origin: "chat",
        chatId,
        requestId: b.requestId,
        cardId: null,
        status: "pending",
      });
      expect(enqueue.mock.calls[0]![1]).toEqual({ userId, cardId: null, batchId: dto.batchId });
    });

    it("la misma propuesta dos veces a la vez: una fila, un job, la misma respuesta", async () => {
      const service = make(fake());
      const b = body();
      const [x, y] = await Promise.all([
        service.requestFromChat(userId, chatId, b),
        service.requestFromChat(userId, chatId, { ...b, aspectRatio: "16:9" }),
      ]);
      expect(x.batchId).toBe(y.batchId);
      expect(enqueue).toHaveBeenCalledTimes(1);
      const pending = (await chatRows()).filter((r) => r.requestId === b.requestId);
      expect(pending).toHaveLength(1);
    });

    it("dos propuestas del mismo chat van en vuelo a la vez", async () => {
      const service = make(fake());
      const x = await service.requestFromChat(userId, chatId, body());
      const y = await service.requestFromChat(userId, chatId, body());
      expect(x.batchId).not.toBe(y.batchId);
      expect(enqueue).toHaveBeenCalledTimes(2);
    });

    it("una del chat en vuelo no ocupa el candado de Biblioteca, ni al revés", async () => {
      const service = make(fake());
      const fromChat = await service.requestFromChat(userId, chatId, body());
      const fromLibrary = await service.requestLoose(userId, {
        description: "Una taza de café",
        aspectRatio: "1:1",
      });
      expect(fromLibrary.batchId).not.toBe(fromChat.batchId);
      expect(fromLibrary.origin).toBe("library");
      // Biblioteca solo sigue la suya.
      expect(await service.currentLoose(userId)).toMatchObject({ id: fromLibrary.id });
      const again = await service.requestFromChat(userId, chatId, body());
      expect(again.batchId).not.toBe(fromLibrary.batchId);
    });

    it("reintentar después de una falla es otra fila con la misma propuesta; el GET da la más nueva", async () => {
      const service = make(fake());
      const b = body();
      const first = await service.requestFromChat(userId, chatId, b);
      await settleRow(first.id, "failed");

      const retry = await service.requestFromChat(userId, chatId, b);

      expect(retry.id).not.toBe(first.id);
      const mine = (await service.chatGenerations(userId, chatId)).filter(
        (g) => g.requestId === b.requestId,
      );
      expect(mine).toEqual([expect.objectContaining({ id: retry.id, status: "generating" })]);
    });

    // Post-F12 PR2: «Con otro generador» en la suelta (chat y Biblioteca).
    it("con otro generador: la fila guarda su id, el worker dibuja con él y el GET lo dice", async () => {
      const segundo = new FakeImageProvider();
      const service = make({ generators: [new FakeImageProvider(), segundo] });
      const b = { ...body(), generator: G2 };
      const dto = await service.requestFromChat(userId, chatId, b);
      expect(dto).toMatchObject({ status: "generating", generator: G2 });
      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ providerSlot: G2 });

      await service.run({ userId, cardId: null, batchId: dto.batchId });
      expect(segundo.requests).toHaveLength(1);
      const mine = (await service.chatGenerations(userId, chatId)).find(
        (g) => g.requestId === b.requestId,
      );
      expect(mine).toMatchObject({ status: "done", generator: G2 });
    });

    it("en Biblioteca también: con el 2, la fila y el worker usan el 2; sin él, el principal", async () => {
      const segundo = new FakeImageProvider();
      const service = make({ generators: [new FakeImageProvider(), segundo] });
      const sinGenerador = await service.requestLoose(userId, {
        description: "Una taza de café",
        aspectRatio: "1:1",
      });
      expect(sinGenerador.generator).toBe(G1);
      await settleRow(sinGenerador.id, "failed");

      const dto = await service.requestLoose(userId, {
        description: "Una taza de café",
        aspectRatio: "1:1",
        generator: G2,
      });
      expect(dto.generator).toBe(G2);
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      expect(segundo.requests).toHaveLength(1);
    });

    it("un generador que no está en la lista es un 400 sin fila", async () => {
      const service = make(fake());
      const before = (await chatRows()).length;
      await expect(
        service.requestFromChat(userId, chatId, { ...body(), generator: "fake:tres" }),
      ).rejects.toThrow(/Ese generador ya no está disponible/);
      expect(await chatRows()).toHaveLength(before);
      expect(enqueue).not.toHaveBeenCalled();
    });

    // F12 PR11b: la directa del chat. Nunca lanza, y no cobra dos veces la
    // misma propuesta.
    describe("requestDirect", () => {
      it("pide la imagen y contesta started; con esa en vuelo, la reusa sin otra fila", async () => {
        const service = make(fake());
        const b = body();
        const first = await service.requestDirect(userId, chatId, b, ["generating", "done"], false);
        expect(first).toMatchObject({ kind: "started", generation: { status: "generating" } });
        const again = await service.requestDirect(userId, chatId, b, ["generating", "done"], false);
        expect(again).toMatchObject({ kind: "reused" });
        expect((await chatRows()).filter((r) => r.requestId === b.requestId)).toHaveLength(1);
        expect(enqueue).toHaveBeenCalledTimes(1);
      });

      it("una que falló se pide otra vez: la anterior con lo que se pidió, la rehecha con lo nuevo", async () => {
        const service = make(fake());
        const nueva = "Otra descripción que trajo el modelo";
        for (const [keepRequested, esperada] of [
          [true, null],
          [false, nueva],
        ] as const) {
          const b = body();
          const first = await service.requestFromChat(userId, chatId, b);
          await settleRow(first.id, "failed");
          const out = await service.requestDirect(
            userId,
            chatId,
            { ...b, description: nueva },
            ["generating", "done"],
            keepRequested,
          );
          expect(out).toMatchObject({
            kind: "started",
            generation: { description: esperada ?? b.description },
          });
        }
      });

      it("la propuesta anterior repite el generador que eligió el creator; la rehecha va con el predeterminado", async () => {
        const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
        for (const [keepRequested, esperado] of [
          [true, G2],
          [false, G1],
        ] as const) {
          const b = body();
          const first = await service.requestFromChat(userId, chatId, { ...b, generator: G2 });
          await settleRow(first.id, "failed");
          const out = await service.requestDirect(
            userId,
            chatId,
            b,
            ["generating", "done"],
            keepRequested,
          );
          expect(out).toMatchObject({ kind: "started", generation: { generator: esperado } });
        }
      });

      it("si el generador de la anterior ya no está en la lista, la repite con el predeterminado (review de #249)", async () => {
        const conDos = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
        const b = body();
        const first = await conDos.requestFromChat(userId, chatId, { ...b, generator: G2 });
        await settleRow(first.id, "failed");
        const conUno = make(fake());
        const out = await conUno.requestDirect(userId, chatId, b, ["generating", "done"], true);
        expect(out).toMatchObject({ kind: "started", generation: { generator: G1 } });
      });

      it("el generador del chip manda, y uno que ya no está en la lista es el predeterminado", async () => {
        const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
        for (const [generator, esperado] of [
          [G2, G2],
          ["openai:uno-que-se-fue", G1],
        ] as const) {
          const b = { ...body(), generator };
          const out = await service.requestDirect(userId, chatId, b, ["generating"], false);
          expect(out).toMatchObject({ kind: "started", generation: { generator: esperado } });
          // Liquidada, para no llegar al tope de 3 en vuelo.
          const row = (await chatRows()).find((r) => r.requestId === b.requestId);
          await settleRow(row!.id, "failed");
        }
      });

      it("el generador del chip también manda sobre el de una propuesta anterior", async () => {
        const service = make({ generators: [new FakeImageProvider(), new FakeImageProvider()] });
        const b = body();
        const first = await service.requestFromChat(userId, chatId, { ...b, generator: G1 });
        await settleRow(first.id, "failed");
        const out = await service.requestDirect(
          userId,
          chatId,
          { ...b, generator: G2 },
          ["generating", "done"],
          true,
        );
        expect(out).toMatchObject({ kind: "started", generation: { generator: G2 } });
      });

      it("lo empezado desde un mensaje: en vuelo o entregado, no lo fallido ni lo de antes", async () => {
        const service = make(fake());
        const antes = await service.requestFromChat(userId, chatId, body());
        const messageId = await dbService.runWithTenant(userId, async (tx) => {
          const [m] = await tx
            .insert(messages)
            .values({ chatId, userId, role: "user", parts: [] })
            .returning({ id: messages.id });
          return m!.id;
        });
        const enVuelo = await service.requestFromChat(userId, chatId, body());
        const fallida = await service.requestFromChat(userId, chatId, body());
        await settleRow(fallida.id, "failed");
        const lista = await service.requestFromChat(userId, chatId, body());
        await settleRow(lista.id, "succeeded");
        const ids = await service.startedSinceMessage(userId, chatId, messageId);
        expect(new Set(ids)).toEqual(new Set([enVuelo.requestId, lista.requestId]));
        expect(ids).not.toContain(antes.requestId);
      });

      it("borrada: la directa rehecha la reusa, la propuesta anterior la vuelve a pedir", async () => {
        const service = make(fake());
        const b = body();
        const first = await service.requestFromChat(userId, chatId, b);
        // Salió sin asset: así la ve el DTO cuando el creator la borró de Biblioteca.
        await settleRow(first.id, "succeeded");
        expect(await service.currentForProposal(userId, chatId, b.requestId)).toMatchObject({
          status: "deleted",
        });
        await expect(
          service.requestDirect(userId, chatId, b, ["generating", "done", "deleted"], false),
        ).resolves.toMatchObject({ kind: "reused" });
        await expect(
          service.requestDirect(userId, chatId, b, ["generating", "done"], true),
        ).resolves.toMatchObject({ kind: "started" });
      });

      it("sin cuota contesta quota, sin lanzar ni dejar fila", async () => {
        const { HttpException } = await import("@nestjs/common");
        const service = make(fake());
        const credits = (
          service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } }
        ).credits;
        const gate = vi
          .spyOn(credits, "assertQuotaOr402")
          .mockRejectedValue(new HttpException({ code: "quota_exhausted" }, 402));
        const before = (await chatRows()).length;
        await expect(service.requestDirect(userId, chatId, body(), [], false)).resolves.toEqual({
          kind: "quota",
        });
        expect(await chatRows()).toHaveLength(before);
        gate.mockRestore();
      });

      it("con el tope en vuelo contesta full", async () => {
        const service = make(fake());
        for (let i = 0; i < MAX_CHAT_IN_FLIGHT; i++) {
          await service.requestFromChat(userId, chatId, body());
        }
        await expect(service.requestDirect(userId, chatId, body(), [], false)).resolves.toEqual({
          kind: "full",
        });
      });

      it("un chat ajeno no lanza: error", async () => {
        const service = make(fake());
        const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
        await expect(
          service.requestDirect(userId, randomUUID(), body(), [], false),
        ).resolves.toEqual({
          kind: "error",
        });
        errors.mockRestore();
      });
    });

    it("el GET trae una por propuesta, en el orden en que se pidieron", async () => {
      const service = make(fake());
      const otherChat = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
      const a = await service.requestFromChat(userId, otherChat, body());
      const b = await service.requestFromChat(userId, otherChat, body());
      const list = await service.chatGenerations(userId, otherChat);
      expect(list.map((g) => g.id)).toEqual([a.id, b.id]);
    });

    it("un chat ajeno es un 404: ni pedir ni leer, y no deja fila", async () => {
      const service = make(fake());
      const [other] = await dbService.db
        .insert(users)
        .values({ name: "Otra", email: `images-other-${randomUUID()}@test.local` })
        .returning({ id: users.id });
      try {
        const foreignChat = await dbService.runWithTenant(other!.id, async (tx) => {
          const [chat] = await tx
            .insert(chats)
            .values({ userId: other!.id })
            .returning({ id: chats.id });
          return chat!.id;
        });
        const before = (await chatRows()).length;
        await expect(service.requestFromChat(userId, foreignChat, body())).rejects.toMatchObject({
          status: 404,
        });
        await expect(service.chatGenerations(userId, foreignChat)).rejects.toMatchObject({
          status: 404,
        });
        expect(await chatRows()).toHaveLength(before);
        expect(enqueue).not.toHaveBeenCalled();
      } finally {
        await dbService.db.delete(users).where(eq(users.id, other!.id));
      }
    });

    it("sin cuota es un 402 sin fila; con esa propuesta en vuelo, el segundo click la ve", async () => {
      const { HttpException } = await import("@nestjs/common");
      const service = make(fake());
      const credits = (service as unknown as { credits: { assertQuotaOr402: () => Promise<void> } })
        .credits;
      const b = body();
      const first = await service.requestFromChat(userId, chatId, b);
      const gate = vi
        .spyOn(credits, "assertQuotaOr402")
        .mockRejectedValue(new HttpException({ code: "quota_exhausted" }, 402));
      const before = (await chatRows()).length;

      await expect(service.requestFromChat(userId, chatId, b)).resolves.toMatchObject({
        id: first.id,
      });
      await expect(service.requestFromChat(userId, chatId, body())).rejects.toMatchObject({
        status: 402,
      });
      expect(await chatRows()).toHaveLength(before);
      gate.mockRestore();
    });

    it("correr el job guarda la imagen con su chat, la cobra una vez y avisa lista", async () => {
      const service = make(fake());
      const b = body();
      const dto = await service.requestFromChat(userId, chatId, b);

      await service.run({ userId, cardId: null, batchId: dto.batchId });

      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ status: "succeeded" });
      const [asset] = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(assets).where(eq(assets.id, row!.assetId!)),
      );
      // Nace con su chat: Biblioteca la muestra con el título y "Abrir en el chat".
      expect(asset).toMatchObject({ cardId: null, chatId, source: "generated" });
      expect(await ledgerFor([row!.id])).toHaveLength(1);
      const events = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(aiUsageEvents).where(eq(aiUsageEvents.chatId, chatId)),
      );
      expect(events.length).toBeGreaterThan(0);
      const mine = (await service.chatGenerations(userId, chatId)).find(
        (g) => g.requestId === b.requestId,
      );
      expect(mine).toMatchObject({ status: "done", assetId: row!.assetId });

      // Borrada de Biblioteca después: eliminada, no fallida (sí se cobró).
      await dbService.runWithTenant(userId, (tx) =>
        tx.delete(assets).where(eq(assets.id, row!.assetId!)),
      );
      const after = (await service.chatGenerations(userId, chatId)).find(
        (g) => g.requestId === b.requestId,
      );
      expect(after).toMatchObject({ status: "deleted", assetId: null });
    });

    it("una del chat muerta no ocupa su candado: el siguiente click la da por fallida", async () => {
      const service = make(fake());
      const b = body();
      const old = await service.requestFromChat(userId, chatId, b);
      await dbService.runWithTenant(userId, (tx) =>
        tx
          .update(imageGenerations)
          .set({ createdAt: new Date(Date.now() - 6 * 60_000) })
          .where(eq(imageGenerations.id, old.id)),
      );
      const fresh = await service.requestFromChat(userId, chatId, b);
      expect(fresh.id).not.toBe(old.id);
      expect((await batchRows(old.batchId))[0]).toMatchObject({
        status: "failed",
        errorMessage: "se dio por muerta",
      });
    });

    it("tope por usuario: con tres del chat en vuelo, la cuarta propuesta es un 409 sin fila", async () => {
      const service = make(fake());
      for (let i = 0; i < MAX_CHAT_IN_FLIGHT; i++) {
        await service.requestFromChat(userId, chatId, body());
      }
      const before = (await chatRows()).length;
      await expect(service.requestFromChat(userId, chatId, body())).rejects.toMatchObject({
        status: 409,
      });
      expect(await chatRows()).toHaveLength(before);
      expect(enqueue).toHaveBeenCalledTimes(MAX_CHAT_IN_FLIGHT);
      // Biblioteca no cuenta en ese tope.
      await expect(
        service.requestLoose(userId, { description: "Una taza de café", aspectRatio: "1:1" }),
      ).resolves.toMatchObject({ origin: "library", status: "generating" });
    });

    it("doble clic con dos en vuelo: el segundo contesta la del primero, no el tope (review del PR 14)", async () => {
      const service = make(fake());
      for (let i = 0; i < MAX_CHAT_IN_FLIGHT - 1; i++) {
        await service.requestFromChat(userId, chatId, body());
      }
      const b = body();
      const [x, y] = await Promise.all([
        service.requestFromChat(userId, chatId, b),
        service.requestFromChat(userId, chatId, b),
      ]);
      expect(x.batchId).toBe(y.batchId);
      expect((await chatRows()).filter((r) => r.requestId === b.requestId)).toHaveLength(1);
    });

    it("una propuesta que ya salió se contesta: ni otra fila ni otro cobro (review del PR 14)", async () => {
      const service = make(fake());
      const b = body();
      const dto = await service.requestFromChat(userId, chatId, b);
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      enqueue.mockClear();

      const again = await service.requestFromChat(userId, chatId, b);

      expect(again).toMatchObject({ id: dto.id, status: "done" });
      expect(enqueue).not.toHaveBeenCalled();
      expect((await chatRows()).filter((r) => r.requestId === b.requestId)).toHaveLength(1);
      expect(await ledgerFor([dto.id])).toHaveLength(1);
    });

    // Post-F12 PR3: versiones en el bloque del chat.
    describe("versiones", () => {
      it("otra versión con la imagen lista: otra fila y otro job; el GET trae las dos", async () => {
        const service = make(fake());
        const b = body();
        const first = await service.requestFromChat(userId, chatId, b);
        await service.run({ userId, cardId: null, batchId: first.batchId });
        enqueue.mockClear();

        const second = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });

        expect(second.id).not.toBe(first.id);
        expect(second.status).toBe("generating");
        expect(enqueue).toHaveBeenCalledTimes(1);
        await service.run({ userId, cardId: null, batchId: second.batchId });
        const mine = (await service.chatGenerations(userId, chatId)).filter(
          (g) => g.requestId === b.requestId,
        );
        expect(mine.map((g) => [g.id, g.status])).toEqual([
          [first.id, "done"],
          [second.id, "done"],
        ]);
        // Cada versión se cobra una vez.
        expect(await ledgerFor([first.id, second.id])).toHaveLength(2);
      });

      it("otra versión dos veces a la vez: una fila en vuelo, la misma respuesta", async () => {
        const service = make(fake());
        const b = body();
        const first = await service.requestFromChat(userId, chatId, b);
        await service.run({ userId, cardId: null, batchId: first.batchId });
        enqueue.mockClear();

        const [x, y] = await Promise.all([
          service.requestFromChat(userId, chatId, { ...b, newVersion: true }),
          service.requestFromChat(userId, chatId, { ...b, newVersion: true }),
        ]);

        expect(x.id).toBe(y.id);
        expect(x.id).not.toBe(first.id);
        expect(enqueue).toHaveBeenCalledTimes(1);
      });

      it("el GET trae las versiones vivas y el último intento, no las fallidas viejas", async () => {
        const service = make(fake());
        const b = body();
        const v1 = await service.requestFromChat(userId, chatId, b);
        await service.run({ userId, cardId: null, batchId: v1.batchId });
        const failedOne = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await settleRow(failedOne.id, "failed");
        const v2 = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await service.run({ userId, cardId: null, batchId: v2.batchId });
        const last = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await settleRow(last.id, "failed");

        const ids = (await service.chatGenerations(userId, chatId))
          .filter((g) => g.requestId === b.requestId)
          .map((g) => g.id);
        expect(ids).toEqual([v1.id, v2.id, last.id]);
      });

      it("con una versión viva, la propuesta anterior la reusa aunque la última fallara o se borrara (review)", async () => {
        const service = make(fake());
        const b = body();
        const v1 = await service.requestFromChat(userId, chatId, b);
        await service.run({ userId, cardId: null, batchId: v1.batchId });
        const v2 = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await service.run({ userId, cardId: null, batchId: v2.batchId });
        const [v2row] = await batchRows(v2.batchId);
        await dbService.runWithTenant(userId, (tx) =>
          tx.delete(assets).where(eq(assets.id, v2row!.assetId!)),
        );
        const failed = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await settleRow(failed.id, "failed");
        enqueue.mockClear();

        expect(await service.currentForProposal(userId, chatId, b.requestId)).toMatchObject({
          id: v1.id,
          status: "done",
        });
        const result = await service.requestDirect(userId, chatId, b, ["generating", "done"], true);
        expect(result).toMatchObject({ kind: "reused", generation: { id: v1.id } });
        expect(enqueue).not.toHaveBeenCalled();
      });

      it("elegir una versión la guarda y avisa; una ajena, fallida o de otro chat es un 404", async () => {
        const service = make(fake());
        const b = body();
        const v1 = await service.requestFromChat(userId, chatId, b);
        await service.run({ userId, cardId: null, batchId: v1.batchId });
        const failed = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
        await settleRow(failed.id, "failed");

        const chosen = await service.chooseChatVersion(userId, chatId, v1.id);
        expect(chosen).toMatchObject({ id: v1.id, status: "done" });
        expect(chosen.chosenAt).not.toBeNull();

        await expect(service.chooseChatVersion(userId, chatId, failed.id)).rejects.toThrow(
          /No encontramos esa versión/,
        );
        await expect(service.chooseChatVersion(userId, chatId, randomUUID())).rejects.toThrow(
          /No encontramos esa versión/,
        );
        const otherChat = await dbService.runWithTenant(userId, async (tx) => {
          const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
          return chat!.id;
        });
        await expect(service.chooseChatVersion(userId, otherChat, v1.id)).rejects.toThrow(
          /No encontramos esa versión/,
        );
      });
    });

    it("pedir a un chat que ya no existe es un 404, no un 500 por la FK", async () => {
      const service = make(fake());
      const gone = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
      // El chequeo de dueño pasa; el chat se borra antes del insert.
      const owned = vi
        .spyOn(service as unknown as { assertChatOwned: () => Promise<void> }, "assertChatOwned")
        .mockResolvedValue(undefined);
      await dbService.runWithTenant(userId, (tx) => tx.delete(chats).where(eq(chats.id, gone)));
      await expect(service.requestFromChat(userId, gone, body())).rejects.toMatchObject({
        status: 404,
      });
      owned.mockRestore();
    });

    it("la misma propuesta mandada a otro chat no contesta la del primero", async () => {
      const service = make(fake());
      const otherChat = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
      const b = body();
      const first = await service.requestFromChat(userId, chatId, b);
      // La llave ya está en vuelo en el primer chat: el índice la rechaza, y
      // el segundo chat no recibe la generación ajena.
      await expect(service.requestFromChat(userId, otherChat, b)).rejects.toMatchObject({
        status: 409,
      });
      expect((await service.chatGenerations(userId, otherChat)).map((g) => g.id)).not.toContain(
        first.id,
      );
    });

    it("si el chat se borra mientras se dibuja, la imagen se guarda sin chat y se cobra", async () => {
      let doomed = "";
      class DeletesChatWhileDrawing extends FakeImageProvider {
        override async generate(request: ImageRequest): Promise<ImageResult> {
          await dbService.runWithTenant(userId, (tx) =>
            tx.delete(chats).where(eq(chats.id, doomed)),
          );
          return super.generate(request);
        }
      }
      doomed = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
      const service = make({ generators: [new DeletesChatWhileDrawing()] });
      const dto = await service.requestFromChat(userId, doomed, body());

      await service.run({ userId, cardId: null, batchId: dto.batchId });

      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ status: "succeeded", chatId: null });
      const [asset] = await dbService.runWithTenant(userId, (tx) =>
        tx.select().from(assets).where(eq(assets.id, row!.assetId!)),
      );
      expect(asset).toMatchObject({ chatId: null, cardId: null });
      expect(await ledgerFor([row!.id])).toHaveLength(1);
    });

    it("borrar el chat deja la imagen y su fila (SET NULL), sin romper el check", async () => {
      const service = make(fake());
      const doomed = await dbService.runWithTenant(userId, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
        return chat!.id;
      });
      const dto = await service.requestFromChat(userId, doomed, body());
      await service.run({ userId, cardId: null, batchId: dto.batchId });
      await dbService.runWithTenant(userId, (tx) => tx.delete(chats).where(eq(chats.id, doomed)));
      const [row] = await batchRows(dto.batchId);
      expect(row).toMatchObject({ origin: "chat", chatId: null, status: "succeeded" });
      expect(row!.requestId).toBe(dto.requestId);
    });

    // Pulido post-F12.7: la imagen de la que parte. Lo que se cuida: que el
    // generador la reciba por todos los caminos, y que si ya no está no se
    // dibuje de cero, no se cobre y se diga.
    describe("con imagen de partida", () => {
      const FOTO = solidPng(60, 40, [200, 30, 30]);

      /** Un adjunto del chat, enviado (salvo `sent: false`), con sus bytes. */
      async function attach(
        over: Partial<typeof messageAttachments.$inferInsert> & { sent?: boolean } = {},
      ): Promise<string> {
        const { sent = true, ...values } = over;
        const storageKey = `adjuntos/${randomUUID()}.png`;
        await storage.put(storageKey, FOTO);
        return dbService.runWithTenant(userId, async (tx) => {
          const inChat = values.chatId ?? chatId;
          let messageId: string | null = null;
          if (sent) {
            const [message] = await tx
              .insert(messages)
              .values({ chatId: inChat, userId, role: "user", parts: [] })
              .returning({ id: messages.id });
            messageId = message!.id;
          }
          const [row] = await tx
            .insert(messageAttachments)
            .values({
              userId,
              chatId: inChat,
              messageId,
              kind: "image",
              filename: "taza.png",
              mimeType: "image/png",
              sizeBytes: FOTO.length,
              storageKey,
              width: 60,
              height: 40,
              tokenEstimate: 100,
              ...values,
            })
            .returning({ id: messageAttachments.id });
          return row!.id;
        });
      }

      /** La propuesta, guardada en el mensaje del asistente como la deja la tool. */
      async function propose(reference: ImageReference | undefined, inChat = chatId, b = body()) {
        await dbService.runWithTenant(userId, (tx) =>
          tx.insert(messages).values({
            chatId: inChat,
            userId,
            role: "assistant",
            parts: [
              { type: "text", text: "Te propongo esto:" },
              {
                type: `tool-${CREATE_IMAGE_TOOL_NAME}`,
                toolCallId: "c1",
                state: "output-available",
                input: {},
                output: {
                  proposalId: b.requestId,
                  description: b.description,
                  aspectRatio: b.aspectRatio,
                  proposedAt: new Date().toISOString(),
                  ...(reference ? { reference } : {}),
                },
              },
            ],
          }),
        );
        return b;
      }

      const removeAttachment = (id: string) =>
        dbService.runWithTenant(userId, (tx) =>
          tx.delete(messageAttachments).where(eq(messageAttachments.id, id)),
        );

      const run = (service: ServiceType, batchId: string) =>
        service.run({ userId, cardId: null, batchId });

      it("editar un adjunto: el generador recibe la foto y la orden, y la fila lo guarda", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const attachmentId = await attach({ description: "Una taza roja" });
        const b = await propose({ use: "edit", attachmentId });

        const dto = await service.requestFromChat(userId, chatId, b);
        await run(service, dto.batchId);

        expect(provider.requests).toHaveLength(1);
        expect(provider.requests[0]!.prompt).toBe(composeEditPrompt(b.description));
        expect(provider.requests[0]!.references?.[0]?.mediaType).toBe("image/png");
        expect(Buffer.from(provider.requests[0]!.references![0]!.data).equals(FOTO)).toBe(true);
        const [row] = await batchRows(dto.batchId);
        expect(row).toMatchObject({
          kind: "edit",
          status: "succeeded",
          referenceUse: "edit",
          referenceAttachmentId: attachmentId,
          parentAssetId: null,
          description: b.description,
          instruction: b.description,
          style: null,
        });
        const [asset] = await dbService.runWithTenant(userId, (tx) =>
          tx.select().from(assets).where(eq(assets.id, row!.assetId!)),
        );
        // El alt es lo que se ve, no la orden.
        expect((asset!.metadata as { alt?: string }).alt).toBe("Una taza roja");
        expect(await ledgerFor([row!.id])).toHaveLength(1);
      });

      it("inspirarse: la recibe con el prompt de estilo, sin el de la voz, y no es una edición", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const attachmentId = await attach();
        const b = await propose({ use: "inspire", attachmentId });

        const dto = await service.requestFromChat(userId, chatId, b);
        await run(service, dto.batchId);

        expect(provider.requests[0]!.references).toBeDefined();
        expect(provider.requests[0]!.prompt).toBe(composeInspiredPrompt(b.description, null));
        const [row] = await batchRows(dto.batchId);
        expect(row).toMatchObject({
          kind: "generate",
          referenceUse: "inspire",
          referenceAttachmentId: attachmentId,
          instruction: null,
          style: null,
        });
      });

      it("una imagen generada en el chat: viaja y queda como su padre", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const first = await service.requestFromChat(userId, chatId, body());
        await run(service, first.batchId);
        const [source] = await batchRows(first.batchId);

        const b = await propose({ use: "edit", assetId: source!.assetId! });
        const dto = await service.requestFromChat(userId, chatId, b);
        await run(service, dto.batchId);

        expect(provider.requests[1]!.references).toBeDefined();
        const [row] = await batchRows(dto.batchId);
        expect(row).toMatchObject({
          kind: "edit",
          status: "succeeded",
          parentAssetId: source!.assetId,
          referenceUse: "edit",
          referenceAttachmentId: null,
        });
      });

      // Cuatro pedidos completos: con la base por el túnel pasa de 30 s.
      it(
        "reintentar, otra versión y con otro generador la repiten",
        { timeout: 90_000 },
        async () => {
          const uno = new FakeImageProvider();
          const dos = new FakeImageProvider();
          const service = make({ generators: [uno, dos] });
          const b = await propose({ use: "edit", attachmentId: await attach() });

          const first = await service.requestFromChat(userId, chatId, b);
          await settleRow(first.id, "failed");
          const retry = await service.requestFromChat(userId, chatId, b);
          await run(service, retry.batchId);
          const version = await service.requestFromChat(userId, chatId, { ...b, newVersion: true });
          await run(service, version.batchId);
          const other = await service.requestFromChat(userId, chatId, {
            ...b,
            newVersion: true,
            generator: G2,
          });
          await run(service, other.batchId);

          expect(uno.requests).toHaveLength(2);
          expect(dos.requests).toHaveLength(1);
          for (const request of [...uno.requests, ...dos.requests]) {
            expect(request.references).toBeDefined();
          }
        },
      );

      it("la directa la recibe de la tool, y al repetirse usa la de su fila", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const attachmentId = await attach();
        // Su mensaje todavía no se guarda: no hay part que leer.
        const b = body();
        const out = await service.requestDirect(userId, chatId, b, ["generating"], false, {
          use: "edit",
          attachmentId,
        });
        expect(out.kind).toBe("started");
        const [first] = (await chatRows()).filter((r) => r.requestId === b.requestId);
        expect(first).toMatchObject({ referenceUse: "edit", referenceAttachmentId: attachmentId });
        await settleRow(first!.id, "failed");

        const retry = await service.requestFromChat(userId, chatId, { ...b, withReference: true });
        await run(service, retry.batchId);
        expect(provider.requests[0]!.references).toBeDefined();
      });

      it("reusar una directa contesta la imagen de la que partió, no la que se pide ahora", async () => {
        const service = make(fake());
        const suya = { use: "edit", attachmentId: await attach() } as const;
        const b = body();
        await service.requestDirect(userId, chatId, b, [], false, suya);
        const again = () => service.requestDirect(userId, chatId, b, ["generating"], false, null);
        expect(await again()).toMatchObject({ kind: "reused", reference: suya });

        // Se borró: el part queda sin ella, y «Otra versión» no la dibuja de cero.
        await removeAttachment(suya.attachmentId);
        expect(await again()).toMatchObject({ kind: "reused", reference: null });
        const [row] = (await chatRows()).filter((r) => r.requestId === b.requestId);
        await settleRow(row!.id, "failed");
        const guardada = await propose(undefined, chatId, b);
        await expect(service.requestFromChat(userId, chatId, guardada)).rejects.toMatchObject({
          status: 410,
        });
      });

      it("borrada antes de pedirla: 410, sin fila ni job", async () => {
        const service = make(fake());
        const attachmentId = await attach();
        const b = await propose({ use: "edit", attachmentId });
        await removeAttachment(attachmentId);

        await expect(service.requestFromChat(userId, chatId, b)).rejects.toMatchObject({
          status: 410,
        });
        expect((await chatRows()).filter((r) => r.requestId === b.requestId)).toHaveLength(0);
        expect(enqueue).not.toHaveBeenCalled();
        // La directa no lanza: se lo dice al asistente.
        const direct = await service.requestDirect(userId, chatId, body(), [], false, {
          use: "edit",
          attachmentId,
        });
        expect(direct).toEqual({ kind: "reference-gone" });
      });

      it("borrada después de una falla: la fila perdió su id y tampoco dibuja de cero", async () => {
        const service = make(fake());
        const attachmentId = await attach();
        const b = body();
        await service.requestDirect(userId, chatId, b, [], false, { use: "edit", attachmentId });
        const [first] = (await chatRows()).filter((r) => r.requestId === b.requestId);
        await settleRow(first!.id, "failed");
        await removeAttachment(attachmentId);
        await expect(service.requestFromChat(userId, chatId, b)).rejects.toMatchObject({
          status: 410,
        });
      });

      it("borrada entre pedir y dibujar: falla sin llamar al generador ni cobrar", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const attachmentId = await attach();
        const b = await propose({ use: "inspire", attachmentId });
        const dto = await service.requestFromChat(userId, chatId, b);
        await removeAttachment(attachmentId);

        await run(service, dto.batchId);

        expect(provider.requests).toHaveLength(0);
        const [row] = await batchRows(dto.batchId);
        expect(row).toMatchObject({ status: "failed", referenceAttachmentId: null });
        expect(await ledgerFor([row!.id])).toHaveLength(0);
      });

      it("de otro chat, sin enviar o que no es imagen: 410", async () => {
        const service = make(fake());
        const otherChat = await dbService.runWithTenant(userId, async (tx) => {
          const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
          return chat!.id;
        });
        for (const attachmentId of [
          await attach({ chatId: otherChat }),
          await attach({ sent: false }),
          await attach({ kind: "pdf", filename: "menu.pdf", mimeType: "application/pdf" }),
          randomUUID(),
        ]) {
          const b = await propose({ use: "edit", attachmentId });
          await expect(service.requestFromChat(userId, chatId, b)).rejects.toMatchObject({
            status: 410,
          });
        }
        expect(enqueue).not.toHaveBeenCalled();
      });

      it("clic antes de que se guarde el mensaje: 409, no la dibuja de cero", async () => {
        const service = make(fake());
        const b = body();
        await expect(
          service.requestFromChat(userId, chatId, { ...b, withReference: true }),
        ).rejects.toMatchObject({ status: 409 });
        expect((await chatRows()).filter((r) => r.requestId === b.requestId)).toHaveLength(0);
      });

      it("una propuesta sin imagen de partida se sigue dibujando de cero", async () => {
        const provider = new FakeImageProvider();
        const service = make({ generators: [provider] });
        const b = await propose(undefined);
        const dto = await service.requestFromChat(userId, chatId, b);
        await run(service, dto.batchId);
        expect(provider.requests[0]!.references).toBeUndefined();
        expect((await batchRows(dto.batchId))[0]).toMatchObject({
          kind: "generate",
          referenceUse: null,
        });
      });
    });
  });
});

describe("composeInspiredPrompt", () => {
  it("manda el estilo de la imagen, no el de la voz ni uno del catálogo", () => {
    const voice = { niche: ["café"], imageStyle: "ilus" } as Parameters<
      typeof composeInspiredPrompt
    >[1];
    const prompt = composeInspiredPrompt("Un patio con buganvilias", voice);
    expect(prompt).toContain("mismo estilo visual que la imagen adjunta");
    expect(prompt).toContain("Qué se ve: Un patio con buganvilias");
    expect(prompt).toContain("café");
    expect(prompt).toContain(ONLY_REQUESTED_TEXT);
    expect(prompt).not.toContain(STYLE_LEAD);
  });
});

describe("withStyleReferences", () => {
  it("dice cuántas van, que son solo de estilo, y deja el prompt completo después", () => {
    const prompt = composeImagePrompt("Una libreta abierta", null, "ilus");
    const three = withStyleReferences(prompt, 3);
    expect(three).toMatch(/^Las 3 imágenes adjuntas son otros slides/);
    expect(three).toContain("No copies su sujeto");
    // La descripción manda sobre el estilo, también con referencias.
    expect(three).toContain("salvo que la descripción pida otro estilo");
    expect(three.endsWith(prompt)).toBe(true);
    expect(withStyleReferences(prompt, 1)).toMatch(/^La imagen adjunta es otro slide.*Úsala/);
  });

  it("sin referencias, el prompt no cambia", () => {
    expect(withStyleReferences("Una libreta", 0)).toBe("Una libreta");
  });

  it("con la que eligió el creator, cada una lleva su papel", () => {
    const prompt = composeInspiredPrompt("Una libreta abierta", null);
    // Sola no hace falta aclarar nada: el prompt ya habla de «la imagen adjunta».
    expect(withStyleReferences(prompt, 0, { chosen: true })).toBe(prompt);
    const two = withStyleReferences(prompt, 2, { chosen: true });
    expect(two).toMatch(/^La primera imagen adjunta es la que eligió el creador/);
    expect(two).toContain("Las otras 2 son slides de este mismo carrusel");
    expect(two).toContain("No copies de ninguna su sujeto");
    expect(two.endsWith(prompt)).toBe(true);
    expect(withStyleReferences(prompt, 1, { chosen: true })).toContain("La segunda es otro slide");
  });
});

describe("composeImagePrompt", () => {
  it("suma el nicho y el estilo por defecto, condicionado", () => {
    const prompt = composeImagePrompt("Taza de café", { niche: ["cafetería"], vertical: null });
    expect(prompt).toContain("Taza de café");
    expect(prompt).toContain("creador de contenido de cafetería");
    // El estilo abre el prompt: al final lo perdía contra la escena.
    expect(prompt.startsWith(`${STYLE_LEAD} ${imageStyleDef("foto").prompt}`)).toBe(true);
    expect(prompt.indexOf("Taza de café")).toBeGreaterThan(prompt.indexOf(STYLE_LEAD));
  });

  it("F10.6: usa el estilo de la voz, y el de la imagen gana sobre el de la voz", () => {
    const voz = { niche: [], vertical: null, imageStyle: "neo" };
    expect(composeImagePrompt("Taza", voz)).toContain(imageStyleDef("neo").prompt);
    const conOverride = composeImagePrompt("Taza", voz, "pop");
    expect(conOverride).toContain(imageStyleDef("pop").prompt);
    expect(conOverride).not.toContain(imageStyleDef("neo").prompt);
  });

  it("todos los estilos llevan el encuadre y el texto solo si se pide", () => {
    for (const style of IMAGE_STYLE_IDS) {
      const prompt = composeImagePrompt("Taza", null, style);
      expect(prompt).toContain(FULL_BLEED);
      expect(prompt).toContain(SUBJECT_SAFE);
      expect(prompt).toContain(ONLY_REQUESTED_TEXT);
    }
  });

  it("pulido post-F12.7: no pide margen (Gemini lo dibujaba como paspartú) ni prohíbe el texto", () => {
    const prompt = composeImagePrompt("Un letrero que diga «Abierto»", null);
    expect(prompt).not.toMatch(/margen alrededor/i);
    expect(prompt).not.toMatch(/^Sin texto/m);
  });

  it("F10.6: un estilo guardado que ya no existe cae al de siempre", () => {
    const prompt = composeImagePrompt("Taza", {
      niche: [],
      vertical: null,
      imageStyle: "retirado",
    });
    expect(prompt).toContain(imageStyleDef("foto").prompt);
  });

  it("un estilo que salió del catálogo se dibuja con el que lo reemplazó", () => {
    const prompt = composeImagePrompt("Taza", { niche: [], vertical: null, imageStyle: "bento" });
    expect(prompt).toContain(imageStyleDef("material").prompt);
  });

  it("sin voz de marca no inventa un nicho", () => {
    expect(composeImagePrompt("Taza", null)).not.toContain("creador de contenido de");
  });
});

describe("composeStyleConvertPrompt", () => {
  it("lleva el prompt del estilo del catálogo y pide conservar la escena", () => {
    const prompt = composeStyleConvertPrompt("neo");
    expect(prompt).toContain(imageStyleDef("neo").prompt);
    expect(prompt).toContain("Conserva la escena");
    // Convertir cambia la técnica, no el mensaje: el texto del slide se queda.
    expect(prompt).toContain("Conserva tal cual el texto que ya tenga");
  });
});

describe("composeEditPrompt", () => {
  it("pide conservar lo que no se pidió cambiar", () => {
    const prompt = composeEditPrompt("  Hazla más cálida ");
    expect(prompt.startsWith("Hazla más cálida")).toBe(true);
    expect(prompt).toContain("Conserva todo lo que no se pidió cambiar");
  });

  it("pulido post-F12.7: un texto pedido no choca con la cola, y no reencuadra la foto", () => {
    const prompt = composeEditPrompt("Ponle un letrero que diga «Abierto»");
    expect(prompt).toContain("que la instrucción no pida");
    expect(prompt).not.toMatch(/Sin texto/);
    // No agrega marcos, pero tampoco quita el que la foto ya traiga (una polaroid).
    expect(prompt).toContain(EDIT_NO_NEW_FRAME);
    expect(prompt).not.toContain(FULL_BLEED);
    // «Hacia el centro» invitaría a mover el sujeto de la foto que se edita.
    expect(prompt).not.toContain(SUBJECT_SAFE);
  });
});

describe("nearestAspect", () => {
  it("una foto 3:2 se edita como la proporción más cercana que usa la red", () => {
    expect(nearestAspect(1536, 1024, ["16:9", "1:1"])).toBe("16:9");
    expect(nearestAspect(1536, 1024, ["4:5", "1:1"])).toBe("1:1");
    expect(nearestAspect(928, 1152, ["4:5", "1:1"])).toBe("4:5");
  });
});

describe("fitToAspect", () => {
  const png = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: "#cc88aa" } })
      .png()
      .toBuffer();

  it("recorta el 2:3 de gpt-image a 4:5, centrado y sin reescalar", async () => {
    const out = await fitToAspect(new Uint8Array(await png(1024, 1536)), "4:5");
    const { width, height } = await sharp(out).metadata();
    expect([width, height]).toEqual([1024, 1280]);
  });

  it("deja pasar lo que ya viene en la proporción (Gemini, 928×1152)", async () => {
    const input = new Uint8Array(await png(928, 1152));
    expect(await fitToAspect(input, "4:5")).toBe(input);
  });

  it("recorta a lo ancho cuando sobra ancho (3:2 → 1:1)", async () => {
    const out = await fitToAspect(new Uint8Array(await png(1536, 1024)), "1:1");
    const { width, height } = await sharp(out).metadata();
    expect([width, height]).toEqual([1024, 1024]);
  });
});

describe("shrinkReference", () => {
  const png = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: "#cc88aa" } })
      .png()
      .toBuffer();

  it("deja la referencia en 768 px de lado mayor, y no agranda una chica", async () => {
    const big = await shrinkReference(new Uint8Array(await png(1024, 1280)));
    expect(big.mediaType).toBe("image/jpeg");
    expect(await sharp(big.data).metadata()).toMatchObject({ format: "jpeg", height: 768 });
    const small = await shrinkReference(new Uint8Array(await png(64, 80)));
    expect(await sharp(small.data).metadata()).toMatchObject({ width: 64, height: 80 });
  });
});
