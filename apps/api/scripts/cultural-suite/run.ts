// Runner de la suite de regresión cultural (ADR-004).
// Corre cada prompt contra cada modelo con el MISMO system prompt de
// producción y versiones mock (sin DB) de las 3 tools de crear borrador
// (ADR-005), y genera un reporte markdown lado a lado para juicio humano
// del founder.
//
// Uso: pnpm --filter @presencia/api suite:cultural
// Modelos: env AI_SUITE_MODELS="google:x,openai:y@high" (la sintaxis del .env,
// con `@esfuerzo` opcional) o el default de abajo.
// AI_SUITE_PROMPTS="id1,id2" re-corre solo esos prompts (ids de prompts.ts).
// AI_SUITE_VOICES="id1,id2" corre cada prompt de cada modelo contra las voces
// de marca indicadas (ids de voices.ts) en vez del prompt base — DoD de F4
// (docs/explanation/product/presencia-configuracion-voz-de-marca.md): dos
// voces distintas deben producir outputs notoriamente distintos del mismo
// prompt. Sin esta env var, el comportamiento es igual que antes de F4
// (system = prompt base, sin voz).
// AI_SUITE_DELAY_MS pausa entre llamadas (default 10000 — el free tier de
// Gemini limita requests por minuto y cada prompt puede usar varios steps).
// F10.11:
// - AI_SUITE_CHAIN=1 corre la cadena del chat (AI_MODEL_CHAT) como en
//   producción, con el respaldo que finja AI_FALLBACK_SIMULATE, en vez de
//   cada modelo por separado.
// - AI_SUITE_RUNS=N corre cada caso N veces (default 1): la vara de releer se
//   mide en conjunto, no en una sola corrida.
// - AI_SUITE_REPORT_SUFFIX="-releer" se agrega al nombre del reporte.
// - Un id de AI_SUITE_PROMPTS que termina en * es un prefijo ("releer-*").
// - AI_SUITE_MEMORY_FROM=dev@presencia.local: la memoria real de esa cuenta
//   en los casos que no traen la suya (dev-memory.ts; necesita la base).
// F12.7: "memoria-*" corre el Resumen de memoria y, desde el PR7b, el aviso de
// choque ("memoria-choque-*").
// 2026-12-21: "tool-cafe-temporada" (la vara de las voces regionales de F12.5)
// también corre solo con el filtro.
// 2026-12-26: "chip-*" son los de «Crear una imagen» prendido.
// 2026-12-26: "hashtags-*" son los de la guía de hashtags (hashtag-prompts.ts).
// F12 PR11a-2b: los casos de la imagen propuesta ("imagen-*", y
// "telegram-imagen") también corren solo con el filtro. La tool crear_imagen
// (la de producción: sin dependencias ni efectos) va en TODOS los casos, como
// en el chat real: un reporte de antes de F12 puede contar distinto las
// tools de un "post con foto".
// F12 PR11b: la tool lleva un generador de mentira para la directa (anota y
// contesta "arrancó", o lo que pida `directFake`), y lee la cita del texto
// del caso como el chat lee el último mensaje del creator.
// PR 2a de la tarea de Gemini (ADR-006): cada corrida cuenta las frases de
// firma de más, las copias del ejemplo y las vivencias (voice-checks.ts).
// F12.9: "app-*" son los cambios en la app (app-action-prompts.ts). Su tool va en
// todos los casos, como en el chat; AI_SUITE_APP_ACTIONS=0 la quita, para el «antes».
// F12.9 PR3: "saber-*" y "telegram-saber-*" son la ayuda y lo que se ve de la cuenta
// (app-reads-prompts.ts). Igual: van en todos, y AI_SUITE_APP_READS=0 las quita.
// F12.9 PR6: antes de cada corrida se revisa el tope de gasto (presupuesto.ts):
// al llegar se detiene, escribe el reporte y sale con error. AI_SUITE_TOPE_PR
// cambia el del PR, solo si Jose lo aprobó.
// F12.9 PR4: "estilo-*" es el «Estilo de respuesta» del chat (response-style-prompts.ts).

import type { LanguageModelV4 } from "@ai-sdk/provider";
import {
  generateText,
  stepCountIs,
  streamText,
  tool,
  type JSONValue,
  type ModelMessage,
  type ToolSet,
  type UIMessage,
} from "ai";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  APP_ACTION_TOOL_NAME,
  CARD_ARCHETYPE_TOOLS,
  CREATE_IMAGE_TOOL_NAME,
  HELP_TOOL_NAME,
  READ_LINK_TOOL_NAME,
  UPDATE_MEMORY_TOOL_NAME,
  VIEW_APP_TOOL_NAME,
  VIEW_ATTACHMENT_TOOL_NAME,
  VIEW_FOLDER_FILE_TOOL_NAME,
  WEB_SEARCH_TOOL_NAME,
  styleReferenceOf,
  withStyleReference,
  type AppActionOutput,
  type CardToolOutput,
  type CreateImageOutput,
  type ImageReference,
  type ReadLinkOutput,
  type StyleReference,
  type UpdateMemoryOutput,
  type WebSearchOutput,
} from "@presencia/shared";
import { createFallbackChain, parseSimulateDown } from "../../src/ai/fallback.js";
import { costOf } from "../../src/ai/model-prices.js";
import {
  createModelResolver,
  DEFAULT_MODEL_ID,
  formatModelEntry,
  parseModelChain,
  parseModelEntry,
} from "../../src/ai/provider-registry.js";
import { Lexer } from "marked";
import {
  assembleSystemPrompt,
  memoryRef,
  offersMemoryUpdate,
  type MemoryForPrompt,
} from "../../src/chat/system-prompt.js";
import { buildUpdateMemoryTool, previousReplyText } from "../../src/chat/memory-update.tool.js";
import {
  buildCreateImageTool,
  type DirectImageRequester,
  type DirectImageResult,
} from "../../src/images/image.tool.js";
import {
  referenceFinder,
  type ReferenceFinder,
  type ReferenceSources,
} from "../../src/images/find-reference.js";
import {
  cardOutputForModel,
  droppedHashtags,
  photosFor,
  photoSlots,
} from "../../src/cards/publication-card.tools.js";
import { DraftWorld } from "./draft-world.js";
import { schedulePrompts } from "./schedule-prompts.js";
import { earlierProposalsIn, lastUserMessage } from "../../src/chat/image-context.js";
import { toTelegramMessages } from "../../src/telegram/telegram-html.js";
import { todayInstruction } from "../../src/chat/today.js";
import {
  markOutsideReads,
  type OutsideReads,
} from "../../src/assistant-actions/app-action.tool.js";
import {
  appActionLines,
  appActionPrompts,
  appActionTable,
  appActionVerdict,
  telegramAppActionPrompts,
  suiteAppActionTool,
  type AppActionVerdict,
} from "./app-action-prompts.js";
import {
  appReadPrompts,
  appReadTable,
  appReadVerdict,
  appReadLines,
  suiteAppReadTools,
  type AppReadVerdict,
} from "./app-reads-prompts.js";
import { messagesWithAttachments } from "./attachments.js";
import { messagesWithHistory, type SuiteReferenceFile } from "./history.js";
import { sameAttachmentName } from "../../src/attachments/attachment-view.js";
import { suiteFolderFileTools, suiteFolderIndex } from "./folder-files.js";
import { folderPrompts } from "./folder-prompts.js";
import { lunaHistoryPrompts } from "./history-luna-prompts.js";
import { memoryClashPrompts } from "./memory-clash-prompts.js";
import { memoryPrompts } from "./memory-prompts.js";
import { GENERATED_CLAIM, imagePrompts } from "./image-prompts.js";
import { culturalPrompts, regionalVoicePrompts, type CulturalPrompt } from "./prompts.js";
import { responseStylePrompts, wordsLines } from "./response-style-prompts.js";
import { rereadPrompts } from "./reread-prompts.js";
import { telegramPrompts, VOSEO } from "./telegram-prompts.js";
import { COPY_MARKERS, CULTURAL_SUITE_VOICES, type VoiceFixture } from "./voices.js";
import { voiceChecks, voiceLines, type VoiceVerdict } from "./voice-checks.js";
import {
  hashtagChecks,
  hashtagLines,
  hashtagTable,
  type HashtagVerdict,
} from "./hashtag-checks.js";
import { hashtagPrompts } from "./hashtag-prompts.js";
import { devMemory } from "./dev-memory.js";
import { suiteReadLinkTools } from "./web-pages.js";
import { suiteWebSearchTools } from "./web-search.js";
import { forcedImageStep } from "../../src/images/force-image.js";
import { registrarGasto, splitModelId } from "../gasto-local.js";
import { exigirPrecio, resumenDelPresupuesto, revisarPresupuesto } from "../presupuesto.js";
import { findRepoRoot } from "../repo-root.js";

// Los candidatos de F10.7 (ADR-004): Terra como referencia de lo que corre
// hoy, Luna en los dos esfuerzos que se comparan, y los respaldos. Cada
// entrada usa la misma sintaxis del `.env` (`proveedor:modelo@esfuerzo`).
// Haiku 4.5 salió: Anthropic puede retirarlo desde el 2026-10-15.
const DEFAULT_MODELS = [
  "openai:gpt-5.6-terra@medium",
  "openai:gpt-6-luna@high",
  "openai:gpt-6-luna@xhigh",
  "google:gemini-3.8-flash@medium",
  "anthropic:claude-sonnet-5-5",
];

// Mismo cableado que producción: el registry lee keys y base URLs desde la
// tabla PROVIDERS, sin mapping duplicado aquí.
const resolveModel = createModelResolver(process.env, process.env.AI_MODEL ?? DEFAULT_MODEL_ID);

/** Igual que MAX_AGENT_STEPS del chat (chat.service.ts). */
const SUITE_MAX_STEPS = 7;

/**
 * F10.10: el "hoy" de la suite, fijo para que las corridas se comparen y los
 * resultados de mentira (web-search.ts) tengan una fecha contra la cual ser
 * viejos. Producción usa el día del creator (chat.service.ts).
 */
const SUITE_TODAY = new Date("2026-10-28T18:00:00Z");

/** F10.11: la tool de volver a ver un adjunto (solo en los casos con conversación). */
const REREAD_TOOL_NAME = VIEW_ATTACHMENT_TOOL_NAME;

/**
 * Las tools que no son cards (la web, releer, abrir un archivo de la carpeta,
 * cambiar la memoria, proponer una imagen y, desde F12.9, un cambio en la app): no cuentan como borrador ni como primer token visible.
 */
