import {
  FRANJAS,
  LOS_DIAS,
  MODO_ESTRATEGIA_META,
  NETWORKS_REQUIRING_MEDIA,
  NETWORK_LABELS,
  baseDeHallazgo,
  buildPostText,
  fraseDeHallazgo,
  missingImageCount,
  missingImages,
  motivoNoReporta,
  numero,
  textoEngagement,
  type AnaliticasHallazgosDto,
  type AnaliticasPublicacionesDto,
  type AnaliticasResumenDto,
  type ChannelAccountDto,
  type ChatSummary,
  type DiaDeLaSemana,
  type FolderDto,
  type PlanTier,
  type PublicationCardDto,
  type QuotaStatusDto,
  type RitmoHorariosDto,
  type RitmoResumenDto,
  type SocialNetwork,
  type TelegramLinkState,
} from "@presencia/shared";
import { safeName } from "../chat/attachment-context.js";
import { N_MINIMO_RED } from "../metrics/engagement.js";

// Lo que el asistente lee cuando consulta la cuenta (F12.9 PR3, ADR-033): el
// estado de cada pantalla en pocas líneas. Puro: recibe lo mismo que pinta la web y
// lo dice con sus palabras.
//
// - Lo que se corta se dice: sin eso, «tienes 20 borradores» cuando son 34.
// - Un vacío nunca parece un cero: «la red no reporta» no es «0 de alcance».
// - Los títulos y textos son del creator (o del asistente): entran limpios, en una
//   línea, para que no parezcan parte de lo que decimos nosotros.
// - La cuota va como en su pantalla: porcentaje y publicaciones, nunca unidades.

export const SCHEDULED_SHOWN = 20;
export const DRAFTS_SHOWN = 15;
export const CHATS_SHOWN = 15;
/** Hasta dónde se ve lo programado, y hasta cuándo se cuenta lo que falló. */
export const SCHEDULED_DAYS_AHEAD = 30;
export const FAILED_DAYS_BACK = 14;
const BEST_SHOWN = 5;
const SLOTS_SHOWN = 3;

const quoted = (text: string, max = 100) => `«${safeName(text, max)}»`;
const signed = (pct: number) => `${pct > 0 ? "+" : ""}${String(pct)}%`;
const net = (network: SocialNetwork) => NETWORK_LABELS[network];
const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;

/** «vie 28 nov, 19:30», en la zona del creator. */
export function dateTimeIn(date: Date, timezone: string): string {
  const parts = partsIn(date, timezone);
  return `${parts.weekday} ${parts.day} ${parts.month}, ${parts.hour}:${parts.minute}`;
}

function partsIn(date: Date, timeZone: string): Record<string, string> {
  const parts = new Intl.DateTimeFormat("es-MX", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value.replace(".", "")]));
}

/** `YYYY-MM-DD` en la zona del creator: el `?d=` del Calendario. */
const dayIn = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(date);

/** La carpeta de cada chat, para decir de qué cliente es una publicación. */
export type FolderNames = ReadonlyMap<string, string>;

const folderNote = (chatId: string | null, folders: FolderNames) => {
  const name = chatId ? folders.get(chatId) : undefined;
  return name ? ` · carpeta ${quoted(name, 80)}` : "";
};

// ---------------------------------------------------------------------------

const TIERS: Record<PlanTier, string> = { creator: "Creator", pro: "Pro", agencia: "Agencia" };

const TELEGRAM: Record<TelegramLinkState, string> = {
  connected: "conectado",
  disconnected: "sin conectar",
  waiting: "esperando a que abra el enlace que generó",
  expired: "sin conectar; el enlace que generó ya venció",
  taken: "sin conectar; ese Telegram ya está en otra cuenta de Presencia",
  unavailable: "no disponible por ahora",
};

