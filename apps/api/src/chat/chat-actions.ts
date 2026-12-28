import { ConflictException, Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import {
  CHAT_TITLE_MAX,
  createFolderBodySchema,
  DEFAULT_RESPONSE_STYLE,
  OPENING_MESSAGE_MAX,
  RESPONSE_STYLES,
  type AppActionInput,
  type FolderDto,
  type ResponseStyle,
} from "@presencia/shared";
import { ActionRegistry, type PreparedAction } from "../assistant-actions/action-registry.js";
import { FoldersService } from "../folders/folders.service.js";
import { ProfileRepository } from "../profile/profile.repository.js";
import { safeName } from "./attachment-context.js";
import { ChatService } from "./chat.service.js";
import {
  byName,
  findChat,
  invalid,
  isRef,
  listed,
  nameOf,
  type Target,
  type Unresolved,
} from "./chat-target.js";

// Lo que el asistente puede hacer con los chats y las carpetas (F12.9 PR1,
// ADR-033): cambiar el nombre, fijar, archivar, mover, el estilo de respuesta y abrir uno. Cada
// acción corre los mismos métodos que los menús del chat, así que las reglas son las de siempre (un
// archivado no se fija, el tema de Telegram se renombra con su chat).

interface ChatData {
  chatId: string;
  /** El chat es el de la conversación. */
  here: boolean;
}

@Injectable()
export class ChatActions implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(ChatService) private readonly chats: ChatService,
    @Inject(FoldersService) private readonly folders: FoldersService,
    @Inject(ProfileRepository) private readonly profiles: ProfileRepository,
  ) {}

  onModuleInit(): void {
    this.registerRename();
    this.registerPin();
    this.registerArchive();
    this.registerMove();
    this.registerStyle();
    this.registerOpen();
  }

  private registerRename(): void {
    this.registry.register<ChatData & { title: string }>("renombrar_chat", {
      prepare: async (context, input) => {
        const title = input.nombre ?? "";
        if (!title) return invalid("falta el nombre nuevo. Pregúntaselo o propón uno.");
        if (title.length > CHAT_TITLE_MAX) {
          return invalid(
            `el nombre pasa de ${String(CHAT_TITLE_MAX)} caracteres. Propón uno más corto.`,
          );
        }
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        if (target.chat.title === title) {
          return { kind: "unchanged", reason: `ya se llama «${safeName(title)}».` };
        }
        return this.ready(target, { title }, `Cambiar el nombre de ${nameOf(target)} a «${title}»`);
      },
      run: async ({ userId }, { chatId, here, title }) => {
        const chat = await this.chats.renameChat(userId, chatId, title);
        return {
          result: here
            ? `Este chat ahora se llama «${chat.title}».`
            : `El chat ahora se llama «${chat.title}».`,
          chatIds: [chatId],
        };
      },
    });
  }

  private registerPin(): void {
    this.registry.register<ChatData & { on: boolean }>("fijar_chat", {
      prepare: async (context, input) => {
        const on = input.quitar !== true;
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        if ((target.chat.pinnedAt !== null) === on) {
          return { kind: "unchanged", reason: on ? "ya está fijado." : "no está fijado." };
        }
        if (on && target.chat.archivedAt) {
          return invalid("está archivado, y un chat archivado no se puede fijar.");
        }
        const what = nameOf(target);
        return this.ready(target, { on }, on ? `Fijar ${what}` : `Quitar ${what} de los fijados`);
      },
      run: async ({ userId }, { chatId, here, on }) => {
        const chat = await (on
          ? this.chats.pinChat(userId, chatId)
          : this.chats.unpinChat(userId, chatId));
        const what = nameOf({ chat, here });
        return {
          result: on ? `Fijé ${what}.` : `Quité ${what} de los fijados.`,
          chatIds: [chatId],
        };
      },
    });
  }

  private registerArchive(): void {
    this.registry.register<ChatData & { on: boolean }>("archivar_chat", {
      prepare: async (context, input) => {
        const on = input.quitar !== true;
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        if ((target.chat.archivedAt !== null) === on) {
          return { kind: "unchanged", reason: on ? "ya está archivado." : "no está archivado." };
        }
        const what = nameOf(target);
        return this.ready(target, { on }, on ? `Archivar ${what}` : `Desarchivar ${what}`);
      },
      run: async ({ userId }, { chatId, here, on }) => {
        const chat = await (on
          ? this.chats.archiveChat(userId, chatId)
          : this.chats.unarchiveChat(userId, chatId));
        const what = nameOf({ chat, here });
        return {
          result: on
            ? `Archivé ${what}. Lo encuentras en Archivados.`
            : `Desarchivé ${what}. Ya está otra vez en tus chats.`,
          chatIds: [chatId],
        };
      },
    });
  }

  private registerMove(): void {
    // `folderId` null con `folderName`: la carpeta se crea al confirmar. Sin los
    // dos, el chat sale de la suya, `fromId`: la que dice la tarjeta.
    type MoveData = ChatData & {
      folderId: string | null;
      folderName: string | null;
      fromId?: string;
    };
    this.registry.register<MoveData>("mover_chat", {
      prepare: async (context, input) => {
        const folders = await this.folders.listFolders(context.userId);
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        const current = folders.find((folder) => folder.id === target.chat.folderId);
        const what = nameOf(target);

        if (input.quitar === true) {
          if (!current) return { kind: "unchanged", reason: "no está en ninguna carpeta." };
          return this.ready(
            target,
            { folderId: null, folderName: null, fromId: current.id },
            `Sacar ${what} de la carpeta «${current.name}»`,
          );
        }

        if (!input.carpeta) return invalid("falta la carpeta. Pregúntale a cuál.");
        const destination = findFolder(folders, input.carpeta, input.carpetaNueva);
        if ("kind" in destination) return destination;
        const { folder, name } = destination;
        if (folder && folder.id === target.chat.folderId) {
          return { kind: "unchanged", reason: `ya está en la carpeta «${safeName(folder.name)}».` };
        }
        return this.ready(
          target,
          { folderId: folder?.id ?? null, folderName: folder?.name ?? name },
          folder
            ? `Mover ${what} a la carpeta «${folder.name}»`
            : `Crear la carpeta «${name}» y mover ahí ${what}`,
        );
      },
      run: async ({ userId }, { chatId, here, folderId, folderName, fromId }) => {
        const chat = await (folderId === null && folderName !== null
          ? this.chats.moveToFolderNamed(userId, chatId, folderName)
          : this.chats.moveToFolder(userId, chatId, folderId, fromId));
        const what = nameOf({ chat, here });
        return {
          result:
            folderName === null
              ? `Saqué ${what} de su carpeta.`
              : `Moví ${what} a la carpeta «${folderName}».`,
          chatIds: [chatId],
        };
      },
    });
  }

  private registerStyle(): void {
    this.registry.register<ChatData & { style: ResponseStyle | null }>("cambiar_estilo", {
      prepare: async (context, input) => {
        const style = input.quitar === true ? null : input.estilo;
        if (style === undefined) return invalid("falta el estilo. Pregúntale cuál.");
        const target = await findChat(this.chats, context, input.chat);
        if ("kind" in target) return target;
        if (target.chat.responseStyle === style) {
          return {
            kind: "unchanged",
            reason: style
              ? `ya tiene el estilo «${RESPONSE_STYLES[style].name}».`
              : "no tiene ningún estilo elegido.",
          };
        }
        const what = nameOf(target);
        return this.ready(
          target,
          { style },
          style
            ? `Contestar en ${what} con el estilo «${RESPONSE_STYLES[style].name}»`
            : `Volver al estilo «${DEFAULT_RESPONSE_STYLE.name}» en ${what}`,
        );
      },
      run: async ({ userId }, { chatId, here, style }) => {
        const chat = await this.chats.setResponseStyle(userId, chatId, style);
        const what = nameOf({ chat, here });
        const { name } = style ? RESPONSE_STYLES[style] : DEFAULT_RESPONSE_STYLE;
        return {
          result: `Puse el estilo «${name}» en ${what}.`,
          chatIds: [chatId],
        };
      },
    });
  }

  private registerOpen(): void {
    // `folderId` null con `folderName`: la carpeta se crea al confirmar.
    type OpenData = {
      title: string | null;
      folderId: string | null;
      folderName: string | null;
      message: string | null;
    };
    this.registry.register<OpenData>("abrir_chat", {
      once: true,
      prepare: async ({ userId }, input) => {
        const title = input.nombre || null;
        if (title && title.length > CHAT_TITLE_MAX) {
          return invalid(
            `el nombre pasa de ${String(CHAT_TITLE_MAX)} caracteres. Propón uno más corto.`,
          );
        }
        const message = input.mensaje || null;
        if (message && message.length > OPENING_MESSAGE_MAX) {
          return invalid(
            `el mensaje pasa de ${String(OPENING_MESSAGE_MAX)} caracteres. Escribe uno más corto.`,
          );
        }
        const destination = input.carpeta
          ? findFolder(await this.folders.listFolders(userId), input.carpeta, input.carpetaNueva)
          : null;
        if (destination && "kind" in destination) return destination;
        const folder = destination?.folder;
        const folderName = destination && (folder?.name ?? destination.name);

        const what = title ? `un chat nuevo, «${title}»` : "un chat nuevo";
        const where = folderName ? ` en la carpeta «${folderName}»` : "";
        const heading =
          folderName && !folder
            ? `Crear la carpeta «${folderName}» y abrir ahí ${what}`
            : `Abrir ${what}${title && where ? "," : ""}${where}`;
        return {
          kind: "ready",
          data: { title, folderId: folder?.id ?? null, folderName, message },
          // El creator autoriza ese texto: la tarjeta lo enseña completo.
          title: message ? `${heading}, con este mensaje:\n${message}` : heading,
        };
      },
      run: async ({ userId }, { title, folderId, folderName, message }) => {
        // Antes de crear nada: un chat que no se puede contestar no sirve.
        if (message && (await this.chats.lacksQuotaForTurn(userId))) {
          throw new ConflictException(
            "Ya no te alcanza la cuota de este mes para mandar el mensaje. No se abrió el chat.",
          );
        }
        const named = title ? { title } : {};
        const chat = await (folderId === null && folderName !== null
          ? this.chats.createChatInFolderNamed(userId, folderName, title ?? undefined)
          : this.chats.createChat(userId, { ...named, ...(folderId ? { folderId } : {}) }));
        const opened = `Abrí ${title ? `el chat «${title}»` : "un chat nuevo"}${folderName ? ` en la carpeta «${folderName}»` : ""}`;
        const done = { chatIds: [chat.id], link: `/chats/${chat.id}` };
        if (!message) return { result: `${opened}.`, ...done };
        try {
          const timezone = (await this.profiles.findById(userId))?.timezone;
          await this.chats.sendInBackground(userId, chat.id, message, timezone);
        } catch (error) {
          // El chat ya existe: reintentar abriría otro.
          console.error(`[acciones] El chat ${chat.id} se abrió sin su mensaje:`, error);
          return { result: `${opened}, pero no pude mandar el mensaje. Mándalo tú ahí.`, ...done };
        }
        return { result: `${opened} y ya estoy contestando ahí.`, ...done };
      },
    });
  }

  private ready<D extends object>(
    { chat, here }: Target,
    data: D,
    title: string,
  ): PreparedAction<ChatData & D> {
    return { kind: "ready", data: { chatId: chat.id, here, ...data }, title };
  }
}

/** La carpeta que dijo el modelo. Sin `folder`, es una nueva con ese nombre. */
function findFolder(
  folders: readonly FolderDto[],
  ref: string,
  isNew: AppActionInput["carpetaNueva"],
): { folder: FolderDto | undefined; name: string } | Unresolved {
  const parsed = createFolderBodySchema.shape.name.safeParse(ref);
  if (!parsed.success) {
    return invalid("el nombre de la carpeta es demasiado largo. Propón uno más corto.");
  }
  const name = parsed.data;
  const { exact, partial } = byName(folders, name);
  const byRef = folders.filter((folder) => isRef(name) && folder.id.startsWith(name));
  const same = byRef.length > 0 ? byRef : exact;
  if (same.length > 1) {
    return invalid(
      `hay varias carpetas con ese nombre: ${listed(same)}. Pregúntale cuál y pasa su id en carpeta.`,
    );
  }
  if (same.length === 0 && partial.length > 0 && isNew !== true) {
    return invalid(
      `no hay una carpeta «${safeName(name)}», pero sí ${listed(partial)}. Si es una de esas, ` +
        "llama otra vez con su nombre completo. Si quiere una nueva, llama otra vez con carpetaNueva.",
    );
  }
  return { folder: same[0], name };
}
