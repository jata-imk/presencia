import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it as base, vi, type MockInstance } from "vitest";
import {
  slidesOf,
  type AppActionInput,
  type AppActionOutput,
  type CardContent,
  type CardImageJob,
  type SocialNetwork,
} from "@presencia/shared";
import type { AssistantActionsService } from "../assistant-actions/assistant-actions.service.js";
import type { AttachmentsService } from "../attachments/attachments.service.js";
import { LocalAssetStorage } from "../assets/asset-storage.js";
import type { DbService } from "../db/db.service.js";
import {
  assets,
  assistantActions,
  chats,
  messageAttachments,
  messages,
  publicationCards,
  toolPermissions,
  users,
} from "../db/schema.js";
import { solidPng } from "../images/fake-image.provider.js";
import { referenceFinder } from "../images/find-reference.js";
import { PublishingUnavailableError } from "../publishing/errors.js";
import { FakePublishingProvider } from "../publishing/fake.provider.js";
import { sinWorkerDeReconciliacion } from "../test-support/guarda-cron-dev.js";
import type { CardsRepository } from "./cards.repository.js";

// Programar, generar y poner fotos desde el chat (F12.9 PR6, ADR-033) contra Postgres
// real: que nada salga sin el botón, que una tarjeta vieja no mueva lo que ya cambió,
// y que las fotos queden en su slide. El generador va de mentira: la cuota y el
// trabajo los prueba image-generation.service.spec.ts.
//
// Corren a la vez, cada una con su cuenta (chat-actions.spec.ts).

const TEXTO = {
  archetype: "text_first",
  body: "Dejé de dar descuentos.",
  hashtags: [],
  assetIds: [],
} as CardContent;
const VISUAL = {
  archetype: "visual_first",
  caption: "Tu primera taza.",
  hashtags: [],
  imagePrompt: "Una taza",
  assetIds: [],
} as CardContent;
const generando = (): CardImageJob => ({
  id: randomUUID(),
  status: "generating",
  kind: "generate",
  aspectRatio: "4:5",
  style: "foto",
  assetIds: [],
  startedAt: new Date().toISOString(),
});
const PNG = solidPng(40, 50, [200, 80, 120]);
const MANANA = { fecha: "", hora: "19:00" };

let db: DbService;
let cardsRepo: CardsRepository;
let attachments: AttachmentsService;
let storageDir: string;
let connect: (userId: string, network: SocialNetwork) => Promise<{ id: string }>;
let wire: () => {
  service: AssistantActionsService;
  schedule: MockInstance<FakePublishingProvider["schedule"]>;
  images: {
    quote: ReturnType<typeof vi.fn>;
    request: ReturnType<typeof vi.fn>;
    config: ReturnType<typeof vi.fn>;
  };
};
const usuarios: string[] = [];

async function account() {
  const [user] = await db.db
    .insert(users)
    .values({ name: "Publicar", email: `publicar-${randomUUID()}@test.local` })
    .returning({ id: users.id });
  const userId = user!.id;
  usuarios.push(userId);
  const { service, schedule, images } = wire();
  const addChat = () =>
    db.runWithTenant(userId, async (tx) => {
      const [chat] = await tx.insert(chats).values({ userId }).returning({ id: chats.id });
      return chat!.id;
    });
  const [chatId] = await Promise.all([
    addChat(),
    connect(userId, "linkedin"),
    connect(userId, "instagram"),
  ]);
  const findImage = referenceFinder({
    earlier: [],
    findAttachment: (ref) => attachments.findForReference(userId, chatId, ref),
  });
  return {
    userId,
    chatId,
    service,
    schedule,
    images,
    addChat,
    addCard: async (content: CardContent, network: SocialNetwork, chat: string = chatId) =>
      (
        await db.runWithTenant(userId, (tx) =>
          cardsRepo.insertCard(tx, { userId, chatId: chat, network, content }),
        )
      ).id,
    cardOf: (id: string) =>
      db.runWithTenant(userId, async (tx) => {
        const [row] = await tx.select().from(publicationCards).where(eq(publicationCards.id, id));
        return { ...row!, content: row!.content as CardContent };
      }),
    patchCard: (id: string, values: Partial<typeof publicationCards.$inferInsert>) =>
      db.runWithTenant(userId, (tx) =>
        tx.update(publicationCards).set(values).where(eq(publicationCards.id, id)),
      ),
    actionOf: (id: string) =>
      db.runWithTenant(userId, async (tx) => {
        const [row] = await tx.select().from(assistantActions).where(eq(assistantActions.id, id));
        return row!;
      }),
    allow: (toolKey: string, mode: "always" | "ask" | "never") =>
      db.runWithTenant(userId, (tx) =>
        tx.insert(toolPermissions).values({ userId, toolKey, mode }),
      ),
    /** Una foto ya enviada en un mensaje del chat. */
    photo: async (filename = "taza.jpg", chat: string = chatId) => {
      const { id } = await attachments.upload({ userId, chatId: chat, data: PNG, filename });
      await db.runWithTenant(userId, async (tx) => {
        const messageId = randomUUID();
        await tx
          .insert(messages)
          .values({ id: messageId, chatId: chat, userId, role: "user", parts: [] });
        await tx.update(messageAttachments).set({ messageId }).where(eq(messageAttachments.id, id));
      });
      return id;
    },
    sourceOf: (assetId: string) =>
      db.runWithTenant(userId, async (tx) => {
        const [row] = await tx.select().from(assets).where(eq(assets.id, assetId));
        return (row!.metadata as { fromAttachmentId?: string }).fromAttachmentId;
      }),
    ask: (
      input: Partial<AppActionInput>,
      { ordered = true, accepted = [] as string[], regenerated = false } = {},
    ): Promise<AppActionOutput> =>
      service.request(
        userId,
        chatId,
        { accion: "programar_borrador", pedido: "Prográmalo", ...input },
        { messageId: randomUUID(), ordered, accepted, regenerated, findImage },
      ),
  };
}

