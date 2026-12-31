import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  vector,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  APP_CONNECTION_STATUSES,
  MESSAGE_CHANNELS,
  MESSAGE_STATUSES,
  MODOS_ESTRATEGIA,
  ATTACHMENT_KINDS,
  FOLDER_MEMORY_SCOPES,
  MEMORY_ENTRY_SOURCES,
  MEMORY_ENTRY_STATUSES,
  WEB_READ_STATUSES,
  type MemoryProseSection,
} from "@presencia/shared";
import { AI_TASK_KINDS, EMBEDDING_DIMENSIONS } from "../ai/provider-registry.js";

// Implementa docs/reference/modelo-de-datos.md (aprobado 2026-07-18).
// RLS (enable/force, policies, roles) vive en la migración custom
// drizzle/0001_rls.sql — drizzle-kit no genera FORCE ni roles.

// ── Enums ────────────────────────────────────────────────────────────

export const voiceRegister = pgEnum("voice_register", [
  "neutro_profesional",
  "informal",
  "de_barrio",
  "tecnico",
  "profesional",
]);

export const messageRole = pgEnum("message_role", ["user", "assistant", "system", "tool"]);
// F10.8.2: cómo terminó una respuesta (MESSAGE_STATUSES, en shared).
export const messageStatus = pgEnum("message_status", MESSAGE_STATUSES);

export const channel = pgEnum("channel", MESSAGE_CHANNELS);

// F10.8: de dónde salió el título de un chat. `default` es el "Nuevo chat"
// con que nace; `auto` lo puso el modelo tras la primera respuesta; `user`
// lo escribió el creator, y ése nunca se vuelve a tocar.
export const chatTitleSource = pgEnum("chat_title_source", ["default", "auto", "user"]);

// F12.7: con quién comparte memoria una carpeta (FOLDER_MEMORY_SCOPES, en shared).
export const folderMemoryScope = pgEnum("folder_memory_scope", FOLDER_MEMORY_SCOPES);

// F12.7: las entradas del Resumen de memoria (en shared, qué significa cada uno).
export const memoryEntrySource = pgEnum("memory_entry_source", MEMORY_ENTRY_SOURCES);
export const memoryEntryStatus = pgEnum("memory_entry_status", MEMORY_ENTRY_STATUSES);

export const publicationArchetype = pgEnum("publication_archetype", [
  "visual_first",
  "video_script",
  "text_first",
]);

export const socialNetwork = pgEnum("social_network", [
  "instagram",
  "facebook",
  "tiktok",
  "linkedin",
  "youtube",
  "threads",
  "x",
]);

export const cardStatus = pgEnum("card_status", [
  "draft",
  "scheduled",
  "published",
  "canceled",
  "failed",
]);

export const assetSource = pgEnum("asset_source", ["generated", "uploaded"]);

// F10.9: lo que el creator adjunta a un mensaje del chat.
export const attachmentKind = pgEnum("attachment_kind", ATTACHMENT_KINDS);

// F10.10: en qué terminó la lectura de una página (ADR-028).
export const webReadStatus = pgEnum("web_read_status", WEB_READ_STATUSES);

// F10: una imagen pedida a un generador (ADR-025).
export const imageGenerationKind = pgEnum("image_generation_kind", ["generate", "edit"]);
export const cardVersionSource = pgEnum("card_version_source", ["chat", "manual", "ai", "restore"]);
export const imageGenerationStatus = pgEnum("image_generation_status", [
  "pending",
  "succeeded",
  "failed",
  "blocked",
]);

export const channelLinkStatus = pgEnum("channel_link_status", ["pending", "active", "revoked"]);
// F11 PR7a: por qué un canje no conectó (channel_links.link_error).
export const channelLinkError = pgEnum("channel_link_error", ["taken"]);

export const socialAccountStatus = pgEnum("social_account_status", [
  "active",
  "disconnected",
  "error",
]);

// Fuente única de verdad: AI_TASK_KINDS (provider-registry.ts, F4.5). El
// call site declara su tarea; MODEL_BY_TASK la mapea a un tier de modelo.
export const aiTaskKind = pgEnum("ai_task_kind", AI_TASK_KINDS);
// F10.8.1: la traza de un turno (ai_run_steps).
export const aiRunStepKind = pgEnum("ai_run_step_kind", ["model", "tool"]);
export const aiRunStepStatus = pgEnum("ai_run_step_status", ["ok", "error", "aborted"]);

export const creditReason = pgEnum("credit_reason", [
  "monthly_grant",
  "cycle_expiration",
  "chat_message",
  "idea_generation",
  "multi_adapt",
  "image_generation",
  "weekly_calendar",
  // F9: la narración de Ritmo bajo demanda. Se cobra por tokens (no tiene
  // tarifa fija en `flat`) porque su costo depende del texto que produce,
  // igual que un turno de chat.
  "ritmo_narration",
  // F9.6: adelantar el refresco de tendencias antes de que venza la tanda. Sí
  // tiene tarifa fija en `flat`, al revés que `ritmo_narration`: el fee del
  // grounding se cobra POR CONSULTA de búsqueda, no por token, así que
  // cobrarlo por tokens subestimaría justo la parte cara.
  "trend_refresh",
  // F9.7: el ejemplo de voz de Configuración. Por tokens, como la narración:
  // cuesta lo que ocupa el post generado.
  "voice_preview",
  // F10.5: pedirle a la IA un cambio sobre una card ("más corto"). Por
  // tokens, como el ejemplo de voz: cuesta lo que ocupa la reescritura.
  "card_rewrite",
  // F10.8: el título automático del chat. Por tokens, con la tarifa utility:
  // cuesta lo que ocupa leer el inicio de la conversación.
  "chat_title",
  // F10.8: compactar el historial de un chat largo. Por tokens, con la tarifa
  // utility; cada compactación es un asiento (referencia: el último mensaje
  // que cubre).
  "history_compaction",
  // F10.9: describir un adjunto del chat (en F10.10, una página leída). Por
  // tokens, con la tarifa utility; un asiento por adjunto.
  "content_digest",
  // F10.10: una búsqueda web del chat. Tarifa fija (`flat.web_search`), como
  // el refresco de tendencias: el costo es el fee del buscador por consulta;
  // los resultados ya se cobran como tokens del turno.
  "web_search",
  // F11: transcribir una nota de voz de Telegram. Tarifa fija POR MINUTO
  // iniciado (`flat.audio_transcription` × minutos, un solo asiento): el
  // proveedor cobra por segundo de audio, no por token.
  "audio_transcription",
  // F12.5: destilar la voz desde las publicaciones del creator (onboarding y
  // "Revisar mis ediciones"). Por tokens, tier ADAPT: cuesta lo que ocupa leer
  // las muestras y escribir los rasgos.
  "voice_distill",
  "refund",
  "adjustment",
]);

// Tiers de suscripción (addendum ADR-012, 2026-08-09). La cuota de cada
// tier vive en apps/api/src/credits/rate-card.ts, no en la DB — cambiarla
// no debe requerir migración.
export const planTier = pgEnum("plan_tier", ["creator", "pro", "agencia"]);

// El objetivo activo del creator (el "Modo" de Ritmo). Enum y no `text` como
// `vertical`: aquél es un catálogo que se va a mover y una entrada retirada
// tiene que poder leerse como "no elegida", mientras que estos tres valores
// son la decisión misma y no una taxonomía que crezca.
export const strategyMode = pgEnum("strategy_mode", MODOS_ESTRATEGIA);

// ── Identidad ────────────────────────────────────────────────────────
// Better Auth será dueño de esta tabla en F1 (configurado con ids uuid
// y modelName "users"); F0 la crea compatible para que las FKs de
// dominio existan desde la primera migración.

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // Nombre público (modelo-de-datos.md); NULL → la UI cae a name.
  displayName: text("display_name"),
  timezone: text("timezone").notNull().default("America/Mexico_City"),
  // Gate explícito del onboarding (F4): NULL → el guard del cliente
  // redirige a /onboarding. No se infiere de "¿existe brand_voices?" para
  // no dejar al usuario atrapado si abandona a medias.
  onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
  // F5: tier de suscripción, determina la cuota mensual (PLAN_QUOTAS en
  // credits/rate-card.ts). Default al tier más bajo — nunca NULL, para que
  // ensureCurrentCycle siempre pueda resolver una cuota.
  planTier: planTier("plan_tier").notNull().default("creator"),
  // F12.5: «Recordar entre chats». Apagada, el chat no busca en la memoria
  // (ni en otros chats ni en la parte vieja del mismo: un chat largo se queda
  // con su resumen) y no se guarda nada nuevo para recordar. Es del usuario y
  // no de la voz: la memoria cruza todas sus voces y carpetas.
  memoryEnabled: boolean("memory_enabled").notNull().default(true),
  // F12.5: el último «Borrar todo lo que recuerdo». Los `memory.index` que ya
  // estaban en cola al borrar (expiran en 2 min) no deben volver a guardar
  // intercambios de antes: el índice ignora lo anterior a este momento.
  memoryForgottenAt: timestamp("memory_forgotten_at", { withTimezone: true }),
  // El generador de imágenes que eligió en Configuración (2026-12-26): el id
  // del modelo, como en AI_MODEL_IMAGE. Null = nunca eligió, va el principal.
  // Si ese modelo sale de la lista no se borra: mientras tanto va el principal,
  // y si regresa, su elección vuelve a valer.
  imageGenerator: text("image_generator"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Tablas de Better Auth (sessions/accounts/verifications). Shape según
// better-auth 1.6 con nuestras convenciones (uuid con default de DB,
// timestamptz, snake_case). Sin RLS: las administra Better Auth por su
// propio contrato (modelo-de-datos.md; se evalúa RLS extra en F13).

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_by_user").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("accounts_by_user").on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verifications_by_identifier").on(t.identifier)],
);