export function accountText(input: {
  quota: QuotaStatusDto;
  accounts: readonly ChannelAccountDto[];
  disconnected: readonly ChannelAccountDto[];
  telegram: { state: TelegramLinkState; username: string | null };
  timezone: string;
}): string {
  const { quota, accounts, disconnected, telegram, timezone } = input;
  const renews = partsIn(new Date(quota.renewsAt), timezone);
  const named = ({ network, displayName }: ChannelAccountDto) =>
    `${net(network)}${displayName ? ` (${safeName(displayName, 80)})` : ""}`;
  const active = accounts.filter((account) => account.status === "active");
  const broken = [
    // Con error se avisa siempre: puede haber otra cuenta sana en la misma red.
    ...accounts.filter((account) => account.status === "error"),
    // Una red que se volvió a conectar deja atrás su cuenta vieja: esa no se avisa.
    ...disconnected.filter((account) => !active.some((a) => a.network === account.network)),
  ];
  return [
    `Plan ${TIERS[quota.tier]}. Le queda ${String(quota.percentRemaining)}% de su cuota, unas ` +
      `${plural(quota.publicationsRemaining, "publicación", "publicaciones")} más. Se renueva el ` +
      `${renews.day!} ${renews.month!}. Pantalla: [Créditos y plan](/configuracion/plan).`,
    active.length > 0
      ? `Redes conectadas: ${active.map(named).join(", ")}.`
      : "No tiene ninguna red conectada: así no se puede programar.",
    ...(broken.length > 0
      ? [`Desconectadas o por reconectar: ${broken.map(named).join(", ")}.`]
      : []),
    `Telegram: ${TELEGRAM[telegram.state]}${telegram.username ? ` (@${safeName(telegram.username, 40)})` : ""}.`,
    "Pantalla de redes y Telegram: [Canales conectados](/configuracion/canales).",
  ].join("\n");
}

// ---------------------------------------------------------------------------

/** Lo primero que dice, como la titula Analíticas. */
const titleOf = (card: PublicationCardDto) =>
  buildPostText(card.content)
    .split("\n")
    .find((line) => line.trim()) ?? "Publicación sin texto";

function cardLine(card: PublicationCardDto, folders: FolderNames): string {
  return `${net(card.network)} · ${safeName(titleOf(card), 120)}${folderNote(card.chatId, folders)} · id ${card.id.slice(0, 8)}`;
}

export function scheduledText(input: {
  scheduled: readonly PublicationCardDto[];
  /** De la que falló hace más a la más reciente. */
  failed: readonly PublicationCardDto[];
  folders: FolderNames;
  network: SocialNetwork | undefined;
  now: Date;
  timezone: string;
}): string {
  const { scheduled, failed, folders, network, now, timezone } = input;
  const at = (card: PublicationCardDto) => new Date(card.scheduledAt ?? 0);
  const upcoming = scheduled.filter((card) => at(card) >= now);
  const late = scheduled.filter((card) => at(card) < now);
  const where = network ? ` en ${net(network)}` : "";
  const line = (card: PublicationCardDto) =>
    `- ${dateTimeIn(at(card), timezone)} · ${cardLine(card, folders)} · [ver ese día](/calendario?d=${dayIn(at(card), timezone)})`;

  const lines =
    upcoming.length === 0
      ? [`No hay nada programado${where} en los próximos ${String(SCHEDULED_DAYS_AHEAD)} días.`]
      : [
          `Programadas${where} en los próximos ${String(SCHEDULED_DAYS_AHEAD)} días: ${String(upcoming.length)}${upcoming.length > SCHEDULED_SHOWN ? ` (van las ${String(SCHEDULED_SHOWN)} más próximas)` : ""}.`,
          ...upcoming.slice(0, SCHEDULED_SHOWN).map(line),
        ];
  if (late.length > 0) {
    lines.push(
      `Ya pasó su hora y falta que la red confirme si salieron: ${String(late.length)}${late.length > BEST_SHOWN ? ` (van las ${String(BEST_SHOWN)} más recientes)` : ""}.`,
      ...late.slice(-BEST_SHOWN).map(line),
    );
  }
  if (failed.length > 0) {
    lines.push(
      `Fallaron en los últimos ${String(FAILED_DAYS_BACK)} días: ${String(failed.length)}${failed.length > BEST_SHOWN ? ` (van las ${String(BEST_SHOWN)} más recientes)` : ""}. La fecha es para cuándo estaban programadas.`,
      ...failed
        .slice(-BEST_SHOWN)
        .map(
          (card) =>
            `${line(card)}${card.errorMessage ? ` · motivo: ${safeName(card.errorMessage, 200)}` : ""}`,
        ),
    );
  }
  if (failed.length > 0) {
    lines.push(
      "Se arreglan desde la publicación, con «Reintentar». Si la red se desconectó, primero se " +
        "reconecta en [Canales conectados](/configuracion/canales).",
    );
  } else {
    // Dicho y no callado: sin esto el modelo contestaba que no podía saberlo.
    lines.push(`Ninguna falló${where} en los últimos ${String(FAILED_DAYS_BACK)} días.`);
  }
  lines.push("Pantalla: [Calendario](/calendario).");
  return lines.join("\n");
}

