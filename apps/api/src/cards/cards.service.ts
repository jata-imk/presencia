import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  IMAGE_JOB_STALE_MS,
  NETWORK_LABELS,
  NETWORK_MAX_IMAGES,
  NETWORKS_REQUIRING_MEDIA,
  type CardContent,
  type CardImageJob,
  type PublicationCardDto,
  type ScheduleCardBody,
  type ScheduleGroupBody,
  type ScheduleGroupResultItem,
  type SocialNetwork,
} from "@presencia/shared";
import { randomUUID } from "node:crypto";
import { isMissingObject } from "../assets/asset-storage.js";
import { AssetsService } from "../assets/assets.service.js";
import { ChannelsRepository } from "../channels/channels.repository.js";
import { DbService, type Tx } from "../db/db.service.js";
import { summarizeFailures } from "../jobs/summarize-failures.js";
import {
  PublishingRateLimitError,
  PublishingRejectedError,
  PublishingUnavailableError,
} from "../publishing/errors.js";
import {
  PUBLISHING_PROVIDER,
  type PreparedMedia,
  type PublishingProvider,
  type SchedulePostRequest,
} from "../publishing/publishing.provider.js";
import { parseHttpUrl } from "../publishing/http-url.js";
import { toHttpException as toProviderHttpException } from "../publishing/to-http-exception.js";
import {
  CardsRepository,
  EDITABLE_CARD_STATUSES,
  type CalendarFilters,
  type CardRow,
} from "./cards.repository.js";

// Ciclo de vida de la card (F6, ADR-009 addendum): programar, reprogramar,
// cancelar, reconciliar. Reglas duras:
//
// - Solo draft→scheduled, scheduled→scheduled (reprogramar) y
//   failed→scheduled (reintentar tras un fallo del proveedor). Cualquier
//   otra transición es 409 — publicada/cancelada no se reprograman desde
//   acá (Adaptar/regenerar crea una card nueva).
// - Invariante DB↔PostFast: markScheduling dejar provider_ref en null a
//   propósito; solo se llena si la llamada al proveedor tuvo éxito.
//   Si falla, la reacción depende de qué tan seguros estamos de que NO pasó
//   nada del otro lado (ver classifyScheduleFailure): un rechazo explícito
//   del proveedor (4xx, "rejected") sí vuelve a draft sin dudar — nunca se
//   creó nada. Pero un fallo AMBIGUO (5xx, red, o una respuesta 2xx que no
//   pudimos interpretar — "ambiguous") va a failed, no a draft: el
//   proveedor pudo haber creado el efecto real de todos modos (incidente
//   2026-08-18: PostFast sí creó y programó un post real, solo el parseo
//   de la respuesta falló después — resetear a draft ahí habría borrado
//   scheduledAt/socialAccountId, el único rastro para ubicar ese post real
//   a mano). markFailed no limpia esos campos ni provider_ref, así que el
//   rastro sobrevive y la card queda retomable (failed está en
//   SCHEDULABLE_STATUSES) sin invitar un reintento silencioso — el mensaje
//   avisa explícitamente de revisar el proveedor antes de reintentar.
//   reconcileDueCards detecta y cierra el hueco equivalente (sin
//   provider_ref, scheduled vencido) si el proceso muere entre las dos
//   transacciones — misma lógica, misma reacción (markFailed).
//   OJO: esa invariante vale para PROGRAMAR. Reprogramar (abajo) conserva
//   el provider_ref a propósito, así que su hueco es otro y más chico: si
//   el proceso muere entre markRescheduled y la llamada al proveedor, la
//   fila dice el horario NUEVO mientras el proveedor sigue con el VIEJO.
//   No lo detecta el barrido como huérfana (hay provider_ref), pero tampoco se
//   pierde nada: el post existe y se publica, y el primer pase de
//   reconciliación posterior a esa publicación lo marca published. Lo que
//   hay entremedio es un calendario que miente un rato, no una card rota.
// - Reprogramar tiene DOS caminos, y cuál se toma lo decide qué cambió:
//   si solo cambia la hora (misma cuenta, card ya "scheduled" con un post
//   vivo del otro lado) va por provider.reschedule(), que en un proveedor
//   con update de verdad mueve el post y conserva su provider_ref. Cambiar
//   de cuenta es otro destino, no el mismo post movido: sigue siendo
//   cancel(viejo) + schedule(nuevo).
//   Que PostFast no tenga endpoint de update ya no se nota acá: lo emula su
//   adapter (ver PostFastProvider.reschedule), que es donde vive el hueco
//   de "puede quedar un post duplicado" — es un rasgo suyo, no del dominio.
// - La semántica de fallo de reprogramar NO es la de programar, a
//   propósito: un rechazo explícito devuelve la card a su horario viejo en
//   vez de mandarla a draft. La card ya estaba válidamente programada;
//   reprogramar y fallar no debe costarte la programación que tenías. Un
//   fallo ambiguo sí va a failed, igual que en schedule().
// - Cancelar programación → draft, no "canceled" (decisión de producto,
//   presencia-chat.md: el contenido sigue siendo útil). "canceled" del enum
//   queda para descartar una card en Biblioteca (fuera de F6).

const MIN_LEAD_MS = 5 * 60 * 1000;
const RECONCILE_GRACE_MS = 2 * 60 * 1000;
// El cron corre cada minuto; esto es solo el respaldo para cuando el worker
// está caído, así que no tiene por qué pisarle los talones.
const RECONCILE_COOLDOWN_MS = 5 * 60 * 1000;
const PROVIDER_BATCH_SIZE = 100;

const ORPHANED_REASON = "No se pudo confirmar la programación con el proveedor de publicación.";
const UNCONFIRMED_REASON = "El proveedor de publicación no confirmó esta publicación.";