// ── Configuración ────────────────────────────────────────────────────

export const brandVoices = pgTable(
  "brand_voices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    marketCountry: text("market_country").notNull().default("MX"),
    marketRegion: text("market_region"),
    niche: text("niche").array().notNull().default([]),
    // F9: la vertical del catálogo cerrado (packages/shared/verticals.ts), de
    // la que cuelga la caché compartida de tendencias. NULL no es "sin
    // vertical": es "el usuario no la ha corregido", y entonces se deriva de
    // `niche` al leer. Guardarla solo cuando la elige a mano hace que mejorar
    // el diccionario de derivación siga beneficiando a quien nunca la tocó,
    // en vez de dejarlo congelado en la adivinanza del día que se registró.
    //
    // La macro-región NO se guarda: se deriva de `market_region` con una
    // función pura. Un valor derivado guardado al lado de su fuente, sin nada
    // que los sincronice, se vuelve mentira en cuanto alguien edita la fuente.
    vertical: text("vertical"),
    // Lo que el usuario quiere que busquemos, en sus palabras. Opcional: sin
    // esto la búsqueda se arma igual con su nicho, su audiencia y su región.
    // Es texto libre y por eso entra al prompt como DATO delimitado, nunca
    // como instrucción (ver trends/prompt.ts).
    trendPrompt: text("trend_prompt"),
    // Lo que NO quiere ver. Mismo trato de dato que el anterior.
    trendExclude: text("trend_exclude"),
    // Idiomas de las fuentes. El default es español porque el producto es para
    // creators mexicanos; en nichos técnicos casi todo lo que se mueve está en
    // inglés, y sin esta perilla el prompt lo escondía.
    trendLangs: text("trend_langs").array().notNull().default(["es"]),
    // El Modo que el usuario ELIGIÓ. NULL no es "sin modo": es "no lo ha
    // tocado", y entonces se deriva de `extras.goals` al leer — el mismo
    // criterio que `vertical`. Guardarlo solo cuando lo elige a mano hace que
    // mejorar la derivación siga beneficiando a quien nunca lo tocó.
    modo: strategyMode("modo"),
    audience: text("audience"),
    register: voiceRegister("register").notNull().default("neutro_profesional"),
    // Posición fina 0-100 sobre el slider de formalidad (doc §4); `register`
    // es el ancla categórica que el onboarding escribe con un click. Los dos
    // campos viven sincronizados en el mismo objeto — nunca dos sistemas.
    formality: smallint("formality").notNull().default(50),
    allowedExpressions: text("allowed_expressions").array().notNull().default([]),
    bannedExpressions: text("banned_expressions").array().notNull().default([]),
    useAnglicisms: boolean("use_anglicisms").notNull().default(true),
    keyTopics: text("key_topics").array().notNull().default([]),
    preferredCtas: text("preferred_ctas").array().notNull().default([]),
    // Hasta 2 { text, sourceCardId? } (doc §2 Bloque D). sourceCardId lo
    // llena "Elegir de tus publicadas" (F12 PR13), sin FK: es un jsonb y el
    // texto ya es una copia.
    referenceExamples: jsonb("reference_examples").notNull().default([]),
    // F10.6: el estilo visual por defecto de sus imágenes (IMAGE_STYLE_IDS de
    // shared). `text` y no enum de Postgres, como `vertical`: el catálogo se
    // mueve, y un estilo retirado se lee como "no eligió". Null = Fotográfico.
    imageStyle: text("image_style"),
    // F12.5: «Así escribes». Rasgos legibles de cómo escribe el creator
    // ("Frases cortas", "Casi sin emojis", "Nunca: «¡Hola, familia!»"). Los
    // escribe la destilación de sus publicaciones (siempre confirmada por él),
    // él a mano, o una propuesta de "Aprender de mis ediciones" que aceptó. Es
    // el campo que simplifica la voz: lo que no cabe en los campos tipados
    // vive aquí en vez de pedir un campo más. Topes en Zod (≤8 × 140).
    styleNotes: text("style_notes").array().notNull().default([]),
    // F12.5: «Datos fijos de tu marca» — horario, dirección, WhatsApp, link de
    // reservas, precios base. Lo que el chat nunca debe inventar. Entra al
    // prompt como DATO delimitado. Vive en la voz y no en el usuario: una
    // carpeta con voz propia (F12.7) tiene los datos de su cliente, que nacen
    // vacíos.
    businessFacts: text("business_facts"),
    // F12.5: el último "Ver ejemplo de tu voz", `{ text, generatedAt }`. Solo
    // el último, sin historial: no es un borrador ni va a Biblioteca.
    lastVoiceExample: jsonb("last_voice_example"),
    // F12.5: «Aprender de mis ediciones». Prendido, las reglas de voz viva
    // (packages/shared/src/voz-viva.ts) comparan lo que escribió la IA con lo
    // que el creator programó y proponen rasgos. Vive en la voz y no en el
    // usuario: las ediciones de una carpeta con voz propia hablan de esa voz.
    learnFromEdits: boolean("learn_from_edits").notNull().default(true),
    // F12.5: la última decisión del creator por regla, `{ [regla]: { decision,
    // at } }`. Una regla solo vuelve a proponer con publicaciones posteriores
    // a `at`: un "No" no se pregunta otra vez con la misma evidencia.
    voiceProposalDecisions: jsonb("voice_proposal_decisions").notNull().default({}),
    extras: jsonb("extras").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Exactamente una voz default por usuario.
    uniqueIndex("brand_voices_one_default_per_user")
      .on(t.userId)
      .where(sql`${t.isDefault}`),
    check("brand_voices_formality_range", sql`${t.formality} BETWEEN 0 AND 100`),
  ],
);