/** Sin imagen no se puede programar ahí, aunque el borrador no describa ninguna. */
const needsMedia = ({ network, content }: PublicationCardDto) =>
  content.archetype === "visual_first" &&
  NETWORKS_REQUIRING_MEDIA.has(network) &&
  content.assetIds.length === 0;

export function draftsText(input: {
  drafts: readonly PublicationCardDto[];
  folders: FolderNames;
  network: SocialNetwork | undefined;
}): string {
  const { folders, network } = input;
  const drafts = input.drafts.filter((card) => !network || card.network === network);
  const where = network ? ` de ${net(network)}` : "";
  if (drafts.length === 0) return `No hay borradores${where} sin programar.`;
  return [
    `Borradores${where} sin programar: ${String(drafts.length)}${drafts.length > DRAFTS_SHOWN ? ` (van los ${String(DRAFTS_SHOWN)} más nuevos)` : ""}.`,
    ...drafts.slice(0, DRAFTS_SHOWN).map((card) => {
      const missing = missingImageCount(missingImages(card.content)) || (needsMedia(card) ? 1 : 0);
      return (
        `- ${cardLine(card, folders)}` +
        (missing > 0
          ? ` · le ${missing === 1 ? "falta" : "faltan"} ${plural(missing, "imagen", "imágenes")}`
          : "") +
        (card.chatId ? ` · [abrir su chat](/chats/${card.chatId})` : "")
      );
    }),
    "También están en el panel de borradores del [Calendario](/calendario).",
  ].join("\n");
}

// ---------------------------------------------------------------------------

