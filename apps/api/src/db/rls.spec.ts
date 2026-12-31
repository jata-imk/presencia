import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  aiRunSteps,
  aiUsageEvents,
  appConnections,
  assets,
  assistantActions,
  brandVoices,
  cardAssetPicks,
  channelLinks,
  chatShares,
  chatSummaries,
  chats,
  folderFiles,
  folders,
  imageGenerations,
  memoryChunks,
  memoryEntries,
  memorySummaries,
  messageAttachments,
  messages,
  cadenceTargets,
  opsAlerts,
  postMetrics,
  publicationCards,
  ritmoNarrations,
  socialAccounts,
  socialConnectIntents,
  toolPermissions,
  users,
  webReads,
} from "./schema.js";
// Import solo de tipo: el módulo real se carga en beforeAll, después de
// poblar process.env (env.ts valida el entorno en el import).
import type { DbService as DbServiceType } from "./db.service.js";
import { EMBEDDING_DIMENSIONS } from "../ai/provider-registry.js";

// DoD de F2: el aislamiento cross-tenant se prueba contra la base real,
// conectando como presencia_app (APP_DATABASE_URL) — con el rol owner,
// FORCE ROW LEVEL SECURITY no se ejercitaría de verdad (ADR-003).

let dbService: DbServiceType;
let userA: string;
let userB: string;
let chatA: string;