const SCHEDULABLE_STATUSES: ReadonlySet<CardRow["status"]> = new Set([
  "draft",
  "scheduled",
  "failed",
]);

@Injectable()
export class CardsService {
  // Cooldown en memoria por proceso (mismo criterio pragmático que
  // CreditsService.ensureCurrentCycle antes de F8: un solo proceso hoy, no
  // hace falta Redis para esto). Si algún día hay más de una instancia de
  // la API, cada una reconcilia con su propio cooldown — redundante pero
  // no incorrecto (reconcileDueCards es idempotente).
  private readonly reconcileCooldown = new Map<string, number>();

  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(CardsRepository) private readonly repo: CardsRepository,
    @Inject(ChannelsRepository) private readonly channelsRepo: ChannelsRepository,
    @Inject(PUBLISHING_PROVIDER) private readonly provider: PublishingProvider,
    @Inject(AssetsService) private readonly assets: AssetsService,
  ) {}

  async listByChat(userId: string, chatId: string): Promise<PublicationCardDto[]> {
    await this.maybeReconcile(userId);
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listByChat(tx, chatId);
      return toDtos(tx, this.repo, rows);
    });
  }

  async findConflicts(userId: string, from: Date, to: Date): Promise<PublicationCardDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.findConflicts(tx, from, to);
      return toDtos(tx, this.repo, rows);
    });
  }

  /**
   * F7: lo que el Calendario pinta en el rango visible. Reconcilia primero,
   * igual que listByChat — es el mismo motivo: sin job de background (F8) el
   * único momento en que se le pregunta a PostFast por las cards vencidas es
   * cuando alguien mira una superficie que las muestra, y el Calendario es
   * justamente donde más se nota una card "programada" cuya hora ya pasó.
   */
  async listByRange(
    userId: string,
    from: Date,
    to: Date,
    filters: CalendarFilters = {},
  ): Promise<PublicationCardDto[]> {
    await this.maybeReconcile(userId);
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listByRange(tx, from, to, filters);
      return toDtos(tx, this.repo, rows);
    });
  }

  /** F12.9: lo que falló desde `since`, sin importar para cuándo estaba programado. */
  async listFailedSince(
    userId: string,
    since: Date,
    network?: SocialNetwork,
  ): Promise<PublicationCardDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listFailedSince(tx, since, network);
      return toDtos(tx, this.repo, rows);
    });
  }

  /** F7: bandeja de borradores del panel izquierdo (sin fecha, no entran en ningún rango). */
  async listDrafts(userId: string): Promise<PublicationCardDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.listDrafts(tx);
      return toDtos(tx, this.repo, rows);
    });
  }

  /** F12.9 PR6: las publicaciones de un chat, o la que empieza con ese id (en cualquier chat). */
  async candidates(userId: string, chatId: string, ref?: string): Promise<PublicationCardDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = ref
        ? await this.repo.findByIdPrefix(tx, ref)
        : await this.repo.listByChat(tx, chatId);
      return toDtos(tx, this.repo, rows);
    });
  }

  /** `expected`: cómo estaba cuando se pidió. Si ya cambió, no se programa (F12.9 PR6). */
  async schedule(
    userId: string,
    cardId: string,
    body: ScheduleCardBody,
    expected?: Pick<PublicationCardDto, "status" | "scheduledAt">,
  ): Promise<PublicationCardDto> {
    const scheduledAt = new Date(body.scheduledAt);
    if (scheduledAt.getTime() < Date.now() + MIN_LEAD_MS) {
      throw new BadRequestException("Elige un horario al menos 5 minutos en el futuro.");
    }

    // F10: la imagen se deja lista en el proveedor ANTES de marcar la card,
    // que es cuando empieza a correr el margen de la reconciliación (ver
    // PublishingProvider.prepareMedia). Un fallo acá no cambió nada: la card
    // sigue como estaba y el usuario ve el error.
    const prepared = await this.prepareMedia(userId, cardId);

    const { card, accountProviderRef, previousProviderRef, isReschedule, previousScheduledAt } =
      await this.dbService.runWithTenant(userId, async (tx) => {
        // Bloqueada (F12): sin el lock, un borrado de Biblioteca o un "elegir
        // otra versión" que llegara entre esta lectura y `markScheduling`
        // cambiaba las imágenes de una card que de todos modos quedaba
        // programada con las viejas, ya entregadas al proveedor. Con él, quien
        // llegó primero termina y esta lectura ve su resultado: `sameList` de
        // abajo lo rechaza.
        const existing = await this.repo.lockById(tx, cardId);
        if (!existing) throw new NotFoundException("Esa publicación no existe.");
        if (
          expected &&
          (existing.status !== expected.status ||
            (existing.scheduledAt?.toISOString() ?? null) !== expected.scheduledAt)
        ) {
          throw new ConflictException(
            "Esa publicación cambió desde que te dejé esta tarjeta. Revísala y pídemelo otra vez.",
          );
        }
        if (!SCHEDULABLE_STATUSES.has(existing.status)) {
          throw new ConflictException(
            `No se puede programar una publicación en estado "${existing.status}".`,
          );
        }
        const account = await this.channelsRepo.findAccountById(tx, body.socialAccountId);
        if (!account || account.status !== "active") {
          throw new BadRequestException("Esa cuenta no está disponible para publicar.");
        }
        if (account.network !== existing.network) {
          throw new BadRequestException("Esa cuenta no corresponde a la red de esta publicación.");
        }
        assertHasMedia(existing);
        // Lo que se preparó tienen que ser las imágenes que la card tiene
        // AHORA, en el mismo orden: entre preparar y llegar acá, otra pestaña
        // pudo elegir otra, o reordenar el carrusel.
        if (!sameList(imageAssetsOf(existing), prepared.assetIds)) {
          throw new ConflictException(
            "Las imágenes de la publicación cambiaron mientras la programabas. Vuelve a intentar.",
          );
        }

        // scheduled: hay que cancelar el post viejo antes de programar el
        // nuevo (reprogramar). failed: puede traer un provider_ref viejo de
        // cuando aún estaba scheduled (markFailed no lo limpia, queda de
        // rastro) — cancelarlo también es correcto y, como cancel() es
        // idempotente, inofensivo si el proveedor ya no tiene nada que
        // cancelar.
        const previousProviderRef =
          existing.status === "scheduled" || existing.status === "failed"
            ? existing.providerRef
            : null;

        // Reprogramación pura: la card ya está programada, con un post vivo
        // del otro lado, y lo ÚNICO que cambia es la hora. Ese caso va por
        // provider.reschedule(), que en un proveedor con update de verdad
        // conserva el post (y con él el provider_ref) en vez de destruirlo
        // y recrearlo. Cambiar de cuenta, en cambio, sigue por el camino
        // largo: es otro destino, no el mismo post movido.
        const isReschedule =
          existing.status === "scheduled" &&
          existing.providerRef !== null &&
          existing.scheduledAt !== null &&
          existing.socialAccountId === body.socialAccountId;

        const card = isReschedule
          ? // Devuelve undefined si otra transacción sacó la card de
            // "scheduled" entre el findById de arriba y este UPDATE (READ
            // COMMITTED no lo impide). Es la misma carrera que cubre
            // attachProviderRefIfScheduled, y acá se corta antes de tocar
            // al proveedor.
            ((await this.repo.markRescheduled(tx, cardId, { scheduledAt })) ??
            (() => {
              throw new ConflictException("Esa publicación cambió de estado, vuelve a intentar.");
            })())
          : await this.repo.markScheduling(tx, cardId, {
              socialAccountId: body.socialAccountId,
              scheduledAt,
            });
        return {
          card,
          accountProviderRef: account.providerRef,
          previousProviderRef,
          isReschedule,
          previousScheduledAt: existing.scheduledAt,
        };
      });

    const req: SchedulePostRequest = {
      network: card.network,
      content: card.content as CardContent,
      scheduledAt,
      accountProviderRef,
      media: prepared.media,
    };

    if (isReschedule && previousProviderRef && previousScheduledAt) {
      return this.completeReschedule(userId, cardId, {
        previousProviderRef,
        previousScheduledAt,
        req,
      });
    }

    // Fuera de la transacción: llamadas de red al proveedor.
    if (previousProviderRef) {
      try {
        await this.provider.cancel(previousProviderRef);
      } catch (error) {
        // Best-effort: si el cancel real falla, seguimos con el nuevo
        // horario de todos modos — el objetivo del usuario es reprogramar,
        // no bloquearse. Hueco conocido: PostFast puede terminar con dos
        // posts si esto falla (viejo + nuevo) — se loguea para revisión
        // manual, no aborta el flujo.
        console.error(
          `[cards] No se pudo cancelar ${previousProviderRef} en el proveedor antes de reprogramar ${cardId}:`,
          error,
        );
      }
    }

    let providerRef: string;
    try {
      ({ providerRef } = await this.provider.schedule(req));
    } catch (error) {
      const failure = classifyScheduleFailure(error);
      const detail = errorDetailFrom(error, failure);
      // Único log de toda la ruta de publish/schedule — sin esto, un
      // fallo ambiguo (2xx sin id parseable, 5xx, red) es indiagnosticable:
      // el body crudo del proveedor no llega a ningún otro lado más que
      // acá y a error_detail en la DB (ver serializableDetail).
      console.error(
        `[cards] schedule() falló (${failure}) para ${cardId} — cuenta ${accountProviderRef}, horario ${scheduledAt.toISOString()}:`,
        JSON.stringify(detail),
      );
      await this.dbService.runWithTenant(userId, (tx) =>
        failure === "rejected"
          ? this.repo.resetToDraft(tx, cardId, detail)
          : this.repo.markFailed(tx, cardId, detail),
      );
      throw toHttpException(error, failure);
    }

    return this.persistProviderRef(userId, cardId, providerRef);
  }

  /**
   * F10: la imagen elegida de la card, leída de Biblioteca y preparada en el
   * proveedor. Solo las cards que llevan imagen (visual y texto); el guion
   * de video espera un video, que todavía no se sube, y sigue su camino de
   * siempre. Una imagen que ya no existe es un 400 con qué hacer, no un 500.
   */
  private async prepareMedia(
    userId: string,
    cardId: string,
  ): Promise<{ assetIds: string[]; media: PreparedMedia | null }> {
    const row = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, cardId));
    // Antes de subir nada: un carrusel a medias no se programa, y sus
    // imágenes no tienen por qué viajar al proveedor. Solo si la card se
    // puede programar: si no, el error que corresponde es el de su estado
    // (409, dentro de la transacción), no "faltan imágenes".
    if (row && SCHEDULABLE_STATUSES.has(row.status)) assertCarouselComplete(row);
    const assetIds = row ? imageAssetsOf(row) : [];
    if (assetIds.length === 0) return { assetIds, media: null };

    // F10.6: todas las del carrusel, en orden (la primera es la portada).
    const items = await Promise.all(
      assetIds.map(async (assetId) => {
        const asset = await this.dbService.runWithTenant(userId, (tx) =>
          this.assets.find(tx, assetId),
        );
        if (!asset) throw new BadRequestException(MISSING_IMAGE_MESSAGE);
        let data: Uint8Array;
        try {
          data = await this.assets.readBytes(asset);
        } catch (error) {
          // La fila existe pero el archivo no (se borró del bucket, una
          // subida que no llegó): para el usuario es lo mismo que si no
          // existiera. Un storage caído es otra cosa, y se dice como tal.
          if (isMissingObject(error)) throw new BadRequestException(MISSING_IMAGE_MESSAGE);
          console.error(`[cards] no se pudo leer la imagen ${asset.id} de ${cardId}:`, error);
          throw new ServiceUnavailableException(
            "No pudimos leer la imagen de tu Biblioteca. Inténtalo en un momento.",
          );
        }
        return {
          data,
          mimeType: asset.mimeType,
          filename: asset.storageKey.split("/").pop() ?? asset.id,
        };
      }),
    );
    try {
      const media = await this.provider.prepareMedia(items);
      return { assetIds, media };
    } catch (error) {
      console.error(`[cards] prepareMedia() falló para ${cardId}:`, error);
      throw toProviderHttpException(error);
    }
  }

  /**
   * Reprogramación pura (misma cuenta, post vivo del otro lado). Se separa
   * de `schedule()` porque su semántica de fallo es DISTINTA, y a propósito:
   * acá la card ya estaba válidamente programada, así que un rechazo
   * explícito la devuelve a donde estaba en vez de mandarla a `draft`.
   * Reprogramar y fallar no debe costarte la programación que ya tenías.
   */
  private async completeReschedule(
    userId: string,
    cardId: string,
    input: { previousProviderRef: string; previousScheduledAt: Date; req: SchedulePostRequest },
  ): Promise<PublicationCardDto> {
    const { previousProviderRef, previousScheduledAt, req } = input;
    let providerRef: string;
    try {
      ({ providerRef } = await this.provider.reschedule(previousProviderRef, req));
    } catch (error) {
      const failure = classifyScheduleFailure(error);
      const detail = errorDetailFrom(error, failure);
      console.error(
        `[cards] reschedule() falló (${failure}) para ${cardId} — post ${previousProviderRef}, ` +
          `horario nuevo ${req.scheduledAt.toISOString()}:`,
        JSON.stringify(detail),
      );
      await this.dbService.runWithTenant(userId, (tx) =>
        failure === "rejected"
          ? // El proveedor rechazó explícitamente. Por contrato del puerto
            // eso significa que no movió nada y que el post original sigue
            // vivo, así que la card vuelve a su horario viejo con su
            // provider_ref intacto.
            //
            // markRescheduled trae guardia de `status='scheduled'`: si el
            // usuario le dio Cancelar mientras la llamada seguía en vuelo,
            // no hay nada que restaurar y no se le resucita la card.
            this.repo.markRescheduled(tx, cardId, { scheduledAt: previousScheduledAt })
          : // Ambiguo: no sabemos si el post se movió, se recreó o se
            // perdió. Mismo criterio que schedule() — `failed` conservando
            // horario, cuenta y provider_ref como rastro.
            this.repo.markFailed(tx, cardId, detail),
      );
      throw toHttpException(error, failure);
    }

    return this.persistProviderRef(userId, cardId, providerRef);
  }

  /**
   * Bookkeeping compartido por programar y reprogramar: estampa el
   * providerRef que devolvió el proveedor, o deshace el post si la card ya
   * dejó de estar "scheduled".
   *
   * Vive fuera del try/catch de la llamada al proveedor a propósito: el
   * proveedor YA tuvo éxito, lo que sigue es cosa nuestra (race real, code
   * review 2026-08-20) y no debe caer en la clasificación
   * rejected/ambiguous, que es para errores DE esa llamada.
   *
   * Reprogramar pasa por acá aunque el providerRef no haya cambiado (con un
   * proveedor que tiene update es el mismo): el UPDATE es inofensivo y la
   * guardia `status='scheduled'` sigue siendo justo la que hace falta.
   */
  private async persistProviderRef(
    userId: string,
    cardId: string,
    providerRef: string,
  ): Promise<PublicationCardDto> {
    const attached = await this.dbService.runWithTenant(userId, async (tx) => {
      const row = await this.repo.attachProviderRefIfScheduled(tx, cardId, providerRef);
      return row ? toDto(tx, this.repo, row) : null;
    });
    if (attached) return attached;

    // La card dejó de estar "scheduled" mientras la llamada al proveedor
    // seguía en vuelo (típicamente: el usuario le dio Cancelar justo en
    // ese margen — ver attachProviderRefIfScheduled). El post YA existe
    // del otro lado; hay que deshacerlo en vez de dejarlo huérfano y sin
    // ninguna card que lo referencie.
    try {
      await this.provider.cancel(providerRef);
    } catch (cancelError) {
      console.error(
        `[cards] ${cardId} dejó de estar "scheduled" mientras se programaba — no se pudo cancelar ` +
          `el post huérfano ${providerRef} en el proveedor, revisión manual:`,
        cancelError,
      );
    }
    const current = await this.findDto(userId, cardId);
    if (!current) throw new NotFoundException("Esa publicación ya no existe.");
    return current;
  }

  /**
   * La card como la ve su dueño, o `null` si ya no existe o no es suya (F8.6).
   * Es la única ruta que arma el DTO que empuja el stream de eventos: el
   * NOTIFY solo trae ids y esto lee con el RLS del usuario, así que un evento
   * nunca puede filtrar la card de otro tenant.
   */
  async findDto(userId: string, cardId: string): Promise<PublicationCardDto | null> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const row = await this.repo.findById(tx, cardId);
      return row ? toDto(tx, this.repo, row) : null;
    });
  }

  /**
   * Cada card del grupo actúa independiente — una puede programarse y otra
   * fallar (cuenta desconectada, sin media, etc) sin abortar el resto.
   * "keepDraft" es un no-op explícito: la card conserva el estado que
   * tenía, el caller solo necesita su snapshot actual para refrescar la UI.
   */
  async scheduleGroup(userId: string, body: ScheduleGroupBody): Promise<ScheduleGroupResultItem[]> {
    // En paralelo, no secuencial (code review 2026-08-20): cada item ya es
    // independiente por diseño (docstring de arriba) — nada de mutable
    // compartido entre ellos, así que encadenarlos con `for...await` solo
    // sumaba la latencia de cada uno (transacción + red al proveedor) en
    // vez de pagar el máximo. scheduleItem nunca rechaza — cada item
    // resuelve su propio resultado, Promise.all conserva el orden.
    const results = await Promise.all(
      body.items.map((item) => this.scheduleGroupItem(userId, item)),
    );
    return this.unifyGroup(userId, body, results);
  }

  /**
   * F10.5: "programar juntas" cards que nacieron en turnos distintos (la
   * selección multired del chat). El calendario agrupa por `group_id` + la
   * misma hora (ADR-018), así que sin esto se verían sueltas aunque el
   * usuario las programó a la vez (decisión del founder: si las programé
   * juntas, son un grupo).
   *
   * DESPUÉS de programar y solo con las que sí quedaron programadas: una que
   * falló (cuenta desconectada, estado que no se programa) conserva su grupo
   * de turno. Las `keepDraft` tampoco se tocan, y hermanas que ya comparten
   * grupo, menos. Si esto falla, lo programado ya quedó programado: se
   * registra y la respuesta sale igual, con cada card como quedó.
   */
  private async unifyGroup(
    userId: string,
    body: ScheduleGroupBody,
    results: ScheduleGroupResultItem[],
  ): Promise<ScheduleGroupResultItem[]> {
    const scheduled = results.filter(
      (r, i) => r.ok && !body.items[i]?.keepDraft && r.card?.status === "scheduled",
    );
    if (scheduled.length < 2) return results;
    const groups = new Set(scheduled.map((r) => r.card?.groupId ?? null));
    // Un solo grupo y no nulo: ya son hermanas (el mismo turno).
    if (groups.size === 1 && !groups.has(null)) return results;
    const groupId = randomUUID();
    const ids = new Set(scheduled.map((r) => r.cardId));
    try {
      await this.dbService.runWithTenant(userId, (tx) =>
        this.repo.setGroupId(tx, [...ids], groupId),
      );
    } catch (error) {
      console.error("[cards] No se pudo agrupar las cards programadas juntas:", error);
      return results;
    }
    return results.map((r) =>
      ids.has(r.cardId) && r.card ? { ...r, card: { ...r.card, groupId } } : r,
    );
  }

  private async scheduleGroupItem(
    userId: string,
    item: ScheduleGroupBody["items"][number],
  ): Promise<ScheduleGroupResultItem> {
    if (item.keepDraft) {
      const current = await this.findDto(userId, item.cardId);
      return {
        cardId: item.cardId,
        ok: current !== null,
        card: current,
        error: current ? null : "Esa publicación no existe.",
      };
    }
    try {
      const card = await this.schedule(userId, item.cardId, {
        socialAccountId: item.socialAccountId,
        scheduledAt: item.scheduledAt,
      });
      return { cardId: item.cardId, ok: true, card, error: null };
    } catch (error) {
      return {
        cardId: item.cardId,
        ok: false,
        card: null,
        error: error instanceof Error ? error.message : "No se pudo programar.",
      };
    }
  }

  async cancelSchedule(userId: string, cardId: string): Promise<PublicationCardDto> {
    const card = await this.dbService.runWithTenant(userId, (tx) => this.repo.findById(tx, cardId));
    if (!card) throw new NotFoundException("Esa publicación no existe.");
    if (card.status !== "scheduled") {
      throw new ConflictException("Esa publicación no está programada.");
    }

    if (card.providerRef) {
      try {
        await this.provider.cancel(card.providerRef);
      } catch (error) {
        // Al contrario que en schedule(): si esto falla, la card SIGUE
        // programada en nuestra DB — nunca se marca cancelada localmente
        // sin confirmar que PostFast también canceló (evitaría que el
        // usuario crea que canceló algo que en realidad se va a publicar).
        throw toHttpException(error);
      }
    }
    return this.dbService.runWithTenant(userId, async (tx) =>
      toDto(tx, this.repo, await this.repo.cancelSchedule(tx, cardId)),
    );
  }

  /**
   * Respaldo del cron (F8). Antes era el único disparador; ahora el barrido
   * de pg-boss corre cada minuto y esto solo cubre el hueco de que el worker
   * esté caído — por eso el cooldown subió de 60s a 5 min. Nunca debe tumbar
   * al caller: un fallo de reconciliación no debe impedir listar cards.
   */
  private async maybeReconcile(userId: string): Promise<void> {
    const last = this.reconcileCooldown.get(userId) ?? 0;
    if (Date.now() - last < RECONCILE_COOLDOWN_MS) return;
    this.reconcileCooldown.set(userId, Date.now());
    try {
      await this.reconcileDueCards(userId);
    } catch (error) {
      console.error(`[cards] Reconciliación con el proveedor falló para ${userId}:`, error);
    }
  }

  /**
   * El pase del cron: recoge las cards reconciliables de TODOS los tenants de
   * una sola query y las resuelve juntas.
   *
   * Por qué global y no un pase por usuario: `getPostStates` no está scopeado
   * por usuario — los endpoints de Upload-Post y PostFast van por API key, no
   * por perfil (ADR-009) —, así que llamarlo una vez por usuario baja la MISMA
   * lista global tantas veces como usuarios haya. Con diez creators publicando
   * a la misma hora eso serían diez descargas idénticas por minuto contra una
   * API cuyo rate limit no conocemos.
   */
  async reconcileAll(): Promise<void> {
    const cutoff = new Date(Date.now() - RECONCILE_GRACE_MS);
    const rows = await this.dbService.runWorkerScan((tx) => this.repo.listReconcilable(tx, cutoff));
    await this.applyReconciliation(groupByUser(rows), cutoff);
  }

  /** El mismo trabajo, acotado a un usuario. Lo usa el respaldo perezoso. */
  async reconcileDueCards(userId: string): Promise<void> {
    const cutoff = new Date(Date.now() - RECONCILE_GRACE_MS);
    const rows = await this.dbService.runWithTenant(userId, (tx) =>
      this.repo.listReconcilable(tx, cutoff),
    );
    await this.applyReconciliation(groupByUser(rows), cutoff);
  }

  /**
   * Las reglas, que son las mismas desde F6 y no cambian acá: las huérfanas se
   * cierran sin preguntarle nada al proveedor (no hay `provider_ref`, no hay
   * nada que preguntar), y las debidas se consultan en lotes de hasta 100 refs
   * mapeando published/failed; "sigue en cola" es un no-op.
   *
   * Lo único que cambió es el orden: los refs de todos los usuarios se aplanan
   * en un solo lote antes de llamar al proveedor, y las ESCRITURAS vuelven a
   * separarse por usuario dentro de su `runWithTenant`. El RLS sigue siendo
   * quien decide qué fila toca cada UPDATE.
   */
  private async applyReconciliation(work: Map<string, ReconcileWork>, cutoff: Date): Promise<void> {
    // Los fallos por tenant se cuentan y se relanzan al final (code review F8
    // PR2). Tragárselos con un console.error dejaba el job de pg-boss siempre
    // en "completed": un fallo durable de un tenant — una constraint, un
    // errorDetail que no serializa — se repetiría cada minuto sin más señal
    // que un log que en el VPS nadie está mirando.
    const failedTenants = new Set<string>();

    for (const [userId, { orphans }] of work) {
      if (orphans.length === 0) continue;
      // Un fallo escribiendo lo de un usuario no debe dejar sin reconciliar a
      // los demás: con un pase global, abortar aquí los afectaría a todos.
      try {
        await this.dbService.runWithTenant(userId, (tx) =>
          this.repo.markOrphansFailed(tx, orphans, cutoff, { reason: ORPHANED_REASON }),
        );
      } catch (error) {
        failedTenants.add(userId);
        console.error(`[cards] No se pudieron cerrar las huérfanas de ${userId}:`, error);
      }
    }

    const due = [...work.entries()].flatMap(([userId, w]) =>
      w.due.map((card) => ({ ...card, userId })),
    );
    for (let i = 0; i < due.length; i += PROVIDER_BATCH_SIZE) {
      const batch = due.slice(i, i + PROVIDER_BATCH_SIZE);
      const states = await this.provider.getPostStates(batch.map((c) => c.providerRef));

      const failedByUser = new Map<string, { id: string; providerRef: string }[]>();
      const publishedByUser = new Map<string, PublishedUpdate[]>();
      for (const card of batch) {
        const state = states.get(card.providerRef);
        if (!state || state.status === "failed") {
          pushInto(failedByUser, card.userId, { id: card.id, providerRef: card.providerRef });
        } else if (state.status === "published") {
          pushInto(publishedByUser, card.userId, {
            id: card.id,
            providerRef: card.providerRef,
            publishedAt: state.publishedAt ?? new Date(),
            // Puede venir null y está bien: no todos los proveedores dan la
            // URL del post (PostFast no la da nunca).
            postUrl: state.postUrl,
            // Igual de opcional, y por la misma razón. Sin él no se le pueden
            // pedir métricas a esa publicación (F8.7), pero no publicarla no
            // es una opción: la card sí se publicó.
            platformPostId: state.platformPostId,
          });
        }
        // "scheduled": sigue en cola del lado del proveedor, no-op.
      }

      for (const [userId, cards] of failedByUser) {
        try {
          await this.dbService.runWithTenant(userId, (tx) =>
            this.repo.markDueFailed(tx, cards, cutoff, { reason: UNCONFIRMED_REASON }),
          );
        } catch (error) {
          failedTenants.add(userId);
          console.error(`[cards] No se pudieron marcar como fallidas las de ${userId}:`, error);
        }
      }
      for (const [userId, updates] of publishedByUser) {
        try {
          await this.dbService.runWithTenant(userId, async (tx) => {
            for (const update of updates) {
              // `undefined` = la card se movió mientras se le preguntaba al
              // proveedor (cancelada o reprogramada). No es un error: es lo que
              // la guardia existe para detectar. Pero sí hay que dejar rastro:
              // el post está publicado del lado del proveedor y, si la card se
              // canceló, ninguna fila lo referencia ya — y el barrido solo mira
              // cards `scheduled`, así que nadie va a volver a verlo.
              const escrita = await this.repo.markPublishedIfStillScheduled(tx, {
                ...update,
                cutoff,
              });
              if (!escrita) {
                console.warn(
                  `[cards] ${update.id} se movió mientras el proveedor respondía; ` +
                    `el post ${update.providerRef} quedó publicado sin card que lo refleje.`,
                );
              }
            }
          });
        } catch (error) {
          failedTenants.add(userId);
          console.error(`[cards] No se pudieron publicar las cards de ${userId}:`, error);
        }
      }
    }

    // Recién acá: el objetivo del try/catch de arriba es que el fallo de un
    // tenant no deje sin reconciliar a los demás, no que el pase mienta sobre
    // cómo le fue.
    if (failedTenants.size > 0) {
      throw new Error(summarizeFailures("La reconciliación", [...failedTenants]));
    }
  }
}

