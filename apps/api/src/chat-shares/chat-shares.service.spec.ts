import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo, Server } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import "reflect-metadata";
import { Module, type INestApplication } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { attachmentContentUrl, type ChatShareDto, type SharedChatDto } from "@presencia/shared";
import { LocalAssetStorage } from "../assets/asset-storage.js";
import {
  assets,
  chatShares,
  chats,
  imageGenerations,
  messageAttachments,
  messages,
  publicationCards,
  users,
} from "../db/schema.js";
import type { DbService as DbServiceType } from "../db/db.service.js";
import type { ChatSharesService as ChatSharesServiceType } from "./chat-shares.service.js";

// Compartir contra Postgres real, y la página pública por HTTP con el guard de
// sesión puesto: lo que importa es qué ve alguien sin cuenta.

const T = { timeout: 60_000 };
const DEAD = "Este enlace ya no funciona.";

let dbService: DbServiceType;
let shares: ChatSharesServiceType;
let storage: LocalAssetStorage;
let storageDir: string;
let app: INestApplication;
let base: string;
let userA: string;
let userB: string;

const get = (route: string) => fetch(`${base}/${route}`);
const share = async (chat: string, user = userA): Promise<ChatShareDto> =>
  shares.share(user, chat, (await shares.preview(user, chat)).fingerprint);
const open = async (token: string) =>
  (await (await get(`compartido/${token}`)).json()) as SharedChatDto;
const imageOf = (chat: SharedChatDto): string => {
  const part = chat.messages.flatMap((m) => m.parts).find((p) => p.type === "publication");
  return part?.type === "publication" ? part.images[0]! : "";
};

async function say(chat: string, role: "user" | "assistant", parts: unknown[], seconds?: number) {
  return dbService.runWithTenant(userA, async (tx) => {
    const [row] = await tx
      .insert(messages)
      .values({ userId: userA, chatId: chat, role, parts, voiceSeconds: seconds ?? null })
      .returning({ id: messages.id });
    return row!.id;
  });
}

async function newAsset(name: string): Promise<string> {
  const storageKey = `${userA}/${name}.png`;
  await storage.put(storageKey, new TextEncoder().encode(name));
  return dbService.runWithTenant(userA, async (tx) => {
    const [row] = await tx
      .insert(assets)
      .values({
        userId: userA,
        storageKey,
        mimeType: "image/png",
        sizeBytes: 1,
        source: "uploaded",
      })
      .returning({ id: assets.id });
    return row!.id;
  });
}

async function attach(chat: string, messageId: string, name: string, body: string, id: string) {
  const storageKey = `${userA}/attachments/${id}`;
  await storage.put(storageKey, new TextEncoder().encode(body));
  await dbService.runWithTenant(userA, (tx) =>
    tx.insert(messageAttachments).values({
      id,
      userId: userA,
      chatId: chat,
      messageId,
      kind: "text",
      filename: name,
      mimeType: "text/markdown",
      sizeBytes: body.length,
      storageKey,
      extractedText: "SECRETO-extraído",
      description: "SECRETO-descripción",
      tokenEstimate: 1,
    }),
  );
}

const newChat = (title: string) =>
  dbService.runWithTenant(userA, async (tx) => {
    const [row] = await tx
      .insert(chats)
      .values({ userId: userA, title })
      .returning({ id: chats.id });
    return row!.id;
  });

/** Un chat con adjunto, publicación con imagen y una búsqueda en la memoria. */
async function chatWithEverything() {
  const chatId = await newChat("Campaña de enero");
  const assetId = await newAsset(randomUUID());
  const cardId = await dbService.runWithTenant(userA, async (tx) => {
    const [row] = await tx
      .insert(publicationCards)
      .values({
        userId: userA,
        chatId,
        network: "instagram",
        archetype: "visual_first",
        content: {
          archetype: "visual_first",
          caption: "Marquesitas",
          hashtags: [],
          imagePrompt: "SECRETO-prompt",
          assetIds: [assetId],
        },
      })
      .returning({ id: publicationCards.id });
    return row!.id;
  });
  const menu = randomUUID();
  const messageId = await say(
    chatId,
    "user",
    [
      { type: "text", text: "Dicho en una nota de voz" },
      { type: "file", url: attachmentContentUrl(menu), mediaType: "x", filename: "x" },
    ],
    42,
  );
  await attach(chatId, messageId, "menú.md", "<script>alert(1)</script>", menu);
  await say(chatId, "assistant", [
    {
      type: "tool-buscar_en_memoria",
      state: "output-available",
      input: {},
      output: { resultados: ["SECRETO-memoria"] },
    },
    { type: "text", text: "Aquí va tu post." },
    {
      type: "tool-crear_borrador_visual",
      state: "output-available",
      input: {},
      output: { cardId, content: {} },
    },
  ]);
  return { chatId, cardId, assetId };
}

