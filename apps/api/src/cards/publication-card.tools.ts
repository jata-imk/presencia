import { tool, type JSONValue, type ToolSet } from "ai";
import {
  CARD_ARCHETYPE_TOOLS,
  FIRST_SLIDE_ID,
  IMAGE_ASPECT_OPTIONS,
  MAXIMO_HASHTAGS,
  contarHashtagsQuitados,
  withStyleReference,
  type CardToolInput,
  type CardContent,
  type CardToolOutput,
  type ImageAspectRatio,
  type ImageReferenceProblem,
  type PublicationCardDto,
  type SocialNetwork,
  type StyleReference,
  type ToolPermissionMode,
} from "@presencia/shared";
import type { CardsRepository } from "./cards.repository.js";
import type { DbService } from "../db/db.service.js";
import type { FoundReference, ReferenceFinder } from "../images/find-reference.js";
import { nearestAspect } from "../images/image-fit.js";
import { imageStateOf } from "./draft-target.js";
import { photoProblem } from "./photo-placement.js";

export interface PublicationCardToolsDeps {
  userId: string;
  chatId: string;
  dbService: DbService;
  cardsRepository: CardsRepository;
  // Closure compartido con el turno (chat/turn-cards.ts): onEnd hace el
  // backfill de messageId sobre estos ids una vez que el mensaje assistant
  // existe en DB.
  turnCards: { add(cardId: string): void };
  /**
   * Un id por turno (no por card) — todas las cards creadas en el mismo
   * turno de chat lo comparten, así el frontend las reconoce como
   * "hermanas" (PublicationCard.tsx, siblingCards) y ofrece programarlas
   * juntas. Ver chat.service.ts donde se genera.
   */
  groupId: string;
  /** Encuentra la imagen de este chat que nombran `referenciaEstilo` e `imagenesDelChat`. */
  findReference: ReferenceFinder;
  /** Pone en la publicación las fotos del chat, en orden (CardMediaService.placePhotos). */
  placePhotos(
    cardId: string,
    photos: readonly { photo: StyleReference; slot: string | null }[],
  ): Promise<{ card: PublicationCardDto | null; placed: number; error: Error | null }>;
  /** El permiso de `poner_imagen` en Herramientas: también vale para un borrador nuevo. */
  photoPermission(): Promise<ToolPermissionMode>;
}

/** Por qué el borrador nació sin la imagen de la que debía tomar el estilo. */
const NO_STYLE_REFERENCE: Partial<Record<ImageReferenceProblem, string>> = {
  ambigua: "en este chat hay varias fotos con ese nombre y no se sabe cuál es",
  "sin-imagen": "la propuesta que pasaste no tiene una imagen lista",
  generando: "esa imagen todavía se está generando",
  desconocida: "por una falla nuestra no se pudo consultar esa imagen",
};
const STYLE_REFERENCE_NOT_FOUND =
  "en este chat no hay ninguna imagen con lo que pasaste en referenciaEstilo (o no es una " +
  "imagen, o ya se borró)";

/** Lo que la tool deja anotado de los hashtags que no entraron, si hubo. */
export function droppedHashtags(input: CardToolInput): Pick<CardToolOutput, "hashtagsQuitados"> {
  const quitados = contarHashtagsQuitados(input);
  return quitados > 0 ? { hashtagsQuitados: quitados } : {};
}

/**
 * Las fotos del chat que pidió, ya buscadas, y el input sin las que no están: sus
 * lugares en `carouselImagePrompts` se van con ellas, para que cada foto quede en el
 * slide que le toca.
 */
export async function photosFor(
  input: CardToolInput,
  findReference: ReferenceFinder,
): Promise<{
  input: CardToolInput;
  found: FoundReference[];
  problems: ImageReferenceProblem[];
}> {
  const refs = [...new Set(input.imagenesDelChat ?? [])];
  if (refs.length === 0) return { input, found: [], problems: [] };
  const results = await Promise.all(refs.map(findReference));
  const found = results.filter((result) => typeof result !== "string");
  const problems = results.filter((result) => typeof result === "string");
  const prompts = input.carouselImagePrompts?.filter((_, i) => typeof results[i] !== "string");
  return {
    input: {
      ...input,
      imagenesDelChat: refs.filter((_, i) => typeof results[i] !== "string"),
      ...(prompts ? { carouselImagePrompts: prompts } : {}),
    },
    found,
    problems,
  };
}

/** Un carrusel con fotos nace en la proporción de la portada, como al volverlo carrusel a mano. */
export function withCoverAspect(
  content: CardContent,
  network: SocialNetwork,
  cover: ImageAspectRatio | null | undefined,
): CardContent {
  if (content.archetype === "video_script" || !content.slides || !cover) return content;
  const [width, height] = cover.split(":").map(Number) as [number, number];
  return { ...content, slidesAspect: nearestAspect(width, height, IMAGE_ASPECT_OPTIONS[network]) };
}

/** El slide de cada foto: los primeros, hasta donde quepan. */
export function photoSlots(content: CardContent, count: number): string[] {
  const slides =
    content.archetype === "video_script" ? [] : (content.slides?.map(({ id }) => id) ?? []);
  return (slides.length > 0 ? slides : [FIRST_SLIDE_ID]).slice(0, count);
}

/**
 * Lo que lee el modelo de un borrador que creó: el output tal cual o, si algo de
 * lo que pidió no entró (el estilo de una imagen que no se encontró, más hashtags
 * que el tope), con qué decirle al creator. Se creó de todos modos: el texto es la
 * publicación, y rehacerla solo dejaría dos.
 */