export const folders = pgTable("folders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon"),
  // NULL → el chat resuelve a la voz default del usuario
  // (BrandVoiceService.findForPrompt). Con valor, es SU voz: se crea y se
  // borra con la carpeta (FoldersService, F12.7), nunca la comparten dos.
  brandVoiceId: uuid("brand_voice_id").references(() => brandVoices.id, { onDelete: "set null" }),
  // F12.7: lo que el creator le pide al asistente en los chats de esta
  // carpeta. Viaja en el prompt (system-prompt.ts, folderLayer); el tope
  // (FOLDER_INSTRUCTIONS_MAX) lo pone Zod.
  instructions: text("instructions"),
  // F12.7: `folder` aísla la memoria de la carpeta. Lo aplica la búsqueda
  // (ChatRepository.searchMemory), sin marcar los fragmentos.
  memoryScope: folderMemoryScope("memory_scope").notNull().default("shared"),
  position: bigint("position", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Conversación ─────────────────────────────────────────────────────

export const chats = pgTable(
  "chats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "set null" }),
    title: text("title").notNull().default("Nuevo chat"),
    titleSource: chatTitleSource("title_source").notNull().default("default"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    // F6.5: timestamp nullable, no boolean — mismo patrón que archivedAt y
    // socialConnectIntents.consumedAt. Además de "está fijado" da gratis el
    // orden ENTRE fijados (el último que fijaste, arriba); un boolean
    // necesitaría una columna de posición aparte.
    pinnedAt: timestamp("pinned_at", { withTimezone: true }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    // F12.9 PR4: el «Estilo de respuesta»; null es el predeterminado. Texto y no
    // enum: sumar o quitar un estilo no pide migración (`readResponseStyle`).
    responseStyle: text("response_style"),
    // F12.7: hasta qué mensaje leyó este chat el Resumen de memoria; null si
    // nunca. Se escribe en SQL desde el `created_at` del mensaje: un Date de
    // JS pierde los microsegundos y el último se volvería a leer siempre.
    memoryDistilledThrough: timestamp("memory_distilled_through", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("chats_recents").on(t.userId, t.lastMessageAt),
    // Archivar significa "sácalo de mi lista de trabajo" y fijar significa
    // "manténlo arriba de mi lista de trabajo": sostener los dos a la vez
    // es una contradicción. ChatRepository.setArchived limpia el pin al
    // archivar; esto lo vuelve un invariante real y no una convención.
    check("chats_not_pinned_and_archived", sql`${t.pinnedAt} IS NULL OR ${t.archivedAt} IS NULL`),
  ],
);

// F10.8: el resumen del tramo viejo de un chat largo. Lo que el modelo ve es
// este resumen más los mensajes posteriores a `through_message_id`, completos
// (chat/history-window.ts). Uno por chat. `cards` es la lista de publicaciones
// del tramo, armada sin LLM (context-diet.ts), para que "esa card" siga
// teniendo id.
//
// F10.8.1: el resumen son `blocks`, uno por compactación, que se AGREGAN en
// vez de reescribirse (no se resumen resúmenes, y la caché del prefijo de los
// bloques viejos sobrevive). Solo cuando los bloques pesan demasiado se
// consolidan en uno (`SummaryBlock`, chat/history-compaction.ts).
export const chatSummaries = pgTable("chat_summaries", {
  chatId: uuid("chat_id")
    .primaryKey()
    .references(() => chats.id, { onDelete: "cascade" }),
  // Denormalizado a propósito: RLS sin join.
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // SummaryBlock[] (chat/history-compaction.ts), en orden. El `through_*` de
  // abajo es el del último bloque.
  blocks: jsonb("blocks").notNull().default([]),
  // La columna `summary` de antes de F10.8.1 se borró en 0054 (F10.8.4).
  // Sin FK: los mensajes del tramo resumido nunca se borran (reintentar solo
  // toca la última respuesta, que siempre queda fuera del tramo).
  throughMessageId: uuid("through_message_id").notNull(),
  throughCreatedAt: timestamp("through_created_at", { withTimezone: true }).notNull(),
  cards: jsonb("cards").notNull().default([]),
  model: text("model").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// F10.8: la memoria entre chats. Un fragmento por intercambio (el mensaje del
// creator y la respuesta), con su embedding de documento. El chat busca aquí
// con la tool `buscar_en_memoria` (chat/memory.service.ts), excluyendo la
// conversación actual. El fragmento no dice de qué carpeta es: una con memoria
// propia (`folders.memory_scope`) se aísla al buscar, por su chat. Borrar el chat o el mensaje borra su memoria (cascade);
// archivarlo no.
//
// `message_id` es la RESPUESTA del intercambio, y único: indexar dos veces el
// mismo (un job que pg-boss entregó dos veces) no duplica. Reintentar una
// respuesta borra el mensaje viejo y, con él, su fragmento.
//
// `model` por fila: los vectores de dos modelos no son comparables, y la
// búsqueda solo mira los del modelo vigente. Cambiar de modelo es re-indexar.
export const memoryChunks = pgTable(
  "memory_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Denormalizado a propósito: RLS sin join.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    // Cambiar las dimensiones es una migración (y reindexar), no solo la constante.
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("memory_chunks_message").on(t.messageId),
    index("memory_chunks_user").on(t.userId),
    // Coseno, el mismo operador (<=>) que usa la búsqueda.
    index("memory_chunks_embedding").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

// F12.7: el Resumen de memoria, en entradas de una línea (ADR-006, addendum
// F12.7 PR6). Las escribe el job `memory.distill` (chat/memory-distill.service.ts)
// y viajan en el prompt agrupadas por sección.
//
// El texto de una entrada nunca cambia: actualizarla es escribir otra y pasar
// esta a `superseded` con `replaced_by`. El historial sale de la misma tabla.
// Lo que terminó se borra a los 30 días (cron `memory.cleanup`).
//
// `folder_id` es la carpeta donde se aprendió, también si comparte su memoria.
// Quién la ve se deriva al leer, de `folders.memory_scope`, como los
// fragmentos de arriba: cambiar el interruptor no reescribe nada. Eliminar la
// carpeta la pasa a la capa del creator (set null); si la estaba olvidando,
// `forgetFolderMemory` ya las borró.
//
// Borrar el chat NO borra lo que se aprendió en él: un hecho ya no es ese chat.
export const memoryEntries = pgTable(
  "memory_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "set null" }),
    section: text("section").notNull(),
    text: text("text").notNull(),
    source: memoryEntrySource("source").notNull(),
    status: memoryEntryStatus("status").notNull().default("active"),
    sourceChatId: uuid("source_chat_id").references(() => chats.id, { onDelete: "set null" }),
    // Reemplazó a una de otro chat, así que también dice lo que se habló allá:
    // al mover el suyo no siempre se va con él (ChatRepository.moveToFolder).
    mixedSources: boolean("mixed_sources").notNull().default(false),
    replacedBy: uuid("replaced_by").references((): AnyPgColumn => memoryEntries.id, {
      onDelete: "set null",
    }),
    // Cuándo se dijo: la fecha de la conversación, la que decide qué dato es más
    // nuevo. Cuándo se anotó es `noted_at`: `memoria:destilar` lee hoy chats de
    // hace meses, y la pantalla del resumen cuenta cuándo cambió (F12.7 PR7).
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    notedAt: timestamp("noted_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (t) => [
    check("memory_entries_ended", sql`(${t.status} = 'active') = (${t.endedAt} IS NULL)`),
    index("memory_entries_user").on(t.userId, t.status),
    // Mover o borrar un chat busca por él.
    index("memory_entries_chat").on(t.sourceChatId),
    index("memory_entries_folder").on(t.folderId),
    index("memory_entries_ended_at")
      .on(t.endedAt)
      .where(sql`${t.endedAt} IS NOT NULL`),
  ],
);

/**
 * El resumen redactado que lee el creator (F12.7 PR7a-2): uno por pantalla, la
 * suya (`folder_id` null) y la de cada carpeta aislada. Se deriva de
 * `memory_entries` y nunca viaja al chat. Vale solo mientras `entry_ids` sean
 * las entradas vigentes de esa pantalla (memory-summary.service.ts).
 */
export const memorySummaries = pgTable(
  "memory_summaries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "cascade" }),
    sections: jsonb("sections").$type<MemoryProseSection[]>().notNull(),
    /** Las entradas de las que salió. */
    entryIds: uuid("entry_ids").array().notNull(),
    writtenAt: timestamp("written_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // NULLS NOT DISTINCT: sin él habría varios resúmenes generales.
    unique("memory_summaries_screen").on(t.userId, t.folderId).nullsNotDistinct(),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    // Denormalizado a propósito: RLS sin join.
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: messageRole("role").notNull(),
    // Shape UIMessage del AI SDK, persistido tal cual (append-only).
    parts: jsonb("parts").notNull(),
    channel: channel("channel").notNull().default("web"),
    // F10.8.1: el turno que produjo esta respuesta (ai_run_steps,
    // ai_usage_events). Solo en las del asistente; null en las anteriores.
    runId: uuid("run_id"),
    // F10.8.2: una respuesta que se cortó o falló se guarda igual, con lo que
    // alcanzó a escribirse, y la UI muestra su card de estado. Los mensajes
    // del creator siempre quedan en `complete`.
    status: messageStatus("status").notNull().default("complete"),
    // F11: el mensaje del creator llegó como nota de voz (Telegram) y su texto
    // es la transcripción; cuánto duraba, en segundos. `null` = se escribió.
    // El audio no se guarda (ADR-030).
    voiceSeconds: smallint("voice_seconds"),
    // F12.5: se dijo con «Recordar entre chats» apagada. El mensaje del creator
    // lo marca el envío al guardarlo (F12.7); la respuesta, el job de
    // `memory.index` si al correr la encuentra apagada. Nunca se guarda para
    // recordar, tampoco en un `memoria:reindexar` posterior: es lo que la
    // pantalla promete. Por respuesta y no un sello en el usuario, porque un
    // sello borraría también lo de antes de la pausa al reindexar por cambio
    // de modelo (revisión del PR7).
    memorySkipped: boolean("memory_skipped").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("messages_by_chat").on(t.chatId, t.createdAt),
    // F11 PR7b: los canales de cada chat de Recientes (ChatSummary.channels).
    // Solo los mensajes que no son de la web: casi no pesa al escribir, y el
    // chat que nunca salió de la web se resuelve con una sonda vacía.
    index("messages_external_by_chat")
      .on(t.chatId, t.channel)
      .where(sql`${t.channel} <> 'web'`),
  ],
);

// ── Contenido ────────────────────────────────────────────────────────

export const publicationCards = pgTable(
  "publication_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Nullable a propósito (F6 PR8): borrar un chat NUNCA debe borrar el
    // rastro de una card — una "scheduled" es un compromiso real vivo en
    // postfa.st, una "published" es historial de algo que ya ocurrió; ni
    // siquiera una "draft" vale la pena perder en silencio. Todas
    // sobreviven huérfanas (chatId → null), mismo patrón que
    // assets.chatId. ChatService.deleteChat además rechaza el borrado
    // completo si quedan cards "scheduled" — sobrevivir con chatId null no
    // basta, esas no se pueden cancelar solas.
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "set null" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    archetype: publicationArchetype("archetype").notNull(),
    network: socialNetwork("network").notNull(),
    status: cardStatus("status").notNull().default("draft"),
    // Validado con cardContentSchema de @presencia/shared.
    content: jsonb("content").notNull(),
    // Parentesco multi-red plano; el estado del grupo se deriva.
    groupId: uuid("group_id"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    // F6: a qué cuenta conectada se publica — se fija al programar, nunca
    // antes (una card en draft no tiene destino todavía). "set null" en vez
    // de cascade: desconectar/borrar la cuenta no debe borrar el contenido
    // ya generado, solo dejarlo sin destino (CardsService lo rechaza al
    // reprogramar si la cuenta ya no está).
    socialAccountId: uuid("social_account_id").references(() => socialAccounts.id, {
      onDelete: "set null",
    }),
    providerRef: text("provider_ref"),
    // F7.5: enlace al post ya publicado en la red. Lo llena la
    // reconciliación junto con published_at, y solo si el proveedor lo da:
    // PostFast no lo devuelve nunca, así que ahí se queda null y los botones
    // "Ver en la red" siguen apagados con su tooltip.
    postUrl: text("post_url"),
    // F8.7: id nativo del post en la red (Facebook `<pageId>_<postId>`,
    // LinkedIn `urn:li:share:…`). Lo llena la misma escritura que published_at
    // y es la llave con la que se le piden métricas al proveedor: sin él no
    // hay por quién preguntar. Null legítimo cuando el proveedor no lo da
    // (PostFast no lo incluye en su respuesta de estado).
    platformPostId: text("platform_post_id"),
    errorDetail: jsonb("error_detail"),
    // F10: el último trabajo de imagen (CardImageJob de @presencia/shared).
    // En la card y no solo en image_generations porque es lo que el
    // navegador tiene que ver cambiar: toda escritura de la card avisa al
    // stream (F8.6), y así "generando → lista" llega sin que nadie pregunte.
    // Es además el candado contra el doble click (ver
    // CardsRepository.startImageJob).
    imageJob: jsonb("image_job"),
    // Cuándo pasó a `failed` (F12.8). `updated_at` no sirve para eso: lo
    // vuelven a tocar acciones que no son un fallo (borrar el chat o la
    // cuenta, agrupar), y las alertas de operación contarían cards viejas
    // como fallos nuevos. Null en las que nunca fallaron y en las que
    // fallaron antes de existir la columna.
    failedAt: timestamp("failed_at", { withTimezone: true }),
    // F12.7: la voz propia de la carpeta con la que nació; null = la Voz de
    // marca del creator (también todas las de antes: no había otra). Es lo que
    // dice de qué voz habla una edición («Aprender de mis ediciones»).
    // Deducirlo del chat fallaba al borrar la voz, la carpeta o el chat: lo
    // editado para un cliente pasaba a proponerse en la voz del creator. Sin
    // FK a propósito: tiene que sobrevivir a esa voz, para no contar para
    // ninguna otra.
    folderVoiceId: uuid("folder_voice_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("cards_calendar").on(t.userId, t.scheduledAt),
    index("cards_by_group").on(t.groupId),
  ],
);

// F10: una fila por imagen PEDIDA a un generador — las imágenes de un click
// (los slides de un carrusel; hasta F10.7, dos variantes) son filas del mismo
// `batch_id`. Tres trabajos:
//
//  - Es el `reference_id` del asiento: se cobra por imagen, y dos imágenes
//    con la misma referencia chocarían contra `ledger_dedup` y la segunda se
//    perdería en silencio.
//  - Guarda con qué se pidió (prompt completo, instrucción, proporción,
//    generador): Biblioteca muestra el prompt y el historial de versiones.
//  - `parent_asset_id` es el linaje: una edición sale de otra imagen. También
//    la imagen de partida de una inspirada (`reference_use = 'inspire'`), que
//    no es una versión: Biblioteca solo une las de `kind = 'edit'`.
//
// Se escribe al pedir (`pending`) y se liquida al volver del proveedor.
//
// F12 PR10: no toda imagen nace en una card. La "imagen suelta" se pide desde
// Biblioteca (`origin = 'library'`) o desde el chat (`origin = 'chat'`, F12
// PR11, con `chat_id` y `request_id` = la propuesta), sin card: ahí no hay
// `image_job` de card que haga de candado ni de estado, así que las filas del
// lote SON el estado (pendiente, liquidada) y los índices parciales de abajo
// son los candados (una de Biblioteca en vuelo; una por propuesta del chat).
export const imageGenerations = pgTable(
  "image_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: uuid("card_id").references(() => publicationCards.id, { onDelete: "set null" }),
    batchId: uuid("batch_id").notNull(),
    kind: imageGenerationKind("kind").notNull(),
    // Qué generador se pidió: el id de su modelo ("openai:…"). Las filas de
    // antes del 2026-12-26 dicen su posición en AI_MODEL_IMAGE ("1", "2"…) o
    // "primary" | "alternate"; se leen como que no se sabe (generatorOfSlot).
    // provider/model: quién dibujó de verdad, que puede ser otro si el pedido
    // no respondió (la cadena de respaldo).
    providerSlot: text("provider_slot").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    // El prompt que se mandó, ya compuesto con el estilo por defecto.
    prompt: text("prompt").notNull(),
    // F12: lo que pidió el creator, sin el estilo, el nicho ni el encuadre que
    // `composeImagePrompt` le suma. Es lo que Biblioteca muestra, copia y
    // busca: el compuesto trae frases iguales en todas las imágenes ("Sin
    // texto, letras…") y buscar "texto" las encontraría todas. Null en las
    // ediciones (lo suyo es `instruction`) y en filas anteriores a F12 que el
    // backfill de la 0071 no pudo recortar.
    description: text("description"),
    // Solo en ediciones: lo que pidió el usuario ("más cálida").
    instruction: text("instruction"),
    parentAssetId: uuid("parent_asset_id").references((): AnyPgColumn => assets.id, {
      onDelete: "set null",
    }),
    aspectRatio: text("aspect_ratio").notNull(),
    // F10.6: el slide del carrusel al que va esta imagen (content.slides[].id).
    // Sin FK: los slides viven en el JSONB de la card. La imagen sola de una
    // card que no es carrusel usa FIRST_SLIDE_ID. Null en filas anteriores a
    // F10.6 y en las sueltas (`origin` 'library' o 'chat', F12: sin card no
    // hay slide).
    // Un lote puede traer varios slides a la vez ("generar los que faltan").
    slideId: uuid("slide_id"),
    status: imageGenerationStatus("status").notNull().default("pending"),
    assetId: uuid("asset_id").references((): AnyPgColumn => assets.id, { onDelete: "set null" }),
    errorMessage: text("error_message"),
    // F12 PR10: dónde se pidió. `card` (todas las de antes), `library` (la
    // imagen suelta de Biblioteca) o `chat` (F12 PR11: la suelta que propuso
    // el asistente). Es lo único que sobrevive a los borrados: `card_id` y los
    // `chat_id` son SET NULL, y sin esto una suelta no se distingue de una
    // cuya card y cuyo chat se borraron. Texto con check y no enum: ampliarlo
    // es cambiar el check, no ALTER TYPE.
    origin: text("origin").notNull().default("card"),
    // F12 PR11: el chat de una suelta que se pidió desde una propuesta del
    // asistente. SET NULL: borrar el chat deja la imagen en Biblioteca, y el
    // ledger apunta a esta fila, no al chat. Null en `card` y `library`.
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "set null" }),
    // F12 PR11: la propuesta del chat de la que salió (el `proposalId` que
    // devuelve la tool). Es la llave del bloque del chat: el bloque busca sus
    // generaciones por ella, y reintentar es otra fila con la misma.
    requestId: uuid("request_id"),
    // F12 PR10: el estilo en que quedó dibujada (id de IMAGE_STYLES). El
    // `image_job` de una card solo guarda el del último trabajo; esto dice el de
    // cada imagen, y con eso un slide encuentra a los de su mismo estilo
    // (`style_reference_asset_ids`). Un ajuste hereda el de su imagen de
    // partida. Null en una foto subida que se ajusta, en un ajuste que cambia la
    // técnica, en las que toman el estilo de una imagen (del chat, o la de
    // referencia de la card) y en filas de antes que la 0084 no pudo reconocer.
    style: text("style"),
    // Las otras imágenes del carrusel que van como referencia de estilo, la
    // portada primero (shared `styleReferencesFor`). Se guardan al pedir: son
    // las que el creator vio antes del clic. Sin FK, un arreglo no puede
    // tenerla: si una se borró, el worker se la salta, y no impiden borrarla.
    styleReferenceAssetIds: uuid("style_reference_asset_ids").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    // Post-F12 PR3: la última vez que el creator eligió esta versión en la
    // tira del bloque del chat. La elegida de una propuesta es la de toque
    // más reciente (`settled_at` o este), así una nueva queda elegida sola
    // (shared `proposalImages`). Null si nunca se eligió a mano; solo `chat`.
    chosenAt: timestamp("chosen_at", { withTimezone: true }),
    // Pulido post-F12.7: la imagen del chat de la que parte (ADR-025). `edit` la
    // cambia; `inspire` hace otra escena con su estilo. Desde el 2026-12-24
    // también la imagen de la que toma el estilo una card (`styleReference`),
    // siempre `inspire`; ahí puede ser una de Biblioteca. Si es un adjunto, va en
    // `reference_attachment_id`; si es una imagen generada, en
    // `parent_asset_id`. Los dos son SET NULL: con `reference_use` puesto y los
    // dos en null, la imagen de partida se borró, y hay que fallar, no dibujar
    // de cero. Null en las que no parten de otra.
    referenceUse: text("reference_use"),
    referenceAttachmentId: uuid("reference_attachment_id").references(
      (): AnyPgColumn => messageAttachments.id,
      { onDelete: "set null" },
    ),
  },
  (t) => [
    // Para el SET NULL al borrar un adjunto (borrar un chat borra los suyos).
    index("image_generations_reference")
      .on(t.referenceAttachmentId)
      .where(sql`${t.referenceAttachmentId} is not null`),
    check("image_generations_reference_use", sql`${t.referenceUse} IN ('edit', 'inspire')`),
    index("image_generations_batch").on(t.batchId),
    index("image_generations_card").on(t.cardId),
    // F12: el listado de Biblioteca trae, por asset, la generación que lo
    // dibujó (prompt, instrucción, linaje).
    index("image_generations_asset").on(t.assetId),
    check("image_generations_origin", sql`${t.origin} IN ('card', 'library', 'chat')`),
    // F12 PR11: la del chat siempre sabe de qué propuesta salió. No exige
    // `chat_id`: el SET NULL al borrar el chat lo vacía, y un check que lo
    // pidiera haría fallar el borrado. Que nazca con chat lo cuida el servicio.
    check(
      "image_generations_chat_request",
      sql`${t.origin} <> 'chat' or ${t.requestId} is not null`,
    ),
    // F12 PR10: una imagen suelta de Biblioteca en vuelo por usuario. Es el
    // candado contra el doble click y la segunda pestaña (decisión con Jose):
    // en la base y no en un `if`, como `trend_refreshes_en_vuelo`, porque dos
    // requests simultáneos chocan contra el índice y el índice no pierde la
    // carrera. Las del chat no lo ocupan.
    uniqueIndex("image_generations_suelta_en_vuelo")
      .on(t.userId)
      .where(sql`${t.origin} = 'library' and ${t.status} = 'pending'`),
    // F12 PR11: en el chat el candado es por propuesta, no por usuario: el
    // asistente puede dar dos opciones y el creator generar las dos a la vez.
    // El doble click y la otra pestaña sobre la MISMA propuesta chocan aquí.
    uniqueIndex("image_generations_propuesta_en_vuelo")
      .on(t.userId, t.requestId)
      .where(sql`${t.origin} = 'chat' and ${t.status} = 'pending'`),
    // F12 PR11: las generaciones de un chat, la más nueva por propuesta (y,
    // desde post-F12 PR3, sus versiones).
    index("image_generations_chat")
      .on(t.chatId, t.requestId, t.createdAt)
      .where(sql`${t.chatId} is not null`),
  ],
);

// F10.5: el historial del TEXTO de una card (versiones de contenido). La
// imagen tiene el suyo (image_generations + assets): restaurar el texto no
// cambia la imagen elegida, que pudo costar cuota.
//
// - `n` es el número que ve el usuario ("Versión 3"), consecutivo por card.
// - `source`: de dónde salió. `chat` es la original, escrita solo la primera
//   vez que la card cambia (antes de eso no hace falta guardarla aparte: es
//   su contenido).
// - Una sesión de edición manual es UNA versión (decisión de F10.5): mientras
//   llegan autoguardados con el mismo `edit_session_id`, la última versión se
//   actualiza en su lugar en vez de sumar una por cada tecla.
// - `content` es la card sin `assetIds`: solo lo que la versión restaura.
export const cardVersions = pgTable(
  "card_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => publicationCards.id, { onDelete: "cascade" }),
    n: integer("n").notNull(),
    content: jsonb("content").notNull(),
    source: cardVersionSource("source").notNull(),
    // Solo en las de la IA: lo que se pidió ("Más corto").
    instruction: text("instruction"),
    // Solo en los restores: qué número se restauró.
    restoredFrom: integer("restored_from"),
    editSessionId: uuid("edit_session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("card_versions_card_n").on(t.cardId, t.n)],
);

// Una imagen de Biblioteca (ADR-011). `chat_id` y `card_id` dicen dónde
// NACIÓ, no dónde se usa: los dos son null si se subió directo a Biblioteca
// (F12), y pasan a null si ese chat o esa card se borran; la imagen se queda.
// Dónde se usa hoy se deriva de `content.assetIds` de las cards, y cualquier
// card puede usar cualquier imagen del creator ("Usar de Biblioteca", F12
// PR5), sin copiarla. El historial de una card son las que nacieron en ella
// más las que trajo de Biblioteca (`card_asset_picks`).
export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "set null" }),
    cardId: uuid("card_id").references(() => publicationCards.id, { onDelete: "set null" }),
    // F10.6.1: el slide del carrusel donde nació (o al que se subió), en SU
    // card. Las versiones se filtran por slide; sin FK porque los slides viven
    // en el jsonb de la card. Null = de antes de anotarlo: cuenta como de la
    // portada. En una card a la que llegó de Biblioteca, el slide es el del
    // pick (`card_asset_picks.slide_id`), no este.
    slideId: uuid("slide_id"),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    source: assetSource("source").notNull(),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // F12: el listado de Biblioteca, de lo más nuevo a lo más viejo, y su
    // cursor `(created_at, id)`. Ascendente a propósito: Postgres lo recorre
    // al revés para el `order by … desc`, y con `.desc()` drizzle emite
    // `DESC NULLS LAST`, que NO coincide con el `desc` de la consulta (cuyo
    // default es NULLS FIRST) y dejaría el índice sin usar para ordenar.
    index("assets_library").on(t.userId, t.createdAt, t.id),
    // El historial de versiones de una card (`listByCard`) filtraba sin índice.
    index("assets_by_card").on(t.cardId),
  ],
);

// F12 PR5: las imágenes que una card trajo de Biblioteca ("Usar de
// Biblioteca"), para que sigan en su historial de versiones después de
// reemplazarlas. NO es un uso: dónde se usa una imagen sigue siendo
// `content.assetIds`. Una fila por (card, imagen); traerla otra vez solo
// actualiza el slide y la fecha. Borrar la imagen o la card se lleva la fila.
export const cardAssetPicks = pgTable(
  "card_asset_picks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => publicationCards.id, { onDelete: "cascade" }),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "cascade" }),
    // El slide de ESTA card al que entró (null: la portada, como `assets.slide_id`).
    slideId: uuid("slide_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.cardId, t.assetId] }),
    // El borrado de una imagen la busca por asset (cascade).
    index("card_asset_picks_asset").on(t.assetId),
  ],
);

// F10.9: lo que el creator adjunta a un mensaje del chat (ADR-011, addendum
// F10.9). NO es un asset: es de la conversación y muere con ella (`chat_id`
// cascade), mientras que un asset es material publicable que sobrevive a su
// chat. Usar una imagen adjunta en una card la copia a `assets`.
//
// Se sube al adjuntar, antes de enviar (y en la pantalla de chat nuevo, antes
// de que exista el chat): `chat_id` y `message_id` llegan al enviar. Uno que
// nunca se envió lo borra el cron `attachments.cleanup` a las 24 h.
// `message_id` es SET NULL y no cascade: reintentar o editar el último mensaje
// borra la fila del mensaje y la vuelve a insertar con el mismo id, en la
// misma transacción. El DELETE deja el adjunto sin mensaje en ese instante;
// el envío (F10.9 PR3) lo vuelve a ligar en la misma transacción. Un adjunto
// que el creator quitó al editar se queda sin mensaje y lo recoge el barrido.
export const messageAttachments = pgTable(
  "message_attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    kind: attachmentKind("kind").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    // El archivo como se guardó: una imagen ya normalizada (sin EXIF, ≤2048
    // px), el texto o el PDF tal cual.
    storageKey: text("storage_key").notNull(),
    // Solo imágenes: la variante para el modelo (≤1568 px).
    modelStorageKey: text("model_storage_key"),
    width: integer("width"),
    height: integer("height"),
    pages: integer("pages"),
    // PDF sin texto: viaja nativo (como imágenes) y cuesta por página.
    scanned: boolean("scanned").notNull().default(false),
    // El texto que viaja al modelo (.md/.txt/.csv/.json, PDF con texto).
    extractedText: text("extracted_text"),
    truncated: boolean("truncated").notNull().default(false),
    tokenEstimate: integer("token_estimate").notNull(),
    // F10.9 PR4: lo que viaja en vez del adjunto cuando ya quedó atrás.
    description: text("description"),
    describedAt: timestamp("described_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("attachments_by_message").on(t.messageId),
    index("attachments_by_chat").on(t.chatId),
    // El barrido de los que nunca se enviaron.
    index("attachments_unsent")
      .on(t.createdAt)
      .where(sql`${t.messageId} is null`),
  ],
);

// F12.7 (ADR-029, addendum): lo que el creator guarda en una carpeta para que
// sus chats lo usen. De dos clases, y el CHECK dice que es exactamente una:
// - un documento subido a la carpeta (`storage_key`): es de ella y muere con
//   ella, la fila por el cascade y los bytes después del commit
//   (FoldersService.deleteFolder);
// - una imagen de Biblioteca (`asset_id`): solo una referencia. Quitarla de la
//   carpeta no la toca, y eliminarla de Biblioteca la saca de aquí (cascade).
//   `filename`, `mime_type` y `size_bytes` son una copia de cuando se eligió:
//   los bytes de un asset no cambian.
//
// Sin política `worker_scan`: ningún cron los busca; el job que los describe
// entra con su tenant.
export const folderFiles = pgTable(
  "folder_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id")
      .notNull()
      .references(() => folders.id, { onDelete: "cascade" }),
    assetId: uuid("asset_id").references(() => assets.id, { onDelete: "cascade" }),
    kind: attachmentKind("kind").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    storageKey: text("storage_key"),
    pages: integer("pages"),
    // PDF sin texto: se abre como archivo y cuesta por página.
    scanned: boolean("scanned").notNull().default(false),
    extractedText: text("extracted_text"),
    truncated: boolean("truncated").notNull().default(false),
    // La entrada del archivo en el índice que viaja en el prompt.
    description: text("description"),
    // El último intento de describirlo, salga o no (como message_attachments).
    describedAt: timestamp("described_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("folder_files_one_source", sql`(${t.assetId} IS NULL) <> (${t.storageKey} IS NULL)`),
    // Elegir dos veces la misma imagen no la duplica. También es el índice por
    // carpeta: `folder_id` va primero.
    uniqueIndex("folder_files_folder_asset").on(t.folderId, t.assetId),
    // Eliminar una imagen busca por asset (cascade), y Biblioteca también.
    index("folder_files_by_asset").on(t.assetId),
  ],
);

