import { z } from "zod";
import type { QuotaStatusDto } from "./credits.js";
import { imageStyleSchema, type ImageStyle } from "./image-styles.js";
import type { SocialNetwork } from "./publication.js";

// F10: generar la imagen de una card (ADR-025). Lo que comparten la API y el
// navegador: las proporciones que se piden, qué se manda al generar y cómo
// viaja el estado del trabajo en la card.

/** Las proporciones que la app pide. Cada adapter las traduce a lo que su API entiende. */
export const IMAGE_ASPECT_RATIOS = ["1:1", "4:5", "16:9"] as const;
export const imageAspectRatioSchema = z.enum(IMAGE_ASPECT_RATIOS);
export type ImageAspectRatio = z.infer<typeof imageAspectRatioSchema>;

/**
 * Qué proporciones ofrece la card para cada red; la primera es la default.
 * Solo formatos de feed: stories y reels no son del arquetipo visual (chat §4).
 *
 * - Instagram y Facebook: 4:5, lo más alto que el feed muestra sin recortar.
 * - LinkedIn: cuadrada, que el feed muestra entera en móvil y escritorio.
 * - X: 16:9, lo único que la línea de tiempo no recorta.
 * - Threads: 4:5 como Instagram, de donde viene su feed.
 *
 * Las redes de video no llevan imagen: lista vacía.
 */
export const IMAGE_ASPECT_OPTIONS: Record<SocialNetwork, readonly ImageAspectRatio[]> = {
  instagram: ["4:5", "1:1"],
  facebook: ["4:5", "1:1"],
  linkedin: ["1:1", "16:9"],
  x: ["16:9", "1:1"],
  threads: ["4:5", "1:1"],
  tiktok: [],
  youtube: [],
};

/**
 * Un generador de imágenes, por el id de su modelo ("openai:gpt-image-2.6-sunburst").
 * Hasta el 2026-12-26 se pedía por su posición en AI_MODEL_IMAGE; con el id,
 * reordenar la lista no cambia lo que eligió el creator ni lo que dice el
 * historial de quién dibujó.
 */
export const imageGeneratorSchema = z.string().trim().min(1).max(200);

/**
 * El generador de un pedido. Sin él, el predeterminado del creator, que
 * resuelve el servidor. Una pestaña abierta desde antes del cambio manda la
 * posición (un número): cuenta como si no lo trajera, en vez de ser un 400.
 */
export const requestedGeneratorSchema = imageGeneratorSchema.optional().catch(undefined);

/** `PUT /images/generator`: el que hará las imágenes cuando no se pida otro. */
export const setImageGeneratorBodySchema = z.object({ generator: imageGeneratorSchema });
export type SetImageGeneratorBody = z.infer<typeof setImageGeneratorBodySchema>;

/** Un generador de la lista del servidor, como se le enseña al creator. */
export interface ImageGeneratorDto {
  id: string;
  /** "Sunburst"; sin nombre conocido, "Generador 2". */
  name: string;
  /** Para qué es mejor ("Fotos y ediciones"); null si no se midió. */
  strength: string | null;
}

/**
 * El generador con que se repite un pedido guardado («Reintentar», «Otra
 * versión»): el mismo si sigue en la lista. Si no está, o no se sabe cuál fue,
 * `undefined`: va el predeterminado, y no queda un 400 sin salida.
 */
export function repeatableGenerator(
  generator: string | null | undefined,
  generators: readonly ImageGeneratorDto[],
): string | undefined {
  return generators.find(({ id }) => id === generator)?.id;
}

/**
 * Con qué generador arranca el selector: el que el creator ya eligió ahí sin
 * generar todavía, el último con que se pidió esa imagen o esa card, o su
 * predeterminado. Lo que enseña el selector es lo que se manda, así que cambiar
 * el predeterminado no mueve a otro generador una card que ya tiene imagen.
 */
export function startingGenerator(
  { chosen, last }: { chosen?: string | null; last?: string | null },
  config: Pick<ImagesConfigDto, "generators" | "defaultGenerator">,
): string {
  return (
    repeatableGenerator(chosen, config.generators) ??
    repeatableGenerator(last, config.generators) ??
    config.defaultGenerator
  );
}

