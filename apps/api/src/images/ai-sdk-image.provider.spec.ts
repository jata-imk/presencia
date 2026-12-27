import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { APICallError } from "ai";
import { MockImageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { AiSdkImageProvider } from "./ai-sdk-image.provider.js";
import {
  FAKE_BLOCK_MARKER,
  FAKE_FAIL_MARKER,
  FAKE_FALLBACK_MARKER,
  FakeImageProvider,
} from "./fake-image.provider.js";

// Sin red: el modelo es un mock del SDK. Lo que se prueba es lo que el adapter
// decide — cómo traduce la proporción, qué manda al editar y qué cuenta como
// bloqueo —, no la API del proveedor (eso es el bake-off, ADR-025).

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function modelo(
  doGenerate: MockImageModelV4["doGenerate"] = () =>
    Promise.resolve({
      images: [PNG],
      warnings: [],
      response: { timestamp: new Date(), modelId: "m", headers: undefined },
      usage: { inputTokens: 10, outputTokens: 1290, totalTokens: 1300 },
    }),
) {
  const llamadas: Parameters<MockImageModelV4["doGenerate"]>[0][] = [];
  const model = new MockImageModelV4({
    maxImagesPerCall: 1,
    doGenerate: async (options) => {
      llamadas.push(options);
      return doGenerate(options);
    },
  });
  return { model, llamadas };
}

describe("AiSdkImageProvider", () => {
  it("con Google pide la proporción tal cual y devuelve los bytes con su usage", async () => {
    const { model, llamadas } = modelo();
    const provider = new AiSdkImageProvider(model, "google:gemini-3.1-flash-image");

    const result = await provider.generate({ prompt: "tacos al pastor", aspectRatio: "4:5" });

    expect(llamadas[0]).toMatchObject({ prompt: "tacos al pastor", aspectRatio: "4:5", n: 1 });
    expect(llamadas[0]?.size).toBeUndefined();
    expect(result).toMatchObject({ kind: "image", mediaType: "image/png" });
    expect(result.kind === "image" && result.usage.outputTokens).toBe(1290);
    expect(provider).toMatchObject({ provider: "google", modelName: "gemini-3.1-flash-image" });
  });

  it("con OpenAI traduce la proporción a tamaño y fija la calidad media", async () => {
    const { model, llamadas } = modelo();
    const provider = new AiSdkImageProvider(model, "openai:gpt-image-1.5");

    await provider.generate({ prompt: "x", aspectRatio: "4:5" });
    await provider.generate({ prompt: "x", aspectRatio: "16:9" });

    expect(llamadas[0]).toMatchObject({ size: "1024x1536", aspectRatio: undefined });
    expect(llamadas[0]?.providerOptions).toEqual({ openai: { quality: "medium" } });
    expect(llamadas[1]?.size).toBe("1536x1024");
  });

  it("al editar manda la imagen de referencia junto con la instrucción", async () => {
    const { model, llamadas } = modelo();
    const provider = new AiSdkImageProvider(model, "google:gemini-3.1-flash-image");

    await provider.generate({
      prompt: "más cálida",
      aspectRatio: "1:1",
      references: [{ data: PNG, mediaType: "image/png" }],
    });

    expect(llamadas[0]?.prompt).toBe("más cálida");
    expect(llamadas[0]?.files).toHaveLength(1);
  });

  it("con varias referencias las manda todas, en orden", async () => {
    const { model, llamadas } = modelo();
    const provider = new AiSdkImageProvider(model, "openai:gpt-image-2");
    const imagenes = [1, 2, 3].map((n) => new Uint8Array([...PNG, n]));

    await provider.generate({
      prompt: "un gato",
      aspectRatio: "4:5",
      references: imagenes.map((data) => ({ data, mediaType: "image/png" })),
    });

    const files = llamadas[0]?.files ?? [];
    expect(files.map((f) => f.type === "file" && f.data)).toEqual(imagenes);
  });

  it("con la lista de referencias vacía genera de cero, no edita", async () => {
    const { model, llamadas } = modelo();
    const provider = new AiSdkImageProvider(model, "openai:gpt-image-2");

    await provider.generate({ prompt: "un gato", aspectRatio: "4:5", references: [] });

    expect(llamadas[0]?.files).toBeUndefined();
  });

  const sinImagen = (google: Record<string, unknown>) =>
    modelo(() =>
      Promise.resolve({
        images: [],
        warnings: [],
        providerMetadata: { google: { images: [], ...google } },
        response: { timestamp: new Date(), modelId: "m", headers: undefined },
        usage: { inputTokens: 40, outputTokens: 0, totalTokens: 40 },
      }),
    );

  it("sin imagen y con el prompt bloqueado es un bloqueo, con el usage que sí se cobró", async () => {
    const { model } = sinImagen({ promptFeedback: { blockReason: "PROHIBITED_CONTENT" } });
    const provider = new AiSdkImageProvider(model, "google:gemini-3.1-flash-image");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).resolves.toMatchObject({
      kind: "blocked",
      usage: { inputTokens: 40 },
    });
  });

  it("sin imagen y con una categoría de seguridad marcada también es bloqueo", async () => {
    const { model } = sinImagen({ safetyRatings: [{ category: "X", blocked: true }] });
    const provider = new AiSdkImageProvider(model, "google:gemini-3.1-flash-image");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).resolves.toMatchObject({
      kind: "blocked",
    });
  });

  it("sin imagen y sin señal de bloqueo es una falla reintentable, no un bloqueo", async () => {
    const { model } = sinImagen({ promptFeedback: null, safetyRatings: null });
    const provider = new AiSdkImageProvider(model, "google:gemini-3.1-flash-image");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).rejects.toThrow(
      /sin imagen y sin marcar bloqueo/,
    );
  });

  it("el rechazo de moderación de OpenAI es un bloqueo", async () => {
    const { model } = modelo(() =>
      Promise.reject(
        new APICallError({
          message: "Your request was rejected by the safety system.",
          url: "https://api.openai.com/v1/images/generations",
          requestBodyValues: {},
          statusCode: 400,
          responseBody: '{"error":{"code":"moderation_blocked"}}',
          isRetryable: false,
        }),
      ),
    );
    const provider = new AiSdkImageProvider(model, "openai:gpt-image-1.5");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).resolves.toMatchObject({
      kind: "blocked",
    });
  });

  // Los cuerpos reales que devolvió el bake-off del 2026-10-06 (marquesitas en
  // Mérida y el cenote).
  it.each([
    "Response content blocked by label 'DallEBlockList'.",
    "Input content violated mainline safety policies.",
  ])("el filtro de Azure de MAI-Image (por OpenRouter) es un bloqueo: %s", async (message) => {
    const { model } = modelo(() =>
      Promise.reject(
        new APICallError({
          message,
          url: "https://openrouter.ai/api/v1/images",
          requestBodyValues: {},
          statusCode: 400,
          responseBody: JSON.stringify({
            error: { message, code: 400, metadata: { provider_name: "Azure" } },
          }),
          isRetryable: false,
        }),
      ),
    );
    const provider = new AiSdkImageProvider(model, "openrouter:microsoft/mai-image-2.6");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).resolves.toMatchObject({
      kind: "blocked",
    });
  });

  it("un 403 de cuenta en una lista de bloqueo es configuración, no contenido", async () => {
    const { model } = modelo(() =>
      Promise.reject(
        new APICallError({
          message: "Your account is on a blocklist.",
          url: "https://openrouter.ai/api/v1/images",
          requestBodyValues: {},
          statusCode: 403,
          responseBody: '{"error":{"message":"Your account is on a blocklist.","code":403}}',
          isRetryable: false,
        }),
      ),
    );
    const provider = new AiSdkImageProvider(model, "openrouter:microsoft/mai-image-2.6");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).rejects.toThrow(
      /blocklist/,
    );
  });

  it("cualquier otra falla se propaga: es del sistema, no del contenido", async () => {
    const { model } = modelo(() =>
      Promise.reject(
        new APICallError({
          message: "Internal error",
          url: "u",
          requestBodyValues: {},
          statusCode: 500,
          isRetryable: false,
        }),
      ),
    );
    const provider = new AiSdkImageProvider(model, "openai:gpt-image-1.5");

    await expect(provider.generate({ prompt: "x", aspectRatio: "1:1" })).rejects.toThrow(
      /Internal error/,
    );
  });
});

