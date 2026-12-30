import { readFileSync } from "node:fs";
import { APP_PATHS, internalPath } from "@presencia/shared";
import { describe, expect, it } from "vitest";

// Las rutas de App.tsx que el asistente no enlaza: las de entrar, la pública de un
// chat compartido, y las que no tienen nada que ver todavía («Próximamente»).
const NOT_LINKED = [
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/recuperar",
  "/onboarding",
  "/compartido/:token",
  "/configuracion/plantillas",
  "/configuracion/facturacion",
];

const CHAT = "/chats/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";

describe("los enlaces internos (F12.9 PR3)", () => {
  it("la lista de shared es la de App.tsx", () => {
    const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
    const routes = [...app.matchAll(/path: "([^"]+)"/g)].map((match) => match[1]!);
    const linked = [...new Set(routes)].filter((path) => !NOT_LINKED.includes(path));
    expect([...APP_PATHS].sort()).toEqual(linked.sort());
  });

  it("conserva los parámetros de una ruta que existe", () => {
    for (const href of [CHAT, "/calendario?d=2026-12-28", "/analiticas?periodo=30&red=x", "/ritmo"])
      expect(internalPath(href)).toBe(href);
    expect(internalPath("/ritmo/")).toBe("/ritmo");
  });

  it("lo que no es una pantalla de la app no pasa", () => {
    for (const href of [
      undefined,
      "",
      "#nota",
      "ritmo",
      "/configuracion/equipo",
      "/configuracion/facturacion",
      "/chats/no-es-un-id",
      "//malo.test/ritmo",
      "/\\malo.test",
      "https://malo.test/ritmo",
      "javascript:alert(1)",
    ])
      expect(internalPath(href), String(href)).toBeNull();
  });
});