// F10.10 (ADR-028): las páginas que leyó el chat con `leer_enlace`. Como los
// adjuntos, en su propia tabla y no en `messages.parts`: la parte de la tool
// guarda solo la referencia (`readId`), así el texto (hasta 60k caracteres)
// no viaja al navegador en el stream ni en cada carga del chat, y la
// descripción tiene una fila donde escribirse.
//
// Sin `message_id`: la referencia vive en la parte del mensaje, y una lectura
// de un turno cortado que nadie vio solo ocupa su fila hasta que se borra el
// chat (cascade). También es el caché: la misma URL en el mismo chat se lee de
// aquí siempre, y desde otro chat si tiene menos de 24 h (se copia al chat
// nuevo, para que muera con él).
//
// Las fallidas también se guardan (sin texto): la UI y el modelo necesitan
// el motivo, y la traza de qué no se pudo leer es la que dice si hace falta un
// lector con JavaScript.
export const webReads = pgTable(
  "web_reads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    // La que pidió el modelo, y a la que llevaron los redirects.
    url: text("url").notNull(),
    finalUrl: text("final_url"),
    status: webReadStatus("status").notNull(),
    title: text("title"),
    siteName: text("site_name"),
    extractedText: text("extracted_text"),
    truncated: boolean("truncated").notNull().default(false),
    // Solo había la descripción og: de la página, no su cuerpo.
    onlyDescription: boolean("only_description").notNull().default(false),
    tokenEstimate: integer("token_estimate").notNull().default(0),
    // Lo que viaja en vez del texto cuando la lectura ya quedó atrás (PR4).
    description: text("description"),
    describedAt: timestamp("described_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("web_reads_by_chat").on(t.chatId),
    index("web_reads_by_url").on(t.userId, t.url),
    index("web_reads_by_final_url").on(t.userId, t.finalUrl),
  ],
);

