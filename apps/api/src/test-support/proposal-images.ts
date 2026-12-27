import {
  proposalImages,
  type ChatProposalImages,
  type LibraryGenerationDto,
} from "@presencia/shared";

// Post-F12 PR3: fixtures de las generaciones de una propuesta del chat, para
// las pruebas de lo que lee el modelo (image-context, context-builder).

/** Una generación del chat; `done` con imagen salvo que se diga otra cosa. */
export function generationDto(over: Partial<LibraryGenerationDto> = {}): LibraryGenerationDto {
  const status = over.status ?? "done";
  return {
    id: "g1",
    batchId: "b1",
    origin: "chat",
    chatId: "c1",
    requestId: "p1",
    description: "Fondo lila",
    aspectRatio: "4:5",
    style: "foto",
    generator: "fake:uno",
    drawnBy: null,
    insteadOf: null,
    createdAt: "2026-11-10T15:00:00.000Z",
    settledAt: status === "generating" ? null : "2026-11-10T15:01:00.000Z",
    chosenAt: null,
    ...over,
    status,
    assetId: status === "done" ? (over.assetId ?? "asset-1") : null,
  };
}

/** Lo que la dieta sabe de una propuesta con estas generaciones (al menos una). */
export function proposalWith(...generations: Partial<LibraryGenerationDto>[]): ChatProposalImages {
  const images = proposalImages(
    generations.map((over, i) =>
      generationDto({ id: `g${String(i + 1)}`, batchId: `b${String(i + 1)}`, ...over }),
    ),
  );
  if (!images) throw new Error("proposalWith necesita al menos una generación");
  return images;
}