interface PublishedUpdate {
  id: string;
  providerRef: string;
  publishedAt: Date;
  postUrl: string | null;
  platformPostId: string | null;
}

/** Trabajo pendiente de un usuario, ya partido en las dos ramas de la reconciliación. */
interface ReconcileWork {
  /** `scheduled` sin `provider_ref`: el proceso murió entre las dos transacciones de schedule(). */
  orphans: string[];
  /** `scheduled` con `provider_ref` y hora cumplida: hay que preguntarle al proveedor. */
  due: { id: string; providerRef: string }[];
}

/**
 * La query ya aplicó el cutoff de cada rama, así que acá solo hace falta
 * mirar el `provider_ref` para saber en cuál cae cada card.
 */
function groupByUser(rows: CardRow[]): Map<string, ReconcileWork> {
  const work = new Map<string, ReconcileWork>();
  for (const row of rows) {
    let entry = work.get(row.userId);
    if (!entry) {
      entry = { orphans: [], due: [] };
      work.set(row.userId, entry);
    }
    if (row.providerRef === null) entry.orphans.push(row.id);
    else entry.due.push({ id: row.id, providerRef: row.providerRef });
  }
  return work;
}

function pushInto<T>(map: Map<string, T[]>, key: string, value: T): void {
  const existing = map.get(key);
  if (existing) existing.push(value);
  else map.set(key, [value]);
}

