import { describe, expect, it } from "vitest";
import type {
  ReadLinkOutput,
  UpdateMemoryOutput,
  ViewAttachmentOutput,
  ViewFolderFileOutput,
  WebSearchOutput,
} from "@presencia/shared";
import {
  hasUnsettledAction,
  type AppActionToolPart,
  type AppReadToolPart,
  type CardToolPart,
  type ChatUIMessage,
  type MemoryUpdateToolPart,
  type ViewToolPart,
  type WebToolPart,
} from "./chat-types.js";
import {
  domainOfUrl,
  stepsExpandable,
  stepsHeader,
  turnSteps,
  type StepPart,
} from "./turn-steps.js";

// F10.10: los pasos de una respuesta (buscar, leer, crear borradores) en una
// sola lista, y el encabezado que la resume.

const search = (
  consulta: string,
  output?: Partial<WebSearchOutput>,
  state: WebToolPart["state"] = "output-available",
) =>
  ({
    type: "tool-buscar_en_web",
    toolCallId: `s-${consulta}`,
    state,
    input: { consulta },
    output: { searchId: "s", consulta, estado: "ok", resultados: [{}, {}, {}], ...output },
  }) as unknown as WebToolPart;

const read = (
  url: string,
  output?: Partial<ReadLinkOutput>,
  state: WebToolPart["state"] = "output-available",
) =>
  ({
    type: "tool-leer_enlace",
    toolCallId: `r-${url}`,
    state,
    input: { url },
    output: {
      readId: "r",
      url,
      urlFinal: url,
      titulo: "Nota",
      dominio: new URL(url).hostname.replace(/^www\./, ""),
      estado: "ok",
      truncado: false,
      soloDescripcion: false,
      ...output,
    },
  }) as unknown as WebToolPart;

const card = (state: CardToolPart["state"] = "output-available") =>
  ({
    type: "tool-crear_borrador_visual",
    toolCallId: "c1",
    state,
    input: { network: "instagram" },
    output: { cardId: "x", network: "instagram", status: "draft", content: {} },
  }) as unknown as CardToolPart;

