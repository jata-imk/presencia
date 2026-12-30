import type { ChatSummary, PublicationCardDto } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { card } from "../../stories/fixtures/cards.js";
import {
  chatIdsOf,
  defaultOpenKey,
  folderOfDraft,
  groupDrafts,
  networksOf,
  ORPHANS_KEY,
  stableOrder,
  type ChatLookup,
} from "./draft-groups.js";
import { filterDrafts } from "./filters.js";

const chat = (id: string, over: Partial<ChatSummary> = {}): ChatSummary => ({
  id,
  title: `Chat ${id}`,
  folderId: null,
  archivedAt: null,
  pinnedAt: null,
  responseStyle: null,
  lastMessageAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  channels: [],
  shared: false,
  ...over,
});

/** `null` = eliminado; un id que no está en la tabla = todavía no se sabe. */
const lookup =
  (tabla: Record<string, ChatSummary | null>): ChatLookup =>
  (id) =>
    tabla[id];

const draft = (id: string, chatId: string | null, over: Partial<PublicationCardDto> = {}) =>
  card(id, { chatId, ...over });

/** Como al entrar al Calendario: sin un orden anterior que conservar. */
const agrupa = (drafts: PublicationCardDto[], chatOf: ChatLookup) =>
  groupDrafts(drafts, chatOf, stableOrder([], chatIdsOf(drafts)));

const forma = (groups: ReturnType<typeof groupDrafts>) =>
  groups.map((g) => [g.key, g.kind, g.cards.map((c) => c.id)]);

describe("groupDrafts", () => {
  it("agrupa por chat en orden de aparición, aunque vengan intercalados", () => {
    const drafts = [draft("1", "b"), draft("2", "a"), draft("3", "b")];
    expect(forma(agrupa(drafts, lookup({ a: chat("a"), b: chat("b") })))).toEqual([
      ["b", "chat", ["1", "3"]],
      ["a", "chat", ["2"]],
    ]);
  });

  it("junta los huérfanos en un grupo al final, sin chat o con el chat eliminado", () => {
    const drafts = [draft("1", null), draft("2", "borrado"), draft("3", "a")];
    expect(forma(agrupa(drafts, lookup({ a: chat("a"), borrado: null })))).toEqual([
      ["a", "chat", ["3"]],
      [ORPHANS_KEY, "orphans", ["1", "2"]],
    ]);
  });

  it("un chat que aún no carga conserva su grupo y su lugar", () => {
    const drafts = [draft("1", "x"), draft("2", "a")];
    expect(forma(agrupa(drafts, lookup({ a: chat("a") })))).toEqual([
      ["x", "loading", ["1"]],
      ["a", "chat", ["2"]],
    ]);
  });

  it("sin borradores no hay grupos", () => {
    expect(agrupa([], lookup({}))).toEqual([]);
  });
});

describe("stableOrder", () => {
  it("al entrar, el de los borradores", () => {
    expect(stableOrder([], ["b", "a"])).toEqual(["b", "a"]);
  });

  it("un borrador nuevo en una conversación que ya estaba no la mueve", () => {
    const antes = ["a", "b", "c"];
    // La misma referencia: guardarlo en estado durante el render no cicla.
    expect(stableOrder(antes, ["c", "a", "b"])).toBe(antes);
  });

  it("una conversación nueva entra arriba y las demás conservan su lugar", () => {
    expect(stableOrder(["a", "b"], ["n", "b", "a"])).toEqual(["n", "a", "b"]);
  });

  it("la que se queda sin borradores sale, y si vuelve entra como nueva", () => {
    const sinB = stableOrder(["a", "b", "c"], ["a", "c"]);
    expect(sinB).toEqual(["a", "c"]);
    expect(stableOrder(sinB, ["b", "a", "c"])).toEqual(["b", "a", "c"]);
  });
});

describe("networksOf", () => {
  it("no repite redes", () => {
    const cards = [
      draft("1", "a", { network: "linkedin" }),
      draft("2", "a", { network: "instagram" }),
      draft("3", "a", { network: "linkedin" }),
    ];
    expect(networksOf(cards)).toEqual(["linkedin", "instagram"]);
  });
});

describe("defaultOpenKey", () => {
  const groups = agrupa([draft("1", "a"), draft("2", "b")], lookup({ a: chat("a"), b: chat("b") }));

  it("abre el primero si no había ninguno", () => {
    expect(defaultOpenKey(groups, null)).toBe("a");
  });

  it("no cierra el que estaba abierto porque llegue otro más reciente", () => {
    expect(defaultOpenKey(groups, "b")).toBe("b");
  });

  it("si el abierto ya no está (se programó todo, o un filtro), pasa al primero", () => {
    expect(defaultOpenKey(groups, "z")).toBe("a");
    expect(defaultOpenKey([], "z")).toBeNull();
  });
});

describe("filterDrafts · carpeta", () => {
  const chatOf = lookup({
    dentro: chat("dentro", { folderId: "f1" }),
    archivado: chat("archivado", { folderId: "f1", archivedAt: "2026-12-02T10:00:00.000Z" }),
    otra: chat("otra", { folderId: "f2" }),
    suelto: chat("suelto"),
    borrado: null,
  });
  const drafts = [
    draft("1", "dentro"),
    draft("2", "archivado"),
    draft("3", "otra"),
    draft("4", "suelto"),
    draft("5", "borrado"),
    draft("6", null),
    draft("7", "cargando"),
  ];
  const ids = (filters: Parameters<typeof filterDrafts>[1]) =>
    filterDrafts(drafts, filters, (c) => folderOfDraft(c, chatOf)).map((c) => c.id);

  it("deja los de la carpeta y los que aún no se sabe; los huérfanos no coinciden", () => {
    expect(ids({ folderId: "f1" })).toEqual(["1", "2", "7"]);
  });

  it("sin filtro de carpeta pasan todos", () => {
    expect(ids({})).toHaveLength(drafts.length);
  });

  it("se combina con el de red", () => {
    expect(ids({ folderId: "f1", network: ["linkedin"] })).toEqual([]);
  });
});
