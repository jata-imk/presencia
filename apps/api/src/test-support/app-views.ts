import type {
  AnaliticasEngagementDto,
  AnaliticasPublicacionDto,
  CardContent,
  CardStatus,
  ChatSummary,
  FolderDto,
  PublicationCardDto,
  RitmoCeldaDto,
  RitmoHorariosDto,
  SocialNetwork,
  ViewAppInput,
} from "@presencia/shared";
import {
  accountText,
  chatsText,
  draftsText,
  resultsText,
  rhythmText,
  scheduledText,
} from "../app-views/view-texts.js";

// Una cuenta de ejemplo para las vistas (F12.9 PR3): la usan sus pruebas y la suite
// cultural, que así mide al modelo con el texto de producción.

const DAY = 24 * 60 * 60 * 1000;
export const TIMEZONE = "America/Merida";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export function card(
  n: number,
  network: SocialNetwork,
  text: string,
  rest: {
    status?: CardStatus;
    at?: Date;
    chat?: number;
    error?: string;
    imagePrompt?: string;
  } = {},
): PublicationCardDto {
  const visual = network === "instagram" || network === "facebook";
  const content = (
    visual
      ? {
          archetype: "visual_first",
          caption: text,
          hashtags: [],
          assetIds: rest.imagePrompt ? [] : [id(900 + n)],
          ...(rest.imagePrompt ? { imagePrompt: rest.imagePrompt } : {}),
        }
      : { archetype: "text_first", body: text, hashtags: [], assetIds: [] }
  ) as CardContent;
  return {
    id: id(100 + n),
    chatId: rest.chat === undefined ? null : id(rest.chat),
    archetype: content.archetype,
    network,
    status: rest.status ?? "draft",
    content,
    groupId: null,
    scheduledAt: rest.at?.toISOString() ?? null,
    publishedAt: null,
    socialAccountId: null,
    postUrl: null,
    errorMessage: rest.error ?? null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    // Lo de las imágenes del panel no entra a ninguna vista.
  } as unknown as PublicationCardDto;
}

const chat = (n: number, title: string, rest: Partial<ChatSummary> = {}): ChatSummary => ({
  id: id(n),
  title,
  folderId: null,
  archivedAt: null,
  pinnedAt: null,
  lastMessageAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  responseStyle: null,
  channels: [],
  shared: false,
  ...rest,
});

const folder = (n: number, name: string, chatCount: number): FolderDto => ({
  id: id(n),
  name,
  icon: null,
  instructions: null,
  memoryScope: "shared",
  brandVoiceId: null,
  chatCount,
  fileCount: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
});

const engagement = (
  network: SocialNetwork,
  rest: Partial<AnaliticasEngagementDto>,
): AnaliticasEngagementDto => ({
  network,
  base: "tasa",
  muestra: "suficiente",
  valor: 0.052,
  cambio: null,
  ...rest,
});

const cell = (
  diaSemana: number,
  franja: number,
  lift: number,
  heredado = false,
): RitmoCeldaDto => ({
  diaSemana,
  franja,
  n: 3,
  intensidad: 3,
  lift,
  heredado,
});

export const slots = (
  network: SocialNetwork,
  rest: Partial<RitmoHorariosDto> = {},
): RitmoHorariosDto => ({
  network,
  modo: "full",
  base: "tasa",
  ventanaDias: 90,
  nTotal: 24,
  celdas: [],
  ...rest,
});

