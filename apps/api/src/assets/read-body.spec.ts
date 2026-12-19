import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { HttpException } from "@nestjs/common";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isJsonBody, readRawBody } from "./read-body.js";

// F12.7: un .json viaja como application/json, y express.json() se llevaba su
// cuerpo antes que readRawBody: la subida se quedaba colgada. Con Express de
// verdad, montado como en main.ts. Los topes de readRawBody se prueban en
// card-media.service.spec.ts.

let server: Server;

const post = (ruta: string, headers: Record<string, string> = {}) =>
  fetch(`http://127.0.0.1:${String((server.address() as AddressInfo).port)}/${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: '{"latte": 58}',
  });

describe("el cuerpo de una subida .json", () => {
  beforeAll(async () => {
    const app = express();
    app.use(express.json({ limit: "1mb", type: isJsonBody }));
    app.post("/archivo", (req, res) => {
      readRawBody(req, 1_000).then(
        (data) => res.send(Buffer.from(data).toString()),
        (error: HttpException) => res.status(error.getStatus()).end(),
      );
    });
    app.post("/json", (req, res) => void res.json(req.body));
    server = app.listen(0);
    await once(server, "listening");
  });

  afterAll(() => void server.close());

  it("llega completo, sin pasar por express.json()", async () => {
    const res = await post("archivo", { "X-File-Name": "menu.json" });
    expect(await res.text()).toBe('{"latte": 58}');
  });

  it("si algo ya lo leyó, contesta 400 en vez de colgarse", async () => {
    expect((await post("archivo")).status).toBe(400);
  });

  it("lo demás se sigue leyendo como JSON", async () => {
    expect(await (await post("json")).json()).toEqual({ latte: 58 });
  });
});