describe("turnSteps + stepsHeader", () => {
  it("en vivo, el encabezado es el paso que corre", () => {
    const steps = turnSteps(
      [search("precio del café"), read("https://www.poresto.com/x", {}, "input-available")],
      true,
    );
    expect(steps.map((s) => s.text)).toEqual(["Busqué 'precio del café'", "Leyendo poresto.com…"]);
    expect(steps[0]!.meta).toBe("3 resultados");
    expect(stepsHeader(steps)).toEqual({ state: "live", label: "Leyendo poresto.com…" });
  });

  it("al terminar, resume lo que sí pasó en una sola frase, borradores incluidos", () => {
    const steps = turnSteps(
      [search("café"), read("https://a.mx/1"), read("https://b.mx/2"), card()],
      false,
    );
    expect(stepsHeader(steps)).toEqual({
      state: "done",
      label: "Busqué 1 vez, leí 2 páginas y creé 1 borrador",
    });
  });

  // Review del PR 14: el `crear_imagen` que no es bloque se ve como paso.
  it("una imagen en curso, con error, detenida o pedida de antes", () => {
    const imagen = (state: string, output?: unknown) =>
      ({ type: "tool-crear_imagen", toolCallId: "i1", state, input: {}, output }) as StepPart;
    expect(stepsHeader(turnSteps([imagen("input-available")], true))).toEqual({
      state: "live",
      label: "Preparando la imagen…",
    });
    expect(stepsHeader(turnSteps([imagen("input-available")], false))).toEqual({
      state: "stop",
      label: "Se detuvo la imagen",
    });
    expect(stepsHeader(turnSteps([imagen("output-error")], false))).toEqual({
      state: "fail",
      label: "No pude preparar la imagen",
    });
    const pedida = imagen("output-available", { proposalId: null, generaPropuesta: "p0" });
    expect(stepsHeader(turnSteps([pedida], false))).toEqual({
      state: "done",
      label: "Pedí la imagen que propuse antes",
    });
    // Detenidos una imagen y un borrador: manda el borrador (review de #247).
    expect(
      stepsHeader(turnSteps([imagen("input-available"), card("input-available")], false))?.label,
    ).toBe("Se detuvo la creación del borrador");
    expect(stepsHeader(turnSteps([search("café"), pedida], false))?.label).toBe(
      "Busqué 1 vez y pedí 1 imagen",
    );
  });

  it("solo borradores, como antes de F10.10", () => {
    expect(stepsHeader(turnSteps([card(), card()], false))?.label).toBe("Creé 2 borradores");
  });

  it("un enlace que no se pudo leer dice por qué, sin lista que abrir", () => {
    const steps = turnSteps(
      [read("https://www.instagram.com/reel/x", { estado: "requiere_sesion", titulo: null })],
      false,
    );
    expect(stepsHeader(steps)).toEqual({
      state: "fail",
      label: "No pude leer instagram.com: pide iniciar sesión",
    });
    expect(stepsExpandable(steps)).toBe(false);
  });

  it("fuera de las redes, el mismo estado es cuenta o pago", () => {
    const [s] = turnSteps(
      [read("https://www.elfinanciero.com.mx/x", { estado: "requiere_sesion" })],
      false,
    );
    expect(s!.text).toBe("No pude leer elfinanciero.com.mx: pide cuenta o pago");
  });

  it("el tope del mensaje se dice en el encabezado", () => {
    const steps = turnSteps(
      [
        read("https://a.mx"),
        read("https://b.mx"),
        read("https://c.mx"),
        read("https://www.milenio.com/x", { estado: "limite" }),
      ],
      false,
    );
    expect(steps.at(-1)).toMatchObject({
      state: "skip",
      text: "No abrí milenio.com: llegué al tope de 3 páginas",
    });
    expect(stepsHeader(steps)).toEqual({
      state: "limit",
      label: "Llegué al tope de 3 páginas en este mensaje",
    });
  });

  it("detenido a mitad de una lectura", () => {
    const steps = turnSteps(
      [search("café"), read("https://www.poresto.com/x", {}, "input-available")],
      false,
    );
    expect(steps.at(-1)).toMatchObject({ state: "stop", text: "Lectura detenida: poresto.com" });
    expect(stepsHeader(steps)).toEqual({
      state: "stop",
      label: "Detuviste la lectura de poresto.com",
    });
  });

  it("una lectura a medias se marca", () => {
    const [largo, desc] = turnSteps(
      [
        read("https://inegi.org.mx/x", { truncado: true }),
        read("https://gob.mx/y", { soloDescripcion: true }),
      ],
      false,
    );
    expect(largo).toMatchObject({
      state: "part",
      text: "Leí solo una parte de inegi.org.mx",
      meta: "es muy larga",
    });
    expect(desc).toMatchObject({ state: "part", text: "De gob.mx solo había la descripción" });
  });

  it("un buscador caído y una búsqueda sin resultados no son errores nuestros", () => {
    const steps = turnSteps(
      [
        search("a", { estado: "no_disponible", resultados: [] }),
        search("b", { estado: "sin_resultados", resultados: [] }),
      ],
      false,
    );
    expect(steps.map((s) => s.state)).toEqual(["fail", "fail"]);
    expect(stepsHeader(steps)?.label).toBe("Busqué 1 vez");
  });

  it("con un solo paso de la web, el encabezado es el paso mismo", () => {
    const one = (part: Parameters<typeof turnSteps>[0][number]) =>
      stepsHeader(turnSteps([part], false));
    expect(one(search("café en Mérida"))).toEqual({
      state: "done",
      label: "Busqué 'café en Mérida' · 3 resultados",
    });
    expect(one(read("https://www.eluniversal.com.mx/x"))).toEqual({
      state: "done",
      label: "Leí eluniversal.com.mx",
    });
    expect(one(read("https://inegi.org.mx/x", { truncado: true }))).toEqual({
      state: "done",
      label: "Leí solo una parte de inegi.org.mx · es muy larga",
    });
    // Sin resultados no es una búsqueda que salió bien.
    expect(one(search("x", { estado: "sin_resultados", resultados: [] }))).toEqual({
      state: "fail",
      label: "Busqué 'x': sin resultados",
    });
  });

  it("el tope no tapa un borrador creado", () => {
    const steps = turnSteps(
      [
        read("https://a.mx"),
        read("https://b.mx"),
        read("https://c.mx"),
        read("https://d.mx", { estado: "limite" }),
        card(),
      ],
      false,
    );
    expect(stepsHeader(steps)).toEqual({ state: "done", label: "Leí 3 páginas y creé 1 borrador" });
  });

  it("un estado de lectura que esta versión no conoce no tumba el mensaje", () => {
    const [step] = turnSteps([read("https://a.mx/x", { estado: "nuevo_estado" as "ok" })], false);
    expect(step).toMatchObject({ state: "fail", text: "No pude leer a.mx" });
  });
});