/** Quién dibujó una imagen, por su nombre. */
export interface ImageAuthorDto {
  /**
   * "Nano Banana 3". Null si no la dibujó un generador (una subida), si no ha
   * salido, o si el modelo no tiene nombre conocido.
   */
  drawnBy: string | null;
  /** El que se pidió y no respondió, si la dibujó un respaldo; null si no. */
  insteadOf: string | null;
}

/**
 * El aviso de que la dibujó otro generador, o null si fue el que se pidió. Lo
 * dicen igual la card, el bloque del chat, Biblioteca y Telegram.
 */
export function fallbackNotice({ drawnBy, insteadOf }: ImageAuthorDto): string | null {
  return drawnBy && insteadOf ? `La hizo ${drawnBy}: ${insteadOf} no respondió` : null;
}

/**
 * El generador que pidió un trabajo guardado. Los de antes del 2026-12-26
 * guardaron una posición (`generator: 2`) o "primary" | "alternate": con la
 * lista de hoy ya no dicen cuál fue, y cuentan como que no se sabe.
 */
export function jobGenerator(job: Pick<CardImageJob, "generator">): string | undefined {
  const stored: unknown = job.generator;
  return typeof stored === "string" ? stored : undefined;
}

/**
 * Lo que manda "Generar imagen". El prompt viaja siempre, aunque sea el que
 * sugirió el chat: el usuario lo pudo editar antes de apretar, y lo que se
 * genera es lo que vio en pantalla, no lo que quedó guardado.
 */
export const generateCardImageBodySchema = z.object({
  generator: requestedGeneratorSchema,
  /** Obligatorio en una imagen suelta; en un carrusel cada slide trae el suyo. */
  prompt: z.string().trim().min(3).max(2000).optional(),
  aspectRatio: imageAspectRatioSchema,
  /**
   * F10.6: en un carrusel, qué slides generar (uno, o "los que faltan" en un
   * solo trabajo). Cada uno con su propio prompt y una imagen (F10.7: la
   * portada también). Obligatorio en carruseles, prohibido fuera.
   */
  slideIds: z.array(z.uuid()).min(1).max(10).optional(),
  /**
   * F10.6: el estilo de ESTA imagen (el chip del composer). Sin él, el de la
   * Voz de marca.
   */
  style: imageStyleSchema.optional(),
});
export type GenerateCardImageBody = z.infer<typeof generateCardImageBodySchema>;

/**
 * Elegir otra de las imágenes del historial de la card (una variante, una
 * versión anterior, una que trajo de Biblioteca). F10.6: en un carrusel va al
 * slide `slideId` (o a la portada).
 */
export const selectCardImageBodySchema = z.object({
  assetId: z.uuid(),
  slideId: z.uuid().optional(),
});
export type SelectCardImageBody = z.infer<typeof selectCardImageBodySchema>;

/**
 * F10.9: "Usar una que adjuntaste": una imagen que el creator envió en el chat
 * de la card pasa a ser la imagen de la card (o la de ese slide).
 */
export const cardImageFromAttachmentBodySchema = z.object({
  attachmentId: z.uuid(),
  slideId: z.uuid().optional(),
});
export type CardImageFromAttachmentBody = z.infer<typeof cardImageFromAttachmentBodySchema>;

/**
 * F12 PR5, "Usar de Biblioteca": cualquier imagen del creator pasa a ser la
 * imagen de la card (o la de ese slide), por referencia, sin copia.
 */
export const cardImageFromLibraryBodySchema = z.object({
  assetId: z.uuid(),
  slideId: z.uuid().optional(),
});
export type CardImageFromLibraryBody = z.infer<typeof cardImageFromLibraryBodySchema>;

/**
 * El último trabajo de imagen de la card, tal como lo ve el navegador.
 *
 * - `generating`: el job está corriendo (10 a 60 s).
 * - `done`: terminó y al menos una imagen salió. `assetIds` son las que salieron.
 * - `failed`: el sistema falló (red, proveedor caído). No se cobró.
 * - `blocked`: el proveedor se negó a dibujar lo pedido. No se cobró.
 */
