import { describe, expect, it } from "vitest";
import {
  APP_ACTION_TOOL_NAME,
  CREATE_IMAGE_TOOL_NAME,
  HELP_TOOL_NAME,
  MEMORY_TOOL_NAME,
  VIEW_APP_TOOL_NAME,
  VIEW_ATTACHMENT_TOOL_NAME,
  attachmentContentUrl,
  type CardContent,
} from "@presencia/shared";
import {
  assetIdsToShare,
  buildSharedChat,
  fingerprintOf,
  type ShareSource,
} from "./shared-chat.js";
import { withoutAppLinks } from "./app-links.js";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const CARD = id(1);
const VIDEO = id(2);
const OTHER_CHAT_CARD = id(3);
const PORTADA = id(10);
const SLIDE = id(11);
const CHOSEN = id(12);
const DELETED_ASSET = id(13);
const MENU = id(20);
const OTHER_CHAT_FILE = id(21);
const PROPOSAL = id(30);

const carousel: CardContent = {
  archetype: "visual_first",
  caption: "Marquesitas de cajeta",
  hashtags: ["merida"],
  imagePrompt: "SECRETO-prompt",
  assetIds: [PORTADA, SLIDE],
  slides: [
    { id: id(40), imagePrompt: "SECRETO-prompt", assetId: PORTADA },
    { id: id(41), imagePrompt: "SECRETO-prompt" },
    { id: id(42), assetId: DELETED_ASSET },
    { id: id(43), assetId: SLIDE },
  ],
};
const video: CardContent = {
  archetype: "video_script",
  hook: "¿Ya la probaste?",
  script: "Abre con la plancha.",
  caption: "Marquesitas",
  hashtags: [],
  recordingNotes: "De noche",
  assetIds: [],
};

const asset = (n: string) => ({ id: n, storageKey: `${id(99)}/${n}.png`, mimeType: "image/png" });

const card = (toolName: string, cardId: string, state = "output-available") => ({
  type: `tool-${toolName}`,
  toolCallId: "call-SECRETO",
  state,
  input: { caption: "SECRETO-input" },
  output: { cardId, content: { caption: "SECRETO-lo-que-nació" } },
});
const step = (toolName: string) => ({
  type: `tool-${toolName}`,
  toolCallId: "call-SECRETO",
  state: "output-available",
  input: { q: "SECRETO-paso" },
  output: { resultados: ["SECRETO-memoria"], texto: "SECRETO-cuenta", proposalId: PROPOSAL },
});

const source = (messages: ShareSource["messages"]): ShareSource => ({
  title: "Campaña de enero",
  messages,
  cards: new Map([
    [CARD, { network: "instagram", content: carousel }],
    [VIDEO, { network: "tiktok", content: video }],
  ]),
  chosenImages: new Map([[PROPOSAL, CHOSEN]]),
  assets: new Map([PORTADA, SLIDE, CHOSEN].map((n) => [n, asset(n)])),
  attachments: new Map([
    [
      MENU,
      {
        id: MENU,
        storageKey: `${id(99)}/attachments/${MENU}.pdf`,
        mimeType: "application/pdf",
        kind: "pdf",
        filename: "menú.pdf",
      },
    ],
  ]),
});
const partsOf = (role: string, parts: unknown[]) =>
  buildSharedChat(source([{ role, parts }])).content.messages[0]?.parts;