const view = (
  adjunto: string,
  output?: Partial<ViewAttachmentOutput>,
  state: ViewToolPart["state"] = "output-available",
) =>
  ({
    type: "tool-ver_adjunto",
    toolCallId: `v-${adjunto}`,
    state,
    input: { adjunto },
    output: {
      attachmentId: "a1",
      nombre: "fachada.png",
      tipo: "image",
      paginas: null,
      totalPaginas: null,
      estado: "ok",
      recortado: false,
      ...output,
    },
  }) as unknown as ViewToolPart;

const ID = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";

describe("F10.11: volver a ver un adjunto", () => {
  it("un solo paso: el encabezado es el paso, con su nombre", () => {
    const steps = turnSteps([view(ID)], false);
    expect(stepsHeader(steps)).toEqual({ state: "done", label: "Volví a ver fachada.png" });
    expect(stepsExpandable(steps)).toBe(false);
  });

  it("en vivo, nunca enseña el id que pidió el modelo", () => {
    expect(turnSteps([view(ID, {}, "input-available")], true)[0]!.text).toBe(
      "Volviendo a ver un adjunto…",
    );
    expect(turnSteps([view("menu.pdf", {}, "input-available")], true)[0]!.text).toBe(
      "Volviendo a ver menu.pdf…",
    );
  });

  it("las páginas de un PDF van al lado; a medias se marca", () => {
    const [pagina] = turnSteps(
      [view(ID, { nombre: "menu.pdf", paginas: "3-5", totalPaginas: 12 })],
      false,
    );
    expect(pagina).toMatchObject({
      state: "ok",
      text: "Volví a ver menu.pdf",
      meta: "págs. 3–5 de 12",
    });
    const [corto] = turnSteps(
      [view(ID, { nombre: "menu.pdf", paginas: "1-8", recortado: true })],
      false,
    );
    expect(corto).toMatchObject({ state: "part", meta: "págs. 1–8, solo una parte" });
    const [texto] = turnSteps(
      [view(ID, { nombre: "precios.csv", tipo: "text", paginas: "2", totalPaginas: 4 })],
      false,
    );
    expect(texto).toMatchObject({ state: "ok", meta: "parte 2 de 4" });
  });

  it("lo que no se pudo ver dice por qué, sin rojo", () => {
    const steps = turnSteps(
      [
        view("otro.png", { estado: "no_encontrado", attachmentId: null, nombre: "otro.png" }),
        view(ID, { estado: "pagina_no_disponible", nombre: "menu.pdf", paginas: "9" }),
      ],
      false,
    );
    expect(steps.map((s) => [s.state, s.text, s.reason])).toEqual([
      ["fail", "No encontré otro.png en este chat", "sin_adjunto"],
      ["fail", "No pude ver pág. 9 de menu.pdf", "sin_pagina"],
    ]);
  });

  it("el resumen lo cuenta junto con lo demás", () => {
    const steps = turnSteps([view(ID), read("https://a.mx/1"), card()], false);
    expect(stepsHeader(steps)?.label).toBe("Leí 1 página, volví a ver 1 adjunto y creé 1 borrador");
  });

  it("el tope y el detenido tienen su propio encabezado", () => {
    const tope = turnSteps([view(ID), view("b.png", { estado: "limite", nombre: "b.png" })], false);
    expect(stepsHeader(tope)).toEqual({
      state: "limit",
      // El tope puede ser de 3 adjuntos, de lo que suman o de intentos: no se adivina.
      label: "Llegué al tope de adjuntos en este mensaje",
    });
    const detenido = turnSteps([view("menu.pdf", {}, "input-available")], false);
    expect(stepsHeader(detenido)).toEqual({
      state: "stop",
      label: "Detuviste cuando volvía a ver menu.pdf",
    });
    // La línea y el encabezado dicen lo mismo.
    expect(detenido[0]!.text).toBe("Detuviste cuando volvía a ver menu.pdf");
  });

  it("lo mismo dos veces es una sola vista, en la lista y en el resumen", () => {
    const steps = turnSteps([view(ID), view("fachada.png"), card()], false);
    expect(steps.filter((s) => s.kind === "view")).toHaveLength(1);
    expect(stepsHeader(steps)?.label).toBe("Volví a ver 1 adjunto y creé 1 borrador");
  });

  it("un id entre comillas tampoco se enseña", () => {
    expect(turnSteps([view(`"${ID}"`, {}, "input-available")], true)[0]!.text).toBe(
      "Volviendo a ver un adjunto…",
    );
  });

  it("las páginas se leen con raya o con 'a', y llevan el total si se sabe", () => {
    const [step] = turnSteps(
      [
        view(ID, {
          estado: "pagina_no_disponible",
          nombre: "menu.pdf",
          paginas: "8 a 9",
          totalPaginas: 6,
        }),
      ],
      false,
    );
    expect(step!.text).toBe("No pude ver págs. 8–9 de menu.pdf (tiene 6)");
    const [ok] = turnSteps(
      [view(ID, { nombre: "menu.pdf", paginas: "4", totalPaginas: 6 })],
      false,
    );
    expect(ok!.meta).toBe("pág. 4 de 6");
  });

  it("una lista de páginas no se pinta como rango", () => {
    const [step] = turnSteps(
      [view(ID, { estado: "pagina_no_disponible", nombre: "menu.pdf", paginas: "1,3" })],
      false,
    );
    expect(step!.text).toBe("No pude ver pág. 1,3 de menu.pdf");
  });

  it("con topes de dos tipos, el encabezado no esconde ninguno", () => {
    const steps = turnSteps(
      [
        read("https://a.mx/1", { estado: "limite" }),
        view("b.png", { estado: "limite", nombre: "b.png" }),
      ],
      false,
    );
    expect(stepsHeader(steps)).toEqual({
      state: "limit",
      label: "Llegué a los topes de este mensaje",
    });
  });
});