// Lo que de verdad sale por el cable con los modelos que reemplazan a
// gpt-image-2 (2026-12-26): el SDK instalado no los lista, y editar es donde
// podía fallar. Con `fetch` de mentira se ve el pedido completo sin pagarlo.
describe("el pedido con los modelos de reemplazo", () => {
  const B64 = Buffer.from(PNG).toString("base64");
  const referencias = [1, 2].map((n) => ({
    data: new Uint8Array([...PNG, n]),
    mediaType: "image/png",
  }));

  function red(respuesta: unknown) {
    const pedidos: { url: string; body: unknown }[] = [];
    const fetch: typeof globalThis.fetch = (url, init) => {
      pedidos.push({ url: url instanceof Request ? url.url : String(url), body: init?.body });
      return Promise.resolve(Response.json(respuesta));
    };
    return { fetch, pedidos };
  }

  const openai = () => {
    const { fetch, pedidos } = red({
      created: 1,
      data: [{ b64_json: B64 }],
      usage: { input_tokens: 190, output_tokens: 1246, total_tokens: 1436 },
    });
    const id = "gpt-image-2.6-sunburst";
    const model = createOpenAI({ apiKey: "x", fetch }).imageModel(id);
    return { provider: new AiSdkImageProvider(model, `openai:${id}`), pedidos };
  };

  it("Sunburst genera con la 4:5 exacta y en calidad media", async () => {
    const { provider, pedidos } = openai();

    await provider.generate({ prompt: "tacos", aspectRatio: "4:5" });

    expect(pedidos[0]?.url).toMatch(/\/images\/generations$/);
    const body = JSON.parse(pedidos[0]?.body as string) as Record<string, unknown>;
    expect(body).toMatchObject({
      model: "gpt-image-2.6-sunburst",
      size: "1024x1280",
      quality: "medium",
    });
    // Los GPT Image contestan siempre en base64 y rechazan este campo.
    expect(body).not.toHaveProperty("response_format");
  });

  it("Sunburst con referencias va a editar, con todas las imágenes y sin input_fidelity", async () => {
    const { provider, pedidos } = openai();

    const result = await provider.generate({
      prompt: "más cálida",
      aspectRatio: "4:5",
      references: referencias,
    });

    expect(result.kind).toBe("image");
    expect(pedidos[0]?.url).toMatch(/\/images\/edits$/);
    const form = pedidos[0]?.body as FormData;
    expect(form.get("model")).toBe("gpt-image-2.6-sunburst");
    expect(form.get("size")).toBe("1024x1280");
    expect(form.get("quality")).toBe("medium");
    expect(form.getAll("image[]")).toHaveLength(2);
    // La guía de 2.6 pide omitirlo.
    expect(form.has("input_fidelity")).toBe(false);
  });

  it("Nano Banana 3 recibe el texto, las imágenes, la 4:5 y 1K", async () => {
    const { fetch, pedidos } = red({
      candidates: [
        {
          content: { parts: [{ inlineData: { mimeType: "image/png", data: B64 } }] },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: 500,
        candidatesTokenCount: 1120,
        thoughtsTokenCount: 400,
        totalTokenCount: 2020,
      },
    });
    const id = "gemini-nano-banana-3";
    const model = createGoogleGenerativeAI({ apiKey: "x", fetch }).imageModel(id);
    const provider = new AiSdkImageProvider(model, `google:${id}`);

    const result = await provider.generate({
      prompt: "más cálida",
      aspectRatio: "4:5",
      references: referencias,
    });

    expect(pedidos[0]?.url).toMatch(/\/models\/gemini-nano-banana-3:generateContent$/);
    const body = JSON.parse(pedidos[0]?.body as string) as {
      contents: { parts: { text?: string; inlineData?: unknown }[] }[];
      generationConfig: Record<string, unknown>;
    };
    const parts = body.contents[0]?.parts ?? [];
    expect(parts[0]?.text).toBe("más cálida");
    expect(parts.filter((p) => p.inlineData)).toHaveLength(2);
    expect(body.generationConfig).toMatchObject({
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: "4:5", imageSize: "1K" },
    });
    // La salida suma imagen y razonamiento: model-prices.ts la vuelve a partir.
    expect(result.kind === "image" && result.usage.outputTokens).toBe(1520);
  });
});