// ── Canales y cuentas ────────────────────────────────────────────────

export const channelLinks = pgTable(
  "channel_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channel: channel("channel").notNull(),
    /**
     * El id del usuario en el canal (Telegram: `from.id`). Null mientras el
     * vínculo está pendiente (F11): se conoce al canjear el código.
     */
    externalId: text("external_id"),
    status: channelLinkStatus("status").notNull().default("pending"),
    /**
     * F11: sha256 (hex) del código de un solo uso del deep link
     * (`/start <código>`). Nunca el código en claro. Al canjearlo se queda en
     * la fila activa (reabrir el mismo enlace es "ya conectado"); se borra al
     * desconectar.
     */
    linkTokenHash: text("link_token_hash"),
    linkTokenExpiresAt: timestamp("link_token_expires_at", { withTimezone: true }),
    /** F11: el @usuario del canal al vincular, para que Configuración diga con quién. */
    username: text("username"),
    /**
     * F11 PR7a: por qué el último canje de este enlace no conectó, para que
     * Configuración lo diga (`taken`: ese Telegram ya está en otra cuenta).
     * Solo en una fila pendiente; generar otro enlace, conectar o desconectar
     * lo limpian.
     */
    linkError: channelLinkError("link_error"),
    linkedAt: timestamp("linked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // F11: una cuenta del canal activa en UNA sola cuenta de Presencia. Solo
    // entre las activas: una revocada no bloquea volver a vincular.
    uniqueIndex("channel_links_active_external")
      .on(t.channel, t.externalId)
      .where(sql`${t.status} = 'active'`),
    // F11: una fila por usuario y canal, que pasa por pendiente → activa →
    // revocada (y vuelve a pendiente al reconectar).
    uniqueIndex("channel_links_user_channel").on(t.userId, t.channel),
    // F11: el canje del código busca por su hash, sin saber de quién es.
    uniqueIndex("channel_links_token").on(t.linkTokenHash),
    check(
      "channel_links_active_has_external",
      sql`${t.status} <> 'active' OR ${t.externalId} IS NOT NULL`,
    ),
    check(
      "channel_links_error_only_pending",
      sql`${t.linkError} IS NULL OR ${t.status} = 'pending'`,
    ),
  ],
);

