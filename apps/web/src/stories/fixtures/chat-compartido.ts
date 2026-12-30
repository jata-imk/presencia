import type { ChatShareDto, ChatSharePreviewDto, SharedChatDto } from "@presencia/shared";
import { IMAGEN_DEMO } from "./cards.js";

// Un chat compartido (F12.9 PR7, ADR-034), con cada cosa que puede salir.

/** El enlace de ejemplo; sus archivos los sirve staticDirs (.storybook/main.ts). */
export const TOKEN_DEMO = "demo";
/** Con enlace sirve una imagen; con cualquier otro id, no hay archivo. */
const IMAGEN = "content";
const MENU = "menu";

export const CHAT_COMPARTIDO: SharedChatDto = {
  title: "Campaña de enero: Café La Ceiba",
  updatedAt: "2026-12-29T18:00:00.000Z",
  messages: [
    {
      role: "user",
      parts: [
        { type: "file", id: MENU, kind: "text", name: "menú de temporada.md" },
        { type: "text", text: "Hazme un carrusel y un guion con el frappé de horchata." },
      ],
    },
    {
      role: "assistant",
      parts: [
        {
          type: "text",
          text: "Va. Me basé en **tres ideas** del menú:\n\n- El frappé cuesta $68.\n- Es de temporada.\n- Se acaba en febrero.",
        },
        {
          type: "publication",
          network: "instagram",
          video: null,
          text: "Enero sabe a horchata 🥛\n\nEl frappé que esperaste todo el año ya está en la barra.",
          hashtags: ["merida", "cafe"],
          images: [IMAGEN, IMAGEN, IMAGEN],
        },
        {
          type: "publication",
          network: "tiktok",
          video: {
            hook: "¿Horchata en un frappé?",
            script: "Abre con el hielo cayendo.\nCorta a la primera probada.",
            recordingNotes: "Luz de la mañana, junto a la ventana.",
          },
          text: "Solo en enero.",
          hashtags: ["merida"],
          images: [],
        },
      ],
    },
    {
      role: "user",
      parts: [{ type: "text", text: "Ahora una imagen en acuarela para el local." }],
    },
    {
      role: "assistant",
      parts: [
        { type: "text", text: "Aquí la tienes." },
        { type: "image", id: IMAGEN },
      ],
    },
  ],
};

export const VISTA_PREVIA: ChatSharePreviewDto = {
  content: { title: CHAT_COMPARTIDO.title, messages: CHAT_COMPARTIDO.messages },
  fileUrls: {
    [IMAGEN]: `/api/assets/${IMAGEN_DEMO}/content`,
    [MENU]: "/api/attachments/00000000-0000-4000-8000-000000000020/content",
  },
  fingerprint: "0".repeat(64),
};

export const ENLACE: ChatShareDto = {
  chatId: "00000000-0000-4000-8000-000000000001",
  title: CHAT_COMPARTIDO.title,
  token: "Zk3vT8qLw1xR5yN0bC7dF2gH4jK6mP9sU-aE_iOqWeR",
  updatedAt: CHAT_COMPARTIDO.updatedAt,
};
