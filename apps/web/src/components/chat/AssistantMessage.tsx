import { Copy, History, Layers, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  appActionCardOf,
  appActionStepVisible,
  imageProposalOf,
  imageStepVisible,
  isAppActionPart,
  isAppReadPart,
  isCardToolPart,
  isImageToolPart,
  isMemoryToolPart,
  isMemoryUpdateToolPart,
  isViewToolPart,
  isWebToolPart,
  memoryUpdateVisible,
  type AppActionCard,
  type CardToolPart,
  type ChatUIMessage,
  type MemoryToolPart,
} from "../../lib/chat-types.js";
import { withoutCorrectedAttempts } from "../../lib/card-attempts.js";
import { NETWORK_LABELS } from "../../lib/network-labels.js";
import { replyContent } from "../../lib/turn-status.js";
import type { StepPart } from "../../lib/turn-steps.js";
import { webSources } from "../../lib/web-sources.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import { useCardSelectionStore, useSelectedIds } from "../../stores/card-selection-store.js";
import { useCardsByIds } from "../../stores/cards-store.js";
import type { ImageProposal } from "../../lib/chat-image/block.js";
import { usePublicationPanelStore } from "../../stores/publication-panel-store.js";
import { CompactCard } from "../cards/CompactCard.js";
import { GlowFrame } from "../cards/GlowFrame.js";
import { AssistantActionBlock } from "./AssistantActionBlock.js";
import { ImageProposalBlock, ImagesClosing } from "./ImageProposalBlock.js";
import { MessageAI } from "./MessageAI.js";
import { Steps } from "./Steps.js";
import { WebSources } from "./WebSources.js";

// Una respuesta completa de Presencia (F10.5, Chat Rediseño.html → AIMsg):
// arriba la línea de pasos, luego el texto y las cards en el orden en que
// llegaron, al final las imágenes propuestas y los cambios en la app (F12.9), y al
// pie las acciones en hover. Las cards que llegan seguidas se juntan bajo un encabezado ("3 borradores · Instagram, LinkedIn, X"): es la
// unidad que el usuario pidió en un solo mensaje.
//
// Sin pulgares arriba/abajo: el diseño los muestra, pero no hay dónde
// guardar ese feedback — un botón que no guarda nada sería una mentira.

type Block =
  | { kind: "text"; index: number; text: string; streaming: boolean }
  | { kind: "cards"; index: number; parts: CardToolPart[] }
  | { kind: "image"; index: number; proposal: ImageProposal }
  | { kind: "action"; index: number; card: AppActionCard };

