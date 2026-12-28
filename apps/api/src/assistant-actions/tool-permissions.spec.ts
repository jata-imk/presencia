import { describe, expect, it } from "vitest";
import {
  APP_ACTION_NAMES,
  defaultPermission,
  joinActionTitle,
  splitActionTitle,
  updateToolPermissionsBodySchema,
} from "@presencia/shared";

const valid = (permissions: unknown) =>
  updateToolPermissionsBodySchema.safeParse({ permissions }).success;

describe("updateToolPermissionsBodySchema", () => {
  it("acepta solo los que cambian", () => {
    expect(valid({ archivar_chat: "never" })).toBe(true);
    expect(valid({ fijar_chat: "always", mover_chat: "ask" })).toBe(true);
  });

  it("rechaza una acción o un modo que no existen", () => {
    expect(valid({ borrar_chat: "always" })).toBe(false);
    expect(valid({ archivar_chat: "a veces" })).toBe(false);
    expect(valid(undefined)).toBe(false);
  });
});

it("de fábrica pregunta todo menos lo de las imágenes de un borrador", () => {
  expect(APP_ACTION_NAMES.filter((name) => defaultPermission(name) !== "ask")).toEqual([
    "generar_imagenes",
    "poner_imagen",
  ]);
});

describe("los avisos de una tarjeta", () => {
  const full = joinActionTitle({ title: "Programar", detail: "«Hola»", warnings: ["Uno", "Dos"] });

  it("se separan de lo que dice la publicación", () => {
    expect(splitActionTitle(full, "programar_borrador")).toEqual({
      title: "Programar",
      detail: "«Hola»",
      warnings: ["Uno", "Dos"],
    });
  });

  it("en otra acción son texto: ahí puede haberlos escrito el modelo", () => {
    expect(splitActionTitle(full, "abrir_chat").warnings).toEqual([]);
  });
});
