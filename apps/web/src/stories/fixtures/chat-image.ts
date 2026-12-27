import type { LibraryGenerationDto } from "@presencia/shared";
import type { VersionStripItem } from "../../components/images/VersionStrip.js";
import type { ImageProposal } from "../../lib/chat-image/block.js";
import { LIBRARY_GENERATED_ASSET_ID } from "./library.js";

// La imagen que el asistente propone en el chat (F12 PR11a-2): el part de la
// tool `crear_imagen` y cómo va su generación (`parameters.chatImages`).

const DAY = 24 * 60 * 60 * 1000;

export const IMAGE_CHAT_ID = "chat-demo";

export const DESCRIPCION_CITA =
  "Fondo de acuarela en lila y azul cielo, con mucho espacio vacío al centro para el texto.";
export const DESCRIPCION_KRAFT =
  "Papel kraft con sombras suaves de hojas de palma en la esquina superior, luz de tarde.";

export const imageProposal = (over: Partial<ImageProposal> = {}): ImageProposal => ({
  proposalId: "propuesta-cita",
  description: DESCRIPCION_CITA,
  aspectRatio: "4:5",
  proposedAt: new Date().toISOString(),
  ...over,
});

/** El part tal cual lo guarda el chat. */
export const imagePart = (over: Partial<ImageProposal> = {}) => {
  const output = imageProposal(over);
  return {
    type: "tool-crear_imagen",
    toolCallId: `imagen-${output.proposalId}`,
    state: "output-available",
    input: { descripcion: output.description, proporcion: output.aspectRatio },
    output,
  };
};

/** Cómo va la generación de una propuesta; "lista" usa una imagen con archivo. */
export const chatGeneration = (
  status: LibraryGenerationDto["status"],
  over: Partial<LibraryGenerationDto> = {},
): LibraryGenerationDto => ({
  id: `gen-${over.requestId ?? "propuesta-cita"}`,
  batchId: `lote-${over.requestId ?? "propuesta-cita"}`,
  status,
  origin: "chat",
  chatId: IMAGE_CHAT_ID,
  requestId: "propuesta-cita",
  description: DESCRIPCION_CITA,
  aspectRatio: "4:5",
  style: "foto",
  generator: "openai:gpt-image-2.6-sunburst",
  drawnBy: status === "done" ? "Sunburst" : null,
  insteadOf: null,
  assetId: status === "done" ? LIBRARY_GENERATED_ASSET_ID : null,
  createdAt: new Date().toISOString(),
  settledAt: null,
  chosenAt: null,
  ...over,
});

/** Hace `days` días, para "Propuesta del 9 de nov". */
export const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString();

/**
 * Post-F12 PR3: las versiones de una propuesta en la tira del bloque, con
 * imágenes que sí tienen archivo en `fixtures/assets/`.
 */
export const VERSION_ITEMS: VersionStripItem[] = [
  { id: "gen-v1", assetId: LIBRARY_GENERATED_ASSET_ID, label: "Versión 1 · Sunburst" },
  {
    id: "gen-v2",
    assetId: "a1b2c3d4-0006-4a00-8000-000000000006",
    label: "Versión 2 · Nano Banana 3",
  },
  { id: "gen-v3", assetId: "a1b2c3d4-0007-4a00-8000-000000000007", label: "Versión 3 · Sunburst" },
];
