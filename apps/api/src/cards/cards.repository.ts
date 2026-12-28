import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import {
  IMAGE_JOB_STALE_MS,
  editChangesStyle,
  catalogImageStyleSchema,
  sameStyleReference,
  styleReferenceOf,
  type CardContent,
  type CardImageJob,
  type CardStatus,
  type ImageStyle,
  type SocialNetwork,
  type StyleReference,
  type StyleReferenceState,
} from "@presencia/shared";
import {
  assets,
  chats,
  folders,
  imageGenerations,
  messageAttachments,
  publicationCards,
} from "../db/schema.js";
import type { Tx } from "../db/db.service.js";
import { uuidOrNull } from "../db/uuid-or-null.js";
import { CARD_CHANGED_CHANNEL, encodeCardChanged } from "../realtime/card-events.js";

// Todo acceso a publication_cards vive aquí (patrón de ChatRepository).
// Las queries no filtran por user_id: el RLS de la transacción es el filtro.
//
// F8.6: toda escritura que cambia lo que ve el usuario avisa con
// `notifyChanged` DENTRO de su transacción (ver realtime/card-events.ts). Una
// escritura nueva que no lo haga deja la pantalla desactualizada hasta que el
// usuario recargue o vuelva a la pestaña.
//
// Eso incluye lo que Postgres cambiaría solo: `chat_id` y
// `social_account_id` son ON DELETE SET NULL, y un SET NULL del motor no pasa
// por acá ni avisa. Quien borra un chat o una cuenta llama antes a
// `detachFromChat` / `detachFromAccount`.

export type CardRow = typeof publicationCards.$inferSelect;

export interface MarkSchedulingInput {
  socialAccountId: string;
  scheduledAt: Date;
}

/** Filtros del popover del Calendario. Todos opcionales; ausente = sin filtrar. */
export interface CalendarFilters {
  status?: CardStatus[];
  network?: SocialNetwork[];
  folderId?: string;
}

/**
 * `updated_at` de toda escritura: el reloj de la base en el momento de
 * escribir la fila, no el del proceso al armar la query (F8.6).
 *
 * El navegador usa `updatedAt` como guardia de orden y descarta una versión
 * más vieja que la que ya tiene. Con `new Date()` el valor salía de la app
 * antes de esperar el lock de la fila: si el worker y la API escribían la
 * misma card a la vez, la que esperaba el lock quedaba última en la base pero
 * con un `updated_at` menor, y el navegador la descartaba para siempre.
 * `clock_timestamp()` se evalúa al escribir, después del lock, así que sigue
 * el orden real de las escrituras. (`now()` no serviría: es la hora de inicio
 * de la transacción.)
 */
const WRITTEN_AT = sql`clock_timestamp()`;

/**
 * Los estados en que el contenido de una card todavía se puede cambiar: lo
 * que no se ha mandado al proveedor. `failed` entra porque reintentar
 * programa de nuevo con el contenido que haya en ese momento.
 */
export const EDITABLE_CARD_STATUSES: CardStatus[] = ["draft", "failed"];

/** Lo mínimo que hace falta para avisar: de quién es la card y cuál. */
type ChangedRow = Pick<CardRow, "id" | "userId">;

/**
 * NOTIFY transaccional (F8.6): Postgres lo entrega solo si la transacción
 * hace COMMIT, y deduplica payloads idénticos dentro de la misma. Uno por
 * card: en un pase de reconciliación son pocas por usuario.
 */
async function notifyChanged(tx: Tx, rows: readonly ChangedRow[]): Promise<void> {
  for (const row of rows) {
    const payload = encodeCardChanged({ userId: row.userId, cardId: row.id });
    await tx.execute(sql`select pg_notify(${CARD_CHANGED_CHANNEL}, ${payload})`);
  }
}

@Injectable()
export class CardsRepository {
  async insertCard(
    tx: Tx,
    input: {
      userId: string;
      chatId: string;
      network: SocialNetwork;
      content: CardContent;
      groupId?: string | null;
    },
  ): Promise<CardRow> {
    // archetype se deriva de content.archetype (nunca un parámetro aparte):
    // hace imposible insertar una fila con archetype y content desalineados.
    const [card] = await tx
      .insert(publicationCards)
      .values({
        ...input,
        archetype: input.content.archetype,
        // F12.7: con qué voz nació. Se anota aquí y no se deduce después: la
        // voz, la carpeta o el chat pueden borrarse (ver schema.ts).
        folderVoiceId: sql`(
          select ${folders.brandVoiceId} from ${chats}
          join ${folders} on ${folders.id} = ${chats.folderId}
          where ${chats.id} = ${input.chatId}
        )`,
      })
      .returning();
    if (!card) throw new Error("No se pudo crear la card de publicación");
    await notifyChanged(tx, [card]);
    return card;
  }

  // La card nace durante el stream, antes de que exista el mensaje assistant
  // (que se inserta en onEnd) — backfill de message_id una vez que sí existe.
  // Sin NOTIFY: `message_id` no viaja en el DTO, así que no cambia nada de lo
  // que se ve, y el mismo turno ya avisó al insertar la card.
  async linkCardsToMessage(tx: Tx, cardIds: readonly string[], messageId: string): Promise<void> {
    if (cardIds.length === 0) return;
    await tx
      .update(publicationCards)
      .set({ messageId, updatedAt: WRITTEN_AT })
      .where(inArray(publicationCards.id, cardIds));
  }

