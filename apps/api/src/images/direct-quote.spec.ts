import { describe, expect, it } from "vitest";
import { z } from "zod";
import { directRequestId, quoteAppearsIn } from "./direct-quote.js";

// F12 PR11b: lo único que el servidor revisa de la orden de generar ya. No
// interpreta (eso lo decide el modelo): solo que las palabras que trae el
// modelo están en el último mensaje del creator.

const MENSAJE =
  "necesito una imagen de cómo podría quedar la UI de la app cartográfica, ¿me ayudas dándomela?";

describe("quoteAppearsIn", () => {
  it("la cita que está en el mensaje vale", () => {
    expect(quoteAppearsIn("¿me ayudas dándomela?", MENSAJE)).toBe(true);
  });

  it("la que no está, no vale (el modelo no puede inventarse la orden)", () => {
    expect(quoteAppearsIn("genérala ya", MENSAJE)).toBe(false);
  });

  it("normaliza mayúsculas, acentos, espacios y signos", () => {
    expect(quoteAppearsIn("Me ayudas   DANDOMELA", MENSAJE)).toBe(true);
    expect(quoteAppearsIn("me la das", "Me gusta. ¿Me la das?")).toBe(true);
    expect(quoteAppearsIn("sí, dale", "Si dale!!")).toBe(true);
  });

  it("solo palabras completas: 'la' no empata dentro de 'palabra'", () => {
    expect(quoteAppearsIn("la", "una palabra")).toBe(false);
    expect(quoteAppearsIn("dame", "dámela")).toBe(false);
  });

  it("una palabra suelta dentro de un mensaje largo no vale (review del PR 11b)", () => {
    const largo = "lee esta página y dame ideas para la portada de mi página";
    expect(quoteAppearsIn("la", largo)).toBe(false);
    expect(quoteAppearsIn("dame", largo)).toBe(false);
    // Una frase corta sí, y una corta que es todo el mensaje también.
    expect(quoteAppearsIn("¿me la das?", "Me gusta mucho, la verdad. ¿Me la das?")).toBe(true);
    expect(quoteAppearsIn("dale", "dale")).toBe(true);
  });

  it("una cita vacía o de puros signos no vale", () => {
    expect(quoteAppearsIn("", MENSAJE)).toBe(false);
    expect(quoteAppearsIn("¿?¡!", MENSAJE)).toBe(false);
  });

  it("con varias líneas (caption, transcripción) también la encuentra", () => {
    expect(quoteAppearsIn("hazme una imagen", "Hola\nHazme una imagen del mar")).toBe(true);
  });
});

describe("directRequestId", () => {
  it("es estable por mensaje y distinto entre mensajes", () => {
    const a = directRequestId("chat-1", "msg-1");
    expect(directRequestId("chat-1", "msg-1")).toBe(a);
    expect(directRequestId("chat-1", "msg-2")).not.toBe(a);
    expect(directRequestId("chat-2", "msg-1")).not.toBe(a);
  });

  it("es un UUID válido (viaja como requestId)", () => {
    const id = directRequestId("chat-1", "msg-1");
    expect(z.uuid().safeParse(id).success).toBe(true);
    expect(id[14]).toBe("5");
  });
});
