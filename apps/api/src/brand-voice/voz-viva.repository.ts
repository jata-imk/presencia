import { Injectable } from "@nestjs/common";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  textoDePublicacion,
  type DecisionDeVoz,
  type EdicionDePublicacion,
  type IdDePropuestaDeVoz,
} from "@presencia/shared";
import { brandVoices, cardVersions, publicationCards } from "../db/schema.js";
import type { Tx } from "../db/db.service.js";
import { ahoraIso } from "../db/reloj.js";

// Lo que lee y escribe «Aprender de mis ediciones» (F12.5). Como el resto de
// los repositorios, sin filtrar por user_id: el RLS de la transacción es el
// filtro.

/**
 * Cuántas publicaciones se leen. Las reglas miran a lo más 6 por regla, pero
 * cada regla filtra las suyas (una sin emojis no cuenta para la de emojis):
 * con 40 sobra para que cada una llene su ventana sin leer todo el historial.
 */
const PUBLICACIONES_LEIDAS = 40;

@Injectable()
export class VozVivaRepository {
  /**
   * Las publicaciones que salieron (programadas, publicadas o que fallaron al
   * publicarse), con lo que escribió la IA y lo que quedó, de la más reciente a
   * la más vieja.
   *
   * - "Lo que escribió la IA" es su última versión escrita por la IA: la
   *   original (`chat`), una reescritura que pidió ("Más corto", `ai`) o la
   *   restauración de una de esas. Contra la v1, lo que recortó la IA a pedido
   *   contaba como si lo hubiera recortado el creator (revisión del PR6); y
   *   restaurar su PROPIA edición no la vuelve texto de la IA (revisión de la
   *   fase). Sin versiones, la card nunca cambió: original y final son lo
   *   mismo, y cuenta igual (programar el borrador tal cual también dice algo).
   * - Solo las que nacieron con esta voz (`folder_voice_id`, F12.7), no las de
   *   los chats que hoy la usan: si la voz de un cliente se borra, o su chat
   *   cambia de carpeta, lo que se editó para él no pasa a hablar del creator.
   *   Borrar el chat tampoco deshace la edición.
   * - Una sola por grupo multi-red: la misma edición hecha en Instagram y en
   *   Facebook es una decisión, no dos.
   */
  async ediciones(
    tx: Tx,
    voz: { id: string; isDefault: boolean },
  ): Promise<EdicionDePublicacion[]> {
    // Los nombres van escritos: en un select sin joins drizzle no antepone la
    // tabla, y `id` dentro de estas subconsultas sería ambiguo.
    const momento = sql<Date>`coalesce(
      (select max(v.updated_at) from ${cardVersions} v where v.card_id = publication_cards.id),
      publication_cards.created_at
    )`;
    const original = sql<unknown>`(
      select v.content from card_versions v
      left join card_versions r on r.card_id = v.card_id and r.n = v.restored_from
      where v.card_id = publication_cards.id
        and (v.source in ('chat', 'ai') or (v.source = 'restore' and r.source in ('chat', 'ai')))
      order by v.n desc limit 1
    )`;
    const filas = await tx
      .select({
        groupId: publicationCards.groupId,
        final: publicationCards.content,
        original,
        momento,
      })
      .from(publicationCards)
      .where(
        and(
          inArray(publicationCards.status, ["scheduled", "published", "failed"]),
          voz.isDefault
            ? isNull(publicationCards.folderVoiceId)
            : eq(publicationCards.folderVoiceId, voz.id),
        ),
      )
      .orderBy(desc(momento))
      .limit(PUBLICACIONES_LEIDAS);

    const grupos = new Set<string>();
    const salida: EdicionDePublicacion[] = [];
    for (const fila of filas) {
      if (fila.groupId) {
        if (grupos.has(fila.groupId)) continue;
        grupos.add(fila.groupId);
      }
      const final = textoDePublicacion(fila.final);
      const original = fila.original === null ? final : textoDePublicacion(fila.original);
      if (!final || !original) continue;
      // `momento` sale de una expresión cruda: el driver la entrega como texto.
      salida.push({ original, final, momento: new Date(fila.momento).toISOString() });
    }
    return salida;
  }

  /** Prende o apaga «Aprender de mis ediciones». No mueve `updated_at`: no cambia cómo suena la voz. */
  async setAprender(tx: Tx, id: string, aprender: boolean): Promise<void> {
    await tx.update(brandVoices).set({ learnFromEdits: aprender }).where(eq(brandVoices.id, id));
  }

  /**
   * Anota la decisión del creator sobre una regla o un hallazgo de voz de
   * Analíticas (`m-…`), sin tocar las demás. Tampoco
   * mueve `updated_at`: el rasgo aceptado llega por el PATCH de «Así escribes»,
   * que sí lo mueve.
   */
  async guardarDecision(
    tx: Tx,
    id: string,
    regla: IdDePropuestaDeVoz,
    decision: DecisionDeVoz,
  ): Promise<void> {
    // `at` con el reloj de Postgres, el mismo que fecha las versiones contra
    // las que se compara: con el de la app, un desfase entre servidores haría
    // que una edición anterior al "No" contara como posterior.
    const at = ahoraIso();
    await tx
      .update(brandVoices)
      .set({
        voiceProposalDecisions: sql`${brandVoices.voiceProposalDecisions} || jsonb_build_object(${regla}::text, jsonb_build_object('decision', ${decision}::text, 'at', ${at}))`,
      })
      .where(eq(brandVoices.id, id));
  }
}