export function AssistantMessage({
  message,
  chatId,
  isLast,
  streamingNow,
  canRegenerate,
  onRegenerate,
}: {
  message: ChatUIMessage;
  chatId: string;
  isLast: boolean;
  /** El turno sigue llegando (status === "streaming"). */
  streamingNow: boolean;
  canRegenerate: boolean;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  // Solo cambia con el mensaje: en un chat largo, cada token del turno en
  // curso repinta los mensajes viejos, y sus fuentes no se mueven.
  const sources = useMemo(() => webSources(message), [message]);

  const blocks: Block[] = [];
  // F10.10: los pasos en una sola lista, en orden: buscar, leer, volver a ver
  // un adjunto (F10.11), consultar la ayuda o la cuenta (F12.9 PR3), las cards y
  // la imagen que no es bloque (PR 14 de F12).
  const stepParts: StepPart[] = [];
  const memoryParts: MemoryToolPart[] = [];
  const streaming = isLast && streamingNow;
  const visibleCardParts = new Set(
    withoutCorrectedAttempts(message.parts.filter(isCardToolPart), streaming),
  );
  message.parts.forEach((part, i) => {
    const isLastPart = isLast && i === message.parts.length - 1;
    if (part.type === "text") {
      blocks.push({
        kind: "text",
        index: i,
        text: part.text,
        streaming: streamingNow && isLastPart && part.state === "streaming",
      });
      return;
    }
    if (isMemoryToolPart(part)) {
      memoryParts.push(part);
      return;
    }
    if (isWebToolPart(part) || isViewToolPart(part) || isAppReadPart(part)) {
      stepParts.push(part);
      return;
    }
    // F12.7 PR7b: cambió algo de la memoria porque el creator se lo pidió.
    if (isMemoryUpdateToolPart(part)) {
      if (memoryUpdateVisible(part)) stepParts.push(part);
      return;
    }
    // F12 PR11a-2: la imagen que propone el asistente es su propio bloque, al
    // final de la respuesta, y no un paso (el bloque ya dice qué pasó). Lo
    // que no es bloque (corriendo, falló, generó una propuesta anterior) va a
    // la línea de pasos; pasado el tope del turno no se pinta (review del PR 14).
    if (isImageToolPart(part)) {
      const proposal = imageProposalOf(part);
      if (proposal) blocks.push({ kind: "image", index: i, proposal });
      else if (imageStepVisible(part)) stepParts.push(part);
      return;
    }
    // F12.9: el cambio en la app es su tarjeta, una sola aunque el modelo lo haya
    // pedido dos veces; confirmado con un «sí», es un paso.
    if (isAppActionPart(part)) {
      const card = appActionCardOf(part);
      if (card) {
        const repeated = blocks.some(
          (b) => b.kind === "action" && b.card.accionId === card.accionId,
        );
        if (!repeated) blocks.push({ kind: "action", index: i, card });
      } else if (appActionStepVisible(part)) stepParts.push(part);
      return;
    }
    if (isCardToolPart(part)) {
      // Un intento fallido que el modelo corrigió después en el turno no se
      // pinta: ni paso con error ni fila roja (lib/card-attempts.ts). Pero
      // sí abre o sigue su bloque: la llave del bloque es el índice de su
      // primera parte, y si cambiara al esconderlo, el bloque se volvería a
      // montar (el panel se abriría otra vez y el glow arrancaría de cero).
      const visible = visibleCardParts.has(part);
      if (visible) stepParts.push(part);
      const prev = blocks.at(-1);
      if (prev?.kind === "cards") {
        if (visible) prev.parts.push(part);
      } else {
        blocks.push({ kind: "cards", index: i, parts: visible ? [part] : [] });
      }
    }
  });

  // Pulido post-F12.7: el modelo llama la tool y luego escribe, así que en el
  // orden de llegada la imagen salía antes del texto que la presenta. Las
  // imágenes van al final, y los cambios en la app (F12.9) también: así el botón
  // queda debajo de la frase que lo explica. Las cards, donde llegaron. Una sola lista,
  // con la `key` de siempre: el texto que sigue llegando entra ARRIBA de un
  // bloque ya pintado, y así ese bloque no se vuelve a montar.
  const proposals: ImageProposal[] = [];
  for (const b of blocks) if (b.kind === "image") proposals.push(b.proposal);
  const ordered = [
    ...blocks.filter((b) => b.kind !== "image" && b.kind !== "action"),
    ...blocks.filter((b) => b.kind === "image" || b.kind === "action"),
  ];

  const fullText = blocks
    .filter((b): b is Extract<Block, { kind: "text" }> => b.kind === "text")
    .map((b) => b.text)
    .join("\n\n")
    .trim();
  // Un turno con texto entre sus cards se parte en varios bloques; solo el
  // primero con algo que pintar abre el panel, los demás suman pestañas (ver
  // CardBlock).
  const firstCardsIndex = blocks.find((b) => b.kind === "cards" && b.parts.length > 0)?.index;

  // Nada que pintar (F10.8.3): una respuesta cortada antes de la primera
  // palabra se guarda solo con marcas de paso. Un contenedor vacío dejaba un
  // hueco entre el mensaje del creator y el estado del turno. La misma regla
  // (`replyContent`) decide el copy de ese estado: lo que se ve y lo que dice
  // la card no pueden contradecirse.
  if (!streaming && !canRegenerate && replyContent(message) === "none") return null;

  function handleCopy() {
    void navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="group/msg flex flex-col gap-3">
      <MemoryNote parts={memoryParts} streaming={streaming} />
      <Steps parts={stepParts} streaming={streaming} />
      {ordered.map((block) =>
        block.kind === "text" ? (
          <MessageAI key={block.index} text={block.text} streaming={block.streaming} />
        ) : block.kind === "image" ? (
          <ImageProposalBlock key={block.index} chatId={chatId} proposal={block.proposal} />
        ) : block.kind === "action" ? (
          <AssistantActionBlock key={block.index} chatId={chatId} card={block.card} />
        ) : (
          <CardBlock
            key={block.index}
            parts={block.parts}
            chatId={chatId}
            streaming={streaming}
            leadsTurn={block.index === firstCardsIndex}
          />
        ),
      )}
      {!streaming && proposals.length > 0 && <ImagesClosing proposals={proposals} />}
      {/* F10.10: al terminar, de dónde salió lo que la respuesta dice. */}
      {!streaming && <WebSources sources={sources} />}
      {!streaming && (fullText || canRegenerate) && (
        // Siempre montado y con su alto reservado: aparecer en hover no
        // empuja lo de abajo. En pantallas táctiles (sin hover) se ve siempre.
        <div className="-mt-1 flex h-7 gap-0.5 opacity-100 transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within/msg:opacity-100 pointer-fine:group-hover/msg:opacity-100">
          {fullText && (
            <ActionButton label={copied ? "Copiado" : "Copiar respuesta"} onClick={handleCopy}>
              <Copy size={14} strokeWidth={1.75} />
            </ActionButton>
          )}
          {canRegenerate && (
            <ActionButton label="Regenerar respuesta" onClick={onRegenerate}>
              <RefreshCw size={14} strokeWidth={1.75} />
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}

function CardBlock({
  parts,
  chatId,
  streaming,
  leadsTurn,
}: {
  parts: CardToolPart[];
  chatId: string;
  streaming: boolean;
  /** El primer bloque de cards del turno: el único que abre el panel. */
  leadsTurn: boolean;
}) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isMobile = !useMediaQuery("(min-width: 768px)");
  const openPanel = usePublicationPanelStore((s) => s.open);
  const activeId = usePublicationPanelStore((s) => s.activeId);
  const panelChatId = usePublicationPanelStore((s) => s.chatId);
  const selected = useSelectedIds(chatId);
  const toggleSelected = useCardSelectionStore((s) => s.toggle);
  const selectMany = useCardSelectionStore((s) => s.selectMany);
  const selecting = selected.length > 0;

  // Un tool call que nunca terminó (el usuario detuvo el turno, el stream se
  // cortó) no va a terminar ya: su "Generando…" sería una promesa falsa. Se
  // oculta y Steps dice que se detuvo. Los que fallaron sí se quedan, con su
  // error.
  const shown = streaming
    ? parts
    : parts.filter((p) => p.state === "output-available" || p.state === "output-error");
  const ids = shown.flatMap((p) => (p.state === "output-available" ? [p.output.cardId] : []));
  const liveCards = useCardsByIds(ids);
  const idsKey = ids.join(",");

  // Autoapertura (nota de decisiones del diseño): en escritorio el panel se
  // abre solo cuando nace el primer borrador del turno, y suma pestañas
  // mientras nacen las demás. Si el usuario lo cerró en este chat, no se
  // vuelve a abrir solo. Solo mientras el turno llega: abrir un chat viejo
  // no abre nada.
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!streaming || !isDesktop || ids.length === 0) return;
    const panel = usePublicationPanelStore.getState();
    if (panel.dismissedChats.has(chatId)) return;
    if (leadsTurn && !autoOpened.current) {
      autoOpened.current = true;
      panel.open(chatId, ids, ids[0]);
    } else if (panel.activeId !== null) {
      panel.addCards(chatId, ids);
    }
    // idsKey resume `ids`: el arreglo es nuevo en cada render.
  }, [streaming, isDesktop, chatId, idsKey, leadsTurn]);

  if (shown.length === 0) return null;

  // Glow animado mientras quede algún borrador (decisión de F10.5: el diseño
  // lo quitaba y se conservó, es el lenguaje de estados de presencia-chat.md).
  // Uno solo por contenedor: un glow por fila dentro de un borde se ve ruidoso.
  const anyDraft =
    shown.some((p) => p.state !== "output-available" && p.state !== "output-error") ||
    ids.some((id) => (liveCards.find((c) => c.id === id)?.status ?? "draft") === "draft");

  const rows = shown.map((part, i) => {
    const cardId = part.state === "output-available" ? part.output.cardId : null;
    return (
      <div key={part.toolCallId ?? i} className={i > 0 ? "border-t border-line" : undefined}>
        <CompactCard
          part={part}
          mobile={isMobile}
          open={cardId !== null && panelChatId === chatId && activeId === cardId}
          onOpen={() => {
            if (cardId) openPanel(chatId, ids, cardId);
          }}
          selection={
            cardId && !streaming
              ? {
                  selected: selected.includes(cardId),
                  active: selecting,
                  onToggle: () => toggleSelected(chatId, cardId),
                }
              : undefined
          }
        />
      </div>
    );
  });

  // Cuenta lo que existe, no lo que se intentó: un tool call que falló no
  // es un borrador (y así el encabezado coincide con "Creé N" de Steps).
  // Mientras el turno llega, todavía cuentan los que se están creando.
  const networks = parts
    .map((p) => (p.state === "output-available" ? NETWORK_LABELS[p.output.network] : null))
    .filter((n): n is string => n !== null);
  const count = streaming ? parts.length : networks.length;
  const title = `${count} ${count === 1 ? "borrador" : "borradores"}${networks.length > 0 ? ` · ${networks.join(", ")}` : ""}`;

  const body =
    shown.length === 1 ? (
      rows
    ) : (
      <section aria-label={title}>
        <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 font-display text-[12.5px] font-semibold text-fg">
          <Layers size={14} strokeWidth={1.75} className="text-fg-muted" aria-hidden="true" />
          <span className="flex-1">{title}</span>
          {!streaming && ids.length > 0 && (
            <button
              type="button"
              onClick={() => selectMany(chatId, selectableIds(ids, liveCards))}
              className="rounded-md px-2 py-1 text-xs font-semibold text-fg-secondary hover:bg-surface"
            >
              Seleccionar
            </button>
          )}
        </div>
        {rows}
      </section>
    );

  return anyDraft ? (
    <GlowFrame radius={12}>{body}</GlowFrame>
  ) : (
    <div className="overflow-hidden rounded-xl border border-line bg-card">{body}</div>
  );
}

/** Lo que se puede seleccionar: lo publicado o cancelado ya no se programa. */
function selectableIds(ids: string[], cards: { id: string; status: string }[]): string[] {
  return ids.filter((id) => {
    const status = cards.find((c) => c.id === id)?.status ?? "draft";
    return status !== "published" && status !== "canceled";
  });
}

function ActionButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface hover:text-fg"
    >
      {children}
    </button>
  );
}

