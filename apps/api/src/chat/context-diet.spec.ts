import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";
import type { CardContent, SocialNetwork } from "@presencia/shared";
import {
  cardIdsIn,
  compressToolOutputsForModel,
  trimMemoryOutputsForModel,
  withLiveCards,
} from "./context-diet.js";

function textPart(text: string) {
  return { type: "text" as const, text };
}

function stepStartPart() {
  return { type: "step-start" as const };
}

function visualContent(caption: string): CardContent {
  return { archetype: "visual_first", caption, hashtags: [], assetIds: [] };
}

function cardToolPart(
  cardId: string,
  network: SocialNetwork,
  content: CardContent,
  extra: Record<string, unknown> = {},
) {
  return {
    type: "tool-crear_borrador_visual" as const,
    toolCallId: `call-${cardId}`,
    state: "output-available" as const,
    input: { network, caption: "irrelevante" },
    output: { cardId, network, status: "draft", content, ...extra },
  };
}

function assistantMessage(id: string, parts: unknown[]): UIMessage {
  return { id, role: "assistant", parts: parts as UIMessage["parts"] };
}

function userMessage(id: string, text: string): UIMessage {
  return { id, role: "user", parts: [textPart(text)] as UIMessage["parts"] };
}

describe("compressToolOutputsForModel", () => {
  it("deja las últimas 2 tool outputs íntegras y comprime las 3 más viejas", () => {
    const history: UIMessage[] = [
      userMessage("u1", "hazme un post 1"),
      assistantMessage("a1", [
        stepStartPart(),
        cardToolPart(
          "card-1",
          "instagram",
          visualContent("Caption uno bien largo para probar el truncado"),
        ),
      ]),
      userMessage("u2", "hazme un post 2"),
      assistantMessage("a2", [cardToolPart("card-2", "instagram", visualContent("Caption dos"))]),
      userMessage("u3", "hazme un post 3"),
      assistantMessage("a3", [cardToolPart("card-3", "instagram", visualContent("Caption tres"))]),
      userMessage("u4", "hazme un post 4"),
      assistantMessage("a4", [
        cardToolPart("card-4", "instagram", visualContent("Caption cuatro")),
      ]),
      userMessage("u5", "hazme un post 5"),
      assistantMessage("a5", [cardToolPart("card-5", "instagram", visualContent("Caption cinco"))]),
    ];

    const compressed = compressToolOutputsForModel(history, 2);

    const outputs = compressed
      .flatMap((m) => m.parts)
      .filter((p) => typeof p === "object" && p !== null && "output" in p)
      .map((p) => (p as unknown as { output: Record<string, unknown> }).output);

    // Las 3 primeras (card-1..3) comprimidas: sin `content`, con `resumen`.
    expect(outputs[0]).not.toHaveProperty("content");
    expect(outputs[0]).toMatchObject({ cardId: "card-1", network: "instagram", status: "draft" });
    expect(typeof (outputs[0] as { resumen: string }).resumen).toBe("string");
    expect(outputs[1]).not.toHaveProperty("content");
    expect(outputs[2]).not.toHaveProperty("content");

    // Las últimas 2 (card-4, card-5) intactas, con `content` completo.
    expect(outputs[3]).toMatchObject({
      cardId: "card-4",
      content: visualContent("Caption cuatro"),
    });
    expect(outputs[4]).toMatchObject({ cardId: "card-5", content: visualContent("Caption cinco") });
  });

  it("el resumen trunca captions largos y no explota con captions cortos", () => {
    const longCaption = "x".repeat(200);
    const history: UIMessage[] = [
      assistantMessage("a1", [cardToolPart("card-1", "instagram", visualContent(longCaption))]),
      assistantMessage("a2", [cardToolPart("card-2", "instagram", visualContent("corto"))]),
      assistantMessage("a3", [cardToolPart("card-3", "instagram", visualContent("otro"))]),
    ];

    const compressed = compressToolOutputsForModel(history, 2);
    const firstOutput = (compressed[0]!.parts[0] as { output: { resumen: string } }).output;
    expect(firstOutput.resumen.length).toBeLessThan(longCaption.length);
    expect(firstOutput.resumen).toContain("…");
  });

  it("no parte un emoji a la mitad al truncar (par subrogado)", () => {
    // 79 'a' + 3 emojis, sin espacios: el corte UTF-16 ingenuo (slice(0,80))
    // caería justo a la mitad del primer emoji, dejando un subrogado suelto.
    const caption = `${"a".repeat(79)}😀😀😀`;
    const history: UIMessage[] = [
      assistantMessage("a1", [cardToolPart("card-1", "instagram", visualContent(caption))]),
      assistantMessage("a2", [cardToolPart("card-2", "instagram", visualContent("dos"))]),
      assistantMessage("a3", [cardToolPart("card-3", "instagram", visualContent("tres"))]),
      assistantMessage("a4", [cardToolPart("card-4", "instagram", visualContent("cuatro"))]),
    ];

    const compressed = compressToolOutputsForModel(history, 3);
    const firstOutput = (compressed[0]!.parts[0] as { output: { resumen: string } }).output;

    const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
    expect(firstOutput.resumen).not.toMatch(loneSurrogate);
  });

  it("no toca texto ni step-start", () => {
    const history: UIMessage[] = [
      userMessage("u1", "hola"),
      assistantMessage("a1", [
        textPart("aquí va tu post"),
        stepStartPart(),
        cardToolPart("card-1", "instagram", visualContent("uno")),
        cardToolPart("card-2", "instagram", visualContent("dos")),
        cardToolPart("card-3", "instagram", visualContent("tres")),
      ]),
    ];

    const compressed = compressToolOutputsForModel(history, 2);
    const parts = compressed[1]!.parts;
    expect(parts[0]).toEqual(textPart("aquí va tu post"));
    expect(parts[1]).toEqual(stepStartPart());
  });

  it("deja intactas las tool parts legacy sin `content` (pre F3 PR3)", () => {
    const legacyPart = {
      type: "tool-crear_borrador_visual" as const,
      toolCallId: "call-legacy",
      state: "output-available" as const,
      input: { network: "instagram", caption: "x" },
      output: { cardId: "card-legacy", network: "instagram", status: "draft" }, // sin content
    };
    const history: UIMessage[] = [
      assistantMessage("a1", [legacyPart]),
      assistantMessage("a2", [cardToolPart("card-2", "instagram", visualContent("dos"))]),
      assistantMessage("a3", [cardToolPart("card-3", "instagram", visualContent("tres"))]),
      assistantMessage("a4", [cardToolPart("card-4", "instagram", visualContent("cuatro"))]),
    ];

    const compressed = compressToolOutputsForModel(history, 2);
    expect(compressed[0]!.parts[0]).toEqual(legacyPart);
  });

  it("historial sin tool parts (o con menos que keepFull) sale idéntico por referencia", () => {
    const history: UIMessage[] = [
      userMessage("u1", "hola"),
      assistantMessage("a1", [textPart("solo texto, sin cards")]),
    ];
    expect(compressToolOutputsForModel(history, 2)).toBe(history);

    const shortHistory: UIMessage[] = [
      assistantMessage("a1", [cardToolPart("card-1", "instagram", visualContent("única"))]),
    ];
    expect(compressToolOutputsForModel(shortHistory, 2)).toBe(shortHistory);
  });

  it("el default es 3 (no 2) sin pasar keepFull explícito", () => {
    const history: UIMessage[] = [
      assistantMessage("a1", [cardToolPart("card-1", "instagram", visualContent("uno"))]),
      assistantMessage("a2", [cardToolPart("card-2", "instagram", visualContent("dos"))]),
      assistantMessage("a3", [cardToolPart("card-3", "instagram", visualContent("tres"))]),
      assistantMessage("a4", [cardToolPart("card-4", "instagram", visualContent("cuatro"))]),
    ];

    const compressed = compressToolOutputsForModel(history);
    const outputs = compressed
      .flatMap((m) => m.parts)
      .filter((p) => typeof p === "object" && p !== null && "output" in p)
      .map((p) => (p as unknown as { output: Record<string, unknown> }).output);

    expect(outputs[0]).not.toHaveProperty("content"); // card-1: única comprimida
    expect(outputs[1]).toHaveProperty("content"); // card-2..4: últimas 3, íntegras
    expect(outputs[2]).toHaveProperty("content");
    expect(outputs[3]).toHaveProperty("content");
  });
});

