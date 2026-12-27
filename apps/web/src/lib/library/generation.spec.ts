import type { LibraryGenerationDto } from "@presencia/shared";
import { describe, expect, it } from "vitest";
import { afterLoad, nextGenerationState, stageOf, type GenerationSnapshot } from "./generation.js";

// Qué lote aplica el navegador (F12 PR10b). La regla viene del hallazgo 5 de
// la review de 10a: una suelta dada por muerta puede terminar después y
// avisar `done`; ese aviso no puede pisar el lote que el modal está mirando.

const gen = (batchId: string, over: Partial<LibraryGenerationDto> = {}): LibraryGenerationDto => ({
  id: `row-${batchId}`,
  batchId,
  status: "generating",
  origin: "library",
  chatId: null,
  requestId: null,
  description: "Una taza de café",
  aspectRatio: "4:5",
  style: "foto",
  generator: "openai:gpt-image-2.6-sunburst",
  drawnBy: null,
  insteadOf: null,
  assetId: null,
  createdAt: "2026-11-30T12:00:00.000Z",
  settledAt: null,
  chosenAt: null,
  ...over,
});

const EMPTY: GenerationSnapshot = { current: null, lastDone: null, doneSeq: 0 };
const following = (dto: LibraryGenerationDto): GenerationSnapshot => ({ ...EMPTY, current: dto });

describe("nextGenerationState", () => {
  it("el lote que seguimos avanza y su llegada se cuenta una vez", () => {
    const done = gen("a", { status: "done", assetId: "img-1" });
    const next = nextGenerationState(following(gen("a")), done);
    expect(next).toEqual({
      current: done,
      lastDone: { batchId: "a", assetId: "img-1", followed: true, drawnBy: null, insteadOf: null },
      doneSeq: 1,
    });
    // El mismo aviso otra vez (POST y stream) no cuenta dos llegadas.
    expect(nextGenerationState(next!, done)).toBeNull();
  });

  it("falló o rechazada cambian el lote sin contar llegada", () => {
    const failed = gen("a", { status: "failed" });
    expect(nextGenerationState(following(gen("a")), failed)).toEqual({
      ...following(failed),
    });
  });

  it("adopta el lote que empezó otra pestaña si no seguimos uno vivo", () => {
    const other = gen("b");
    expect(nextGenerationState(EMPTY, other)?.current).toBe(other);
    const settled = following(gen("a", { status: "done", assetId: "img-1" }));
    expect(nextGenerationState(settled, other)?.current).toBe(other);
  });

  it("uno liquidado no vuelve a generando (el POST que llega tarde)", () => {
    const done = following(gen("a", { status: "done", assetId: "img" }));
    expect(nextGenerationState(done, gen("a"))).toBeNull();
    expect(afterLoad(done, gen("a"))).toBeNull();
  });

  it("no cambia de lote si el que seguimos sigue generando", () => {
    expect(nextGenerationState(following(gen("a")), gen("b"))).toBeNull();
  });

  it("un done viejo de otro lote refresca la cuadrícula sin tocar el nuestro", () => {
    const ours = gen("nuevo");
    const next = nextGenerationState(
      following(ours),
      gen("viejo", { status: "done", assetId: "img-viejo" }),
    );
    expect(next?.current).toBe(ours);
    expect(next?.lastDone).toEqual({
      batchId: "viejo",
      assetId: "img-viejo",
      followed: false,
      drawnBy: null,
      insteadOf: null,
    });
    expect(next?.doneSeq).toBe(1);
  });

  it("un fallo de otro lote se ignora", () => {
    expect(nextGenerationState(following(gen("a")), gen("b", { status: "failed" }))).toBeNull();
  });

  // F12 PR11: el chat también avisa por `image-batch`. Su candado es por
  // propuesta, así que Biblioteca nunca lo sigue: ni la celda ni el modal.
  const delChat = (batchId: string, over: Partial<LibraryGenerationDto> = {}) =>
    gen(batchId, { origin: "chat", chatId: "chat-1", requestId: `prop-${batchId}`, ...over });

  it("una del chat que empieza no se adopta, aunque no sigamos ninguna", () => {
    expect(nextGenerationState(EMPTY, delChat("c"))).toBeNull();
    const settled = following(gen("a", { status: "done", assetId: "img-1" }));
    expect(nextGenerationState(settled, delChat("c"))).toBeNull();
  });

  it("una del chat que termina refresca la cuadrícula sin tocar la que seguimos", () => {
    const ours = following(gen("a"));
    expect(nextGenerationState(ours, delChat("c", { status: "done", assetId: "img-9" }))).toEqual({
      current: ours.current,
      lastDone: { batchId: "c", assetId: "img-9", followed: false, drawnBy: null, insteadOf: null },
      doneSeq: 1,
    });
    expect(nextGenerationState(ours, delChat("c", { status: "failed" }))).toBeNull();
  });

  it("el mismo done dos veces (de cualquier lote ajeno) cuenta una sola llegada", () => {
    const once = nextGenerationState(EMPTY, delChat("c", { status: "done", assetId: "img-9" }));
    expect(once?.doneSeq).toBe(1);
    expect(
      nextGenerationState(once!, delChat("c", { status: "done", assetId: "img-9" })),
    ).toBeNull();
    const lib = nextGenerationState(EMPTY, gen("b", { status: "done", assetId: "img-2" }));
    expect(nextGenerationState(lib!, gen("b", { status: "done", assetId: "img-2" }))).toBeNull();
  });
});

describe("afterLoad", () => {
  it("sigue la que va en vuelo", () => {
    const inFlight = gen("a");
    expect(afterLoad(EMPTY, inFlight)?.current).toBe(inFlight);
    expect(afterLoad(following(inFlight), inFlight)).toBeNull();
  });

  it("ninguna en vuelo mientras seguíamos una: se suelta y la cuadrícula vuelve a pedir", () => {
    expect(afterLoad(following(gen("a")), null)).toEqual({
      current: null,
      lastDone: { batchId: "a", assetId: null, followed: false, drawnBy: null, insteadOf: null },
      doneSeq: 1,
    });
  });

  it("otra en vuelo mientras seguíamos una: se sigue la nueva y la vieja cuenta como llegada", () => {
    const next = afterLoad(following(gen("a")), gen("b"));
    expect(next?.current?.batchId).toBe("b");
    expect(next?.lastDone?.batchId).toBe("a");
    expect(next?.doneSeq).toBe(1);
  });

  it("una ya liquidada se queda como está", () => {
    expect(afterLoad(following(gen("a", { status: "done" })), null)).toBeNull();
    expect(afterLoad(EMPTY, null)).toBeNull();
  });
});

describe("stageOf", () => {
  it("solo pinta el lote que el modal mostró", () => {
    expect(stageOf(null, null)).toBe("idle");
    expect(stageOf(gen("a"), null)).toBe("idle");
    expect(stageOf(gen("a"), "b")).toBe("idle");
    expect(stageOf(gen("a"), "a")).toBe("generating");
    expect(stageOf(gen("a", { status: "blocked" }), "a")).toBe("blocked");
    // F12 PR11: eliminada no tiene imagen que mostrar: el formulario.
    expect(stageOf(gen("a", { status: "deleted" }), "a")).toBe("idle");
  });
});