const open = (
  archivo: string,
  output?: Partial<ViewFolderFileOutput>,
  state: ViewToolPart["state"] = "output-available",
) =>
  ({
    type: "tool-ver_archivo_de_carpeta",
    toolCallId: `f-${archivo}`,
    state,
    input: { archivo },
    output: {
      fileId: "a1",
      nombre: "menu.md",
      tipo: "text",
      paginas: null,
      totalPaginas: null,
      estado: "ok",
      recortado: false,
      ...output,
    },
  }) as unknown as ViewToolPart;

describe("F12.7: abrir un archivo de la carpeta", () => {
  it("abriendo y abrió, con su nombre y nunca con su id", () => {
    expect(turnSteps([open(ID, {}, "input-available")], true)[0]!.text).toBe(
      "Abriendo un archivo de la carpeta…",
    );
    expect(turnSteps([open("menu.md", {}, "input-available")], true)[0]!.text).toBe(
      "Abriendo menu.md…",
    );
    // A medio escribir, el id todavía no parece uno.
    for (const part of [
      open("fec5c366", {}, "input-streaming"),
      open("men", {}, "input-streaming"),
    ]) {
      expect(turnSteps([part], true)[0]!.text).toBe("Abriendo un archivo de la carpeta…");
    }
    expect(turnSteps([view("fec5c366", {}, "input-streaming")], true)[0]!.text).toBe(
      "Volviendo a ver un adjunto…",
    );
    expect(stepsHeader(turnSteps([open(ID)], false))).toEqual({
      state: "done",
      label: "Abrí menu.md",
    });
  });

  it("la página o la parte va al lado", () => {
    const steps = turnSteps(
      [
        open(ID, { nombre: "guia.pdf", tipo: "pdf", paginas: "4", totalPaginas: 6 }),
        open("precios.csv", { fileId: "a2", nombre: "precios.csv", paginas: "2", totalPaginas: 4 }),
      ],
      false,
    );
    expect(steps.map((s) => s.meta)).toEqual(["pág. 4 de 6", "parte 2 de 4"]);
    expect(stepsHeader(steps)?.label).toBe("Abrí 2 archivos");
    const [parte] = turnSteps(
      [open(ID, { paginas: "1", totalPaginas: 3, recortado: true })],
      false,
    );
    expect(parte).toMatchObject({ state: "part", meta: "parte 1 de 3" });
  });

  it("lo que no se pudo abrir dice por qué, sin enseñar el id que pidió el modelo", () => {
    const steps = turnSteps(
      [
        open("promo.md", { estado: "no_encontrado", fileId: null, nombre: "promo.md" }),
        open(ID, { estado: "no_encontrado", fileId: null, nombre: ID }),
        open(ID, {
          estado: "pagina_no_disponible",
          nombre: "guia.pdf",
          tipo: "pdf",
          paginas: "9",
          totalPaginas: 6,
        }),
        open(ID, { estado: "pagina_no_disponible", paginas: "7", totalPaginas: 4 }),
        open("menu.md", {}, "output-error"),
      ],
      false,
    );
    expect(steps.map((s) => s.text)).toEqual([
      "No encontré promo.md en la carpeta",
      "No encontré ese archivo en la carpeta",
      "No pude ver pág. 9 de guia.pdf (tiene 6)",
      "No pude ver parte 7 de menu.md (tiene 4)",
      "No pude abrir menu.md",
    ]);
    expect(steps.every((s) => s.state === "fail")).toBe(true);
  });

  it("el tope y el detenido", () => {
    const tope = turnSteps(
      [open(ID), open("guia.pdf", { estado: "limite", fileId: null, nombre: "guia.pdf" })],
      false,
    );
    expect(tope[1]!.text).toBe("No abrí guia.pdf: llegué al tope de este mensaje");
    expect(stepsHeader(tope)?.label).toBe("Llegué al tope de archivos en este mensaje");
    expect(stepsHeader(turnSteps([open("menu.md", {}, "input-available")], false))).toEqual({
      state: "stop",
      label: "Detuviste cuando abría menu.md",
    });
  });

  it("el mismo dos veces cuenta una; un adjunto con el mismo id es otra cosa", () => {
    const steps = turnSteps([open(ID), open("menu.md"), view(ID)], false);
    expect(steps).toHaveLength(2);
    expect(stepsHeader(steps)?.label).toBe("Volví a ver 1 adjunto y abrí 1 archivo");
  });
});