/**
 * F10.8: la búsqueda en la memoria entre chats, en una línea discreta. El
 * creator ve que Presencia recordó algo de otra conversación (y de cuál),
 * en vez de que el dato aparezca sin explicación.
 */
function MemoryNote({ parts, streaming }: { parts: MemoryToolPart[]; streaming: boolean }) {
  if (parts.length === 0) return null;
  const done = parts.filter((p) => p.state === "output-available");
  // Una búsqueda que falló (input inválido, output-error) ya terminó: no se
  // queda en "Buscando…" mientras el modelo sigue escribiendo.
  const pending = parts.some((p) => p.state === "input-streaming" || p.state === "input-available");
  const hits = done.flatMap((p) => p.output.resultados);
  // F10.8.1: un recuerdo puede ser de la parte resumida de este mismo chat.
  // Los guardados antes no traen `mismoChat`: son de otros chats.
  const aqui = hits.some((h) => h.mismoChat === true);
  const otros = [...new Set(hits.filter((h) => h.mismoChat !== true).map((h) => h.chat))];
  const enOtros =
    otros.length === 1 ? `en «${otros[0]!}»` : `en ${String(otros.length)} chats anteriores`;
  const label =
    pending && streaming
      ? "Buscando en lo que hemos hablado…"
      : done.length === 0
        ? "No pude buscar en lo que hemos hablado"
        : hits.length === 0
          ? // F12.7: en una carpeta con memoria propia solo se buscó ahí.
            done.some((p) => p.output.soloCarpeta)
            ? "Busqué en los chats de esta carpeta, sin coincidencias"
            : "Busqué en lo que hemos hablado, sin coincidencias"
          : aqui
            ? `Recordé lo que hablamos antes en este chat${otros.length > 0 ? ` y ${enOtros}` : ""}`
            : `Recordé lo que hablamos ${enOtros}`;
  return (
    <div className="flex items-center gap-1.5 text-[13px] text-fg-muted">
      <History size={14} strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </div>
  );
}