describe("buildSharedChat", () => {
  it("de todo lo que guarda un chat, sale solo lo que está en la lista", () => {
    const { content } = buildSharedChat({
      ...source([
        { role: "system", parts: [{ type: "text", text: "SECRETO-voz" }] },
        {
          role: "user",
          parts: [
            {
              type: "text",
              text: "Hazme un carrusel",
              providerMetadata: { presencia: { forwarded: "SECRETO" } },
            },
            {
              type: "file",
              url: attachmentContentUrl(MENU),
              mediaType: "text/SECRETO",
              filename: "SECRETO.pdf",
            },
            { type: "file", url: attachmentContentUrl(OTHER_CHAT_FILE), filename: "SECRETO" },
            { type: "file", url: "https://ejemplo.com/SECRETO.png", mediaType: "image/png" },
            { type: "data-algo_nuevo", data: "SECRETO" },
          ],
        },
        {
          role: "assistant",
          parts: [
            { type: "step-start" },
            { type: "reasoning", text: "SECRETO-razonamiento" },
            { type: "source-url", url: "https://ejemplo.com/SECRETO" },
            step(MEMORY_TOOL_NAME),
            step(VIEW_ATTACHMENT_TOOL_NAME),
            step(HELP_TOOL_NAME),
            step(VIEW_APP_TOOL_NAME),
            step(APP_ACTION_TOOL_NAME),
            step("algo_nuevo"),
            { type: "algo-nuevo", text: "SECRETO" },
            { type: "text", text: "Aquí va.", providerMetadata: { x: "SECRETO" } },
            card("crear_borrador_visual", CARD),
          ],
        },
      ]),
    });

    expect(content).toEqual({
      title: "Campaña de enero",
      messages: [
        {
          role: "user",
          parts: [
            { type: "text", text: "Hazme un carrusel" },
            { type: "file", id: expect.any(String) as string, kind: "pdf", name: "menú.pdf" },
          ],
        },
        {
          role: "assistant",
          parts: [
            { type: "text", text: "Aquí va." },
            {
              type: "publication",
              network: "instagram",
              video: null,
              text: "Marquesitas de cajeta",
              hashtags: ["merida"],
              images: [expect.any(String), expect.any(String)],
            },
          ],
        },
      ],
    });
    const json = JSON.stringify(content);
    expect(json).not.toContain("SECRETO");
    expect(json).not.toMatch(UUID);
  });

  it("un video lleva su guion y sus notas", () => {
    expect(partsOf("assistant", [card("crear_borrador_video", VIDEO)])).toEqual([
      {
        type: "publication",
        network: "tiktok",
        video: {
          hook: "¿Ya la probaste?",
          script: "Abre con la plancha.",
          recordingNotes: "De noche",
        },
        text: "Marquesitas",
        hashtags: [],
        images: [],
      },
    ]);
  });

  it("una publicación borrada, de otro chat o que no se creó, no sale", () => {
    const { content } = buildSharedChat(
      source([
        {
          role: "assistant",
          parts: [
            card("crear_borrador_visual", OTHER_CHAT_CARD),
            card("crear_borrador_visual", CARD, "output-error"),
            card("crear_borrador_visual", CARD, "input-available"),
          ],
        },
      ]),
    );
    expect(content.messages).toEqual([]);
  });

  it("de una imagen propuesta sale la elegida, después del texto", () => {
    const parts = partsOf("assistant", [
      step(CREATE_IMAGE_TOOL_NAME),
      { type: "text", text: "Te dejo una acuarela." },
    ]);
    expect(parts?.map((part) => part.type)).toEqual(["text", "image"]);
  });

  it("una propuesta sin imagen no sale", () => {
    const { content } = buildSharedChat({
      ...source([{ role: "assistant", parts: [step(CREATE_IMAGE_TOOL_NAME)] }]),
      chosenImages: new Map(),
    });
    expect(content.messages).toEqual([]);
  });

  it("un creator no puede colar una publicación en su mensaje", () => {
    expect(partsOf("user", [card("crear_borrador_visual", CARD)])).toBeUndefined();
  });

  it("solo guarda los archivos que la copia enseña, y su llave no está en lo público", () => {
    const copy = buildSharedChat(
      source([{ role: "assistant", parts: [card("crear_borrador_visual", CARD)] }]),
    );
    expect(Object.values(copy.files).map((file) => file.storageKey)).toEqual([
      asset(PORTADA).storageKey,
      asset(SLIDE).storageKey,
    ]);
    expect(Object.keys(copy.fileUrls)).toEqual(Object.keys(copy.files));
    expect(JSON.stringify(copy.content)).not.toContain(".png");
  });

  it("la huella cambia si cambia algo, y si no, no", () => {
    const messages = [{ role: "user", parts: [{ type: "text", text: "Hola" }] }];
    const before = fingerprintOf(buildSharedChat(source(messages)));
    expect(fingerprintOf(buildSharedChat(source(messages)))).toBe(before);
    expect(fingerprintOf(buildSharedChat({ ...source(messages), title: "Otro" }))).not.toBe(before);
  });

  it("pide las imágenes de las publicaciones y las elegidas, sin repetir", () => {
    const { cards } = source([]);
    expect(assetIdsToShare(cards, new Map([["a", CHOSEN]])).sort()).toEqual(
      [PORTADA, SLIDE, CHOSEN, DELETED_ASSET].sort(),
    );
  });
});

describe("withoutAppLinks", () => {
  it.each([
    [`Está en [Clientes](/carpetas/${id(1)}).`, "Está en Clientes."],
    [`[**tu chat**](/chats/${id(1)} "Abrir") ya`, "**tu chat** ya"],
    [`![foto](/api/assets/${id(1)}/content)`, "foto"],
    [`[a \\[b\\]](</chats/${id(1)}>)`, "a \\[b\\]"],
    [`[Campaña [enero]](/chats/${id(1)}) lista`, "Campaña [enero] lista"],
    [`Va en [el chat][1].\n\n[1]: /chats/${id(1)}`, "Va en el chat.\n\n"],
    [`Va en [clientes].\n\n[clientes]: /carpetas/${id(1)}`, "Va en clientes.\n\n"],
    [`[![foto](/api/assets/${id(1)}/content)](/biblioteca)`, "foto"],
    ["Crece 8%[^1] al año.\n\n[^1]: INEGI", "Crece 8%[^1] al año.\n\n[^1]: INEGI"],
    [`Va[^1].\n\n[^1]: [chat](/chats/${id(1)})`, "Va[^1].\n\n[^1]: chat"],
    [`| a |\n| - |\n| [x](/chats/${id(1)}) |`, "| a |\n| - |\n| x |"],
    [`- uno\n- [dos](chats/${id(1)})`, "- uno\n- dos"],
  ])("%s", (before, after) => {
    expect(withoutAppLinks(before)).toBe(after);
  });

  it("deja los enlaces de internet", () => {
    const text =
      "Mira [la nota](https://ejemplo.com/a), [otra][2] y https://ejemplo.com/b\n\n[2]: https://ejemplo.com/c";
    expect(withoutAppLinks(text)).toBe(text);
  });
});