export interface CardImageJob {
  id: string;
  status: "generating" | "done" | "failed" | "blocked";
  /**
   * El generador pedido. Se lee con `jobGenerator`: los trabajos de antes del
   * 2026-12-26 guardaron aquí un número.
   */
  generator?: string;
  /**
   * Pulido post-F12.7, PR C: `restyle` es «Aplicar a todo» del carrusel. Sus
   * filas son ediciones (`edit` en `image_generations`); el trabajo lo marca
   * aparte para que la web diga «aplicando el estilo» y no «generando».
   */
  kind: "generate" | "edit" | "restyle";
  /**
   * PR C: los slides de un `restyle` que no salieron (fallaron o el generador
   * se negó). Conservan su imagen y no se cobraron; la web ofrece reintentarlos.
   * Ausente si salieron todos, y en los demás trabajos.
   */
  failedSlideIds?: string[];
  /** La proporción pedida: con ella la card dibuja el hueco mientras genera. */
  aspectRatio: ImageAspectRatio;
  /**
   * F10.6: el estilo con que se generó. El chip del composer arranca en él,
   * así "Regenerar" lo repite, también con otro generador.
   * Una edición no lo aplica (conserva el de su imagen) pero lo hereda del
   * trabajo anterior, para que el chip no caiga al default. Ausente en
   * trabajos anteriores a F10.6.
   */
  style?: ImageStyle;
  /**
   * 2026-12-24: se generó con la imagen de referencia de la card, así que no
   * hay `style`. Si el creator la quita y elige un estilo, la web sabe que las
   * imágenes no están en él, aunque sea el de su voz.
   */
  fromReference?: true;
  /** F10.6: los slides que este trabajo está llenando (ausente = la imagen suelta). */
  slideIds?: string[];
  assetIds: string[];
  startedAt: string;
}

/**
 * La imagen de la que las de una card toman el estilo (2026-12-24): una que el
 * creator adjuntó en el chat de la card, o una suya de Biblioteca (o generada
 * en el chat). La pone el asistente al crear el borrador, o el creator en la
 * card. Vive en `content.styleReference`, sin llave foránea: si la imagen se
 * borra, el id se queda y la card dice que ya no está
 * (`PublicationCardDto.styleReferenceState`).
 */
export const styleReferenceSchema = z.union([
  z.strictObject({ attachmentId: z.uuid() }),
  z.strictObject({ assetId: z.uuid() }),
]);
export type StyleReference = z.infer<typeof styleReferenceSchema>;

/** Si dos referencias son la misma imagen. */
export function sameStyleReference(a: StyleReference | null, b: StyleReference | null): boolean {
  if (!a || !b) return a === b;
  return "attachmentId" in a
    ? "attachmentId" in b && a.attachmentId === b.attachmentId
    : "assetId" in b && a.assetId === b.assetId;
}

/** Lo que dice la card (y el 410 de la API) cuando su referencia se borró. */
export const STYLE_REFERENCE_GONE =
  "La imagen de la que tomaba el estilo ya no está. Elige otra o quítala.";

/** `PATCH /cards/:id/style-reference`: ponerla o cambiarla; `null` la quita. */
export const setStyleReferenceBodySchema = z.object({ reference: styleReferenceSchema.nullable() });
export type SetStyleReferenceBody = z.infer<typeof setStyleReferenceBodySchema>;

/** Lo que el servidor sabe de la referencia de una card. */
export interface StyleReferenceState {
  /** Si la imagen sigue ahí. Sin ella no se genera: se elige otra o se quita. */
  available: boolean;
  /**
   * Las imágenes del carrusel hechas con ESTA referencia (o que salieron de
   * ajustar una de esas): «del mismo estilo» cuando manda una referencia.
   */
  assetIds: string[];
}

/**
 * Cuánto dura "generando" antes de darlo por muerto. Un job que no termina
 * —el worker se reinició a la mitad— dejaría el botón apagado para siempre;
 * pasado esto la card lo muestra como fallido y deja volver a intentar.
 * Holgado a propósito: gpt-image tarda hasta ~2 min en los prompts pesados.
 */