/** Las imágenes de un carrusel que todavía se puede editar: las que pueden ser referencia. */
function styledAssetIds(row: CardRow): string[] {
  const content = row.content as CardContent;
  if (content.archetype === "video_script" || !content.slides) return [];
  return EDITABLE_CARD_STATUSES.includes(row.status) ? content.assetIds : [];
}

/**
 * Las cards como las ve el navegador. Pide la transacción porque `assetStyles`
 * y `styleReferenceState` no están en la fila: unas consultas para toda la
 * lista, y ninguna si no hay una card editable que las necesite. Todo DTO sale
 * de aquí, el del stream también: una card sin ellos le escondería al creator
 * las referencias que la API sí va a mandar.
 */
export async function toDtos(
  tx: Tx,
  repo: CardsRepository,
  rows: readonly CardRow[],
): Promise<PublicationCardDto[]> {
  const styles = await repo.assetStyles(tx, rows.flatMap(styledAssetIds));
  const references = await repo.styleReferenceStates(
    tx,
    rows.filter((row) => EDITABLE_CARD_STATUSES.includes(row.status)),
  );
  return rows.map((row) => ({
    ...rowToDto(row),
    assetStyles: Object.fromEntries(
      styledAssetIds(row).flatMap((id) => (styles[id] ? [[id, styles[id]]] : [])),
    ),
    styleReferenceState: references.get(row.id) ?? null,
  }));
}