/**
 * F11 PR4 (ADR-030): qué chat de Presencia es cada tema de Telegram. Un tema
 * es un chat; un mensaje sin tema (clientes sin temas, como Telegram X) va al
 * chat de la fila con `message_thread_id` nulo, hasta que `/new` la borra.
 * Borrar el chat en la web borra su fila (cascade): el siguiente mensaje de
 * ese tema empieza un chat nuevo.
 */
export const telegramThreads = pgTable(
  "telegram_threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Un chat vive en un solo tema. */
    chatId: uuid("chat_id")
      .notNull()
      .unique("telegram_threads_chat")
      .references(() => chats.id, { onDelete: "cascade" }),
    /** El chat privado con el bot (en un privado, el id del usuario de Telegram). */
    telegramChatId: bigint("telegram_chat_id", { mode: "number" }).notNull(),
    /** El tema; null = la conversación sin tema. */
    messageThreadId: integer("message_thread_id"),
    /**
     * El título automático del chat renombra el tema. False si el creator le
     * puso nombre al tema él mismo (`is_name_implicit: false`): ese se respeta.
     */
    renameTopic: boolean("rename_topic").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Un tema (o la conversación sin tema) es UN chat. Con NULLS NOT DISTINCT:
    // sin él, dos filas con el tema nulo no chocarían.
    unique("telegram_threads_place")
      .on(t.userId, t.telegramChatId, t.messageThreadId)
      .nullsNotDistinct(),
  ],
);

export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    network: socialNetwork("network").notNull(),
    providerRef: text("provider_ref").notNull(),
    displayName: text("display_name"),
    status: socialAccountStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // F6: el workspace de PostFast es único y global — providerRef (su
    // socialMediaId) no puede pertenecer a dos usuarios de Presencia a la
    // vez. Es la defensa real contra que dos tenants reclamen la misma
    // cuenta al conectar canales (ADR-009 addendum).
    uniqueIndex("social_accounts_provider_ref").on(t.providerRef),
  ],
);

// F6: snapshot de la conexión de canales (ADR-009 addendum). El workspace de
// PostFast es compartido entre todos los usuarios de Presencia, así que
// "conectar tu red" no puede ser "leer las cuentas del workspace" — se
// resuelve con un diff: se guarda qué refs ya existían antes de mandar al
// usuario a postfa.st, y al volver, las refs NUEVAS son las suyas.
export const socialConnectIntents = pgTable("social_connect_intents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  knownAccountRefs: jsonb("known_account_refs").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Créditos ─────────────────────────────────────────────────────────

export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // + acreditación, − consumo. Nunca 0 (constraint en 0001_rls.sql).
    delta: bigint("delta", { mode: "number" }).notNull(),
    reason: creditReason("reason").notNull(),
    referenceType: text("reference_type"),
    referenceId: uuid("reference_id"),
    // F5: qué versión de RATE_CARDS (credits/rate-card.ts) generó este
    // asiento. Cuando se recalibre la tarifa, los asientos viejos siguen
    // cuadrando con la tarifa vigente cuando se registraron (ADR-012).
    rateCardVersion: smallint("rate_card_version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("ledger_balance").on(t.userId, t.createdAt),
    // Idempotencia: un reintento del mismo efecto (mismo mensaje/card/asset)
    // nunca cobra dos veces. NULL en reference_id (p.ej. monthly_grant) no
    // participa — cada grant mensual sí necesita poder repetirse por diseño.
    uniqueIndex("ledger_dedup")
      .on(t.userId, t.reason, t.referenceType, t.referenceId)
      .where(sql`${t.referenceId} is not null`),
  ],
);

// ── Objetivos de cadencia (F9) ───────────────────────────────────────
// Cuántas publicaciones por semana quiere hacer el usuario en cada red.
//
// La AUSENCIA de fila es un valor: significa "no he puesto la mía, usa la
// sugerida" (META_SEMANAL_SUGERIDA en packages/shared/src/ritmo.ts). Mismo
// criterio que `brand_voices.vertical`: sembrar la sugerencia como dato
// convertiría a cada usuario en alguien que ya eligió, y la UI perdería la
// distinción entre un número que el producto propuso y uno que la persona
// aceptó — que no son la misma promesa.

export const cadenceTargets = pgTable(
  "cadence_targets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    network: socialNetwork("network").notNull(),
    // Publicaciones por semana. `0` es legítimo: "en esta red no publico",
    // que es distinto de no tener fila.
    target: smallint("target").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("cadence_targets_user_network").on(t.userId, t.network)],
);

// ── Narración de Ritmo (F9) ──────────────────────────────────────────
// El texto que el modelo redacta a partir de los números del motor.
//
// Se guarda, y no se regenera en cada click, por dos motivos que apuntan al
// mismo lugar. El cobro se deduplica por día con el índice `ledger_dedup`, que
// necesita un `reference_id` uuid: sin una fila, no hay a qué apuntar. Y sin
// guardar el texto, el segundo click del día pagaría la llamada al modelo sin
// cobrarla — el usuario no lo nota y el gasto sí.
//
// `generated_at` viaja a la UI junto al texto: la narración es una foto de un
// momento, y si el usuario publica después, lo que dice deja de cuadrar con lo
// que tiene en pantalla. Fechada, es una foto; sin fecha, sería el código
// afirmando algo que ya no es cierto.

export const ritmoNarrations = pgTable(
  "ritmo_narrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Día LOCAL del usuario (`users.timezone`), no UTC: la ventana de cobro
    // tiene que coincidir con el día que la persona está viviendo. Con UTC, a
    // alguien en Mérida el "día" se le cortaría a las 18:00.
    day: date("day").notNull(),
    body: text("body").notNull(),
    // Los números con los que se redactó. No es telemetría: es lo que permite
    // saber, ante un texto que suena raro, si el modelo se lo inventó o si
    // recibió eso.
    payload: jsonb("payload").notNull(),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Una narración por día. Es la misma llave que deduplica el cobro, y estar
  // en la tabla es lo que hace que dos clicks simultáneos no puedan cobrar
  // dos veces: el segundo choca contra el índice, no contra un `if`.
  (t) => [uniqueIndex("ritmo_narrations_user_day").on(t.userId, t.day)],
);