describe("domainOfUrl", () => {
  it("el dominio sin www, como lo guarda la API", () => {
    expect(domainOfUrl("https://www.eluniversal.com.mx/nota?x=1")).toBe("eluniversal.com.mx");
  });

  it("una IP o localhost da el host, nunca la URL con su ruta o su token", () => {
    expect(domainOfUrl("http://127.0.0.1:8080/admin?token=abc")).toBe("127.0.0.1");
    expect(domainOfUrl("http://localhost:3000/x")).toBe("localhost");
    expect(domainOfUrl("no es una url")).toBe("la página");
  });
});

describe("F12.7 PR7b: cambiar la memoria", () => {
  const memory = (
    output: UpdateMemoryOutput,
    state: MemoryUpdateToolPart["state"] = "output-available",
  ) =>
    ({
      type: "tool-actualizar_memoria",
      toolCallId: "m1",
      state,
      input: { entrada: "a1b2c3d4", texto: "Abre a las 9", pedido: "sí" },
      output,
    }) as unknown as MemoryUpdateToolPart;
  const cambiada = memory({ estado: "cambiada", ahora: "Abre a las 9" });

  it("dice qué quedó, y con un borrador los cuenta juntos", () => {
    expect(stepsHeader(turnSteps([cambiada], false))).toEqual({
      state: "done",
      label: "Actualicé tu memoria: Abre a las 9",
    });
    expect(stepsHeader(turnSteps([cambiada, card()], false))?.label).toBe(
      "Creé 1 borrador y actualicé tu memoria",
    );
  });

  it("si ya decía eso, no dice que la cambió", () => {
    const igual = memory({ estado: "igual", ahora: "Abre a las 9" });
    expect(stepsHeader(turnSteps([igual], false))).toEqual({
      state: "done",
      label: "Tu memoria ya dice: Abre a las 9",
    });
    expect(stepsHeader(turnSteps([igual, card()], false))?.label).toBe("Creé 1 borrador");
  });

  it("en curso, detenida y sin poder", () => {
    const sinOutput = memory({ estado: "error" }, "input-available");
    expect(turnSteps([sinOutput], true)[0]).toMatchObject({
      state: "live",
      text: "Actualizando tu memoria…",
    });
    expect(stepsHeader(turnSteps([sinOutput], false))).toEqual({
      state: "stop",
      label: "Se detuvo mientras actualizaba tu memoria",
    });
    for (const part of [memory({ estado: "error" }), memory({ estado: "error" }, "output-error")]) {
      expect(stepsHeader(turnSteps([part], false))).toEqual({
        state: "fail",
        label: "No pude actualizar tu memoria",
      });
    }
  });
});