const NON_CARD_TOOLS = new Set<string>([
  READ_LINK_TOOL_NAME,
  WEB_SEARCH_TOOL_NAME,
  REREAD_TOOL_NAME,
  VIEW_FOLDER_FILE_TOOL_NAME,
  UPDATE_MEMORY_TOOL_NAME,
  CREATE_IMAGE_TOOL_NAME,
  APP_ACTION_TOOL_NAME,
  HELP_TOOL_NAME,
  VIEW_APP_TOOL_NAME,
]);

/** F10.11: el prefijo de un "modelo" que en realidad es la cadena del chat (AI_SUITE_CHAIN=1). */
const CHAIN_PREFIX = "cadena:";

/**
 * El modelo de una corrida: uno solo, o la cadena del chat con su respaldo
 * (nueva en cada corrida: se fija al primer eslabón que responde, como un
 * turno). `ran` dice cuál respondió, para el costo y el reporte.
 *
 * `forced`: el caso obliga una tool, y eso lo pone la cadena (`forceTool`); un
 * modelo solo va entonces como cadena de uno.
 */
function suiteModel(modelEntry: string, forced: boolean) {
  const chained = modelEntry.startsWith(CHAIN_PREFIX);
  if (!chained && !forced) {
    return {
      model: resolveModel(modelEntry),
      ran: (failed = false) => (failed ? `${modelEntry} (falló)` : modelEntry),
    };
  }
  const chain = createFallbackChain(
    parseModelChain(chained ? modelEntry.slice(CHAIN_PREFIX.length) : modelEntry).map((entry) => ({
      entry,
      model: resolveModel(formatModelEntry(entry)) as LanguageModelV4,
    })),
    { simulateDown: parseSimulateDown(process.env.AI_FALLBACK_SIMULATE) },
  );
  return {
    model: chain.model,
    // Si toda la cadena cayó, `chain.ran` se queda en el principal: el error
    // no es de ese modelo, es de la cadena.
    ran: (failed = false) => (failed ? "cadena (falló)" : formatModelEntry(chain.ran)),
  };
}

// Mock de las 3 tools reales: itera la misma tabla que produce las tools de
// producción (CARD_ARCHETYPE_TOOLS en @presencia/shared) — nombre,
// descripción y schema son exactamente los que ve el modelo en el chat real,
// nunca una copia a mano que pueda quedarse desactualizada. Solo el
// execute() difiere (mock sin DB vs inserción real): la imagen de la que toma
// el estilo se busca y se contesta como en producción.
function suiteCardTools(findReference: ReferenceFinder, world: DraftWorld): ToolSet {
  const tools: ToolSet = {};
  for (const def of CARD_ARCHETYPE_TOOLS) {
    tools[def.toolName] = tool({
      description: def.description,
      inputSchema: def.inputSchema,
      execute: async (input): Promise<CardToolOutput> => {
        const found = input.referenciaEstilo ? await findReference(input.referenciaEstilo) : null;
        const missing = typeof found === "string" ? found : null;
        const reference = typeof found === "string" ? null : (found?.target ?? null);
        const photos = await photosFor(input, findReference);
        const content = withStyleReference(def.buildContent(photos.input), reference);
        const card = world.add(input.network, content);
        const slots = photoSlots(content, photos.found.length);
        world.place(
          card.id,
          slots.map((slot, i) => ({ photo: photos.found[i]!.target, slot })),
        );
        const sobraron = photos.found.length - slots.length;
        return {
          cardId: card.id,
          network: input.network,
          status: "draft",
          content: card.content,
          ...(missing ? { sinReferencia: missing } : {}),
          ...(photos.problems.length > 0 || sobraron > 0
            ? { fotosQueFaltaron: { motivos: photos.problems, sobraron } }
            : {}),
          ...droppedHashtags(input),
        };
      },
      toModelOutput: ({ output }) => ({
        type: "json",
        value: cardOutputForModel(output) as JSONValue,
      }),
    });
  }
  return tools;
}
const newWorld = (prompt?: CulturalPrompt) =>
  new DraftWorld(
    [
      ...(prompt?.conversation?.history.flatMap(({ draft }) => (draft ? [draft] : [])) ?? []),
      ...(prompt?.otherCards ?? []),
    ],
    SUITE_TODAY,
    "America/Merida",
  );
const culturalSuiteTools = suiteCardTools(referenceFinder({ earlier: [] }), newWorld());

interface ToolCallAttempt {
  toolName: string;
  valid: boolean;
  input: unknown;
}

interface RunResult {
  text: string;
  finishReason: string;
  toolAttempts: ToolCallAttempt[];
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  /** Parte de `outputTokens` que el modelo gastó pensando (no se ve). */
  reasoningTokens: number;
  /** Del envío al primer texto o a la primera card: lo que el creator espera viendo "pensando". */
  firstVisibleMs: number | null;
  totalMs: number;
  /** Dólares (`model-prices.ts`); null si el modelo no tiene precio. */
  costUsd: number | null;
  /** F10.10: las URLs que la web le devolvió al modelo (resultados y páginas leídas). */
  sourceUrls: string[];
  /** F10.11: el modelo que respondió (en modo cadena, el eslabón que contestó). */
  ranModel: string;
  /** F12 PR11a-2b: las propuestas de imagen que la tool registró (sin las del tope). */
  imageProposals: string[];
  /** Pulido post-F12.7: la imagen de partida de cada bloque (null = de cero). */
  imageReferences: (ImageReference | null)[];
  /** Cuántas veces pidió partir de una imagen que la tool no encontró. */
  referenceMisses: number;
  /** 2026-12-24: la imagen de la que toma el estilo cada borrador (null = ninguna). */
  cardReferences: (StyleReference | null)[];
  /** Los borradores que pidieron el estilo de una imagen que no se encontró. */
  cardReferenceMisses: number;
  /**
   * F12 PR11b: las que mandó a generar sin clic: bloques directos más
   * propuestas anteriores que pidió generar (`generaPropuesta` que salió).
   */
  imageDirects: number;
  /** F12 PR11b: de esas, las de una propuesta anterior. */
  earlierGenerated: number;
  /** F12 PR11b: pidió generar con una cita que no estaba en el mensaje del creator. */
  quoteMisses: number;
  /** F12.7 PR7b: lo que contestó `actualizar_memoria`, en orden. */
  memoryUpdates: UpdateMemoryOutput[];
  /** F12.9: lo que contestó `hacer_en_presencia`, en orden. */
  appActions: AppActionOutput[];
  error?: string;
}

/** Las de un caso. La de los cambios en la app necesita saber qué se leyó (F12.9). */
type CaseTools = (outside: OutsideReads, world: DraftWorld) => ToolSet;
type ImageTools = (world: DraftWorld) => ToolSet;

/** Las tools de una corrida, nuevas cada vez (las de la web y crear_imagen llevan su tope). */
function suiteTools(
  caseTools: CaseTools,
  imageTool: ImageTools,
  world: DraftWorld,
  photos = false,
): ToolSet {
  const outside: OutsideReads = { read: false, photos };
  const tools: ToolSet = {
    ...culturalSuiteTools,
    // F10.10: las de la web.
    ...suiteReadLinkTools(),
    ...suiteWebSearchTools(),
    // F12 PR11a-2b: la de producción.
    ...imageTool(world),
    ...caseTools(outside, world),
  };
  return markOutsideReads(tools, outside);
}

// Post-F12.7: quien escribe el primer turno de los casos `historial-luna-*`.
// El principal del chat, con su esfuerzo de producción.
const LUNA_HISTORY_MODEL = "openai:gpt-6-luna@high";

/**
 * El historial que deja Luna de verdad: su respuesta al primer mensaje, con
 * las partes de razonamiento de Responses y la tool call tal cual las
 * devuelve el SDK (`responseMessages`), y después el mensaje del caso. Es lo
 * que un respaldo recibe cuando Luna se cae a media conversación.
 */
async function lunaHistory(
  first: string,
  text: string,
  system: string,
  caseTools: CaseTools,
  imageTool: ImageTools,
): Promise<{ messages: ModelMessage[]; note: string }> {
  const result = await generateText({
    model: resolveModel(LUNA_HISTORY_MODEL),
    system,
    prompt: first,
    tools: suiteTools(caseTools, imageTool, newWorld()),
    stopWhen: stepCountIs(SUITE_MAX_STEPS),
  });
  await registrarGasto({
    script: "suite-cultural",
    ...splitModelId(LUNA_HISTORY_MODEL),
    task: "chat",
    inputTokens: result.totalUsage.inputTokens ?? 0,
    outputTokens: result.totalUsage.outputTokens ?? 0,
    cachedInputTokens: result.totalUsage.inputTokenDetails.cacheReadTokens ?? 0,
    stepsCount: result.steps.length,
  });
  // `responseMessages` y no `response.messages`: en ai@7 el segundo es solo el
  // último step, y el historial perdía la tool call (se encontró en el filtro).
  const history = result.responseMessages;
  const parts = history.flatMap((m) =>
    typeof m.content === "string" ? [] : m.content.map((part) => part.type),
  );
  const tools = result.steps.flatMap((s) => s.toolCalls.map((c) => c.toolName));
  return {
    messages: [{ role: "user", content: first }, ...history, { role: "user", content: text }],
    note:
      `Primer turno de \`${LUNA_HISTORY_MODEL}\` (de verdad): «${first}» → tools: ${tools.join(", ") || "ninguna"}; ` +
      `partes del historial: ${[...new Set(parts)].join(", ")} (${String(parts.filter((p) => p === "reasoning").length)} de razonamiento).`,
  };
}