// ── Tendencias (F9.6) ────────────────────────────────────────────────
// Por usuario y con RLS, después de haber nacido como caché compartida sin
// `user_id` — la única excepción a ADR-003, que con esto deja de existir.
//
// El cambio no fue técnico sino de producto: el cubo `(vertical, país,
// región)` era demasiado grueso. Un creator de "programación, IA y devops"
// caía en "tecnología", que es la industria entera, y recibía tendencias de un
// nicho que no era el suyo. La caché existía para que el gasto creciera con
// los nichos y no con los usuarios; la tarifa real de la búsqueda con
// grounding —capa gratuita mensual y después un costo por consulta chico—
// hizo que esa palanca valiera mucho menos de lo que costaba en calidad.
// Ver ADR-024.

export const userTrends = pgTable(
  "user_trends",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull(),
    // Cuándo deja de servir. Explícito y no derivado de generated_at + TTL:
    // así una tanda mala se puede invalidar a mano sin tocar código.
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    // El array de TrendItem (packages/shared/src/trends.ts). Se valida con
    // Zod al leer: es jsonb, así que el motor no lo garantiza.
    items: jsonb("items").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    // Tokens, duración y —esto es lo que decide la factura— cuántas consultas
    // de búsqueda disparó la llamada. El fee del grounding se cobra por
    // consulta, no por request ni por token, y una sola llamada puede lanzar
    // varias: sin este número cualquier proyección de costo es una corazonada.
    usage: jsonb("usage").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Una sola tanda vigente por usuario: el refresco es un upsert. Sin
    // historial a propósito — nadie pidió "las tendencias de la semana pasada"
    // y guardarlas obligaría a decidir cuándo podarlas.
    uniqueIndex("user_trends_user").on(t.userId),
    // El barrido busca a quién le venció la tanda.
    index("user_trends_expires").on(t.expiresAt),
  ],
);

// Las fuentes propias: los medios que el usuario quiere que miremos.
//
// Tabla y no un array en `brand_voices` porque se listan, se agregan y se
// borran de a una, y porque cada una necesita su propia fecha de alta.
export const trendSources = pgTable(
  "trend_sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // El HOST, ya normalizado (sin esquema ni `www.`). Es lo que la búsqueda
    // puede acotar con `site:` y lo que el usuario reconoce en la tarjeta;
    // guardar la ruta completa acotaría la búsqueda a una sola página.
    host: text("host").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("trend_sources_user_host").on(t.userId, t.host)],
);

export const trendRefreshes = pgTable(
  "trend_refreshes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Si este refresco se iba a cobrar. Se decide al PEDIRLO y no al
    // liquidarlo: en el momento del click el usuario tenía tendencias
    // vigentes en pantalla, y eso es lo que está adelantando. Para cuando el
    // job termina, la tanda ya cambió y la pregunta ya no se puede rehacer.
    billable: boolean("billable").notNull(),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    // Null mientras el job no termina, y ese null ES el candado: el índice
    // parcial de abajo impide un segundo pedido en vuelo.
    settledAt: timestamp("settled_at", { withTimezone: true }),
    // Cómo terminó: `cobrado`, `gratis`, `sin_resultados` o `error`. Texto y
    // no enum porque nadie filtra por esto — se lee cuando algo se ve raro.
    outcome: text("outcome"),
  },
  (t) => [
    // Un refresco en vuelo por usuario. Es el candado contra el doble click, y
    // vive en la base y no en un `if` por la misma razón que
    // `ritmo_narrations_user_day`: dos requests simultáneos chocan contra el
    // índice, que no puede perder la carrera.
    uniqueIndex("trend_refreshes_en_vuelo")
      .on(t.userId)
      .where(sql`${t.settledAt} is null`),
    index("trend_refreshes_user_requested").on(t.userId, t.requestedAt),
  ],
);

// ── Telemetría de IA ─────────────────────────────────────────────────
// Append-only (F4.5): guarda el usage crudo del proveedor por turno, no una
// unidad derivada — la normalización a créditos es trabajo de F5. RLS +
// REVOKE UPDATE/DELETE viven en la migración custom (mismo patrón que 0001
// para credit_ledger, pero aquí el motor lo garantiza en vez de la
// convención).

export const aiUsageEvents = pgTable(
  "ai_usage_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Denormalizado a propósito (patrón de messages): RLS sin join.
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "cascade" }),
    taskKind: aiTaskKind("task_kind").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    cachedInputTokens: integer("cached_input_tokens"),
    // Llamadas reales al proveedor dentro del turno (tool calls incluidos).
    stepsCount: smallint("steps_count").notNull(),
    durationMs: integer("duration_ms").notNull(),
    // F9.8: consultas que disparó una búsqueda con grounding. Columna propia y
    // no dentro de `provider_raw` porque es la parte CARA de las tendencias:
    // Google cobra por consulta, no por token, y un gasto que solo se puede
    // sumar escarbando jsonb no se suma. `null` = la llamada no busca, que no
    // es lo mismo que buscar cero veces.
    searchQueries: smallint("search_queries"),
    // F10: imágenes que produjo la llamada. Mismo razonamiento que
    // `search_queries`: el proveedor cobra por imagen, y lo que se cobra por
    // imagen se suma por imagen, no escarbando tokens. `null` = la llamada no
    // dibuja; `0` = debía dibujar y el proveedor no devolvió nada (bloqueo).
    imagesCount: smallint("images_count"),
    // F11: segundos de audio que transcribió la llamada (task `transcription`).
    // El proveedor cobra por segundo de audio, igual que las imágenes por
    // imagen. `null` = la llamada no transcribe.
    audioSeconds: smallint("audio_seconds"),
    // F10.7: el principal que se pidió cuando respondió un respaldo de la
    // cadena (ADR-004); `provider`/`model` son siempre el que corrió. `null`
    // = respondió el principal. Columna y no jsonb: "¿cuántas veces caímos, y
    // desde dónde?" se cuenta, y lo que se cuenta no se escarba. Los intentos
    // fallidos, con su error, van en `provider_raw.attempts`.
    fallbackFrom: text("fallback_from"),
    // Crudo del proveedor: usage + providerMetadata por step, finishReason.
    // Ver runAgentTurn (chat.service.ts) — nunca se normaliza aquí.
    providerRaw: jsonb("provider_raw").notNull(),
    // F10.8.1: el turno de chat al que pertenece la llamada: el turno mismo,
    // la búsqueda de memoria dentro de él y los jobs que dispara (título,
    // compactación, indexado). null en lo que no nace de un turno.
    runId: uuid("run_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("usage_by_user").on(t.userId, t.createdAt), index("usage_by_run").on(t.runId)],
);

// F10.8.1: la traza de un turno de chat, un renglón por paso de modelo y por
// tool (ADR-026: el tracing es pieza del harness propio). Responde "¿qué paso
// tardó?" y "¿cuánto salió de caché?" sin escarbar `provider_raw`.
//
// Sin input ni output de las tools: es contenido del creator y ya vive en
// `messages.parts`. Append-only, como ai_usage_events. Un turno abortado
// también deja su traza (status "aborted"), aunque no se cobre.
export const aiRunSteps = pgTable(
  "ai_run_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chatId: uuid("chat_id").references(() => chats.id, { onDelete: "cascade" }),
    stepIndex: smallint("step_index").notNull(),
    kind: aiRunStepKind("kind").notNull(),
    /** `proveedor:modelo` que corrió, o el nombre de la tool. */
    name: text("name").notNull(),
    status: aiRunStepStatus("status").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    durationMs: integer("duration_ms").notNull(),
    // Solo en los pasos de modelo.
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    cachedInputTokens: integer("cached_input_tokens"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("run_steps_by_run").on(t.runId),
    index("run_steps_by_user").on(t.userId, t.createdAt),
  ],
);