export function resultsText(input: {
  summary: AnaliticasResumenDto;
  posts: AnaliticasPublicacionesDto;
  findings: AnaliticasHallazgosDto;
  timezone: string;
}): string {
  const { summary, posts, findings, timezone } = input;
  const days = summary.periodoDias;
  const where = summary.red ? ` en ${net(summary.red)}` : "";
  const screen = `/analiticas?periodo=${String(days)}${summary.red ? `&red=${summary.red}` : ""}`;
  const link = `[Analíticas](${screen})`;
  if (!summary.hayPublicaciones) {
    return `Todavía no ha publicado nada desde Presencia, así que no hay resultados. Pantalla: ${link}.`;
  }
  const { publicaciones, alcance, interacciones, engagement } = summary;
  if (publicaciones.total === 0) {
    return `No publicó nada${where} en los últimos ${String(days)} días. Pantalla: ${link}.`;
  }
  // Un total vacío también es un periodo sin medir todavía: solo se culpa a la red si
  // ninguna da alcance (la base es de interacciones justo cuando no lo da).
  const noReach =
    engagement.length > 0 &&
    engagement.every(({ muestra, base }) => muestra === "no_reporta" || base === "interacciones");
  const versus = (pct: number | null) =>
    pct === null
      ? " (sin periodo anterior para comparar)"
      : ` (${signed(pct)} contra el periodo anterior)`;
  const lines = [
    `Resultados${where} de los últimos ${String(days)} días:`,
    `- Publicaciones: ${String(publicaciones.total)}${
      publicaciones.cambio
        ? ` (${String(Math.abs(publicaciones.cambio))} ${publicaciones.cambio > 0 ? "más" : "menos"} que en el periodo anterior)`
        : ""
    }`,
    alcance.total === null
      ? `- Alcance: ${noReach ? "ninguna de sus redes lo reporta" : "todavía sin datos en este periodo"}`
      : `- Alcance: ${numero(alcance.total)}${versus(alcance.cambioPct)}, sumando ${alcance.redes.map(net).join(", ")}`,
    interacciones.total === null
      ? "- Interacciones: sin datos"
      : `- Interacciones: ${numero(interacciones.total)}${versus(interacciones.cambioPct)}`,
    ...engagement.map(({ network, muestra, base, valor }) => {
      if (muestra === "no_reporta") return `- ${net(network)}: ${motivoNoReporta(network)}`;
      if (valor === null) return `- ${net(network)}: todavía sin datos para calcular su engagement`;
      const { numero: value, unidad } = textoEngagement(base, valor);
      return (
        `- Engagement de ${net(network)}: ${value}${unidad ? ` interacciones ${unidad}` : ""}` +
        (muestra === "poca" ? " (pocas publicaciones medidas: tómalo como una pista)" : "")
      );
    }),
  ];

  const best = posts.mejores
    .slice(0, BEST_SHOWN)
    .flatMap((id) => posts.publicaciones.filter((post) => post.cardId === id));
  if (best.length > 0) {
    lines.push(
      "Las que mejor rindieron, contra su promedio en esa red:",
      ...best.map((post) => {
        const { day, month } = partsIn(new Date(post.publishedAt), timezone);
        return `- ${signed(post.lift ?? 0)} · ${net(post.network)} · ${quoted(post.titulo)} · ${day!} ${month!} · [ver](${screen}&post=${post.cardId})`;
      }),
    );
  } else {
    const enough = new Set(
      engagement.filter(({ muestra }) => muestra === "suficiente").map(({ network }) => network),
    );
    lines.push(
      posts.publicaciones.some((post) => post.lift !== null)
        ? "Ninguna rindió por encima de su promedio en este periodo."
        : posts.publicaciones.some((post) => enough.has(post.network))
          ? "Todavía no se sabe cuáles rindieron mejor: a las de este periodo les falta su medición de 24 horas."
          : `Todavía no hay muestra para decir cuáles rindieron mejor (hacen falta ${String(N_MINIMO_RED)} medidas en una red que comparta sus números).`,
    );
  }

  if (findings.hallazgos.length > 0) {
    lines.push(
      `Lo que se vio en los últimos ${String(findings.ventanaDias)} días (es lo que pasó, no una causa):`,
      ...findings.hallazgos.map((finding) => {
        const { antes, numero: value, despues } = fraseDeHallazgo(finding);
        return `- ${antes}${value}${despues} ${baseDeHallazgo(finding)}.`;
      }),
    );
  }
  lines.push(`Pantalla: ${link}.`);
  return lines.join("\n");
}

// ---------------------------------------------------------------------------