const it = base.extend<{ t: Awaited<ReturnType<typeof account>> }>({
  // eslint-disable-next-line no-empty-pattern
  t: async ({}, use) => use(await account()),
});

const idOf = (output: AppActionOutput) => {
  if (!("accionId" in output)) throw new Error(`Sin tarjeta: ${JSON.stringify(output)}`);
  return output.accionId;
};

describe.concurrent("Acciones del asistente en las publicaciones", { timeout: 40_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    await sinWorkerDeReconciliacion();
    // En dos días: ninguna corrida cruza la medianoche ni llega a los 5 minutos.
    MANANA.fecha = new Date(Date.now() + 2 * 24 * 60 * 60_000).toISOString().slice(0, 10);

    const [
      { DbService },
      { ActionRegistry },
      { AssistantActionsRepository },
      { AssistantActionsService },
      { AssetsRepository },
      { AssetsService },
      { AttachmentsRepository },
      { AttachmentsService },
      { ChannelsRepository },
      { ChannelsService },
      { ProfileRepository },
      { DraftImagesAction },
      { CardMediaService },
      { CardsRepository },
      { CardsService },
      { DraftPhotoAction },
      { ScheduleAction },
    ] = await Promise.all([
      import("../db/db.service.js"),
      import("../assistant-actions/action-registry.js"),
      import("../assistant-actions/assistant-actions.repository.js"),
      import("../assistant-actions/assistant-actions.service.js"),
      import("../assets/assets.repository.js"),
      import("../assets/assets.service.js"),
      import("../attachments/attachments.repository.js"),
      import("../attachments/attachments.service.js"),
      import("../channels/channels.repository.js"),
      import("../channels/channels.service.js"),
      import("../profile/profile.repository.js"),
      import("../images/draft-images-action.js"),
      import("./card-media.service.js"),
      import("./cards.repository.js"),
      import("./cards.service.js"),
      import("./draft-photo-action.js"),
      import("./schedule-action.js"),
    ]);
    storageDir = await mkdtemp(path.join(tmpdir(), "presencia-acciones-"));
    db = new DbService();
    cardsRepo = new CardsRepository();
    const storage = new LocalAssetStorage(storageDir);
    const assetsService = new AssetsService(db, new AssetsRepository(), storage);
    attachments = new AttachmentsService(db, new AttachmentsRepository(), storage);
    const media = new CardMediaService(db, cardsRepo, assetsService, attachments);
    const channelsRepo = new ChannelsRepository();
    connect = (userId, network) =>
      db.runWithTenant(userId, (tx) =>
        channelsRepo.insertAccount(tx, {
          userId,
          network,
          providerRef: `pf_${randomUUID()}`,
          displayName: "Taller Nube",
        }),
      );
    wire = () => {
      const provider = new FakePublishingProvider();
      const registry = new ActionRegistry();
      const cards = new CardsService(db, cardsRepo, channelsRepo, provider, assetsService);
      const channels = new ChannelsService(db, channelsRepo, provider, cardsRepo);
      const images = {
        config: vi.fn(() => Promise.resolve({ generators: [], defaultGenerator: "g" })),
        quote: vi.fn((_userId: string, count: number) =>
          Promise.resolve({ count, percent: count * 2, quota: null as object | null }),
        ),
        request: vi.fn(() => Promise.resolve({})),
      };
      new ScheduleAction(
        registry,
        cards,
        media,
        channels,
        new ProfileRepository(db),
      ).onModuleInit();
      new DraftPhotoAction(registry, cards, media).onModuleInit();
      new DraftImagesAction(registry, cards, images as never).onModuleInit();
      return {
        service: new AssistantActionsService(db, new AssistantActionsRepository(), registry),
        schedule: vi.spyOn(provider, "schedule"),
        images,
      };
    };
  }, 30_000);

  afterAll(async () => {
    if (usuarios.length > 0) await db.db.delete(users).where(inArray(users.id, usuarios));
    await db.onModuleDestroy();
    await rm(storageDir, { recursive: true, force: true });
  }, 30_000);

  // ── Programar ─────────────────────────────────────────────────────

  it("solo el botón programa: ni «Siempre» ni un «sí» escrito", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    await t.allow("programar_borrador", "always");
    const output = await t.ask(MANANA);
    expect(output).toMatchObject({ estado: "propuesta", cardId });
    const id = idOf(output);
    expect(await t.ask(MANANA, { accepted: [id] })).toMatchObject({ estado: "propuesta" });
    expect(await t.service.confirmByReply(t.userId, id)).toMatchObject({ estado: "propuesta" });
    expect((await t.cardOf(cardId)).status).toBe("draft");
    expect(t.schedule).not.toHaveBeenCalled();

    // Dos clics a la vez: una sola publicación.
    await Promise.all([t.service.confirm(t.userId, id), t.service.confirm(t.userId, id)]);
    expect(t.schedule).toHaveBeenCalledTimes(1);
    const card = await t.cardOf(cardId);
    expect(card.status).toBe("scheduled");
    expect(await t.actionOf(id)).toMatchObject({
      status: "done",
      link: `/calendario?d=${MANANA.fecha}`,
    });
  });

  it("mueve una programada, y la tarjeta de antes ya no la toca", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    await t.service.confirm(t.userId, idOf(await t.ask(MANANA)));
    const vieja = idOf(await t.ask({ hora: "20:00", borrador: cardId }));
    const nueva = idOf(await t.ask({ hora: "21:00", borrador: cardId }));
    expect(await t.service.confirm(t.userId, nueva)).toMatchObject({
      status: "done",
      result: expect.stringContaining("Moví tu publicación") as string,
    });
    const { scheduledAt } = await t.cardOf(cardId);
    expect(await t.service.confirm(t.userId, vieja)).toMatchObject({
      status: "failed",
      result: expect.stringContaining("cambió desde que te dejé esta tarjeta") as string,
    });
    expect((await t.cardOf(cardId)).scheduledAt).toEqual(scheduledAt);
  });

  it("un choque que la tarjeta no decía no programa; uno que sí decía, sí", async ({ t }) => {
    const [una, otra] = [
      await t.addCard(TEXTO, "linkedin"),
      await t.addCard({ ...TEXTO, body: "Otra" } as CardContent, "linkedin"),
    ];
    const primera = idOf(await t.ask({ ...MANANA, borrador: una }));
    const segunda = idOf(await t.ask({ ...MANANA, borrador: otra }));
    await t.service.confirm(t.userId, primera);
    expect(await t.service.confirm(t.userId, segunda)).toMatchObject({
      status: "failed",
      result: expect.stringContaining("esa misma hora") as string,
    });
    expect((await t.cardOf(otra)).status).toBe("draft");

    const avisada = await t.ask({ ...MANANA, borrador: otra });
    expect(avisada).toMatchObject({
      resumen: expect.stringContaining("Ya tienes otra en LinkedIn a esa misma hora") as string,
    });
    expect(await t.service.confirm(t.userId, idOf(avisada))).toMatchObject({ status: "done" });
  });

  it("con la imagen a medias no programa; ya lista, la misma tarjeta sirve", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    await t.patchCard(cardId, {
      imageJob: generando(),
    });
    const id = idOf(await t.ask(MANANA));
    expect(await t.service.confirm(t.userId, id)).toMatchObject({
      status: "failed",
      result: expect.stringContaining("todavía se está generando") as string,
    });
    expect((await t.cardOf(cardId)).status).toBe("draft");

    await t.patchCard(cardId, { imageJob: null });
    expect(await t.ask({ accion: "poner_imagen", imagenes: [await t.photo()] })).toMatchObject({
      estado: "hecha",
    });
    expect(await t.service.confirm(t.userId, id)).toMatchObject({ status: "done" });
  });

  it("si la cancela mientras la red contesta, no dice que quedó programada", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    t.schedule.mockImplementation(async () => {
      await t.patchCard(cardId, { status: "draft", scheduledAt: null });
      return { providerRef: randomUUID() };
    });
    expect(await t.service.confirm(t.userId, idOf(await t.ask(MANANA)))).toMatchObject({
      status: "unknown",
      result: expect.stringContaining("ya no aparece programada") as string,
    });
  });

  it("pedirla otra vez con el texto ya cambiado actualiza la tarjeta", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    const antes = await t.ask(MANANA);
    await t.patchCard(cardId, { content: { ...TEXTO, body: "Otro inicio." } });
    const despues = await t.ask(MANANA);
    expect(idOf(despues)).toBe(idOf(antes));
    expect(despues).toMatchObject({ resumen: expect.stringContaining("Otro inicio.") as string });
  });

  it("si la red no confirma, queda en duda y no se puede repetir", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    t.schedule.mockRejectedValue(
      new PublishingUnavailableError("Sin id", { reason: "no_id_in_response", body: {} }),
    );
    const id = idOf(await t.ask(MANANA));
    expect(await t.service.confirm(t.userId, id)).toMatchObject({
      status: "unknown",
      result: expect.stringContaining("No pudimos confirmar") as string,
    });
    await t.service.confirm(t.userId, id);
    expect(t.schedule).toHaveBeenCalledTimes(1);
    expect((await t.cardOf(cardId)).status).toBe("failed");
  });

  it("la publicación de otra cuenta no existe", async ({ t }) => {
    const ajena = await account();
    const cardId = await ajena.addCard(TEXTO, "linkedin");
    expect(await t.ask({ ...MANANA, borrador: cardId })).toMatchObject({ estado: "no_se_puede" });
  });

  // ── Generar ───────────────────────────────────────────────────────

  it("de fábrica genera sin preguntar, y rehacer la respuesta no repite", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    expect(await t.ask({ accion: "generar_imagenes" })).toMatchObject({ estado: "hecha", cardId });
    expect(t.images.request).toHaveBeenCalledTimes(1);
    expect(await t.ask({ accion: "generar_imagenes" }, { regenerated: true })).toMatchObject({
      estado: "propuesta",
    });
    expect(t.images.request).toHaveBeenCalledTimes(1);
  });

  it("si no lo pidió él, deja la tarjeta con el costo; sin cuota, ni eso", async ({ t }) => {
    await t.addCard(VISUAL, "instagram");
    expect(await t.ask({ accion: "generar_imagenes" }, { ordered: false })).toMatchObject({
      estado: "propuesta",
      resumen: expect.stringContaining("2% de tu cuota") as string,
    });
    t.images.quote.mockResolvedValue({ count: 1, percent: 2, quota: {} });
    expect(await t.ask({ accion: "generar_imagenes" })).toMatchObject({ estado: "no_se_puede" });
    expect(t.images.request).not.toHaveBeenCalled();
  });

  it("no gasta más de lo que decía la tarjeta", async ({ t }) => {
    const slides = [
      { id: randomUUID(), imagePrompt: "Uno" },
      { id: randomUUID(), imagePrompt: "Dos" },
    ];
    const cardId = await t.addCard({ ...VISUAL, slides } as CardContent, "instagram");
    const id = idOf(await t.ask({ accion: "generar_imagenes" }, { ordered: false }));
    await t.patchCard(cardId, {
      content: {
        ...VISUAL,
        slides: [...slides, { id: randomUUID(), imagePrompt: "Tres" }],
      },
    });
    expect(await t.service.confirm(t.userId, id)).toMatchObject({
      status: "failed",
      result: expect.stringContaining("Ahora le faltan 3") as string,
    });
    expect(t.images.request).not.toHaveBeenCalled();
  });

  // ── Sus fotos ─────────────────────────────────────────────────────

  it("pone una foto sin preguntar, y pedirlo otra vez no la copia", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    const foto = await t.photo();
    const pedir = () => t.ask({ accion: "poner_imagen", imagenes: [foto] });
    expect(await pedir()).toMatchObject({ estado: "hecha" });
    const { content } = await t.cardOf(cardId);
    expect(content.assetIds).toHaveLength(1);
    expect(await t.sourceOf(content.assetIds[0]!)).toBe(foto);
    expect(await pedir()).toMatchObject({ estado: "igual" });

    const programar = await t.ask(MANANA);
    expect(programar).toMatchObject({
      resumen: expect.stringContaining("Con tu foto «taza.jpg»") as string,
    });
  });

  it("varias lo vuelven carrusel en su orden, y a un slide va solo a ese", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    const fotos = [await t.photo("a.jpg"), await t.photo("b.jpg"), await t.photo("c.jpg")];
    expect(await t.ask({ accion: "poner_imagen", imagenes: [fotos[2]!, fotos[0]!] })).toMatchObject(
      { estado: "hecha" },
    );
    const puestas = async () =>
      Promise.all(
        slidesOf((await t.cardOf(cardId)).content).map(({ assetId }) => t.sourceOf(assetId!)),
      );
    expect(await puestas()).toEqual([fotos[2], fotos[0]]);
    expect(await t.ask({ accion: "poner_imagen", imagenes: [fotos[1]!], slide: 1 })).toMatchObject({
      estado: "hecha",
    });
    expect(await puestas()).toEqual([fotos[1], fotos[0]]);
  });

  it("una de otro chat, o de más para la red, no cambia el borrador", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    const ajena = await t.photo("ajena.jpg", await t.addChat());
    expect(await t.ask({ accion: "poner_imagen", imagenes: [ajena] })).toMatchObject({
      estado: "no_se_puede",
      motivo: expect.stringContaining("no está en este chat") as string,
    });
    const enX = await t.addCard(TEXTO, "x");
    const cinco = await Promise.all(["1", "2", "3", "4", "5"].map((n) => t.photo(`${n}.jpg`)));
    expect(await t.ask({ accion: "poner_imagen", imagenes: cinco, borrador: enX })).toMatchObject({
      estado: "no_se_puede",
      motivo: expect.stringContaining("hasta 4") as string,
    });
    for (const id of [cardId, enX]) expect((await t.cardOf(id)).content.assetIds).toEqual([]);
  });

  it("si la foto se borró antes del botón, lo dice y no deja un slide vacío", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    const [una, otra] = [await t.photo("a.jpg"), await t.photo("b.jpg")];
    const id = idOf(
      await t.ask({ accion: "poner_imagen", imagenes: [una, otra] }, { ordered: false }),
    );
    await db.runWithTenant(t.userId, (tx) =>
      tx.delete(messageAttachments).where(eq(messageAttachments.id, otra)),
    );
    // Hecha, y dice lo que faltó: «Reintentar» pondría otra vez la primera.
    expect(await t.service.confirm(t.userId, id)).toMatchObject({
      status: "done",
      result: expect.stringContaining("Puse 1 de 2") as string,
    });
    const { content } = await t.cardOf(cardId);
    expect(slidesOf(content).filter(({ assetId }) => !assetId)).toEqual([]);
    expect(content.assetIds).toHaveLength(1);
  });

  it("mientras se genera su imagen no pone la foto: al terminar la taparía", async ({ t }) => {
    const cardId = await t.addCard(VISUAL, "instagram");
    const pedir = { accion: "poner_imagen", imagenes: [await t.photo()] } as const;
    const id = idOf(await t.ask({ ...pedir, imagenes: [...pedir.imagenes] }, { ordered: false }));
    await t.patchCard(cardId, { imageJob: generando() });
    expect(await t.service.confirm(t.userId, id)).toMatchObject({
      status: "failed",
      result: expect.stringContaining("se está generando") as string,
    });
    expect(await t.ask({ ...pedir, imagenes: [...pedir.imagenes] })).toMatchObject({
      estado: "no_se_puede",
    });
    expect((await t.cardOf(cardId)).content.assetIds).toEqual([]);
  });

  it("a una programada no se le cambia la imagen", async ({ t }) => {
    const cardId = await t.addCard(TEXTO, "linkedin");
    await t.service.confirm(t.userId, idOf(await t.ask(MANANA)));
    expect(
      await t.ask({ accion: "poner_imagen", imagenes: [await t.photo()], borrador: cardId }),
    ).toMatchObject({ estado: "no_se_puede" });
  });
});