export const IMAGE_JOB_STALE_MS = 5 * 60 * 1000;

/**
 * Lo que la card necesita para ofrecer la generación: el precio, siempre como
 * porcentaje del mes y nunca en unidades (addendum ADR-012), y con qué
 * generadores puede pedirla.
 */
export interface ImagesConfigDto {
  /** Un click en "Generar" (una imagen), o un slide de un carrusel. */
  generatePercent: number;
  /**
   * Una edición con instrucción: una imagen. Desde F10.7 vale lo mismo que
   * `generatePercent` (las dos son una imagen a la misma tarifa); siguen
   * separadas porque son dos acciones distintas y una podría cambiar de precio.
   */
  editPercent: number;
  /**
   * Lo que cuestan n imágenes de un trabajo (índice = n − 1, hasta
   * NETWORK_MAX_IMAGES): "Generar las 3 que faltan". Redondeado UNA vez sobre
   * el total, como lo valida el servidor; sumar porcentajes ya redondeados
   * anunciaría 6.9% por algo que cuesta 7.0%.
   */
  batchPercents: number[];
  /**
   * Los generadores de la lista del servidor, en su orden (el primero es el
   * principal). Con dos o más se puede elegir.
   */
  generators: ImageGeneratorDto[];
  /** El que hace las imágenes si no se pide otro: el que eligió el creator o el principal. */
  defaultGenerator: string;
  /**
   * Si `defaultGenerator` lo eligió el creator. En `false` es el principal, que
   * cambia con la lista del servidor: tocarlo en Configuración sí lo guarda.
   */
  generatorChosen: boolean;
  /**
   * El nombre del que eligió el creator, si ya no está en la lista: mientras
   * tanto va el principal. Null si sigue ahí o nunca eligió.
   */
  retiredGenerator: string | null;
  /** F10.6: el estilo de la Voz de marca (Fotográfico si nunca eligió): con él arranca el chip. */
  defaultStyle: ImageStyle;
}

/**
 * `GET /images/quote?count=N`: lo que cuestan N imágenes de un golpe, aunque
 * sean de varias cards. `batchPercents` llega solo hasta el tope de una; al
 * programar un lote pueden faltar más. El tope de aquí es una cota de cordura
 * (100 carruseles vacíos), no una regla de producto: el lote no tiene uno.
 */
export const imageQuoteQuerySchema = z.object({ count: z.coerce.number().int().min(1).max(1000) });

export interface ImageQuoteDto {
  count: number;
  /** El total en % del mes, redondeado una vez. */
  percent: number;
  /**
   * Null si la cuota alcanza para las `count`. Si no, el mismo estado que trae
   * el 402: cada card se revisa por su cuenta al pedirla, y dos que caben por
   * separado pueden no caber juntas. Preguntarlo antes evita dejar el lote a
   * la mitad.
   */
  quota: QuotaStatusDto | null;
}

/**
 * Cuántas imágenes produce un click en "Generar", y cada slide de un carrusel.
 * F10 eran dos variantes para elegir; desde F10.7 es una (decisión de Jose,
 * 2026-10-07): el creator no paga una segunda imagen que no pidió, y si no le
 * gusta la regenera, con el mismo generador o con otro.
 */
export const IMAGES_PER_GENERATION = 1;

// ── F12 PR10: la imagen suelta (sin card) ─────────────────────────────

/**
 * "Generar imagen" en Biblioteca: una imagen sin card ni borrador. No hay red
 * que acote la proporción, así que valen las tres; el estilo, si no viene, es
 * el de la Voz de marca. `generator` (post-F12): el del selector del modal.
 */
export const generateLibraryImageBodySchema = z.object({
  description: z.string().trim().min(3).max(2000),
  aspectRatio: imageAspectRatioSchema,
  style: imageStyleSchema.optional(),
  generator: requestedGeneratorSchema,
});
/**
 * Lo que viaja: la web, Telegram y la tool del chat lo arman sin pasar por el
 * schema.
 */
export type GenerateLibraryImageBody = z.input<typeof generateLibraryImageBodySchema>;

