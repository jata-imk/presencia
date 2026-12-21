import type { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import type { FolderMemoryScope } from "@presencia/shared";
import type { Tx } from "../db/db.service.js";
import type { FoldersService } from "../folders/folders.service.js";
import type { FolderForPrompt, PromptLayers } from "./system-prompt.js";

/**
 * Las capas del prompt más lo que el turno necesita de la carpeta y no va en
 * él: con quién comparte memoria (F12.7 PR4) y si tiene voz propia (PR7b: dónde
 * se cambian sus datos fijos). Solo sirve para decírselo al modelo; el
 * aislamiento lo aplican la búsqueda (ChatRepository.searchMemory) y el cambio
 * de una entrada (MemorySummaryService.editFromChat), que no dependen de que
 * esta lectura haya salido bien.
 */
export interface ChatLayers extends PromptLayers {
  folder: (FolderForPrompt & { memoryScope: FolderMemoryScope; ownVoice: boolean }) | null;
}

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
): Promise<ChatLayers> {
  const folder = chatId ? await services.folders.findForChat(tx, chatId) : undefined;
  const voice = await services.voices.findForPrompt(tx, folder?.brandVoiceId ?? null);
  // PR 2a (Jose, 2026-12-21): en una carpeta con voz de cliente, las
  // publicaciones salen con esa voz, pero el chat le habla al creator con el
  // registro de la suya (la default), o neutro si no tiene. Sin voz propia no
  // hace falta: la efectiva ya es la suya.
  const own = folder?.brandVoiceId
    ? { chatFormality: (await services.voices.findForPrompt(tx, null))?.formality ?? null }
    : {};
  return {
    voice,
    ...own,
    folder: folder
      ? {
          name: folder.name,
          instructions: folder.instructions,
          memoryScope: folder.memoryScope,
          ownVoice: folder.brandVoiceId !== null,
        }
      : null,
  };
}
