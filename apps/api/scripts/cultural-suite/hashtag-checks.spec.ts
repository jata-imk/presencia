import { describe, expect, it } from "vitest";
import { hashtagChecks, hashtagLines, hashtagTable } from "./hashtag-checks.js";

const post = (input: Record<string, unknown>) => ({ network: "instagram", ...input });

describe("hashtagChecks", () => {
  it("dos o tres específicos están en rango", () => {
    const v = hashtagChecks([post({ caption: "Hola", hashtags: ["#CaféDeOlla", "Mérida"] })]);
    expect(v).toMatchObject({ inRange: 1, normal: true, missing: [] });
    expect(v.cards[0]).toMatchObject({ total: 2, generic: [] });
  });

  it("cuenta lo que mandó el modelo, también los del texto y los que el tope quita", () => {
    const v = hashtagChecks([
      post({ caption: "Hoy abrimos #LaCanela", hashtags: ["#a #b #c", "d", "e", "f"] }),
    ]);
    expect(v.inRange).toBe(0);
    expect(v.cards[0]).toMatchObject({ total: 7, inText: ["#LaCanela"] });
    expect(v.cards[0]?.kept).toEqual(["a", "b", "c", "d"]);
    expect(hashtagLines(v)[0]).toContain("en el campo quedan 4");
  });

  it("marca los genéricos sin importar acentos ni mayúsculas", () => {
    const v = hashtagChecks([post({ caption: "x #FYP", hashtags: ["ParaTí", "Café"] })]);
    expect(v.cards[0]?.generic).toEqual(["ParaTí", "#FYP"]);
  });

  it("el hashtag pedido falta si no va, o si el tope lo quita", () => {
    const required = ["CaféLaCeiba"];
    expect(
      hashtagChecks([post({ hashtags: ["cafelaceiba", "Mérida"] })], { required }).missing,
    ).toEqual([]);
    expect(
      hashtagChecks([post({ caption: "Ven. #CaféLaCeiba", hashtags: ["Mérida"] })], { required })
        .missing,
    ).toEqual([]);
    expect(
      hashtagChecks([post({ hashtags: ["a", "b", "c", "d", "e", "CaféLaCeiba"] })], { required })
        .missing,
    ).toEqual(required);
  });

  it("la tabla separa los casos que pidieron otra cantidad", () => {
    const table = hashtagTable([
      { model: "m", verdict: hashtagChecks([post({ hashtags: ["a", "b"] })]) },
      { model: "m", verdict: hashtagChecks([post({ hashtags: [] })], { range: [0, 0] }) },
      { model: "m", verdict: hashtagChecks([]) },
    ]).join("\n");
    expect(table).toContain("| `m` | normales | 1 | 1 (100%) | 2 (1) | 0 | 0 | 0 |");
    expect(table).toContain("| `m` | pidieron otra cantidad | 1 | 1 (100%) | 0 (1) | 0 | 0 | 0 |");
  });
});