function slotsLine({ network, modo, celdas, nTotal }: RitmoHorariosDto): string {
  switch (modo) {
    case "cold":
      return `- ${net(network)}: todavía sin publicaciones medidas para recomendar horarios`;
    case "no_reporta":
      return `- ${net(network)}: ${motivoNoReporta(network)}, así que no hay horarios`;
    case "poca":
      // Con publicaciones de sobra también sale «poca»: ninguna hora junta bastantes, o
      // nadie interactuó. Ahí «solo 28» sería una causa falsa.
      return nTotal < N_MINIMO_RED
        ? `- ${net(network)}: solo ${plural(nTotal, "publicación medida", "publicaciones medidas")}; todavía no alcanza para recomendar horarios`
        : `- ${net(network)}: ${String(nTotal)} publicaciones medidas, pero muy repartidas entre horarios o con muy pocas interacciones para recomendar uno`;
    case "full": {
      const best = celdas
        .filter((cell) => (cell.lift ?? 0) > 0)
        // El promedio de una franja es el mismo en todos sus días: cuenta una vez. Si no,
        // llenaría los tres lugares y parecería que hay evidencia por día.
        .filter(
          (cell, i, all) =>
            !cell.heredado || i === all.findIndex((c) => c.heredado && c.franja === cell.franja),
        )
        // Un número propio pesa más que el prestado de la franja.
        .sort((a, b) => (b.lift ?? 0) - (a.lift ?? 0) || Number(a.heredado) - Number(b.heredado))
        .slice(0, SLOTS_SHOWN);
      if (best.length === 0) return `- ${net(network)}: ningún horario destaca sobre los demás`;
      const slot = (cell: (typeof best)[number]) =>
        cell.heredado
          ? `de ${FRANJAS[cell.franja]!.etiqueta} h, sin un día en particular (${signed(cell.lift ?? 0)}, promedio de esa franja en todos los días)`
          : `${LOS_DIAS[cell.diaSemana as DiaDeLaSemana]} de ${FRANJAS[cell.franja]!.etiqueta} h (${signed(cell.lift ?? 0)})`;
      return `- ${net(network)}: ${best.map(slot).join(", ")}`;
    }
  }
}

export function rhythmText(input: {
  summary: RitmoResumenDto;
  slots: readonly RitmoHorariosDto[];
  network: SocialNetwork | undefined;
}): string {
  const { summary, slots, network } = input;
  const { cadencia, objetivos, modo, modoSugerido } = summary;
  const goals = objetivos.filter((goal) => !network || goal.network === network);
  return [
    `Modo: ${MODO_ESTRATEGIA_META[modo].label}${modoSugerido ? " (sugerido; el creator no lo ha elegido)" : ""}. ` +
      `Racha actual: ${plural(cadencia.rachaActual, "día seguido", "días seguidos")} publicando; la mejor, ${String(cadencia.mejorRacha)}.`,
    goals.length > 0
      ? "Esta semana, contra su meta:"
      : `No tiene ${network ? `${net(network)} conectada` : "redes conectadas"}, así que no hay metas.`,
    ...goals.map(
      ({ network: goalNetwork, hechas, meta, sugerido }) =>
        `- ${net(goalNetwork)}: ${String(hechas)} de ${String(meta)}${sugerido ? " (meta sugerida; el creator no la ha puesto)" : ""}`,
    ),
    ...(slots.length > 0
      ? ["Sus mejores horarios, contra su promedio en cada red:", ...slots.map(slotsLine)]
      : []),
    "Pantalla: [Ritmo](/ritmo).",
  ].join("\n");
}

// ---------------------------------------------------------------------------

export function chatsText(input: {
  chats: readonly ChatSummary[];
  archived: number;
  folders: readonly FolderDto[];
  timezone: string;
  /** El chat donde se pregunta. */
  currentId: string;
}): string {
  const { chats, archived, folders, timezone, currentId } = input;
  const names = new Map(folders.map((folder) => [folder.id, folder.name]));
  const shown = chats.slice(0, CHATS_SHOWN);
  return [
    `Chats sin archivar: ${String(chats.length)}${chats.length > shown.length ? ` (van los fijados y los más recientes, ${String(shown.length)})` : ""}. Archivados: ${String(archived)}, en [Archivados](/chats/archivados).`,
    ...shown.map((chat) => {
      const folder = chat.folderId ? names.get(chat.folderId) : undefined;
      const when = partsIn(new Date(chat.lastMessageAt ?? chat.createdAt), timezone);
      return (
        `- ${quoted(chat.title)}${chat.id === currentId ? " (esta conversación)" : ""} · ${when.day!} ${when.month!}` +
        (chat.pinnedAt ? " · fijado" : "") +
        (folder ? ` · carpeta ${quoted(folder, 80)}` : "") +
        ` · [abrir](/chats/${chat.id})`
      );
    }),
    folders.length > 0
      ? `Carpetas: ${folders.map((folder) => `${quoted(folder.name, 80)} (${plural(folder.chatCount, "chat", "chats")})`).join(", ")}.`
      : "No tiene carpetas.",
  ].join("\n");
}