/**
 * F12 PR11: "Generar" en una propuesta de imagen del asistente. Como la de
 * Biblioteca, pero sin estilo (en el chat no hay selector: usa el de la voz)
 * y con la propuesta de la que sale (`proposalId` de la tool del chat).
 * `generator`: el del selector del bloque.
 */
export const generateChatImageBodySchema = z.object({
  requestId: z.uuid(),
  description: z.string().trim().min(3).max(2000),
  aspectRatio: imageAspectRatioSchema,
  generator: requestedGeneratorSchema,
  /**
   * Post-F12 PR3: «Otra versión», con la imagen ya lista. Sin esto, pedir una propuesta que ya salió contesta esa (la guarda
   * contra el doble cobro de una pestaña vieja); con esto se dibuja otra. La
   * directa y Telegram nunca lo mandan.
   */
  newVersion: z.boolean().optional(),
  /**
   * Pulido post-F12.7: el bloque dice que su imagen parte de otra. No dice de
   * cuál: eso lo lee el servidor. Solo sirve para que no la dibuje de cero si
   * todavía no la encuentra (el mensaje que la propuso se está escribiendo).
   */
  withReference: z.boolean().optional(),
});
export type GenerateChatImageBody = z.input<typeof generateChatImageBodySchema>;

/**
 * Cómo va una imagen suelta. No hay card que guarde el trabajo: el estado se
 * deriva de su fila en `image_generations` (pendiente → generando; liquidada
 * → lista, fallida o rechazada). Una pendiente más vieja que
 * IMAGE_JOB_STALE_MS se da por fallida, igual que en una card.
 *
 * `deleted` (F12 PR11): salió y se cobró, pero el creator la borró de
 * Biblioteca después. No es `failed`: el bloque del chat, que vive para
 * siempre, diría "no se cobró" de algo que sí se cobró. Biblioteca no lo ve
 * nunca: su `current` solo trae pendientes y borrar no avisa por el stream.
 */
export type LibraryGenerationStatus = "generating" | "done" | "failed" | "blocked" | "deleted";

/** F12 PR11: dónde se pidió la suelta (la columna `origin`, sin `card`). */
export type LooseGenerationOrigin = "library" | "chat";

/**
 * Una imagen suelta. El nombre es de cuando solo existía la de Biblioteca
 * (PR 10); desde el PR 11 también es la que se pide desde una propuesta del
 * chat, y `origin` dice cuál.
 */
export interface LibraryGenerationDto extends ImageAuthorDto {
  /** La fila de `image_generations` (también el `referenceId` del asiento). */
  id: string;
  batchId: string;
  status: LibraryGenerationStatus;
  origin: LooseGenerationOrigin;
  /** El chat de la propuesta (solo `chat`; null si el chat se borró). */
  chatId: string | null;
  /** La propuesta de la que salió (solo `chat`). */
  requestId: string | null;
  /** Lo que escribió el creator, sin el estilo ni el encuadre que se le suman. */
  description: string;
  aspectRatio: ImageAspectRatio;
  style: ImageStyle;
  /**
   * El id del generador que se pidió: «Reintentar» y «Otra versión» repiten
   * este, aunque la haya dibujado otro (`drawnBy`). Null en las de antes del 2026-12-26, que guardaron una posición.
   */
  generator: string | null;
  /** La imagen, cuando `status` es "done". */
  assetId: string | null;
  createdAt: string;
  /** Cuándo terminó (null mientras va). */
  settledAt: string | null;
  /**
   * Post-F12 PR3: la última vez que el creator la eligió en la tira de
   * versiones del bloque del chat (null si nunca). Ver `proposalImages`.
   */
  chosenAt: string | null;
}

/**
 * F12 PR11: GET /api/chats/:chatId/image-generations. Desde el PR3 post-F12,
 * por propuesta: el último intento y todas las versiones que salieron y
 * siguen en Biblioteca (`proposalImages` las cruza).
 */
export interface ChatImageGenerationsDto {
  generations: LibraryGenerationDto[];
}