export async function toDto(
  tx: Tx,
  repo: CardsRepository,
  row: CardRow,
): Promise<PublicationCardDto> {
  const [dto] = await toDtos(tx, repo, [row]);
  return dto!;
}

function rowToDto(row: CardRow): Omit<PublicationCardDto, "assetStyles" | "styleReferenceState"> {
  return {
    id: row.id,
    chatId: row.chatId,
    archetype: row.archetype,
    network: row.network,
    status: row.status,
    content: row.content as CardContent,
    groupId: row.groupId,
    scheduledAt: row.scheduledAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    socialAccountId: row.socialAccountId,
    // Se estrecha también acá, no solo en el adapter: es donde el valor
    // se consume (el frontend lo mete en un href) y la columna la puede
    // llenar un proveedor futuro o un UPDATE a mano.
    postUrl: parseHttpUrl(row.postUrl),
    errorMessage: errorMessageFrom(row.errorDetail),
    updatedAt: row.updatedAt.toISOString(),
    imageJob: imageJobFrom(row.imageJob),
  };
}

/**
 * El trabajo de imagen como lo ve el navegador. Uno que lleva "generando" más
 * de IMAGE_JOB_STALE_MS se muestra como fallido: el worker murió a la mitad y
 * no va a terminar, y así la card deja volver a intentar (el candado de
 * `startImageJob` usa el mismo corte).
 */
