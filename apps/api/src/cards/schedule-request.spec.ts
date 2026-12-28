import { describe, expect, it } from "vitest";
import {
  splitActionTitle,
  type AppActionInput,
  type CardContent,
  type ChannelAccountDto,
  type PublicationCardDto,
} from "@presencia/shared";
import type { PreparedAction } from "../assistant-actions/action-registry.js";
import { excerptOf, pickCard } from "./draft-target.js";
import { scheduleProposal, staleReason, type ScheduleData } from "./schedule-request.js";

// F12.9 PR6: lo que contesta `programar_borrador` antes de tocar la base. «Hoy» es
// miércoles 28 de octubre de 2026, 12:00 en Mérida (UTC−6).

const NOW = new Date("2026-10-28T18:00:00Z");
const TIMEZONE = "America/Merida";
/** Mañana a las 7 de la noche. */
const JUEVES_19 = "2026-10-30T01:00:00.000Z";

const TEXTO = {
  archetype: "text_first",
  body: "Dejé de dar descuentos.",
  hashtags: [],
  assetIds: [],
} as CardContent;
const VISUAL = {
  archetype: "visual_first",
  caption: "Tu primera taza.",
  hashtags: [],
  imagePrompt: "Una taza",
  assetIds: [],
} as CardContent;

const card = (over: Partial<PublicationCardDto> = {}) =>
  ({
    id: "a1b2c3d4-1111-4a00-8000-000000000001",
    network: "linkedin",
    status: "draft",
    content: TEXTO,
    scheduledAt: null,
    socialAccountId: null,
    imageJob: null,
    ...over,
  }) as PublicationCardDto;
const account = (network: string, displayName = "Taller Nube", over = {}) =>
  ({
    id: `${network}-${displayName}`,
    network,
    displayName,
    status: "active",
    ...over,
  }) as ChannelAccountDto;

const propose = (
  input: Partial<AppActionInput>,
  {
    of = card(),
    accounts = [account("linkedin"), account("instagram")],
    others = [] as PublicationCardDto[],
  } = {},
) =>
  scheduleProposal({
    input: { accion: "programar_borrador", pedido: "", ...input },
    card: of,
    accounts,
    now: NOW,
    timezone: TIMEZONE,
    nearby: () => Promise.resolve(others),
    imageNote: () => Promise.resolve("Con tu foto «taza.jpg»"),
  });

const ready = (prepared: PreparedAction<ScheduleData>) => {
  if (prepared.kind !== "ready") throw new Error(prepared.reason);
  return { data: prepared.data, ...splitActionTitle(prepared.title, "programar_borrador") };
};
const reason = (prepared: PreparedAction<unknown>) => {
  if (prepared.kind === "ready") throw new Error(`Quedó lista: ${prepared.title}`);
  return prepared.reason;
};

const MANANA = { fecha: "2026-10-29", hora: "19:00" };

describe("programar_borrador: qué deja en la tarjeta", () => {
  it("la fecha en su hora, la cuenta y el inicio del texto", async () => {
    const { data, title, detail, warnings } = ready(await propose(MANANA));
    expect(title).toBe("Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00");
    expect(detail).toBe("«Dejé de dar descuentos.»");
    expect(warnings).toEqual(["Sale solo con texto, sin imagen."]);
    expect(data).toMatchObject({
      scheduledAt: JUEVES_19,
      from: { status: "draft", scheduledAt: null },
      textOnly: true,
    });
  });

  it("avisa si el texto se pasa del límite de la red, con sus hashtags", async () => {
    const x = (body: string) =>
      card({ network: "x", content: { ...TEXTO, body, hashtags: ["barro"] } as CardContent });
    const accounts = [account("x")];
    const de = async (body: string) =>
      ready(await propose(MANANA, { of: x(body), accounts })).warnings;
    // «\n\n#barro» son 8.
    expect(await de("a".repeat(272))).toEqual(["Sale solo con texto, sin imagen."]);
    expect(await de("a".repeat(322))).toContain("Se pasa por 50 caracteres del límite de X (280).");
  });

  it("«en una hora» se cuenta desde ahora", async () => {
    const { data, title } = ready(await propose({ enMinutos: 60 }));
    expect(title).toContain("miércoles 28 de octubre, 13:00");
    expect(data.scheduledAt).toBe("2026-10-28T19:00:00.000Z");
  });

  it("dice con qué imagen sale", async () => {
    const of = card({ network: "instagram", content: { ...VISUAL, assetIds: ["a"] } });
    const { detail, warnings } = ready(await propose(MANANA, { of }));
    expect(detail).toContain("Con tu foto «taza.jpg»");
    expect(warnings).toEqual([]);
  });

  it("con la imagen generándose, avisa que falta verla", async () => {
    const of = card({
      network: "instagram",
      content: VISUAL,
      imageJob: { status: "generating" } as PublicationCardDto["imageJob"],
    });
    const { data, warnings } = ready(await propose(MANANA, { of }));
    expect(data.generating).toBe(true);
    expect(warnings).toEqual(["Su imagen se está generando: confírmala cuando la veas."]);
  });

  it("avisa de otra a la misma hora en su red, y de una cercana en otra", async () => {
    const others = [
      card({ id: "otra", status: "scheduled", scheduledAt: JUEVES_19 }),
      card({
        id: "cerca",
        network: "instagram",
        status: "scheduled",
        scheduledAt: "2026-10-30T01:20:00.000Z",
      }),
    ];
    const { data, warnings } = ready(await propose(MANANA, { others }));
    expect(data.sameTime).toEqual(["otra"]);
    expect(warnings.slice(1)).toEqual([
      "Ya tienes otra en LinkedIn a esa misma hora: «Dejé de dar descuentos.».",
      "Ya tienes otra cerca de esa hora: Instagram, 19:20.",
    ]);
  });
});