describe("FakeImageProvider", () => {
  it("devuelve un PNG válido con la proporción pedida, distinto por variante", async () => {
    const fake = new FakeImageProvider();
    const a = await fake.generate({ prompt: "p", aspectRatio: "4:5" });
    const b = await fake.generate({ prompt: "p", aspectRatio: "4:5" });

    if (a.kind !== "image" || b.kind !== "image") throw new Error("esperaba imágenes");
    const png = Buffer.from(a.data);
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([64, 80]);
    expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(false);
  });

  it(`simula el bloqueo con ${FAKE_BLOCK_MARKER}`, async () => {
    const fake = new FakeImageProvider();
    await expect(
      fake.generate({ prompt: `un logo ${FAKE_BLOCK_MARKER}`, aspectRatio: "1:1" }),
    ).resolves.toMatchObject({ kind: "blocked" });
  });

  it(`F12 PR11b: simula la falla con ${FAKE_FAIL_MARKER}`, async () => {
    const fake = new FakeImageProvider();
    await expect(
      fake.generate({ prompt: `un logo ${FAKE_FAIL_MARKER}`, aspectRatio: "1:1" }),
    ).rejects.toThrow("Falla simulada");
  });

  it(`con ${FAKE_FALLBACK_MARKER} dice que la dibujó otro; sin él, o sin quién, no`, async () => {
    const standIn = {
      asked: "openai:gpt-image-2.6-sunburst",
      drew: "google:gemini-nano-banana-3",
    };
    const pedido = { prompt: `una taza ${FAKE_FALLBACK_MARKER}`, aspectRatio: "1:1" as const };
    const fake = new FakeImageProvider(0, standIn);
    expect((await fake.generate(pedido)).ran).toEqual({
      provider: "google",
      modelName: "gemini-nano-banana-3",
      fallbackFrom: "openai:gpt-image-2.6-sunburst",
      attempts: [],
    });
    expect((await fake.generate({ ...pedido, prompt: "una taza" })).ran).toBeUndefined();
    expect((await new FakeImageProvider().generate(pedido)).ran).toBeUndefined();
  });
});
