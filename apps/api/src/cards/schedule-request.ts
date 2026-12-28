import {
  buildPostText,
  joinActionTitle,
  missingImages,
  NETWORK_LABELS,
  NETWORK_TEXT_LIMITS,
  NETWORKS_REQUIRING_MEDIA,
  type AppActionInput,
  type CardStatus,
  type ChannelAccountDto,
  type PublicationCardDto,
} from "@presencia/shared";
import type { PreparedAction } from "../assistant-actions/action-registry.js";
import { safeName } from "../chat/attachment-context.js";
import { byName, invalid, type Unresolved } from "../chat/chat-target.js";
import { normalizeQuote } from "../images/direct-quote.js";
import { fechaLocal, instanteLocal } from "../metrics/hora-local.js";
import { excerptOf, isGenerating } from "./draft-target.js";

// Programar o mover una publicación desde el chat (F12.9 PR6, ADR-033): qué falta,
// qué dice la tarjeta y qué se guarda. Puro: lee schedule-action.ts, y la suite
// cultural lo importa tal cual.
//
// Lo que falta se dice junto y no de uno en uno: el asistente lo pregunta en un solo
// mensaje.

/** Lo mismo que pide `CardsService.schedule`. */
export const MIN_LEAD_MS = 5 * 60_000;
/** Otra publicación así de cerca se avisa, como en el drawer. */
export const NEARBY_MS = 30 * 60_000;

export interface ScheduleData {
  cardId: string;
  socialAccountId: string;
  /** ISO 8601 UTC. */
  scheduledAt: string;
  /** Cómo estaba al pedirlo: si ya cambió, la tarjeta no la mueve. */
  from: { status: CardStatus; scheduledAt: string | null };
  /** La tarjeta dijo que sale sin imagen. */
  textOnly: boolean;
  /** Su imagen se estaba generando. */
  generating: boolean;
  /** Las que ya salían en esa red a esa misma hora, dichas en la tarjeta. */
  sameTime: string[];
}

