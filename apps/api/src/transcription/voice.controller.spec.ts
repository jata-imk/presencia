import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { HttpException } from "@nestjs/common";
import type { Request, Response } from "express";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { SessionUser } from "../auth/auth.js";
import type { NoteCharge, TranscribeInput, TranscriptionService } from "./transcription.service.js";
import type * as VoiceModule from "./voice.controller.js";

// El endpoint de las notas de voz de la web, con la transcripción de mentira:
// qué contesta en cada caso y, sobre todo, cuándo NO transcribe (no cobra).

const measured = vi.hoisted(() => ({ seconds: undefined as number | null | undefined }));
vi.mock("./audio-duration.js", async (original) => {
  const real = await original<typeof import("./audio-duration.js")>();
  return {
    // Una nota de más de 10 minutos pesaría megas: se finge su duración.
    measureVoiceSeconds: (audio: Uint8Array) =>
      measured.seconds === undefined
        ? real.measureVoiceSeconds(audio)
        : Promise.resolve(measured.seconds),
  };
});

const NOTE = readFileSync(join(__dirname, "../test-support/audio/chrome.webm"));
const USER = { id: "user-1" } as SessionUser;

let voice: typeof VoiceModule;
const assertQuota = vi.fn<(userId: string, seconds: number, charge: NoteCharge) => Promise<void>>();
const transcribe = vi.fn<(input: TranscribeInput) => Promise<string>>();

function request(body: Buffer, headers: Record<string, string> = {}): Request {
  return Object.assign(Readable.from([body]), { headers }) as unknown as Request;
}
function response() {
  return Object.assign(new EventEmitter(), { writableFinished: false });
}
function post(body: Buffer, { res = response(), headers = {} } = {}) {
  const controller = new voice.VoiceController({
    assertQuota,
    transcribe,
  } as unknown as TranscriptionService);
  return controller.transcribe(USER, request(body, headers), res as unknown as Response);
}
const statusOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 200,
    (error: unknown) => (error as HttpException).getStatus(),
  );

beforeAll(async () => {
  try {
    process.loadEnvFile("../../.env");
  } catch {
    // sin .env: se usa el process.env tal cual (CI)
  }
  voice = await import("./voice.controller.js");
}, 30_000);

beforeEach(() => {
  measured.seconds = undefined;
  assertQuota.mockReset().mockResolvedValue();
  transcribe.mockReset().mockResolvedValue("hazme tres ideas");
});

describe("POST /api/voice/transcriptions", () => {
  it("transcribe con la duración que mide el servidor", async () => {
    await expect(post(NOTE)).resolves.toEqual({ text: "hazme tres ideas", seconds: 4 });
    const charge = { type: "voice_note", id: voice.voiceNoteId(NOTE) };
    expect(assertQuota).toHaveBeenCalledWith("user-1", 4, charge);
    expect(transcribe).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", charge, seconds: 4 }),
    );
  });

  // De la huella depende que un reintento no se cobre y que otro audio sí.
  it("el cobro se referencia con el audio: el mismo da el mismo id, otro da otro", async () => {
    await post(NOTE);
    await post(Buffer.from(NOTE));
    await post(Buffer.concat([NOTE, Buffer.alloc(1)]));
    const [first, again, other] = transcribe.mock.calls.map(([input]) => input.charge.id);
    expect(z.uuid().safeParse(first).success).toBe(true);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
  });

  it("una nota donde no se oyó nada vuelve con el texto vacío", async () => {
    transcribe.mockResolvedValue("");
    await expect(post(NOTE)).resolves.toEqual({ text: "", seconds: 4 });
  });

  it("no transcribe lo que no es audio", async () => {
    expect(await statusOf(post(Buffer.from("no soy audio")))).toBe(400);
    expect(await statusOf(post(Buffer.alloc(0)))).toBe(400);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("no transcribe una de más de 10 minutos", async () => {
    measured.seconds = 601;
    await expect(post(NOTE)).rejects.toThrow(/más de 10 minutos/);
    expect(assertQuota).not.toHaveBeenCalled();
    measured.seconds = 600;
    expect(await statusOf(post(NOTE))).toBe(200);
  });

  it("no lee un cuerpo de más de 20 MB, y lo dice en minutos", async () => {
    const headers = { "content-length": String(voice.VOICE_MAX_BYTES + 1) };
    const promise = post(NOTE, { headers });
    await expect(promise).rejects.toThrow(/más de 10 minutos/);
    expect(await statusOf(promise)).toBe(413);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("sin cuota no transcribe: pasa el 402 tal cual", async () => {
    assertQuota.mockRejectedValue(new HttpException({ code: "quota_exhausted" }, 402));
    expect(await statusOf(post(NOTE))).toBe(402);
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("si la cadena cae, 503: la web ofrece reintentar", async () => {
    transcribe.mockRejectedValue(new Error("todos caídos"));
    expect(await statusOf(post(NOTE))).toBe(503);
  });

  it("si el creator descarta la nota, corta la transcripción", async () => {
    const res = response();
    transcribe.mockImplementation(
      ({ signal }) =>
        new Promise((_, reject) => {
          signal!.addEventListener("abort", () => reject(new Error("cortada")));
          res.emit("close");
        }),
    );
    expect(await statusOf(post(NOTE, { res }))).toBe(503);
    expect(transcribe.mock.calls[0]![0].signal!.aborted).toBe(true);
  });
});