/**
 * F12 PR11a-2: la tool del chat que **propone** una imagen suelta. Solo
 * registra la propuesta (sin efectos ni cobro); se genera cuando el creator da
 * clic en "Generar" del bloque (POST chats/:chatId/image-generations), aunque
 * sea días después. La web pinta el bloque desde el part; la tool vive en la
 * API (`apps/api/src/images/image.tool.ts`, PR 11a-2b).
 */
export const CREATE_IMAGE_TOOL_NAME = "crear_imagen";

/** Propuestas por turno: "dos opciones" sí; un lote, no (Presencia no es Midjourney). */
export const IMAGE_PROPOSALS_PER_TURN = 2;

/**
 * F12 PR11b (ADR-026, addendum "generar sin aprobar, con la cita"): la
 * generación directa. El modelo decide si el creator le pidió generarla
 * (`generarAhora`) y copia sus palabras en `pedido`; el servidor solo confirma
 * que esa cita aparece en el último mensaje del creator, sin interpretarla.
 * `propuestaAnterior` (el id corto que el modelo ve) genera una propuesta que
 * ya hizo, en vez de abrir otra.
 */
export const createImageInputSchema = z.object({
  descripcion: z.string().trim().min(3).max(2000),
  proporcion: imageAspectRatioSchema,
  generarAhora: z.boolean().optional(),
  pedido: z.string().trim().min(1).max(300).optional(),
  propuestaAnterior: z.string().trim().min(1).max(36).optional(),
  /**
   * Pulido post-F12.7 (ADR-026): la imagen de la que parte. El id del adjunto
   * (o su nombre), o el id corto de una imagen que ya se generó en el chat.
   */
  referencia: z.string().trim().min(1).max(300).optional(),
  /** `editar` cambia esa imagen; `inspirar` hace otra escena con su estilo. */
  usoReferencia: z.enum(["editar", "inspirar"]).optional(),
  /**
   * Al editar, la proporción la pone el servidor (la más cercana a la de la
   * imagen). Con esto vale `proporcion`: el creator pidió otra.
   */
  cambiarProporcion: z.boolean().optional(),
});
export type CreateImageInput = z.infer<typeof createImageInputSchema>;

/**
 * F12 PR11b: por qué una petición de generar ya quedó como propuesta. En
 * español: es lo que lee el modelo.
 * - `cita`: las palabras de `pedido` no aparecen en el último mensaje.
 * - `una-por-mensaje`: ya generó una directa en este mensaje.
 * - `cuota`, `tope` (3 en vuelo), `error` (no se pudo poner en cola).
 */
export type ImageNotGeneratedReason =
  | "cita"
  | "una-por-mensaje"
  | "cuota"
  | "tope"
  | "error"
  /** F12 PR11b: `propuestaAnterior` no es de ninguna propuesta de la conversación. */
  | "no-encontrada"
  /** La imagen de la que partía la propuesta ya no está. */
  | "referencia";

/**
 * Pulido post-F12.7: cómo se usa la imagen de partida. `edit`: se cambia lo
 * pedido y se conserva lo demás. `inspire`: otra escena, con su estilo.
 */
export const IMAGE_REFERENCE_USES = ["edit", "inspire"] as const;
export type ImageReferenceUse = (typeof IMAGE_REFERENCE_USES)[number];

/**
 * La imagen de la que parte una propuesta: una que el creator adjuntó en el
 * chat, o una que ya se generó en él. Se fija al proponer (de una propuesta
 * con versiones, la elegida en ese momento): la miniatura del bloque y lo que
 * recibe el generador son la misma imagen, aunque se genere días después.
 */
export type ImageReference = { use: ImageReferenceUse } & (
  { attachmentId: string; assetId?: undefined } | { assetId: string; attachmentId?: undefined }
);

/**
 * Por qué no se registró una propuesta que pedía partir de otra imagen:
 * - `no-encontrada`: no hay en el chat ninguna imagen con ese id (o no es una
 *   imagen, o ya se borró);
 * - `ambigua`: la nombró por su archivo y hay varias fotos con ese nombre (las
 *   de Telegram se llaman todas igual);
 * - `sin-imagen`: es de una propuesta que no tiene imagen;
 * - `generando`: es de una que se está dibujando;
 * - `desconocida`: no se pudo consultar;
 * - `sin-uso`: no dijo si editarla o inspirarse en ella;
 * - `proporcion`: pidió otra que la de la imagen sin decir que era a propósito.
 */