/** «viernes 29 de diciembre, 19:00», en la hora del creator. */
export function longDateTime(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} de ${get("month")}, ${get("hour")}:${get("minute")}`;
}

const localTime = (date: Date, timezone: string) => longDateTime(date, timezone).split(", ")[1]!;

type When = { at: Date } | { missing: string[] } | Unresolved;

/** Para cuándo la pide. Al mover, lo que no dijo se queda como estaba. */
export function whenOf(
  { fecha, hora, enMinutos }: AppActionInput,
  card: Pick<PublicationCardDto, "status" | "scheduledAt" | "network">,
  now: Date,
  timezone: string,
): When {
  if (enMinutos !== undefined) {
    // Al minuto: `scheduledAt` con segundos se vería como otra hora.
    const at = new Date(Math.ceil((now.getTime() + enMinutos * 60_000) / 60_000) * 60_000);
    return tooSoon(at, now, timezone) ?? { at };
  }
  const current =
    card.status === "scheduled" && card.scheduledAt ? new Date(card.scheduledAt) : null;
  const day = fecha ?? (current && hora ? fechaLocal(current, timezone).dia : undefined);
  const time = hora ?? (current && fecha ? localTime(current, timezone) : undefined);
  const missing = [
    ...(day ? [] : ["qué día"]),
    ...(time
      ? []
      : [
          `a qué hora (antes de preguntar, consulta su ritmo con ver_en_presencia y sugiérele el mejor horario de ${NETWORK_LABELS[card.network]}, solo si hay datos)`,
        ]),
  ];
  if (!day || !time) return { missing };
  const at = instanteLocal(day, time, timezone);
  if (!at) {
    return invalid("esa fecha u hora no existe. fecha va como AAAA-MM-DD y hora como HH:MM.");
  }
  return tooSoon(at, now, timezone) ?? { at };
}

function tooSoon(at: Date, now: Date, timezone: string): Unresolved | null {
  if (at.getTime() >= now.getTime() + MIN_LEAD_MS) return null;
  return invalid(
    `esa hora ya pasó o faltan menos de 5 minutos. Para él son las ${localTime(now, timezone)} del ${longDateTime(now, timezone).split(", ")[0]!}. Pregúntale para cuándo.`,
  );
}

/** La cuenta de la red donde sale. */
export function accountFor(
  accounts: readonly ChannelAccountDto[],
  card: Pick<PublicationCardDto, "network" | "socialAccountId" | "status">,
  cuenta: string | undefined,
): ChannelAccountDto | Unresolved {
  const network = NETWORK_LABELS[card.network];
  const active = accounts.filter(
    (account) => account.network === card.network && account.status === "active",
  );
  if (active.length === 0) {
    return invalid(
      `no tiene ninguna cuenta de ${network} conectada. Se conecta en [Canales conectados](/configuracion/canales); dile que te avise cuando esté.`,
    );
  }
  const current = active.find(({ id }) => id === card.socialAccountId);
  // Luna llenaba `cuenta` con la red («linkedin»): eso no nombra ninguna.
  const isNetwork = [card.network, network].some(
    (name) => normalizeQuote(name) === normalizeQuote(cuenta ?? ""),
  );
  if (!cuenta || isNetwork) {
    if (active.length === 1) return active[0]!;
    if (card.status === "scheduled" && current) return current;
  }
  const named = active.map((account) => ({ ...account, name: account.displayName ?? "" }));
  const { exact, partial } =
    cuenta && !isNetwork ? byName(named, cuenta) : { exact: [], partial: [] };
  const matches = exact.length > 0 ? exact : partial;
  if (matches.length === 1) return matches[0]!;
  const names = named.map(({ name }) => `«${safeName(name || "sin nombre", 80)}»`).join(", ");
  return invalid(
    active.length === 1
      ? `la única cuenta de ${network} que tiene conectada es ${names}. Pregúntale si es esa.`
      : `en ${network} tiene varias cuentas: ${names}. Pregúntale en cuál y pásala en cuenta.`,
  );
}

/** Lo que no deja programar por la imagen, o si sale solo con texto. */
function imageCheck(
  card: PublicationCardDto,
  sinImagen: boolean,
): { problem: string } | { textOnly: boolean } {
  const { content, network } = card;
  if (content.archetype === "video_script") return { textOnly: false };
  const missing = missingImages(content);
  if (missing?.kind === "carousel") {
    return {
      problem: `a su carrusel le ${missing.slides.length === 1 ? "falta la imagen del slide" : "faltan las imágenes de los slides"} ${missing.slides.join(", ")}, y a medias no se programa. Pregúntale si las generas, si te manda las suyas o si él quita esos slides en el borrador`,
    };
  }
  if (content.assetIds.length > 0) return { textOnly: false };
  if (NETWORKS_REQUIRING_MEDIA.has(network)) {
    return {
      problem: `${NETWORK_LABELS[network]} no publica sin imagen y este borrador no la tiene. Pregúntale si la generas o si te manda una suya`,
    };
  }
  if (missing && !sinImagen) {
    return {
      problem:
        "este borrador describe una imagen y todavía no la tiene. Pregúntale si la generas, si te manda una suya o si sale solo con texto (sinImagen)",
    };
  }
  return { textOnly: true };
}

/** Por qué una publicación en ese estado no se programa desde el chat. */
function notSchedulable(card: PublicationCardDto, now: Date): Unresolved | null {
  if (card.content.archetype === "video_script") {
    return invalid(
      "es un guion de video, y Presencia todavía no publica videos: lo graba y lo publica él.",
    );
  }
  switch (card.status) {
    case "draft":
      return null;
    case "scheduled":
      return new Date(card.scheduledAt ?? 0) > now
        ? null
        : invalid("ya llegó su hora y falta que la red confirme si salió: no se puede mover.");
    case "failed":
      return invalid(
        "falló al publicarse. Se arregla desde la publicación, con «Reintentar», para ver primero qué pasó.",
      );
    case "published":
      return invalid("ya se publicó: no se puede mover ni programar otra vez.");
    case "canceled":
      return invalid("esa publicación está descartada.");
  }
}

export interface ScheduleInputs {
  input: AppActionInput;
  card: PublicationCardDto;
  accounts: readonly ChannelAccountDto[];
  now: Date;
  timezone: string;
  /** Las programadas cerca de esa hora, en cualquier red. */
  nearby: (at: Date) => Promise<readonly PublicationCardDto[]>;
  /** Con qué imagen sale: «Con tu foto «taza.jpg»». */
  imageNote: () => Promise<string>;
}

export async function scheduleProposal({
  input,
  card,
  accounts,
  now,
  timezone,
  nearby,
  imageNote,
}: ScheduleInputs): Promise<PreparedAction<ScheduleData>> {
  const blocked = notSchedulable(card, now);
  if (blocked) return blocked;
  const account = accountFor(accounts, card, input.cuenta);
  if ("kind" in account) return account;
  const when = whenOf(input, card, now, timezone);
  if ("kind" in when) return when;

  const generating = isGenerating(card);
  // Una ya programada sin imagen salía así: moverla no lo vuelve a preguntar.
  const withoutImage = input.sinImagen === true || card.status === "scheduled";
  const image = generating ? { textOnly: false } : imageCheck(card, withoutImage);
  const missing = "missing" in when ? `falta saber ${when.missing.join(" y ")}` : null;
  const problem = "problem" in image ? image.problem : null;
  if (missing || problem) {
    return invalid(
      `${[missing, problem].filter(Boolean).join("; además, ")}. Pregúntaselo todo en un solo mensaje.`,
    );
  }
  const { at } = when as { at: Date };
  const { textOnly } = image as { textOnly: boolean };

  const moving = card.status === "scheduled";
  if (
    moving &&
    card.socialAccountId === account.id &&
    new Date(card.scheduledAt!).getTime() === at.getTime()
  ) {
    return {
      kind: "unchanged",
      reason: `ya está programada para el ${longDateTime(at, timezone)}.`,
    };
  }

  const others = (await nearby(at)).filter(({ id }) => id !== card.id);
  const sameTime = others.filter((other) => clashes(other, card, at));
  const close = others.filter((other) => !sameTime.includes(other));
  const network = NETWORK_LABELS[card.network];
  // El panel y el cajón de programar también lo avisan, sin impedirlo: X Premium admite más.
  const limit = NETWORK_TEXT_LIMITS[card.network];
  const over = buildPostText(card.content).length - limit;
  const where = `${network}${account.displayName ? ` (${safeName(account.displayName, 60)})` : ""}`;
  const said = (other: PublicationCardDto) => `«${excerptOf(other.content, 50)}»`;
  return {
    kind: "ready",
    data: {
      cardId: card.id,
      socialAccountId: account.id,
      scheduledAt: at.toISOString(),
      from: { status: card.status, scheduledAt: card.scheduledAt },
      textOnly,
      generating,
      sameTime: sameTime.map(({ id }) => id).sort(),
    },
    title: joinActionTitle({
      title: moving
        ? `Mover tu publicación de ${where}: del ${longDateTime(new Date(card.scheduledAt!), timezone)} al ${longDateTime(at, timezone)}`
        : `Programar en ${where}: ${longDateTime(at, timezone)}`,
      detail: [
        `«${excerptOf(card.content)}»`,
        ...(textOnly || generating ? [] : [await imageNote()]),
      ].join("\n"),
      warnings: [
        ...(generating ? ["Su imagen se está generando: confírmala cuando la veas."] : []),
        ...(textOnly ? ["Sale solo con texto, sin imagen."] : []),
        ...(over > 0
          ? [
              `Se pasa por ${over} caracteres del límite de ${network} (${limit.toLocaleString("es-MX")}).`,
            ]
          : []),
        ...(sameTime.length > 0
          ? [`Ya tienes otra en ${network} a esa misma hora: ${said(sameTime[0]!)}.`]
          : []),
        ...(close.length > 0
          ? [
              `Ya tienes otra cerca de esa hora: ${NETWORK_LABELS[close[0]!.network]}, ${localTime(new Date(close[0]!.scheduledAt!), timezone)}.`,
            ]
          : []),
      ],
    }),
  };
}

/** Choque de verdad: la misma red en el mismo instante. */
export const clashes = (
  other: PublicationCardDto,
  card: Pick<PublicationCardDto, "network">,
  at: Date,
) => other.network === card.network && new Date(other.scheduledAt ?? 0).getTime() === at.getTime();

/** Lo que cambió desde la tarjeta y ya no deja programarla. */
export function staleReason(
  card: PublicationCardDto,
  { textOnly, sameTime }: ScheduleData,
  clashing: readonly PublicationCardDto[],
): string | null {
  if (isGenerating(card)) {
    return "La imagen todavía se está generando. Confírmala cuando la veas en el borrador.";
  }
  const image = imageCheck(card, textOnly);
  if ("problem" in image || (image.textOnly && !textOnly)) {
    return "A esta publicación le falta su imagen. Ponla o genérala, y vuelve a intentar.";
  }
  if (clashing.some(({ id }) => id !== card.id && !sameTime.includes(id))) {
    return `Ya tienes otra publicación en ${NETWORK_LABELS[card.network]} a esa misma hora. Pídeme otra hora.`;
  }
  return null;
}
