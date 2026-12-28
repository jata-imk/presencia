import { randomUUID } from "node:crypto";
import { NotFoundException } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it as base, vi } from "vitest";
import type { AppActionInput, AppActionOutput } from "@presencia/shared";
import { assistantActions, chats, folders, toolPermissions, users } from "../db/schema.js";
import type { ActionRegistry as ActionRegistryType } from "../assistant-actions/action-registry.js";
import type { AssistantActionsService as ActionsServiceType } from "../assistant-actions/assistant-actions.service.js";
import type { DbService as DbServiceType } from "../db/db.service.js";

// Los permisos del asistente (F12.9 PR1, ADR-033) con las acciones de los chats,
// contra Postgres real: que nada cambie sin permiso, y que nada pase dos veces.
//
// Corren a la vez, cada una con su cuenta y su registro: contra la base de dev,
// por el túnel, en fila tardaban dos minutos.

let dbService: DbServiceType;
/** Lo que mandó `abrir_chat`, en lugar de correr el turno (chat.service.spec.ts lo corre). */
interface Background {
  sent: string[][];
  noQuota: boolean;
  fails: boolean;
}
let wire: () => {
  registry: ActionRegistryType;
  service: ActionsServiceType;
  background: Background;
};
const usuarios: string[] = [];

async function newUser(): Promise<string> {
  const [user] = await dbService.db
    .insert(users)
    .values({ name: "Acciones", email: `acciones-${randomUUID()}@test.local` })
    .returning({ id: users.id });
  usuarios.push(user!.id);
  return user!.id;
}