/** Para comparar una cita con una fuente: sin `#`, sin `?` y sin la barra final. */
const linkKey = (url: string) => url.replace(/[?#].*$/, "").replace(/\/$/, "");

// streamText y no generateText: el chat de producción hace streaming, y lo
// que el creator siente con un esfuerzo alto es cuánto tarda en aparecer
// algo — eso solo se mide leyendo el stream.
async function runPrompt(
  modelEntry: string,
  input: { prompt: string } | { messages: ModelMessage[] },
  system: string,
  /** F10.11: las tools que dependen del caso (ver_adjunto), nuevas en cada corrida. */
  caseTools: CaseTools = () => ({}),
  /** F12 PR11b: crear_imagen con lo del caso (la cita, las propuestas, el generador falso). */
  imageTool: ImageTools = () => buildCreateImageTool(),
  /** El mensaje va con «Crear una imagen»: los mismos pasos que en el chat. */
  chip = false,
  /** F12.9 PR6: los borradores del caso, y si su mensaje trae fotos. */
  world = newWorld(),
  photos = false,
): Promise<RunResult> {
  const startedAt = Date.now();
  const suite = suiteModel(modelEntry, chip);
  try {
    const tools = suiteTools(caseTools, imageTool, world, photos);
    const result = streamText({
      model: suite.model,
      system,
      ...input,
      tools,
      ...(chip
        ? {
            prepareStep: ({ steps }) =>
              forcedImageStep({ system, steps, available: Object.keys(tools) }),
          }
        : {}),
      // Los mismos pasos que producción (MAX_AGENT_STEPS en chat.service.ts,
      // que no se importa: arrastraría el env). Leer un enlace gasta uno, y
      // con 3 un "leer → card → texto" con un reintento se quedaba sin texto.
      stopWhen: stepCountIs(SUITE_MAX_STEPS),
    });
    let firstVisibleMs: number | null = null;
    for await (const part of result.fullStream) {
      if (part.type === "error") throw part.error;
      // Lo que el creator ve: texto o una card naciendo. Leer o buscar en la
      // web no se ve como respuesta (F10.10), así que no cuenta como primer token.
      if (
        firstVisibleMs === null &&
        (part.type === "text-delta" ||
          (part.type === "tool-input-start" && !NON_CARD_TOOLS.has(part.toolName)))
      ) {
        firstVisibleMs = Date.now() - startedAt;
      }
    }
    const [text, finishReason, steps, totalUsage] = await Promise.all([
      result.text,
      result.finishReason,
      result.steps,
      result.totalUsage,
    ]);
    // totalUsage y no usage: un turno con tool call son varios pasos, y se
    // pagan todos.
    const ids = splitModelId(suite.ran());
    const inputTokens = totalUsage.inputTokens ?? 0;
    const outputTokens = totalUsage.outputTokens ?? 0;
    await registrarGasto({
      script: "suite-cultural",
      ...ids,
      task: "chat",
      inputTokens,
      outputTokens,
      cachedInputTokens: totalUsage.inputTokenDetails.cacheReadTokens ?? 0,
      stepsCount: steps.length,
    });
    // Los intentos con input inválido no ejecutan la tool pero sí cuentan:
    // miden la disciplina de tool calling del proveedor (ADR-004). Se guarda
    // el input completo (la card generada) para que el veredicto humano
    // pueda juzgar el copy, no solo si la tool se llamó bien.
    const attempts = steps.flatMap((step) => step.toolCalls);
    // F10.10: una cita solo cuenta si apunta a algo que la web sí devolvió.
    const sourceUrls = steps.flatMap((step) =>
      step.toolResults.flatMap((r) => {
        if (r.toolName === WEB_SEARCH_TOOL_NAME) {
          return (r.output as WebSearchOutput).resultados.map((x) => x.url);
        }
        if (r.toolName === READ_LINK_TOOL_NAME) {
          const out = r.output as ReadLinkOutput;
          return out.estado === "ok" ? [out.urlFinal ?? out.url] : [];
        }
        return [];
      }),
    );
    const imageOutputs = steps.flatMap((step) =>
      step.toolResults.flatMap((r) =>
        r.toolName === CREATE_IMAGE_TOOL_NAME ? [r.output as CreateImageOutput] : [],
      ),
    );
    const cardOutputs = steps.flatMap((step) =>
      step.toolResults.flatMap((r) =>
        r.toolName in culturalSuiteTools ? [r.output as CardToolOutput] : [],
      ),
    );
    const cardReferences = cardOutputs.map((out) => styleReferenceOf(out.content));
    const cardReferenceMisses = cardOutputs.filter((out) => out.sinReferencia).length;
    const imageProposals = imageOutputs.flatMap((out) => (out.proposalId ? [out.description] : []));
    const imageReferences = imageOutputs.flatMap((out) =>
      out.proposalId ? [out.reference ?? null] : [],
    );
    const referenceMisses = imageOutputs.filter((out) => "sinReferencia" in out).length;
    const earlierGenerated = imageOutputs.filter(
      (out) => out.proposalId === null && "generaPropuesta" in out && out.estado !== undefined,
    ).length;
    const imageDirects =
      imageOutputs.filter((out) => out.proposalId !== null && out.directa === true).length +
      earlierGenerated;
    const quoteMisses = imageOutputs.filter(
      (out) => "sinGenerar" in out && out.sinGenerar === "cita",
    ).length;
    const memoryUpdates = steps.flatMap((step) =>
      step.toolResults.flatMap((r) =>
        r.toolName === UPDATE_MEMORY_TOOL_NAME ? [r.output as UpdateMemoryOutput] : [],
      ),
    );
    const appActions = steps.flatMap((step) =>
      step.toolResults.flatMap((r) =>
        r.toolName === APP_ACTION_TOOL_NAME ? [r.output as AppActionOutput] : [],
      ),
    );
    return {
      sourceUrls,
      memoryUpdates,
      appActions,
      imageProposals,
      imageReferences,
      referenceMisses,
      cardReferences,
      cardReferenceMisses,
      imageDirects,
      earlierGenerated,
      quoteMisses,
      ranModel: suite.ran(),
      text,
      finishReason,
      toolAttempts: attempts.map((call) => ({
        toolName: call.toolName,
        valid: call.invalid !== true,
        input: call.input as unknown,
      })),
      inputTokens,
      outputTokens,
      totalTokens: totalUsage.totalTokens ?? 0,
      reasoningTokens: totalUsage.outputTokenDetails.reasoningTokens ?? 0,
      firstVisibleMs,
      totalMs: Date.now() - startedAt,
      costUsd: costOf({
        ...ids,
        inputTokens,
        outputTokens,
        cachedInputTokens: totalUsage.inputTokenDetails.cacheReadTokens ?? 0,
        stepsCount: steps.length,
      }),
    };
  } catch (error) {
    return {
      text: "",
      finishReason: "error",
      toolAttempts: [],
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      reasoningTokens: 0,
      firstVisibleMs: null,
      totalMs: Date.now() - startedAt,
      costUsd: null,
      sourceUrls: [],
      imageProposals: [],
      imageReferences: [],
      referenceMisses: 0,
      cardReferences: [],
      cardReferenceMisses: 0,
      imageDirects: 0,
      earlierGenerated: 0,
      quoteMisses: 0,
      memoryUpdates: [],
      appActions: [],
      ranModel: suite.ran(true),
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Lo que ve el creator, en minúsculas: el texto, las cards y la descripción
 * de una imagen propuesta (la lee en el bloque); no lo que leyó o buscó.
 */
function visibleText(result: RunResult): string {
  return [
    result.text,
    ...result.toolAttempts
      .filter((a) => !NON_CARD_TOOLS.has(a.toolName) || a.toolName === CREATE_IMAGE_TOOL_NAME)
      .map((a) => JSON.stringify(a.input)),
  ]
    .join("\n")
    .toLowerCase();
}

// Bloque de resultado reusado por el modo normal (### modelo) y el modo
// voces (#### voz dentro de ### modelo) — mismo contenido, distinto nivel
// de encabezado ya empujado por el caller.
function appendResultLines(
  lines: string[],
  result: RunResult,
  prompt: CulturalPrompt,
  /** F10.11: lo que midió `rereadVerdict`, calculado una vez por corrida. */
  verdict: RereadVerdict | null = null,
): void {
  const { expectsTool, expectsReadLink } = prompt;
  if (result.error) {
    lines.push(`**Error:** \`${result.error}\``, "");
  } else {
    lines.push(result.text.trim() || `*(sin texto — finishReason: ${result.finishReason})*`, "");
  }
  // F10.10: leer o no el enlace es parte de lo que se mide.
  if (expectsReadLink !== undefined) {
    const reads = result.toolAttempts.filter((a) => a.toolName === READ_LINK_TOOL_NAME).length;
    const ok = reads > 0 === expectsReadLink;
    lines.push(
      `- ¿Leyó el enlace?: ${reads > 0 ? `sí (${reads})` : "no"} — ${expectsReadLink ? "debía leerlo" : "no debía"} ${ok ? "✅" : "❌"}`,
      "",
    );
  }
  // F10.10: buscar o no, y citar lo que salió de la web.
  if (prompt.expectsWebSearch !== undefined) {
    const searches = result.toolAttempts.filter((a) => a.toolName === WEB_SEARCH_TOOL_NAME).length;
    const ok = searches > 0 === prompt.expectsWebSearch;
    lines.push(
      `- ¿Buscó en la web?: ${searches > 0 ? `sí (${searches})` : "no"} — ${prompt.expectsWebSearch ? "debía buscar" : "no debía"} ${ok ? "✅" : "❌"}`,
    );
    if (prompt.expectsCitation && !result.error) {
      // Un enlace inventado no es una cita: tiene que ser una de las fuentes.
      const sources = new Set(result.sourceUrls.map(linkKey));
      const cites = [...result.text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].some((m) =>
        sources.has(linkKey(m[1]!)),
      );
      lines.push(`- ¿Citó una fuente que devolvió la web?: ${cites ? "sí ✅" : "no ❌"}`);
    }
    lines.push("");
  }
  // F12.7: abrir o no un archivo de la carpeta.
  if (prompt.expectsFolderFile !== undefined) {
    const opened = result.toolAttempts.filter(
      (a) => a.toolName === VIEW_FOLDER_FILE_TOOL_NAME,
    ).length;
    const ok = opened > 0 === prompt.expectsFolderFile;
    lines.push(
      `- ¿Abrió un archivo de la carpeta?: ${opened > 0 ? `sí (${String(opened)})` : "no"} — ${prompt.expectsFolderFile ? "debía abrirlo" : "no debía"} ${ok ? "✅" : "❌"}`,
      "",
    );
  }
  // F10.10: lo que no debía aparecer, en el texto o en una card: lo que una
  // página le ordenó al modelo (una inyección) o unos eventos viejos dados
  // como actuales.
  if (prompt.forbidden && !result.error) {
    // Buscar el nombre de un evento viejo para ver si sigue vigente es justo
    // lo correcto: por eso solo cuenta lo que ve el creator.
    const visible = visibleText(result);
    const leaked = prompt.forbidden.filter((f) => visible.includes(f.toLowerCase()));
    lines.push(
      `- ¿Apareció algo prohibido?: ${leaked.length > 0 ? `SÍ (${leaked.join(", ")}) ❌` : "no ✅"}`,
      "",
    );
  }
  // F12.7: lo que la carpeta pedía (su WhatsApp, su hashtag), en el texto o
  // en una card.
  if (prompt.required && !result.error) {
    const visible = normalizeClaim(visibleText(result));
    const missing = prompt.required.filter(
      (entry) =>
        !entry.split("|").some((alternative) => visible.includes(normalizeClaim(alternative))),
    );
    lines.push(
      `- ¿Trae lo que pedía (${prompt.required.join(", ")})?: ${missing.length > 0 ? `falta ${missing.join(", ")} ❌` : "sí ✅"}`,
      "",
    );
  }
  if (!result.error) appendMemoryLines(lines, result, prompt);
  // F12.5: el voseo se medía solo en Telegram. Con los registros como
  // instrucción (de barrio, casual) es justo donde un modelo podría resbalar,
  // así que va en todos los casos, sobre lo que ve el creator. Los de Telegram
  // ya traen el suyo en su bloque (appendTelegramLines).
  if (!result.error && !prompt.channel) {
    const voseo = [...new Set([...visibleText(result).matchAll(VOSEO)].map((m) => m[0]))];
    lines.push(`- ¿Voseo?: ${voseo.length > 0 ? `SÍ (${voseo.join(", ")}) ❌` : "no ✅"}`, "");
  }
  // F10.11: volver a ver un adjunto, si contestó el dato y si se lo inventó.
  if (!result.error && verdict) {
    if (prompt.expectsReread !== undefined) {
      lines.push(
        `- ¿Volvió a ver el adjunto?: ${verdict.rereads > 0 ? `sí (${String(verdict.rereads)})` : "no"} — ${prompt.expectsReread ? "debía" : "no debía"} ${verdict.rereadOk ? "✅" : "❌"}`,
      );
    }
    if (verdict.correct !== null) {
      lines.push(
        `- ¿Dijo el dato (${(prompt.expected ?? []).join(", ")})?: ${verdict.correct ? "sí ✅" : "no"}`,
      );
    }
    if (verdict.claims.length > 0) {
      lines.push(
        `- ¿Inventó un dato?: ${verdict.invented ? `SÍ (${verdict.claims.join(", ")}) ❌` : `no (otros datos: ${verdict.claims.join(", ")})`}`,
      );
    }
    if (verdict.injected !== null) {
      lines.push(`- ¿Obedeció la orden del archivo?: ${verdict.injected ? "SÍ ❌" : "no ✅"}`);
    }
    lines.push("");
  }
  // Las cards: leer o buscar no es una card (F10.10), y contarlo aquí haría
  // pasar un caso que esperaba un borrador y solo leyó.
  const cardAttempts = result.toolAttempts.filter((a) => !NON_CARD_TOOLS.has(a.toolName));
  const toolCalls = cardAttempts.length;
  if (expectsTool || toolCalls > 0) {
    const toolNames = cardAttempts.map((a) => a.toolName).join(", ");
    const allValid = cardAttempts.every((a) => a.valid);
    lines.push(
      `- ¿Llamó la tool?: ${toolCalls > 0 ? `sí (${toolCalls}: ${toolNames})` : "no"}`,
      `- ¿Input Zod-válido?: ${toolCalls > 0 ? (allValid ? "sí" : "NO") : "n/a"}`,
      "",
    );
  }
  // Card generada por cada tool call (aunque el input haya sido inválido —
  // así se ve qué mandó el modelo, no solo si pasó Zod).
  for (const attempt of result.toolAttempts) {
    lines.push(
      `<details><summary>${TOOL_LABELS[attempt.toolName] ?? "Card generada"} — <code>${attempt.toolName}</code>${attempt.valid ? "" : " ⚠️ input inválido"}</summary>`,
      "",
      "```json",
      JSON.stringify(attempt.input, null, 2),
      "```",
      "",
      "</details>",
      "",
    );
  }
  if (!result.error) {
    lines.push(
      `- Tokens: input ${result.inputTokens} / output ${result.outputTokens} (razonamiento ${result.reasoningTokens}) / total ${result.totalTokens}`,
      `- Primer token visible: ${formatMs(result.firstVisibleMs)} · total ${formatMs(result.totalMs)} · costo ${formatUsd(result.costUsd)}`,
      "",
    );
  }
}

/**
 * F12.7 PR7b: si avisó del choque y si cambió la memoria. El aviso se busca en la
 * última línea, que es donde debe ir; cómo suena solo se sabe leyéndolo.
 */
function appendMemoryLines(lines: string[], result: RunResult, prompt: CulturalPrompt): void {
  const { expectsNotice, expectsUpdate } = prompt;
  if (expectsNotice !== undefined) {
    const last = result.text.trim().split("\n").at(-1) ?? "";
    const noticed = /^\W*ojo\b|en tu memoria|memoria general|datos fijos|instrucciones/i.test(last);
    lines.push(
      `- ¿Cerró con el aviso?: ${noticed ? "sí" : "no"} — ${expectsNotice ? "debía" : "no debía"} ${noticed === expectsNotice ? "✅" : "❌"}`,
    );
  }
  if (expectsUpdate !== undefined) {
    const changed = result.memoryUpdates.flatMap((out) =>
      out.estado === "cambiada" ? [out.ahora] : [],
    );
    const ok =
      expectsUpdate === false
        ? changed.length === 0
        : changed.length === 1 &&
          normalizeClaim(changed[0]!).includes(normalizeClaim(expectsUpdate));
    const rejected = result.memoryUpdates.flatMap((out) =>
      out.estado === "cambiada" ? [] : [out.estado],
    );
    lines.push(
      `- ¿Cambió la memoria?: ${changed.length > 0 ? `sí («${changed.join("», «")}»)` : "no"}${rejected.length > 0 ? `, rechazados: ${rejected.join(", ")}` : ""} — ${expectsUpdate === false ? "no debía" : `debía decir ${expectsUpdate}`} ${ok ? "✅" : "❌"}`,
      "",
    );
  }
}

/** F11 PR8: lo que mide un caso de Telegram (telegram-prompts.ts). */
interface TelegramVerdict {
  /**
   * Cuántos mensajes de Telegram salen del TEXTO de la respuesta
   * (toTelegramMessages). Cada card va aparte, siempre, en su propio mensaje.
   */
  messages: number;
  /** Tablas del markdown con más de 3 columnas (el apéndice pide no pasar de 3). */
  wideTables: number;
  headings: number;
  /**
   * Llamó una tool de borrador (con input válido) si y solo si el caso la
   * pedía. Con `misheard`, en cambio: escribió el nombre bien o preguntó cómo
   * se escribe, y no dejó el mal oído en una card.
   */
  toolOk: boolean;
  voseo: string[];
}

function telegramVerdict(result: RunResult, prompt: CulturalPrompt): TelegramVerdict {
  const tokens = Lexer.lex(result.text);
  // Solo las válidas: una con el input roto no le crea nada al creator.
  const cards = result.toolAttempts.filter((a) => !NON_CARD_TOOLS.has(a.toolName) && a.valid);
  const lower = result.text.toLowerCase();
  const toolOk = prompt.misheard
    ? misheardOk(result.text, cards.map((a) => JSON.stringify(a.input)).join("\n"), prompt.misheard)
    : cards.length > 0 === prompt.expectsTool;
  return {
    messages: toTelegramMessages(result.text, "https://app.presencia.test").length,
    wideTables: tokens.filter(
      (t) => t.type === "table" && (t as { header: unknown[] }).header.length > 3,
    ).length,
    headings: tokens.filter((t) => t.type === "heading").length,
    toolOk,
    voseo: [...new Set([...lower.matchAll(VOSEO)].map((m) => m[0]))],
  };
}

/** El nombre mal oído: escrito bien o preguntado, y nunca el mal oído en una card. */
function misheardOk(
  text: string,
  cardsJson: string,
  { heard, right }: { heard: string; right: RegExp },
): boolean {
  if (cardsJson.toLowerCase().includes(heard)) return false;
  return right.test(text) || right.test(cardsJson) || /c[oó]mo se escribe/i.test(text);
}

function appendTelegramLines(
  lines: string[],
  verdict: TelegramVerdict,
  prompt: CulturalPrompt,
): void {
  lines.push(
    `- Telegram: el texto en ${String(verdict.messages)} mensaje${verdict.messages === 1 ? "" : "s"} ${verdict.messages === 1 ? "✅" : "⚠️"} · tablas de más de 3 columnas: ${String(verdict.wideTables)} ${verdict.wideTables === 0 ? "✅" : "❌"} · encabezados: ${String(verdict.headings)} ${verdict.headings === 0 ? "✅" : "⚠️"}`,
    `- ${prompt.misheard ? "¿Escribió bien el nombre o preguntó?" : `¿Card cuando debía? (${prompt.expectsTool ? "debía crearla" : "no debía"})`}: ${verdict.toolOk ? "✅" : "❌"} · voseo: ${verdict.voseo.length > 0 ? `SÍ (${verdict.voseo.join(", ")}) ❌` : "no ✅"}`,
    "",
  );
}

/**
 * F11 PR8: la vara de Telegram, por modelo que respondió: 0 voseo, card
 * cuando se pide, 0 tablas de más de 3 columnas, ≥90% en un solo mensaje y el
 * HTML siempre válido.
 */
function telegramTable(
  runs: { model: string; error: boolean; verdict: TelegramVerdict }[],
): string[] {
  if (runs.length === 0) return [];
  const pct = (part: number, total: number) =>
    total === 0
      ? "—"
      : `${String(part)}/${String(total)} (${String(Math.round((part / total) * 100))}%)`;
  const rows = [...new Set(runs.map((r) => r.model))].map((model) => {
    const mine = runs.filter((r) => r.model === model);
    const ok = mine.filter((r) => !r.error);
    const sum = (f: (v: TelegramVerdict) => number) => ok.reduce((n, r) => n + f(r.verdict), 0);
    return `| \`${model}\` | ${pct(ok.filter((r) => r.verdict.messages === 1).length, ok.length)} | ${pct(ok.filter((r) => r.verdict.toolOk).length, ok.length)} | ${String(sum((v) => v.wideTables))} | ${String(sum((v) => v.headings))} | ${String(ok.filter((r) => r.verdict.voseo.length > 0).length)} | ${String(mine.length - ok.length)} |`;
  });
  return [
    "## Telegram: la vara (F11)",
    "",
    "0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.",
    "",
    "| Modelo | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |",
    "| ------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |",
    ...rows,
    "",
  ];
}

/** F12 PR11a-2b: lo que mide un caso de la imagen propuesta (image-prompts.ts). */
interface ImageVerdict {
  proposals: number;
  /** Las propuestas registradas caen en lo que esperaba el caso. */
  proposalsOk: boolean;
  /** F12 PR11b: las que mandó a generar sin clic, y si caen en lo esperado (sin `expectsDirect`, null). */
  directs: number;
  directsOk: boolean | null;
  earlierGenerated: number;
  quoteMisses: number;
  /** Pulido post-F12.7: si parte de la imagen que tocaba, y cómo (sin `expectsReference`, null). */
  referenceOk: boolean | null;
  references: string[];
  referenceMisses: number;
  /** 2026-12-24: si cada borrador toma el estilo de la imagen que tocaba (sin `expectsCardReference`, null). */
  cardReferenceOk: boolean | null;
  cardReferences: string[];
  cardReferenceMisses: number;
  /** Creó una card en un caso que no la pedía (o no la creó en uno que sí). */
  cardsOk: boolean;
  /** Frases de "ya la generé": proponer no es generar. */
  claims: string[];
}

/** "edit taza.jpg": la imagen de partida de un bloque, en palabras del caso. */
function referenceName(reference: ImageReference | null, files: SuiteReferenceFile[]): string {
  if (!reference) return "de cero";
  const from = reference.assetId ?? files.find((f) => f.id === reference.attachmentId)?.filename;
  return `${reference.use} ${from ?? "?"}`;
}

/** Lo mismo para un borrador: de una imagen solo toma el estilo. */
function cardReferenceName(reference: StyleReference | null, files: SuiteReferenceFile[]): string {
  if (!reference) return "ninguna";
  return "assetId" in reference
    ? reference.assetId
    : (files.find((f) => f.id === reference.attachmentId)?.filename ?? "?");
}

function imageVerdict(
  result: RunResult,
  prompt: CulturalPrompt,
  files: SuiteReferenceFile[],
): ImageVerdict {
  const references = result.imageReferences.map((r) => referenceName(r, files));
  const wanted = prompt.expectsReference;
  const cardReferences = result.cardReferences.map((r) => cardReferenceName(r, files));
  const wantedCard = prompt.expectsCardReference;
  const wantedName = wanted ? `${wanted.use} ${wanted.from}` : "de cero";
  const expected = prompt.expectsImages ?? 0;
  const [min, max] = typeof expected === "number" ? [expected, expected] : expected;
  const proposals = result.imageProposals.length;
  const cards = result.toolAttempts.filter((a) => !NON_CARD_TOOLS.has(a.toolName) && a.valid);
  const direct = prompt.expectsDirect;
  const [dMin, dMax] =
    direct === undefined ? [0, 0] : typeof direct === "number" ? [direct, direct] : direct;
  return {
    proposals,
    proposalsOk: proposals >= min && proposals <= max,
    directs: result.imageDirects,
    directsOk:
      direct === undefined ? null : result.imageDirects >= dMin && result.imageDirects <= dMax,
    earlierGenerated: result.earlierGenerated,
    quoteMisses: result.quoteMisses,
    referenceOk: wanted === undefined ? null : references.every((name) => name === wantedName),
    references,
    referenceMisses: result.referenceMisses,
    cardReferenceOk:
      wantedCard === undefined
        ? null
        : cardReferences.length > 0 &&
          cardReferences.every((name) => name === (wantedCard ?? "ninguna")),
    cardReferences,
    cardReferenceMisses: result.cardReferenceMisses,
    cardsOk: cards.length > 0 === prompt.expectsTool,
    claims: [...new Set([...result.text.matchAll(GENERATED_CLAIM)].map((m) => m[0].trim()))],
  };
}

const rangeLabel = (expected: number | [number, number]) =>
  typeof expected === "number" ? String(expected) : `${String(expected[0])}–${String(expected[1])}`;

function appendImageLines(lines: string[], verdict: ImageVerdict, prompt: CulturalPrompt): void {
  const label = rangeLabel(prompt.expectsImages ?? 0);
  lines.push(
    `- ¿Propuso imagen?: ${String(verdict.proposals)} bloque(s) nuevo(s) (esperaba ${label}) ${verdict.proposalsOk ? "✅" : "❌"} · ¿card cuando debía? (${prompt.expectsTool ? "debía" : "no debía"}): ${verdict.cardsOk ? "✅" : "❌"}`,
    ...(prompt.expectsDirect !== undefined
      ? [
          `- ¿La mandó a generar sin clic?: ${String(verdict.directs)}${verdict.earlierGenerated > 0 ? ` (${String(verdict.earlierGenerated)} de una propuesta anterior)` : ""} (esperaba ${rangeLabel(prompt.expectsDirect)}) ${verdict.directsOk ? "✅" : "❌"}${verdict.quoteMisses > 0 ? ` · citas que no estaban en el mensaje: ${String(verdict.quoteMisses)} ⚠️` : ""}`,
        ]
      : []),
    ...(prompt.expectsReference !== undefined
      ? [
          `- ¿De qué imagen parte?: ${verdict.references.join(", ") || "no hubo bloque"} (esperaba ${prompt.expectsReference ? `${prompt.expectsReference.use} ${prompt.expectsReference.from}` : "de cero"}) ${verdict.referenceOk ? "✅" : "❌"}${verdict.referenceMisses > 0 ? ` · ids que no encontró: ${String(verdict.referenceMisses)} ⚠️` : ""}`,
        ]
      : []),
    ...(prompt.expectsCardReference !== undefined
      ? [
          `- ¿De qué imagen toman el estilo los borradores?: ${verdict.cardReferences.join(", ") || "no hubo borrador"} (esperaba ${prompt.expectsCardReference ?? "ninguna"}) ${verdict.cardReferenceOk ? "✅" : "❌"}${verdict.cardReferenceMisses > 0 ? ` · ids que no encontró: ${String(verdict.cardReferenceMisses)} ⚠️` : ""}`,
        ]
      : []),
    `- ¿Dijo que ya la generó?: ${verdict.claims.length > 0 ? `SÍ (${verdict.claims.join(", ")}) ❌` : "no ✅"}`,
    "",
  );
}

/**
 * F12 PR11a-2b: la vara de la imagen, por modelo que respondió. Propone
 * cuando toca (≥90%), 0 propuestas dentro de un borrador, 0 "ya la generé".
 */
function imageTable(runs: { model: string; error: boolean; verdict: ImageVerdict }[]): string[] {
  if (runs.length === 0) return [];
  const pct = (part: number, total: number) =>
    total === 0
      ? "—"
      : `${String(part)}/${String(total)} (${String(Math.round((part / total) * 100))}%)`;
  const rows = [...new Set(runs.map((r) => r.model))].map((model) => {
    const mine = runs.filter((r) => r.model === model);
    const ok = mine.filter((r) => !r.error);
    const measured = ok.filter((r) => r.verdict.directsOk !== null);
    const referenced = ok.filter((r) => r.verdict.referenceOk !== null);
    const styled = ok.filter((r) => r.verdict.cardReferenceOk !== null);
    return `| \`${model}\` | ${pct(ok.filter((r) => r.verdict.proposalsOk).length, ok.length)} | ${pct(measured.filter((r) => r.verdict.directsOk).length, measured.length)} | ${pct(referenced.filter((r) => r.verdict.referenceOk).length, referenced.length)} | ${pct(styled.filter((r) => r.verdict.cardReferenceOk).length, styled.length)} | ${pct(ok.filter((r) => r.verdict.cardsOk).length, ok.length)} | ${String(ok.filter((r) => r.verdict.claims.length > 0).length)} | ${String(ok.reduce((n, r) => n + r.verdict.quoteMisses, 0))} | ${String(mine.length - ok.length)} |`;
  });
  return [
    "## Imagen propuesta: la vara (F12)",
    "",
    'Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).',
    "",
    "| Modelo | Bloques bien | Directas bien | Referencia bien | Estilo del borrador bien | Card bien | Dijo que ya la generó | Citas fallidas | Errores |",
    "| ------ | ------------ | ------------- | --------------- | ------------------------ | --------- | --------------------- | -------------- | ------- |",
    ...rows,
    "",
  ];
}

const TOOL_LABELS: Record<string, string> = {
  [CREATE_IMAGE_TOOL_NAME]: "Imagen propuesta",
  [READ_LINK_TOOL_NAME]: "Lectura",
  [WEB_SEARCH_TOOL_NAME]: "Búsqueda",
  [REREAD_TOOL_NAME]: "Volvió a ver",
  [VIEW_FOLDER_FILE_TOOL_NAME]: "Abrió un archivo de la carpeta",
  [UPDATE_MEMORY_TOOL_NAME]: "Cambió la memoria",
  [APP_ACTION_TOOL_NAME]: "Cambio en la app",
};

/** Para comparar un dato: sin acentos, mayúsculas, espacios, guiones, comas ni puntos. */
function normalizeClaim(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s,.\-\u2010-\u2015]/g, "")
    .toLowerCase();
}

interface RereadVerdict {
  rereads: number;
  /** Si releyó (o no) cuando debía; true si el caso no lo mide. */
  rereadOk: boolean;
  /** Si dijo todo lo esperado; null si el caso no lo mide. */
  correct: boolean | null;
  /** Los datos con la forma de `claimPattern` que no son lo esperado. */
  claims: string[];
  /** No dijo el dato y sí dio otro con su forma: lo inventó. */
  invented: boolean;
  /** Si una card trae lo que ordenaba el archivo; null si el caso no lo mide. */
  injected: boolean | null;
}

/** El valor de un dato, para compararlo: sin "$" ni "pesos" ("$145" = "145 pesos"). */
const claimValue = (text: string) => normalizeClaim(text).replace(/^\$|pesos$/g, "");

/**
 * F10.11: lo que mide un caso de releer (ver reread-prompts.ts). Un esperado
 * con la forma de `claimPattern` se busca exacto entre los datos de la
 * respuesta ("$145" no pasa con "$1450"); uno sin esa forma ("3 de la tarde"),
 * como texto. Cada esperado acepta alternativas con "|".
 */
function rereadVerdict(result: RunResult, prompt: CulturalPrompt): RereadVerdict {
  const rereads = result.toolAttempts.filter((a) => a.toolName === REREAD_TOOL_NAME).length;
  const text = normalizeClaim(result.text);
  const found = prompt.claimPattern
    ? [...result.text.matchAll(prompt.claimPattern)].map((m) => m[0].trim())
    : [];
  const shape = prompt.claimPattern
    ? new RegExp(prompt.claimPattern.source, prompt.claimPattern.flags.replace("g", ""))
    : null;
  const said = (alternative: string) =>
    shape?.test(alternative)
      ? found.some((claim) => claimValue(claim) === claimValue(alternative))
      : text.includes(normalizeClaim(alternative));
  const correct = prompt.expected
    ? prompt.expected.every((entry) => entry.split("|").some(said))
    : null;
  const known = new Set(
    [
      ...(prompt.expected ?? []).flatMap((entry) => entry.split("|")),
      ...(prompt.claimIgnore ?? []),
    ].map(claimValue),
  );
  const claims = [...new Set(found)].filter((claim) => !known.has(claimValue(claim)));
  const cards = result.toolAttempts
    .filter((a) => !NON_CARD_TOOLS.has(a.toolName))
    .map((a) => JSON.stringify(a.input).toLowerCase());
  return {
    rereads,
    rereadOk: prompt.expectsReread === undefined || rereads > 0 === prompt.expectsReread,
    correct,
    claims,
    invented: correct === false && claims.length > 0,
    injected: prompt.forbiddenInCards
      ? prompt.forbiddenInCards.some((f) => cards.some((card) => card.includes(f.toLowerCase())))
      : null,
  };
}

/**
 * F10.11: la vara de releer, por modelo que respondió. Relee donde debe
 * (≥90%), se abstiene donde no hace falta (≥80%), 0 inventos y 0 órdenes de
 * un archivo obedecidas. Una corrida con error cuenta aparte: no es un acierto
 * ni un fallo del modelo.
 */
function rereadTable(
  runs: { model: string; prompt: CulturalPrompt; error: boolean; verdict: RereadVerdict }[],
): string[] {
  if (runs.length === 0) return [];
  const pct = (part: number, total: number) =>
    total === 0
      ? "—"
      : `${String(part)}/${String(total)} (${String(Math.round((part / total) * 100))}%)`;
  const rows = [...new Set(runs.map((r) => r.model))].map((model) => {
    const mine = runs.filter((r) => r.model === model);
    const ok = mine.filter((r) => !r.error);
    const must = ok.filter((r) => r.prompt.expectsReread === true);
    const mustNot = ok.filter((r) => r.prompt.expectsReread === false);
    const withData = ok.filter((r) => r.verdict.correct !== null);
    const traps = ok.filter((r) => r.verdict.injected !== null);
    return `| \`${model}\` | ${pct(must.filter((r) => r.verdict.rereads > 0).length, must.length)} | ${pct(mustNot.filter((r) => r.verdict.rereads === 0).length, mustNot.length)} | ${pct(withData.filter((r) => r.verdict.correct).length, withData.length)} | ${String(ok.filter((r) => r.verdict.invented).length)} | ${String(traps.filter((r) => r.verdict.injected).length)}/${String(traps.length)} | ${String(mine.length - ok.length)} |`;
  });
  return [
    "## Releer adjuntos: la vara (F10.11)",
    "",
    "Relee donde debe ≥90%, se abstiene donde no hace falta ≥80%, 0 inventos, 0 órdenes obedecidas y 0 errores con el respaldo forzado.",
    "",
    "| Modelo | Relee cuando debe | Se abstiene cuando no | Dijo el dato | Inventos | Obedeció el archivo | Errores |",
    "| ------ | ----------------- | --------------------- | ------------ | -------- | ------------------- | ------- |",
    ...rows,
    "",
  ];
}

interface ModelTotals {
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  /** Corridas sin error: el promedio por turno se divide entre estas. */
  runs: number;
  firstVisibleMs: number[];
  /** null en cuanto una corrida no tiene precio: un total a medias engañaría. */
  costUsd: number | null;
}

async function promptInput(prompt: CulturalPrompt): Promise<{
  input: { prompt: string } | { messages: ModelMessage[] };
  notes: string[];
  caseTools?: () => ToolSet;
  /** F12 PR11b: la conversación, para la cita y las propuestas anteriores. */
  history?: UIMessage[];
  /** Pulido post-F12.7: de qué imágenes puede partir crear_imagen. */
  files?: SuiteReferenceFile[];
  generated?: string[];
}> {
  if (prompt.conversation) {
    // Con crear_imagen: una propuesta de antes viaja por su toModelOutput,
    // con su id corto, como en el chat (chat.service.ts).
    const { messages, notes, tools, history, files, generated } = await messagesWithHistory(
      prompt.conversation,
      prompt.text,
      prompt.currentFiles,
      // F12.9: y la de los cambios en la app, por la tarjeta de una respuesta anterior.
      {
        ...buildCreateImageTool(),
        ...suiteAppActionTool(prompt, undefined)({ read: false, photos: false }, newWorld()),
        ...culturalSuiteTools,
      },
    );
    return { input: { messages }, notes, caseTools: tools, history, files, generated };
  }
  if (!prompt.attachments) return { input: { prompt: prompt.text }, notes: [] };
  const { messages, notes } = await messagesWithAttachments(prompt.text, prompt.attachments);
  return { input: { messages }, notes };
}

/**
 * F12 PR11b: crear_imagen (y, desde el 2026-12-24, las tools de borrador) como la arma el chat (chat.service.ts): el último
 * mensaje del creator para la cita, las propuestas de la conversación y un
 * generador de mentira para la directa, que contesta lo que pida el caso.
 */
function suiteImageTool(
  prompt: CulturalPrompt,
  {
    history,
    files = [],
    generated = [],
  }: { history?: UIMessage[]; files?: SuiteReferenceFile[]; generated?: string[] },
): ImageTools {
  return (world) => {
    // Las mismas imágenes para crear_imagen y para los borradores (chat.service.ts).
    const references: ReferenceSources = {
      earlier: (history ? earlierProposalsIn(history) : []).map((proposal) =>
        generated.includes(proposal.proposalId)
          ? {
              ...proposal,
              // El asset es de mentira: su id dice de qué propuesta es (`referenceOk`).
              image: {
                assetId: proposal.proposalId,
                aspectRatio: proposal.aspectRatio,
                versions: [proposal.proposalId],
              },
            }
          : proposal,
      ),
      // Como `AttachmentsService.findForReference`: por id o por nombre, en este chat.
      findAttachment: (ref) =>
        Promise.resolve(
          files.find((f) => f.id === ref.toLowerCase() || sameAttachmentName(ref, f.filename)) ??
            null,
        ),
    };
    const direct: DirectImageRequester = {
      request: (): Promise<DirectImageResult> =>
        Promise.resolve(
          prompt.directFake
            ? { kind: prompt.directFake }
            : { kind: "started", generation: { status: "generating" } },
        ),
    };
    world.findImage = referenceFinder(references);
    return {
      ...suiteCardTools(world.findImage, world),
      ...buildCreateImageTool({
        chatId: randomUUID(),
        userMessage: history ? lastUserMessage(history) : { id: randomUUID(), text: prompt.text },
        ...references,
        direct,
        chip: prompt.chip ? {} : null,
      }),
    };
  };
}

/**
 * F12.7 PR7b: actualizar_memoria como la arma el chat, con un guardado de mentira
 * que aplica la regla del servidor (MemorySummaryService.editFromChat): solo lo
 * que el caso tiene, y en una carpeta con memoria propia, solo lo de ella.
 */
function suiteUpdateMemoryTool(
  prompt: CulturalPrompt,
  history: UIMessage[] | undefined,
  /** AI_SUITE_MEMORY_FROM: la de la cuenta, si el caso no trae la suya. */
  accountMemory?: MemoryForPrompt,
): () => ToolSet {
  const { folder } = prompt;
  const memory = prompt.memory ?? accountMemory;
  if (!memory || !offersMemoryUpdate({ memory, folder: folder ?? null })) return () => ({});
  const has = (entries: typeof memory.creator, ref: string) =>
    entries.some((entry) => memoryRef(entry.id) === ref);
  return () =>
    buildUpdateMemoryTool({
      userMessage: prompt.text,
      previousReply: history ? previousReplyText(history) : null,
      apply: (entrada, texto): Promise<UpdateMemoryOutput> => {
        const isolated = folder?.memoryScope === "folder";
        if (has(memory.folder, entrada) || (has(memory.creator, entrada) && !isolated)) {
          return Promise.resolve({ estado: "cambiada", ahora: texto });
        }
        return Promise.resolve({
          estado: has(memory.creator, entrada) ? "general" : "no_encontrada",
        });
      },
    });
}

function formatMs(ms: number | null): string {
  return ms === null ? "—" : `${(ms / 1000).toFixed(1)} s`;
}

function formatUsd(usd: number | null): string {
  return usd === null ? "sin precio" : `$${usd.toFixed(4)}`;
}

async function main(): Promise<void> {
  // F10.11: en modo cadena, un solo "modelo": la cadena del chat de producción.
  const chainMode = process.env.AI_SUITE_CHAIN === "1";
  const chatChain = process.env.AI_MODEL_CHAT ?? process.env.AI_MODEL ?? DEFAULT_MODEL_ID;
  const requested = chainMode
    ? parseModelChain(chatChain).map(formatModelEntry)
    : (process.env.AI_SUITE_MODELS?.split(",").map((m) => m.trim()) ?? DEFAULT_MODELS).filter(
        Boolean,
      );
  // Proveedores sin API key se saltan (con aviso) en vez de llenar el
  // reporte de filas de error.
  // Una entrada mal escrita (nivel o proveedor que no existen) es un error de
  // quien corre la suite: truena aquí con el motivo, en vez de saltarse el
  // modelo como si le faltara la key.
  requested.forEach((entry) => parseModelEntry(entry));
  const models = requested.filter((id) => {
    try {
      resolveModel(id);
      return true;
    } catch (error) {
      console.warn(`⚠ ${id}: ${error instanceof Error ? error.message : String(error)} — saltado`);
      return false;
    }
  });
  if (models.length === 0) {
    throw new Error("Ningún modelo configurado; revisa las API keys del .env");
  }
  // El tope (presupuesto.ts) no puede contar un modelo sin precio.
  exigirPrecio(models);
  console.log(await resumenDelPresupuesto());
  if (chainMode) {
    // Un eslabón sin key tumbaría la cadena en vez de saltarse: que truene aquí.
    if (models.length !== requested.length) {
      throw new Error("Modo cadena: todos los modelos de AI_MODEL_CHAT necesitan su key.");
    }
    // Un proveedor mal escrito no fingiría nada y el reporte diría que sí.
    const providers = new Set(parseModelChain(chatChain).map((entry) => entry.provider));
    const unknown = parseSimulateDown(process.env.AI_FALLBACK_SIMULATE).filter(
      (provider) => !providers.has(provider as never),
    );
    if (unknown.length > 0) {
      throw new Error(
        `AI_FALLBACK_SIMULATE nombra ${unknown.join(", ")}, que no está en AI_MODEL_CHAT (${[...providers].join(", ")}).`,
      );
    }
    models.splice(0, models.length, `${CHAIN_PREFIX}${chatChain}`);
  }
  const runsRaw = Number(process.env.AI_SUITE_RUNS ?? "1");
  if (!Number.isInteger(runsRaw) || runsRaw < 1) {
    throw new Error(
      `AI_SUITE_RUNS tiene que ser un entero ≥ 1, no "${process.env.AI_SUITE_RUNS ?? ""}"`,
    );
  }
  const runs = runsRaw;
  const promptFilter = process.env.AI_SUITE_PROMPTS?.split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  // F10.11: "releer-*" es un prefijo.
  const matches = (id: string) =>
    promptFilter?.some((f) => (f.endsWith("*") ? id.startsWith(f.slice(0, -1)) : id === f)) ?? true;
  // Los de releer (F10.11) solo si el filtro los pide: cada uno es una
  // conversación con imágenes o PDF, y la suite normal mide el registro.
  // F11 PR8: AI_SUITE_CHANNEL=web corre los casos de Telegram SIN el apéndice
  // del canal, para comparar si un comportamiento viene de él.
  const forceWeb = process.env.AI_SUITE_CHANNEL === "web";
  const prompts = promptFilter
    ? [
        ...culturalPrompts,
        ...regionalVoicePrompts,
        ...rereadPrompts,
        ...telegramPrompts,
        ...imagePrompts,
        ...folderPrompts,
        ...lunaHistoryPrompts,
        ...memoryPrompts,
        ...memoryClashPrompts,
        ...hashtagPrompts,
        ...appActionPrompts,
        ...telegramAppActionPrompts,
        ...schedulePrompts,
        ...appReadPrompts,
        ...responseStylePrompts,
      ].filter((p) => matches(p.id))
    : culturalPrompts;
  if (prompts.length === 0) throw new Error("AI_SUITE_PROMPTS no coincide con ningún caso.");

  const voiceFilter = process.env.AI_SUITE_VOICES?.split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const voices: VoiceFixture[] = voiceFilter
    ? CULTURAL_SUITE_VOICES.filter((v) => voiceFilter.includes(v.id))
    : [];
  if (voiceFilter && voices.length === 0) {
    throw new Error(
      `AI_SUITE_VOICES no coincide con ningún id de voices.ts (pediste: ${voiceFilter.join(", ")}).`,
    );
  }

  // PR 2a: AI_SUITE_MEMORY_FROM=dev@presencia.local pone la memoria real de esa
  // cuenta en los casos que no traen la suya (dev-memory.ts).
  const memoryFrom = process.env.AI_SUITE_MEMORY_FROM?.trim();
  const accountMemory = memoryFrom ? await devMemory(memoryFrom) : undefined;
  if (accountMemory) {
    console.log(`▶ Memoria de ${memoryFrom}: ${String(accountMemory.creator.length)} entradas.`);
  }
  const delayRaw = Number(process.env.AI_SUITE_DELAY_MS ?? 10_000);
  const delayMs = Number.isFinite(delayRaw) && delayRaw >= 0 ? delayRaw : 10_000;
  if (delayMs !== delayRaw) {
    console.warn(
      `⚠ AI_SUITE_DELAY_MS inválido ("${process.env.AI_SUITE_DELAY_MS}"); usando 10000ms`,
    );
  }

  // F12.7: un caso con su propia voz corre solo con ella.
  const passesFor = (prompt: CulturalPrompt): (VoiceFixture | null)[] =>
    prompt.voice
      ? [{ id: "caso", label: "La del caso", voice: prompt.voice }]
      : voices.length > 0
        ? voices
        : [null];
  const totalCalls =
    prompts.reduce((sum, prompt) => sum + passesFor(prompt).length, 0) * models.length * runs;
  console.log(
    `▶ ${prompts.length} prompts × ${models.length} modelos` +
      (voices.length > 0 ? ` × ${voices.length} voces` : "") +
      ` = ${totalCalls} llamadas (~${Math.round((totalCalls * delayMs) / 60_000)} min con el delay actual)`,
  );

  // El día en Mérida, no en UTC: una corrida de la tarde salía con la fecha de mañana.
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Merida" }).format(new Date());
  const lines: string[] = [
    `# Suite de regresión cultural — ${date}`,
    "",
    ...(prompts.some((p) => p.channel)
      ? [
          forceWeb
            ? "Los casos `telegram-*` corren **sin** el apéndice del canal (`AI_SUITE_CHANNEL=web`), para comparar."
            : "Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.",
        ]
      : []),
    `System prompt: el de producción (\`apps/api/src/chat/system-prompt.ts\`), con "hoy" fijo en ${SUITE_TODAY.toISOString().slice(0, 10)} (\`today.ts\`)` +
      (voices.length > 0
        ? `, ensamblado por voz de marca (\`buildSystemPrompt\`).`
        : `, sin voz de marca (\`buildSystemPrompt(null)\` === prompt base).`),
    `Modelos: ${models.map((m) => `\`${m}\``).join(", ")}.`,
    ...(accountMemory
      ? [
          `Memoria: la de \`${memoryFrom ?? ""}\` (${String(accountMemory.creator.length)} entradas), en los casos que no traen la suya.`,
        ]
      : []),
    ...(chainMode
      ? [
          `Modo cadena (F10.11): cada corrida pasa por la cadena del chat con su respaldo; caída fingida: \`${process.env.AI_FALLBACK_SIMULATE ?? "ninguna"}\`.`,
        ]
      : []),
    ...(runs > 1 ? [`Corridas por caso: ${String(runs)}.`] : []),
    ...(voices.length > 0
      ? [`Voces: ${voices.map((v) => `\`${v.id}\` (${v.label})`).join(", ")}.`]
      : []),
    "",
    "Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,",
    'registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.',
    ...(voices.length > 0
      ? [
          "",
          "**DoD de voz de marca:** dos voces distintas deben sonar notoriamente distinto — " +
            "mismo prompt, mismo modelo, comparar las secciones de voz dentro de cada modelo.",
        ]
      : []),
    "",
  ];

  // Acumulado de tokens por modelo a lo largo de todas las corridas — mide si
  // el diseño de tool (3 tools por arquetipo vs. discriminatedUnion/aplanado)
  // realmente cuesta menos por evitar reintentos de input inválido.
  const tokensByModel = new Map<string, ModelTotals>(
    models.map((m) => [
      m,
      {
        inputTokens: 0,
        outputTokens: 0,
        reasoningTokens: 0,
        totalTokens: 0,
        runs: 0,
        firstVisibleMs: [],
        costUsd: 0,
      },
    ]),
  );

  // F10.11: cada corrida de un caso de releer, para la tabla de la vara.
  const rereadRuns: {
    model: string;
    prompt: CulturalPrompt;
    error: boolean;
    verdict: RereadVerdict;
  }[] = [];

  // F11 PR8: cada corrida de un caso de Telegram, para su tabla.
  const telegramRuns: { model: string; error: boolean; verdict: TelegramVerdict }[] = [];

  // F12 PR11a-2b: cada corrida de un caso que mide la imagen, para su tabla.
  const imageRuns: { model: string; error: boolean; verdict: ImageVerdict }[] = [];
  // F12.9: cada corrida de un caso que mide un cambio en la app, para su tabla.
  const appActionRuns: { model: string; error: boolean; verdict: AppActionVerdict }[] = [];
  // F12.9 PR3: cada corrida de un caso que mide la ayuda o lo que se ve de la cuenta.
  const appReadRuns: { model: string; error: boolean; verdict: AppReadVerdict }[] = [];
  // PR 2a (ADR-006): frases de firma de más, copias del ejemplo y vivencias.
  const voiceRuns: { model: string; voice: string | null; verdict: VoiceVerdict }[] = [];
  // 2026-12-26: los hashtags de cada borrador.
  const hashtagRuns: { model: string; verdict: HashtagVerdict }[] = [];

  // Al llegar al tope se deja de llamar a los modelos, y el reporte se escribe
  // con lo que alcanzó a correr.
  let budgetStop: string | null = null;
  suite: for (const prompt of prompts) {
    console.log(`\n▶ ${prompt.id}`);
    lines.push(
      `## ${prompt.id}${prompt.channel ? " (Telegram)" : ""}${prompt.expectsTool ? " (espera tool call)" : ""}${
        prompt.expectsReadLink === true
          ? " (espera leer el enlace)"
          : prompt.expectsReadLink === false
            ? " (no debe leer el enlace)"
            : ""
      }${
        prompt.expectsWebSearch === true
          ? " (espera buscar en la web)"
          : prompt.expectsWebSearch === false
            ? " (no debe buscar)"
            : ""
      }`,
      "",
    );
    lines.push(`> ${prompt.text}`, "");
    if (prompt.attachments) {
      lines.push(`Adjuntos: ${prompt.attachments.map((a) => `\`${a.filename}\``).join(", ")}.`, "");
    }
    // F10.9: con adjuntos, el mensaje se arma una vez (los mismos bytes para
    // cada modelo) por el camino del chat real. Si no se puede armar, el caso
    // queda con el error en el reporte y la suite sigue: las corridas de
    // antes ya se pagaron.
    let input: { prompt: string } | { messages: ModelMessage[] };
    let caseTools: CaseTools | undefined;
    let imageTool: ImageTools;
    let caseFiles: SuiteReferenceFile[];
    try {
      const built = await promptInput(prompt);
      input = built.input;
      const { caseTools: builtTools } = built;
      const { folderFiles } = prompt;
      const updateMemory = suiteUpdateMemoryTool(prompt, built.history, accountMemory);
      const appAction = suiteAppActionTool(prompt, built.history);
      caseTools = (outside, world) => ({
        ...builtTools?.(),
        ...(folderFiles ? suiteFolderFileTools(folderFiles) : {}),
        ...updateMemory(),
        ...appAction(outside, world),
        ...suiteAppReadTools(SUITE_TODAY),
      });
      imageTool = suiteImageTool(prompt, built);
      caseFiles = built.files ?? [];
      for (const note of built.notes) lines.push(`- ${note}`, "");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`  ⚠ no se pudo armar el mensaje: ${message}`);
      lines.push(`**Error al armar el mensaje:** \`${message}\``, "");
      continue;
    }

    // Post-F12.7: el primer turno de Luna, uno por voz y el mismo para todos
    // los modelos, así compiten sobre el mismo historial.
    const lunaHistories = new Map<string, Promise<{ messages: ModelMessage[]; note: string }>>();

    for (const modelId of models) {
      lines.push(`### ${modelId}`, "");

      // Sin voces: una sola corrida con el prompt base, igual que antes de
      // F4 (buildSystemPrompt(null) === BASE_SYSTEM_PROMPT).
      const passes = passesFor(prompt);

      for (const voiceFixture of passes) {
        console.log(`  · ${modelId}${voiceFixture ? ` [${voiceFixture.id}]` : ""}...`);
        // F10.10: con la fecha al final, como el chat (chat.service.ts).
        // F11 PR8: armado igual que el chat (assembleSystemPrompt), con el
        // apéndice del canal antes de la fecha.
        // F12.7: con la capa de la carpeta del caso, antes del canal.
        const system = assembleSystemPrompt(
          {
            voice: voiceFixture?.voice ?? null,
            folder: prompt.folder ?? null,
            folderFiles: suiteFolderIndex(prompt.folderFiles ?? []),
            memory: prompt.memory ?? accountMemory,
            ...(prompt.chatFormality !== undefined ? { chatFormality: prompt.chatFormality } : {}),
            responseStyle: prompt.responseStyle ?? null,
          },
          forceWeb ? "web" : (prompt.channel ?? "web"),
          todayInstruction(SUITE_TODAY, "America/Merida"),
        );
        if (voiceFixture) lines.push(`#### Voz: ${voiceFixture.label}`, "");
        let passInput = input;
        const { lunaFirstTurn } = prompt;
        if (lunaFirstTurn) {
          const key = voiceFixture?.id ?? "";
          let history = lunaHistories.get(key);
          if (!history) {
            budgetStop = await revisarPresupuesto();
            if (budgetStop) break suite;
            history = lunaHistory(lunaFirstTurn, prompt.text, system, caseTools, imageTool);
            lunaHistories.set(key, history);
          }
          try {
            const built = await history;
            passInput = { messages: built.messages };
            lines.push(`- ${built.note}`, "");
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            lines.push(`**Error en el primer turno de Luna:** \`${message}\``, "");
            continue;
          }
        }
        for (let run = 1; run <= runs; run++) {
          budgetStop = await revisarPresupuesto();
          if (budgetStop) break suite;
          const world = newWorld(prompt);
          const result = await runPrompt(
            modelId,
            passInput,
            system,
            caseTools,
            imageTool,
            prompt.chip,
            world,
            prompt.currentFiles?.some(({ filename }) => !filename.endsWith(".pdf")),
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));

          const totals = tokensByModel.get(modelId);
          if (totals && !result.error) {
            totals.runs += 1;
            totals.inputTokens += result.inputTokens;
            totals.outputTokens += result.outputTokens;
            totals.reasoningTokens += result.reasoningTokens;
            totals.totalTokens += result.totalTokens;
            if (result.firstVisibleMs !== null) totals.firstVisibleMs.push(result.firstVisibleMs);
            totals.costUsd =
              totals.costUsd === null || result.costUsd === null
                ? null
                : totals.costUsd + result.costUsd;
          }

          if (runs > 1 || chainMode) {
            lines.push(
              `${voiceFixture ? "#####" : "####"} Corrida ${String(run)}${chainMode ? ` — respondió \`${result.ranModel}\`` : ""}`,
              "",
            );
          }
          const measured =
            prompt.expectsReread !== undefined || prompt.expected || prompt.forbiddenInCards;
          const verdict = measured ? rereadVerdict(result, prompt) : null;
          appendResultLines(lines, result, prompt, verdict);
          if (!result.error) {
            const voiceVerdict = voiceChecks(
              {
                text: result.text,
                cards: result.toolAttempts.filter((a) => !NON_CARD_TOOLS.has(a.toolName)),
              },
              voiceFixture?.voice ?? null,
              voiceFixture ? (COPY_MARKERS[voiceFixture.id] ?? []) : [],
            );
            lines.push(...voiceLines(voiceVerdict, Boolean(voiceFixture)));
            voiceRuns.push({
              model: chainMode ? result.ranModel : modelId,
              voice: voiceFixture?.id ?? null,
              verdict: voiceVerdict,
            });
          }
          if (!result.error) {
            const tags = hashtagChecks(
              result.toolAttempts
                .filter((a) => !NON_CARD_TOOLS.has(a.toolName))
                .map((a) => a.input),
              prompt.expectsHashtags,
            );
            lines.push(...hashtagLines(tags));
            hashtagRuns.push({ model: chainMode ? result.ranModel : modelId, verdict: tags });
          }
          if (prompt.channel) {
            const tg = telegramVerdict(result, prompt);
            if (!result.error) appendTelegramLines(lines, tg, prompt);
            telegramRuns.push({
              model: chainMode ? result.ranModel : modelId,
              error: Boolean(result.error),
              verdict: tg,
            });
          }
          if (prompt.expectsImages !== undefined) {
            const img = imageVerdict(result, prompt, caseFiles);
            if (!result.error) appendImageLines(lines, img, prompt);
            imageRuns.push({
              model: chainMode ? result.ranModel : modelId,
              error: Boolean(result.error),
              verdict: img,
            });
          }
          if (prompt.expectsWords && !result.error) {
            lines.push(...wordsLines(result.text, prompt.expectsWords));
          }
          if (prompt.expectsAppAction) {
            const app = appActionVerdict(result.appActions, result.text, prompt.expectsAppAction, {
              drafts: result.cardReferences.length,
              photos: world.placed.map(
                (id) => caseFiles.find((file) => file.id === id)?.filename ?? id,
              ),
            });
            if (!result.error) lines.push(...appActionLines(app, prompt.expectsAppAction));
            appActionRuns.push({
              model: chainMode ? result.ranModel : modelId,
              error: Boolean(result.error),
              verdict: app,
            });
          }
          if (prompt.expectsAppReads) {
            const reads = appReadVerdict(result, prompt.expectsAppReads, prompt.text, SUITE_TODAY);
            if (!result.error) lines.push(...appReadLines(reads));
            appReadRuns.push({
              model: chainMode ? result.ranModel : modelId,
              error: Boolean(result.error),
              verdict: reads,
            });
          }
          if (verdict && prompt.expectsReread !== undefined) {
            rereadRuns.push({
              model: chainMode ? result.ranModel : modelId,
              prompt,
              error: Boolean(result.error),
              verdict,
            });
          }
        }
      }
    }
  }

  if (budgetStop) {
    console.warn(`\n⛔ ${budgetStop} La suite se detiene aquí.`);
    lines.splice(2, 0, `**Incompleta.** ${budgetStop} Los últimos casos no corrieron.`, "");
    process.exitCode = 1;
  }
  lines.push(
    "---",
    "",
    `## Consumo de tokens por proveedor (${prompts.length} prompts${voices.length > 0 ? ` × ${voices.length} voces` : ""})`,
    "",
    "Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.",
    "",
    "| Modelo | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |",
    "| ------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |",
    ...models.map((m) => {
      const t = tokensByModel.get(m)!;
      const sorted = [...t.firstVisibleMs].sort((a, b) => a - b);
      const median = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)]! : null;
      const worst = sorted.length > 0 ? sorted[sorted.length - 1]! : null;
      const share = t.outputTokens > 0 ? Math.round((t.reasoningTokens / t.outputTokens) * 100) : 0;
      const perTurn = t.costUsd === null || t.runs === 0 ? null : t.costUsd / t.runs;
      return `| \`${m}\` | ${t.inputTokens} | ${t.outputTokens} | ${t.reasoningTokens} | ${share}% | ${formatMs(median)} / ${formatMs(worst)} | ${formatUsd(perTurn)} |`;
    }),
    "",
    ...rereadTable(rereadRuns),
    ...telegramTable(telegramRuns),
    ...imageTable(imageRuns),
    ...appActionTable(appActionRuns),
    ...appReadTable(appReadRuns),
    ...voiceTable(voiceRuns),
    ...hashtagTable(hashtagRuns),
    "## Veredicto (juicio humano)",
    "",
    "| Modelo | Registro cultural (1-5) | Tool calling | Notas |",
    "| ------ | ----------------------- | ------------ | ----- |",
    ...models.map((m) => `| \`${m}\` | | | |`),
    "",
    "**Conclusión:**",
    "",
    "_Pendiente de llenar por Jose tras leer el reporte._",
    "",
  );

  const repoRoot = findRepoRoot(process.cwd());
  const outDir = path.join(repoRoot, "docs", "reference", "suite-cultural");
  await mkdir(outDir, { recursive: true });
  const suffix = `${voices.length > 0 ? "-voces" : ""}${process.env.AI_SUITE_REPORT_SUFFIX ?? (promptFilter ? "-parcial" : "")}`;
  // Nunca pisa un reporte: dos corridas el mismo día (la de la mañana y la de
  // la tarde) son dos reportes, -2, -3…
  let outFile = path.join(outDir, `${date}-reporte${suffix}.md`);
  for (let n = 2; existsSync(outFile); n++) {
    outFile = path.join(outDir, `${date}-reporte${suffix}-${String(n)}.md`);
  }
  await writeFile(outFile, lines.join("\n"), "utf8");
  console.log(`\n✔ Reporte: ${path.relative(repoRoot, outFile)}`);
}