export function imageJobFrom(raw: unknown): CardImageJob | null {
  if (typeof raw !== "object" || raw === null) return null;
  const job = raw as CardImageJob;
  const stale =
    job.status === "generating" && Date.now() - Date.parse(job.startedAt) > IMAGE_JOB_STALE_MS;
  return stale ? { ...job, status: "failed" } : job;
}

/**
 * row.errorDetail es jsonb sin tipo — puede ser {message} (errorDetailFrom,
 * de abajo) o el {reason} más viejo que reconcileDueCards ya escribía antes
 * de este cambio (líneas ~295/315 de este archivo). Guardia de tipo en vez
 * de asumir la forma nueva: una fila vieja con {reason} no debe reventar
 * esto, simplemente no tiene mensaje que mostrar.
 */
function errorMessageFrom(errorDetail: unknown): string | null {
  if (typeof errorDetail !== "object" || errorDetail === null) return null;
  const message = (errorDetail as { message?: unknown }).message;
  return typeof message === "string" ? message : null;
}

const MISSING_IMAGE_MESSAGE =
  "La imagen de esta publicación ya no está en tu Biblioteca. Sube o genera otra.";

/**
 * Las imágenes que se publican, en orden: la elegida, o las del carrusel
 * (F10.6, `assetIds` ya viene derivado de los slides). Vacío si no lleva.
 */