// Concurrentes: cada una con su chat, y casi todo el tiempo es ida y vuelta a la base.
describe.concurrent("compartir un chat", () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    const { AssetsService } = await import("../assets/assets.service.js");
    const { AttachmentsRepository } = await import("../attachments/attachments.repository.js");
    const { AttachmentsService } = await import("../attachments/attachments.service.js");
    const { AuthGuard } = await import("../auth/auth.guard.js");
    const { CardsRepository } = await import("../cards/cards.repository.js");
    const { ChatRepository } = await import("../chat/chat.repository.js");
    const { ImageGenerationsRepository } =
      await import("../images/image-generations.repository.js");
    const { ImageGenerationService } = await import("../images/image-generation.service.js");
    const { ChatSharesController } = await import("./chat-shares.controller.js");
    const { ChatSharesRepository } = await import("./chat-shares.repository.js");
    const { ChatSharesService } = await import("./chat-shares.service.js");
    const { SharedChatController } = await import("./shared-chat.controller.js");

    storageDir = await mkdtemp(path.join(tmpdir(), "presencia-shares-"));
    storage = new LocalAssetStorage(storageDir);
    dbService = new DbService();
    const none = undefined as never;
    shares = new ChatSharesService(
      dbService,
      new ChatSharesRepository(),
      new ChatRepository(),
      new CardsRepository(),
      new AssetsService(dbService, new AssetsRepository(), storage),
      new AttachmentsService(dbService, new AttachmentsRepository(), storage),
      // Solo lee las generaciones del chat.
      new ImageGenerationService(
        dbService,
        none,
        new ImageGenerationsRepository(),
        none,
        none,
        none,
        none,
        none,
        none,
        none,
        none,
      ),
      storage,
    );

    @Module({
      controllers: [ChatSharesController, SharedChatController],
      providers: [
        { provide: ChatSharesService, useValue: shares },
        { provide: APP_GUARD, useClass: AuthGuard },
      ],
    })
    class TestModule {}
    app = await NestFactory.create(TestModule, { logger: false });
    await app.listen(0, "127.0.0.1");
    const server = app.getHttpServer() as Server;
    base = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;

    const [a, b] = await dbService.db
      .insert(users)
      .values([
        { name: "SECRETO-nombre", email: `shares-a-${randomUUID()}@test.local` },
        { name: "Shares B", email: `shares-b-${randomUUID()}@test.local` },
      ])
      .returning({ id: users.id });
    userA = a!.id;
    userB = b!.id;
  }, 60_000);

  afterAll(async () => {
    await app?.close();
    await dbService.db.delete(users).where(inArray(users.id, [userA, userB]));
    await dbService.onModuleDestroy();
    await rm(storageDir, { recursive: true, force: true });
  });

  it("se abre sin sesión, y no trae nada de la cuenta", T, async () => {
    const { chatId, cardId, assetId } = await chatWithEverything();
    const { token } = await share(chatId);
    const res = await get(`compartido/${token}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");

    const body = await res.text();
    const chat = JSON.parse(body) as SharedChatDto;
    expect(Object.keys(chat).sort()).toEqual(["messages", "title", "updatedAt"]);
    expect(chat.messages.map((m) => m.parts.map((p) => p.type))).toEqual([
      ["text", "file"],
      ["text", "publication"],
    ]);
    expect(body).toContain("Dicho en una nota de voz");
    expect(body).not.toMatch(/SECRETO|@test\.local|storageKey|voice/);
    for (const id of [userA, chatId, cardId, assetId]) expect(body).not.toContain(id);
  });

  it("lo del dueño sí pide sesión", T, async () => {
    const { chatId } = await chatWithEverything();
    for (const route of ["chat-shares", `chats/${chatId}/share`, `chats/${chatId}/share/preview`]) {
      expect((await get(route)).status, route).toBe(401);
    }
  });

  it("los archivos de la copia abren; un .md, como texto", T, async () => {
    const { chatId } = await chatWithEverything();
    const { token } = await share(chatId);
    const chat = await open(token);
    const image = await get(`compartido/${token}/archivos/${imageOf(chat)}`);
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(image.headers.get("cache-control")).toBe("no-store");

    const file = chat.messages[0]!.parts.find((p) => p.type === "file");
    const menu = await get(
      `compartido/${token}/archivos/${file?.type === "file" ? file.id : ""}?download=1`,
    );
    expect(menu.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(menu.headers.get("x-content-type-options")).toBe("nosniff");
    expect(menu.headers.get("content-disposition")).toContain("men%C3%BA.md");
    expect(await menu.text()).toBe("<script>alert(1)</script>");
  });

  it("un enlace inventado, mal escrito o con un archivo ajeno contesta lo mismo", T, async () => {
    const { chatId, assetId } = await chatWithEverything();
    const mine = await share(chatId);
    const image = imageOf(await open(mine.token));

    const other = await newChat("Otro");
    await say(other, "user", [{ type: "text", text: "Hola" }]);
    const { token: otherToken } = await share(other);

    for (const route of [
      `compartido/${"A".repeat(43)}`,
      "compartido/no-es-un-token",
      `compartido/${chatId}`,
      `compartido/${otherToken}/archivos/${image}`,
      `compartido/${mine.token}/archivos/${"0".repeat(32)}`,
      `compartido/${mine.token}/archivos/${assetId}`,
      `compartido/${mine.token}/archivos/..%2F..%2F.env`,
    ]) {
      const res = await get(route);
      expect(res.status, route).toBe(404);
      expect(((await res.json()) as { message: string }).message, route).toBe(DEAD);
    }
  });

  it("al dejar de compartir, ni la página ni los archivos abren", T, async () => {
    const { chatId } = await chatWithEverything();
    const { token } = await share(chatId);
    const image = imageOf(await open(token));
    await shares.stop(userA, chatId);
    expect((await get(`compartido/${token}`)).status).toBe(404);
    expect((await get(`compartido/${token}/archivos/${image}`)).status).toBe(404);
    expect(await shares.find(userA, chatId)).toBeNull();
    await expect(shares.stop(userA, chatId)).resolves.toBeUndefined();

    const again = await share(chatId);
    expect(again.token).not.toBe(token);
    expect((await get(`compartido/${token}`)).status).toBe(404);
  });

  it("borrar el chat borra el enlace", T, async () => {
    const { chatId } = await chatWithEverything();
    const { token } = await share(chatId);
    await dbService.runWithTenant(userA, (tx) => tx.delete(chats).where(eq(chats.id, chatId)));
    expect((await get(`compartido/${token}`)).status).toBe(404);
  });

  it("lo que se escribe después no sale hasta actualizar, con el mismo enlace", T, async () => {
    const { chatId, cardId } = await chatWithEverything();
    const { token } = await share(chatId);
    const before = await open(token);
    await say(chatId, "user", [{ type: "text", text: "Esto es nuevo" }]);
    await dbService.runWithTenant(userA, (tx) =>
      tx
        .update(publicationCards)
        .set({ content: sql`jsonb_set(content, '{caption}', '"Cambiado"')` })
        .where(eq(publicationCards.id, cardId)),
    );
    expect(await open(token)).toEqual(before);

    expect((await share(chatId)).token).toBe(token);
    const after = JSON.stringify(await open(token));
    expect(after).toContain("Esto es nuevo");
    expect(after).toContain("Cambiado");
  });

  it("si el chat cambió después de la vista previa, no se comparte", T, async () => {
    const { chatId } = await chatWithEverything();
    const { fingerprint } = await shares.preview(userA, chatId);
    await say(chatId, "assistant", [{ type: "text", text: "Tu gata se llama Canela" }]);
    await expect(shares.share(userA, chatId, fingerprint)).rejects.toMatchObject({ status: 409 });
    expect(await shares.find(userA, chatId)).toBeNull();
  });

  it("un chat vacío no se comparte", T, async () => {
    await expect(share(await newChat("Vacío"))).rejects.toMatchObject({ status: 409 });
  });

  it("nadie comparte ni revisa el chat de otro", T, async () => {
    const { chatId } = await chatWithEverything();
    const { token } = await share(chatId);
    await expect(shares.preview(userB, chatId)).rejects.toMatchObject({ status: 404 });
    expect(await shares.find(userB, chatId)).toBeNull();
    expect(await shares.list(userB)).toEqual([]);
    await shares.stop(userB, chatId);
    expect((await get(`compartido/${token}`)).status).toBe(200);
  });

  it("una llave de más en la copia guardada tampoco sale", T, async () => {
    const { chatId } = await chatWithEverything();
    const { token } = await share(chatId);
    await dbService.runWithTenant(userA, (tx) =>
      tx
        .update(chatShares)
        .set({
          content: sql`jsonb_set(content || '{"memoria":"SECRETO"}', '{messages,0,correo}', '"SECRETO"')`,
        })
        .where(eq(chatShares.chatId, chatId)),
    );
    const body = await (await get(`compartido/${token}`)).text();
    expect(body).toContain("Aquí va tu post.");
    expect(body).not.toContain("SECRETO");
  });

  it("una imagen borrada de Biblioteca deja de abrir aunque sus bytes sigan ahí", T, async () => {
    const { chatId, assetId } = await chatWithEverything();
    const { token } = await share(chatId);
    const chat = await open(token);
    const url = `compartido/${token}/archivos/`;
    expect((await get(url + imageOf(chat))).status).toBe(200);
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    await dbService.runWithTenant(userA, (tx) => new AssetsRepository().deleteByIds(tx, [assetId]));
    expect((await get(url + imageOf(chat))).status).toBe(404);
    // Lo demás de la copia sigue igual.
    const file = chat.messages.flatMap((m) => m.parts).find((part) => part.type === "file");
    expect((await get(url + (file?.type === "file" ? file.id : ""))).status).toBe(200);
  });

  it("una imagen borrada justo al crear el enlace no entra a la copia", T, async () => {
    const { chatId, assetId } = await chatWithEverything();
    const { fingerprint } = await shares.preview(userA, chatId);
    const { AssetsRepository } = await import("../assets/assets.repository.js");
    // El borrado cae entre armar la copia y guardarla.
    const chats = shares["chats"];
    const racing = Object.create(shares) as typeof shares;
    Object.assign(racing, {
      chats: Object.assign(Object.create(chats) as typeof chats, {
        getChatForDelete: async (...args: Parameters<typeof chats.getChatForDelete>) => {
          await dbService.runWithTenant(userA, (tx) =>
            new AssetsRepository().deleteByIds(tx, [assetId]),
          );
          return chats.getChatForDelete(...args);
        },
      }),
    });
    await expect(racing.share(userA, chatId, fingerprint)).rejects.toMatchObject({ status: 409 });
    expect(await shares.find(userA, chatId)).toBeNull();
  });

  it("un archivo sin bytes en el bucket no abre, y la página sí", T, async () => {
    const { chatId, assetId } = await chatWithEverything();
    const { token } = await share(chatId);
    const image = imageOf(await open(token));
    const [row] = await dbService.runWithTenant(userA, (tx) =>
      tx.select().from(assets).where(eq(assets.id, assetId)),
    );
    await storage.delete(row!.storageKey);
    expect((await get(`compartido/${token}/archivos/${image}`)).status).toBe(404);
    expect((await get(`compartido/${token}`)).status).toBe(200);
  });

  it("de una imagen propuesta sale la elegida", T, async () => {
    const { chatId } = await chatWithEverything();
    const requestId = randomUUID();
    const [first, second] = [await newAsset(randomUUID()), await newAsset(randomUUID())];
    await dbService.runWithTenant(userA, (tx) =>
      tx.insert(imageGenerations).values(
        [first, second].map((asset, i) => ({
          userId: userA,
          chatId,
          requestId,
          origin: "chat",
          batchId: randomUUID(),
          kind: "generate" as const,
          providerSlot: "principal",
          provider: "fake",
          model: "fake",
          prompt: "SECRETO",
          description: "SECRETO",
          aspectRatio: "1:1",
          status: "succeeded" as const,
          assetId: asset,
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)),
          settledAt: new Date(Date.UTC(2026, 0, 1, 0, i)),
          // Eligió la primera después de que salió la segunda.
          chosenAt: i === 0 ? new Date(Date.UTC(2026, 0, 2)) : null,
        })),
      ),
    );
    await say(chatId, "assistant", [
      {
        type: "tool-crear_imagen",
        state: "output-available",
        input: {},
        output: { proposalId: requestId, description: "SECRETO" },
      },
    ]);
    const { content, fileUrls } = await shares.preview(userA, chatId);
    const part = content.messages.at(-1)!.parts[0]!;
    expect(part.type === "image" && fileUrls[part.id]).toBe(`/api/assets/${first}/content`);
  });
});