export type ImageReferenceProblem =
  | "no-encontrada"
  | "ambigua"
  | "sin-imagen"
  | "generando"
  | "desconocida"
  | "sin-uso"
  | "proporcion";

/**
 * Lo que guarda el part. `proposalId` es la llave del bloque y el `requestId`
 * del POST (no el `toolCallId`, que pone el proveedor). `proposedAt` le da al
 * bloque su "Propuesta del 9 de nov": el mensaje no guarda su fecha en el part.
 * Pasado el tope del turno no hay propuesta (`proposalId: null`) y la web no
 * pinta nada.
 *
 * F12 PR11b: `directa` = se pidió sin clic y ya se está generando; con
 * `sinGenerar`, se pidió generarla y quedó como propuesta. `generaPropuesta`
 * es generar una propuesta anterior: el bloque es el de esa propuesta, así que
 * este part no es bloque (`proposalId: null`); la web lo pinta como un paso.
 */
export type CreateImageOutput =
  | {
      proposalId: string;
      description: string;
      aspectRatio: ImageAspectRatio;
      proposedAt: string;
      directa?: true;
      /**
       * F12 PR11b: la directa de un mensaje que se rehizo encontró la suya ya
       * terminada (no se pidió otra ni se cobró otra vez): lista, o lista y
       * después borrada de Biblioteca.
       */
      reusada?: "lista" | "eliminada";
      sinGenerar?: ImageNotGeneratedReason;
      /** La imagen de la que parte (ausente = de cero). */
      reference?: ImageReference;
      /**
       * 2026-12-26, «Crear una imagen»: el generador que el creator eligió en el
       * chip. El bloque arranca en él aunque no se haya podido generar (sin
       * cuota, o con 3 en camino). Ausente = no se pidió con el chip.
       */
      generator?: string;
    }
  | { proposalId: null; limite: true }
  /** Pedía partir de una imagen que no está: no hay propuesta, ni bloque, ni cobro. */
  | { proposalId: null; sinReferencia: ImageReferenceProblem }
  | {
      proposalId: null;
      generaPropuesta: string;
      /** Cómo quedó: ya generándose (recién pedida o de antes) o ya lista. */
      estado?: "generando" | "lista";
      sinGenerar?: ImageNotGeneratedReason;
    };

/** "2% de tu cuota": el precio siempre en porcentaje, nunca créditos. */
export function quotaPercentLabel(percent: number): string {
  return `${percent.toLocaleString("es-MX", { maximumFractionDigits: 1 })}% de tu cuota`;
}

/**
 * "Generar · 2% de tu cuota" (Biblioteca, el bloque del chat y el botón de
 * Telegram, F12). Sin precio todavía, "Generar".
 */
export function generateButtonLabel(percent: number | null): string {
  if (percent === null) return "Generar";
  return `Generar · ${quotaPercentLabel(percent)}`;
}

/** GET /api/library/generations/current: la que va en vuelo, si hay. */
export interface CurrentLibraryGenerationDto {
  generation: LibraryGenerationDto | null;
}

// ── F10 PR4: iterar la imagen ─────────────────────────────────────────

/**
 * "Más cálida", "sin gente": se edita la imagen elegida, con ella como
 * referencia, en vez de generar otra desde cero. Una sola imagen: la
 * instrucción ya dice qué cambiar, no hay nada que elegir entre dos.
 */
export const editCardImageBodySchema = z.object({
  instruction: z.string().trim().min(3).max(500),
  generator: requestedGeneratorSchema,
  /** F10.6: en un carrusel, el slide cuya imagen se ajusta (sin él, la portada). */
  slideId: z.uuid().optional(),
});
export type EditCardImageBody = z.infer<typeof editCardImageBodySchema>;

/**
 * Pulido post-F12.7, PR C: «Aplicar a las N imágenes». Pasa las imágenes del
 * carrusel al estilo elegido conservando cada una (no se regeneran desde su
 * prompt): cada slide se edita con su imagen como referencia. Sin `slideIds`,
 * todos los slides con imagen; con ellos, solo esos («Reintentar las que no
 * salieron»).
 */
