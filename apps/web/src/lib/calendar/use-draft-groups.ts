import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicationCardDto } from "@presencia/shared";
import type { CalendarFilters } from "../cards-api.js";
import { useChatsStore } from "../../stores/chats-store.js";
import {
  chatIdsOf,
  defaultOpenKey,
  folderOfDraft,
  groupDrafts,
  stableOrder,
  type ChatLookup,
  type DraftGroup,
} from "./draft-groups.js";
import { filterDrafts } from "./filters.js";

export interface DraftGroupsState {
  groups: DraftGroup[];
  /** Cuántos borradores quedan después de filtrar, sumando todos los grupos. */
  count: number;
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
}

/**
 * La bandeja del Calendario: filtra los borradores, los agrupa por
 * conversación y recuerda qué mazos están abiertos.
 *
 * Vive en la ruta y no en DraftsPanel porque el panel se desmonta (la hoja
 * móvil al cerrarse, la columna al pasar a móvil) y volvería a su estado
 * inicial cada vez.
 */
export function useDraftGroups(
  drafts: PublicationCardDto[],
  filters: CalendarFilters,
  /**
   * Los borradores ya son los del servidor. Al volver al Calendario primero se
   * pintan los guardados, cuyo orden puede no ser el bueno (uno devuelto a
   * borrador queda al frente): el orden y el mazo abierto se fijan hasta que
   * llega la respuesta.
   */
  settled = true,
): DraftGroupsState {
  // Por valor y no por `filters`: el objeto es nuevo en cada render de la ruta.
  const { folderId } = filters;
  const network = filters.network?.join(",");
  const status = filters.status?.join(",");
  const chatOf = useChatLookup(drafts, folderId);
  const visible = useMemo(
    () => filterDrafts(drafts, filters, (card) => folderOfDraft(card, chatOf)),
    [drafts, chatOf, folderId, network, status],
  );

  // El orden sale de TODOS los borradores y no de los visibles: así quitar un
  // filtro no manda arriba las conversaciones que estaban ocultas.
  const [lastOrder, setLastOrder] = useState<readonly string[]>([]);
  const order = settled ? stableOrder(lastOrder, chatIdsOf(drafts)) : chatIdsOf(drafts);
  if (settled && order !== lastOrder) setLastOrder(order);

  const groups = useMemo(() => groupDrafts(visible, chatOf, order), [visible, chatOf, order]);

  // Lo que el usuario abrió o cerró a mano; el resto sigue el default.
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(new Map());
  // Como el orden, se ajusta durante el render y no en un efecto: con un
  // efecto, el primer pintado mostraría todos los mazos cerrados.
  const [pinned, setPinned] = useState<string | null>(null);
  const openByDefault = defaultOpenKey(groups, pinned);
  if (settled && openByDefault !== pinned) setPinned(openByDefault);

  const isOpen = useCallback(
    (key: string) => overrides.get(key) ?? key === openByDefault,
    [overrides, openByDefault],
  );
  const toggle = useCallback(
    (key: string) => {
      const next = !isOpen(key);
      setOverrides((prev) => new Map(prev).set(key, next));
    },
    [isOpen],
  );

  return { groups, count: visible.length, isOpen, toggle };
}

/** La espera antes de reintentar un lookup que falló: se duplica hasta el tope. */
const RETRY_MIN_MS = 2_000;
const RETRY_MAX_MS = 32_000;

/**
 * Busca el chat de cada borrador en chats-store. No da por hecho que el
 * sidebar ya lo llenó: en móvil no está montado, y crear un chat ahí deja una
 * lista de un solo elemento.
 *
 * Por eso un chat solo cuenta como eliminado (`null`) cuando se volvieron a
 * pedir las dos listas, activos y archivados, y no está en ninguna.
 */
function useChatLookup(drafts: PublicationCardDto[], folderId: string | undefined): ChatLookup {
  const chats = useChatsStore((s) => s.chats);
  const archivedChats = useChatsStore((s) => s.archivedChats);
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set());
  const [attempt, setAttempt] = useState(0);

  const known = useMemo(
    // Los activos al final para que ganen: `archivedChats` puede traer una
    // copia vieja de un chat que ya se desarchivó en otra pestaña.
    () => new Map([...(archivedChats ?? []), ...(chats ?? [])].map((chat) => [chat.id, chat])),
    [chats, archivedChats],
  );

  // En una clave de texto: el efecto solo corre cuando cambian los ids.
  const unknownKey = chatIdsOf(drafts)
    .filter((id) => !known.has(id))
    .sort()
    .join(",");

  // Los ids por los que ya se preguntó. Sin esto, un chat eliminado seguiría
  // siendo desconocido después de cada respuesta y se pediría en bucle.
  const asked = useRef(new Set<string>());
  useEffect(() => {
    const ids = unknownKey.split(",").filter((id) => id !== "" && !asked.current.has(id));
    if (ids.length === 0) return;
    for (const id of ids) asked.current.add(id);
    void reloadChatIds().then((existing) => {
      if (existing === null) {
        // No se sabe si existen: se quedan como están y se vuelve a preguntar,
        // cada vez más espaciado. Sin límite de veces: LiveCards no recupera
        // una lista que nunca cargó, así que rendirse dejaría el título
        // genérico hasta salir del Calendario. Al salir, el timer que quede
        // solo escribe en un estado desmontado: no sigue pidiendo.
        for (const id of ids) asked.current.delete(id);
        const wait = Math.min(RETRY_MIN_MS * 2 ** attempt, RETRY_MAX_MS);
        window.setTimeout(() => setAttempt(attempt + 1), wait);
        return;
      }
      setAttempt(0);
      // Los que sí aparecieron se pueden volver a preguntar: si se archivan
      // otra vez desde aquí, vuelven a ser desconocidos.
      for (const id of ids) if (existing.has(id)) asked.current.delete(id);
      const gone = ids.filter((id) => !existing.has(id));
      if (gone.length > 0) setMissing((prev) => new Set([...prev, ...gone]));
    });
  }, [unknownKey, attempt]);

  // Mover un chat de carpeta en otro dispositivo no llega por el stream. Con
  // el filtro puesto, la grilla le pregunta al servidor al elegirlo y al volver
  // a la pestaña (LiveCards); si la bandeja usara la carpeta que ya tenía, las
  // dos dirían cosas distintas.
  useEffect(() => {
    if (!folderId) return;
    let timer: number | undefined;
    let disposed = false;
    const reload = (wait = RETRY_MIN_MS) => {
      window.clearTimeout(timer);
      void reloadChatIds().then((existing) => {
        if (existing !== null || disposed) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => reload(Math.min(wait * 2, RETRY_MAX_MS)), wait);
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") reload();
    };
    // Sin chats cargados no hace falta: los pide el efecto de arriba.
    if (useChatsStore.getState().chats) reload();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [folderId]);

  return useCallback(
    (chatId) => known.get(chatId) ?? (missing.has(chatId) ? null : undefined),
    [known, missing],
  );
}

/** Pide las dos listas y devuelve los ids que existen; `null` si alguna falló. */
async function reloadChatIds(): Promise<ReadonlySet<string> | null> {
  const { refresh, refreshArchived } = useChatsStore.getState();
  const [active, archived] = await Promise.all([refresh(), refreshArchived()]);
  if (!active || !archived) return null;
  return new Set([...active, ...archived].map((chat) => chat.id));
}