  /**
   * F10.5: si alguna card del mensaje ya salió hacia la red (programada o
   * publicada). Borrarla al regenerar dejaría un post que se publica sin
   * card que lo represente ni forma de cancelarlo.
   */
  async hasSentCards(tx: Tx, messageId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: publicationCards.id })
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.messageId, messageId),
          inArray(publicationCards.status, ["scheduled", "published"]),
        ),
      )
      .limit(1);
    return row !== undefined;
  }

  // Se llama ANTES de borrar el mensaje (FK message_id es "set null", no
  // cascade): sin este paso las cards quedarían huérfanas en vez de
  // borradas al reintentar un turno (decisión de producto, F3 PR3).
  async deleteCardsByMessageId(tx: Tx, messageId: string): Promise<void> {
    const deleted = await tx
      .delete(publicationCards)
      .where(eq(publicationCards.messageId, messageId))
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, deleted);
  }

  /**
   * F10.8.2: borra los borradores de un turno cortado que terminaron de
   * crearse después del corte. El creator nunca los vio (su tool quedó a
   * medias en la respuesta guardada) y no tienen mensaje: sin esto quedaban
   * huérfanos. Solo borradores sin mensaje, por si acaso.
   */
  async deleteUnlinkedDrafts(tx: Tx, cardIds: string[]): Promise<void> {
    if (cardIds.length === 0) return;
    const deleted = await tx
      .delete(publicationCards)
      .where(
        and(
          inArray(publicationCards.id, cardIds),
          isNull(publicationCards.messageId),
          eq(publicationCards.status, "draft"),
        ),
      )
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, deleted);
  }

  /**
   * Suelta las cards de un chat que se va a borrar (F8.6). El FK haría lo
   * mismo con ON DELETE SET NULL, pero en silencio: sin este paso, otra
   * pestaña seguiría mostrando esas cards colgadas de un chat que ya no
   * existe. Va en la misma transacción que el DELETE del chat.
   */
  async detachFromChat(tx: Tx, chatId: string): Promise<void> {
    const detached = await tx
      .update(publicationCards)
      .set({ chatId: null, updatedAt: WRITTEN_AT })
      .where(eq(publicationCards.chatId, chatId))
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, detached);
  }

  /** Lo mismo que `detachFromChat`, para una cuenta conectada que se va a borrar. */
  async detachFromAccount(tx: Tx, socialAccountId: string): Promise<void> {
    const detached = await tx
      .update(publicationCards)
      .set({ socialAccountId: null, updatedAt: WRITTEN_AT })
      .where(eq(publicationCards.socialAccountId, socialAccountId))
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, detached);
  }

  // ── F6: ciclo de vida (programar/reprogramar/cancelar/reconciliar) ────

  /**
   * F10.5: lee la card y la bloquea hasta el final de la transacción. Quien
   * fusiona un cambio sobre el contenido que leyó (editar a mano, restaurar
   * una versión) lo necesita: sin el lock, una imagen elegida en otra pestaña
   * entre la lectura y la escritura se pisaría con la lectura vieja.
   * `no key update` y no `update`: no bloquea los inserts que referencian la
   * card (assets, versiones), igual que isImageJobCurrent.
   */
  async lockById(tx: Tx, id: string): Promise<CardRow | undefined> {
    const [row] = await tx
      .select()
      .from(publicationCards)
      .where(eq(publicationCards.id, id))
      .for("no key update");
    return row;
  }

  /**
   * F10.5: les da un grupo común a cards de turnos distintos que se
   * programan juntas (ver CardsService.unifyGroup). Avisa al stream: el
   * calendario agrupa con este campo.
   */
  async setGroupId(tx: Tx, ids: string[], groupId: string): Promise<void> {
    if (ids.length === 0) return;
    const rows = await tx
      .update(publicationCards)
      .set({ groupId, updatedAt: WRITTEN_AT })
      .where(inArray(publicationCards.id, ids))
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, rows);
  }

  /** F10.5: contenido y estado vivos de varias cards (el historial del chat). */
  async findContentByIds(
    tx: Tx,
    ids: string[],
  ): Promise<
    Pick<CardRow, "id" | "content" | "status" | "network" | "scheduledAt" | "imageJob">[]
  > {
    if (ids.length === 0) return [];
    return tx
      .select({
        id: publicationCards.id,
        content: publicationCards.content,
        status: publicationCards.status,
        network: publicationCards.network,
        scheduledAt: publicationCards.scheduledAt,
        imageJob: publicationCards.imageJob,
      })
      .from(publicationCards)
      .where(inArray(publicationCards.id, ids));
  }

  async findById(tx: Tx, id: string): Promise<CardRow | undefined> {
    const [row] = await tx.select().from(publicationCards).where(eq(publicationCards.id, id));
    return row;
  }

  /**
   * El estilo con que se hizo cada una de estas imágenes, de la generación que
   * la dibujó. Un recorte del carrusel no tiene la suya: cuenta la de la imagen
   * de la que salió. No aparecen las subidas, las que no guardaron estilo ni
   * las de un estilo que ya no está en el catálogo: aquí no se traduce al que lo
   * reemplazó, porque esto dice cómo se ve la imagen. Una hecha en Bento no
   * enseña cómo se ve Material.
   */
  async assetStyles(tx: Tx, assetIds: readonly string[]): Promise<Record<string, ImageStyle>> {
    if (assetIds.length === 0) return {};
    const drawn = sql`coalesce(${uuidOrNull(sql`${assets.metadata} ->> 'croppedFrom'`)}, ${assets.id})`;
    const rows = await tx
      .select({ id: assets.id, style: imageGenerations.style })
      .from(assets)
      .innerJoin(imageGenerations, eq(imageGenerations.assetId, drawn))
      .where(and(inArray(assets.id, [...new Set(assetIds)]), isNotNull(imageGenerations.style)));
    return Object.fromEntries(
      rows.flatMap((row) => {
        const style = catalogImageStyleSchema.safeParse(row.style);
        return style.success ? [[row.id, style.data]] : [];
      }),
    );
  }

  /**
   * De las cards que toman el estilo de una imagen: si sigue ahí y cuáles de su
   * carrusel se hicieron con ella. La referencia vive en el JSONB, sin llave
   * foránea: borrarla (con su chat o desde Biblioteca) no la quita de la card, y
   * aquí es donde se nota. Un adjunto solo cuenta si se envió en el chat de la
   * card; una card sin chat ya no tiene de dónde.
   *
   * Sin ninguna referencia en la lista no consulta nada.
   */
  async styleReferenceStates(
    tx: Tx,
    rows: readonly CardRow[],
  ): Promise<Map<string, StyleReferenceState>> {
    const cards = rows.flatMap((row) => {
      const content = row.content as CardContent;
      const reference = styleReferenceOf(content);
      return reference ? [{ row, content, reference }] : [];
    });
    if (cards.length === 0) return new Map();

    const attachmentIds = cards.flatMap(({ reference }) =>
      "attachmentId" in reference ? [reference.attachmentId] : [],
    );
    const assetIds = cards.flatMap(({ reference }) =>
      "assetId" in reference ? [reference.assetId] : [],
    );
    const sent =
      attachmentIds.length > 0
        ? await tx
            .select({ id: messageAttachments.id, chatId: messageAttachments.chatId })
            .from(messageAttachments)
            .where(
              and(
                inArray(messageAttachments.id, attachmentIds),
                eq(messageAttachments.kind, "image"),
                isNotNull(messageAttachments.messageId),
              ),
            )
        : [];
    const alive =
      assetIds.length > 0
        ? await tx.select({ id: assets.id }).from(assets).where(inArray(assets.id, assetIds))
        : [];
    // Solo en un carrusel hay otras imágenes con que comparar.
    const drawnWith = await this.drawnWith(
      tx,
      cards.flatMap(({ content }) =>
        content.archetype !== "video_script" && content.slides ? content.assetIds : [],
      ),
    );
    return new Map(
      cards.map(({ row, content, reference }) => [
        row.id,
        {
          available:
            "attachmentId" in reference
              ? row.chatId !== null &&
                sent.some((s) => s.id === reference.attachmentId && s.chatId === row.chatId)
              : alive.some((asset) => asset.id === reference.assetId),
          assetIds: [...new Set(content.assetIds)].filter((id) =>
            sameStyleReference(drawnWith.get(id) ?? null, reference),
          ),
        },
      ]),
    );
  }

  /**
   * Con qué imagen de referencia se hizo cada una de estas. Un recorte cuenta
   * por la imagen de la que salió, y un ajuste, por la que ajustó: una portada
   * «más cálida» sigue siendo de su serie, salvo que el ajuste le haya cambiado
   * la técnica (`editChangesStyle`) o la pasara a un estilo del catálogo. Es la
   * misma regla que guarda `style` en las demás (`assetStyles`), leída del
   * linaje porque la fila de un ajuste solo apunta a la imagen que ajustó.
   */
  private async drawnWith(
    tx: Tx,
    assetIds: readonly string[],
  ): Promise<Map<string, StyleReference>> {
    const found = new Map<string, StyleReference>();
    if (assetIds.length === 0) return found;
    const ids = sql.join(
      [...new Set(assetIds)].map((id) => sql`${id}::uuid`),
      sql`, `,
    );
    const result = await tx.execute<{
      root: string;
      kind: string;
      style: string | null;
      instruction: string | null;
      reference_use: string | null;
      reference_attachment_id: string | null;
      parent_asset_id: string | null;
    }>(sql`
      with recursive subida as (
        select a.id as root,
               coalesce(${uuidOrNull(sql`a.metadata ->> 'croppedFrom'`)}, a.id) as id,
               0 as depth
        from assets a where a.id in (${ids})
        union all
        select s.root,
               coalesce(${uuidOrNull(sql`p.metadata ->> 'croppedFrom'`)}, p.id),
               s.depth + 1
        from subida s
        join image_generations g on g.asset_id = s.id and g.kind = 'edit'
        join assets p on p.id = g.parent_asset_id
        -- Un ciclo no puede pasar (un ajuste siempre es un asset nuevo); el
        -- tope es por si llegara, como en LibraryRepository.lineage.
        where s.depth < 50
      )
      select s.root, g.kind, g.style, g.instruction, g.reference_use,
             g.reference_attachment_id, g.parent_asset_id
      from subida s
      join image_generations g on g.asset_id = s.id
      order by s.root, s.depth`);
    // De la imagen hacia atrás: la primera que no sea un ajuste decide.
    const decided = new Set<string>();
    for (const row of result.rows) {
      if (decided.has(row.root)) continue;
      const keepsStyle = row.style === null && !editChangesStyle(row.instruction ?? "");
      if (row.kind === "edit" && keepsStyle) continue;
      decided.add(row.root);
      if (row.kind === "edit" || row.reference_use !== "inspire") continue;
      if (row.reference_attachment_id) {
        found.set(row.root, { attachmentId: row.reference_attachment_id });
      } else if (row.parent_asset_id) {
        found.set(row.root, { assetId: row.parent_asset_id });
      }
    }
    return found;
  }

  /**
   * F10: cambia el contenido (la imagen elegida, el prompt) de una card que
   * todavía se puede editar. `undefined` si ya no se puede.
   *
   * El estado se revisa en el WHERE y no antes, en un `if`: entre leer la
   * card y escribirla, otro request puede programarla, y un post programado
   * ya viajó al proveedor con el contenido de antes. Cambiarlo acá dejaría la
   * card mostrando una imagen que no es la que se va a publicar.
   */
  async updateContentIfEditable(
    tx: Tx,
    id: string,
    content: CardContent,
    options: { imageJob?: "keep" | "clearUnlessRunning" | "supersedeStale" } = {},
  ): Promise<CardRow | undefined> {
    const staleBefore = new Date(Date.now() - IMAGE_JOB_STALE_MS).toISOString();
    const running = sql`(${publicationCards.imageJob}->>'status' = 'generating' and ${publicationCards.imageJob}->>'startedAt' >= ${staleBefore})`;
    const stale = sql`(${publicationCards.imageJob}->>'status' = 'generating' and ${publicationCards.imageJob}->>'startedAt' < ${staleBefore})`;
    // Qué pasa con el último trabajo de imagen cuando el usuario elige o
    // sube otra:
    //
    // - `clearUnlessRunning` (subir la propia): el usuario resolvió la imagen
    //   por otro lado, y el aviso del último intento ya no dice nada. Solo se
    //   respeta uno que de verdad sigue corriendo.
    // - `supersedeStale` (elegir otra versión): un "generando" que ya pasó el
    //   corte se da por reemplazado.
    //
    // En los dos casos lo que importa es el trabajo viejo: la card ya le dijo
    // al usuario que falló, y el usuario ya eligió. Sin borrarlo, si ese job
    // terminara tarde pisaría la imagen elegida (`finishImageJob` compara
    // solo el id) y cobraría algo que se anunció como no cobrado.
    const imageJob =
      options.imageJob === "clearUnlessRunning"
        ? sql`case when ${running} then ${publicationCards.imageJob} else null end`
        : options.imageJob === "supersedeStale"
          ? sql`case when ${stale} then null else ${publicationCards.imageJob} end`
          : undefined;
    const [row] = await tx
      .update(publicationCards)
      .set({
        content,
        ...(imageJob ? { imageJob } : {}),
        updatedAt: WRITTEN_AT,
      })
      .where(
        and(eq(publicationCards.id, id), inArray(publicationCards.status, EDITABLE_CARD_STATUSES)),
      )
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * F10: arranca un trabajo de imagen, o `undefined` si no se puede: la card
   * ya no es editable, o ya hay uno corriendo.
   *
   * Es el candado contra el doble click, y por eso la condición vive en el
   * WHERE: dos requests simultáneos no pueden pasar los dos. "Corriendo" es
   * `generating` con menos de IMAGE_JOB_STALE_MS; uno más viejo se da por
   * muerto (el worker se reinició a la mitad) y se deja pisar, o el botón
   * quedaría apagado para siempre.
   *
   * Si viene `imagePrompt`, se guarda en la misma escritura: es el prompt
   * que el usuario editó antes de apretar "Generar". Se fusiona en SQL sobre
   * la fila que se escribe, y no con un contenido armado antes: entre leer la
   * card y llegar acá pasan varias idas a la base, y una imagen subida en ese
   * hueco (otra pestaña) se habría pisado con la lectura vieja.
   */
  async startImageJob(
    tx: Tx,
    id: string,
    job: CardImageJob,
    imagePrompt?: string,
  ): Promise<CardRow | undefined> {
    const staleBefore = new Date(Date.now() - IMAGE_JOB_STALE_MS).toISOString();
    const [row] = await tx
      .update(publicationCards)
      .set({
        imageJob: job,
        ...(imagePrompt !== undefined
          ? {
              content: sql`jsonb_set(${publicationCards.content}, '{imagePrompt}', to_jsonb(${imagePrompt}::text))`,
            }
          : {}),
        updatedAt: WRITTEN_AT,
      })
      .where(
        and(
          eq(publicationCards.id, id),
          inArray(publicationCards.status, EDITABLE_CARD_STATUSES),
          or(
            isNull(publicationCards.imageJob),
            sql`${publicationCards.imageJob}->>'status' <> 'generating'`,
            sql`${publicationCards.imageJob}->>'startedAt' < ${staleBefore}`,
          ),
        ),
      )
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * F10: cierra el trabajo de imagen con su resultado y, si la card sigue
   * siendo editable y salió alguna imagen, deja elegida `selectAssetId`.
   * El contenido se arma acá, sobre la fila bloqueada, y no antes: así no
   * pisa un cambio que haya llegado mientras el generador trabajaba.
   *
   * Solo toca la card si el trabajo en ella sigue siendo ESTE (`job.id`): si
   * el usuario dio por muerto uno lento y arrancó otro, el viejo al terminar
   * no le pisa el estado al nuevo. La fila se bloquea para que el chequeo y
   * la escritura no tengan otra escritura en medio.
   */
  /**
   * F10: ¿este lote sigue siendo el trabajo vivo de la card? Bloquea la fila:
   * se llama en la transacción que cobra, y la respuesta tiene que valer
   * hasta que el cobro se escriba.
   *
   * Vivo es: el mismo id, todavía `generating` y sin pasar el corte de
   * IMAGE_JOB_STALE_MS. Pasado el corte, la card ya le dijo al usuario "no
   * se pudo generar, no se cobró", y eso se cumple aunque el job termine.
   *
   * `FOR NO KEY UPDATE` y no `FOR UPDATE`: las imágenes de un trabajo (los
   * slides de un carrusel) cobran en paralelo e insertan un asset con FK a
   * esta card, y ese insert toma `KEY SHARE` sobre la fila. `FOR UPDATE`
   * choca con él y las transacciones se esperaban mutuamente (deadlock en CI); `NO KEY UPDATE`
   * es compatible y sigue ordenando a las escrituras de la card.
   */
  /**
   * PR C: renueva el `startedAt` de un trabajo vivo. «Aplicar a todo» va de 3
   * en 3, y un carrusel de 10 puede pasar del corte de IMAGE_JOB_STALE_MS
   * aunque cada imagen tarde lo de siempre. Renovarlo al empezar cada imagen
   * mueve el corte, y todo lo que lo lee (el cobro, el panel, la web) sigue
   * igual: ninguna imagen pasa de la cadena (IMAGE_CHAIN_BUDGET_MS) contada
   * desde que empezó. Un trabajo ya vencido no revive: false.
   */
  async renewImageJob(tx: Tx, id: string, batchId: string): Promise<boolean> {
    const staleBefore = new Date(Date.now() - IMAGE_JOB_STALE_MS).toISOString();
    const [row] = await tx
      .update(publicationCards)
      .set({
        imageJob: sql`jsonb_set(${publicationCards.imageJob}, '{startedAt}', to_jsonb(${new Date().toISOString()}::text))`,
      })
      .where(
        and(
          eq(publicationCards.id, id),
          sql`${publicationCards.imageJob}->>'id' = ${batchId}`,
          sql`${publicationCards.imageJob}->>'status' = 'generating'`,
          sql`${publicationCards.imageJob}->>'startedAt' >= ${staleBefore}`,
        ),
      )
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row !== undefined;
  }

  async isImageJobCurrent(tx: Tx, id: string, batchId: string): Promise<boolean> {
    const [row] = await tx
      .select({ imageJob: publicationCards.imageJob })
      .from(publicationCards)
      .where(eq(publicationCards.id, id))
      .for("no key update");
    const job = row?.imageJob as CardImageJob | null | undefined;
    return (
      job?.id === batchId &&
      job.status === "generating" &&
      Date.now() - Date.parse(job.startedAt) <= IMAGE_JOB_STALE_MS
    );
  }

  async finishImageJob(
    tx: Tx,
    id: string,
    job: CardImageJob,
    /**
     * Qué hacer con el contenido si la card sigue editable: poner las imágenes
     * que salieron en su lugar (F10.6: cada una en su slide). Se aplica sobre
     * la fila bloqueada, no sobre una copia leída antes.
     */
    place?: (content: CardContent) => CardContent,
  ): Promise<CardRow | undefined> {
    const [current] = await tx
      .select()
      .from(publicationCards)
      .where(eq(publicationCards.id, id))
      .for("update");
    if (!current || (current.imageJob as CardImageJob | null)?.id !== job.id) return undefined;
    const editable = EDITABLE_CARD_STATUSES.includes(current.status);
    const [row] = await tx
      .update(publicationCards)
      .set({
        imageJob: job,
        ...(place && editable ? { content: place(current.content as CardContent) } : {}),
        updatedAt: WRITTEN_AT,
      })
      .where(eq(publicationCards.id, id))
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  /** F12.9 PR6: el id corto con que el modelo nombra una publicación. Dos bastan para saber que no es claro. */
  async findByIdPrefix(tx: Tx, prefix: string): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(sql`starts_with(${publicationCards.id}::text, ${prefix.toLowerCase()})`)
      .limit(2);
  }

  async listByChat(tx: Tx, chatId: string): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(eq(publicationCards.chatId, chatId))
      .orderBy(publicationCards.createdAt);
  }

  /**
   * Usado por ChatService.deleteChat (F6 PR8): borrar un chat con cards
   * "scheduled" cancelaría un post real en postfa.st sin que nadie lo haya
   * pedido — se rechaza el borrado en vez de cancelar en silencio.
   */
  async hasScheduledCards(tx: Tx, chatId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: publicationCards.id })
      .from(publicationCards)
      .where(and(eq(publicationCards.chatId, chatId), eq(publicationCards.status, "scheduled")))
      .limit(1);
    return row !== undefined;
  }

  /**
   * Mismo criterio que hasScheduledCards pero por cuenta conectada — usado
   * por ChannelsService.deleteAccount (borrado permanente, F6 follow-up):
   * borrar la cuenta es seguro para el schema (social_account_id es "set
   * null"), pero borrarla con una card "scheduled" apuntándole dejaría un
   * compromiso real en postfa.st sin cuenta local que lo referencie.
   */
  async hasScheduledCardsForAccount(tx: Tx, socialAccountId: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: publicationCards.id })
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.socialAccountId, socialAccountId),
          eq(publicationCards.status, "scheduled"),
        ),
      )
      .limit(1);
    return row !== undefined;
  }

  /**
   * Primer paso de programar/reprogramar: fija destino y horario, deja
   * `provider_ref` en null a propósito — CardsService lo llena en una
   * segunda transacción SOLO si la llamada al proveedor tuvo éxito
   * (invariante DB↔PostFast: nunca queda "scheduled" con una llamada que
   * en realidad falló a medio camino).
   */
  async markScheduling(tx: Tx, id: string, input: MarkSchedulingInput): Promise<CardRow> {
    const [row] = await tx
      .update(publicationCards)
      .set({
        status: "scheduled",
        socialAccountId: input.socialAccountId,
        scheduledAt: input.scheduledAt,
        providerRef: null,
        errorDetail: null,
        updatedAt: WRITTEN_AT,
      })
      .where(eq(publicationCards.id, id))
      .returning();
    if (!row) throw new Error("No se pudo programar la publicación");
    await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * Reprogramar una card que YA está programada y conserva su post del otro
   * lado: solo cambia la hora.
   *
   * A diferencia de `markScheduling`, NO pone `provider_ref` en null. Ese
   * null existe para el caso "puede que la llamada al proveedor no llegue a
   * crear nada"; acá el post ya existe y el proveedor lo va a mover (o a
   * recrearlo devolviendo otra ref). Anularlo abriría, sin necesidad, la
   * misma ventana de card huérfana que el puerto ahora permite evitar
   * (ver PublishingProvider.reschedule y ADR-009, addendum de F7.5 PR3).
   */
  async markRescheduled(
    tx: Tx,
    id: string,
    input: { scheduledAt: Date },
  ): Promise<CardRow | undefined> {
    const [row] = await tx
      .update(publicationCards)
      .set({
        scheduledAt: input.scheduledAt,
        errorDetail: null,
        updatedAt: WRITTEN_AT,
      })
      // Guardia `status='scheduled'`, misma familia que
      // attachProviderRefIfScheduled y por el mismo motivo. Este UPDATE
      // corre dos veces: al empezar a reprogramar y, si el proveedor
      // rechaza, para devolver la card a su horario viejo. En ese segundo
      // caso el usuario pudo haberle dado Cancelar mientras la llamada
      // seguía en vuelo — sin la guardia, la restauración RESUCITARÍA como
      // "scheduled" una card que él acaba de mandar a draft, y encima sin
      // cuenta ni provider_ref (cancelSchedule los limpia).
      //
      // Tampoco se escribe `status: "scheduled"`: la guardia ya garantiza
      // que lo era. Así este método no puede cambiar de estado a nadie,
      // solo mover la hora.
      .where(and(eq(publicationCards.id, id), eq(publicationCards.status, "scheduled")))
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  async attachProviderRef(tx: Tx, id: string, providerRef: string): Promise<CardRow> {
    const [row] = await tx
      .update(publicationCards)
      .set({ providerRef, updatedAt: WRITTEN_AT })
      .where(eq(publicationCards.id, id))
      .returning();
    if (!row) throw new Error("No se pudo confirmar la programación de la publicación");
    await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * Variante de attachProviderRef con guardia `status = 'scheduled'`
   * (code review 2026-08-20 — race real): entre que schedule() marca
   * "scheduled" y la llamada de red al proveedor resuelve, cancelSchedule()
   * puede correr sobre la misma card mientras `provider_ref` sigue null —
   * su guard `if (card.providerRef)` no ve nada que cancelar del lado del
   * proveedor y la deja en "draft". Si attachProviderRef corriera sin
   * condición después, estamparía un providerRef real sobre esa fila
   * "draft" — un post de verdad en PostFast sin ninguna card "scheduled"
   * que lo referencie (reconcileDueCards tampoco lo encuentra, solo mira
   * status='scheduled'). Con la guardia, si la fila ya no está
   * "scheduled", el UPDATE no afecta ninguna fila y el caller (ver
   * CardsService.schedule) sabe que debe cancelar el post huérfano en vez
   * de asumir que se programó.
   */
  async attachProviderRefIfScheduled(
    tx: Tx,
    id: string,
    providerRef: string,
  ): Promise<CardRow | undefined> {
    const [row] = await tx
      .update(publicationCards)
      .set({ providerRef, updatedAt: WRITTEN_AT })
      .where(and(eq(publicationCards.id, id), eq(publicationCards.status, "scheduled")))
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  /** El schedule() al proveedor falló tras marcar "scheduled" — vuelve a draft sin destino. */
  async resetToDraft(tx: Tx, id: string, errorDetail: unknown): Promise<CardRow> {
    const [row] = await tx
      .update(publicationCards)
      .set({
        status: "draft",
        socialAccountId: null,
        scheduledAt: null,
        providerRef: null,
        errorDetail,
        updatedAt: WRITTEN_AT,
      })
      .where(eq(publicationCards.id, id))
      .returning();
    if (!row) throw new Error("No se pudo revertir la publicación a borrador");
    await notifyChanged(tx, [row]);
    return row;
  }

  /** Cancelar programación (decisión de producto, presencia-chat.md): vuelve a draft, no a "canceled". */
  async cancelSchedule(tx: Tx, id: string): Promise<CardRow> {
    const [row] = await tx
      .update(publicationCards)
      .set({
        status: "draft",
        socialAccountId: null,
        scheduledAt: null,
        providerRef: null,
        errorDetail: null,
        updatedAt: WRITTEN_AT,
      })
      .where(eq(publicationCards.id, id))
      .returning();
    if (!row) throw new Error("No se pudo cancelar la programación");
    await notifyChanged(tx, [row]);
    return row;
  }

  /** Fallo terminal (proveedor confirmó FAILED, o nunca confirmó nada) — se queda visible, no vuelve a draft solo. */
  async markFailed(tx: Tx, id: string, errorDetail: unknown): Promise<CardRow> {
    const [row] = await tx
      .update(publicationCards)
      .set({ status: "failed", errorDetail, failedAt: WRITTEN_AT, updatedAt: WRITTEN_AT })
      .where(eq(publicationCards.id, id))
      .returning();
    if (!row) throw new Error("No se pudo marcar la publicación como fallida");
    await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * Cierra las huérfanas de un pase de reconciliación: varias cards con el
   * MISMO errorDetail en un solo UPDATE (code review 2026-08-20) en vez de una
   * transacción por card.
   *
   * La guardia es anti-carrera (misma familia que
   * `attachProviderRefIfScheduled`) y sigue una regla que vale para las tres
   * escrituras del barrido: **repetir la condición con la que se leyó la fila**.
   * El pase LEE en una transacción y ESCRIBE en otra, y desde F8 corre cada
   * minuto sin depender de que nadie mire; todo lo que la fila dejó de cumplir
   * entremedio significa que ya no es el caso que se decidió atender.
   *
   * Acá eso es `scheduled` + sin `provider_ref` + `updated_at` viejo. Sin el
   * `updated_at`, un usuario que cancela y reprograma en el mismo minuto vuelve
   * a dejar la card `scheduled` sin ref pero recién tocada, la guardia pasaría,
   * y el pase mataría un intento que está justo en vuelo — y al contestar el
   * proveedor, `persistProviderRef` cancelaría un post creado sin problema.
   */
  async markOrphansFailed(
    tx: Tx,
    ids: string[],
    cutoff: Date,
    errorDetail: unknown,
  ): Promise<void> {
    if (ids.length === 0) return;
    const failed = await tx
      .update(publicationCards)
      .set({ status: "failed", errorDetail, failedAt: WRITTEN_AT, updatedAt: WRITTEN_AT })
      .where(
        and(
          inArray(publicationCards.id, ids),
          eq(publicationCards.status, "scheduled"),
          isNull(publicationCards.providerRef),
          lt(publicationCards.updatedAt, cutoff),
        ),
      )
      // Solo las que la guardia dejó pasar: avisar de las demás sería
      // anunciar un cambio que no ocurrió.
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, failed);
  }

  /**
   * Cierra las vencidas que el proveedor no confirmó. Misma regla: la guardia
   * repite la condición del read — `scheduled`, el par `(id, provider_ref)`, y
   * `scheduled_at` todavía vencida.
   *
   * El par por sí solo NO alcanza, y es un detalle que se nos pasó primero:
   * `markRescheduled` conserva el `provider_ref` a propósito, y el `PATCH` de
   * Upload-Post devuelve el MISMO `job_id`. O sea que una card reprogramada a
   * la semana que viene puede seguir teniendo el par idéntico — lo único que
   * cambió es su hora. Sin el `scheduled_at`, el pase la marcaría fallida por
   * lo que el proveedor dijo del pase anterior.
   */
  async markDueFailed(
    tx: Tx,
    cards: readonly { id: string; providerRef: string }[],
    cutoff: Date,
    errorDetail: unknown,
  ): Promise<void> {
    if (cards.length === 0) return;
    const failed = await tx
      .update(publicationCards)
      .set({ status: "failed", errorDetail, failedAt: WRITTEN_AT, updatedAt: WRITTEN_AT })
      .where(
        and(
          eq(publicationCards.status, "scheduled"),
          lt(publicationCards.scheduledAt, cutoff),
          matchesAnyRef(cards),
        ),
      )
      .returning({ id: publicationCards.id, userId: publicationCards.userId });
    await notifyChanged(tx, failed);
  }

  /**
   * Marca publicada solo si la card sigue siendo la que se consultó: misma
   * guardia que `markDueFailed` y por la misma carrera, agravada porque acá el
   * pase habla con el proveedor entremedio (hasta 30s). Sin ella, una card
   * cancelada durante esa llamada se le reportaría al usuario como publicada, y
   * una reprogramada perdería su horario nuevo — incluso conservando la misma
   * ref, que es lo que pasa con el `PATCH` de Upload-Post; por eso la guardia
   * incluye `scheduled_at` y no solo el par.
   *
   * Devuelve `undefined` cuando la card se movió — no es un error, es el caso
   * que la guardia existe para detectar.
   */
  async markPublishedIfStillScheduled(
    tx: Tx,
    input: {
      id: string;
      providerRef: string;
      cutoff: Date;
      publishedAt: Date;
      postUrl: string | null;
      platformPostId: string | null;
    },
  ): Promise<CardRow | undefined> {
    const [row] = await tx
      .update(publicationCards)
      .set({
        status: "published",
        publishedAt: input.publishedAt,
        postUrl: input.postUrl,
        platformPostId: input.platformPostId,
        errorDetail: null,
        updatedAt: WRITTEN_AT,
      })
      .where(
        and(
          eq(publicationCards.id, input.id),
          eq(publicationCards.providerRef, input.providerRef),
          eq(publicationCards.status, "scheduled"),
          lt(publicationCards.scheduledAt, input.cutoff),
        ),
      )
      .returning();
    if (row) await notifyChanged(tx, [row]);
    return row;
  }

  /**
   * Las dos ramas de la reconciliación en UNA query (F8): huérfanas —
   * `scheduled` sin `provider_ref` y sin tocarse desde antes del cutoff — y
   * debidas — `scheduled` con `provider_ref` cuya hora ya pasó.
   *
   * Sirve para los dos caminos sin cambiar de query: dentro de
   * `runWithTenant` el RLS la acota al usuario del momento, y dentro de
   * `runWorkerScan` la policy `worker_scan` la deja ver, de todos los tenants,
   * las cards `scheduled` que el pase puede llegar a necesitar — las huérfanas
   * (sin `provider_ref`, aunque su fecha sea futura) y las que ya vencieron
   * (migraciones 0017 y 0019). Las programadas a futuro con `provider_ref` no
   * las ve, y tampoco las pide. El service separa las dos categorías al
   * agrupar por usuario, mirando el `provider_ref`.
   */
  async listReconcilable(tx: Tx, cutoff: Date): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.status, "scheduled"),
          or(
            and(isNull(publicationCards.providerRef), lt(publicationCards.updatedAt, cutoff)),
            and(isNotNull(publicationCards.providerRef), lt(publicationCards.scheduledAt, cutoff)),
          ),
        ),
      );
  }

  /**
   * Las cards publicadas que podrían necesitar una lectura de métricas
   * (F8.7). Se llama desde `runWorkerScan`, así que devuelve las de TODOS los
   * usuarios: lo que se ve lo decide la policy `worker_metrics_scan`
   * (migración 0026), que ya filtra por estado, por tener id nativo y por la
   * ventana de 35 días.
   *
   * Las condiciones se repiten igual acá aunque la policy ya las aplique. No
   * es redundancia por las dudas: sin ellas, la query pediría un índice
   * distinto del parcial que existe, y sobre todo este repositorio se lee
   * también desde `runWithTenant`, donde la policy del worker NO aplica y el
   * filtro tiene que estar en el SQL.
   *
   * La política fina (cada cuándo volver a preguntar) NO vive acá: necesita
   * el último snapshot de cada post, que es una tabla con RLS por tenant.
   * Ver `frescura.ts`.
   */
  async listPublishedForMetrics(tx: Tx, desde: Date): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.status, "published"),
          isNotNull(publicationCards.platformPostId),
          gte(publicationCards.publishedAt, desde),
        ),
      );
  }

  async findConflicts(tx: Tx, from: Date, to: Date): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.status, "scheduled"),
          gte(publicationCards.scheduledAt, from),
          lte(publicationCards.scheduledAt, to),
        ),
      );
  }

  /**
   * F7: todo lo que cae en el rango visible del Calendario, en cualquier
   * estado. Hermana de findConflicts, no un reemplazo: aquella responde
   * "¿choca con algo ya programado?" (solo `scheduled`) y la consume el
   * ScheduleDrawer; esta responde "¿qué hay en pantalla?".
   *
   * Pega contra el índice `cards_calendar (user_id, scheduled_at)`. El
   * user_id no aparece en el WHERE porque lo pone el RLS, pero sigue siendo
   * la primera columna del índice: el planner lo usa igual.
   *
   * Sin paginación a propósito: el rango es un mes (o una semana, o un día),
   * acotado por construcción. Si algún día un mes trae miles de cards, el
   * corte natural es por rango más chico, no por offset.
   */
  async listByRange(
    tx: Tx,
    from: Date,
    to: Date,
    filters: CalendarFilters = {},
  ): Promise<CardRow[]> {
    const conditions = [
      gte(publicationCards.scheduledAt, from),
      lte(publicationCards.scheduledAt, to),
    ];
    if (filters.status?.length) {
      conditions.push(inArray(publicationCards.status, filters.status));
    }
    if (filters.network?.length) {
      conditions.push(inArray(publicationCards.network, filters.network));
    }

    const base = tx.select(getTableColumns(publicationCards)).from(publicationCards).$dynamic();
    // La carpeta vive en el chat que originó la card, no en la card. El join
    // es INNER a propósito: una card huérfana (chat eliminado, chat_id null)
    // no tiene carpeta de la cual derivar, así que no matchea ningún filtro
    // por carpeta — desaparece del listado filtrado, y eso es correcto.
    const filtered = filters.folderId
      ? base
          .innerJoin(chats, eq(publicationCards.chatId, chats.id))
          .where(and(...conditions, eq(chats.folderId, filters.folderId)))
      : base.where(and(...conditions));

    // Desempate por createdAt: las N redes de un grupo multi-red comparten
    // scheduled_at exacto, y sin segundo criterio Postgres puede devolverlas
    // en orden distinto entre requests — el grupo "bailaría" al refrescar.
    return filtered.orderBy(asc(publicationCards.scheduledAt), asc(publicationCards.createdAt));
  }

  /**
   * F12.9: las que siguen en `failed` y fallaron desde `since`, la más vieja primero.
   * Por cuándo fallaron y no por su fecha: una que el proveedor no confirmó falla al
   * programarla, con su fecha todavía adelante. Las de antes de la columna no la traen
   * y cuentan por su fecha.
   */
  async listFailedSince(tx: Tx, since: Date, network?: SocialNetwork): Promise<CardRow[]> {
    const failedAt = sql`coalesce(${publicationCards.failedAt}, ${publicationCards.scheduledAt})`;
    return tx
      .select()
      .from(publicationCards)
      .where(
        and(
          eq(publicationCards.status, "failed"),
          sql`${failedAt} >= ${since.toISOString()}::timestamptz`,
          network ? eq(publicationCards.network, network) : undefined,
        ),
      )
      .orderBy(asc(failedAt), asc(publicationCards.createdAt));
  }

  /**
   * F7: la bandeja de borradores del panel izquierdo — cards creadas en Chat
   * que todavía no tienen fecha. `scheduled_at IS NULL` además del estado:
   * cancelSchedule() devuelve la card a `draft` pero limpia scheduled_at, así
   * que la condición es redundante hoy; se deja explícita porque el panel
   * promete "sin fecha programada" y esa promesa no debe depender de que
   * ningún otro camino olvide limpiar la columna.
   */
  async listDrafts(tx: Tx): Promise<CardRow[]> {
    return tx
      .select()
      .from(publicationCards)
      .where(and(eq(publicationCards.status, "draft"), isNull(publicationCards.scheduledAt)))
      .orderBy(desc(publicationCards.createdAt));
  }
}

/** `(id = a AND provider_ref = x) OR (id = b AND provider_ref = y) OR ...` */
function matchesAnyRef(cards: readonly { id: string; providerRef: string }[]) {
  return or(
    ...cards.map((card) =>
      and(eq(publicationCards.id, card.id), eq(publicationCards.providerRef, card.providerRef)),
    ),
  );
}