describe("F12.9: un cambio en la app", () => {
  const action = (output: unknown, state = "output-available") =>
    ({
      type: "tool-hacer_en_presencia",
      toolCallId: "h1",
      state,
      input: { accion: "fijar_chat", pedido: "sí" },
      output,
    }) as unknown as AppActionToolPart;
  const confirmed = (estado: string, resultado: string) =>
    action({
      estado,
      accionId: "x",
      accion: "fijar_chat",
      resumen: "Fijar este chat",
      resultado,
      confirmada: true,
    });
  const done = confirmed("hecha", "Fijé este chat.");

  it("el que se confirmó con un sí dice qué quedó", () => {
    expect(stepsHeader(turnSteps([done], false))).toEqual({
      state: "done",
      label: "Fijé este chat",
    });
    expect(stepsHeader(turnSteps([done, card()], false))?.label).toBe(
      "Creé 1 borrador e hice 1 cambio",
    );
  });

  it("el que falló, el que quedó en duda y el que se cortó", () => {
    expect(stepsHeader(turnSteps([confirmed("fallo", "Ese chat no existe.")], false))).toEqual({
      state: "fail",
      label: "Ese chat no existe",
    });
    expect(turnSteps([confirmed("en_duda", "")], false)[0]?.text).toBe("No sé si el cambio quedó");
    expect(turnSteps([action(undefined, "input-available")], true)[0]).toMatchObject({
      state: "live",
      text: "Preparando el cambio…",
    });
    expect(turnSteps([action(undefined, "input-available")], false)[0]?.state).toBe("stop");
    // Detenida, esa respuesta se relee: el servidor sí guardó cómo terminó.
    const message = (part: ReturnType<typeof action>) =>
      ({ id: "m", role: "assistant", parts: [part] }) as unknown as ChatUIMessage;
    expect(hasUnsettledAction(message(action(undefined, "input-available")))).toBe(true);
    expect(hasUnsettledAction(message(action(undefined, "output-error")))).toBe(false);
    expect(turnSteps([action(undefined, "output-error")], false)[0]?.state).toBe("fail");
  });
});

describe("la ayuda y la cuenta (F12.9 PR3)", () => {
  const ver = (que: string, state = "output-available", estado = "ok") =>
    ({
      type: "tool-ver_en_presencia",
      toolCallId: `v-${que}`,
      state,
      input: { que },
      output: { estado, que, texto: "", consultadoEn: "" },
    }) as unknown as AppReadToolPart;
  const ayuda = (temas: string[], state = "output-available") =>
    ({
      type: "tool-ayuda_presencia",
      toolCallId: "h",
      state,
      input: { temas },
      output: { temas },
    }) as unknown as AppReadToolPart;
  const textOf = (part: AppReadToolPart, streaming = false) => turnSteps([part], streaming)[0]!;

  it("dice qué revisó, en cada estado", () => {
    expect(textOf(ver("programadas"))).toMatchObject({ state: "ok", text: "Revisé lo programado" });
    expect(textOf(ver("cuenta", "input-available"), true).text).toBe("Revisando tu cuenta…");
    expect(textOf(ver("ritmo", "input-available"))).toMatchObject({
      state: "stop",
      text: "Se detuvo mientras revisaba tu ritmo",
    });
    for (const part of [
      ver("chats", "output-available", "no_disponible"),
      ver("chats", "output-error"),
    ]) {
      expect(textOf(part)).toMatchObject({ state: "fail", text: "No pude revisar tus chats" });
    }
    // Una API más nueva con la pestaña vieja abierta.
    expect(textOf(ver("equipos")).text).toBe("Revisé tu cuenta");
  });

  it("nombra los temas de ayuda que abrió", () => {
    expect(textOf(ayuda(["conectar_redes", "programar", "tema_nuevo"])).text).toBe(
      "Consulté la ayuda: Conectar redes, Programar",
    );
    expect(textOf(ayuda([], "input-streaming"), true).text).toBe("Consultando la ayuda…");
  });

  it("el resumen: una cosa por su nombre, varias como tu cuenta, y una repetida cuenta una vez", () => {
    const label = (...parts: StepPart[]) => stepsHeader(turnSteps(parts, false))!.label;
    expect(label(ver("borradores"), ver("borradores"))).toBe("Revisé tus borradores");
    expect(label(ver("borradores"), ver("ritmo"), ayuda(["ritmo"]), card())).toBe(
      "Revisé tu cuenta, consulté la ayuda y creé 1 borrador",
    );
  });
});
