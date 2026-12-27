import { tool, type JSONValue, type ToolSet } from "ai";
import {
  CARD_ARCHETYPE_TOOLS,
  MAXIMO_HASHTAGS,
  contarHashtagsQuitados,
  withStyleReference,
  type CardToolInput,
  type CardToolOutput,
  type ImageReferenceProblem,
} from "@presencia/shared";
import type { CardsRepository } from "./cards.repository.js";
import type { DbService } from "../db/db.service.js";
import type { ReferenceFinder } from "../images/find-reference.js";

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
  /** Encuentra la imagen de este chat que nombra `referenciaEstilo`. */
  findReference: ReferenceFinder;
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
 * Lo que lee el modelo de un borrador que creó: el output tal cual o, si algo de
 * lo que pidió no entró (el estilo de una imagen que no se encontró, más hashtags
 * que el tope), con qué decirle al creator. Se creó de todos modos: el texto es la
 * publicación, y rehacerla solo dejaría dos.
 */
export function cardOutputForModel({ sinReferencia, hashtagsQuitados, ...card }: CardToolOutput) {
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
        const content = withStyleReference(def.buildContent(input), reference);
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
        // content ya está calculado arriba (tipado, sin el roundtrip del
        // jsonb de vuelta) — viaja en el output de la tool para que el
        // frontend pinte la card sin fetch extra (ADR-006 addendum F3 PR3).
        return {
          cardId: card.id,
          network: card.network,
          status: card.status,
          content,
          ...(sinReferencia ? { sinReferencia } : {}),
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