export const restyleCarouselBodySchema = z.object({
  style: imageStyleSchema,
  generator: requestedGeneratorSchema,
  slideIds: z.array(z.uuid()).min(1).max(10).optional(),
});
export type RestyleCarouselBody = z.input<typeof restyleCarouselBodySchema>;

/**
 * Cuántas imágenes de un «Aplicar a todo» se dibujan a la vez: el mismo tope
 * que las del chat (`MAX_CHAT_IN_FLIGHT` en la API). Un carrusel de 10 no
 * manda 10 pedidos de golpe al generador; de 3 en 3 tarda ~1 min con 4
 * imágenes y ~2 min con 10 (medido con gpt-image-2, 2026-12-20; el de
 * hoy tarda un poco menos).
 */
export const RESTYLE_CONCURRENCY = 3;

/**
 * Los atajos de la card (mock: "Regenerar imagen" con dirección y "Variar
 * estilo"). La etiqueta es lo que se ve; la instrucción, lo que se le pide al
 * generador.
 */
export const IMAGE_EDIT_SUGGESTIONS = [
  { label: "Más cálida", instruction: "Hazla más cálida, con luz dorada." },
  { label: "Otro fondo", instruction: "Cambia el fondo por otro que combine con el tema." },
  { label: "Más minimalista", instruction: "Hazla más minimalista, con menos elementos." },
  { label: "Más colorida", instruction: "Hazla más colorida y vibrante." },
  {
    label: "Ilustración",
    instruction: "Conviértela en una ilustración, conservando la escena.",
    // Lo que sale es una ilustración cualquiera, no un estilo del catálogo ni
    // el que tenía la imagen: no sirve de referencia de ninguno.
    changesStyle: true,
  },
] as const;

/**
 * Si este ajuste es un atajo que cambia la técnica de la imagen. Los demás la
 * dejan en su estilo. Un texto libre («hazla acuarela») no se adivina: cuenta
 * como que la conserva, y las miniaturas de «Con el estilo de» dejan verlo
 * antes de generar.
 */
export function editChangesStyle(instruction: string): boolean {
  return IMAGE_EDIT_SUGGESTIONS.some(
    (s) => "changesStyle" in s && s.instruction === instruction.trim(),
  );
}

/**
 * Una imagen de la card en su historial (todas las que tuvo: generadas,
 * editadas, subidas y, desde F12 PR5, las que trajo de Biblioteca). Es lo que
 * ve la tira de versiones.
 */
export interface CardImageVersionDto extends ImageAuthorDto {
  assetId: string;
  source: "generated" | "uploaded";
  /** Solo las generadas: si salió de cero o editando otra. */
  kind: "generate" | "edit" | null;
  /** Solo las ediciones: lo que se pidió ("Quita a las personas"). */
  instruction: string | null;
  /** De qué imagen salió una edición: el linaje. */
  parentAssetId: string | null;
  /** Texto alternativo; null si nadie lo escribió (las subidas nacen sin él). */
  alt: string | null;
  /**
   * F10.6.1: el slide del carrusel donde nació. Null = de antes de anotarlo:
   * cuenta como de la portada. La tira de un slide muestra solo las suyas.
   * Una traída de Biblioteca (F12 PR5) trae el slide de ESTA card al que
   * entró, y `createdAt` es cuándo entró.
   */
  slideId: string | null;
  /**
   * F10.6.2: si es un recorte de proporción, la imagen de la que salió. La
   * tira junta una imagen y sus recortes en una sola versión: cambiar 4:5 ↔
   * 1:1 no es una imagen nueva.
   */
  croppedFrom: string | null;
  /** F10.6.2: para elegir, de un grupo de recortes, el de la proporción del carrusel. */
  width: number;
  height: number;
  createdAt: string;
}

export const updateAssetAltBodySchema = z.object({ alt: z.string().trim().max(500) });
export type UpdateAssetAltBody = z.infer<typeof updateAssetAltBodySchema>;