describe("programar_borrador: mover", () => {
  const of = card({
    status: "scheduled",
    scheduledAt: JUEVES_19,
    socialAccountId: "linkedin-Taller Nube",
  });

  it("solo con la hora, se queda en su día; solo con el día, en su hora", async () => {
    const hora = ready(await propose({ hora: "9:00" }, { of }));
    expect(hora.title).toBe(
      "Mover tu publicación de LinkedIn (Taller Nube): del jueves 29 de octubre, 19:00 al jueves 29 de octubre, 09:00",
    );
    expect(hora.data.from).toEqual({ status: "scheduled", scheduledAt: JUEVES_19 });
    const dia = ready(await propose({ fecha: "2026-10-31" }, { of }));
    expect(dia.title).toContain("al sábado 31 de octubre, 19:00");
  });

  it("a la hora que ya tiene, no hay nada que hacer", async () => {
    expect((await propose(MANANA, { of })).kind).toBe("unchanged");
  });

  it("una que ya debió salir no se mueve", async () => {
    const vieja = card({ status: "scheduled", scheduledAt: "2026-10-28T17:59:00.000Z" });
    expect(reason(await propose(MANANA, { of: vieja }))).toContain("ya llegó su hora");
  });
});

describe("programar_borrador: lo que falta", () => {
  it("sin día ni hora ni imagen, lo pide todo junto", async () => {
    const said = reason(await propose({}, { of: card({ network: "instagram", content: VISUAL }) }));
    expect(said).toContain("qué día y a qué hora");
    expect(said).toContain("ver_en_presencia");
    expect(said).toContain("Instagram no publica sin imagen");
    expect(said).toContain("un solo mensaje");
  });

  it("una hora que ya pasó dice qué hora es para él", async () => {
    const said = reason(await propose({ fecha: "2026-10-28", hora: "12:04" }));
    expect(said).toContain("son las 12:00 del miércoles 28 de octubre");
  });

  it.each([
    [{ fecha: "2026-02-31", hora: "19:00" }],
    [{ fecha: "mañana", hora: "19:00" }],
    [{ fecha: "2026-10-29", hora: "25:00" }],
  ])("%j no existe", async (input) => {
    expect(reason(await propose(input))).toContain("no existe");
  });

  it("un carrusel a medias no se programa", async () => {
    const content = {
      ...VISUAL,
      assetIds: ["a"],
      slides: [{ id: "s1", assetId: "a" }, { id: "s2" }, { id: "s3" }],
    } as CardContent;
    const said = reason(await propose(MANANA, { of: card({ network: "instagram", content }) }));
    expect(said).toContain("los slides 2, 3");
  });

  it("donde la imagen es opcional, pregunta; con sinImagen, sale solo con texto", async () => {
    const of = card({ content: { ...TEXTO, imagePrompt: "Un taller" } as CardContent });
    expect(reason(await propose(MANANA, { of }))).toContain("sinImagen");
    expect(ready(await propose({ ...MANANA, sinImagen: true }, { of })).data.textOnly).toBe(true);
  });

  it("mover una que ya salía solo con texto no vuelve a preguntar por la imagen", async () => {
    const of = card({
      status: "scheduled",
      scheduledAt: JUEVES_19,
      content: { ...TEXTO, imagePrompt: "Un taller" } as CardContent,
    });
    expect(ready(await propose({ hora: "09:00" }, { of })).data.textOnly).toBe(true);
  });

  it("en Instagram, sinImagen no alcanza", async () => {
    const of = card({ network: "instagram", content: VISUAL });
    expect(reason(await propose({ ...MANANA, sinImagen: true }, { of }))).toContain(
      "no publica sin imagen",
    );
  });

  it("la cuenta: ninguna, varias, o la que nombró", async () => {
    expect(reason(await propose(MANANA, { accounts: [] }))).toContain("/configuracion/canales");
    const accounts = [account("linkedin"), account("linkedin", "Café La Ceiba")];
    expect(reason(await propose(MANANA, { accounts }))).toContain("«Café La Ceiba»");
    const { data } = ready(await propose({ ...MANANA, cuenta: "ceiba" }, { accounts }));
    expect(data.socialAccountId).toBe("linkedin-Café La Ceiba");
    // La red no es el nombre de una cuenta: con una sola, sigue; con varias, pregunta.
    expect((await propose({ ...MANANA, cuenta: "linkedin" })).kind).toBe("ready");
    expect(reason(await propose({ ...MANANA, cuenta: "LinkedIn" }, { accounts }))).toContain(
      "varias cuentas",
    );
    const caida = [account("linkedin", "Taller Nube", { status: "error" })];
    expect(reason(await propose(MANANA, { accounts: caida }))).toContain("no tiene ninguna cuenta");
  });

  it.each([
    ["published", "ya se publicó"],
    ["failed", "Reintentar"],
    ["canceled", "descartada"],
  ] as const)("una %s no se programa", async (status, said) => {
    expect(reason(await propose(MANANA, { of: card({ status }) }))).toContain(said);
  });
});

