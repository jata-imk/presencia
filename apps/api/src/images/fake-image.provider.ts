import { createHash } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import type {
  ImageAspectRatio,
  ImageProvider,
  ImageRequest,
  ImageResult,
  ImageRun,
} from "./image-provider.js";

// Generador de mentira para tests y dev (`IMAGE_PROVIDER=fake`): un PNG de un
// solo color, sin red y sin costo. El color sale del prompt y de un contador,
// así dos imágenes del mismo prompt (regenerar, otro slide) se distinguen a
// simple vista en la card.
//
// Un prompt con "[bloquear]" simula la negativa del proveedor, para poder
// probar ese estado de la card sin tener que provocarla de verdad. Uno con
// "[fallar]" lanza, como un proveedor caído (F12 PR11b: el aviso de Telegram).
// Uno con "[respaldo]" dice que la dibujó otro generador de la lista, como la
// cadena cuando el que se pidió está caído (2026-12-26: el aviso de quién la
// hizo). Es la única imagen de mentira que firma un modelo de verdad.

const DIMENSIONS: Record<ImageAspectRatio, [number, number]> = {
  "1:1": [64, 64],
  "4:5": [64, 80],
  "16:9": [96, 54],
};

export const FAKE_BLOCK_MARKER = "[bloquear]";
export const FAKE_FAIL_MARKER = "[fallar]";
export const FAKE_FALLBACK_MARKER = "[respaldo]";

export class FakeImageProvider implements ImageProvider {
  readonly provider = "fake";
  readonly modelName = "solid-png";
  readonly requests: ImageRequest[] = [];

  /**
   * `delayMs` imita lo que tarda un generador de verdad (IMAGE_FAKE_DELAY_MS
   * en dev): sin él, el estado "generando" de la card dura un parpadeo y no
   * hay cómo verlo ni medirlo en el navegador.
   *
   * `standIn`: por quiénes se hace pasar con "[respaldo]", los ids del que se
   * pidió y del que responde en su lugar. Sin él, el marcador no hace nada.
   */
  constructor(
    private readonly delayMs = 0,
    private readonly standIn?: { asked: string; drew: string },
  ) {}

  async generate(request: ImageRequest): Promise<ImageResult> {
    this.requests.push(request);
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return this.draw(request);
  }

  private draw(request: ImageRequest): Promise<ImageResult> {
    if (request.prompt.includes(FAKE_FAIL_MARKER)) {
      return Promise.reject(new Error("Falla simulada del generador de mentira"));
    }
    if (request.prompt.includes(FAKE_BLOCK_MARKER)) {
      return Promise.resolve({ kind: "blocked", providerRaw: { fake: true, blocked: true } });
    }
    const seed = createHash("sha256").update(`${request.prompt}#${this.requests.length}`).digest();
    const [width, height] = DIMENSIONS[request.aspectRatio];
    return Promise.resolve({
      kind: "image",
      data: solidPng(width, height, [seed[0]!, seed[1]!, seed[2]!]),
      mediaType: "image/png",
      usage: { inputTokens: undefined, outputTokens: undefined, totalTokens: undefined },
      providerRaw: { fake: true, references: request.references?.length ?? 0 },
      ...(this.standIn && request.prompt.includes(FAKE_FALLBACK_MARKER)
        ? { ran: ranInstead(this.standIn) }
        : {}),
    });
  }
}

/** Lo que devolvería la cadena si el pedido no respondió y dibujó el otro. */
function ranInstead({ asked, drew }: { asked: string; drew: string }): ImageRun {
  const at = drew.indexOf(":");
  return {
    provider: drew.slice(0, at),
    modelName: drew.slice(at + 1),
    fallbackFrom: asked,
    attempts: [],
  };
}

/** PNG RGB de un color, armado a mano para no sumar una dependencia por un test. */
export function solidPng(width: number, height: number, [r, g, b]: [number, number, number]) {
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x++) row.set([r, g, b], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));

  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB, sin entrelazado

  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
