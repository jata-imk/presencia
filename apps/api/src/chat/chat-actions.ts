import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import {
  CHAT_TITLE_MAX,
  createFolderBodySchema,
  DEFAULT_RESPONSE_STYLE,
  RESPONSE_STYLES,
  type ChatSummary,
  type ResponseStyle,
} from "@presencia/shared";
import {
  ActionRegistry,
  type ActionContext,
  type PreparedAction,
} from "../assistant-actions/action-registry.js";
import { FoldersService } from "../folders/folders.service.js";
import { exactlyNamed } from "../folders/folder-name.js";
import { normalizeQuote } from "../images/direct-quote.js";
import { safeName } from "./attachment-context.js";
import { ChatService } from "./chat.service.js";

// Lo que el asistente puede hacer con los chats y las carpetas (F12.9 PR1,
// ADR-033): cambiar el nombre, fijar, archivar, mover y el estilo de respuesta. Cada
// acción corre los mismos métodos que los menús del chat, así que las reglas son las de siempre (un
// archivado no se fija, el tema de Telegram se renombra con su chat).

/** Cuántas opciones se le dicen al modelo cuando un nombre no es claro. */
const OPTIONS_SHOWN = 5;

type Target = { chat: ChatSummary; here: boolean };
type Unresolved = { kind: "invalid"; reason: string };

const invalid = (reason: string): Unresolved => ({ kind: "invalid", reason });
const listed = (items: readonly { id: string; name: string }[]) =>
  items
    .slice(0, OPTIONS_SHOWN)
    .map(({ id, name }) => `«${safeName(name)}» (${id.slice(0, 8)})`)
    .join(", ");

/** Por su nombre: igual, o en su defecto el que lo contiene en palabras completas. */
function byName<T extends { name: string }>(items: readonly T[], name: string) {
  const exact = exactlyNamed(items, name);
  // Sin símbolos ni emojis. Un nombre que es solo eso se queda vacío, y no se busca.
  const asked = normalizeQuote(name);
  const partial = asked
    ? items.filter((item) => ` ${normalizeQuote(item.name)} `.includes(` ${asked} `))
    : [];
  return { exact, partial };
}

/** «Este chat», dicho completo: «Esta semana en redes» es el título de otro. */
const THIS_CHAT =
  /^(?:(?:en )?(?:este|esta)(?: mism[oa])?(?: (?:chat|conversacion))?|(?:el |la )?(?:chat |conversacion )?actual)$/;

/** Cómo se nombra el chat en la tarjeta. */
const nameOf = ({ chat, here }: Target) => (here ? "este chat" : `el chat «${chat.title}»`);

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
  ) {}

  onModuleInit(): void {
    this.registerRename();
    this.registerPin();
    this.registerArchive();
    this.registerMove();
    this.registerStyle();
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
        const target = await this.findChat(context, input.chat);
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
        const target = await this.findChat(context, input.chat);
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
        const target = await this.findChat(context, input.chat);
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
        const target = await this.findChat(context, input.chat);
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

        const parsed = createFolderBodySchema.shape.name.safeParse(input.carpeta ?? "");
        if (!parsed.success) {
          return invalid(
            input.carpeta
              ? "el nombre de la carpeta es demasiado largo. Propón uno más corto."
              : "falta la carpeta. Pregúntale a cuál.",
          );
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
        const folder = same[0];
        if (!folder && partial.length > 0 && input.carpetaNueva !== true) {
          return invalid(
            `no hay una carpeta «${safeName(name)}», pero sí ${listed(partial)}. Si es una de esas, ` +
              "llama otra vez con su nombre completo. Si quiere una nueva, llama otra vez con carpetaNueva.",
          );
        }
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
        const target = await this.findChat(context, input.chat);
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
          result: `Desde el siguiente mensaje, contesto en ${what} con el estilo «${name}».`,
          chatIds: [chatId],
        };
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

  /** El chat que dijo el modelo: el de la conversación, o uno por su título o su id corto. */
  private async findChat(
    { userId, chatId }: ActionContext,
    ref: string | undefined,
  ): Promise<Target | Unresolved> {
    const [open, archived] = await Promise.all([
      this.chats.listChats(userId),
      this.chats.listArchivedChats(userId),
    ]);
    const all = [...open, ...archived].map((chat) => ({ chat, id: chat.id, name: chat.title }));
    const found = (chat: ChatSummary): Target => ({ chat, here: chat.id === chatId });

    if (!ref || THIS_CHAT.test(normalizeQuote(ref))) {
      const own = all.find((item) => item.id === chatId);
      return own ? found(own.chat) : invalid("este chat ya no existe.");
    }
    if (isRef(ref)) {
      const own = all.find((item) => item.id.startsWith(ref.toLowerCase()));
      if (own) return found(own.chat);
    }
    const { exact, partial } = byName(all, ref);
    const matches = exact.length > 0 ? exact : partial;
    if (matches.length === 1) return found(matches[0]!.chat);
    return invalid(
      matches.length === 0
        ? `no hay ningún chat que se llame «${safeName(ref)}». Pídele el nombre como aparece en su lista.`
        : `hay varios chats con ese nombre: ${listed(matches)}. Pregúntale cuál y pasa su id en chat.`,
    );
  }
}

/** Un id corto (o completo), como los que se le dan al modelo. */
const isRef = (text: string) => /^[0-9a-f]{8}(?:-|$)/i.test(text);