/** Las seis vistas de la cuenta de ejemplo, con «hoy» en `now`. */
export function sampleView(
  { que, red, periodo }: ViewAppInput,
  now: Date,
  timezone = TIMEZONE,
): string {
  const at = (days: number, hour: number) => {
    // Medianoche UTC del día de Mérida + la hora local (UTC−6, sin horario de verano).
    const local = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    local.setUTCHours(0, 0, 0, 0);
    return new Date(local.getTime() + days * DAY + (hour + 6) * 60 * 60 * 1000);
  };
  const only = <T extends { network: SocialNetwork }>(items: T[]) =>
    items.filter((item) => !red || item.network === red);
  const folders = new Map([[id(1), "Cliente: Café La Ceiba"]]);

  switch (que) {
    case "cuenta":
      return accountText({
        quota: {
          tier: "creator",
          percentRemaining: 62,
          publicationsRemaining: 37,
          renewsAt: at(17, 12).toISOString(),
          state: "ok",
        },
        accounts: [
          { id: id(201), network: "instagram", displayName: "Taller Nube", status: "active" },
          { id: id(202), network: "facebook", displayName: "Taller Nube", status: "error" },
        ],
        disconnected: [],
        telegram: { state: "disconnected", username: null },
        timezone,
      });
    case "programadas":
      return scheduledText({
        failed: only([
          card(1, "facebook", "Domingo de puertas abiertas en el taller", {
            status: "failed",
            at: at(-2, 18),
            error: "Tu cuenta de Facebook se desconectó. Vuelve a conectarla e inténtalo de nuevo.",
          }),
        ]),
        scheduled: only([
          card(2, "instagram", "Tres errores al ponerle precio a tu taller", {
            status: "scheduled",
            at: at(1, 9),
          }),
          card(3, "instagram", "Frappé de temporada: ya llegó el de mazapán", {
            status: "scheduled",
            at: at(1, 18),
            chat: 1,
          }),
          card(4, "linkedin", "Lo que aprendí de cobrar por adelantado", {
            status: "scheduled",
            at: at(4, 8),
          }),
        ]),
        folders,
        network: red,
        now,
        timezone,
      });
    case "borradores":
      return draftsText({
        drafts: [
          card(5, "instagram", "Detrás de cámaras del taller de acuarela", {
            chat: 2,
            imagePrompt: "Una mesa con acuarelas",
          }),
          card(6, "linkedin", "Por qué dejé de dar descuentos", { chat: 3 }),
          card(7, "x", "Un tip de color por semana", { chat: 3 }),
        ],
        folders,
        network: red,
      });
    case "resultados": {
      const days = (Number(periodo ?? "30") || 30) as 7 | 30 | 90;
      const post = (
        n: number,
        network: SocialNetwork,
        titulo: string,
        lift: number | null,
        day: number,
      ): AnaliticasPublicacionDto => ({
        cardId: id(300 + n),
        network,
        archetype: "visual_first",
        titulo,
        miniatura: { assetId: null, imagenes: 0 },
        publishedAt: at(day, 18).toISOString(),
        estado: "medida",
        alcance: 1200,
        interacciones: 80,
        lift,
        groupId: null,
      });
      const publicaciones = only([
        post(1, "instagram", "Cómo mezclar un verde que no se vea sucio", 84, -9),
        post(2, "instagram", "El pincel que uso para todo", 31, -5),
        post(3, "instagram", "Horarios de diciembre", -22, -3),
        post(4, "linkedin", "Cobrar por adelantado sin perder alumnos", null, -6),
      ]);
      const linkedinOnly = red === "linkedin";
      return resultsText({
        summary: {
          periodoDias: days,
          red: red ?? null,
          ventanaReferenciaDias: Math.max(days, 30),
          hayPublicaciones: true,
          publicaciones: { total: publicaciones.length, cambio: linkedinOnly ? null : -2 },
          alcance: linkedinOnly
            ? { total: null, cambioPct: null, redes: [] }
            : { total: 8420, cambioPct: 18, redes: ["instagram"] },
          interacciones: linkedinOnly
            ? { total: null, cambioPct: null }
            : { total: 437, cambioPct: null },
          engagement: only([
            engagement("instagram", {}),
            engagement("linkedin", { muestra: "no_reporta", valor: null }),
          ]),
          ultimaMedicion: null,
        },
        posts: {
          periodoDias: days,
          red: red ?? null,
          publicaciones,
          mejores: publicaciones.filter((p) => (p.lift ?? 0) > 0).map((p) => p.cardId),
          conceptos: [],
        },
        findings: {
          ventanaDias: 90,
          red: red ?? null,
          hayMuestra: true,
          hallazgos: only([
            {
              tipo: "formato" as const,
              network: "instagram" as const,
              diferenciaPct: 46,
              nGanador: 6,
              nPerdedor: 8,
              ganador: "carrusel" as const,
              perdedor: "imagen" as const,
            },
          ]),
        },
        timezone,
      });
    }
    case "ritmo":
      return rhythmText({
        summary: {
          cadencia: { dias: [], total: 14, rachaActual: 2, mejorRacha: 6 },
          modo: "crecer",
          modoSugerido: false,
          objetivos: [
            { network: "instagram", meta: 4, hechas: 1, sugerido: false },
            { network: "facebook", meta: 3, hechas: 0, sugerido: true },
          ],
          redesConectadas: ["instagram", "facebook"],
          timezone,
        },
        slots: only([
          slots("instagram", {
            celdas: [cell(3, 6, 41), cell(1, 4, 23, true), cell(5, 3, 12), cell(0, 2, -30)],
          }),
          slots("facebook", { modo: "poca", nTotal: 4 }),
        ]),
        network: red,
      });
    case "chats":
      return chatsText({
        chats: [
          chat(4, "Campaña de octubre", { pinnedAt: now.toISOString() }),
          chat(2, "Taller de acuarela", { lastMessageAt: at(0, 9).toISOString() }),
          chat(1, "Menú de temporada", {
            lastMessageAt: at(-1, 12).toISOString(),
            folderId: id(401),
          }),
        ],
        archived: 5,
        folders: [folder(401, "Cliente: Café La Ceiba", 1), folder(402, "Personal", 0)],
        timezone,
        currentId: id(2),
      });
  }
}