// F8.7: métricas de una publicación, un snapshot por bucket de tiempo.
//
// La llave NO es la card, es `(user_id, network, platform_post_id,
// snapshot_at)`, y cada parte está elegida:
//
//  - `card_id` es NULLABLE. Un post puede existir en la red sin haber nacido
//    en Presencia — es el caso del creator que conecta sus cuentas y trae un
//    historial previo. Atarlo a la card haría imposible guardarlo sin una
//    migración después.
//  - La llave NO incluye `social_account_id` aunque la columna exista, por
//    dos razones. Una es que la columna es NULLABLE (el `SET NULL` de abajo),
//    y un NULL en un índice único no colisiona con nada: el upsert insertaría
//    una fila nueva cada pase. La otra es que la fila no es estable — borrar
//    una cuenta y volver a conectarla crea una FILA NUEVA (reconectar sin
//    borrar sí reutiliza la vieja, ver ChannelsService.claimConnectIntent),
//    y entonces el mismo post del mismo bucket se guardaría dos veces.
//    `(user_id, network, platform_post_id)` identifica la publicación sin
//    depender de por cuál conexión se llegó a ella.
//  - Un snapshot por BUCKET DE TIEMPO, no una fila viva por post. Una sola
//    fila que se sobrescribe pierde la velocidad, que es justo la señal:
//    cuánto creció un post en sus primeras horas distingue el que funcionó
//    del que no, y el total acumulado no.
//
//    El ancho del bucket lo decide la edad del post (`frescura.ts`): 1 h en
//    las primeras 12, 6 h hasta las 48, 1 día hasta los 14, 3 días hasta los
//    30. Así la resolución es fina donde pasa algo y barata donde no, y
//    —clave— la frecuencia de medición no puede divergir de la resolución:
//    medir dos veces dentro del mismo bucket sobrescribe la misma fila en vez
//    de generar un punto, que es exactamente lo que el índice único garantiza.
//
// Las métricas van DOS veces: normalizadas en columnas (lo que comparten
// todas las redes, que es lo que Ritmo va a leer) y crudas en `raw` (lo que
// cada red reporta además). Es el mismo criterio de ai_usage_events: lo
// derivado se puede recalcular, lo crudo no se puede recuperar.
//
// NULL no es 0, y esta distinción es de producto, no de estilo: `reach: 0` es
// "nadie lo vio", `reach: null` es "la red no lo reportó". Confundirlos haría
// que una recomendación de Ritmo promediara ceros inventados.
export const postMetrics = pgTable(
  "post_metrics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // SET NULL y no cascade: desconectar una cuenta no borra el historial de
    // lo que se publicó con ella — es justo el historial del que Ritmo
    // aprende.
    socialAccountId: uuid("social_account_id").references(() => socialAccounts.id, {
      onDelete: "set null",
    }),
    // Denormalizada a propósito: sobrevive al SET NULL de arriba (sin esto,
    // desconectar la cuenta dejaría filas sin saber de qué red son) y es
    // parte de la llave, porque un id nativo solo es único dentro de su red.
    network: socialNetwork("network").notNull(),
    platformPostId: text("platform_post_id").notNull(),
    cardId: uuid("card_id").references(() => publicationCards.id, { onDelete: "set null" }),
    // Inicio del bucket al que pertenece esta medición, alineado al reloj UTC
    // (no a la hora de publicación): así dos posts distintos tienen series
    // comparables y dos pases del mismo bucket escriben la misma fila. El
    // ancho lo decide la edad del post, ver frescura.ts.
    snapshotAt: timestamp("snapshot_at", { withTimezone: true }).notNull(),
    // Cuándo lo leímos nosotros. No es lo mismo que snapshot_at y no es
    // redundante: dice en qué momento DENTRO del bucket se tomó la medición.
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    // Hora de publicación del post. Copiada acá y no leída por join con la
    // card: las filas sin card (backfill) también la necesitan, y es la
    // materia prima de "mejores horarios" (F9).
    publishedAt: timestamp("published_at", { withTimezone: true }),
    impressions: bigint("impressions", { mode: "number" }),
    reach: bigint("reach", { mode: "number" }),
    likes: bigint("likes", { mode: "number" }),
    comments: bigint("comments", { mode: "number" }),
    shares: bigint("shares", { mode: "number" }),
    // Lo que devolvió el proveedor, sin tocar. Incluye lo que no cabe en las
    // columnas de arriba (retención de video, reacciones por tipo) y también
    // el motivo cuando NO hubo métricas.
    raw: jsonb("raw").notNull(),
    // Qué adapter lo trajo. Los números de dos proveedores no siempre son
    // comparables (Facebook llama "impressions" a cosas distintas según por
    // dónde se pregunte), así que la procedencia es parte del dato.
    provider: text("provider").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // El invariante del DoD: un segundo pase dentro del mismo bucket actualiza
    // la fila, no crea otra.
    uniqueIndex("post_metrics_snapshot").on(t.userId, t.network, t.platformPostId, t.snapshotAt),
    // Para el join de Analíticas (F12) y para saber qué cards ya tienen datos.
    index("post_metrics_by_card").on(t.cardId),
  ],
);

// --- Alertas de operación (F12.8, ADR-031) ---
//
// El estado de cada alerta que vigila `ops.watch`: si está prendida, desde
// cuándo y cuándo se avisó por última vez. Existe para no hacer spam — se
// avisa al CAMBIAR de estado (nueva, resuelta) y con un recordatorio diario
// mientras siga prendida, nunca en cada pase. No es dato de un tenant: la
// llave es algo como `job:backups.daily` o `saldo:anthropic`. Aun así tiene
// RLS (0064), con una sola policy para el modo barrido del worker, así que
// con un usuario fijado es invisible.
export const opsAlerts = pgTable("ops_alerts", {
  key: text("key").primaryKey(),
  firing: boolean("firing").notNull(),
  // Cuándo se prendió esta vez (se reinicia en cada prendida nueva).
  since: timestamp("since", { withTimezone: true }).notNull(),
  // Último aviso que SÍ salió. Null = prendida pero el aviso no llegó por
  // ningún canal; el pase siguiente lo reintenta.
  lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
  // Lo que se le dice al founder: el qué (title) y el detalle del último pase.
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// --- Lo que el asistente hace (F12.9, ADR-033) ---
//
// Una fila por cambio que el asistente propuso o hizo. Nace `pending` (la
// tarjeta del chat) y quien la mueve es el clic del creator, su «sí» o el
// permiso «siempre», nunca el modelo. Es además el historial de lo que hizo.
// Sirve igual para la propia app y, desde el PR8, para las apps conectadas.
export const assistantActions = pgTable(
  "assistant_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // El chat donde se pidió, no el que se cambia (ese va en `data`).
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    // El mensaje, la acción y sus datos, en un hash: «Rehacer» la respuesta
    // encuentra la misma fila en vez de dejar otra (requestKeyOf).
    requestKey: text("request_key").notNull(),
    // La app conectada; null es Presencia.
    app: text("app"),
    action: text("action").notNull(),
    // Con qué se ejecuta. Lo arma el servidor, no el modelo.
    data: jsonb("data").notNull(),
    title: text("title").notNull(),
    // ASSISTANT_ACTION_STATUSES (shared). Texto con check y no enum: ampliarlo
    // es cambiar el check, no ALTER TYPE.
    status: text("status").notNull().default("pending"),
    result: text("result"),
    // A dónde llevó la que ya se hizo: el chat nuevo, el bot (0088).
    link: text("link"),
    authorizedBy: text("authorized_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    settledAt: timestamp("settled_at", { withTimezone: true }),
  },
  (t) => [
    // También el índice por chat, para leer las de una conversación.
    uniqueIndex("assistant_actions_request").on(t.chatId, t.requestKey),
    check(
      "assistant_actions_status",
      sql`${t.status} IN ('pending', 'running', 'done', 'failed', 'unknown', 'declined')`,
    ),
    check(
      "assistant_actions_authorized_by",
      sql`${t.authorizedBy} IN ('button', 'reply', 'always')`,
    ),
  ],
);

// El permiso de cada acción. Sin fila, se pregunta: solo se guarda lo que el
// creator decidió.
export const toolPermissions = pgTable(
  "tool_permissions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    toolKey: text("tool_key").notNull(),
    mode: text("mode").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.toolKey] }),
    check("tool_permissions_mode", sql`${t.mode} IN ('always', 'ask', 'never')`),
  ],
);

// --- Compartir un chat por enlace (F12.9 PR7, ADR-034) ---
//
// La copia fija que ve quien abre el enlace. Una por chat: «Actualizar» la
// reescribe con el mismo token, «Dejar de compartir» borra la fila, y borrar el
// chat también. La página pública solo lee esta tabla, y solo la fila de su
// token (policy `public_link`, 0089).
export const chatShares = pgTable(
  "chat_shares",
  {
    chatId: uuid("chat_id")
      .primaryKey()
      .references(() => chats.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    // SharedChatContent (shared): exactamente lo que se responde.
    content: jsonb("content").notNull(),
    // Dónde están los bytes de cada archivo de la copia. Nunca se responde.
    files: jsonb("files").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("chat_shares_token").on(t.token),
    // También impide el token vacío, que es lo que vale la variable de la policy
    // cuando nadie la fijó.
    check("chat_shares_token_format", sql`${t.token} ~ '^[A-Za-z0-9_-]{43}$'`),
    // La lista de Configuración.
    index("chat_shares_by_user").on(t.userId, t.updatedAt),
  ],
);

// --- Apps externas conectadas (F12.9 PR8, ADR-035) ---
//
// Qué apps conectó cada creator. Las llaves de la app las guarda el proveedor
// (Composio) y no están aquí: `provider_ref` solo dice cuál es la conexión allá,
// y no sale de la API ni se escribe en un log. Una por app. La fila se borra
// cuando se confirma que la conexión ya no existe del otro lado.
export const appConnections = pgTable(
  "app_connections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // El slug del catálogo (shared/external-apps.ts).
    app: text("app").notNull(),
    providerRef: text("provider_ref").notNull(),
    status: text("status", { enum: APP_CONNECTION_STATUSES }).notNull().default("pending"),
    accountLabel: text("account_label"),
    // Una conexión anterior de esta app pudo dejar su permiso allá, y todavía hay
    // que decirlo si esta no llega a conectarse.
    leftoverPermission: boolean("leftover_permission").notNull().default(false),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("app_connections_one_per_app").on(t.userId, t.app),
    // Global: la misma conexión no puede ser de dos usuarios.
    uniqueIndex("app_connections_provider_ref").on(t.providerRef),
    check(
      "app_connections_status",
      sql`${t.status} in ('pending', 'active', 'expired', 'disconnecting', 'check_app')`,
    ),
  ],
);