export function cardOutputForModel({
  sinReferencia,
  hashtagsQuitados,
  fotosQueFaltaron,
  ...output
}: CardToolOutput) {
  // Las viejas viajan resumidas por la dieta (context-diet.ts), sin `content`.
  const { content } = output as Partial<CardToolOutput>;
  const imagen = output.imagen ?? (content && imageStateOf({ content, network: output.network }));
  const card = { ...output, ...(imagen ? { imagen } : {}) };
  const avisos: string[] = [];
  if (sinReferencia) {
    const why = NO_STYLE_REFERENCE[sinReferencia] ?? STYLE_REFERENCE_NOT_FOUND;
    avisos.push(
      `El borrador sí se creó, pero sin el estilo de esa imagen: ${why}. No lo crees otra vez. ` +
        "Díselo al creator, y que la puede elegir él desde la imagen de la publicación, con " +
        "«Usar el estilo de una imagen».",
    );
  }
  if (hashtagsQuitados) {
    avisos.push(
      `El borrador sí se creó, pero ${String(hashtagsQuitados)} de los hashtags no cupieron: el ` +
        `máximo por publicación son ${String(MAXIMO_HASHTAGS)}, contando los del texto. No lo ` +
        "crees otra vez. Si el creator pidió más, dile que ese es el tope.",
    );
  }
  if (fotosQueFaltaron) {
    const { motivos, sobraron } = fotosQueFaltaron;
    avisos.push(
      [
        "El borrador sí se creó. No lo crees otra vez.",
        ...[...new Set(motivos)].map((motivo) => {
          const count = motivos.filter((other) => other === motivo).length;
          const which =
            count === 1 ? "Una de sus fotos no quedó" : `${String(count)} de sus fotos no quedaron`;
          return `${which}: ${photoProblem(motivo)}.`;
        }),
        ...(sobraron > 0
          ? [
              `${String(sobraron)} de sus fotos no cupieron: es el máximo de imágenes que acepta esa red por publicación.`,
            ]
          : []),
        "Díselo al creator, y no digas que pusiste las que faltan.",
      ].join(" "),
    );
  }
  return avisos.length > 0 ? { ...card, aviso: avisos.join(" ") } : card;
}

// Una tool por entrada de CARD_ARCHETYPE_TOOLS (@presencia/shared) — nombre,
// descripción y schema viven en un solo lugar, nunca copiados a mano por
// tool (ADR-005). El modelo elige cuál tool llamar, y esa elección es la
// inferencia del arquetipo; cada tool cierra sobre userId/chatId del request
// (mismo patrón que evita fugas de tenant que runWithTenant).
export function buildPublicationCardTools(deps: PublicationCardToolsDeps): ToolSet {
  const tools: ToolSet = {};
  for (const def of CARD_ARCHETYPE_TOOLS) {
    tools[def.toolName] = tool({
      description: def.description,
      inputSchema: def.inputSchema,
      execute: async (input, { abortSignal }): Promise<CardToolOutput> => {
        // F10.9: el turno ya se cortó (Detener, la red): la card no llegaría
        // a ningún mensaje. Se corta antes de escribirla; una que ya iba en
        // camino la recoge el colector del turno (chat/turn-cards.ts).
        abortSignal?.throwIfAborted();
        // La imagen de la que toma el estilo, por su id y solo de este chat. El
        // modelo la nombra; el servidor la encuentra o dice que no está.
        const found = input.referenciaEstilo
          ? await deps.findReference(input.referenciaEstilo)
          : null;
        const sinReferencia = typeof found === "string" ? found : null;
        const reference = typeof found === "string" ? null : (found?.target ?? null);
        const photos = await photosFor(input, deps.findReference);
        const content = withCoverAspect(
          withStyleReference(def.buildContent(photos.input), reference),
          input.network,
          photos.found[0]?.aspectRatio,
        );
        // Antes de crearla: si esta lectura falla, no queda un borrador que el modelo repetiría.
        const slots = photoSlots(content, photos.found.length);
        const permission = slots.length > 0 ? await deps.photoPermission() : "always";
        // archetype se deriva de content.archetype dentro de insertCard —
        // nunca se pasa por separado, así es imposible que se desalineen.
        const card = await deps.dbService.runWithTenant(deps.userId, (tx) =>
          deps.cardsRepository.insertCard(tx, {
            userId: deps.userId,
            chatId: deps.chatId,
            network: input.network,
            content,
            groupId: deps.groupId,
          }),
        );
        deps.turnCards.add(card.id);
        // F12.9 PR6: sus fotos, si dijo que use esas. Después de crear la card: si
        // alguna falla, el borrador ya está y se dice cuál faltó.
        const placed =
          slots.length > 0 && permission === "always"
            ? await deps.placePhotos(
                card.id,
                slots.map((slot, i) => ({ photo: photos.found[i]!.target, slot })),
              )
            : null;
        const failed = placed?.error ? slots.length - placed.placed : 0;
        if (placed?.error) console.error("[cards] No se pudo poner una foto:", placed.error);
        const motivos: NonNullable<CardToolOutput["fotosQueFaltaron"]>["motivos"] = [
          ...photos.problems,
          ...Array<"error">(failed).fill("error"),
          ...(permission === "always"
            ? []
            : Array<"apagada" | "preguntar">(slots.length).fill(
                permission === "never" ? "apagada" : "preguntar",
              )),
        ];
        const sobraron = photos.found.length - slots.length;
        // content ya está calculado arriba (tipado, sin el roundtrip del
        // jsonb de vuelta) — viaja en el output de la tool para que el
        // frontend pinte la card sin fetch extra (ADR-006 addendum F3 PR3).
        return {
          cardId: card.id,
          network: card.network,
          status: card.status,
          content: placed?.card?.content ?? content,
          ...(sinReferencia ? { sinReferencia } : {}),
          ...(motivos.length > 0 || sobraron > 0
            ? { fotosQueFaltaron: { motivos, sobraron } }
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
