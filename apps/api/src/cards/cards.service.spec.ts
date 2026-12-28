import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CardContent, SocialNetwork } from "@presencia/shared";
import { chats, folders, publicationCards, users } from "../db/schema.js";
import { PublishingRejectedError, PublishingUnavailableError } from "../publishing/errors.js";
import { FakePublishingProvider } from "../publishing/fake.provider.js";
import { sinWorkerDeReconciliacion } from "../test-support/guarda-cron-dev.js";
import type { ProviderPostState, SchedulePostRequest } from "../publishing/publishing.provider.js";
// Imports solo de tipo: los módulos reales se cargan en beforeAll, mismo
// patrón que credits.service.spec.ts / channels.service.spec.ts.
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { ChannelsRepository as ChannelsRepositoryType } from "../channels/channels.repository.js";
import type { CardsRepository as CardsRepositoryType } from "./cards.repository.js";
import type { CardsService as CardsServiceType } from "./cards.service.js";
import type { AssetsService as AssetsServiceType } from "../assets/assets.service.js";

// F10: CardsService lee la imagen elegida de Biblioteca para mandarla al
// proveedor. Acá no importa el storage: cualquier id devuelve un PNG chico,
// así las cards con `assetIds` inventados de estos tests se pueden programar.
const assetsStub = {
  find: () =>
    Promise.resolve({
      id: "asset",
      mimeType: "image/png",
      storageKey: "u/asset.png",
      metadata: {},
    }),
  readBytes: () => Promise.resolve(new Uint8Array([1, 2, 3])),
} as unknown as AssetsServiceType;

// El ciclo de vida (CardsService.schedule/cancelSchedule/reconcileDueCards)
// necesita Postgres real: runWithTenant, RLS y el orden de dos transacciones
// (markScheduling → llamada al proveedor → attachProviderRef) son el
// comportamiento bajo prueba, no algo que un mock de repo ejercite de verdad.

let dbService: DbServiceType;
let cardsRepo: CardsRepositoryType;
let channelsRepo: ChannelsRepositoryType;
let CardsServiceCtor: new (
  dbService: DbServiceType,
  cardsRepo: CardsRepositoryType,
  channelsRepo: ChannelsRepositoryType,
  provider: FakePublishingProvider,
  assets: AssetsServiceType,
) => CardsServiceType;
let service: CardsServiceType;
let provider: FakePublishingProvider;
let userA: string;
let userB: string;
let chatA: string;

const TEXT_CONTENT: CardContent = {
  archetype: "text_first",
  body: "Cinco hábitos que cambiaron mi productividad.",
  hashtags: [],
  assetIds: [],
};

const VISUAL_CONTENT_NO_MEDIA: CardContent = {
  archetype: "visual_first",
  caption: "El error que cometí al construir mi marca personal.",
  hashtags: [],
  assetIds: [],
};

const VISUAL_CONTENT_WITH_MEDIA: CardContent = {
  ...VISUAL_CONTENT_NO_MEDIA,
  assetIds: [randomUUID()],
};

const VIDEO_CONTENT_NO_MEDIA: CardContent = {
  archetype: "video_script",
  hook: "Llevo 3 años creando contenido y este es el error que más dinero me costó.",
  script: "Guion completo del video.",
  caption: "El error que cometí.",
  hashtags: [],
  assetIds: [],
};

const VIDEO_CONTENT_WITH_MEDIA: CardContent = {
  ...VIDEO_CONTENT_NO_MEDIA,
  assetIds: [randomUUID()],
};