describe("RLS tenant_isolation", () => {
  beforeAll(async () => {
    // Mismo .env de la raíz que usan tsx --env-file y drizzle.config; en CI
    // las variables llegan por entorno y el archivo no existe.
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual
    }
    const { DbService } = await import("./db.service.js");
    dbService = new DbService();

    // users no tiene RLS (la administra Better Auth); el insert directo es válido.
    const [a, b] = await dbService.db
      .insert(users)
      .values([
        { name: "Tenant A", email: `rls-a-${randomUUID()}@test.local` },
        { name: "Tenant B", email: `rls-b-${randomUUID()}@test.local` },
      ])
      .returning({ id: users.id });
    if (!a || !b) throw new Error("No se pudieron crear los usuarios de prueba");
    userA = a.id;
    userB = b.id;

    chatA = await dbService.runWithTenant(userA, async (tx) => {
      const [chat] = await tx
        .insert(chats)
        .values({ userId: userA, title: "Chat privado de A" })
        .returning({ id: chats.id });
      if (!chat) throw new Error("No se pudo crear el chat de prueba");
      await tx.insert(messages).values({
        chatId: chat.id,
        userId: userA,
        role: "user",
        parts: [{ type: "text", text: "hola" }],
      });
      return chat.id;
    });
  }, 30_000);

  afterAll(async () => {
    // El cascade de la FK borra chats/messages: las acciones de integridad
    // referencial no pasan por RLS (comportamiento documentado de Postgres).
    await dbService.db.delete(users).where(inArray(users.id, [userA, userB]));
    await dbService.onModuleDestroy();
  }, 30_000);

  it("el dueño ve sus propias filas", { timeout: 15_000 }, async () => {
    const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(chats));
    expect(rows.map((c) => c.id)).toContain(chatA);
  });

  it("otro tenant no lee chats ni mensajes ajenos", { timeout: 15_000 }, async () => {
    const { chatRows, messageRows } = await dbService.runWithTenant(userB, async (tx) => ({
      chatRows: await tx.select().from(chats),
      messageRows: await tx.select().from(messages),
    }));
    expect(chatRows).toHaveLength(0);
    expect(messageRows).toHaveLength(0);
  });

  it("otro tenant no puede insertar filas a nombre ajeno", { timeout: 15_000 }, async () => {
    // Drizzle envuelve el error de Postgres; el motivo real viene en cause.
    const error: unknown = await dbService
      .runWithTenant(userB, (tx) =>
        tx.insert(messages).values({
          chatId: chatA,
          userId: userA,
          role: "user",
          parts: [{ type: "text", text: "intruso" }],
        }),
      )
      .then(
        () => null,
        (e: unknown) => e,
      );
    expect(error).toBeInstanceOf(Error);
    expect(String((error as Error).cause)).toMatch(/row-level security/);
  });

  it("sin tenant fijado no hay acceso", { timeout: 15_000 }, async () => {
    // Fuera de runWithTenant no existe app.user_id: la policy no puede
    // evaluarse y Postgres rechaza la query (default-deny, nunca fuga).
    await expect(dbService.db.select().from(chats)).rejects.toThrow();
  });

  // F4: brand_voices alimenta el system prompt — mismo patrón de
  // tenant_isolation, misma verificación contra Postgres real. El cascade
  // de la FK userId al borrar users (afterAll de arriba) limpia esta fila.
  describe("brand_voices", () => {
    let voiceA: string;

    beforeAll(async () => {
      voiceA = await dbService.runWithTenant(userA, async (tx) => {
        const [voice] = await tx
          .insert(brandVoices)
          .values({ userId: userA, name: "Mi voz", isDefault: true, niche: ["comida"] })
          .returning({ id: brandVoices.id });
        if (!voice) throw new Error("No se pudo crear la voz de prueba");
        return voice.id;
      });
    }, 15_000);

    it("el dueño ve su propia voz de marca", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(brandVoices));
      expect(rows.map((v) => v.id)).toContain(voiceA);
    });

    it("otro tenant no lee la voz de marca ajena", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(brandVoices));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede insertar una voz a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(brandVoices).values({ userId: userA, name: "Intrusa" }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });
  });

  // F6 PR8: folders (Carpetas) — tabla desde F0/F4 pero sin rutas hasta
  // ahora. Mismo patrón de tenant_isolation que brand_voices.
  describe("folders", () => {
    let folderA: string;

    beforeAll(async () => {
      folderA = await dbService.runWithTenant(userA, async (tx) => {
        const [folder] = await tx
          .insert(folders)
          .values({ userId: userA, name: "Marca personal", icon: "💼" })
          .returning({ id: folders.id });
        if (!folder) throw new Error("No se pudo crear la carpeta de prueba");
        return folder.id;
      });
    }, 15_000);

    it("el dueño ve su propia carpeta", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(folders));
      expect(rows.map((f) => f.id)).toContain(folderA);
    });

    it("otro tenant no lee la carpeta ajena", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(folders));
      expect(rows).toHaveLength(0);
    });

    it(
      "otro tenant no puede insertar una carpeta a nombre ajeno",
      { timeout: 15_000 },
      async () => {
        const error: unknown = await dbService
          .runWithTenant(userB, (tx) =>
            tx.insert(folders).values({ userId: userA, name: "Intrusa" }),
          )
          .then(
            () => null,
            (e: unknown) => e,
          );
        expect(error).toBeInstanceOf(Error);
        expect(String((error as Error).cause)).toMatch(/row-level security/);
      },
    );

    // El caso real que esto previene: ChatService.moveToFolder no debe
    // aceptar el folderId de OTRO tenant solo porque el FK de Postgres
    // valida existencia física, no visibilidad por RLS (ver
    // FoldersService.assertOwnsFolder).
    it("otro tenant no ve la carpeta ajena aunque sepa su id", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(folders).where(eq(folders.id, folderA)),
      );
      expect(rows).toHaveLength(0);
    });

    // F6.5: el conteo de FoldersRepository.list es un LEFT JOIN a chats, o
    // sea que cruza dos tablas — hay que confirmar que RLS filtra las DOS
    // y que el conteo de A nunca ve chats de B.
    it("el conteo por carpeta no cruza tenants", { timeout: 15_000 }, async () => {
      // B intenta meter un chat en la carpeta de A. RLS le esconde la
      // carpeta, pero el FK es físico: lo que lo frena es que la fila que
      // inserta tiene que ser suya (user_id = B), y entonces el conteo de
      // A —que corre bajo el tenant de A— nunca la ve.
      await dbService.runWithTenant(userB, (tx) =>
        tx.insert(chats).values({ userId: userB, title: "De B", folderId: folderA }),
      );

      const [row] = await dbService.runWithTenant(userA, (tx) =>
        tx
          .select({ id: folders.id, chatCount: sql<number>`count(${chats.id})::int` })
          .from(folders)
          .leftJoin(chats, and(eq(chats.folderId, folders.id), isNull(chats.archivedAt)))
          .where(eq(folders.id, folderA))
          .groupBy(folders.id),
      );
      expect(row?.chatCount).toBe(0);

      await dbService.runWithTenant(userB, (tx) =>
        tx.delete(chats).where(eq(chats.folderId, folderA)),
      );
    });
  });

  // F12.7: los archivos de una carpeta. El FK de folder_id es físico: lo que
  // frena a otro tenant es el RLS de la tabla, no el de folders.
  describe("folder_files", () => {
    let folderA: string;
    let fileA: string;

    const documento = (userId: string, folderId: string) => ({
      userId,
      folderId,
      kind: "text" as const,
      filename: "menu.md",
      mimeType: "text/markdown",
      sizeBytes: 1,
      storageKey: `${userId}/carpetas/menu.md`,
    });

    beforeAll(async () => {
      [folderA, fileA] = await dbService.runWithTenant(userA, async (tx) => {
        const [folder] = await tx
          .insert(folders)
          .values({ userId: userA, name: "Con archivos" })
          .returning({ id: folders.id });
        const [file] = await tx
          .insert(folderFiles)
          .values(documento(userA, folder!.id))
          .returning({ id: folderFiles.id });
        return [folder!.id, file!.id] as const;
      });
    }, 15_000);

    it("otro tenant no lee, no cambia ni borra el archivo ajeno", { timeout: 15_000 }, async () => {
      const visto = await dbService.runWithTenant(userB, async (tx) => ({
        leidos: await tx.select().from(folderFiles).where(eq(folderFiles.id, fileA)),
        cambiados: await tx
          .update(folderFiles)
          .set({ description: "mío" })
          .where(eq(folderFiles.id, fileA))
          .returning(),
        borrados: await tx.delete(folderFiles).where(eq(folderFiles.id, fileA)).returning(),
      }));
      expect(visto).toEqual({ leidos: [], cambiados: [], borrados: [] });
      const suyos = await dbService.runWithTenant(userA, (tx) => tx.select().from(folderFiles));
      expect(suyos).toMatchObject([{ id: fileA, description: null }]);
    });

    it("otro tenant no inserta un archivo a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) => tx.insert(folderFiles).values(documento(userA, folderA)))
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it(
      "uno suyo colado en una carpeta ajena no se ve desde ella",
      { timeout: 15_000 },
      async () => {
        await dbService.runWithTenant(userB, (tx) =>
          tx.insert(folderFiles).values(documento(userB, folderA)),
        );
        const deA = await dbService.runWithTenant(userA, (tx) =>
          tx.select().from(folderFiles).where(eq(folderFiles.folderId, folderA)),
        );
        expect(deA.map((f) => f.id)).toEqual([fileA]);
        await dbService.runWithTenant(userB, (tx) => tx.delete(folderFiles));
      },
    );
  });

  // F6.5: fijar chats. El pin es una columna nueva sobre una tabla que ya
  // tenía RLS desde 0001 — se verifica que la policy la cubre igual, más
  // el invariante de que archivar limpia el pin (CHECK en DB).
  describe("chats · pinned_at", () => {
    let chatA: string;

    beforeAll(async () => {
      chatA = await dbService.runWithTenant(userA, async (tx) => {
        const [chat] = await tx
          .insert(chats)
          .values({ userId: userA, title: "Fijado de prueba" })
          .returning({ id: chats.id });
        if (!chat) throw new Error("No se pudo crear el chat de prueba");
        return chat.id;
      });
    }, 15_000);

    it("otro tenant no puede fijar un chat ajeno", { timeout: 15_000 }, async () => {
      // Bajo RLS un UPDATE sobre fila ajena no lanza: afecta 0 filas. Por
      // eso los servicios hacen getChat primero para dar un 404 explícito.
      await dbService.runWithTenant(userB, (tx) =>
        tx.update(chats).set({ pinnedAt: new Date() }).where(eq(chats.id, chatA)),
      );
      const [row] = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(chats).where(eq(chats.id, chatA)),
      );
      expect(row?.pinnedAt).toBeNull();
    });

    // F6.5: la búsqueda (ADR-017) cruza chats, messages, folders y cards
    // con índices GIN. Los índices son globales a la tabla, así que hay que
    // confirmar que RLS sigue filtrando por tenant DESPUÉS del índice — un
    // hit del GIN sobre una fila ajena no debe llegar al resultado.
    it("la búsqueda no cruza tenants", { timeout: 15_000 }, async () => {
      const marca = `zzqx-${randomUUID().slice(0, 8)}`;
      await dbService.runWithTenant(userA, (tx) =>
        tx
          .update(chats)
          .set({ title: `Secreto ${marca}` })
          .where(eq(chats.id, chatA)),
      );

      const mios = await dbService.runWithTenant(userA, (tx) =>
        tx
          .select({ id: chats.id })
          .from(chats)
          .where(sql`${marca} <% f_unaccent(${chats.title})`),
      );
      expect(mios.map((c) => c.id)).toContain(chatA);

      const ajenos = await dbService.runWithTenant(userB, (tx) =>
        tx
          .select({ id: chats.id })
          .from(chats)
          .where(sql`${marca} <% f_unaccent(${chats.title})`),
      );
      expect(ajenos).toHaveLength(0);
    });

    it("el CHECK impide fijar y archivar a la vez", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userA, (tx) =>
          tx
            .update(chats)
            .set({ pinnedAt: new Date(), archivedAt: new Date() })
            .where(eq(chats.id, chatA)),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/chats_not_pinned_and_archived/);
    });
  });

  // F4.5: ai_usage_events alimenta el ledger de créditos de F5 — mismo
  // patrón de tenant_isolation, más una verificación extra específica de
  // esta tabla: es append-only por diseño (0006_rls_ai_usage_events revoca
  // UPDATE/DELETE al rol de la API), no solo por convención.
  describe("ai_usage_events", () => {
    let eventA: string;

    beforeAll(async () => {
      eventA = await dbService.runWithTenant(userA, async (tx) => {
        const [event] = await tx
          .insert(aiUsageEvents)
          .values({
            userId: userA,
            chatId: chatA,
            taskKind: "chat",
            provider: "google",
            model: "gemini-3.6-flash",
            inputTokens: 100,
            outputTokens: 20,
            stepsCount: 1,
            durationMs: 500,
            providerRaw: { steps: [], finishReason: "stop" },
          })
          .returning({ id: aiUsageEvents.id });
        if (!event) throw new Error("No se pudo crear el evento de usage de prueba");
        return event.id;
      });
    }, 15_000);

    it("el dueño ve su propio evento de usage", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(aiUsageEvents));
      expect(rows.map((e) => e.id)).toContain(eventA);
    });

    it("otro tenant no lee el usage ajeno", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(aiUsageEvents));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede insertar un evento a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(aiUsageEvents).values({
            userId: userA,
            taskKind: "chat",
            provider: "google",
            model: "gemini-3.6-flash",
            inputTokens: 1,
            outputTokens: 1,
            stepsCount: 1,
            durationMs: 1,
            providerRaw: {},
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it(
      "presencia_app no puede modificar ni borrar un evento existente (append-only)",
      { timeout: 15_000 },
      async () => {
        const updateError: unknown = await dbService
          .runWithTenant(userA, (tx) =>
            tx.update(aiUsageEvents).set({ outputTokens: 999 }).where(eq(aiUsageEvents.id, eventA)),
          )
          .then(
            () => null,
            (e: unknown) => e,
          );
        expect(updateError).toBeInstanceOf(Error);
        expect(String((updateError as Error).cause)).toMatch(/permission denied/);

        const deleteError: unknown = await dbService
          .runWithTenant(userA, (tx) =>
            tx.delete(aiUsageEvents).where(eq(aiUsageEvents.id, eventA)),
          )
          .then(
            () => null,
            (e: unknown) => e,
          );
        expect(deleteError).toBeInstanceOf(Error);
        expect(String((deleteError as Error).cause)).toMatch(/permission denied/);
      },
    );
  });

  // F6: social_accounts / social_connect_intents (ADR-009 addendum) — mismo
  // patrón de tenant_isolation, más una verificación específica de
  // social_accounts: el índice único sobre provider_ref es GLOBAL (no por
  // usuario) a propósito, y debe seguir cortando en seco incluso cuando el
  // que intenta insertar no puede ver la fila existente por RLS — es la base
  // del mecanismo anti-robo de cuenta en ChannelsService.claimConnectIntent.
  describe("social_accounts / social_connect_intents", () => {
    let accountA: string;

    beforeAll(async () => {
      accountA = await dbService.runWithTenant(userA, async (tx) => {
        const [account] = await tx
          .insert(socialAccounts)
          .values({ userId: userA, network: "linkedin", providerRef: `pf_${randomUUID()}` })
          .returning({ id: socialAccounts.id, providerRef: socialAccounts.providerRef });
        if (!account) throw new Error("No se pudo crear la cuenta de prueba");
        return account.id;
      });
    }, 15_000);

    it("el dueño ve su propia cuenta conectada", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(socialAccounts));
      expect(rows.map((a) => a.id)).toContain(accountA);
    });

    it("otro tenant no lee cuentas ajenas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(socialAccounts));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede insertar una cuenta a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx
            .insert(socialAccounts)
            .values({ userId: userA, network: "x", providerRef: `pf_${randomUUID()}` }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it(
      "el índice único de provider_ref corta un robo de cuenta entre tenants " +
        "aunque RLS le esconda la fila existente al segundo tenant",
      { timeout: 15_000 },
      async () => {
        const [existing] = await dbService.runWithTenant(userA, (tx) =>
          tx
            .select({ providerRef: socialAccounts.providerRef })
            .from(socialAccounts)
            .where(eq(socialAccounts.id, accountA)),
        );
        if (!existing) throw new Error("Fixture accountA no encontrada");

        // userB no puede ver la fila de userA (ya probado arriba), pero el
        // índice único es a nivel de tabla, no de policy — debe rechazar
        // igual, aunque el conflicto sea "invisible" para quien lo dispara.
        const error: unknown = await dbService
          .runWithTenant(userB, (tx) =>
            tx.insert(socialAccounts).values({
              userId: userB,
              network: "x",
              providerRef: existing.providerRef,
            }),
          )
          .then(
            () => null,
            (e: unknown) => e,
          );
        expect(error).toBeInstanceOf(Error);
        expect(String((error as Error).cause)).toMatch(
          /duplicate key value violates unique constraint "social_accounts_provider_ref"/,
        );
      },
    );

    it(
      "otro tenant no lee ni escribe intents de conexión ajenos",
      { timeout: 15_000 },
      async () => {
        const intentA = await dbService.runWithTenant(userA, async (tx) => {
          const [intent] = await tx
            .insert(socialConnectIntents)
            .values({
              userId: userA,
              knownAccountRefs: [],
              expiresAt: new Date(Date.now() + 60_000),
            })
            .returning({ id: socialConnectIntents.id });
          if (!intent) throw new Error("No se pudo crear el intent de prueba");
          return intent.id;
        });

        const rowsForB = await dbService.runWithTenant(userB, (tx) =>
          tx.select().from(socialConnectIntents).where(eq(socialConnectIntents.id, intentA)),
        );
        expect(rowsForB).toHaveLength(0);

        const error: unknown = await dbService
          .runWithTenant(userB, (tx) =>
            tx
              .insert(socialConnectIntents)
              .values({ userId: userA, knownAccountRefs: [], expiresAt: new Date() }),
          )
          .then(
            () => null,
            (e: unknown) => e,
          );
        expect(error).toBeInstanceOf(Error);
        expect(String((error as Error).cause)).toMatch(/row-level security/);
      },
    );
  });

  // F6: publication_cards ya tenía la policy desde 0001 (F0) pero nunca se
  // había probado contra Postgres real — se cierra ese hueco acá, junto con
  // el FK nuevo social_account_id (migración 0011_cards_social_account).
  describe("publication_cards", () => {
    let cardA: string;

    beforeAll(async () => {
      cardA = await dbService.runWithTenant(userA, async (tx) => {
        const [card] = await tx
          .insert(publicationCards)
          .values({
            userId: userA,
            chatId: chatA,
            archetype: "text_first",
            network: "linkedin",
            content: { archetype: "text_first", body: "hola", hashtags: [], assetIds: [] },
          })
          .returning({ id: publicationCards.id });
        if (!card) throw new Error("No se pudo crear la card de prueba");
        return card.id;
      });
    }, 15_000);

    it("el dueño ve su propia card", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(publicationCards));
      expect(rows.map((c) => c.id)).toContain(cardA);
    });

    it("otro tenant no lee cards ajenas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(publicationCards));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede insertar una card a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(publicationCards).values({
            userId: userA,
            chatId: chatA,
            archetype: "text_first",
            network: "x",
            content: { archetype: "text_first", body: "intruso", hashtags: [], assetIds: [] },
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it(
      "otro tenant no puede apuntar social_account_id a una cuenta ajena por FK (aunque no la vea)",
      { timeout: 15_000 },
      async () => {
        const accountA = await dbService.runWithTenant(userA, async (tx) => {
          const [account] = await tx
            .insert(socialAccounts)
            .values({ userId: userA, network: "linkedin", providerRef: `pf_${randomUUID()}` })
            .returning({ id: socialAccounts.id });
          if (!account) throw new Error("No se pudo crear la cuenta de prueba");
          return account.id;
        });

        // El FK en sí no está gobernado por RLS (existencia, no dueño) — la
        // fila de userA sí se puede referenciar desde otro tenant a nivel
        // de Postgres. La defensa real es de aplicación: CardsService
        // valida la cuenta con ChannelsRepository.findAccountById() DENTRO
        // de la transacción del tenant que programa, que sí filtra por RLS
        // (ver cards.service.spec.ts). Este test documenta ese límite, no
        // lo cierra en la DB.
        const cardB = await dbService.runWithTenant(userB, async (tx) => {
          const [card] = await tx
            .insert(publicationCards)
            .values({
              userId: userB,
              chatId: chatA,
              archetype: "text_first",
              network: "linkedin",
              socialAccountId: accountA,
              content: { archetype: "text_first", body: "hola", hashtags: [], assetIds: [] },
            })
            .returning({
              id: publicationCards.id,
              socialAccountId: publicationCards.socialAccountId,
            });
          if (!card) throw new Error("No se pudo crear la card de prueba");
          return card;
        });
        expect(cardB.socialAccountId).toBe(accountA);

        await dbService.runWithTenant(userB, (tx) =>
          tx.delete(publicationCards).where(eq(publicationCards.id, cardB.id)),
        );
      },
    );

    // F6 PR8: chatId pasó a nullable + onDelete:"set null" (migración
    // 0012) — una card sobrevive al chat que la originó en vez de
    // cascadear con él. Este test es justo lo que ChatService.deleteChat
    // depende que sea cierto (ahí se rechaza el borrado si la card sigue
    // "scheduled"; para una "draft" como esta, el borrado del chat sí
    // procede y la card queda huérfana).
    it(
      "la card sobrevive con chatId null si se borra el chat que la originó",
      { timeout: 15_000 },
      async () => {
        const { chatId, cardId } = await dbService.runWithTenant(userA, async (tx) => {
          const [chat] = await tx
            .insert(chats)
            .values({ userId: userA, title: "Chat a borrar" })
            .returning({ id: chats.id });
          if (!chat) throw new Error("No se pudo crear el chat de prueba");
          const [card] = await tx
            .insert(publicationCards)
            .values({
              userId: userA,
              chatId: chat.id,
              archetype: "text_first",
              network: "linkedin",
              content: { archetype: "text_first", body: "sobrevive", hashtags: [], assetIds: [] },
            })
            .returning({ id: publicationCards.id });
          if (!card) throw new Error("No se pudo crear la card de prueba");
          return { chatId: chat.id, cardId: card.id };
        });

        await dbService.runWithTenant(userA, (tx) => tx.delete(chats).where(eq(chats.id, chatId)));

        const rows = await dbService.runWithTenant(userA, (tx) =>
          tx.select().from(publicationCards).where(eq(publicationCards.id, cardId)),
        );
        expect(rows).toHaveLength(1);
        expect(rows[0]?.chatId).toBeNull();

        await dbService.runWithTenant(userA, (tx) =>
          tx.delete(publicationCards).where(eq(publicationCards.id, cardId)),
        );
      },
    );
  });
  // F12 PR11: la imagen que se pide desde una propuesta del chat. Su fila
  // lleva `chat_id`, y el bloque del chat la lee por ese chat: otro tenant no
  // la ve aunque conozca el id. Igual que `social_account_id` arriba, la FK no
  // pasa por RLS; la defensa contra colgarla de un chat ajeno es del servicio
  // (`ImageGenerationService.requestFromChat` → 404, en su spec).
  describe("image_generations · chat", () => {
    let requestId: string;

    beforeAll(async () => {
      requestId = randomUUID();
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(imageGenerations).values({
          userId: userA,
          batchId: randomUUID(),
          kind: "generate",
          providerSlot: "1",
          provider: "fake",
          model: "fake",
          prompt: "compuesto",
          description: "Fondo de acuarela",
          aspectRatio: "4:5",
          origin: "chat",
          chatId: chatA,
          requestId,
        }),
      );
    }, 15_000);

    it("el dueño la lee por su chat y otro tenant no", { timeout: 15_000 }, async () => {
      const byChat = (user: string) =>
        dbService.runWithTenant(user, (tx) =>
          tx.select().from(imageGenerations).where(eq(imageGenerations.chatId, chatA)),
        );
      expect((await byChat(userA)).map((r) => r.requestId)).toContain(requestId);
      expect(await byChat(userB)).toHaveLength(0);
    });

    it("otro tenant no puede insertarla a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(imageGenerations).values({
            userId: userA,
            batchId: randomUUID(),
            kind: "generate",
            providerSlot: "1",
            provider: "fake",
            model: "fake",
            prompt: "intruso",
            aspectRatio: "1:1",
            origin: "chat",
            chatId: chatA,
            requestId: randomUUID(),
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it("una del chat sin propuesta la rechaza el check", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userA, (tx) =>
          tx.insert(imageGenerations).values({
            userId: userA,
            batchId: randomUUID(),
            kind: "generate",
            providerSlot: "1",
            provider: "fake",
            model: "fake",
            prompt: "sin llave",
            aspectRatio: "1:1",
            origin: "chat",
            chatId: chatA,
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/image_generations_chat_request/);
    });
  });

  // F11 (ADR-030): los vínculos de Telegram. El bot lee sin tenant para saber
  // de quién es un update (policy worker_scan de 0059): solo pendientes y
  // activos, nunca revocados, y solo lectura.
  describe("channel_links", () => {
    let linkA: string;
    const externalA = `tg-${randomUUID()}`;

    beforeAll(async () => {
      linkA = await dbService.runWithTenant(userA, async (tx) => {
        const [row] = await tx
          .insert(channelLinks)
          .values({ userId: userA, channel: "telegram", status: "active", externalId: externalA })
          .returning({ id: channelLinks.id });
        if (!row) throw new Error("No se pudo crear el vínculo de prueba");
        return row.id;
      });
    }, 15_000);

    it("el dueño ve su vínculo y otro tenant no", { timeout: 15_000 }, async () => {
      const mio = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(channelLinks).where(eq(channelLinks.id, linkA)),
      );
      const ajeno = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(channelLinks).where(eq(channelLinks.id, linkA)),
      );
      expect(mio).toHaveLength(1);
      expect(ajeno).toHaveLength(0);
    });

    it(
      "el barrido ve el vínculo activo, pero no puede escribirlo",
      { timeout: 15_000 },
      async () => {
        const visto = await dbService.runWorkerScan((tx) =>
          tx.select().from(channelLinks).where(eq(channelLinks.externalId, externalA)),
        );
        expect(visto.map((r) => r.userId)).toEqual([userA]);
        // Sin policy de UPDATE para el barrido: no toca ninguna fila.
        const tocadas = await dbService.runWorkerScan((tx) =>
          tx
            .update(channelLinks)
            .set({ status: "revoked" })
            .where(eq(channelLinks.id, linkA))
            .returning({ id: channelLinks.id }),
        );
        expect(tocadas).toHaveLength(0);
      },
    );

    it("el barrido no ve un vínculo revocado", { timeout: 15_000 }, async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.update(channelLinks).set({ status: "revoked" }).where(eq(channelLinks.id, linkA)),
      );
      const visto = await dbService.runWorkerScan((tx) =>
        tx.select().from(channelLinks).where(eq(channelLinks.id, linkA)),
      );
      expect(visto).toHaveLength(0);
    });
  });

  // F8.7: la tabla que acumula el historial del que aprende Ritmo. Su fuga
  // sería peor que la de una card: son los números de negocio del creator.
  describe("post_metrics", () => {
    const snapshotBase = {
      network: "linkedin" as const,
      snapshotAt: new Date("2026-09-17T00:00:00.000Z"),
      capturedAt: new Date("2026-09-17T06:00:00.000Z"),
      raw: {},
      provider: "fake",
    };

    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(postMetrics).values({
          ...snapshotBase,
          userId: userA,
          platformPostId: "urn:li:share:rls-a",
          impressions: 84,
        }),
      );
    }, 15_000);

    it("el dueño ve sus propias métricas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(postMetrics));
      expect(rows.map((m) => m.platformPostId)).toContain("urn:li:share:rls-a");
    });

    it("otro tenant no lee métricas ajenas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(postMetrics));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede insertar métricas a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(postMetrics).values({
            ...snapshotBase,
            userId: userA,
            platformPostId: "urn:li:share:intruso",
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    // A diferencia de ai_usage_events, esta tabla NO es append-only: el pase
    // del mismo día tiene que poder actualizar su fila. Si alguien copiara el
    // REVOKE de aquella migración, el segundo pase del día fallaría.
    it("el dueño puede actualizar su propia fila", { timeout: 15_000 }, async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx
          .update(postMetrics)
          .set({ impressions: 120 })
          .where(eq(postMetrics.platformPostId, "urn:li:share:rls-a")),
      );
      const rows = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(postMetrics).where(eq(postMetrics.platformPostId, "urn:li:share:rls-a")),
      );
      expect(rows[0]?.impressions).toBe(120);
    });
  });

  // F9: las metas semanales. No son números de negocio como las métricas,
  // pero sí dicen qué tan seguido publica alguien y en qué redes — el perfil
  // de actividad de un creator no es público por default.
  describe("cadence_targets", () => {
    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(cadenceTargets).values({ userId: userA, network: "linkedin", target: 3 }),
      );
    }, 15_000);

    it("el dueño ve sus propias metas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(cadenceTargets));
      expect(rows.map((t) => t.network)).toContain("linkedin");
    });

    it("otro tenant no lee metas ajenas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(cadenceTargets));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede escribir metas a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(cadenceTargets).values({ userId: userA, network: "x", target: 9 }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });
  });

  // F9: la narración de "Explícame mi ritmo". Es un texto sobre los números
  // de una persona —cuánto publica, en qué redes, qué tan seguido falla su
  // meta— redactado en prosa, que es el formato más fácil de leer de un
  // vistazo si se filtrara.
  describe("ritmo_narrations", () => {
    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(ritmoNarrations).values({
          userId: userA,
          day: "2026-09-20",
          body: "Vas bien esta semana.",
          payload: { totalPublicaciones: 12 },
        }),
      );
    }, 15_000);

    it("el dueño ve su propia narración", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(ritmoNarrations));
      expect(rows.map((n) => n.day)).toContain("2026-09-20");
    });

    it("otro tenant no lee narraciones ajenas", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(ritmoNarrations));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede escribir a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(ritmoNarrations).values({
            userId: userA,
            day: "2026-09-21",
            body: "intruso",
            payload: {},
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    // El cobro se deduplica con este índice: si desapareciera, el segundo
    // click del día generaría una segunda narración y un segundo asiento.
    it("una sola narración por día y usuario", { timeout: 15_000 }, async () => {
      const segunda = dbService.runWithTenant(userA, (tx) =>
        tx.insert(ritmoNarrations).values({
          userId: userA,
          day: "2026-09-20",
          body: "otra del mismo día",
          payload: {},
        }),
      );
      await expect(segunda).rejects.toThrow();
    });
  });

  // F10.8: el resumen del tramo viejo de un chat largo. Es la conversación
  // condensada —negocio, precios, lo pactado— y la escribe un job, no un
  // request, así que su aislamiento depende solo de la policy.
  describe("chat_summaries", () => {
    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(chatSummaries).values({
          chatId: chatA,
          userId: userA,
          blocks: [{ summary: "- Vende marquesitas en Santa Ana." }],
          throughMessageId: randomUUID(),
          throughCreatedAt: new Date(),
          model: "openai:mock",
        }),
      );
    }, 15_000);

    it("el dueño ve el resumen de su chat", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(chatSummaries));
      expect(rows.map((r) => r.chatId)).toContain(chatA);
    });

    it("otro tenant no lee resúmenes ajenos", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) => tx.select().from(chatSummaries));
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede escribir a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx
            .update(chatSummaries)
            .set({ blocks: [{ summary: "intruso" }] })
            .where(eq(chatSummaries.chatId, chatA))
            .returning(),
        )
        .then(
          (rows) => (rows.length === 0 ? null : new Error("escribió")),
          (e: unknown) => e,
        );
      // Bajo RLS el UPDATE ajeno no ve la fila: no toca nada.
      expect(error).toBeNull();
      const [row] = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(chatSummaries).where(eq(chatSummaries.chatId, chatA)),
      );
      expect(row?.blocks).toEqual([{ summary: "- Vende marquesitas en Santa Ana." }]);
    });
  });

  // F10.8: la memoria entre chats. Cada fila es un intercambio en texto plano
  // más su embedding; la búsqueda por similitud no filtra por user_id a mano,
  // confía en la policy.
  describe("memory_chunks", () => {
    const vector = () => Array.from({ length: EMBEDDING_DIMENSIONS }, (_, i) => (i === 0 ? 1 : 0));

    beforeAll(async () => {
      await dbService.runWithTenant(userA, async (tx) => {
        const [msg] = await tx
          .select({ id: messages.id })
          .from(messages)
          .where(eq(messages.chatId, chatA));
        if (!msg) throw new Error("Falta el mensaje de prueba");
        await tx.insert(memoryChunks).values({
          userId: userA,
          chatId: chatA,
          messageId: msg.id,
          content: "Creator: abro a las 7 en Santa Ana",
          embedding: vector(),
          model: "openai:mock",
        });
      });
    }, 15_000);

    it("el dueño ve su memoria", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userA, (tx) => tx.select().from(memoryChunks));
      expect(rows.map((r) => r.chatId)).toContain(chatA);
    });

    it("otro tenant no la encuentra ni por similitud", { timeout: 15_000 }, async () => {
      const rows = await dbService.runWithTenant(userB, (tx) =>
        tx
          .select({ id: memoryChunks.id })
          .from(memoryChunks)
          .orderBy(sql`${memoryChunks.embedding} <=> ${JSON.stringify(vector())}::vector`)
          .limit(5),
      );
      expect(rows).toHaveLength(0);
    });

    it("otro tenant no puede guardar memoria a nombre ajeno", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(memoryChunks).values({
            userId: userA,
            chatId: chatA,
            messageId: randomUUID(),
            content: "intruso",
            embedding: vector(),
            model: "openai:mock",
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
    });
  });

  // F12.7 PR6: el Resumen de memoria. Además del aislamiento, la policy del
  // barrido: sin tenant solo se ve el historial vencido, nunca lo vigente.
  describe("memory_entries", () => {
    const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    let ids: string[];
    let expired: string;

    beforeAll(async () => {
      const base = { userId: userA, section: "Panorama", source: "inferred" as const };
      const rows = await dbService.runWithTenant(userA, (tx) =>
        tx
          .insert(memoryEntries)
          .values([
            { ...base, text: "Vigente", createdAt: daysAgo(90) },
            { ...base, text: "Reciente", status: "superseded", endedAt: daysAgo(29) },
            { ...base, text: "Vencida", status: "removed", endedAt: daysAgo(31) },
          ])
          .returning({ id: memoryEntries.id, text: memoryEntries.text }),
      );
      ids = rows.map((row) => row.id);
      expired = rows.find((row) => row.text === "Vencida")!.id;
    }, 15_000);

    it("solo el dueño ve lo que se recuerda de él", { timeout: 15_000 }, async () => {
      const read = (userId: string) =>
        dbService.runWithTenant(userId, (tx) => tx.select().from(memoryEntries));
      expect(await read(userA)).toHaveLength(3);
      expect(await read(userB)).toHaveLength(0);
    });

    it("otro tenant no puede escribir ni borrar a nombre ajeno", { timeout: 15_000 }, async () => {
      await expect(
        dbService.runWithTenant(userB, (tx) =>
          tx
            .insert(memoryEntries)
            .values({ userId: userA, section: "Panorama", text: "intruso", source: "inferred" }),
        ),
      ).rejects.toThrow();
      const deleted = await dbService.runWithTenant(userB, (tx) =>
        tx.delete(memoryEntries).where(inArray(memoryEntries.id, ids)).returning(),
      );
      expect(deleted).toHaveLength(0);
    });

    it("el barrido ve solo lo vencido, y no lo borra", { timeout: 15_000 }, async () => {
      const [seen, deleted] = await dbService.runWorkerScan(async (tx) => [
        await tx
          .select({ id: memoryEntries.id })
          .from(memoryEntries)
          .where(inArray(memoryEntries.id, ids)),
        await tx.delete(memoryEntries).where(eq(memoryEntries.id, expired)).returning(),
      ]);
      expect(seen.map((row) => row.id)).toEqual([expired]);
      expect(deleted).toHaveLength(0);
    });
  });

  // F12.7 PR7a-2: el resumen redactado a partir de esas entradas.
  describe("memory_summaries", () => {
    const row = () => ({
      userId: userA,
      sections: [{ title: "Panorama", text: "Vives en Mérida." }],
      entryIds: [randomUUID()],
    });

    it("solo el dueño lo lee, lo escribe y lo borra", { timeout: 15_000 }, async () => {
      await dbService.runWithTenant(userA, (tx) => tx.insert(memorySummaries).values(row()));
      const read = (userId: string) =>
        dbService.runWithTenant(userId, (tx) => tx.select().from(memorySummaries));
      expect(await read(userA)).toHaveLength(1);
      expect(await read(userB)).toHaveLength(0);
      await expect(
        dbService.runWithTenant(userB, (tx) => tx.insert(memorySummaries).values(row())),
      ).rejects.toThrow();
      const deleted = await dbService.runWithTenant(userB, (tx) =>
        tx.delete(memorySummaries).returning(),
      );
      expect(deleted).toHaveLength(0);
      const scanned = await dbService.runWorkerScan((tx) => tx.select().from(memorySummaries));
      expect(scanned).toHaveLength(0);
    });

    it("hay uno por pantalla, también el general", { timeout: 15_000 }, async () => {
      await expect(
        dbService.runWithTenant(userA, (tx) => tx.insert(memorySummaries).values(row())),
      ).rejects.toThrow();
    });
  });

  // F12.9: lo que el asistente propuso hacer y sus permisos.
  describe("assistant_actions y tool_permissions", () => {
    const action = (requestKey: string) => ({
      userId: userA,
      chatId: chatA,
      requestKey,
      action: "archivar_chat",
      data: {},
      title: "Archivar este chat",
    });
    const permission = () => ({ userId: userA, toolKey: "archivar_chat", mode: "always" });

    it("solo el dueño los ve, los escribe y los cambia", { timeout: 15_000 }, async () => {
      await dbService.runWithTenant(userA, async (tx) => {
        await tx.insert(assistantActions).values(action("uno"));
        await tx.insert(toolPermissions).values(permission());
      });
      const read = (userId: string) =>
        dbService.runWithTenant(userId, async (tx) => [
          ...(await tx.select().from(assistantActions)),
          ...(await tx.select().from(toolPermissions)),
        ]);
      expect(await read(userA)).toHaveLength(2);
      expect(await read(userB)).toHaveLength(0);
      await expect(
        dbService.runWithTenant(userB, (tx) => tx.insert(assistantActions).values(action("dos"))),
      ).rejects.toThrow();
      await expect(
        dbService.runWithTenant(userB, (tx) =>
          tx.insert(toolPermissions).values({ ...permission(), toolKey: "fijar_chat" }),
        ),
      ).rejects.toThrow();
      const changed = await dbService.runWithTenant(userB, async (tx) => [
        ...(await tx.update(assistantActions).set({ status: "done" }).returning()),
        ...(await tx.update(toolPermissions).set({ mode: "never" }).returning()),
      ]);
      expect(changed).toHaveLength(0);
    });
  });

  // F10.9: los adjuntos del chat. Además del aislamiento, la policy del
  // barrido: sin tenant solo se ven los que no se enviaron.
  describe("message_attachments", () => {
    let unsent: string;
    let sent: string;

    beforeAll(async () => {
      [unsent, sent] = await dbService.runWithTenant(userA, async (tx) => {
        const [message] = await tx
          .select({ id: messages.id })
          .from(messages)
          .where(eq(messages.chatId, chatA));
        const base = {
          userId: userA,
          chatId: chatA,
          kind: "text" as const,
          filename: "menu.md",
          mimeType: "text/markdown",
          sizeBytes: 10,
          storageKey: `${userA}/adjuntos/x.md`,
          tokenEstimate: 3,
        };
        const rows = await tx
          .insert(messageAttachments)
          .values([base, { ...base, messageId: message!.id }])
          .returning({ id: messageAttachments.id });
        return [rows[0]!.id, rows[1]!.id];
      });
    }, 15_000);

    it("el dueño ve sus adjuntos; otro tenant no", { timeout: 15_000 }, async () => {
      const ids = [unsent, sent];
      const mios = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(messageAttachments).where(inArray(messageAttachments.id, ids)),
      );
      const ajenos = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(messageAttachments).where(inArray(messageAttachments.id, ids)),
      );
      expect(mios).toHaveLength(2);
      expect(ajenos).toHaveLength(0);
    });

    it("otro tenant no puede insertar a nombre del dueño", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(messageAttachments).values({
            userId: userA,
            kind: "text",
            filename: "x.txt",
            mimeType: "text/plain",
            sizeBytes: 1,
            storageKey: "x",
            tokenEstimate: 1,
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });

    it("el barrido (sin tenant) solo ve los que no se enviaron", { timeout: 15_000 }, async () => {
      const visibles = await dbService.runWorkerScan((tx) =>
        tx
          .select({ id: messageAttachments.id })
          .from(messageAttachments)
          .where(inArray(messageAttachments.id, [unsent, sent])),
      );
      expect(visibles.map((r) => r.id)).toEqual([unsent]);
    });
  });

  // F10.10: las páginas que leyó el chat. Mismo tenant_isolation; sin barrido.
  describe("web_reads", () => {
    let read: string;

    beforeAll(async () => {
      read = await dbService.runWithTenant(userA, async (tx) => {
        const [row] = await tx
          .insert(webReads)
          .values({
            userId: userA,
            chatId: chatA,
            url: "https://www.yucatan.com.mx/nota",
            status: "ok",
            extractedText: "texto de la nota",
          })
          .returning({ id: webReads.id });
        return row!.id;
      });
    }, 15_000);

    it("el dueño ve sus lecturas; otro tenant no", { timeout: 15_000 }, async () => {
      const mias = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(webReads).where(eq(webReads.id, read)),
      );
      const ajenas = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(webReads).where(eq(webReads.id, read)),
      );
      expect(mias).toHaveLength(1);
      expect(ajenas).toHaveLength(0);
    });

    it("otro tenant no puede insertar a nombre del dueño", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(webReads).values({ userId: userA, chatId: chatA, url: "x", status: "ok" }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });
  });

  // F10.8.1: la traza de un turno. Append-only como ai_usage_events: los
  // pasos de un turno no se reescriben.
  describe("ai_run_steps", () => {
    const runId = randomUUID();

    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) =>
        tx.insert(aiRunSteps).values({
          runId,
          userId: userA,
          chatId: chatA,
          stepIndex: 0,
          kind: "model",
          name: "openai:mock",
          status: "ok",
          startedAt: new Date(),
          durationMs: 900,
        }),
      );
    }, 15_000);

    it("el dueño ve su traza; otro tenant no", { timeout: 15_000 }, async () => {
      const mia = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(aiRunSteps).where(eq(aiRunSteps.runId, runId)),
      );
      const ajena = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(aiRunSteps).where(eq(aiRunSteps.runId, runId)),
      );
      expect(mia).toHaveLength(1);
      expect(ajena).toHaveLength(0);
    });

    it("nadie la edita, ni el dueño (append-only)", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userA, (tx) =>
          tx.update(aiRunSteps).set({ durationMs: 1 }).where(eq(aiRunSteps.runId, runId)),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/permission denied/);
    });
  });

  // F12.8 PR3 (ADR-031, migración 0065): `ops.watch` cuenta cross-tenant las
  // cards que pasaron a fallidas y los eventos de IA recientes. Solo lectura,
  // solo con el centinela y solo las últimas 2 h.
  describe("worker_ops_scan", () => {
    const hace3h = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const ids: Partial<Record<string, string>> = {};

    beforeAll(async () => {
      await dbService.runWithTenant(userA, async (tx) => {
        const base = {
          userId: userA,
          chatId: chatA,
          archetype: "text_first" as const,
          network: "linkedin" as const,
          content: { archetype: "text_first", body: "ops", hashtags: [], assetIds: [] },
        };
        const cards = await tx
          .insert(publicationCards)
          .values([
            { ...base, status: "failed", errorDetail: { reason: "prueba" }, failedAt: new Date() },
            // Falló hace 3 h y algo la tocó después (borrar el chat): no cuenta.
            { ...base, status: "failed", failedAt: hace3h, updatedAt: new Date() },
            { ...base, status: "draft" },
          ])
          .returning({ id: publicationCards.id });
        [ids.reciente, ids.vieja, ids.borrador] = cards.map((c) => c.id);
        const evento = {
          userId: userA,
          chatId: chatA,
          taskKind: "chat" as const,
          provider: "google",
          model: "gemini-ops-scan",
          inputTokens: 1,
          outputTokens: 1,
          stepsCount: 1,
          durationMs: 1,
          providerRaw: {},
        };
        const eventos = await tx
          .insert(aiUsageEvents)
          .values([evento, { ...evento, createdAt: hace3h }])
          .returning({ id: aiUsageEvents.id });
        [ids.eventoReciente, ids.eventoViejo] = eventos.map((e) => e.id);
      });
    }, 15_000);

    it("el barrido ve solo las cards fallidas recientes", { timeout: 15_000 }, async () => {
      const vistas = await dbService.runWorkerScan((tx) =>
        tx
          .select({ id: publicationCards.id })
          .from(publicationCards)
          .where(inArray(publicationCards.id, [ids.reciente!, ids.vieja!, ids.borrador!])),
      );
      expect(vistas.map((c) => c.id)).toEqual([ids.reciente]);
    });

    it("el barrido ve solo los eventos de IA recientes", { timeout: 15_000 }, async () => {
      const vistos = await dbService.runWorkerScan((tx) =>
        tx
          .select({ id: aiUsageEvents.id })
          .from(aiUsageEvents)
          .where(inArray(aiUsageEvents.id, [ids.eventoReciente!, ids.eventoViejo!])),
      );
      expect(vistos.map((e) => e.id)).toEqual([ids.eventoReciente]);
    });

    it("y no escribe: la policy es solo de lectura", { timeout: 15_000 }, async () => {
      const tocadas = await dbService.runWorkerScan((tx) =>
        tx
          .update(publicationCards)
          .set({ status: "draft" })
          .where(eq(publicationCards.id, ids.reciente!))
          .returning({ id: publicationCards.id }),
      );
      expect(tocadas).toHaveLength(0);
    });
  });

  // F12.8 (ADR-031): el estado de las alertas de operación no es de nadie. Solo
  // el modo barrido (donde corre `ops.watch`) lo lee y lo escribe; con un
  // usuario fijado la tabla no existe para la API.
  describe("ops_alerts", () => {
    const key = `test:${randomUUID()}`;

    afterAll(async () => {
      await dbService.runWorkerScan((tx) => tx.delete(opsAlerts).where(eq(opsAlerts.key, key)));
    }, 15_000);

    it("el barrido la escribe y la lee", { timeout: 15_000 }, async () => {
      await dbService.runWorkerScan((tx) =>
        tx.insert(opsAlerts).values({
          key,
          firing: true,
          since: new Date(),
          lastSentAt: null,
          title: "prueba",
          detail: "detalle",
        }),
      );
      const visto = await dbService.runWorkerScan((tx) =>
        tx.select().from(opsAlerts).where(eq(opsAlerts.key, key)),
      );
      expect(visto).toHaveLength(1);
    });

    it("con un usuario fijado no la ve ni la toca", { timeout: 15_000 }, async () => {
      const visto = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(opsAlerts).where(eq(opsAlerts.key, key)),
      );
      expect(visto).toHaveLength(0);
      const tocadas = await dbService.runWithTenant(userA, (tx) =>
        tx
          .update(opsAlerts)
          .set({ firing: false })
          .where(eq(opsAlerts.key, key))
          .returning({ key: opsAlerts.key }),
      );
      expect(tocadas).toHaveLength(0);
      const error: unknown = await dbService
        .runWithTenant(userA, (tx) =>
          tx.insert(opsAlerts).values({
            key: `${key}-ajena`,
            firing: true,
            since: new Date(),
            title: "x",
            detail: "x",
          }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });
  });

  // F12 PR5: las imágenes que una card trajo de Biblioteca.
  describe("card_asset_picks", () => {
    let cardId: string;
    let assetId: string;

    beforeAll(async () => {
      [cardId, assetId] = await dbService.runWithTenant(userA, async (tx) => {
        const [card] = await tx
          .insert(publicationCards)
          .values({
            userId: userA,
            chatId: chatA,
            archetype: "text_first",
            network: "linkedin",
            content: { archetype: "text_first", body: "hola", hashtags: [], assetIds: [] },
          })
          .returning({ id: publicationCards.id });
        const [asset] = await tx
          .insert(assets)
          .values({
            userId: userA,
            storageKey: `${userA}/assets/x.png`,
            mimeType: "image/png",
            sizeBytes: 1,
            source: "uploaded",
            metadata: { width: 1, height: 1 },
          })
          .returning({ id: assets.id });
        await tx
          .insert(cardAssetPicks)
          .values({ userId: userA, cardId: card!.id, assetId: asset!.id });
        return [card!.id, asset!.id];
      });
    }, 15_000);

    it("el dueño ve sus picks; otro tenant no", { timeout: 15_000 }, async () => {
      const mios = await dbService.runWithTenant(userA, (tx) =>
        tx.select().from(cardAssetPicks).where(eq(cardAssetPicks.cardId, cardId)),
      );
      const ajenos = await dbService.runWithTenant(userB, (tx) =>
        tx.select().from(cardAssetPicks).where(eq(cardAssetPicks.cardId, cardId)),
      );
      expect(mios.map((r) => r.assetId)).toEqual([assetId]);
      expect(ajenos).toHaveLength(0);
    });

    it("otro tenant no puede insertar a nombre del dueño", { timeout: 15_000 }, async () => {
      const error: unknown = await dbService
        .runWithTenant(userB, (tx) =>
          tx.insert(cardAssetPicks).values({ userId: userA, cardId, assetId }),
        )
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(String((error as Error).cause)).toMatch(/row-level security/);
    });
  });

  // F12.9 PR8 (ADR-035): qué apps conectó cada quien.
  describe("app_connections", () => {
    const row = (userId: string) => ({ userId, app: "notion", providerRef: `ca_${randomUUID()}` });

    it(
      "otro tenant ni la ve, ni la toca, ni la crea a nombre ajeno",
      { timeout: 15_000 },
      async () => {
        const mine = row(userA);
        await dbService.runWithTenant(userA, (tx) => tx.insert(appConnections).values(mine));
        const seen = (user: string) =>
          dbService.runWithTenant(user, (tx) => tx.select().from(appConnections));
        expect((await seen(userA)).map((r) => r.providerRef)).toEqual([mine.providerRef]);
        expect(await seen(userB)).toHaveLength(0);
        expect(await dbService.runWorkerScan((tx) => tx.select().from(appConnections))).toEqual([]);

        const touched = await dbService.runWithTenant(userB, async (tx) => [
          ...(await tx.update(appConnections).set({ status: "active" }).returning()),
          ...(await tx.delete(appConnections).returning()),
        ]);
        expect(touched).toHaveLength(0);

        const cause = (promise: Promise<unknown>) =>
          promise.then(
            () => null,
            (e: unknown) => String((e as Error).cause),
          );
        expect(
          await cause(
            dbService.runWithTenant(userB, (tx) => tx.insert(appConnections).values(row(userA))),
          ),
        ).toMatch(/row-level security/);
        // La misma conexión del proveedor no puede ser de dos.
        expect(
          await cause(
            dbService.runWithTenant(userB, (tx) =>
              tx.insert(appConnections).values({ ...mine, userId: userB }),
            ),
          ),
        ).toMatch(/app_connections_provider_ref/);
      },
    );
  });

  // F12.9 PR7 (ADR-034): la única tabla que se lee sin sesión.
  describe("chat_shares", () => {
    const token = randomUUID().replaceAll("-", "").padEnd(43, "_");
    const content = { title: "Compartido", messages: [] };
    const row = () => ({ chatId: chatA, userId: userA, token, content, files: {} });
    const failure = (promise: Promise<unknown>) =>
      promise.then(
        () => null,
        (e: unknown) => String((e as Error).cause),
      );

    beforeAll(async () => {
      await dbService.runWithTenant(userA, (tx) => tx.insert(chatShares).values(row()));
    }, 15_000);

    it("el dueño lo ve; otro tenant ni lo ve ni lo toca", { timeout: 15_000 }, async () => {
      const read = (user: string) =>
        dbService.runWithTenant(user, (tx) =>
          tx.select().from(chatShares).where(eq(chatShares.token, token)),
        );
      expect(await read(userA)).toHaveLength(1);
      expect(await read(userB)).toHaveLength(0);
      const touched = await dbService.runWithTenant(userB, async (tx) => [
        ...(await tx.update(chatShares).set({ content: {} }).returning()),
        ...(await tx.delete(chatShares).returning()),
      ]);
      expect(touched).toHaveLength(0);
      expect(
        await failure(
          dbService.runWithTenant(userB, (tx) =>
            tx.insert(chatShares).values({ ...row(), token: "x".repeat(43) }),
          ),
        ),
      ).toMatch(/row-level security/);
    });

    it("con el token se ve esa fila, y nada de la cuenta", { timeout: 15_000 }, async () => {
      const seen = await dbService.runWithShareToken(token, async (tx) => ({
        shares: await tx.select().from(chatShares),
        chats: await tx.select().from(chats),
        messages: await tx.select().from(messages),
        cards: await tx.select().from(publicationCards),
        assets: await tx.select().from(assets),
        attachments: await tx.select().from(messageAttachments),
        memory: await tx.select().from(memoryEntries),
        voices: await tx.select().from(brandVoices),
        folders: await tx.select().from(folders),
      }));
      expect(seen.shares.map((r) => r.token)).toEqual([token]);
      for (const [table, rows] of Object.entries({ ...seen, shares: [] }))
        expect(rows, table).toHaveLength(0);
    });

    it("sin un token que exista no se ve ninguna", { timeout: 15_000 }, async () => {
      for (const other of ["", "y".repeat(43)]) {
        const rows = await dbService.runWithShareToken(other, (tx) => tx.select().from(chatShares));
        expect(rows, other).toHaveLength(0);
      }
      const scanned = await dbService.runWorkerScan((tx) => tx.select().from(chatShares));
      expect(scanned).toHaveLength(0);
    });

    it("quien abre el enlace no puede escribir", { timeout: 15_000 }, async () => {
      expect(
        await failure(dbService.runWithShareToken(token, (tx) => tx.delete(chatShares))),
      ).toMatch(/read-only transaction/);
    });
  });
});