/** Una cuenta nueva con un chat, y lo que hace falta para pedirle cosas. */
async function account() {
  const userId = await newUser();
  const { registry, service, background } = wire();
  const addChat = (title: string, over: Partial<typeof chats.$inferInsert> = {}) =>
    dbService.runWithTenant(userId, async (tx) => {
      const [chat] = await tx
        .insert(chats)
        .values({ userId, title, ...over })
        .returning();
      return chat!;
    });
  const chatId = (await addChat("Ideas sueltas")).id;
  const read = () =>
    dbService.runWithTenant(userId, async (tx) => ({
      chats: await tx.select().from(chats),
      folders: await tx.select().from(folders),
      actions: await tx.select().from(assistantActions),
      permissions: await tx.select().from(toolPermissions),
    }));
  return {
    userId,
    chatId,
    registry,
    service,
    background,
    addChat,
    read,
    theChat: async () => (await read()).chats.find((chat) => chat.id === chatId)!,
    addFolder: (name: string) =>
      dbService.runWithTenant(userId, async (tx) => {
        const [folder] = await tx.insert(folders).values({ userId, name }).returning();
        return folder!;
      }),
    allow: (mode: "always" | "never", toolKey = "mover_chat") =>
      dbService.runWithTenant(userId, (tx) =>
        tx.insert(toolPermissions).values({ userId, toolKey, mode }),
      ),
    ask: (
      input: Partial<AppActionInput>,
      {
        messageId = randomUUID(),
        ordered = true,
        accepted = [] as string[],
        regenerated = false,
      } = {},
    ): Promise<AppActionOutput> =>
      service.request(
        userId,
        chatId,
        { accion: "mover_chat", pedido: "Mueve este chat", ...input },
        {
          messageId,
          ordered,
          accepted,
          regenerated,
          findImage: () => Promise.resolve("no-encontrada" as const),
        },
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

describe.concurrent("Acciones del asistente en los chats", { timeout: 40_000 }, () => {
  beforeAll(async () => {
    try {
      process.loadEnvFile("../../.env");
    } catch {
      // sin .env: se usa el process.env tal cual (CI)
    }
    const { DbService } = await import("../db/db.service.js");
    const { ActionRegistry } = await import("../assistant-actions/action-registry.js");
    const { AssistantActionsRepository } =
      await import("../assistant-actions/assistant-actions.repository.js");
    const { AssistantActionsService } =
      await import("../assistant-actions/assistant-actions.service.js");
    const { FoldersRepository } = await import("../folders/folders.repository.js");
    const { FoldersService } = await import("../folders/folders.service.js");
    const { ChatActions } = await import("./chat-actions.js");
    const { ChatEvents } = await import("./chat-events.js");
    const { ChatRepository } = await import("./chat.repository.js");
    const { ChatService } = await import("./chat.service.js");
    dbService = new DbService();
    const foldersService = new FoldersService(
      dbService,
      new FoldersRepository(),
      {} as never,
      {} as never,
    );
    // Solo se usan los métodos del menú del chat: lo demás del turno va vacío.
    const unused = {} as never;
    const chatServiceWith = (service: ActionsServiceType) =>
      new ChatService(
        dbService,
        new ChatRepository(),
        unused,
        unused,
        unused,
        unused,
        unused,
        foldersService,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        unused,
        new ChatEvents(),
        service,
        unused,
        unused,
      );
    wire = () => {
      const registry = new ActionRegistry();
      const service = new AssistantActionsService(
        dbService,
        new AssistantActionsRepository(),
        registry,
      );
      const background: Background = { sent: [], noQuota: false, fails: false };
      const chatService = chatServiceWith(service);
      chatService.lacksQuotaForTurn = () => Promise.resolve(background.noQuota);
      chatService.sendInBackground = (_user, chat, text, timezone) => {
        if (background.fails) return Promise.reject(new Error("sin modelo"));
        background.sent.push([chat, text, timezone ?? ""]);
        return Promise.resolve();
      };
      const profiles = { findById: () => Promise.resolve({ timezone: "America/Merida" }) };
      new ChatActions(registry, chatService, foldersService, profiles as never).onModuleInit();
      return { registry, service, background };
    };
  }, 30_000);

  afterAll(async () => {
    if (usuarios.length > 0) await dbService.db.delete(users).where(inArray(users.id, usuarios));
    await dbService.onModuleDestroy();
  });

  it("deja la tarjeta y no cambia nada hasta el clic", async ({ t }) => {
    const { userId, service, read, theChat, ask } = t;
    const output = await ask({ carpeta: "Clientes" });
    expect(output).toMatchObject({
      estado: "propuesta",
      resumen: "Crear la carpeta «Clientes» y mover ahí este chat",
    });
    expect((await read()).folders).toHaveLength(0);

    const done = await service.confirm(userId, idOf(output));
    expect(done).toMatchObject({
      status: "done",
      result: "Moví este chat a la carpeta «Clientes».",
    });
    const after = await read();
    expect(after.folders.map((f) => f.name)).toEqual(["Clientes"]);
    expect((await theChat()).folderId).toBe(after.folders[0]!.id);
    expect(after.actions[0]).toMatchObject({ authorizedBy: "button" });
    expect(after.permissions).toHaveLength(0);
  });

  it("un doble clic la hace una sola vez", async ({ t }) => {
    const { userId, registry, service, read, ask } = t;
    const run = vi.spyOn(registry.get("mover_chat")!, "run");
    const id = idOf(await ask({ carpeta: "Clientes" }));
    await Promise.all([service.confirm(userId, id), service.confirm(userId, id)]);
    expect(await service.confirm(userId, id)).toMatchObject({ status: "done" });
    expect(run).toHaveBeenCalledTimes(1);
    expect((await read()).folders).toHaveLength(1);
    run.mockRestore();
  });

  it("rehacer la respuesta encuentra la misma tarjeta", async ({ t }) => {
    const { userId, service, read, ask } = t;
    const messageId = randomUUID();
    const first = idOf(await ask({ carpeta: "Clientes" }, { messageId }));
    expect(idOf(await ask({ carpeta: "Clientes" }, { messageId }))).toBe(first);
    // En otro mensaje, la que ya esperaba: no hay dos iguales pendientes.
    expect(idOf(await ask({ carpeta: "Clientes" }))).toBe(first);
    await service.confirm(userId, first);
    // Ya hecha: rehacer dice que ya está, sin otra tarjeta.
    expect(await ask({ carpeta: "Clientes" }, { messageId })).toMatchObject({ estado: "igual" });
    expect((await read()).actions).toHaveLength(1);
  });

  it("el estilo de respuesta se pone, se cambia y se quita", async ({ t }) => {
    const { userId, service, theChat, ask } = t;
    const style = (input: Partial<AppActionInput>) => ask({ accion: "cambiar_estilo", ...input });
    expect(await style({})).toMatchObject({ estado: "no_se_puede" });
    expect(await style({ quitar: true })).toMatchObject({ estado: "igual" });

    const output = await style({ estilo: "conciso" });
    expect(output).toMatchObject({ resumen: "Contestar en este chat con el estilo «Conciso»" });
    expect((await theChat()).responseStyle).toBeNull();
    expect(await service.confirm(userId, idOf(output))).toMatchObject({ status: "done" });
    expect((await theChat()).responseStyle).toBe("conciso");
    expect(await style({ estilo: "conciso" })).toMatchObject({ estado: "igual" });

    const off = await style({ estilo: "conciso", quitar: true });
    expect(off).toMatchObject({ resumen: "Volver al estilo «Predeterminado» en este chat" });
    await service.confirm(userId, idOf(off));
    expect((await theChat()).responseStyle).toBeNull();
  });

  it("«No» la descarta, y rehacer la respuesta la vuelve a ofrecer", async ({ t }) => {
    const { userId, service, read, ask } = t;
    const messageId = randomUUID();
    const id = idOf(await ask({ carpeta: "Clientes" }, { messageId }));
    expect(await service.decline(userId, id)).toMatchObject({ status: "declined" });
    expect(await service.confirm(userId, id)).toMatchObject({ status: "declined" });
    expect((await read()).folders).toHaveLength(0);
    expect(await ask({ carpeta: "Clientes" }, { messageId })).toMatchObject({
      estado: "propuesta",
      accionId: id,
    });
  });

  it("«No volver a preguntar»: la siguiente se hace, si él la pidió", async ({ t }) => {
    const { userId, service, read, ask } = t;
    const first = idOf(await ask({ accion: "fijar_chat" }));
    await service.confirm(userId, first, true);
    expect((await read()).permissions).toMatchObject([{ toolKey: "fijar_chat", mode: "always" }]);

    expect(await ask({ accion: "fijar_chat", quitar: true })).toMatchObject({
      estado: "hecha",
      resultado: "Quité este chat de los fijados.",
    });
    // El permiso es de esa acción, no de todas.
    expect(await ask({ accion: "archivar_chat" })).toMatchObject({ estado: "propuesta" });
  });

  it("«No volver a preguntar» se guarda aunque ya la hubiera confirmado con un «sí»", async ({
    t,
  }) => {
    const { userId, service, read, ask } = t;
    const done = idOf(await ask({ accion: "fijar_chat" }));
    await service.confirmByReply(userId, done);
    expect(await service.confirm(userId, done, true)).toMatchObject({ status: "done" });
    const declined = idOf(await ask({ accion: "archivar_chat" }));
    await service.decline(userId, declined);
    await service.confirm(userId, declined, true);
    expect((await read()).permissions).toMatchObject([{ toolKey: "fijar_chat", mode: "always" }]);
  });

  it("con «siempre», lo que el creator no pidió deja la tarjeta", async ({ t }) => {
    const { theChat, allow, ask } = t;
    await allow("always", "archivar_chat");
    expect(await ask({ accion: "archivar_chat" }, { ordered: false })).toMatchObject({
      estado: "propuesta",
    });
    expect((await theChat()).archivedAt).toBeNull();
  });

  it("con «nunca», no hace ni propone", async ({ t }) => {
    const { read, allow, ask } = t;
    await allow("never");
    expect(await ask({ carpeta: "Clientes" })).toEqual({ estado: "apagada" });
    expect((await read()).actions).toHaveLength(0);
  });

  it("los permisos se leen y se cambian, cada cuenta los suyos", async ({ t }) => {
    const { userId, service, ask } = t;
    const other = await newUser();
    const allAsk = {
      renombrar_chat: "ask",
      fijar_chat: "ask",
      archivar_chat: "ask",
      mover_chat: "ask",
      cambiar_estilo: "ask",
      abrir_chat: "ask",
      continuar_en_telegram: "ask",
      cambiar_meta: "ask",
      programar_borrador: "ask",
      generar_imagenes: "always",
      poner_imagen: "always",
    };
    expect((await service.permissions(userId)).permissions).toEqual(allAsk);
    const saved = await service.updatePermissions(userId, {
      permissions: { fijar_chat: "always", mover_chat: "never" },
    });
    expect(saved.permissions).toEqual({ ...allAsk, fijar_chat: "always", mover_chat: "never" });
    expect(await ask({ accion: "fijar_chat" })).toMatchObject({ estado: "hecha" });
    expect((await service.permissions(other)).permissions).toEqual(allAsk);

    // Deshacer el «No volver a preguntar»: vuelve la tarjeta.
    await service.updatePermissions(userId, { permissions: { fijar_chat: "ask" } });
    expect(await ask({ accion: "fijar_chat", quitar: true })).toMatchObject({
      estado: "propuesta",
    });
  });

  it("«nunca» frena también un sí, pero no el botón", async ({ t }) => {
    const { userId, service, allow, theChat, ask } = t;
    const id = idOf(await ask({ accion: "archivar_chat" }));
    await allow("never", "archivar_chat");
    expect(await service.confirmByReply(userId, id)).toEqual({ estado: "apagada" });
    expect((await theChat()).archivedAt).toBeNull();
    expect(await service.confirm(userId, id)).toMatchObject({ status: "done" });
  });

  it("un sí confirma, también si el modelo la vuelve a pedir", async ({ t }) => {
    const { read, theChat, ask } = t;
    const id = idOf(await ask({ accion: "renombrar_chat", nombre: "Promo" }));
    expect(
      await ask({ accion: "renombrar_chat", nombre: "Promo" }, { ordered: false, accepted: [id] }),
    ).toMatchObject({ estado: "hecha", accionId: id, confirmada: true });
    expect(await theChat()).toMatchObject({ title: "Promo", titleSource: "user" });
    expect((await read()).actions[0]).toMatchObject({ authorizedBy: "reply" });
  });

  it("un sí a una que ya tenía un «No» no la hace, y dice qué sigue", async ({ t }) => {
    const { userId, service, theChat, ask } = t;
    const id = idOf(await ask({ accion: "archivar_chat" }));
    await service.decline(userId, id);
    expect(await service.confirmByReply(userId, id)).toMatchObject({
      estado: "no_se_puede",
      motivo: expect.stringContaining("sin confirmar") as string,
    });
    expect((await theChat()).archivedAt).toBeNull();
  });

  it("lo que ya no existe falla con su motivo, y se puede reintentar", async ({ t }) => {
    const { userId, service, addChat, ask } = t;
    const other = await addChat("Lanzamiento");
    const id = idOf(await ask({ accion: "archivar_chat", chat: "lanzamiento" }));
    await dbService.runWithTenant(userId, (tx) => tx.delete(chats).where(eq(chats.id, other.id)));
    expect(await service.confirm(userId, id)).toMatchObject({
      status: "failed",
      result: "Ese chat no existe.",
    });
    expect(await service.confirm(userId, id)).toMatchObject({ status: "failed" });
  });

  it("una falla nuestra no enseña el error por dentro", async ({ t }) => {
    const { userId, registry, service, ask } = t;
    const run = vi.spyOn(registry.get("fijar_chat")!, "run");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    run.mockRejectedValueOnce(new Error("connection terminated"));
    const id = idOf(await ask({ accion: "fijar_chat" }));
    expect((await service.confirm(userId, id)).result).toBe(
      "No se pudo hacer el cambio. Inténtalo de nuevo.",
    );
    expect(await service.confirm(userId, id)).toMatchObject({ status: "done" });
    run.mockRestore();
    log.mockRestore();
  });

  it("una que se cortó a la mitad queda en duda y no se repite sola", async ({ t }) => {
    const { userId, service, theChat, ask } = t;
    const id = idOf(await ask({ accion: "fijar_chat" }));
    await dbService.runWithTenant(userId, (tx) =>
      tx
        .update(assistantActions)
        .set({ status: "running", startedAt: new Date(Date.now() - 10 * 60_000) })
        .where(eq(assistantActions.id, id)),
    );
    expect(await service.confirm(userId, id)).toMatchObject({ status: "unknown" });
    expect((await theChat()).pinnedAt).toBeNull();
  });

  it("otra cuenta no la ve ni la confirma", async ({ t }) => {
    const { userId, chatId, service, ask } = t;
    const id = idOf(await ask({ accion: "fijar_chat" }));
    const other = await newUser();
    expect(await service.list(other, chatId)).toEqual([]);
    await expect(service.confirm(other, id)).rejects.toThrow(NotFoundException);
    await expect(service.decline(other, id)).rejects.toThrow(NotFoundException);
    expect(await service.list(userId, chatId)).toMatchObject([{ id, status: "pending" }]);
  });

  describe("a qué se refiere", () => {
    it("otro chat por su título, y la tarjeta lo nombra", async ({ t }) => {
      const { userId, service, addChat, read, theChat, ask } = t;
      const other = await addChat("Lanzamiento de Navidad");
      const output = await ask({ accion: "fijar_chat", chat: "lanzamiento" });
      expect(output).toMatchObject({ resumen: "Fijar el chat «Lanzamiento de Navidad»" });
      await service.confirm(userId, idOf(output));
      const rows = (await read()).chats;
      expect(rows.find((chat) => chat.id === other.id)?.pinnedAt).not.toBeNull();
      expect((await theChat()).pinnedAt).toBeNull();
    });

    it("un título que empieza con «Esta» no es este chat", async ({ t }) => {
      const { addChat, ask } = t;
      await addChat("Esta semana en redes");
      expect(await ask({ accion: "archivar_chat", chat: "Esta semana en redes" })).toMatchObject({
        resumen: "Archivar el chat «Esta semana en redes»",
      });
      for (const chat of ["este", "esta conversación", "Este mismo chat", "el chat actual"]) {
        expect(await ask({ accion: "fijar_chat", chat })).toMatchObject({
          resumen: "Fijar este chat",
        });
      }
      expect(await ask({ accion: "archivar_chat", chat: "Este verano" })).toMatchObject({
        estado: "no_se_puede",
      });
    });

    it("si hay varios, da los ids; con uno, lo encuentra", async ({ t }) => {
      const { addChat, ask } = t;
      const reels = await addChat("Reels de mayo");
      await addChat("Reels de junio");
      const output = await ask({ accion: "archivar_chat", chat: "reels" });
      expect(output).toMatchObject({ estado: "no_se_puede" });
      expect((output as { motivo: string }).motivo).toContain(reels.id.slice(0, 8));
      expect(await ask({ accion: "archivar_chat", chat: reels.id.slice(0, 8) })).toMatchObject({
        resumen: "Archivar el chat «Reels de mayo»",
      });
      expect(await ask({ accion: "archivar_chat", chat: "inexistente" })).toMatchObject({
        estado: "no_se_puede",
      });
    });

    it("la carpeta que ya existe, sin importar mayúsculas ni acentos", async ({ t }) => {
      const { userId, service, theChat, addFolder, ask } = t;
      const folder = await addFolder("Café La Ceiba");
      const output = await ask({ carpeta: "cafe la ceiba" });
      expect(output).toMatchObject({ resumen: "Mover este chat a la carpeta «Café La Ceiba»" });
      await service.confirm(userId, idOf(output));
      expect((await theChat()).folderId).toBe(folder.id);
      expect(await ask({ quitar: true })).toMatchObject({
        resumen: "Sacar este chat de la carpeta «Café La Ceiba»",
      });
    });

    it("los símbolos cuentan en el nombre de una carpeta", async ({ t }) => {
      const { addFolder, ask } = t;
      await addFolder("🎉");
      await addFolder("C++");
      expect(await ask({ carpeta: "🔥" })).toMatchObject({
        resumen: "Crear la carpeta «🔥» y mover ahí este chat",
      });
      expect(await ask({ carpeta: "C#" })).toMatchObject({ estado: "no_se_puede" });
      expect(await ask({ carpeta: "🎉" })).toMatchObject({
        resumen: "Mover este chat a la carpeta «🎉»",
      });
    });

    it("«sacar de Clientes» no lo saca de otra a la que ya se movió", async ({ t }) => {
      const { userId, chatId, service, theChat, addFolder, ask } = t;
      const clientes = await addFolder("Clientes");
      const ventas = await addFolder("Ventas");
      const move = (folderId: string) =>
        dbService.runWithTenant(userId, (tx) =>
          tx.update(chats).set({ folderId }).where(eq(chats.id, chatId)),
        );
      await move(clientes.id);
      const id = idOf(await ask({ quitar: true }));
      await move(ventas.id);
      expect(await service.confirm(userId, id)).toMatchObject({
        status: "failed",
        result: "El chat ya no está en esa carpeta.",
      });
      expect((await theChat()).folderId).toBe(ventas.id);
      // Y pedirlo ahora es otra tarjeta, con la carpeta de hoy.
      expect(await ask({ quitar: true })).toMatchObject({
        resumen: "Sacar este chat de la carpeta «Ventas»",
      });
    });

    it("una parecida se pregunta antes de crear otra", async ({ t }) => {
      const { addFolder, ask } = t;
      await addFolder("Cliente: Café La Ceiba");
      const output = await ask({ carpeta: "Café La Ceiba" });
      expect(output).toMatchObject({ estado: "no_se_puede" });
      expect((output as { motivo: string }).motivo).toContain("Cliente: Café La Ceiba");
      expect(await ask({ carpeta: "Café La Ceiba", carpetaNueva: true })).toMatchObject({
        resumen: "Crear la carpeta «Café La Ceiba» y mover ahí este chat",
      });
    });

    it("dos tarjetas a la misma carpeta nueva crean una sola", async ({ t }) => {
      const { userId, service, addChat, read, ask } = t;
      await addChat("Otro chat");
      const one = idOf(await ask({ carpeta: "Clientes" }));
      const two = idOf(await ask({ carpeta: "Clientes", chat: "Otro chat" }));
      // A la vez: la segunda espera y encuentra la que creó la primera.
      await Promise.all([service.confirm(userId, one), service.confirm(userId, two)]);
      const after = await read();
      expect(after.folders).toHaveLength(1);
      expect(after.chats.every((chat) => chat.folderId === after.folders[0]!.id)).toBe(true);
    });

    it("si el chat ya no está, no deja una carpeta vacía", async ({ t }) => {
      const { userId, service, addChat, read, ask } = t;
      const other = await addChat("Lanzamiento");
      const id = idOf(await ask({ carpeta: "Clientes", chat: "Lanzamiento" }));
      await dbService.runWithTenant(userId, (tx) => tx.delete(chats).where(eq(chats.id, other.id)));
      expect(await service.confirm(userId, id)).toMatchObject({ status: "failed" });
      expect((await read()).folders).toHaveLength(0);
    });

    it("dice qué falta, y qué no hacía falta", async ({ t }) => {
      const { addChat, ask } = t;
      expect(await ask({ accion: "renombrar_chat" })).toMatchObject({ estado: "no_se_puede" });
      expect(await ask({ carpeta: "" })).toMatchObject({ estado: "no_se_puede" });
      expect(await ask({ accion: "renombrar_chat", nombre: "x".repeat(200) })).toMatchObject({
        estado: "no_se_puede",
      });
      expect(await ask({ accion: "renombrar_chat", nombre: "Ideas sueltas" })).toMatchObject({
        estado: "igual",
      });
      expect(await ask({ accion: "archivar_chat", quitar: true })).toMatchObject({
        estado: "igual",
      });
      const old = await addChat("Viejo", { archivedAt: new Date() });
      expect(await ask({ accion: "fijar_chat", chat: old.title })).toMatchObject({
        estado: "no_se_puede",
      });
    });
  });

  // F12.9 PR5
  describe("abrir_chat", () => {
    const IDEAS = "Dame 5 ideas de reels para el café.";

    it("la tarjeta enseña el mensaje completo; al confirmar se abre una vez y se manda", async ({
      t,
    }) => {
      const { userId, service, background, read, ask } = t;
      const output = await ask({
        accion: "abrir_chat",
        nombre: "Reels del café",
        carpeta: "Clientes",
        mensaje: IDEAS,
      });
      expect(output).toMatchObject({
        estado: "propuesta",
        resumen: `Crear la carpeta «Clientes» y abrir ahí un chat nuevo, «Reels del café», con este mensaje:\n${IDEAS}`,
      });
      expect((await read()).chats).toHaveLength(1);

      // Doble clic: un solo chat.
      const id = idOf(output);
      await Promise.all([service.confirm(userId, id), service.confirm(userId, id)]);
      const after = await read();
      expect(after.chats).toHaveLength(2);
      const opened = after.chats.find((chat) => chat.title === "Reels del café")!;
      expect(opened.folderId).toBe(after.folders[0]!.id);
      expect(background.sent).toEqual([[opened.id, IDEAS, "America/Merida"]]);
      expect(await service.confirm(userId, id)).toMatchObject({
        status: "done",
        link: `/chats/${opened.id}`,
        result:
          "Abrí el chat «Reels del café» en la carpeta «Clientes» y ya estoy contestando ahí.",
      });
    });

    it("sin mensaje, solo se abre", async ({ t }) => {
      const { userId, service, background, addFolder, read, ask } = t;
      const folder = await addFolder("Clientes");
      const output = await ask({ accion: "abrir_chat", carpeta: "clientes" });
      expect(output).toMatchObject({ resumen: "Abrir un chat nuevo en la carpeta «Clientes»" });
      expect(await service.confirm(userId, idOf(output))).toMatchObject({
        result: "Abrí un chat nuevo en la carpeta «Clientes».",
      });
      expect((await read()).chats.filter((chat) => chat.folderId === folder.id)).toHaveLength(1);
      expect(background.sent).toEqual([]);
    });

    it("sin cuota no crea nada; si el mensaje no sale, lo dice y no abre otro", async ({ t }) => {
      const { userId, service, background, read, ask } = t;
      const id = idOf(await ask({ accion: "abrir_chat", carpeta: "Clientes", mensaje: IDEAS }));
      background.noQuota = true;
      expect(await service.confirm(userId, id)).toMatchObject({ status: "failed", link: null });
      const before = await read();
      expect([before.chats.length, before.folders.length]).toEqual([1, 0]);

      Object.assign(background, { noQuota: false, fails: true });
      const done = await service.confirm(userId, id);
      expect(done.status).toBe("done");
      expect(done.result).toContain("no pude mandar el mensaje");
      await service.confirm(userId, id);
      expect((await read()).chats).toHaveLength(2);
    });

    it("rehacer la respuesta no abre otro, ni con «siempre»", async ({ t }) => {
      const { background, allow, read, ask } = t;
      await allow("always", "abrir_chat");
      const messageId = randomUUID();
      const input = { accion: "abrir_chat" as const, mensaje: IDEAS };
      const first = await ask(input, { messageId });
      expect(first).toMatchObject({ estado: "hecha" });
      // Con las mismas palabras cae en la misma, ya hecha y con su enlace.
      expect(await ask(input, { messageId, regenerated: true })).toEqual(first);
      // Con otras, vuelve a preguntar.
      expect(
        await ask({ ...input, mensaje: `${IDEAS} Cortas.` }, { messageId, regenerated: true }),
      ).toMatchObject({ estado: "propuesta" });
      expect((await read()).chats).toHaveLength(2);
      expect(background.sent).toHaveLength(1);
    });

    it("un mensaje que no cabe en la tarjeta no se acepta", async ({ t }) => {
      expect(await t.ask({ accion: "abrir_chat", mensaje: "x".repeat(2_001) })).toMatchObject({
        estado: "no_se_puede",
      });
    });
  });
});
