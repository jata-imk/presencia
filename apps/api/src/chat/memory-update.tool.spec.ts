import { describe, expect, it, vi } from "vitest";
import type { UIMessage } from "ai";
import {
  MEMORY_ENTRY_TEXT_MAX,
  MEMORY_UPDATES_PER_TURN,
  UPDATE_MEMORY_TOOL_NAME,
  updateMemoryInputSchema,
  type UpdateMemoryInput,
  type UpdateMemoryOutput,
} from "@presencia/shared";
import {
  buildUpdateMemoryTool,
  memoryUpdateForModel,
  previousReplyText,
  type UpdateMemoryToolOptions,
} from "./memory-update.tool.js";

// F12.7 PR7b: el modelo decide que el creator lo pidió; la tool revisa que sus
// palabras lo respalden. Si no, no se llama al guardado.

const AVISO =
  "Va una idea para tu historia.\n\nOjo: en tu memoria tengo que abres a las 8. ¿Lo cambio a las 9?";
const PREGUNTA = "¿Lo cambio a las 9?";

function tool(userMessage: string | null, previousReply: string | null = null) {
  const apply = vi.fn<UpdateMemoryToolOptions["apply"]>((_entrada, ahora) =>
    Promise.resolve({ estado: "cambiada", ahora }),
  );
  const built = buildUpdateMemoryTool({ userMessage, previousReply, apply })[
    UPDATE_MEMORY_TOOL_NAME
  ]!;
  const run = (input: Partial<UpdateMemoryInput>) =>
    built.execute!(
      { entrada: "a1b2c3d4", texto: "Abre a las 9", pedido: "", ...input },
      { toolCallId: "t", messages: [], abortSignal: undefined, context: {} },
    ) as Promise<UpdateMemoryOutput>;
  return { apply, run };
}

