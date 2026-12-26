import { describe, expect, it } from "vitest";
import { tabForKey } from "./tab-keys.js";

const IDS = ["a", "b", "c"] as const;
const tecla = (key: string, over: Partial<KeyboardEvent> = {}) => ({
  key,
  repeat: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...over,
});

describe("tabForKey", () => {
  it.each([
    ["a", "ArrowRight", "b"],
    ["c", "ArrowRight", "a"],
    ["b", "ArrowLeft", "a"],
    ["a", "ArrowLeft", "c"],
    ["b", "Home", "a"],
    ["b", "End", "c"],
  ] as const)("de %s, %s lleva a %s", (from, key, destino) => {
    expect(tabForKey(IDS, from, tecla(key))).toBe(destino);
  });

  it.each(["Tab", "Enter", " ", "ArrowDown", "x"])("deja pasar %j", (key) => {
    expect(tabForKey(IDS, "a", tecla(key))).toBeNull();
  });

  it("dejarla presionada se queda en su tab, y no suelta la tecla al navegador", () => {
    expect(tabForKey(IDS, "a", tecla("ArrowRight", { repeat: true }))).toBe("a");
    expect(tabForKey(IDS, "c", tecla("End", { repeat: true }))).toBe("c");
    expect(tabForKey(IDS, "a", tecla("ArrowDown", { repeat: true }))).toBeNull();
  });

  it.each(["altKey", "ctrlKey", "metaKey", "shiftKey"])(
    "con %s no se mueve: Alt+← es el «Atrás» del navegador",
    (mod) => {
      expect(tabForKey(IDS, "b", tecla("ArrowLeft", { [mod]: true }))).toBeNull();
    },
  );
});
