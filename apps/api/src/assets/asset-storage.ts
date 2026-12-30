import { mkdir, open, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Dónde viven los bytes de Biblioteca (F10, ADR-011). La fila de `assets`
// dice de quién es el archivo y de dónde salió; esto solo guarda y entrega.
// Mismo patrón de puerto que PublishingProvider: la app no sabe si del otro
// lado hay un bucket o una carpeta.

/** Cómo entregarle un asset al navegador. */
export type AssetDelivery =
  /** URL firmada y efímera del bucket: el navegador la pide directo. */
  | { kind: "redirect"; url: string }
  /** Los bytes, para que la API los sirva ella misma (solo `local`). */
  | { kind: "bytes"; data: Uint8Array };

export interface AssetStorage {
  put(key: string, data: Uint8Array, mimeType: string): Promise<void>;
  /** Los bytes tal cual: para editar una imagen o subirla a un proveedor. */
  get(key: string): Promise<Uint8Array>;
  /**
   * F12.9 PR7: los bytes conforme llegan, para que la API sirva un archivo sin
   * tenerlo entero en memoria. Si no existe falla aquí, antes del primer byte.
   */
  stream(key: string): Promise<Readable>;
  /**
   * F10.9: con `downloadName`, para guardar y no para mostrar: la URL firmada
   * lleva su Content-Disposition (el atributo `download` de un enlace no sirve
   * cuando la API redirige a otro dominio, el del bucket).
   */
  deliver(key: string, mimeType: string, downloadName?: string): Promise<AssetDelivery>;
  /**
   * F10.9: borra el archivo. Idempotente: uno que ya no está no es error
   * (el cron que limpia adjuntos puede repetir una pasada a medias).
   */
  delete(key: string): Promise<void>;
}

export const ASSET_STORAGE = Symbol("ASSET_STORAGE");

/**
 * Cuánto dura la URL firmada. Corta a propósito: el bucket es privado y una
 * URL que se filtra (un screenshot del inspector, un historial compartido)
 * deja de servir en minutos. La card la vuelve a pedir cada vez que se pinta,
 * así que no hace falta que viva más.
 */
const SIGNED_URL_SECONDS = 10 * 60;

export class R2AssetStorage implements AssetStorage {
  private readonly client: S3Client;
  /**
   * F12.9 PR7: aparte, para lo que sale en stream. Dura lo que tarde quien
   * descarga, y las conexiones de un cliente son contadas: en el mismo, muchas
   * descargas lentas de un enlace público frenarían subir y generar imágenes.
   */
  private readonly streamClient: S3Client;

  constructor(
    private readonly bucket: string,
    config: { endpoint: string; region: string; accessKeyId: string; secretAccessKey: string },
  ) {
    const options = {
      endpoint: config.endpoint,
      region: config.region,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    };
    this.client = new S3Client(options);
    this.streamClient = new S3Client(options);
  }

  async put(key: string, data: Uint8Array, mimeType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: data, ContentType: mimeType }),
    );
  }

  async get(key: string): Promise<Uint8Array> {
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    if (!result.Body) throw new Error(`El bucket devolvió ${key} sin contenido`);
    return result.Body.transformToByteArray();
  }

  async stream(key: string): Promise<Readable> {
    const result = await this.streamClient.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    if (!result.Body) throw new Error(`El bucket devolvió ${key} sin contenido`);
    // En Node el SDK siempre entrega un Readable; el tipo cubre también el navegador.
    return result.Body as Readable;
  }

  async deliver(key: string, _mimeType?: string, downloadName?: string): Promise<AssetDelivery> {
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ...(downloadName
          ? { ResponseContentDisposition: attachmentDisposition(downloadName) }
          : {}),
      }),
      { expiresIn: SIGNED_URL_SECONDS },
    );
    return { kind: "redirect", url };
  }

  async delete(key: string): Promise<void> {
    // S3 (y R2) responden 204 aunque la llave no exista: ya es idempotente.
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

/**
 * Disco local: dev y tests, nunca producción (env.ts lo impide). La llave se
 * usa como ruta relativa, y por eso se valida: una llave con ".." escribiría
 * fuera de la carpeta. Hoy todas las llaves las arma la API, pero el día que
 * una no lo haga, esto es lo que separa un bug de un path traversal.
 */
export class LocalAssetStorage implements AssetStorage {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private pathFor(key: string): string {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) {
      throw new Error(`Llave de asset inválida: ${key}`);
    }
    return full;
  }

  async put(key: string, data: Uint8Array): Promise<void> {
    const full = this.pathFor(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
  }

  async get(key: string): Promise<Uint8Array> {
    return new Uint8Array(await readFile(this.pathFor(key)));
  }

  async stream(key: string): Promise<Readable> {
    return (await open(this.pathFor(key))).createReadStream();
  }

  async deliver(key: string): Promise<AssetDelivery> {
    return { kind: "bytes", data: await this.get(key) };
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }
}

/**
 * El Content-Disposition para guardar un archivo con su nombre, acentos
 * incluidos (RFC 6266/5987): un `filename` ASCII de respaldo y el real en
 * `filename*`.
 */
export function attachmentDisposition(name: string): string {
  const ascii = name
    .normalize("NFD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/["\\]/g, "_");
  return `attachment; filename="${ascii || "archivo"}"; filename*=UTF-8''${rfc5987(name)}`;
}

/** `encodeURIComponent` deja `'()*` tal cual, y RFC 5987 no los admite sin escapar. */
function rfc5987(value: string): string {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** El archivo no existe en el storage: `NoSuchKey` de R2/S3, `ENOENT` del disco local. */
export function isMissingObject(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { name, code } = error as { name?: unknown; code?: unknown };
  return name === "NoSuchKey" || code === "ENOENT";
}