describe("actualizar_memoria", () => {
  it("cambia con un sí a la pregunta que Presencia hizo", async () => {
    const { apply, run } = tool("sí", AVISO);
    expect(await run({ pedido: "sí", pregunta: PREGUNTA })).toEqual({
      estado: "cambiada",
      ahora: "Abre a las 9",
    });
    expect(apply).toHaveBeenCalledWith("a1b2c3d4", "Abre a las 9");
  });

  it.each([
    ["sin la pregunta", "sí", AVISO, { pedido: "sí" }],
    ["una pregunta que no hizo", "sí", AVISO, { pedido: "sí", pregunta: "¿Cambio tu horario?" }],
    [
      "un sí a otra cosa",
      "sí",
      "¿Te lo cambio a un reel?",
      { pedido: "sí", pregunta: "¿Te lo cambio a un reel?" },
    ],
    ["palabras que no dijo", "gracias", AVISO, { pedido: "sí, cámbialo", pregunta: PREGUNTA }],
    ["contar un dato no es ordenar", "Ahora abro a las 9", null, { pedido: "Ahora abro a las 9" }],
    [
      "no nombra la memoria",
      "Ahora abro a las 9, cámbialo",
      null,
      { pedido: "Ahora abro a las 9, cámbialo" },
    ],
    ["sin mensaje", null, AVISO, { pedido: "sí", pregunta: PREGUNTA }],
    // La cita la escoge el modelo: el «no» se busca en el mensaje.
    ["le dijo que no", "no, déjalo así", AVISO, { pedido: "déjalo así", pregunta: PREGUNTA }],
    [
      "mejor no",
      "Mejor no. Dame otra idea",
      AVISO,
      { pedido: "Dame otra idea", pregunta: PREGUNTA },
    ],
    ["no lo cambies", "Ok, pero no lo cambies", AVISO, { pedido: "Ok", pregunta: PREGUNTA }],
    ["se echó para atrás", "Ok, mejor no", AVISO, { pedido: "Ok", pregunta: PREGUNTA }],
    [
      "negar la orden",
      "No lo guardes en tu memoria, pero hoy abro a las 9",
      null,
      { pedido: "guardes en tu memoria" },
    ],
    [
      "recordárselo a otros",
      "Recuerda a mis clientes que ahora abrimos a las 9",
      null,
      { pedido: "Recuerda a mis clientes que ahora abrimos a las 9" },
    ],
    ["guardar un borrador", "Guárdalo: abro a las 9", null, { pedido: "Guárdalo: abro a las 9" }],
  ])("no cambia nada: %s", async (_caso, message, reply, input) => {
    const { apply, run } = tool(message, reply);
    expect(await run(input)).toEqual({ estado: "sin_permiso" });
    expect(apply).not.toHaveBeenCalled();
  });

  it.each([
    ["Sí. Y dame otra idea para el domingo", "Sí"],
    ["Sí, no hay problema", "Sí, no hay problema"],
    ["Sí, ya no", "Sí, ya no"],
    ["Sí, ya no fijo precios por mensaje", "Sí, ya no fijo precios por mensaje"],
    ["Déjalo a las 9", "Déjalo a las 9"],
  ])("cambia con un sí corto o con otras palabras: %s", async (message, pedido) => {
    const { run } = tool(message, AVISO);
    expect((await run({ pedido, pregunta: PREGUNTA })).estado).toBe("cambiada");
  });

  it("el tope de la línea no cuenta la marca del prompt", async () => {
    const pedido = "Cámbialo en tu memoria";
    const { apply, run } = tool(pedido);
    const justa = "a".repeat(MEMORY_ENTRY_TEXT_MAX);
    const texto = `- [a1b2c3d4 · lo escribió él] ${justa}`;
    expect(updateMemoryInputSchema.safeParse({ entrada: "a1b2c3d4", texto, pedido }).success).toBe(
      true,
    );
    expect((await run({ texto, pedido })).estado).toBe("cambiada");
    expect(await run({ texto: `${justa}a`, pedido })).toEqual({ estado: "larga" });
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it("dos cambios a la misma línea a la vez: el segundo no pisa al primero", async () => {
    const pedido = "Cambia en tu memoria: abro a las 9 y cierro a las 15";
    const { apply, run } = tool(pedido);
    apply.mockResolvedValueOnce({ estado: "cambiada", ahora: "De 9 a 14", entrada: "ffff0000" });
    const [first, second] = await Promise.all([
      run({ texto: "De 9 a 14", pedido }),
      run({ texto: "De 8 a 15", pedido }),
    ]);
    expect(first.estado).toBe("cambiada");
    expect(second).toEqual({ estado: "ya_cambiada", ahora: "De 9 a 14", entrada: "ffff0000" });
    expect(memoryUpdateForModel(second)).toContain("ffff0000");
    expect((await run({ entrada: "ffff0000", texto: "De 9 a 15", pedido })).estado).toBe(
      "cambiada",
    );
    expect(apply).toHaveBeenCalledTimes(2);
  });

  it.each([
    "Cámbialo en tu memoria: abro a las 9",
    "Recuerda que ya abro a las 9",
    "Acuérdate: abro a las 9",
    "Anota que abro a las 9",
    "Guarda que abro a las 9",
    "Ya no abro a las 8, cámbialo en tu memoria",
  ])("una orden que nombra la memoria vale sola: %s", async (message) => {
    const { run } = tool(message);
    expect((await run({ pedido: message })).estado).toBe("cambiada");
  });

  it.each([
    "Tengo una guardería y abro a las 9",
    "Llegamos a un acuerdo: abro a las 9",
    "Vendo recuerdos de boda, abro a las 9",
  ])("una palabra parecida no es una orden: %s", async (message) => {
    const { run } = tool(message);
    expect((await run({ pedido: message })).estado).toBe("sin_permiso");
  });

  it("limpia el id y el texto, y aplica el tope del mensaje", async () => {
    const message = "Cambia todo esto en tu memoria";
    const { apply, run } = tool(message);
    const outs: UpdateMemoryOutput[] = [];
    for (let i = 0; i <= MEMORY_UPDATES_PER_TURN; i++) {
      const entrada = `[A1B2C3D${String(4 + i)}]`;
      outs.push(await run({ entrada, texto: "Abre\n a las 9", pedido: message }));
    }
    expect(apply).toHaveBeenCalledTimes(MEMORY_UPDATES_PER_TURN);
    expect(apply).toHaveBeenCalledWith("a1b2c3d4", "Abre a las 9");
    expect(outs.at(-1)).toEqual({ estado: "limite" });
  });

  // Visto en la app con la cadena real (2026-12-19).
  it.each([
    "- [a1b2c3d4 · lo escribió él] Abre a las 9",
    "[a1b2c3d4] Abre a las 9",
    "[lo escribió él] Abre a las 9",
    "- Abre a las 9",
  ])("no guarda la marca del prompt: %s", async (texto) => {
    const { apply, run } = tool("Cámbialo en tu memoria");
    await run({ texto, pedido: "Cámbialo en tu memoria" });
    expect(apply).toHaveBeenCalledWith("a1b2c3d4", "Abre a las 9");
  });

  it("si solo mandó la marca, no guarda una línea vacía; otros corchetes se quedan", async () => {
    const { apply, run } = tool("Cámbialo en tu memoria");
    const pedido = "Cámbialo en tu memoria";
    expect(await run({ texto: "[a1b2c3d4]", pedido })).toEqual({ estado: "error" });
    expect(apply).not.toHaveBeenCalled();
    await run({ texto: "[Temporada] Vende rosca", pedido });
    expect(apply).toHaveBeenCalledWith("a1b2c3d4", "[Temporada] Vende rosca");
  });

  it("si falla al guardar no lanza, y el modelo sabe que no cambió", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { apply, run } = tool("Cámbialo en tu memoria");
    apply.mockRejectedValueOnce(new Error("sin base"));
    const out = await run({ pedido: "Cámbialo en tu memoria" });
    expect(out).toEqual({ estado: "error" });
    expect(memoryUpdateForModel(out)).toContain("NO cambió");
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("previousReplyText", () => {
  const message = (role: UIMessage["role"], text: string): UIMessage => ({
    id: text,
    role,
    parts: [{ type: "text", text }],
  });

  it("es la respuesta justo antes del último mensaje del creator", () => {
    const history = [
      message("user", "a"),
      message("assistant", "vieja"),
      message("user", "b"),
      message("assistant", "la de antes"),
      message("user", "sí"),
    ];
    expect(previousReplyText(history)).toBe("la de antes");
    // Al rehacer, la respuesta que se reemplaza no cuenta.
    expect(previousReplyText([...history, message("assistant", "nueva")])).toBe("la de antes");
    expect(previousReplyText([message("user", "sí")])).toBeNull();
    expect(previousReplyText([])).toBeNull();
  });
});