function imageAssetsOf(card: CardRow): string[] {
  const content = card.content as CardContent;
  if (content.archetype !== "visual_first" && content.archetype !== "text_first") return [];
  return content.assetIds;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/** "3", "3 y 5", "2, 4 y 6". */
function enumerate(numbers: number[]): string {
  const list = numbers.map(String);
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} y ${list.at(-1)!}`;
}

/**
 * F10.6: un carrusel se publica completo o no se publica. Un slide sin
 * imagen publicaría un carrusel distinto del que el creator armó (con uno
 * menos, y el orden corrido), así que se dice cuáles faltan. Tampoco pasa
 * de lo que acepta la red (la API ya no deja agregar de más; esto cubre una
 * card que cambió de red o un tope que bajó).
 */
function assertCarouselComplete(card: CardRow): void {
  const content = card.content as CardContent;
  if (content.archetype === "video_script" || !content.slides) return;
  const missing = content.slides.flatMap((s, i) => (s.assetId ? [] : [i + 1]));
  if (missing.length > 0) {
    throw new BadRequestException(
      `Faltan imágenes en ${missing.length === 1 ? "el slide" : "los slides"} ${enumerate(missing)}. ` +
        "Genéralas o súbelas antes de programar, o quita esos slides.",
    );
  }
  const max = NETWORK_MAX_IMAGES[card.network];
  if (content.assetIds.length > max) {
    throw new BadRequestException(
      `${NETWORK_LABELS[card.network]} acepta hasta ${String(max)} imágenes por publicación. Quita ${String(content.assetIds.length - max)} del carrusel.`,
    );
  }
}

/** instagram/tiktok/youtube no aceptan un post sin media (límite real de la plataforma, no nuestro). */
function assertHasMedia(card: CardRow): void {
  assertCarouselComplete(card);
  if (!NETWORKS_REQUIRING_MEDIA.has(card.network)) return;
  const content = card.content as CardContent;
  const hasAsset = "assetIds" in content && content.assetIds.length > 0;
  if (hasAsset) return;
  throw new BadRequestException(
    `${card.network} necesita una imagen o video antes de programar — agrégala y vuelve a intentar.`,
  );
}

type ScheduleFailure = "rejected" | "ambiguous";

/** No se sabe si el proveedor creó o movió el post (ADR-009): repetirlo podría duplicarlo. */
export class AmbiguousScheduleException extends HttpException {
  constructor() {
    super(AMBIGUOUS_SCHEDULE_MESSAGE, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

const AMBIGUOUS_SCHEDULE_MESSAGE =
  "No pudimos confirmar la programación con el proveedor. Es posible que el post sí se haya creado — revísalo en tu panel de PostFast antes de reintentar, para no duplicarlo.";

/**
 * "rejected": el proveedor evaluó la solicitud y la rechazó explícitamente
 * (4xx, 429) — nada se creó del otro lado, es seguro volver a draft.
 * "ambiguous": cualquier otra cosa (5xx, error de red, o una respuesta 2xx
 * que no pudimos interpretar) — no sabemos si el efecto real ocurrió.
 * Default a "ambiguous" a propósito: clasificar de más como ambiguo cuesta
 * un mensaje cauteloso de más; clasificar de más como rechazo cuesta
 * perder el rastro de un post real (incidente 2026-08-18, ver cabecera).
 */
function classifyScheduleFailure(error: unknown): ScheduleFailure {
  if (error instanceof PublishingRejectedError) return "rejected";
  if (error instanceof PublishingRateLimitError) return "rejected";
  return "ambiguous";
}

/** Trunca a ~8kb — el body de un tercero no debe poder inflar la fila sin límite. */
const DETAIL_MAX_CHARS = 8_000;

/**
 * Normaliza el detail de un error de proveedor a algo serializable en jsonb.
 * Un Error crudo (el caso de fallo de red, ver postfast.provider.ts:156-159)
 * se pierde como `{}` con JSON.stringify directo — hay que desarmarlo a
 * mano. Cualquier otro valor no serializable (ciclos, BigInt) cae al
 * fallback en vez de tronar.
 */
/** name/message/cause de un Error, recursivo — cause puede ser otro Error. */
function errorToPlainObject(error: Error): { name: string; message: string; cause?: unknown } {
  if (error.cause === undefined) return { name: error.name, message: error.message };
  const cause = error.cause instanceof Error ? errorToPlainObject(error.cause) : error.cause;
  return { name: error.name, message: error.message, cause };
}

function serializableDetail(detail: unknown): unknown {
  const normalized = detail instanceof Error ? errorToPlainObject(detail) : detail;
  try {
    const serialized = JSON.stringify(normalized);
    if (serialized === undefined) return undefined;
    if (serialized.length <= DETAIL_MAX_CHARS) return normalized;
    return { truncated: true, preview: serialized.slice(0, DETAIL_MAX_CHARS) };
  } catch {
    return { raw: String(normalized) };
  }
}

function errorDetailFrom(error: unknown, failure: ScheduleFailure): unknown {
  if (failure === "ambiguous") {
    const providerMessage = error instanceof Error ? error.message : String(error);
    const detail =
      error instanceof PublishingRejectedError || error instanceof PublishingUnavailableError
        ? error.detail
        : undefined;
    return {
      message: AMBIGUOUS_SCHEDULE_MESSAGE,
      providerMessage,
      detail: serializableDetail(detail),
    };
  }
  if (error instanceof PublishingRejectedError) {
    return { message: error.message, detail: serializableDetail(error.detail) };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: String(error) };
}

function toHttpException(error: unknown, failure: ScheduleFailure = "rejected"): Error {
  // El caso ambiguo es propio de programar: el mensaje avisa de revisar el
  // proveedor antes de reintentar, para no arriesgar un post duplicado. El
  // resto de la traducción la comparte todo el que llame al puerto.
  if (failure === "ambiguous") {
    return new AmbiguousScheduleException();
  }
  return toProviderHttpException(error);
}
