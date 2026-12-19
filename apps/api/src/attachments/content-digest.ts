import { generateText, type ModelMessage } from "ai";
import type { AiService } from "../ai/ai.service.js";
import type { AiUsageService } from "../ai/ai-usage.service.js";
import type { CreditsService } from "../credits/credits.service.js";
import { chargeUsageOf } from "../credits/rate-card.js";
import type { DbService, Tx } from "../db/db.service.js";
import { insideTag, safeName } from "../chat/attachment-context.js";
import { cleanDescription, sliceText } from "./attachment-digest.js";

// Describir un archivo una vez (`content_digest`): lo que comparten los
// adjuntos del chat (F10.9) y los archivos de una carpeta (F12.7). Cada uno
// pone su prompt, su fila y su referencia en el ledger; las reglas de qué se
// cobra y qué se reintenta son estas.

const TASK_KIND = "content_digest" as const;

/** Cuánto texto de un archivo lee quien lo describe: el principio alcanza. */
const DIGEST_SOURCE_CHARS = 20_000;

export interface ContentDigestDeps {
  dbService: DbService;
  ai: AiService;
  aiUsage: AiUsageService;
  credits: CreditsService;
}

export interface ContentDigestInput {
  userId: string;
  /** El chat del que salió, para ai_usage_events; null si no es de ninguno. */
  chatId: string | null;
  runId?: string;
  system: string;
  /** Lo que lee el modelo. Puede bajar bytes: si falla, también es un intento. */
  messages: () => Promise<ModelMessage[]>;
  maxChars: number;
  maxOutputTokens: number;
  /** Lo que se cobra en el ledger: una vez por referencia. */
  reference: { type: string; id: string };
  /** Guarda la descripción si todavía no la tiene; false si ya la tenía o ya no existe. */
  save: (tx: Tx, description: string) => Promise<boolean>;
  markAttempt: (tx: Tx) => Promise<void>;
  /** Para los logs: "[adjuntos]", "[carpetas]". */
  log: string;
}

/**
 * Llama al modelo, guarda la descripción y la cobra en la misma transacción.
 * Si algo falla, anota el intento (no se vuelve a pedir en un día, `digestDue`)
 * y lanza para que pg-boss reintente; una respuesta vacía también se
 * reintenta. La llamada que ya se pagó queda en ai_usage_events aunque lo de
 * después falle.
 */
export async function runContentDigest(
  deps: ContentDigestDeps,
  input: ContentDigestInput,
): Promise<void> {
  const { dbService, ai, aiUsage, credits } = deps;
  const { userId, reference } = input;
  /** Nunca lanza: el error que importa es el del intento. */
  const markAttempt = async () => {
    try {
      await dbService.runWithTenant(userId, (tx) => input.markAttempt(tx));
    } catch (error) {
      console.error(`${input.log} No se anotó el intento de describir ${reference.id}:`, error);
    }
  };

  const modelo = ai.resolveForTask(TASK_KIND);
  const arranque = Date.now();
  let respuesta;
  try {
    respuesta = await generateText({
      model: modelo.model,
      system: input.system,
      messages: await input.messages(),
      maxOutputTokens: input.maxOutputTokens,
    });
  } catch (error) {
    await markAttempt();
    throw error;
  }
  const description = cleanDescription(respuesta.text, input.maxChars);

  try {
    if (!description) {
      await markAttempt();
      throw new Error(`El modelo no describió el archivo ${reference.id}`);
    }
    try {
      await dbService.runWithTenant(userId, async (tx) => {
        const saved = await input.save(tx, description);
        if (!saved) return;
        // En la MISMA transacción que la descripción que cobra; el dedup del
        // ledger (la referencia) impide cobrarla dos veces.
        await credits.charge(tx, {
          userId,
          usage: chargeUsageOf(respuesta.usage),
          taskKind: TASK_KIND,
          reason: "content_digest",
          referenceType: reference.type,
          referenceId: reference.id,
        });
      });
    } catch (error) {
      // F10.10 (review): la transacción se deshizo y la descripción no
      // quedó; sin anotar el intento, cada turno volvería a pagar la
      // llamada al modelo.
      await markAttempt();
      throw error;
    }
  } finally {
    // Siempre que hubo llamada: los tokens se pagaron aunque no quedara
    // descripción (ai_usage_events es gasto, no cobro). Nunca lanza.
    await aiUsage.registrar({
      userId,
      chatId: input.chatId,
      task: TASK_KIND,
      modelo,
      usage: respuesta.usage,
      stepsCount: 1,
      arranque,
      runId: input.runId,
      providerRaw: { usage: respuesta.usage, finishReason: respuesta.finishReason },
    });
  }
}

/** Lo que se describe: la imagen o el PDF escaneado, o el principio del texto. */
export async function digestMessages(
  file: { filename: string; mimeType: string; pages: number | null; extractedText: string | null },
  /** Los bytes que ve el modelo; solo se piden si no hay texto. */
  load: () => Promise<{ data: Uint8Array; mediaType: string }>,
): Promise<ModelMessage[]> {
  // El nombre y el texto los escribió quien subió el archivo: escapados
  // igual que en el contexto del chat (attachment-context.ts).
  const intro = `Archivo: "${safeName(file.filename)}" (${file.mimeType}${file.pages ? `, ${String(file.pages)} páginas` : ""}).`;
  if (file.extractedText !== null) {
    const text = insideTag(sliceText(file.extractedText, DIGEST_SOURCE_CHARS));
    const note =
      file.extractedText.length > DIGEST_SOURCE_CHARS ? "\n[Solo ves el principio: sigue.]" : "";
    return [{ role: "user", content: `${intro}\n\n<adjunto>\n${text}\n</adjunto>${note}` }];
  }
  const { data, mediaType } = await load();
  return [
    {
      role: "user",
      content: [
        { type: "text", text: intro },
        { type: "file", mediaType, data },
      ],
    },
  ];
}
