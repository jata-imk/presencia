import type { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import type { Tx } from "../db/db.service.js";
import type { FoldersService } from "../folders/folders.service.js";
import type { PromptLayers } from "./system-prompt.js";

/**
 * F12.7 (ADR-006 addendum F12.7): las capas del creator para el prompt de un
 * chat, dentro de la tx con tenant de quien llama: la carpeta del chat y su
 * voz efectiva (la de la carpeta o la default). Sin chat (una card huérfana),
 * solo la voz default. La usan el turno del chat y «Reescribir», para que una
 * card suene igual que el chat donde nació.
 */
export async function readPromptLayers(
  tx: Tx,
  services: { folders: FoldersService; voices: BrandVoiceService },
  chatId: string | null,
): Promise<PromptLayers> {
  const folder = chatId ? await services.folders.findForChat(tx, chatId) : undefined;
  const voice = await services.voices.findForPrompt(tx, folder?.brandVoiceId ?? null);
  return {
    voice,
    folder: folder ? { name: folder.name, instructions: folder.instructions } : null,
  };
}
