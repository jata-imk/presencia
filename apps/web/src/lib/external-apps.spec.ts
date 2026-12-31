import { existsSync } from "node:fs";
import {
  EXCLUDED_EXTERNAL_APPS,
  EXTERNAL_APPS,
  FEATURED_EXTERNAL_APPS,
  confirmAppConnectionSchema,
  externalAppLogo,
  searchExternalApps,
  startAppConnectionSchema,
} from "@presencia/shared";
import { describe, expect, it } from "vitest";

const names = (query: string) => searchExternalApps(query).map((app) => app.name);

describe("el catálogo de apps externas (F12.9 PR8)", () => {
  it("cada app tiene su logo en el repo", () => {
    const missing = EXTERNAL_APPS.filter(
      ({ slug }) => !existsSync(new URL(`../../public${externalAppLogo(slug)}`, import.meta.url)),
    );
    expect(missing).toEqual([]);
    expect(FEATURED_EXTERNAL_APPS.every(Boolean)).toBe(true);
  });

  it("una red social, una excluida o una inventada no se pueden pedir", () => {
    for (const app of [...EXCLUDED_EXTERNAL_APPS, "x", "constructor", ""])
      expect(startAppConnectionSchema.safeParse({ app }).success).toBe(false);
    expect(startAppConnectionSchema.safeParse({ app: "notion" }).success).toBe(true);
  });

  it("busca sin acentos, por nombre y por grupo", () => {
    expect(names("notion")[0]).toBe("Notion");
    expect(names("  GOOGLE dri")).toEqual(["Google Drive"]);
    expect(names("diseño")).toContain("Canva");
    expect(names("diseno")).toContain("Canva");
    expect(names("instagram")).toEqual([]);
    expect(names(" ")).toEqual([]);
  });

  it("las de Google llevan el aviso de la casilla, también Gmail", () => {
    const google = EXTERNAL_APPS.filter((app) => app.google).map((app) => app.slug);
    expect(google).toEqual(expect.arrayContaining(["gmail", "googledrive", "google_analytics"]));
  });

  it("al volver se manda el código o la conexión, nunca los dos ni otra cosa", () => {
    const ok = (body: unknown) => confirmAppConnectionSchema.safeParse(body).success;
    const connectionId = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";
    expect(ok({ sessionUri: "abc" })).toBe(true);
    expect(ok({ connectionId })).toBe(true);
    expect(ok({ connectionId, sessionUri: "abc" })).toBe(false);
    expect(ok({ sessionUri: "abc", userId: connectionId })).toBe(false);
    expect(ok({})).toBe(false);
  });
});