function future(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

// Providers de prueba que fuerzan cada rama de classifyScheduleFailure en
// cards.service.ts — el fake normal (fake.provider.ts) siempre tiene éxito,
// así que necesitamos subclasificarlo para simular las dos formas de
// fallo que schedule() debe tratar distinto (rejected → draft, sin dudar;
// ambiguous → failed, conservando el rastro). Subclases in-file, no
// cambios a fake.provider.ts: ese archivo es el provider real de dev/test,
// no debe mentir sobre fallos que nunca simula por sí solo.
class RejectingProvider extends FakePublishingProvider {
  override schedule(): Promise<{ providerRef: string }> {
    return Promise.reject(new PublishingRejectedError("socialMediaId inválido", { status: 400 }));
  }
}

class AmbiguousProvider extends FakePublishingProvider {
  override schedule(): Promise<{ providerRef: string }> {
    return Promise.reject(
      new PublishingUnavailableError("PostFast no devolvió el id del post programado.", {
        reason: "no_id_in_response",
        body: { ok: true },
      }),
    );
  }
}

// F7.5: el fallo se simula en reschedule(), no en schedule() — la card
// tiene que llegar programada para que el segundo schedule() tome el camino
// corto de reprogramación.
class ReschedRejectingProvider extends FakePublishingProvider {
  override reschedule(): Promise<{ providerRef: string }> {
    return Promise.reject(new PublishingRejectedError("scheduled_date inválida", { status: 400 }));
  }
}

class ReschedAmbiguousProvider extends FakePublishingProvider {
  override reschedule(): Promise<{ providerRef: string }> {
    return Promise.reject(
      new PublishingUnavailableError("Upload-Post no confirmó la reprogramación.", {
        reason: "reschedule_not_confirmed",
        body: {},
      }),
    );
  }
}

// Cancela la card MIENTRAS reschedule() está en vuelo, y después rechaza —
// la carrera exacta que la guardia de markRescheduled tiene que cubrir.
class CancelDuringReschedProvider extends FakePublishingProvider {
  constructor(private readonly onInFlight: () => Promise<void>) {
    super();
  }
  override async reschedule(): Promise<{ providerRef: string }> {
    await this.onInFlight();
    throw new PublishingRejectedError("scheduled_date inválida", { status: 400 });
  }
}

// Publica bien pero sin URL, como PostFast: `post_url` tiene que quedar null
// sin que eso rompa nada.
class NoUrlProvider extends FakePublishingProvider {
  override getPostStates(refs: string[]): Promise<Map<string, ProviderPostState>> {
    const states = new Map<string, ProviderPostState>();
    for (const ref of refs) {
      states.set(ref, {
        status: "published",
        publishedAt: new Date(),
        postUrl: null,
        platformPostId: null,
      });
    }
    return Promise.resolve(states);
  }
}

// F8: el pase global tiene que preguntarle al proveedor UNA vez por lote, no
// una vez por usuario — es la razón de ser del cambio. Guarda los lotes para
// poder afirmarlo.
//
// Y reporta como "scheduled" las refs que no conoce en vez de omitirlas, que
// es lo que hacen los proveedores reales cuando no logran resolver una ref
// (ADR-009: "no lo vi" no es "no existe"). Acá además es obligatorio: el pase
// es GLOBAL, así que el lote trae cards de otros specs corriendo en paralelo
// contra la misma base, y omitirlas las marcaría fallidas.
class CountingProvider extends FakePublishingProvider {
  readonly batches: string[][] = [];
  override async getPostStates(refs: string[]): Promise<Map<string, ProviderPostState>> {
    this.batches.push([...refs]);
    const states = await super.getPostStates(refs);
    for (const ref of refs) {
      if (!states.has(ref))
        states.set(ref, {
          status: "scheduled",
          publishedAt: null,
          postUrl: null,
          platformPostId: null,
        });
    }
    return states;
  }
}

class FlakyProvider extends FakePublishingProvider {
  private failNext = true;
  override schedule(req: SchedulePostRequest): Promise<{ providerRef: string }> {
    if (this.failNext) {
      this.failNext = false;
      return Promise.reject(
        new PublishingUnavailableError("PostFast no devolvió el id del post programado.", {
          reason: "no_id_in_response",
          body: {},
        }),
      );
    }
    return super.schedule(req);
  }
}

const AMBIGUOUS_BODY = "Este post recibe el fallo ambiguo.";

/**
 * Falla el post cuyo texto es AMBIGUOUS_BODY, venga en el orden que venga.
 * scheduleGroup programa los items en paralelo (Promise.all), así que fallar
 * "la primera llamada" (FlakyProvider) le pegaba a cualquiera de los dos: el
 * test salía rojo cuando el otro item llegaba antes al proveedor.
 */
class FailsOneBodyProvider extends FakePublishingProvider {
  override schedule(req: SchedulePostRequest): Promise<{ providerRef: string }> {
    if (req.content.archetype === "text_first" && req.content.body === AMBIGUOUS_BODY) {
      return Promise.reject(
        new PublishingUnavailableError("PostFast no devolvió el id del post programado.", {
          reason: "no_id_in_response",
          body: {},
        }),
      );
    }
    return super.schedule(req);
  }
}

describe("CardsService", () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    // Antes de crear nada: un worker dev contra esta base marca failed las
    // cards programadas de estos tests (F10.8.4).
    await sinWorkerDeReconciliacion();
    const { DbService } = await import("../db/db.service.js");
    const { CardsRepository } = await import("./cards.repository.js");
    const { ChannelsRepository } = await import("../channels/channels.repository.js");
    ({ CardsService: CardsServiceCtor } = await import("./cards.service.js"));

    dbService = new DbService();
    cardsRepo = new CardsRepository();
    channelsRepo = new ChannelsRepository();

    const [a, b] = await dbService.db
      .insert(users)
      .values([
        { name: "Cards A", email: `cards-a-${randomUUID()}@test.local` },
        { name: "Cards B", email: `cards-b-${randomUUID()}@test.local` },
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
  }, 30_000);

  afterAll(async () => {
    await dbService.db.delete(users).where(inArray(users.id, [userA, userB]));
    await dbService.onModuleDestroy();
  }, 30_000);

  beforeEach(() => {
    provider = new FakePublishingProvider();
    service = new CardsServiceCtor(dbService, cardsRepo, channelsRepo, provider, assetsStub);
  });

  async function createCard(content: CardContent, network: SocialNetwork) {
    return dbService.runWithTenant(userA, (tx) =>
      cardsRepo.insertCard(tx, { userId: userA, chatId: chatA, network, content }),
    );
  }

  async function connectAccount(
    userId: string,
    network: SocialNetwork,
    opts?: { active?: boolean },
  ) {
    return dbService.runWithTenant(userId, async (tx) => {
      const account = await channelsRepo.insertAccount(tx, {
        userId,
        network,
        providerRef: `pf_${randomUUID()}`,
        displayName: "Cuenta de prueba",
      });
      if (opts?.active === false) {
        await channelsRepo.disconnectAccount(tx, account.id);
        return { ...account, status: "disconnected" as const };
      }
      return account;
    });
  }

  it(
    "dos cards insertadas con el mismo groupId lo conservan al leerlas — así el frontend las reconoce como hermanas",
    { timeout: 15_000 },
    async () => {
      // Regresión del hueco real (2026-08-19): publication-card.tools.ts
      // no pasaba groupId nunca al crear una card — dos cards del mismo
      // turno de chat quedaban con groupId null cada una, así que
      // PublicationCard.tsx (siblingCards, filtra por groupId) nunca las
      // reconocía como parte del mismo grupo y el drawer nunca abría en
      // modo batch. Este test cubre el lado del repo/servicio: que el
      // campo se persiste y se lee de vuelta correctamente. El cálculo de
      // "hermanas" en sí vive en el frontend (sin test runner, ver
      // ScheduleDrawer/PublicationCard.tsx), no en este repo de specs.
      const sharedGroupId = randomUUID();
      const cardX = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.insertCard(tx, {
          userId: userA,
          chatId: chatA,
          network: "x",
          content: TEXT_CONTENT,
          groupId: sharedGroupId,
        }),
      );
      const cardThreads = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.insertCard(tx, {
          userId: userA,
          chatId: chatA,
          network: "threads",
          content: TEXT_CONTENT,
          groupId: sharedGroupId,
        }),
      );

      const cards = await service.listByChat(userA, chatA);
      const dtoX = cards.find((c) => c.id === cardX.id);
      const dtoThreads = cards.find((c) => c.id === cardThreads.id);
      expect(dtoX?.groupId).toBe(sharedGroupId);
      expect(dtoThreads?.groupId).toBe(sharedGroupId);
    },
  );

  it("una card sin groupId explícito queda con groupId null", { timeout: 15_000 }, async () => {
    const card = await createCard(TEXT_CONTENT, "linkedin");
    const [row] = await service
      .listByChat(userA, chatA)
      .then((cards) => cards.filter((c) => c.id === card.id));
    expect(row?.groupId).toBeNull();
  });

  it(
    "programa una card en draft (linkedin, sin media requerida)",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      const scheduled = await service.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });

      expect(scheduled.status).toBe("scheduled");
      expect(scheduled.socialAccountId).toBe(account.id);
    },
  );

  it("rechaza un horario a menos de 5 minutos", { timeout: 15_000 }, async () => {
    const card = await createCard(TEXT_CONTENT, "linkedin");
    const account = await connectAccount(userA, "linkedin");

    await expect(
      service.schedule(userA, card.id, { socialAccountId: account.id, scheduledAt: future(1) }),
    ).rejects.toThrow(/5 minutos/);
  });

  it("rechaza una cuenta de otra red", { timeout: 15_000 }, async () => {
    const card = await createCard(TEXT_CONTENT, "linkedin");
    const account = await connectAccount(userA, "x");

    await expect(
      service.schedule(userA, card.id, { socialAccountId: account.id, scheduledAt: future(10) }),
    ).rejects.toThrow(/no corresponde/);
  });

  it("rechaza una cuenta desconectada", { timeout: 15_000 }, async () => {
    const card = await createCard(TEXT_CONTENT, "linkedin");
    const account = await connectAccount(userA, "linkedin", { active: false });

    await expect(
      service.schedule(userA, card.id, { socialAccountId: account.id, scheduledAt: future(10) }),
    ).rejects.toThrow(/no está disponible/);
  });

  it(
    "rechaza una cuenta de otro usuario (RLS la esconde → no encontrada)",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const accountB = await connectAccount(userB, "linkedin");

      await expect(
        service.schedule(userA, card.id, { socialAccountId: accountB.id, scheduledAt: future(10) }),
      ).rejects.toThrow(/no está disponible/);
    },
  );

  it("instagram sin media se rechaza; con media se programa", { timeout: 15_000 }, async () => {
    const account = await connectAccount(userA, "instagram");

    const withoutMedia = await createCard(VISUAL_CONTENT_NO_MEDIA, "instagram");
    await expect(
      service.schedule(userA, withoutMedia.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      }),
    ).rejects.toThrow(/necesita una imagen/);

    const withMedia = await createCard(VISUAL_CONTENT_WITH_MEDIA, "instagram");
    const scheduled = await service.schedule(userA, withMedia.id, {
      socialAccountId: account.id,
      scheduledAt: future(10),
    });
    expect(scheduled.status).toBe("scheduled");
    // F10: la imagen elegida viajó al proveedor, ya preparada.
    expect(provider.scheduled.at(-1)?.media).toEqual({
      ref: [{ mimeType: "image/png", bytes: 3 }],
    });
  });

  it(
    "si el archivo de la imagen ya no existe, es un 400 y la card no se mueve",
    { timeout: 15_000 },
    async () => {
      const missing = {
        find: assetsStub.find,
        readBytes: () =>
          Promise.reject(Object.assign(new Error("no existe"), { name: "NoSuchKey" })),
      } as unknown as AssetsServiceType;
      const missingService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        provider,
        missing,
      );
      const account = await connectAccount(userA, "instagram");
      const card = await createCard(VISUAL_CONTENT_WITH_MEDIA, "instagram");

      await expect(
        missingService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(10),
        }),
      ).rejects.toThrow(/ya no está en tu Biblioteca/);
      const after = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(after?.status).toBe("draft");
    },
  );

  it("F10.6: un carrusel viaja con todas sus imágenes, en orden", { timeout: 15_000 }, async () => {
    // Cada asset con su tipo y su tamaño: así se ve en qué orden llegaron.
    const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
    const byId: Record<string, { mimeType: string; bytes: number }> = {
      [a]: { mimeType: "image/png", bytes: 1 },
      [b]: { mimeType: "image/webp", bytes: 2 },
      [c]: { mimeType: "image/jpeg", bytes: 3 },
    };
    const carouselAssets = {
      find: (_tx: unknown, id: string) =>
        Promise.resolve({
          id,
          mimeType: byId[id]!.mimeType,
          storageKey: `u/${id}`,
          metadata: {},
        }),
      readBytes: (asset: { id: string }) => Promise.resolve(new Uint8Array(byId[asset.id]!.bytes)),
    } as unknown as AssetsServiceType;
    const carouselService = new CardsServiceCtor(
      dbService,
      cardsRepo,
      channelsRepo,
      provider,
      carouselAssets,
    );
    const account = await connectAccount(userA, "instagram");
    const card = await createCard(
      {
        ...VISUAL_CONTENT_NO_MEDIA,
        slides: [
          { id: randomUUID(), assetId: b },
          { id: randomUUID(), assetId: c },
          { id: randomUUID(), assetId: a },
        ],
        assetIds: [b, c, a],
      },
      "instagram",
    );
    await carouselService.schedule(userA, card.id, {
      socialAccountId: account.id,
      scheduledAt: future(10),
    });
    expect(provider.scheduled.at(-1)?.media).toEqual({
      ref: [
        { mimeType: "image/webp", bytes: 2 },
        { mimeType: "image/jpeg", bytes: 3 },
        { mimeType: "image/png", bytes: 1 },
      ],
    });
  });

  it(
    "F10.6: un carrusel con slides sin imagen no se programa y dice cuáles faltan",
    { timeout: 15_000 },
    async () => {
      const account = await connectAccount(userA, "instagram");
      const withImage = randomUUID();
      const card = await createCard(
        {
          ...VISUAL_CONTENT_NO_MEDIA,
          slides: [
            { id: randomUUID(), assetId: withImage },
            { id: randomUUID(), imagePrompt: "sin imagen" },
            { id: randomUUID(), assetId: withImage },
            { id: randomUUID() },
          ],
          assetIds: [withImage, withImage],
        },
        "instagram",
      );
      const before = provider.scheduled.length;
      await expect(
        service.schedule(userA, card.id, { socialAccountId: account.id, scheduledAt: future(10) }),
      ).rejects.toThrow(/Faltan imágenes en los slides 2 y 4/);
      expect(provider.scheduled.length).toBe(before);
      const after = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(after?.status).toBe("draft");
    },
  );

  it(
    "F10.6: una card publicada con carrusel a medias da el 409 de su estado, no 'faltan imágenes'",
    { timeout: 15_000 },
    async () => {
      const account = await connectAccount(userA, "instagram");
      const card = await createCard(
        {
          ...VISUAL_CONTENT_NO_MEDIA,
          slides: [{ id: randomUUID(), assetId: randomUUID() }, { id: randomUUID() }],
          assetIds: [],
        },
        "instagram",
      );
      await dbService.runWithTenant(userA, (tx) =>
        tx
          .update(publicationCards)
          .set({ status: "published" })
          .where(eq(publicationCards.id, card.id)),
      );
      await expect(
        service.schedule(userA, card.id, { socialAccountId: account.id, scheduledAt: future(10) }),
      ).rejects.toThrow(/No se puede programar una publicación en estado "published"/);
    },
  );

  it("un post de texto sin imagen va sin media", { timeout: 15_000 }, async () => {
    const account = await connectAccount(userA, "linkedin");
    const card = await createCard(TEXT_CONTENT, "linkedin");
    await service.schedule(userA, card.id, {
      socialAccountId: account.id,
      scheduledAt: future(10),
    });
    expect(provider.scheduled.at(-1)?.media).toBeNull();
  });

  // Regresión (code review 2026-08-20): videoScriptContentSchema no tenía
  // assetIds — assertHasMedia's `"assetIds" in content` fallaba por
  // ausencia de la propiedad, no por lista vacía, para CUALQUIER card de
  // tiktok/youtube, sin importar el contenido.
  it("tiktok sin media se rechaza; con media se programa", { timeout: 15_000 }, async () => {
    const account = await connectAccount(userA, "tiktok");

    const withoutMedia = await createCard(VIDEO_CONTENT_NO_MEDIA, "tiktok");
    await expect(
      service.schedule(userA, withoutMedia.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      }),
    ).rejects.toThrow(/necesita una imagen/);

    const withMedia = await createCard(VIDEO_CONTENT_WITH_MEDIA, "tiktok");
    const scheduled = await service.schedule(userA, withMedia.id, {
      socialAccountId: account.id,
      scheduledAt: future(10),
    });
    expect(scheduled.status).toBe("scheduled");
  });

  // F7.5: mover solo la hora ya no destruye y recrea el post. Con un
  // proveedor que tiene update (Upload-Post vía PATCH, y el fake que imita
  // esa forma) el post sobrevive, y con él su providerRef — que es lo que
  // hace desaparecer el modo de falla de ADR-009.
  it(
    "reprogramar a otra hora con la misma cuenta conserva el post y su providerRef",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      const first = await service.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });
      const firstProviderRef = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, first.id);
        return row?.providerRef ?? null;
      });
      if (!firstProviderRef) throw new Error("Debió tener providerRef tras programar");

      const newAt = future(20);
      const second = await service.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: newAt,
      });

      expect(second.status).toBe("scheduled");
      expect(second.scheduledAt).toBe(newAt);
      const after = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, card.id);
        return row?.providerRef ?? null;
      });
      expect(after).toBe(firstProviderRef);
      // Y el post sigue vivo del lado del proveedor, movido de horario.
      const states = await provider.getPostStates([firstProviderRef]);
      expect(states.get(firstProviderRef)).toMatchObject({ status: "scheduled" });
    },
  );

  // Cambiar de cuenta NO es "el mismo post movido": es otro destino, así
  // que sigue por el camino largo de cancel + create.
  it(
    "reprogramar cambiando de cuenta sí cancela el post viejo y crea uno nuevo",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const accountA = await connectAccount(userA, "linkedin");
      const accountB = await connectAccount(userA, "linkedin");

      const first = await service.schedule(userA, card.id, {
        socialAccountId: accountA.id,
        scheduledAt: future(10),
      });
      const firstProviderRef = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, first.id);
        return row?.providerRef ?? null;
      });
      if (!firstProviderRef) throw new Error("Debió tener providerRef tras programar");

      await service.schedule(userA, card.id, {
        socialAccountId: accountB.id,
        scheduledAt: future(20),
      });

      const after = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, card.id);
        return row?.providerRef ?? null;
      });
      expect(after).not.toBe(firstProviderRef);
      // El ref viejo ya no existe del lado del proveedor — cancel() lo borró.
      const states = await provider.getPostStates([firstProviderRef]);
      expect(states.has(firstProviderRef)).toBe(false);
    },
  );

  // La diferencia de semántica que justifica separar completeReschedule de
  // schedule(): acá la card YA estaba válidamente programada, así que un
  // rechazo explícito no puede costarle su programación.
  it(
    "un reschedule rechazado deja la card programada en su horario viejo",
    { timeout: 15_000 },
    async () => {
      const rejecting = new ReschedRejectingProvider();
      const rejectingService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        rejecting,
        assetsStub,
      );
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      const originalAt = future(10);
      const first = await rejectingService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: originalAt,
      });
      const refBefore = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, first.id);
        return row?.providerRef ?? null;
      });

      await expect(
        rejectingService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(20),
        }),
      ).rejects.toMatchObject({ status: 400 });

      const after = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(after?.status).toBe("scheduled");
      expect(after?.scheduledAt?.toISOString()).toBe(originalAt);
      expect(after?.providerRef).toBe(refBefore);
    },
  );

  // Sin la guardia de markRescheduled, la restauración por rechazo
  // RESUCITABA como "scheduled" una card que el usuario acababa de cancelar
  // — y encima sin cuenta ni provider_ref, porque cancelSchedule los limpia.
  it(
    "si el usuario cancela mientras se reprograma, el rechazo no le resucita la card",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      // Se cancela por el repo y no por el service: lo que importa es que
      // la fila deje de estar "scheduled" mientras la llamada al proveedor
      // sigue en vuelo, que es exactamente lo que hace cancelSchedule.
      const provider = new CancelDuringReschedProvider(() =>
        dbService.runWithTenant(userA, async (tx) => {
          await cardsRepo.cancelSchedule(tx, card.id);
        }),
      );
      const racingService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        provider,
        assetsStub,
      );

      await racingService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });

      await expect(
        racingService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(20),
        }),
      ).rejects.toMatchObject({ status: 400 });

      const after = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(after?.status).toBe("draft");
      expect(after?.socialAccountId).toBeNull();
      expect(after?.providerRef).toBeNull();
    },
  );

  it(
    "un reschedule ambiguo deja la card failed conservando horario, cuenta y providerRef",
    { timeout: 15_000 },
    async () => {
      const ambiguous = new ReschedAmbiguousProvider();
      const ambiguousService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        ambiguous,
        assetsStub,
      );
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      const first = await ambiguousService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });
      const refBefore = await dbService.runWithTenant(userA, async (tx) => {
        const row = await cardsRepo.findById(tx, first.id);
        return row?.providerRef ?? null;
      });

      const newAt = future(20);
      await expect(
        ambiguousService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: newAt,
        }),
      ).rejects.toMatchObject({ status: 503 });

      const after = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(after?.status).toBe("failed");
      // El horario NUEVO y el providerRef sobreviven como rastro: no
      // sabemos si el post se movió del otro lado, y borrarlos dejaría sin
      // forma de ubicarlo a mano.
      expect(after?.scheduledAt?.toISOString()).toBe(newAt);
      expect(after?.socialAccountId).toBe(account.id);
      expect(after?.providerRef).toBe(refBefore);
    },
  );

  it(
    "una card 'failed' se puede reintentar (failed → scheduled)",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.markFailed(tx, card.id, { reason: "El proveedor no confirmó la publicación." }),
      );

      const retried = await service.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });
      expect(retried.status).toBe("scheduled");
    },
  );

  it(
    "un rechazo explícito del proveedor (4xx) devuelve la card a draft",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const rejectingService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new RejectingProvider(),
        assetsStub,
      );

      await expect(
        rejectingService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(10),
        }),
      ).rejects.toThrow(/socialMediaId inválido/);

      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.status).toBe("draft");
      expect(row?.scheduledAt).toBeNull();
      expect(row?.socialAccountId).toBeNull();
      expect(row?.providerRef).toBeNull();
      expect((row?.errorDetail as { message?: string } | null)?.message).toContain(
        "socialMediaId inválido",
      );
    },
  );

  it(
    "un fallo ambiguo del proveedor deja la card en failed y conserva horario y cuenta",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const ambiguousService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new AmbiguousProvider(),
        assetsStub,
      );
      const scheduledAt = future(10);

      await expect(
        ambiguousService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt,
        }),
      ).rejects.toThrow();

      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.status).toBe("failed");
      // El rastro sobrevive — es lo que se perdía en el incidente real: sin
      // esto, un post que sí se creó en PostFast queda sin forma de
      // ubicarlo (ni horario, ni cuenta, ni provider_ref).
      expect(row?.scheduledAt?.toISOString()).toBe(new Date(scheduledAt).toISOString());
      expect(row?.socialAccountId).toBe(account.id);
      const detail = row?.errorDetail as { message?: string; providerMessage?: string } | null;
      expect(detail?.message).toMatch(/panel de PostFast/i);
      expect(detail?.providerMessage).toBe("PostFast no devolvió el id del post programado.");
    },
  );

  it(
    "un fallo ambiguo devuelve 503 con la copia de aviso de no duplicar",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const ambiguousService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new AmbiguousProvider(),
        assetsStub,
      );

      await expect(
        ambiguousService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(10),
        }),
      ).rejects.toThrow(/panel de PostFast/i);
    },
  );

  it(
    "una card failed por un fallo ambiguo se puede reintentar y termina scheduled",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const flakyService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new FlakyProvider(),
        assetsStub,
      );

      await expect(
        flakyService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(10),
        }),
      ).rejects.toThrow();
      const failedRow = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.findById(tx, card.id),
      );
      expect(failedRow?.status).toBe("failed");

      const retried = await flakyService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });
      expect(retried.status).toBe("scheduled");
      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.providerRef).toBeTruthy();
      expect(row?.errorDetail).toBeNull();
    },
  );

  it(
    "scheduleGroup: un item ambiguo devuelve ok:false con el aviso y no aborta el resto",
    { timeout: 15_000 },
    async () => {
      const cardAmbiguous = await createCard({ ...TEXT_CONTENT, body: AMBIGUOUS_BODY }, "linkedin");
      const cardOk = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      // El fallo va por el texto del post, no por el orden de llegada:
      // SchedulePostRequest no lleva el cardId, y scheduleGroup programa los
      // items en paralelo.
      const mixedService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new FailsOneBodyProvider(),
        assetsStub,
      );

      const results = await mixedService.scheduleGroup(userA, {
        items: [
          {
            cardId: cardAmbiguous.id,
            socialAccountId: account.id,
            scheduledAt: future(10),
          },
          { cardId: cardOk.id, socialAccountId: account.id, scheduledAt: future(10) },
        ],
      });

      const resultAmbiguous = results.find((r) => r.cardId === cardAmbiguous.id);
      const resultOk = results.find((r) => r.cardId === cardOk.id);
      expect(resultAmbiguous?.ok).toBe(false);
      expect(resultAmbiguous?.error).toMatch(/panel de PostFast/i);
      expect(resultOk?.ok).toBe(true);
      expect(resultOk?.card?.status).toBe("scheduled");
    },
  );

  it(
    "scheduleGroup (F10.5): cards de turnos distintos programadas juntas comparten grupo; la que queda en borrador no",
    { timeout: 20_000 },
    async () => {
      const insert = (groupId: string) =>
        dbService.runWithTenant(userA, (tx) =>
          cardsRepo.insertCard(tx, {
            userId: userA,
            chatId: chatA,
            network: "linkedin",
            content: TEXT_CONTENT,
            groupId,
          }),
        );
      const turnoA = randomUUID();
      const turnoB = randomUUID();
      const a = await insert(turnoA);
      const b = await insert(turnoB);
      const draft = await insert(turnoB);
      const account = await connectAccount(userA, "linkedin");
      const when = future(15);

      const results = await service.scheduleGroup(userA, {
        items: [
          { cardId: a.id, socialAccountId: account.id, scheduledAt: when },
          { cardId: b.id, socialAccountId: account.id, scheduledAt: when },
          { cardId: draft.id, keepDraft: true },
        ],
      });

      expect(results.every((r) => r.ok)).toBe(true);
      const rows = await dbService.runWithTenant(userA, (tx) =>
        Promise.all([a, b, draft].map((c) => cardsRepo.findById(tx, c.id))),
      );
      const [ra, rb, rd] = rows;
      expect(ra?.groupId).toBeTruthy();
      expect(ra?.groupId).toBe(rb?.groupId);
      expect(ra?.groupId).not.toBe(turnoA);
      expect(rd?.groupId).toBe(turnoB);
    },
  );

  it(
    "scheduleGroup (F10.5): una card que no se pudo programar conserva el grupo de su turno",
    { timeout: 20_000 },
    async () => {
      const insert = (groupId: string) =>
        dbService.runWithTenant(userA, (tx) =>
          cardsRepo.insertCard(tx, {
            userId: userA,
            chatId: chatA,
            network: "linkedin",
            content: TEXT_CONTENT,
            groupId,
          }),
        );
      const turnoA = randomUUID();
      const turnoB = randomUUID();
      const turnoC = randomUUID();
      const a = await insert(turnoA);
      const b = await insert(turnoB);
      const publicada = await insert(turnoC);
      await dbService.runWithTenant(userA, (tx) =>
        tx
          .update(publicationCards)
          .set({ status: "published" })
          .where(eq(publicationCards.id, publicada.id)),
      );
      const account = await connectAccount(userA, "linkedin");
      const when = future(15);

      const results = await service.scheduleGroup(userA, {
        items: [
          { cardId: a.id, socialAccountId: account.id, scheduledAt: when },
          { cardId: b.id, socialAccountId: account.id, scheduledAt: when },
          { cardId: publicada.id, socialAccountId: account.id, scheduledAt: when },
        ],
      });

      expect(results.map((r) => r.ok)).toEqual([true, true, false]);
      const rows = await dbService.runWithTenant(userA, (tx) =>
        Promise.all([a, b, publicada].map((c) => cardsRepo.findById(tx, c.id))),
      );
      expect(rows[0]?.groupId).toBe(rows[1]?.groupId);
      expect(rows[0]?.groupId).not.toBe(turnoA);
      // Lo que devuelve la API ya trae el grupo nuevo.
      expect(results[0]?.card?.groupId).toBe(rows[0]?.groupId);
      expect(rows[2]?.groupId).toBe(turnoC);
    },
  );

  it(
    "scheduleGroup (F10.5): hermanas del mismo turno conservan su grupo",
    { timeout: 20_000 },
    async () => {
      const turno = randomUUID();
      const insert = () =>
        dbService.runWithTenant(userA, (tx) =>
          cardsRepo.insertCard(tx, {
            userId: userA,
            chatId: chatA,
            network: "linkedin",
            content: TEXT_CONTENT,
            groupId: turno,
          }),
        );
      const a = await insert();
      const b = await insert();
      const account = await connectAccount(userA, "linkedin");
      const when = future(15);
      await service.scheduleGroup(userA, {
        items: [
          { cardId: a.id, socialAccountId: account.id, scheduledAt: when },
          { cardId: b.id, socialAccountId: account.id, scheduledAt: when },
        ],
      });
      const rows = await dbService.runWithTenant(userA, (tx) =>
        Promise.all([a, b].map((c) => cardsRepo.findById(tx, c.id))),
      );
      expect(rows.map((r) => r?.groupId)).toEqual([turno, turno]);
    },
  );

  it(
    "una card failed por un fallo ambiguo no la toca reconcileDueCards",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const ambiguousService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        new AmbiguousProvider(),
        assetsStub,
      );
      await expect(
        ambiguousService.schedule(userA, card.id, {
          socialAccountId: account.id,
          scheduledAt: future(10),
        }),
      ).rejects.toThrow();

      await service.reconcileDueCards(userA);

      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.status).toBe("failed");
    },
  );

  it(
    "cancelar justo mientras el proveedor sigue en vuelo no deja un providerRef huérfano estampado en una card draft",
    { timeout: 15_000 },
    async () => {
      // Regresión (code review 2026-08-20): schedule() marca "scheduled" y
      // llama al proveedor FUERA de esa transacción — si cancelSchedule()
      // corre en ese margen (providerRef todavía null), su guard
      // `if (card.providerRef)` no ve nada que cancelar y la card queda
      // "draft". Sin attachProviderRefIfScheduled, el schedule() original
      // habría estampado el providerRef real igual, encima de una card
      // draft — un post de verdad en PostFast sin ninguna card "scheduled"
      // que lo referencie. Este provider simula el race llamando
      // cancelSchedule() DESDE DENTRO de su propio schedule(), justo
      // cuando el providerRef real todavía no existe en la DB.
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      // Holder mutable en vez de `let raceService` reasignada: la clase
      // necesita referenciar el service antes de que exista (se lo pasan
      // a SU PROPIO constructor), pero solo lo llama de verdad dentro de
      // schedule(), ya para entonces asignado.
      const serviceRef: { current?: CardsServiceType } = {};
      class RacyCancelProvider extends FakePublishingProvider {
        capturedRef: string | undefined;
        override async schedule(req: SchedulePostRequest): Promise<{ providerRef: string }> {
          await serviceRef.current?.cancelSchedule(userA, card.id);
          const result = await super.schedule(req);
          this.capturedRef = result.providerRef;
          return result;
        }
      }
      const racyProvider = new RacyCancelProvider();
      const raceService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        racyProvider,
        assetsStub,
      );
      serviceRef.current = raceService;

      const result = await raceService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });

      // El caller de ESTE schedule() (perdedor de la carrera) recibe el
      // estado real de la card, no una mentira de "sí se programó".
      expect(result.status).toBe("draft");

      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.status).toBe("draft");
      expect(row?.providerRef).toBeNull();

      // El post huérfano se canceló de verdad del lado del proveedor
      // (API pública, sin espiar estado privado del fake), no solo se
      // ignoró en nuestro lado.
      if (!racyProvider.capturedRef) throw new Error("Debió capturar un providerRef");
      const states = await racyProvider.getPostStates([racyProvider.capturedRef]);
      expect(states.has(racyProvider.capturedRef)).toBe(false);
    },
  );

  it(
    "cancelar una card programada la vuelve draft, no 'canceled'",
    { timeout: 15_000 },
    async () => {
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      await service.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });

      const canceled = await service.cancelSchedule(userA, card.id);
      expect(canceled.status).toBe("draft");
      expect(canceled.scheduledAt).toBeNull();
      expect(canceled.socialAccountId).toBeNull();
    },
  );

  it("cancelar una card en draft es un conflicto", { timeout: 15_000 }, async () => {
    const card = await createCard(TEXT_CONTENT, "linkedin");
    await expect(service.cancelSchedule(userA, card.id)).rejects.toThrow(/no está programada/);
  });

  it(
    "reconcileDueCards marca published/failed según el proveedor, y falla las huérfanas sin provider_ref",
    { timeout: 15_000 },
    async () => {
      const account = await connectAccount(userA, "linkedin");

      // Card A: se programa "de verdad" con un scheduledAt ya pasado del
      // lado del proveedor (bypass de la validación de 5 min — se arma el
      // estado directo por repo, como haría schedule() puertas adentro).
      // Más de RECONCILE_GRACE_MS (2 min) atrás: el barrido solo
      // considera "debidas" las cards que ya pasaron ese margen de gracia.
      const cardPublished = await createCard(TEXT_CONTENT, "linkedin");
      const pastDate = new Date(Date.now() - 3 * 60_000);
      const { providerRef: refPublished } = await provider.schedule({
        network: "linkedin",
        content: TEXT_CONTENT,
        scheduledAt: pastDate,
        accountProviderRef: account.providerRef,
        media: null,
      });
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, cardPublished.id, {
          socialAccountId: account.id,
          scheduledAt: pastDate,
        });
        await cardsRepo.attachProviderRef(tx, cardPublished.id, refPublished);
      });

      // Card B: "huérfana" — quedó scheduled sin provider_ref, como si el
      // proceso hubiera muerto entre markScheduling y attachProviderRef.
      const cardOrphaned = await createCard(TEXT_CONTENT, "linkedin");
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, cardOrphaned.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(future(10)),
        });
        // updated_at debe verse "vieja" para que el barrido la
        // detecte (el cutoff es now - 2min).
        await tx.execute(
          sql`update publication_cards set updated_at = now() - interval '5 minutes' where id = ${cardOrphaned.id}`,
        );
      });

      await service.reconcileDueCards(userA);

      const [rowPublished, rowOrphaned] = await dbService.runWithTenant(userA, async (tx) => [
        await cardsRepo.findById(tx, cardPublished.id),
        await cardsRepo.findById(tx, cardOrphaned.id),
      ]);
      expect(rowPublished?.status).toBe("published");
      expect(rowOrphaned?.status).toBe("failed");
      // F7.5: la reconciliación persiste el enlace al post junto con
      // published_at. El fake devuelve uno con forma de URL justo para que
      // este camino se pueda ejercitar sin proveedor real.
      expect(rowPublished?.postUrl).toMatch(/^https:\/\//);
      expect(rowOrphaned?.postUrl).toBeNull();
    },
  );

  // Con un proveedor que no da la URL (PostFast) la card se publica igual y
  // post_url se queda null — el frontend degrada solo, sin preguntar qué
  // proveedor está activo.
  it(
    "si el proveedor no da la URL, la card se publica igual con post_url null",
    { timeout: 15_000 },
    async () => {
      const provider = new NoUrlProvider();
      const noUrlService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        provider,
        assetsStub,
      );
      const card = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");

      await noUrlService.schedule(userA, card.id, {
        socialAccountId: account.id,
        scheduledAt: future(10),
      });
      await dbService.runWithTenant(userA, (tx) =>
        tx.execute(
          sql`update publication_cards set scheduled_at = now() - interval '5 minutes' where id = ${card.id}`,
        ),
      );

      await noUrlService.reconcileDueCards(userA);

      const row = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, card.id));
      expect(row?.status).toBe("published");
      expect(row?.postUrl).toBeNull();
    },
  );
  // ── F8: el pase global del cron ───────────────────────────────────────

  it(
    "reconcileAll resuelve varios tenants en un solo pase, con UNA llamada al proveedor",
    { timeout: 15_000 },
    async () => {
      const countingProvider = new CountingProvider();
      const globalService = new CardsServiceCtor(
        dbService,
        cardsRepo,
        channelsRepo,
        countingProvider,
        assetsStub,
      );

      // userB necesita su propio chat: hasta acá todas las cards colgaban de A.
      const chatB = await dbService.runWithTenant(userB, async (tx) => {
        const [chat] = await tx.insert(chats).values({ userId: userB }).returning({ id: chats.id });
        if (!chat) throw new Error("No se pudo crear el chat de userB");
        return chat.id;
      });

      const pastDate = new Date(Date.now() - 3 * 60_000);
      const scheduleDue = async (userId: string, chatId: string) => {
        const account = await connectAccount(userId, "linkedin");
        const card = await dbService.runWithTenant(userId, (tx) =>
          cardsRepo.insertCard(tx, {
            userId,
            chatId,
            network: "linkedin",
            content: TEXT_CONTENT,
          }),
        );
        const { providerRef } = await countingProvider.schedule({
          network: "linkedin",
          content: TEXT_CONTENT,
          scheduledAt: pastDate,
          accountProviderRef: account.providerRef,
          media: null,
        });
        await dbService.runWithTenant(userId, async (tx) => {
          await cardsRepo.markScheduling(tx, card.id, {
            socialAccountId: account.id,
            scheduledAt: pastDate,
          });
          await cardsRepo.attachProviderRef(tx, card.id, providerRef);
        });
        return { id: card.id, providerRef };
      };

      const cardA = await scheduleDue(userA, chatA);
      const cardB = await scheduleDue(userB, chatB);

      await globalService.reconcileAll();

      const rowA = await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, cardA.id));
      const rowB = await dbService.runWithTenant(userB, (tx) => cardsRepo.findById(tx, cardB.id));
      expect(rowA?.status).toBe("published");
      expect(rowB?.status).toBe("published");
      // Lo que de verdad se está probando: las cards de DOS tenants se
      // resolvieron en la MISMA consulta al proveedor. Con un pase por usuario
      // serían dos llamadas, y con cien usuarios, cien descargas de la misma
      // lista global.
      const juntas = countingProvider.batches.some(
        (batch) => batch.includes(cardA.providerRef) && batch.includes(cardB.providerRef),
      );
      expect(juntas).toBe(true);
    },
  );

  it(
    "el barrido cross-tenant solo ve cards scheduled, nunca draft ni published",
    { timeout: 15_000 },
    async () => {
      const draft = await createCard(TEXT_CONTENT, "linkedin");
      const account = await connectAccount(userA, "linkedin");
      const scheduled = await createCard(TEXT_CONTENT, "linkedin");
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, scheduled.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(Date.now() - 3 * 60_000),
        });
        await cardsRepo.attachProviderRef(tx, scheduled.id, "ref-visible");
      });
      const published = await createCard(TEXT_CONTENT, "linkedin");
      await dbService.runWithTenant(userA, (tx) =>
        tx.execute(
          sql`update publication_cards set status = 'published', published_at = now() where id = ${published.id}`,
        ),
      );

      const visto = await dbService.runWorkerScan(async (tx) => {
        const rows = await tx.select().from(publicationCards);
        return rows.map((r) => r.id);
      });

      expect(visto).toContain(scheduled.id);
      expect(visto).not.toContain(draft.id);
      expect(visto).not.toContain(published.id);
    },
  );

  it(
    "el barrido no ve las programadas a futuro, pero sí las huérfanas aunque su fecha sea futura",
    { timeout: 15_000 },
    async () => {
      const account = await connectAccount(userA, "linkedin");

      // Programada para dentro de diez minutos y confirmada por el proveedor:
      // no va a cambiar de estado en el pase de hoy, así que el worker ni
      // siquiera tiene por qué poder verla.
      const futura = await createCard(TEXT_CONTENT, "linkedin");
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, futura.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(future(10)),
        });
        await cardsRepo.attachProviderRef(tx, futura.id, `ref-futura-${futura.id}`);
      });

      // Huérfana con fecha TAMBIÉN futura: el proceso murió entre las dos
      // transacciones de schedule(), así que el proveedor nunca la recibió y
      // no se va a publicar nunca. Hay que cerrarla igual — si la policy la
      // acotara por fecha, se quedaría colgada para siempre.
      const huerfanaFutura = await createCard(TEXT_CONTENT, "linkedin");
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, huerfanaFutura.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(future(20)),
        });
      });

      const visto = await dbService.runWorkerScan(async (tx) => {
        const rows = await tx.select().from(publicationCards);
        return rows.map((r) => r.id);
      });

      expect(visto).not.toContain(futura.id);
      expect(visto).toContain(huerfanaFutura.id);
    },
  );

  // Las guardias anti-carrera de las escrituras del barrido (code review del
  // rango completo de F8). El pase LEE en una transacción y ESCRIBE en otra, y
  // desde F8 corre cada minuto sin depender de que nadie mire: entre las dos, el
  // usuario pudo cancelar o reprogramar. La regla es que la guardia repite la
  // condición del read, así que cada caso de abajo viola UN SOLO término —
  // dejando pasar los demás— para que el test no pueda aprobar por otra razón.
  it(
    "cada término de la guardia bloquea por su cuenta, y una card intacta sí se escribe",
    { timeout: 20_000 },
    async () => {
      const account = await connectAccount(userA, "linkedin");
      const enElPasado = new Date(Date.now() - 5 * 60_000);
      const cutoffVencidas = new Date(Date.now() - 2 * 60_000);
      // Cutoff en el FUTURO para las huérfanas: así `updated_at < cutoff` se
      // cumple siempre y lo único que puede bloquear es el término bajo prueba.
      const cutoffFuturo = new Date(Date.now() + 60_000);

      const nuevaCard = async () => createCard(TEXT_CONTENT, "linkedin");

      // (1) Solo falla el estado: cancelada, sin ref, updated_at reciente.
      const cancelada = await nuevaCard();
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, cancelada.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(future(10)),
        });
        await cardsRepo.cancelSchedule(tx, cancelada.id);
        await cardsRepo.markOrphansFailed(tx, [cancelada.id], cutoffFuturo, { reason: "no va" });
      });
      expect(
        (await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, cancelada.id)))
          ?.status,
      ).toBe("draft");

      // (2) Solo falla `provider_ref IS NULL`: sigue scheduled y ya tiene ref,
      // o sea que la programación se confirmó y no es huérfana.
      const conRef = await nuevaCard();
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, conRef.id, {
          socialAccountId: account.id,
          scheduledAt: new Date(future(10)),
        });
        await cardsRepo.attachProviderRef(tx, conRef.id, "ref-confirmada");
        await cardsRepo.markOrphansFailed(tx, [conRef.id], cutoffFuturo, { reason: "no va" });
      });
      expect(
        (await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, conRef.id)))?.status,
      ).toBe("scheduled");

      // (3) Solo falla el par: vencida de verdad, pero se le pasa OTRA ref
      // (el caso de PostFast, que recrea el post al reprogramar).
      const otraRef = await nuevaCard();
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, otraRef.id, {
          socialAccountId: account.id,
          scheduledAt: enElPasado,
        });
        await cardsRepo.attachProviderRef(tx, otraRef.id, "ref-nueva");
      });
      const porRef = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.markPublishedIfStillScheduled(tx, {
          id: otraRef.id,
          providerRef: "ref-vieja",
          cutoff: cutoffVencidas,
          publishedAt: new Date(),
          postUrl: "https://fake.local/p/vieja",
          platformPostId: null,
        }),
      );
      expect(porRef).toBeUndefined();

      // (4) Solo falla `scheduled_at`: el caso que casi se nos escapa.
      // markRescheduled conserva la ref y el PATCH de Upload-Post devuelve el
      // MISMO job_id, así que el par sigue coincidiendo — lo único que cambió
      // es la hora.
      const movida = await nuevaCard();
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, movida.id, {
          socialAccountId: account.id,
          scheduledAt: enElPasado,
        });
        await cardsRepo.attachProviderRef(tx, movida.id, "ref-estable");
        await cardsRepo.markRescheduled(tx, movida.id, { scheduledAt: new Date(future(20)) });
      });
      const porFecha = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.markPublishedIfStillScheduled(tx, {
          id: movida.id,
          providerRef: "ref-estable",
          cutoff: cutoffVencidas,
          publishedAt: new Date(),
          postUrl: "https://fake.local/p/estable",
          platformPostId: null,
        }),
      );
      expect(porFecha).toBeUndefined();
      expect(
        (await dbService.runWithTenant(userA, (tx) => cardsRepo.findById(tx, movida.id)))?.postUrl,
      ).toBeNull();

      // (5) Control positivo: sin esto, una guardia que bloqueara TODO pasaría
      // los cuatro casos de arriba.
      const intacta = await nuevaCard();
      await dbService.runWithTenant(userA, async (tx) => {
        await cardsRepo.markScheduling(tx, intacta.id, {
          socialAccountId: account.id,
          scheduledAt: enElPasado,
        });
        await cardsRepo.attachProviderRef(tx, intacta.id, "ref-intacta");
      });
      const escrita = await dbService.runWithTenant(userA, (tx) =>
        cardsRepo.markPublishedIfStillScheduled(tx, {
          id: intacta.id,
          providerRef: "ref-intacta",
          cutoff: cutoffVencidas,
          publishedAt: new Date(),
          postUrl: "https://fake.local/p/intacta",
          platformPostId: "fake-post-ref-intacta",
        }),
      );
      expect(escrita?.status).toBe("published");
      // El id nativo se persiste en la MISMA escritura que published_at: si
      // se guardara aparte, una card publicada podría quedarse sin él y sin
      // nadie que vuelva a mirarla (el barrido solo lee `scheduled`), y esa
      // publicación no tendría métricas nunca (F8.7).
      expect(escrita?.platformPostId).toBe("fake-post-ref-intacta");
    },
  );

  // ── F7: listados que alimentan el Calendario ──────────────────────────
  //
  // Se prueban contra Postgres real por lo mismo que el resto del archivo:
  // lo que está bajo prueba es el RLS, el join a chats por carpeta y el
  // orden que devuelve el planner, no una rama de JS.
  describe("listados del Calendario (F7)", () => {
    // Ventana lejana a propósito: los demás tests del archivo programan a
    // `future(N minutos)`, o sea alrededor de "ahora". Aislar el rango en
    // 2031 hace que estas aserciones puedan ser de igualdad exacta en vez
    // de "contiene", sin depender del orden en que corran los tests.
    const BASE = new Date("2031-03-10T00:00:00.000Z");
    const at = (days: number, hours = 0) =>
      new Date(BASE.getTime() + days * 86_400_000 + hours * 3_600_000);
    const WINDOW_FROM = BASE;
    const WINDOW_TO = at(7);

    const accounts: Partial<Record<SocialNetwork, string>> = {};
    let folderId: string;
    let chatInFolder: string;
    let ids: Record<string, string>;

    beforeAll(async () => {
      for (const network of ["linkedin", "instagram", "x"] as const) {
        accounts[network] = (await connectAccount(userA, network)).id;
      }

      ({ folderId, chatInFolder } = await dbService.runWithTenant(userA, async (tx) => {
        const [folder] = await tx
          .insert(folders)
          .values({ userId: userA, name: "Cliente Acme" })
          .returning({ id: folders.id });
        if (!folder) throw new Error("No se pudo crear la carpeta de prueba");
        const [chat] = await tx
          .insert(chats)
          .values({ userId: userA, folderId: folder.id })
          .returning({ id: chats.id });
        if (!chat) throw new Error("No se pudo crear el chat de la carpeta");
        return { folderId: folder.id, chatInFolder: chat.id };
      }));

      // Se arma la escena entera acá y no en cada test: son lecturas puras,
      // ningún test de este describe muta las cards.
      const place = async (opts: {
        network: SocialNetwork;
        scheduledAt: Date;
        published?: boolean;
        chatId?: string;
        orphan?: boolean;
      }) =>
        dbService.runWithTenant(userA, async (tx) => {
          const card = await cardsRepo.insertCard(tx, {
            userId: userA,
            chatId: opts.chatId ?? chatA,
            network: opts.network,
            content: TEXT_CONTENT,
          });
          const accountId = accounts[opts.network];
          if (!accountId) throw new Error(`Sin cuenta de prueba para ${opts.network}`);
          await cardsRepo.markScheduling(tx, card.id, {
            socialAccountId: accountId,
            scheduledAt: opts.scheduledAt,
          });
          // El ref sintético NO es decorativo: markScheduling deja
          // provider_ref en null a propósito, y el barrido marca
          // `failed` cualquier card `scheduled` sin ref con más de
          // RECONCILE_GRACE_MS (2 min) de antigüedad — sin mirar
          // scheduled_at. listByRange arranca con maybeReconcile y el
          // beforeEach construye un CardsService nuevo, así que el cooldown
          // tampoco protege: si este describe tarda más de dos minutos
          // contra la DB tunelizada, las fixtures se volvían `failed` a
          // mitad de la corrida. Mismo motivo por el que seed-dev.ts los
          // falsea.
          await cardsRepo.attachProviderRef(tx, card.id, `pf_spec_${randomUUID()}`);
          if (opts.published) {
            await tx.execute(
              sql`update publication_cards set status = 'published', published_at = ${opts.scheduledAt} where id = ${card.id}`,
            );
          }
          if (opts.orphan) {
            // insertCard exige chatId; la orfandad real la produce borrar el
            // chat (FK "set null"). Se simula el estado final directamente.
            await tx.execute(
              sql`update publication_cards set chat_id = null where id = ${card.id}`,
            );
          }
          return card.id;
        });

      ids = {
        liMorning: await place({ network: "linkedin", scheduledAt: at(0, 9) }),
        igNoon: await place({ network: "instagram", scheduledAt: at(0, 12) }),
        xPublished: await place({ network: "x", scheduledAt: at(1, 8), published: true }),
        orphan: await place({ network: "linkedin", scheduledAt: at(2, 10), orphan: true }),
        inFolder: await place({
          network: "instagram",
          scheduledAt: at(3, 18),
          chatId: chatInFolder,
        }),
        outOfRange: await place({ network: "linkedin", scheduledAt: at(40, 9) }),
        loose: (await createCard(TEXT_CONTENT, "linkedin")).id,
      };
    }, 30_000);

    it(
      "trae el rango completo en cualquier estado, ordenado por hora, y deja fuera lo de afuera",
      { timeout: 15_000 },
      async () => {
        const rows = await service.listByRange(userA, WINDOW_FROM, WINDOW_TO);

        expect(rows.map((row) => row.id)).toEqual([
          ids.liMorning,
          ids.igNoon,
          ids.xPublished,
          ids.orphan,
          ids.inFolder,
        ]);
        // El publicado sigue en el calendario (decisión de producto: el
        // pipeline no borra su historia) — findConflicts jamás lo devolvería.
        expect(rows.find((row) => row.id === ids.xPublished)?.status).toBe("published");
        // El borrador sin fecha no cae en ningún rango.
        expect(rows.some((row) => row.id === ids.loose)).toBe(false);
      },
    );

    it(
      "F12.9: lo que falló se busca por cuándo falló, no por su fecha",
      { timeout: 15_000 },
      async () => {
        // Falla al programarla, con su fecha a 40 días: fuera de cualquier rango cercano.
        await dbService.runWithTenant(userA, (tx) =>
          tx.execute(
            sql`update publication_cards set status = 'failed', failed_at = now() where id = ${ids.outOfRange}`,
          ),
        );
        const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const failedIds = async (userId: string, since: Date, network?: "linkedin" | "x") =>
          (await service.listFailedSince(userId, since, network)).map((row) => row.id);

        expect(await failedIds(userA, hourAgo)).toContain(ids.outOfRange);
        expect(await failedIds(userA, hourAgo, "x")).not.toContain(ids.outOfRange);
        expect(await failedIds(userA, new Date(Date.now() + 60 * 60 * 1000))).toEqual([]);
        expect(await failedIds(userB, hourAgo)).not.toContain(ids.outOfRange);
      },
    );

    it("filtra por estado y por red", { timeout: 15_000 }, async () => {
      const scheduled = await service.listByRange(userA, WINDOW_FROM, WINDOW_TO, {
        status: ["scheduled"],
      });
      expect(scheduled.some((row) => row.id === ids.xPublished)).toBe(false);
      expect(scheduled.map((row) => row.id)).toContain(ids.liMorning);

      const instagram = await service.listByRange(userA, WINDOW_FROM, WINDOW_TO, {
        network: ["instagram"],
      });
      expect(instagram.map((row) => row.id)).toEqual([ids.igNoon, ids.inFolder]);
    });

    it(
      "el filtro por carpeta sale del chat de origen, así que la card huérfana no matchea",
      { timeout: 15_000 },
      async () => {
        const rows = await service.listByRange(userA, WINDOW_FROM, WINDOW_TO, { folderId });

        expect(rows.map((row) => row.id)).toEqual([ids.inFolder]);
        expect(rows.some((row) => row.id === ids.orphan)).toBe(false);
      },
    );

    it("el RLS aísla el calendario entre usuarios", { timeout: 15_000 }, async () => {
      const rows = await service.listByRange(userB, WINDOW_FROM, WINDOW_TO);
      expect(rows).toEqual([]);
    });

    it("listDrafts solo devuelve borradores sin fecha", { timeout: 15_000 }, async () => {
      const drafts = await service.listDrafts(userA);

      expect(drafts.map((row) => row.id)).toContain(ids.loose);
      expect(drafts.some((row) => row.id === ids.liMorning)).toBe(false);
      expect(drafts.every((row) => row.status === "draft" && row.scheduledAt === null)).toBe(true);
    });
  });
});