describe("withLiveCards (F10.5)", () => {
  const history = [
    userMessage("u1", "hazme uno"),
    assistantMessage("a1", [
      stepStartPart(),
      cardToolPart("c1", "instagram", visualContent("al nacer")),
    ]),
  ];

  it("encuentra las cards del historial", () => {
    expect(cardIdsIn(history)).toEqual(["c1"]);
  });

  it("sustituye contenido y estado por los vivos sin mutar el historial", () => {
    const live = new Map([
      ["c1", { content: visualContent("editada a mano"), status: "scheduled" as const }],
    ]);
    const result = withLiveCards(history, live);
    const output = (result[1]!.parts[1] as { output: { content: CardContent; status: string } })
      .output;
    expect(output.content).toMatchObject({ caption: "editada a mano" });
    expect(output.status).toBe("scheduled");
    const original = (history[1]!.parts[1] as { output: { content: CardContent } }).output;
    expect(original.content).toMatchObject({ caption: "al nacer" });
  });

  it("no repite los avisos del turno que la creó (la referencia, los hashtags)", () => {
    const part = cardToolPart("c1", "instagram", visualContent("al nacer"));
    Object.assign((part as { output: object }).output, {
      sinReferencia: "no-encontrada",
      hashtagsQuitados: 5,
    });
    const result = withLiveCards(
      [assistantMessage("a1", [part])],
      new Map([["c1", { content: visualContent("viva"), status: "draft" as const }]]),
    );
    const { output } = result[0]!.parts[0] as { output: object };
    expect(output).not.toHaveProperty("sinReferencia");
    expect(output).not.toHaveProperty("hashtagsQuitados");
  });

  it("una card que ya no existe se queda como estaba", () => {
    expect(withLiveCards(history, new Map())).toBe(history);
    const result = withLiveCards(
      history,
      new Map([["otra", { content: visualContent("x"), status: "draft" as const }]]),
    );
    const output = (result[1]!.parts[1] as { output: { content: CardContent } }).output;
    expect(output.content).toMatchObject({ caption: "al nacer" });
  });

  it("el resumen de la dieta sale del contenido vivo", () => {
    const many = [
      assistantMessage("a0", [cardToolPart("c0", "instagram", visualContent("vieja al nacer"))]),
      ...["c2", "c3", "c4"].map((id) =>
        assistantMessage(`a-${id}`, [cardToolPart(id, "instagram", visualContent(id))]),
      ),
    ];
    const live = new Map([
      ["c0", { content: visualContent("vieja editada"), status: "draft" as const }],
    ]);
    const compressed = compressToolOutputsForModel(withLiveCards(many, live));
    const output = (compressed[0]!.parts[0] as { output: { resumen: string } }).output;
    expect(output.resumen).toContain("vieja editada");
  });
});