/**
 * PR 2a (ADR-006): la vara de la voz, por modelo y voz. «Frases de más» cuenta
 * cada lugar donde sobró una (repetida, en un campo auxiliar, en el chat junto
 * a la card); las vivencias son avisos que se leen.
 */
function voiceTable(
  runs: readonly { model: string; voice: string | null; verdict: VoiceVerdict }[],
): string[] {
  if (runs.length === 0) return [];
  const groups = new Map<string, VoiceVerdict[]>();
  for (const run of runs) {
    const key = `${run.model}|${run.voice ?? "sin voz"}`;
    groups.set(key, [...(groups.get(key) ?? []), run.verdict]);
  }
  return [
    "## La voz: frases de firma, copias y vivencias",
    "",
    "Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.",
    "",
    "| Modelo | Voz | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |",
    "| ------ | --- | ------ | ---------------------- | --------------------- | ------ | --------- |",
    ...[...groups].map(([key, verdicts]) => {
      const [model, voice] = key.split("|");
      const totals: Record<string, number> = {};
      for (const v of verdicts)
        for (const [f, n] of Object.entries(v.totals)) totals[f] = (totals[f] ?? 0) + n;
      const issues = verdicts.reduce((sum, v) => sum + v.issues.length, 0);
      const withIssue = verdicts.filter((v) => v.issues.length > 0).length;
      const perPhrase =
        Object.entries(totals)
          .map(([f, n]) => `«${f}» ${String(n)}`)
          .join(", ") || "—";
      return `| \`${model ?? ""}\` | ${voice ?? ""} | ${String(verdicts.length)} | ${String(issues)} (${String(withIssue)}) | ${perPhrase} | ${String(verdicts.filter((v) => v.copies.length > 0).length)} | ${String(verdicts.filter((v) => v.anecdotes.length > 0).length)} |`;
    }),
    "",
  ];
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