describe("programar_borrador: al confirmar se revisa otra vez", () => {
  const data = { textOnly: false, sameTime: ["otra"] } as ScheduleData;
  const lista = card({ network: "instagram", content: { ...VISUAL, assetIds: ["a"] } });

  it("igual que en la tarjeta, sigue", () => {
    expect(staleReason(lista, data, [card({ id: "otra" })])).toBeNull();
  });

  it("no programa si se genera, si perdió su imagen o si hay un choque nuevo", () => {
    const generando = { ...lista, imageJob: { status: "generating" } } as PublicationCardDto;
    expect(staleReason(generando, data, [])).toContain("todavía se está generando");
    expect(staleReason({ ...lista, content: VISUAL }, data, [])).toContain("le falta su imagen");
    expect(staleReason(card(), data, [])).toContain("le falta su imagen");
    expect(staleReason(lista, data, [card({ id: "nueva" })])).toContain("esa misma hora");
  });
});

it("el inicio del texto se corta en una palabra", () => {
  const largo = { ...TEXTO, body: "Dejé de dar descuentos en mi taller" } as CardContent;
  expect(excerptOf(largo, 30)).toBe("Dejé de dar descuentos en mi…");
  expect(excerptOf(largo)).toBe("Dejé de dar descuentos en mi taller");
});

describe("de qué publicación habla", () => {
  const otra = card({ id: "b2c3d4e5-2222-4a00-8000-000000000002" });
  const programada = card({ status: "scheduled", scheduledAt: JUEVES_19 });

  it("sin id, el único borrador del chat; con varios, los lista", () => {
    expect(pickCard([card()], undefined)).toMatchObject({ id: card().id });
    const varios = pickCard([card(), otra], undefined);
    expect(varios).toMatchObject({ kind: "invalid" });
    expect((varios as { reason: string }).reason).toMatch(/a1b2c3d4.*b2c3d4e5/);
  });

  it("una programada solo cuenta para quien la puede mover", () => {
    expect(pickCard([programada], undefined)).toMatchObject({ kind: "invalid" });
    expect(pickCard([programada], undefined, true)).toMatchObject({ status: "scheduled" });
    // Con un borrador y una programada, «muévela» no dice cuál.
    expect(pickCard([otra, programada], undefined, true)).toMatchObject({
      reason: expect.stringContaining("a1b2c3d4 (LinkedIn, programada") as string,
    });
    // Muchas programadas no sacan al borrador de la lista.
    const muchas = Array.from({ length: 9 }, () => programada);
    expect(pickCard([otra, ...muchas], undefined, true)).toMatchObject({
      reason: expect.stringContaining("b2c3d4e5") as string,
    });
  });

  it("un texto que no es un id no elige nada, aunque haya una sola", () => {
    expect(pickCard([card()], "el de LinkedIn")).toMatchObject({ kind: "invalid" });
    expect(pickCard([], "[a1b2c3d4]")).toMatchObject({ kind: "invalid" });
    expect(pickCard([card()], "[a1b2c3d4]")).toMatchObject({ id: card().id });
  });
});