describe("trimMemoryOutputsForModel (F10.8)", () => {
  const largo = "Creator: ".concat("marquesitas ".repeat(100));
  const memoria = (fragmento: string) => ({
    type: "tool-buscar_en_memoria",
    toolCallId: "m1",
    state: "output-available",
    input: { consulta: "la promo" },
    output: { resultados: [{ fragmento, chat: "Promo 2x1", fecha: "2026-10-07T00:00:00.000Z" }] },
  });

  it("después de su turno, cada recuerdo viaja recortado y con la misma forma", () => {
    const history = [
      { id: "a", role: "assistant", parts: [memoria(largo), textPart("Quedamos en 2x1.")] },
    ] as unknown as UIMessage[];
    const [message] = trimMemoryOutputsForModel(history);
    const output = (
      message!.parts[0] as { output: { resultados: { fragmento: string; chat: string }[] } }
    ).output;
    expect(output.resultados[0]!.fragmento.length).toBeLessThanOrEqual(301);
    expect(output.resultados[0]!.chat).toBe("Promo 2x1");
    // Inmutable: el historial original (el que ve la UI) no cambia.
    expect(
      (history[0]!.parts[0] as { output: { resultados: { fragmento: string }[] } }).output
        .resultados[0]!.fragmento,
    ).toBe(largo);
  });

  it("un recuerdo corto o un mensaje sin memoria pasan igual", () => {
    const history = [
      { id: "a", role: "assistant", parts: [textPart("hola")] },
    ] as unknown as UIMessage[];
    expect(trimMemoryOutputsForModel(history)[0]).toBe(history[0]);
  });
});
