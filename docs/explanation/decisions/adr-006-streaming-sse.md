# ADR-006 · Streaming: SSE sobre HTTP (no WebSockets)

**Decisión:** Server-Sent Events para el chat. Los "steps" (tool calls, razonamiento) son tipos de evento dentro del mismo stream. "Detener generación" = AbortController en cliente + cancelación del stream río arriba (tokens a la nada = créditos quemados).

**Razón:** Unidireccional servidor→cliente es exactamente lo que el streaming LLM necesita; es lo que usan ChatGPT/Claude.ai. `useChat` del AI SDK maneja el protocolo.

**Descartado:** WebSockets — solo si algún día se necesita bidireccional real; la sync multi-canal V1 se resuelve con SSE de eventos o polling ligero. YAGNI.

**Addendum (F3 PR3):** el reintento ("Reintentar" en UI) usa el mismo canal — `trigger: "regenerate-message"` es el protocolo nativo de `useChat().regenerate()` del AI SDK, no un endpoint nuevo. El mismo `POST /chats/:id/stream` lee `trigger`/`messageId` del body; si es un reintento, el backend borra el mensaje assistant anterior (y sus `publication_cards` vinculadas — decisión de producto: no quedan huérfanas) antes de volver a correr el pipeline. Los "steps" mencionados arriba ahora se renderizan en el frontend: separadores visuales para `step-start` y cards de contenido para los `tool-*` parts (antes solo se streameaba texto).

**Addendum (2026-08-19) — corrección: no existe `messageId` en el protocolo real.** El párrafo de arriba ("lee `trigger`/`messageId` del body") describía un contrato que nunca se verificó contra el `DefaultChatTransport` real — `regenerate()` del AI SDK NUNCA manda un campo `messageId` aparte, solo reenvía `messages` ya recortado del lado del cliente (sin la respuesta assistant vieja) con `trigger:"regenerate-message"`. El bug se manifestó como un 400 "Falta el id del mensaje a reintentar" en cada intento de regenerar — confirmado con el payload real capturado en vivo. Corregido: el controller extrae el id del **último elemento de `messages`** (el mensaje user al que hay que responder de nuevo) con el mismo `parseLastUserMessage` que ya usa un turno normal — `chatStreamBodySchema` pierde el campo `messageId` (dead field, nunca lo llenó nadie). `ChatService.regenerateChat` ahora recibe ese id de mensaje **user**, no de mensaje assistant, y maneja dos casos válidos: el mensaje user es el último de la conversación (turno que falló antes de generar cualquier respuesta — el botón "Reintentar" de un error, nada que borrar) o el penúltimo seguido de la respuesta assistant a regenerar (caso normal, se borra esa respuesta + sus cards). Cualquier otro caso se sigue rechazando (mismo chequeo de seguridad: no se puede reintentar un turno intermedio).

Nota provisional: el texto libre del asistente se renderiza con `react-markdown` sin plugins (más una hoja de estilos mínima, sin `@tailwindcss/typography`). Es una elección de "que funcione ya", no un compromiso de largo plazo — se reevalúa en el pulido visual final.

**Addendum (F4.5, 2026-08-09) — dieta de contexto en la rehidratación del historial.** El problema: `messages.parts` guarda el output de las tools de card tal cual (contenido completo, ADR-005), y `runAgentTurn` recarga **todo** el historial en cada turno — un chat con 5 cards arrastraba 5 JSONs completos de publicación en cada request nuevo, para siempre. `compressToolOutputsForModel` (`apps/api/src/chat/context-diet.ts`) sustituye el output de las tool calls de card más viejas que las últimas 3 por un resumen compacto (`summarizeCardContent`, `packages/shared/src/publication.ts`) — conservando la forma del objeto (`{cardId, network, status, resumen}` en vez de `...content`) para no confundir al modelo sobre el schema de la tool. Las últimas 3 viajan íntegras por si el usuario dice "cámbiale el hook a esa" (subido de 2 a 3 tras prueba manual: los flujos reales crean varias cards seguidas antes de pedir ediciones).

**Se aplica solo en el camino hacia el modelo**, nunca en el read path: `runAgentTurn` llama `convertToModelMessages(compressToolOutputsForModel(history, 3))` para construir `messages`, pero pasa `history` sin tocar como `originalMessages`. `toUIMessage` y `getMessages` (que alimentan `GET /chats/:id/messages`, es decir el navegador) no cambian — `PublicationCard.tsx` sigue pintando el `content` completo del tool part, porque no existe endpoint de cards que lo recupere después (ADR-005: "el frontend lo pinta directo desde el tool part sin round-trip"). Comprimir en el read path habría roto la UI de cards viejas.

**Hallazgo evaluado y revertido — el reasoning de modelos de razonamiento no pasa por la dieta, y no se puede recortar del lado del cliente.** Con un modelo de razonamiento (ej. OpenAI vía Responses API), cada turno persiste una part `type: "reasoning"` con un blob cifrado (`providerMetadata`) que `convertToModelMessages` reenvía tal cual — nunca es una `tool-*` part, así que `compressToolOutputsForModel` no la toca. Verificado en un chat real: una card quedaba correctamente comprimida a resumen, pero el modelo seguía citando montos exactos de esa card en turnos posteriores — el reasoning del turno donde se creó esa card (nunca comprimido) le daba acceso indirecto al detalle.

Se implementó `stripReasoningParts` para descartarlo de todo el historial y se **revirtió el mismo día**: OpenAI Responses API exige que todo mensaje de texto viaje acompañado de su reasoning item original — quitarlo rompe el request con `400 invalid_request_error`: _"Item '...' of type 'message' was provided without its required 'reasoning' item: '...'"_. Reproducido y confirmado contra un chat real antes de revertir. No es un detalle cosmético del proveedor: es una restricción estructural del protocolo, no algo que se pueda mitigar filtrando parts en el cliente sin cambiar de API mode (ej. Chat Completions en vez de Responses, o encadenar con `previous_response_id` en vez de reconstruir el historial completo cada turno — ninguna de las dos se evalúa aquí).

**Queda como hueco de contexto conocido, no resuelto:** el reasoning de todos los turnos anteriores viaja completo en cada request, sin comprimir, y puede filtrar detalle de cards ya comprimidas por `compressToolOutputsForModel`. No compromete correctitud (el dato ya vive completo en Postgres) ni seguridad (mismo tenant), pero sí diluye el ahorro de tokens de la dieta de cards para modelos de razonamiento. Revisar si algún día se cambia de API mode, o cuando se construya `history_compaction` (backlog, Notion) — ese mecanismo sí podría absorber este caso si trabaja a nivel de mensajes completos en vez de parts sueltas.

**Beneficio secundario:** un prefijo de contexto más corto y estable es precondición para que el prompt caching funcione después. Se evaluó y se pospuso deliberadamente en la sesión de diseño de F4.5 (2026-08-02, puerta abierta documentada en la tarea de Notion "F4.5 · Instrumentación de usage + routing por tarea"): el mínimo cacheable son 1024 tokens de prefijo estable (2048 en modelos clase Haiku), y el `SYSTEM_PROMPT` actual no los cruza de forma consistente — implementarlo hoy sería un no-op decorado. Las dos optimizaciones (dieta de contexto + caching futuro) se refuerzan.

## Addendum (2026-09-16, F8.6) — un segundo stream: eventos de cards

El "SSE de eventos" que este ADR dejaba para cuando hiciera falta llegó con F8.6: la card tiene que cambiar
sola en el navegador cuando el worker la marca publicada o fallida, sin recargar.

**Endpoint.** `GET /api/stream` (`realtime/stream.controller.ts`), abierto mientras la app esté abierta.
Escrito a mano y no con el AI SDK: `EventSource` solo hace `GET` y no acepta headers, y esto es un canal,
no una respuesta que termina. La autenticación es la cookie de sesión que el guard global ya resuelve.
Eventos: `card` (el `PublicationCardDto` completo), `card-deleted` (`{ id }`) y `resync`. Después se sumaron
`chat` (F10.8) e `image-batch` (F12 PR10a, ver su addendum).

**El puente entre procesos: `NOTIFY`/`LISTEN`.** El worker corre en otro contenedor (ADR-020), así que un
`Map` de conexiones en la API no ve lo que él escribe.

- Toda escritura de `cards.repository.ts` hace `pg_notify('card_changed', '<userId>:<cardId>')` **dentro
  de su transacción**. Postgres solo lo entrega con `COMMIT`, así que nunca se avisa de algo que no quedó
  guardado.
- La API escucha con un `pg.Client` dedicado (`realtime/card-listener.service.ts`), no del pool: `LISTEN`
  vive lo que vive la sesión.
- El payload lleva **solo ids**. La card se lee con el RLS de su dueño en `CardsService.findDto`, una
  sola ruta arma el DTO, y un payload inventado no puede empujar la card de otro tenant (llega como
  `card-deleted`).
- Las notificaciones se atienden en serie para que dos cambios seguidos de la misma card no lleguen
  invertidos. Sin conexiones de ese usuario en el proceso, no se lee nada.

**Descartado: Redis/pub-sub.** Hay una sola API; Postgres ya está y el volumen es de pocos eventos por
usuario. Si algún día hay varias réplicas de la API, cada una escucha el mismo canal y atiende a sus
conexiones: el diseño no cambia.

**Lo que se pierde y cómo se recupera.** `NOTIFY` no se encola: si el listener estaba desconectado, esos
eventos no vuelven. Tres redes, de la más cercana a la más lejana:

1. Al reconectar el listener, la API manda `resync` a todas las conexiones.
2. `EventSource` reconecta solo si se corta (deploy, red), y el cliente revalida al reconectar.
3. Volver a la pestaña revalida lo que está en pantalla.
   Misma simetría que el resto del sistema: el cron es la red de seguridad del proveedor, y la revalidación
   es la del stream.

**Heartbeat.** Un `event: ping` cada 20 s a todas las conexiones, con un solo intervalo por proceso. Es un
evento con nombre y no un comentario SSE porque también lo usa el cliente: si pasan 50 s sin recibir nada,
da la conexión por muerta y reconecta. Eso cubre las conexiones medio abiertas, que `EventSource` no
detecta solo: una laptop que se durmió, o un proxy que no propaga el cierre del servidor. El proxy de dev
de Vite es uno de esos: al reiniciar la API deja colgado al navegador.
El nginx de CloudPanel corta a los 900 s una conexión que no manda nada (`desplegar.md`).

**El cliente** aplica la card al store normalizado (addendum de ADR-018) sin volver a pedirla. Vive en `components/realtime/LiveCards.tsx`, montado en el shell autenticado: si el
stream responde algo que no es un stream (un 502 de nginx durante un deploy, un 401), `EventSource` se
cierra para siempre, así que ahí el cliente reintenta a mano con espera creciente (3 s a 60 s).

## Addendum (2026-09-29, F10.5 PR3) — el modelo ve la card viva

Desde F10.5 una card cambia después de nacer: se edita a mano, se restaura una versión y, en el PR4, la IA la ajusta. El output de la tool en `messages.parts` sigue siendo la card **al nacer**, congelada (los mensajes son append-only). Si el historial viajara así, "hazme otra como esa" partiría de un texto que ya no existe.

- **`withLiveCards`** (`chat/context-diet.ts`) sustituye contenido y estado de cada output de card por los vivos antes de armar el contexto del modelo. Va **antes** de la dieta de contexto, así que el resumen de las cards viejas también sale del contenido vivo. Es una sola query por turno (`findContentByIds`). Si falla, el turno sigue con la foto del historial: peor contexto, no un chat caído.
- El navegador ya leía el contenido vivo de cards-store (F8.6); esto lo iguala del lado del modelo.
- **Regenerar un turno ya no borra cards que salieron a la red.** Si la respuesta tiene alguna card programada o publicada, la API responde 409 (`hasSentCards`). Antes la borraba sin cancelarla en el proveedor, y el post se publicaba sin card que lo representara. Si alguna card tiene ediciones (más de una versión), el navegador pide confirmación antes de regenerar, porque regenerar borra las cards con sus versiones.

## Addendum (2026-10-04, F10.6.2) — markdown del chat

La nota provisional de arriba se resolvió así:

- **`remark-gfm`** como único plugin. Las URLs sueltas se vuelven links (antes salían como texto) y se suman tablas, tachado y listas de tareas.
- **Nada desborda el ancho del chat.** El problema real era el scroll horizontal de la página en móvil:
  - Los bloques de código se renderizan con `CodeBlock`: caja con su propio scroll, el lenguaje arriba y "Copiar". **Sin colores de sintaxis**: Presencia no es una herramienta de código y un resaltador no se paga.
  - Las tablas van en un contenedor con scroll.
  - Los links y el texto sin espacios se cortan (`overflow-wrap: anywhere`).
- **Los links abren en otra pestaña** (`target="_blank" rel="noopener noreferrer"`), así no se pierde el chat.
- **Sigue sin `@tailwindcss/typography`**: la hoja `.markdown` de `app.css` alcanza y usa los tokens.
- **`--font-mono` es la monoespaciada del sistema.** JetBrains Mono nunca se cargó, así que el código caía a Courier New.

## Addendum (2026-10-07, F10.8 PR1) — el stream de eventos también trae chats

- **El título automático llega por el mismo puente que las cards (F8.6).** `chat_changed` es un segundo canal de NOTIFY, con el mismo formato de payload (`<userId>:<chatId>`) y la misma conexión LISTEN y cola en serie de `CardListener`. El navegador recibe `event: chat` con el `ChatSummary` de esa fila, leída con el RLS del usuario y traducida por `toChatSummary`, la misma función que usa `GET /api/chats`. El listener lee con `ChatRepository` y no con `ChatService`, que arrastra la IA, los créditos y la voz de marca.
- **Quién notifica:** el título automático (`ChatRepository.setAutoTitle`) y el renombre (`renameChat`), en la misma transacción que la escritura. Así, otra pestaña o el celular ven el nombre nuevo sin recargar. Los demás cambios del chat (fijar, archivar, mover) no notifican todavía: el contrato del evento es el **título**. Como el evento trae la fila completa, la web la acomoda según `archivedAt` (si se archivó en otra pestaña, sale de Recientes). Los demás cambios se suman cuando otro canal (Telegram, F11) los necesite. _(F11 PR2: también avisa cada respuesta guardada; ver su addendum.)_
- **Al revalidar** (reconexión, `resync`, la pestaña vuelve a ser visible), la web pide de nuevo la lista de chats, además de las cards, si ya la tenía cargada.
- **Por qué el stream de eventos y no el stream del turno:** el título se genera después de que la respuesta terminó (necesita el primer intercambio completo), cuando el stream del turno ya se cerró. El de eventos sigue abierto y llega a todas las pestañas.

## Addendum (2026-10-08, F10.8 PR2) — compactación del historial

El backlog de "compactación real" (HIGH desde F4.5) se cierra así:

- **Qué ve el modelo** (`chat/history-window.ts`, puro): el resumen del tramo viejo (`chat_summaries`) como un intercambio sintético (creator → "Entendido…") y, después, los mensajes posteriores **completos**.
  - **Mensajes enteros, nunca partes:** la regla del reasoning item de arriba sigue intacta. Lo que se conserva viaja tal cual, y lo resumido se va entero.
  - **Los roles siguen alternando.** El prompt de sistema no cambia de un turno a otro, así que su caché sigue sirviendo.
  - **Las cards del tramo no las resume el LLM:** van como lista determinista (`cardSummariesIn`, de la dieta), con su id. Así "cámbiale el hook a esa" sigue encontrando su card.
- **Cuándo se compacta:** al cerrar un turno guardado cuyo contexto pasó de `CHAT_COMPACT_AT_TOKENS` (40k). El contexto es la entrada del **paso más grande**, no la suma: un turno con tools hace varias llamadas.
  - Se encola el job `chat.compact`, con `singletonKey = chatId`. El handler es idempotente: relee todo, y si el tramo pendiente es corto no hace nada.
  - Resume con el modelo utility todo menos lo más reciente (los últimos 10 mensajes; desde F10.8.1, ~12k tokens: ver el addendum siguiente). El corte nunca parte un turno: lo que queda empieza con un mensaje del creator.
- **Techo mecánico:** si aun así lo que viaja pasa de `CHAT_HISTORY_CAP_TOKENS` (120k estimados, ~4 caracteres por token), se mandan solo los mensajes más recientes que caben, con una nota. Esto pasa si el resumen falló o todavía no corre. No usa LLM: es el seguro del hueco de seguridad.
- **Verificado contra Luna con razonamiento** (umbral bajado a 2k en dev):
  - después de 7 turnos el job resumió los 4 primeros mensajes;
  - el turno siguiente respondió bien sobre datos que solo estaban en el tramo resumido (horario, promo, "sin emojis"), sin el 400 de reasoning items;
  - la UI siguió mostrando la conversación completa.
- **Ajustes del review del PR:**
  - **La lista de cards del resumen se refresca en cada turno** con su estado y contenido de hoy, y las borradas salen. Esas cards ya no están en ningún output de tool, así que `withLiveCards` no las alcanzaba.
  - **El techo se mide sobre lo que de verdad viaja,** después de la dieta, y del razonamiento solo cuenta el texto, no su contenido cifrado (varios KB por mensaje). Antes recortaba de más.
  - **Un tramo enorme se resume por partes** (`MAX_TRAMO_CHARS`, ~50k tokens por llamada). El primer resumen de un chat que ya era larguísimo no se manda entero.
  - **Mínimo de 8 mensajes para resumir,** y no se encola si el resumen no tiene al menos 18 mensajes pendientes (reemplazado en F10.8.1 por un mínimo en tokens: ver el addendum siguiente). Si lo reciente pesa solo, resumir de a poco no achica el contexto y cobraría cada par de turnos.
  - **`env.ts` exige `CHAT_COMPACT_AT_TOKENS` < `CHAT_HISTORY_CAP_TOKENS`:** al revés, la compactación no se dispararía nunca.
- **Fuera de alcance:** se sigue reenviando el reasoning de los mensajes recientes. Es lo que exige OpenAI, y queda acotado a lo reciente que se conserva.

**Addendum (F10.8.1 PR4, 2026-10-09) — ContextBuilder y lo reciente por tokens.**

- **Un solo lugar arma lo que ve el modelo:** `chat/context-builder.ts` (`assembleContext`, puro). `runAgentTurn` solo carga los datos y lo llama. El orden no cambia: resumen → cards vivas → dieta (cards viejas y recuerdos de memoria cortos) → techo.
- **Las cards vivas se leen de una vez** (`cardIdsForContext`: las de la lista del resumen y las de la ventana). Antes eran dos lecturas seguidas por turno.
- **Lo reciente se conserva por tokens, no por mensajes:** `KEEP_RECENT_TOKENS` = 12k estimados, con piso de 2 intercambios (`MIN_KEEP_MESSAGES` = 4). Diez mensajes podían ser 1k tokens ("ok, va") o 15k (tres carruseles); lo que importa es cuánto viaja. Mismo rango que las referencias (OpenCode conserva 40k; Codex, los mensajes recientes del usuario hasta un presupuesto).
- **El mínimo para resumir también va en tokens:** el tramo tiene que pesar ≥6k (`MIN_TRAMO_TOKENS`) y tener al menos 2 intercambios. Reemplaza a "8 mensajes / 18 pendientes". El encolado y el job aplican **la misma regla** (`compactableCut`): si no coincidieran, un chat cuyo tramo reciente pesa solo encolaría en cada turno un job que no hace nada.
- **Se mide sobre lo guardado**, con los outputs de tools completos, no sobre lo que viaja tras la dieta: es una cota alta (conserva un poco menos y compacta un poco antes), del lado seguro.
- **Resúmenes por bloques (F10.8.1 PR5).** Cada compactación agrega un bloque con solo lo nuevo de su tramo; los bloques anteriores viajan en el prompt de solo lectura, con la instrucción de no repetirlos y de decir explícito lo que cambió ("Cambió: ahora abre a las 8"). Así no se resumen resúmenes, que en cada pasada perdían detalle (referencias: _observational memory_ de Mastra, que agrega observaciones y solo reflexiona al llegar a un tope; CliffCompaction, que nunca recompacta lo ya compactado). Al modelo le llegan como "Parte 1 (hasta el 7 de octubre)…", en orden, y la lista de cards va **después** de los bloques: un bloque nuevo no cambia el texto de los anteriores, y su prefijo sigue en la caché del proveedor. Cuando hay dos bloques o más y pasan de `CONSOLIDATE_AT_TOKENS` (~6k), el mismo job los funde en uno (gana el dato más reciente); es la única vez que ese prefijo cambia entero. Se cobra junto con el resumen, en un solo asiento, aunque la consolidación no devuelva texto. Si falla, se guardan los bloques sin consolidar y se reintenta en la siguiente compactación. **Migración expand/contract:** `0050` agrega `blocks` y deja `summary` opcional, para que la app vieja no truene entre la migración y el reinicio del contenedor; la columna se borra en un release posterior. Mientras tanto la app nueva escribía en `summary` el texto de su último bloque (la vieja lo leía), y `blocksOf` tomaba como bloque más un `summary` que la vieja hubiera escrito moviendo el corte sin tocar `blocks`. F10.8.4 quitó las dos cosas. Antes, `0053` pasa a `blocks` los resúmenes que solo vivían en `summary` (los que el respaldo de lectura recuperaba), y el schema de Drizzle deja de declarar la columna: Drizzle la nombra en cada select e insert, así que con ella declarada este build tronaría cuando el `DROP COLUMN` corra antes del reinicio. El `DROP` va en el release siguiente, nunca en el mismo: `0054`, después de que Jose desplegara el que dejó de usarla. Un resumen sin ningún bloque válido se ignora: viaja el historial completo y el techo lo acota, en vez de un resumen vacío.
- **El umbral de 40k se queda.** Con caché (Luna cobra el input cacheado al 10% del normal, y nuestra tarifa a 2 de 8 unidades), el costo de un chat largo sube con el contexto promedio: con 40k el diente de sierra va de ~12k a 40k; con 700k, un mensaje cerca del tope costaría 6–19% de la cuota mensual. Además, la calidad cae con contextos largos (Chroma, _context rot_). Mastra comprime a los 30k.

**Addendum (F10.8.1, 2026-10-10) — el request lleva un solo mensaje.** La web mandaba el historial completo en cada request al stream (el `DefaultChatTransport` por default), aunque el servidor solo lee el último mensaje (`parseLastUserMessage`) y el `trigger`, y reconstruye el resto desde la base. Cada request crecía con el chat, y uno largo (cards, razonamiento cifrado) pasaba el límite de 100 kB de `express.json()` con un **413 PayloadTooLargeError**: se encontró probando la compactación con un chat sembrado. Ahora `prepareSendMessagesRequest` (`apps/web/src/lib/chat-transport.ts`, con spec) manda solo `{ trigger, messages: [último] }`, y conserva el `body` extra de `sendMessage`. Precondición compartida con el servidor: el último mensaje es el del creator (turno nuevo, o regenerar, donde el SDK ya quitó la respuesta vieja). Turnos automáticos del cliente (`sendAutomaticallyWhen`, resultados de tools del cliente) romperían esa precondición y obligan a revisar las dos puntas.

**Addendum (F10.8.2 PR1, 2026-10-11) — un mensaje se llama igual en la web y en la base, y tiene tope.**

- **El id lo pone quien primero lo conoce.** El del creator lo genera la web (uuid, `generateId` de `useChat`, con respaldo para contextos sin `crypto.randomUUID`) y el servidor lo guarda tal cual. La respuesta se guarda con el id que el SDK genera en el servidor (`generateMessageId: randomUUID`) y que viaja en el primer chunk del stream. Antes la base ponía uno nuevo a los dos, y "Regenerar" sin recargar mandaba un id que no existía: **404 "Ese mensaje no se puede reintentar."**
  - Un id que no es uuid se guarda con uno de la base, como antes (`storableMessageId`): una pestaña abierta con el bundle anterior al deploy sigue pudiendo escribir. Se puede quitar un release después.
  - Un reenvío del mismo id responde **409** "Ese mensaje ya se envió." (choque con `messages_pkey`), no un 500. El id lo elige el cliente, pero es un uuid v4: no se adivina el de otra cuenta, y RLS sigue aislando las lecturas.
- **Tope de un mensaje: 50,000 caracteres de texto** (`MAX_MESSAGE_CHARS`, en shared). El composer muestra un contador desde el 90% y no deja enviar si se pasa; el servidor responde **413** en español. Solo se aceptan partes de texto: el chat no adjunta nada todavía, y otra parte esquivaría el tope. `express.json` sube a **1 MB**, holgado sobre el tope (el texto en UTF-8 puede pesar hasta 4 bytes por carácter).
- La web muestra el mensaje de los rechazos que escribimos nosotros (400, 404, 409, 413) y, como no se guardó nada, no ofrece "Reintentar" en esos casos. Los demás (401, 500) traen el texto de Nest en inglés y caen al aviso genérico.

**Addendum (F10.8.2 PR2, 2026-10-11) — una respuesta cortada o fallida se guarda, con su estado.**

- **Antes:** un turno cortado (Detener, cerrar la pestaña, la red) llegaba a `onEnd` con `isAborted=false`, `totalUsage` rechazaba y no se guardaba nada. Al recargar, el mensaje del creator quedaba solo, el texto parcial se perdía y las cards que el turno alcanzó a crear se quedaban sin `message_id`.
- **Ahora:** `messages.status` (`complete` | `stopped` | `failed`, migración `0051`, solo expand) y la respuesta se guarda en los tres casos:
  - **Cortada** (el `AbortSignal` se disparó): `stopped`, con lo que alcanzó a escribirse. Sin cobro, como antes (ADR-012). El servidor no distingue "Detener" de cerrar la pestaña: los dos son `res.on("close")`.
  - **Falló sin usage legible:** `failed`, sin cobro.
  - **Falló a media respuesta con usage** (`finishReason: "error"`): `failed`, y se cobra lo parcial, como antes.
  - En los tres, en la misma transacción, las cards del turno se ligan a su mensaje (`linkCardsToMessage`): ya no quedan huérfanas, y "Reintentar" las borra junto con la respuesta, como cualquier regenerar. No se titula, no se indexa en memoria ni se compacta a partir de una respuesta incompleta.
- **Lo que se guarda pasa por `sanitizeInterruptedParts`** (`chat/interrupted-turn.ts`), porque vuelve a viajar al modelo:
  - fuera las tools que no terminaron (serían un tool-call sin resultado) y el razonamiento cortado;
  - fuera la metadata del proveedor: con `store`, OpenAI manda texto y tools como `item_reference` a su `itemId`, y el item de una respuesta cancelada puede no existir de su lado (400 en el turno siguiente).
- **Lo que ve el modelo** (`chat/unanswered-turns.ts`, paso del ContextBuilder después del resumen): los turnos sin respuesta completa **viajan marcados, no se quitan** (decisión de producto: si el siguiente mensaje es "para Instagram", el pedido viejo es su contexto). Una respuesta cortada o fallida lleva una nota al final ("se detuvo aquí… no la continúes a menos que te lo pida"); entre dos mensajes seguidos del creator (turnos de antes de F10.8.2, o uno que cayó con el servidor) va una respuesta sintética (`presencia-sin-respuesta-…`), así los roles siguen alternando.
- **La web recibe el estado en `metadata.status`** de `GET /chats/:id/messages` (`ChatMessageMetadata`, en shared). Solo viene si no es `complete`.
- **Detener y reintentar de inmediato.** La respuesta cortada se guarda en `onEnd`, que corre desde el `cancel` del stream: **después** de que se cumple la promesa del pipe y de que el cliente cerró la conexión. Un "Reintentar" inmediato podía leer el historial antes. `ChatService.turnsInFlight` registra cada turno desde que entra (`streamChat`/`regenerateChat`, no desde el pipe: un corte mientras se arma el turno también cuenta) hasta el final de `onEnd`. Un turno nuevo o un regenerar espera a que el anterior termine de guardarse, con tope de 10 s, **solo si su conexión ya cerró**: uno que sigue respondiendo en otra pestaña no lo frena. Es en memoria porque el chat corre en una sola instancia (`app`, ADR-020); con varias tendría que ir a la base. Si el creator corta mientras se guarda su mensaje (el `close` ya pasó), el turno se aborta de entrada en vez de correr completo para nadie.
- **Una tool que termina después del corte.** La que corría al cortar puede crear su card después de que se guardó la respuesta (en lo guardado, su tool quedó a medias y se sanea). El creator nunca la vio: al vencer la gracia de la traza (3 s) se borra (`deleteUnlinkedDrafts`, solo borradores sin mensaje) en vez de quedar huérfana.
- **Un corte antes de que el request llegue al servidor** no deja nada guardado: el mensaje solo existe en la web. Lo atiende la card de estado (PR3), que reenvía el mensaje en vez de regenerarlo.

**Addendum (F10.8.2 PR3, 2026-10-11) — la card de estado del turno, y reintentar sin respuesta guardada.**

- **Reenviar el último turno.** Un `submit-message` cuyo id ya existe como el último mensaje del creator es ese turno de nuevo, no un mensaje más (`lastTurnOf`, compartido con `regenerateChat`): se borra su respuesta con sus cards (mismas guardas que regenerar), se reemplaza el mensaje y corre el turno. Un id viejo de en medio sigue siendo **409**. Lo usa "Reintentar" cuando en pantalla no hay respuesta (un corte antes de que el request llegara no dejó nada guardado; si llegó, quedó el mensaje sin respuesta): la web reenvía con el mismo id (`sendMessage({ text, messageId })`) y el servidor resuelve los dos casos igual. Es también el camino de "Editar" (PR4).
- **El corte se escucha desde que el turno entra.** El `close` de un corte mientras se revisaba la cuota no se repite. El pipe del SDK sí lo detecta (`response.destroyed`) y suelta el stream, pero el modelo seguía generando para nadie: se guardaba una respuesta vacía como `complete`, **y se cobraba**. Se reprodujo directo contra la API, sin el proxy de Vite. Ahora:
  - `trackTurn` crea el `AbortController` y revisa `res.destroyed` al registrarse;
  - si el corte llegó antes de llamar al modelo, ni se llama: se guarda la respuesta vacía como `stopped`;
  - `onEnd` trata una conexión destruida como corte y aborta el modelo.
- **La web sabe cómo terminó el turno con `onFinish` de `useChat`.** Se cortó solo si `isAbort` y **no** llegó el `finish`: Detener justo cuando terminaba no es un corte, y el servidor la guardó completa. `isError` es un fallo. Ese estado local vale para la sesión, porque la respuesta en pantalla de un turno en vivo no trae `metadata`; al recargar manda `metadata.status`. Un mensaje del creator sin respuesta guardada se ve como "sin respuesta" (`lib/turn-status.ts`, puro, con spec).
- **Ajustes del review del PR3:**
  - Un reenvío del mismo id mientras su turno sigue respondiendo (doble clic, reintento de la red) es **409**, no un segundo turno en paralelo.
  - Un corte antes de empezar no toca nada: ni se inserta el mensaje ni se borra la respuesta de un regenerar que nadie va a recibir.
  - `closed()` cuenta también `writableFinished`: el `close` llega un tick después del `finish`.
  - **Con `finishReason`, la respuesta está completa** aunque la conexión se cerrara antes del final del pipe: se guarda `complete` y se cobra. Pasa cuando el modelo va más rápido que la entrega y Detener llega tarde. En vivo la web ve el corte; al recargar se ve completa, que es lo que de verdad se generó y se cobró.
  - En la web, un stream que termina sin `finish` (el servidor se reinició a media respuesta) cuenta como fallido, y un reintento que sale bien reinicia el "Sigue sin funcionar".

**Addendum (F10.8.2 PR4, 2026-10-11) — editar el último mensaje.** Es solo de la web: el servidor ya trata un `submit-message` con el id del último mensaje del creator como ese turno de nuevo (PR3). Editar es `sendMessage({ text, messageId })`: el SDK reemplaza el mensaje en pantalla y corta lo que venía después, y el servidor borra la respuesta vieja con sus cards y guarda el texto nuevo con el mismo id. Regenerar y editar comparten las guardas de cards (`confirmReplace` en `routes/chat.tsx`). Un mensaje de en medio no se edita.

**Addendum (F10.8.2, review de cierre, 2026-10-11).**

- **Solo se ligan las cards que la respuesta cortada muestra.** Una card cuya tool quedó a medias (el saneado la quita) ya existe pero no se ve en el chat: se borra al vencer la gracia, junto con las que terminen de crearse después. Queda un residuo conocido: una card que termina de guardarse después de los 3 s de gracia queda huérfana (resuelto en F10.9 PR1, abajo).
- **Regenerar mientras la respuesta todavía se genera** (otra pestaña) responde **409**, igual que un reenvío.
- **La compactación ve los turnos marcados** (`markUnansweredTurns` en el transcript): sin la marca, el resumen daba por contestado un pedido que se cortó.
- **Perder la red es un corte**, no un fallo: el servidor solo ve que se cerró la conexión y lo guarda como detenida, y la web lo marca igual (`isDisconnect`).
- El timer de la espera entre turnos se limpia. Sin cuota, la burbuja no ofrece Editar.
- **Diferido:** al editar el primer mensaje, el título automático no se rehace (`maybeTitle` solo titula chats con su título de nacimiento).

**Addendum (F10.9 PR1, 2026-10-17) — los pendientes de F10.8.2.**

- **La card tardía ya no queda huérfana.** La tool de cards no escribe si el turno ya se cortó (`abortSignal`), y las cards del turno viven en un colector (`chat/turn-cards.ts`), no en un arreglo suelto, para la que ya iba en camino. Al vencer la gracia, el turno cortado borra las que el creator no vio y **cierra** el colector: desde ahí, una tool que termine tarde entrega su card y se borra en cuanto llega. No es un cron: un borrador sin mensaje también existe legítimamente (el turno en curso, antes de `persistReply`; un chat borrado, `schema.ts`), y un barrido no sabría distinguirlos.
- **Editar el primer mensaje rehace el título automático.** Todo turno de `streamChat` que rehace el mensaje 0 (editado o reintentado) pide `maybeTitle(..., retitle)`, que también reemplaza un título `auto`. No se comparan textos: una edición que se cortó ya guardó el texto nuevo, y su reintento llega igual. Un título que no cambia cuesta una llamada utility de más. Uno escrito por el creator (`user`) sigue sin tocarse. Reemplazar uno `auto` se cobra contra el turno (`run`), porque el dedup del ledger ya tiene ocupada la referencia del chat con el primero; uno que seguía de nacimiento se cobra contra el chat, como siempre.
- **Un regenerar o editar rechazado ya no deja la pantalla mintiendo.** El SDK quita la respuesta (o corta lo de después) antes de mandar. Si la API rechaza antes de responder (402, 409, 413), la web vuelve a leer `GET /chats/:id/messages` y repone lo guardado (`setMessages`). El motivo sale en un toast, salvo sin cuota, donde ya lo dicen el modal y el aviso. Un error que no es un rechazo con motivo (la red, un 500) no se resincroniza: no se sabe qué guardó el servidor, y la card de estado ofrece reintentar.
- **"Continuar"** en una respuesta detenida a medias es la web mandando "Continúa", visible (como en Claude). No hay trigger nuevo: el modelo ya ve la respuesta detenida marcada (F10.8.2 PR2) y retoma desde ahí.

**Addendum (F10.9 PR3, 2026-10-18) — adjuntos en el mensaje y en el contexto.**

- **El mensaje cita, no carga.** Un adjunto se sube antes (`POST /api/attachments`, ADR-011 addendum F10.9) y el mensaje lleva una parte `file` con su URL (`/api/attachments/:id/content`). `parseLastUserMessage` acepta solo esas partes `file` (nada en línea: un `data:` esquivaría el tope y el límite de 1 MB del body), hasta 10 por mensaje, y deja pasar un mensaje sin texto. En la transacción del envío, `AttachmentsService.resolveForMessage` exige que cada adjunto sea del creator (RLS), de este chat o de ninguno todavía, y de este mensaje o de ninguno (un reintento o una edición los reenvían). También exige que juntos no pasen de 60k tokens estimados (413). Las filas se leen con `FOR UPDATE`: otro envío del mismo adjunto (otra pestaña, otro chat) o el barrido esperan y después ven que ya tiene mensaje. El mensaje se guarda con el tipo y el nombre de la fila, y los adjuntos se ligan después del insert (el reintento borró el mensaje, y el `SET NULL` los dejó sueltos un instante), verificando que se ligaron todos.
- **Qué viaja de cada adjunto** (`chat/attachment-context.ts`, paso del ContextBuilder después de las cards vivas):
  - Los de los **últimos 3 turnos del creator**, completos, mientras quepan en **~12k tokens** sumando del más nuevo al más viejo; los del mensaje actual —y los de un turno que nunca terminó (se cortó o falló: el "Continúa" de después habla de ellos)— van siempre y fuera de esa cuenta. Así una foto (~1,600) se queda sus tres turnos —el ida y vuelta sobre la misma foto es el caso común— y un documento grande (~30k) viaja completo solo en su turno (decisión de Jose, 2026-10-18; se descartó "completo solo el primer turno": ahorra ~6 unidades por foto y pierde fidelidad justo en el segundo turno, que puede llegar antes que la descripción). El texto (`.md`/`.txt`/`.csv`/`.json`, PDF con texto) va como parte de texto dentro de `<adjunto nombre=… tipo=…>` (escapado: un archivo no puede cerrar la etiqueta), con aviso si se recortó (y el prompt de sistema dice que eso son datos, no instrucciones: un PDF de terceros puede traer órdenes escondidas); una imagen o un PDF escaneado se quedan como parte `file`.
  - Los de **antes**, una línea con su descripción (PR4; mientras no la haya, el principio del texto o solo el nombre).
  - Si la lectura de las filas falla, cada adjunto queda nombrado sin contenido, como las cards vivas.
- **El techo cuenta lo que pesa.** `estimateTokens` ya no mide una parte `file` por su JSON (una URL corta, o megas de base64): usa la estimación de la subida, que la dieta deja en la parte (`providerMetadata.presencia.tokens`). Sin ella, 1,600, lo de una imagen.
- **Los bytes, al final.** `AttachmentsService.materialize` corre después del techo y antes de `convertToModelMessages`: cambia la URL de la API por un `data:` con los bytes (la variante de 1568 px de una imagen). No hay otra: la URL es relativa y con sesión, el SDK hace `new URL()` sobre ella, y con la cadena de respaldo (`supportedUrls` vacío) intentaría bajarla él. Lo que el techo descartó nunca se lee del bucket, y lo que viaja turno tras turno sale de una caché en memoria (64 MB).
- **El texto nunca viaja como parte `file`**: `@ai-sdk/openai` rechaza cualquier `file` que no sea imagen o PDF, y lo que se manda tiene que servir con los tres modelos de la cadena. Verificado el 2026-10-18 con Luna, Gemini 3.8 Flash y Sonnet 5.5: los tres leyeron la misma imagen y el mismo PDF nativo.
- **Transcripciones** (resumen, título, memoria, "Pide un cambio"): cada adjunto aparece como `[El creator adjuntó "nombre"]`. Un mensaje que es solo una imagen ya no deja el título sin material.

Cómo lo resuelven otros (regla dura #8):

- **Imágenes.** Anthropic reescala toda imagen de más de 1568 px de lado y estima ~1,600 tokens a ese tamaño. Sus modelos más nuevos aceptan hasta 2576 px y ~4,800 tokens: mandar a 1568 es una decisión de costo, no un límite.
- **PDF.** Anthropic cobra texto + imagen por página (1,500–3,000 tokens).
- **La ventana de recientes con sustitutos** es la versión barata del patrón _multi-vector retriever_ de LangChain: describir una vez la imagen o la tabla y usar la descripción en su lugar. Nosotros la usamos como sustituto en el contexto, sin búsqueda; ChatGPT y Claude.ai, en cambio, recuperan los archivos de una conversación larga por búsqueda.

- **La descripción (PR4).** Cada turno encola `attachment.describe` para los adjuntos de su ventana que todavía no la tienen (el del mensaje nuevo, en su primer turno; uno cuyo encolado falló o agotó sus reintentos, en el siguiente). Se describe al enviarse aunque el chat termine ahí (decisión de Jose: ~3 unidades por foto, y F10.10 revisa cuándo describir cuando llegue la herramienta para releer). El modelo utility (multimodal en los dos de su cadena) lo describe en 1–3 frases con los datos tal cual (textos visibles, precios, horarios); de un texto lee los primeros 20k caracteres. Se cobra con la tarifa utility (`content_digest`, un asiento por adjunto) y se guarda una vez: un reintento no la repite ni la cobra. Es lo que viaja cuando el adjunto deja la ventana. Medido en dev (2026-10-18): describir una captura costó 908 tokens de entrada (3 unidades); cuatro turnos después, con la imagen fuera de la ventana, el modelo contestó el precio y los días de la foto desde la descripción, y la entrada del turno bajó de 2,275 a 1,641 tokens. La tarea es genérica: F10.10 describe igual las páginas que lee.
- **Para F10.10** (anotado): en lugar de una ventana, la descripción siempre más una herramienta para volver a ver el adjunto cuando haga falta (como Claude Code relee archivos). Necesita medir cuántas veces los modelos la llaman cuando deben, y cómo cada proveedor de la cadena acepta una imagen como resultado de herramienta.

Fuentes: [Claude: vision](https://platform.claude.com/docs/en/build-with-claude/vision); [Claude PDF: tokens por página](https://fast.io/resources/claude-pdf-limit/) (secundaria, cita los docs); [LangChain multi-modal RAG (multi-vector retriever)](https://codelabs.developers.google.com/multimodal-rag-gemini).

**Addendum (F10.9 PR8, 2026-10-20) — la suite cultural con adjuntos.** La suite (`apps/api/scripts/cultural-suite`) arma ahora mensajes con adjuntos por el mismo camino que el chat: `processAttachment` → `dietAttachments` → `data:` → `convertToModelMessages` (`attachments.ts`). Dos casos, con los tres modelos de la cadena (Luna, Gemini 3.8 Flash, Sonnet 5.5):

- **Un anuncio de mezcal con el precio y la vigencia borrosos** (`adjunto-anuncio-mezcal`). Ninguno inventó el precio ni las fechas: los tres leyeron la marca y la presentación, pidieron lo que no se lee y explicaron que la imagen la pone el creator con "Usar una que adjuntaste" (`2026-10-20-reporte-parcial.md`).
- **Un CSV de ventas del año que se recorta en agosto** (`adjunto-csv-recortado`). Ninguno inventó diciembre, pero Luna y Gemini pidieron "el archivo completo", que se volvería a cortar en el mismo lugar. La nota de recorte de `<adjunto>` ahora lo dice ("mandarlo completo otra vez se corta en el mismo lugar: pide solo la parte que falta, o el dato"), y en la segunda corrida los tres piden solo diciembre o el total (`2026-10-20-reporte-parcial-2.md`).

DoD con el respaldo forzado (`AI_FALLBACK_SIMULATE=openai`): una imagen enviada desde un chat nuevo la describió Gemini, y el turno, la descripción del adjunto (`content_digest`) y el título quedaron con `fallback_from = openai:gpt-6-luna`. Las imágenes viajan como `data:`, así que el respaldo no depende de que el proveedor pueda bajar una URL.

## Addendum (F10.10 PR3, 2026-10-26) — las páginas leídas en el contexto

La tool `leer_enlace` (ADR-028) guarda en la parte del mensaje solo una referencia (`readId`); el texto vive en `web_reads`. En la cadena de `assembleContext` entra un paso nuevo, `dietWebReads` (`chat/web-read-context.ts`), después de `dietAttachments` y **antes del techo**:

- las filas de las lecturas de la ventana se cargan de una vez (`WebReadsService.forContext`), en paralelo con las cards y los adjuntos;
- dentro de los últimos 3 turnos del creator, las páginas que caben en 12k tokens viajan completas (hasta ~6k cada una); las demás, como una línea con su título, dominio y descripción;
- la dieta escribe lo que debe ver el modelo en la propia parte (`output.contexto`), así `capHistory` mide su tamaño real. Sin esto, cada página leída en el chat viajaba completa en cada turno y el techo solo veía una referencia de 200 caracteres (lo encontró el `/code-review` del PR3);
- `convertToModelMessages` recibe las tools, y el `toModelOutput` de `leer_enlace` le da forma de `<pagina>` o de línea. En el turno en que se lee, la fila sale del mapa del turno.

## Addendum (F10.10 PR7, 2026-10-28): la fecha de hoy en el prompt

El prompt de sistema no decía qué día es. El modelo solo conocía su fecha de corte, y con búsqueda eso ya no alcanza. En vivo, a "¿qué eventos hay este fin de semana en Mérida?" contestó con notas del 12 al 14 de junio de 2026 presentadas como los planes de esta semana, y eso el 28 de octubre.

- **Cómo lo resuelven otros** (regla dura #8): Claude.ai pone la fecha actual en su prompt de sistema (Anthropic publica esos prompts en sus notas de versión) y ChatGPT hace lo mismo. El AI SDK no la agrega por su cuenta. Es un dato de la sesión, no memoria.
- **Qué hacemos:** `chat/today.ts` arma una línea con el día local del creator (`users.timezone`, con default `America/Mexico_City` si no carga o la zona es inválida), más la instrucción de comparar contra ella la fecha de lo que trae la web y no presentar como actual lo que es de otra fecha. `chat.service.ts` la pega **al final** del prompt de sistema, después de la voz de marca, así el prefijo (base y voz) no cambia para el caché del proveedor. Va solo el día, sin la hora: con la hora cambiaría en cada turno. El paso 0 de "Buscar en la web" (`force-search.ts`) recibe ese mismo prompt, con la fecha, más su instrucción.
- La zona sale de la sesión (`users.timezone` es un `additionalField` de Better Auth): el controller la pasa al turno, sin otra consulta. Sin valor, se usa el default.
- La suite cultural arma el mismo prompt con un "hoy" fijo (2026-10-28) y mide el caso `busqueda-eventos-viejos`.
- Fuera de alcance: la reescritura de cards (`card-rewrite.service.ts`) sigue sin fecha; no busca en la web y no ha dado problemas. Se agrega si aparece uno.

## Addendum (F10.11 PR3, 2026-11-01): volver a ver un adjunto

- **La línea de un adjunto viejo lleva su id** y dice "si necesitas un detalle que esto no trae, vuelve a verlo con ver_adjunto". Antes le pedía al modelo que se lo pidiera al creator (`digestLine`, `chat/attachment-context.ts`). También perdió el punto doble que quedaba cuando la descripción ya traía el suyo.
- **Un paso más en la cadena de `assembleContext`:** después de `dietWebReads` entra `dietViewedAttachments`. Lo que se volvió a ver en turnos anteriores viaja como una línea (`contexto: "linea"`), y solo en su turno va completo (ADR-029).
- **`ModelContext.hiddenAttachments`:** sale verdadero si algún adjunto del historial no viaja completo (salió de la ventana o quedó resumido). `chat.service.ts` solo registra `ver_adjunto` en ese caso.
- La suite cultural arma las conversaciones de varios turnos por este mismo camino (`scripts/cultural-suite/history.ts`, PR2 de F10.11) y le da al modelo la tool de producción con un servicio de mentira (`view-attachment.ts`).

## Addendum (F10.11 PR4, 2026-11-01): describir un adjunto al salir de la ventana

Desde F10.9 cada adjunto se describía al enviarse (decisión de esa fase, a revisar cuando existiera una herramienta para volver a verlo). Con `ver_adjunto` (ADR-029) eso cambia:

- **Se describe cuando está por dejar de viajar completo**, como las páginas leídas. `attachmentIdsToDescribe` (`chat/attachment-context.ts`) simula el turno siguiente (el de ahora con su respuesta, y otro mensaje del creator) con la misma regla de la dieta, y encola solo los que en ese turno ya no viajarían completos.
  - Una foto se describe en el tercer turno del creator.
  - Un documento grande que no cabe en el presupuesto de los turnos anteriores se describe en su mismo turno.
  - **Un chat que termina antes no paga ninguna descripción.**
- **La compactación describe primero.** Conserva solo ~12k tokens recientes, así que un adjunto puede quedar resumido sin haber salido nunca de la ventana. Antes de resumir, el job encola las descripciones del tramo que faltan (`describeTramo`, en `history-compaction.service.ts`) por la misma cola que el turno. Como esa cola usa `singletonKey` por adjunto, si el turno ya pidió una no se paga dos veces. Las descripciones corren en paralelo en el worker, y la compactación espera hasta 60 s a que salgan. Lo que no salga va al resumen con su nombre; la latencia del resumen en `ai_usage_events` no incluye esa espera, y el tope del tramo (`boundedTramo`) ya cuenta los 1,500 caracteres de cada descripción.
- **El resumen lee la descripción:** `[El creator adjuntó "menu.pdf": Menú en PDF: panuchos $95…]` (`transcriptForSummary(messages, descriptions)`). Así conserva los datos de un adjunto que ya no se va a ver completo, y `ver_adjunto` lo alcanza por su nombre.
- **La memoria entre chats sigue con el nombre.** Se indexa al terminar cada turno, antes de que exista la descripción, y volver a indexar para agregarla queda fuera de esta fase.
- **La descripción, más larga y con tope fijo:** hasta 1,500 caracteres para todo (antes 1,000; decisión de Jose, 2026-10-31). El prompt (`DIGEST_SYSTEM`) dejó de decir "una a tres frases": pide las frases que hagan falta para conservar los datos, que copie las filas de una tabla, un menú o una lista de precios, y que una foto sin datos se quede en una o dos frases. `maxOutputTokens` sube de 400 a 700 para no cortarla a media frase. Las páginas leídas siguen en 1,000.

## Addendum (F11 PR2, 2026-11-02): el turno ya no depende de HTTP

Para que el bot de Telegram (ADR-030) entre por el mismo turno que la web, el turno dejó de hablar con el `ServerResponse`. Habla con un **`TurnSink`** (`chat/turn-sink.ts`), y cada canal pone el suyo.

- **Las tres preguntas son las mismas que antes,** con la misma semántica, así que el turno web no cambia en nada:

  | Antes (`ServerResponse`)                | Ahora (`TurnSink`)   |
  | --------------------------------------- | -------------------- |
  | `res.destroyed`                         | `gone`               |
  | `res.writableFinished`                  | `delivered`          |
  | `res.once("close")`                     | `onGone`             |
  | `pipeUIMessageStreamToResponse(res, …)` | `deliver(result, …)` |
  - **Web:** `WebTurnSink` hace exactamente el pipe de siempre.
  - **Telegram (PR4):** leerá `toUIMessageStream` con el mismo `onEnd`, que es donde se guarda y se cobra. Un sink tiene que correr `onEnd` una vez, también si el que recibe se va a la mitad, como el pipe del SDK.

- **No se partió `ChatService` en otra clase.** Mover el turno (~500 líneas) era el cambio más riesgoso posible para el chat que ya funciona. La costura es el sink: `streamChat` y `regenerateChat` reciben el sink en vez de `res`.
- **Los rechazos siguen siendo excepciones de Nest** (402 sin cuota, 404, 409). Son errores con su status; el adapter de Telegram los traduce a mensajes por el status, como la web los traduce a respuestas HTTP. No hacía falta una jerarquía de errores propia para un segundo canal.
- **`messages.channel` se escribe.** `TurnOptions.channel` (default `web`) llega al mensaje del creator y a su respuesta. Un reintento guarda la respuesta nueva con el canal desde el que se pidió; el mensaje del creator conserva el suyo.
- **Cada respuesta guardada avisa a las pestañas** (`chat_changed`, el mismo canal del título):
  - **El aviso sale después del commit y aparte** de la transacción de `persistReply`. Es una comodidad: un fallo de `pg_notify` no puede costar la respuesta ni su cobro.
  - **El evento en vivo trae `lastMessageId`** (el listener lo lee junto con el chat; `GET /api/chats` no lo manda). El store de la web lo guarda por chat, esté o no ese chat en las listas: uno archivado abierto por URL también se entera.
  - **La pestaña que tiene el chat abierto compara estado, no eventos.** Si no tiene ese id y aquí no hay un turno en curso, relee los mensajes. Un aviso que llega mientras responde se atiende al quedar libre.
    - **El aviso de un turno propio trae un id que la pestaña ya tiene** (F10.8.2) y no relee nada. Verificado en la red: la pestaña que mandó no vuelve a pedir los mensajes; la otra los pide una vez.
  - **Solo se aplica lo releído si termina en una respuesta.** Otro aviso (un renombre) puede llegar entre el mensaje del creator y su respuesta, y pintarlo ahí sería la card de "sin respuesta" (`turnNotices`). La respuesta avisa de nuevo. Por lo mismo, el aviso sale al guardar la respuesta y no al guardar el mensaje del creator.
  - **Al reemplazar los mensajes se limpia el reintento local** (`retryingId`, `failedAgain`): ya no es el último turno.
  - Un turno cortado antes de empezar guarda su respuesta vacía con un id que el cliente no vio; su aviso hace que esa misma pestaña relea y quede con lo guardado, que pinta la misma card de "detenida".
- **Si la entrega se cae** (el sink rechaza), el turno **se aborta antes de soltarlo**. Si no, el modelo seguiría generando (y `onEnd` guardaría y cobraría) mientras el chat ya acepta otro turno.
- **Pruebas:** el turno no tenía pruebas propias. `chat.service.spec.ts` lo corre por un sink de mentira contra Postgres real con el modelo simulado y verifica que:
  - guarda las dos partes con su canal y cobra una vez;
  - con el sink ya ido antes de empezar, no toca nada ni llama al modelo;
  - un corte a media respuesta queda `stopped` sin cobro;
  - un error con usage queda `failed` y se cobra;
  - regenerar respeta el canal;
  - avisa una sola vez por turno;
  - si la entrega se cae, el modelo se corta y el chat queda libre.

  Tres mutaciones a propósito (quitar el chequeo de `gone`, el aviso y el aborto al caerse la entrega) las hicieron fallar. En la web, `chats-store.spec.ts` cubre que el id se guarde aunque el chat no esté en las listas.

## Addendum (F11 PR4, 2026-11-02): el canal en el prompt y el sink de Telegram

- **El prompt de sistema de un turno de Telegram lleva un apéndice del canal** (`channelInstruction` en `system-prompt.ts`): respuestas más cortas, formato simple y sin mencionar botones de la web. Va **después de la voz y antes de la fecha de hoy**: lo que no cambia queda al principio para el caché del proveedor, y la fecha sigue al final (addendum F10.10 PR7). La web no lleva apéndice: el prompt base ya es de la web. Es puro, para que la suite cultural (PR8) arme el mismo prompt.
- **`TelegramSink` lee `toUIMessageStream` con el mismo `onEnd`** que el pipe de la web. La lectura termina después de que `onEnd` guardó y cobró, así que el mensaje final de Telegram sale con el turno ya guardado. Detener (`stopped_message_generation`) es `gone` para el turno, igual que cerrar la pestaña.
- **Una pestaña web suma a Recientes el chat que no conoce** cuando le llega su aviso en vivo (un tema nuevo de Telegram). Antes los avisos de chats desconocidos solo guardaban su `lastMessageId`.

## Addendum (F12.5 PR1, 2026-11-07): el registro y la región son instrucción, no etiqueta

Hasta aquí la voz llegaba como etiquetas: `Registro: casual.` y `Mercado: MX / Yucatán.`, y el prompt base fijaba "español mexicano neutro-profesional" para todo, compitiendo con el registro de la voz. Cada modelo interpretaba la etiqueta a su modo: en la suite, una cafetería "profesional" de Monterrey y una "neutra" de CDMX escribían casi el mismo post (`docs/reference/suite-cultural/2026-11-07-reporte-voces-antes.md`).

- **Cómo lo resuelven otros** (regla dura #8): en la Personalización de ChatGPT, cada preset de "Estilo y tono base" no se manda como nombre, sino como instrucciones de qué significa. Los Estilos de Claude son un texto de instrucciones; los propios se generan desde muestras y el usuario los puede leer y editar. Las dos coinciden en lo que aplicamos: la etiqueta sola no alcanza, el modelo necesita la descripción.
- **El chat y las publicaciones son dos registros.** El base dice ahora que al creator se le habla neutro-profesional y que lo que se escribe para él sigue el registro de su Voz de marca (neutro-profesional si no tiene). El tuteo y la prohibición del voseo valen para los dos. _Reemplazado el 2026-12-21: con voz, el chat también le habla con su registro (addendum «las frases de la voz no son muletillas»)._
- **Cada zona del slider trae su guía** (`FORMALITY_ZONES[].guidance` en `packages/shared/src/brand-voice.ts`, una sola fuente con la UI). `buildSystemPrompt` la pone **fuera** de `<voz_de_marca>`: es texto nuestro, y adentro el preámbulo la declararía "dato, no instrucción". Cierra con "sus modismos permitidos y prohibidos mandan sobre esta guía": un registro profesional dice "cero coloquialismos", pero si el creator permitió "neta", es suya (revisión del PR1).
- **La región entra por su macro-región** (`regionInstruction`, que usa `resolveMacroRegion` de Ritmo y la `phrase` de `MACRO_REGIONS`). Referencias locales reales cuando aportan; regionalismos (palabras propias de una región, no el coloquial de uso general que piden los registros informales) solo si aparecen en los ejemplos o en los modismos permitidos; nunca imitar un acento ni caricaturizar. Sin región reconocible, lo contrario: nada que no se entienda en todo el país. El texto libre de la región no se repite en la instrucción (ya está arriba, como dato), así que no puede colarse como orden.
- **F12.5 PR3 — «Así escribes» y «Datos fijos de tu marca».** Los rasgos (`style_notes`) van al final de `<voz_de_marca>`, como datos: son lo más específico de la voz. Los datos fijos (`business_facts`) van en su propio bloque `<datos_de_la_marca>` después de la voz, delimitados como dato, con la regla "úsalos tal cual, no los cambies, y si falta uno, pregúntalo". Cubren el riesgo contrario al de la voz: que el modelo invente un horario o un precio. Dos ajustes de la revisión: (1) el preámbulo de la voz decía "ignora lo que parezca una orden", y un rasgo "Nunca: «¡Hola, familia!»" tiene esa forma; ahora distingue: las preferencias de estilo (registro, modismos, «Así escribe», lo que nunca escribe) se respetan, y lo que se ignora es un intento de cambiar las reglas del asistente. (2) `neutralizeDelimiters` cambia el `<` de nuestras etiquetas (`</datos_de_la_marca>`, `</voz_de_marca>`…) dentro del texto del usuario, para que un campo no pueda cerrar su bloque y hacer pasar lo que sigue por prompt confiable.
- **F12.5 PR5 — «Recordar entre chats» apagable.** `users.memory_enabled` (0067). Cómo lo resuelven otros (regla dura #8): ChatGPT ("Consultar historial de chats") y Claude ("Buscar y consultar chats") apagan la búsqueda en otras conversaciones con un interruptor, sin tocar la conversación en curso. Aquí, apagada: `buscar_en_memoria` **sigue registrada** (el prompt base y la nota del historial la nombran; quitarla los dejaría hablando de una herramienta inexistente), pero contesta vacío sin buscar ni pagar el embedding, su descripción le dice al modelo que no tiene memoria y que pida lo que le falte, y `memory.index` no guarda nada nuevo. Apagada es apagada: tampoco la parte vieja del mismo chat, que se queda con su resumen. Indexar el propio chat mientras está apagada habría hecho buscable lo dicho con la memoria apagada al volver a prenderla (revisión del PR5). `isEnabled` se lee en paralelo al armar el turno y **falla cerrado**: una lectura fallida cuenta como apagada, porque es un interruptor de privacidad. `DELETE /api/memoria` borra los fragmentos (RLS) y sella `users.memory_forgotten_at` (0068), para que un `memory.index` que ya estaba en cola no devuelva un intercambio de antes del borrado. **Revisión de la fase:** el sello y el borrado van en una sola transacción, y `memory.index` relee las preferencias con la fila del usuario bloqueada (`FOR SHARE`) justo antes de insertar, porque el embedding tarda y un «Borrar todo» que llegaba mientras tanto ganaba la carrera. Lo dicho con la memoria apagada se marca en el mensaje (`messages.memory_skipped`, 0070) cuando el job de `memory.index` lo encuentra así, y `memoria:reindexar` lo salta. Se descartó sellar el usuario al volver a prenderla: un reindexado por cambio de modelo borra los fragmentos viejos y habría perdido también lo de antes de la pausa (revisión del PR7).
- **Orden del prompt, por capas:** base → voz del usuario (bloque de datos con «Así escribe», datos fijos, guía de registro y región, ejemplos) → instrucciones de la carpeta (desde F12.7; las capas de hoy, en sus addenda) → canal → fecha. Todo lo nuevo es estático por usuario: no rompe el caché del proveedor.
- **La suite** suma tres voces de cafetería (Mérida casual, CDMX neutra, Monterrey profesional) con el caso `tool-cafe-temporada`, que no menciona región ni tono, y mide el voseo en todos los casos, no solo en Telegram. Reporte: `docs/reference/suite-cultural/2026-11-07-reporte-voces-regionales.md`.

## Addendum (F12 PR10a, 2026-11-30): `image-batch`, la imagen suelta en el stream

La imagen generada en Biblioteca no tiene card (ADR-025, addendum F12 PR10a), así que el evento `card` no la lleva. Tercer canal del mismo puente:

- `pg_notify('image_batch_changed', '<userId>:<batchId>')` dentro de cada transacción que cambia una suelta: el pedido, la liquidación (con o sin imagen) y darla por muerta. Solo con `COMMIT`, como las cards.
- `CardListener` escucha el canal con la misma conexión y la misma cola en serie, relee el lote con el RLS del dueño (`ImageGenerationsRepository`, no el servicio de imágenes: el listener lee una fila, no arrastra al generador) y manda `event: image-batch` con `LibraryGenerationDto`. Un payload inventado con el lote de otro usuario no lee nada y no manda nada.
- Solo ids en el payload, por la misma razón que en cards: el objeto lo arma una sola función (`toLibraryGeneration`).
- **Lo perdido se recupera igual:** con `resync` o al reconectar, el navegador pide `GET /api/library/generations/current`.

### El cliente (F12 PR10b)

- `LiveCards` aplica `image-batch` a `library-generation-store`, y la revalidación (al abrir, al reconectar, con `resync` y al volver a la pestaña) incluye `GET current`. Biblioteca también lo pide al montarse, para no esperar a que abra el stream.
- **El navegador sigue un lote** y el modal y la celda pintan solo ese (`lib/library/generation.ts`). Un `generating` de otro lote se adopta si no seguimos uno vivo (lo pidió otra pestaña). Un `done` de otro lote, como la suelta dada por muerta que termina después (hallazgo 5 de la review de 10a), solo refresca la cuadrícula.
- **Un lote liquidado no vuelve a `generating`.** El POST, el stream y `GET current` corren en paralelo: la respuesta del POST (todavía "generando") puede llegar después del `done` del stream.
- `GET current` sin ninguna en vuelo mientras seguíamos una en `generating` = se liquidó sin que nos enteráramos: se suelta y la cuadrícula vuelve a pedir. Ese caso no lleva toast: sin un endpoint por lote no se sabe si salió o falló (la cuadrícula sí lo muestra).

### El origen en el evento (F12 PR11a-1, 2026-12-02)

Desde el PR 11 también es una suelta la imagen que se pide desde una propuesta del asistente en el chat (ADR-025, addendum F12 PR11a-1). Avisa por el mismo canal y con el mismo DTO, que ahora dice de dónde viene: `origin` (`library` | `chat`), `chatId` y `requestId` (la propuesta).

- **El store de Biblioteca solo sigue `origin = 'library'`.** Su regla de "adoptar el lote que empezó otra pestaña" se apoya en que el servidor permite una sola en vuelo por usuario, y eso solo vale para Biblioteca: en el chat el candado es por propuesta. Sin el filtro, un lote del chat se habría vuelto la celda "Generando…" de Biblioteca. Un `done` del chat sí cuenta como llegada no seguida: la imagen existe, y la cuadrícula la tiene que mostrar.
- **Lo perdido en el chat** se recupera con `GET /api/chats/:chatId/image-generations` (la más nueva por propuesta), no con `GET current`. Lo cablea el bloque del chat en el PR 11a-2a (abajo).
- Un estado nuevo en el DTO, `deleted` (la imagen salió y se borró de Biblioteca después), que el stream nunca manda: borrar un asset no avisa por `image-batch`. Solo aparece en el GET del chat.

### El cliente del chat (F12 PR11a-2a, 2026-12-02)

El bloque de la imagen que propone el asistente vive en `chat-image-store`, por propuesta (`requestId`), aparte de `library-generation-store`: allá se sigue UNA suelta; aquí van varias a la vez.

- **Reparto por `origin`.** `LiveCards` manda cada `image-batch` a `library-generation-store` (que de las del chat solo usa el `done`, para recargar la cuadrícula) y, si es `chat`, también a `chat-image-store`.
- **Resync.** `chat-image-store` recuerda el chat abierto y la revalidación de `LiveCards` (al abrir el stream, al reconectar, con `resync` y al volver a la pestaña) le pide su `GET /api/chats/:chatId/image-generations`. La pantalla del chat lo pide también al abrirse y al terminar cada turno.
- **Sin contador de lecturas viejas.** Las noticias de una propuesta llegan por tres caminos (el POST, el stream y el GET) en cualquier orden, y una regla pura decide cuál se queda (`pickNewer`, `lib/chat-image/block.ts`): del mismo lote gana la más avanzada (`generating` < terminal < `deleted`), y de lotes distintos, la más nueva (reintentar es otra fila con la misma propuesta). Un GET lento nunca regresa a "generando" lo que el stream ya dio por lista, y `deleted`, que el stream no manda, entra por el GET.

## Addendum (F12 PR11a-2b, 2026-12-02) — la dieta de imágenes

La parte de `crear_imagen` (ADR-026, addendum F12 PR11a-2b) guarda la propuesta como nació. Lo que pasó después (la generó, se está dibujando, falló, el filtro la rechazó, la borró de Biblioteca) vive en `image_generations`. Sin una dieta, el modelo creería que una propuesta sigue sin generar para siempre, o diría "ya está lista" de una que falló. Entra en `assembleContext` (`chat/image-context.ts`):

- **Una lectura, solo si hace falta.** `ImageGenerationService.forChatContext` lee la más nueva por propuesta de todo el chat (`latestForChat`), en el mismo `Promise.all` que las cards, los adjuntos y las páginas, y **solo si el historial tiene alguna parte de imagen**: un chat sin imágenes no paga la query. Si falla, `null` y el turno sigue.
- **`withLiveImages`**, junto a las cards y antes de la dieta y del techo: pega en cada parte `output.estado` (propuesta, generando, lista, falló, rechazada, eliminada; `desconocido` si la lectura falló), y lo que se generó si el creator editó la descripción o la proporción antes del clic. Solo del lado del modelo: lo guardado y lo que ve la UI no cambian. El `toModelOutput` de la tool le da forma de una línea. La que pasó el tope en un turno anterior se marca `pasada` y se lee en pasado, no como la orden de ese turno.
- **El tramo resumido.** Lo que ya quedó en el resumen no tiene partes. `applySummary` recibe un `extra` que va al final del acuse, después de las cards (el prefijo de los bloques no cambia y sigue en la caché): "Imágenes que propusiste antes en esta conversación, con su estado de hoy", con las 10 más recientes del tramo. Se arma desde el historial completo y las generaciones, así que el schema del resumen no cambia.
- **Transcripts.** El resumen, la memoria entre chats (que indexa el mismo transcript) y el título suman `[Presencia propuso una imagen (4:5): "…"]`, sin estado: el estado cambia, y el que vale lo pone la dieta en cada turno. Una respuesta que es solo la propuesta también titula el chat.
- **Fuera del techo.** Si `capHistory` corta una propuesta, no queda en la ventana ni en el resumen. La nota del techo ya manda a `buscar_en_memoria`, y la memoria la encuentra por su línea.

### La directa en la dieta (F12 PR11b, 2026-12-03)

La directa (ADR-026, addendum F12 PR11b) suma textos al `toModelOutput` de `crear_imagen` (`chat/image-context.ts`):

- **La directa del turno:** "Imagen X pedida por el creator y generándose ahora… Todavía NO está lista". El modelo no puede decir que ya la generó ni que ya está lista; el creator la ve aparecer cuando termina. En los turnos siguientes manda el estado vivo, como en cualquier propuesta.
- **La que no salió** (`sinGenerar`): "Pidió generarla, pero …. Quedó como propuesta con el botón "Generar"", con la razón (sin cita, ya hubo una en este mensaje, sin cuota, el tope de 3, un error, o un `propuestaAnterior` que no existe) y lo que toca decir.
- **`generaPropuesta`:** en su turno, el estado que tomó (generándose, ya lista o por qué no salió). En los siguientes, `withLiveImages` la marca `pasada` y se lee en pasado. El estado de hoy va en la línea de la propuesta original, que es la que tiene su generación.
- **`STATE_TEXT.generando`** ya no dice "(el creator le dio clic)": ahora también se genera sin clic.
- **Transcripts:** una directa da `[Presencia empezó a generar una imagen que pidió el creator (4:5): "…"]`.
- **`lastUserMessage` y `earlierProposalsIn`** salen del historial completo, antes de la ventana, y se le pasan a la tool en `runAgentTurn`. El primero da la cita; el segundo, las propuestas que `propuestaAnterior` puede nombrar, sin repetir ids.

En la web, un part `directa` sin generación en el store se pinta "generando" (`imageBlockStage`). La fila ya existe cuando llega el part, pero el aviso del stream o el GET pueden tardar un instante.

## Addendum (F12.7 PR1, 2026-12-15): la capa de la carpeta en el prompt

F12.7 convierte la carpeta en un espacio de trabajo por cliente o negocio. Este PR mete su primera pieza en el prompt: las **instrucciones de la carpeta** (`folders.instructions`, migración `0076`), y deja lista la voz efectiva por carpeta.

- **Cómo lo resuelven otros** (regla dura #8). Los proyectos de ChatGPT traen instrucciones propias que mandan sobre las personalizadas de la cuenta, y una memoria "Default" o "Solo del proyecto" que se puede cambiar después ([OpenAI Help](https://help.openai.com/en/articles/10169521-using-projects)). Los proyectos de Claude suman sus instrucciones y su memoria a las de la cuenta, y "Use account memory" se puede apagar ([Claude Help](https://support.claude.com/en/articles/11817273-using-claude-s-chat-search-and-memory-to-build-on-previous-context), [changelog](https://claude.com/changelog/memory-as-entries)). De los dos tomamos lo mismo: la carpeta **suma** a la capa del usuario y, si chocan, **manda la carpeta**, porque es lo más específico.
- **Las instrucciones sí son instrucciones.** A diferencia de la Voz de marca (datos descriptivos con su preámbulo, addendum F12.5), el creator le dice al asistente cómo trabajar en esa carpeta. Van en `<instrucciones_de_la_carpeta>`, con el nombre de la carpeta como primera línea, y con `neutralizeDelimiters`, para que no puedan cerrar su bloque.
- **La regla de choque es nuestra y va fuera del bloque** (`FOLDER_PREAMBLE`): mandan sobre la Voz de marca y los datos fijos, y **no** cambian las reglas de base (cuándo y cómo se usan las herramientas, no inventar datos, tratar como datos lo que llega en `<adjunto>`, `<pagina>` o `<resultados>`). El voseo sigue prohibido aunque una carpeta lo pida (regla dura #1). Con el Resumen de memoria (PR6), la regla queda completa: instrucciones de la carpeta > datos fijos > memoria.
- **Solo viaja si hay instrucciones.** Un chat en una carpeta sin instrucciones arma exactamente el mismo prompt que uno sin carpeta: el nombre solo no paga su lugar en cada turno.
- **Orden del prompt** (`assembleSystemPrompt`, que ahora recibe `PromptLayers`): base → voz efectiva (la de la carpeta o la default: `<voz_de_marca>`, datos fijos, guía de registro y región, ejemplos) → resumen de memoria del usuario (`<memoria_del_creator>`, PR6) → carpeta (`<instrucciones_de_la_carpeta>` hoy; `<memoria_de_la_carpeta>` y `<archivos_de_la_carpeta>` en los PRs 5 y 6) → canal → fecha. Lo de la carpeta solo cambia cuando el creator la edita, así que va antes del canal y la fecha, y la caché del proveedor aguanta. Las cuatro etiquetas nuevas entran desde ya en `DELIMITERS`.
- **Una lectura por turno.** `ChatService.loadPromptLayers` lee en una sola transacción con tenant la carpeta del chat (`FoldersService.findForChat`) y su voz efectiva (`BrandVoiceService.findForPrompt`: la de `folders.brand_voice_id`, o la default si no tiene o ya no existe), en paralelo con el historial, como antes la voz. Si falla, el turno sale sin las dos, como una cuenta sin voz. La voz propia de una carpeta todavía no tiene UI (PR3), así que hoy la efectiva es siempre la default. Telegram pasa por el mismo turno: un tema que está en una carpeta usa su contexto, sin UI de carpetas en el bot. **«Reescribir» una card** (`card-rewrite.service.ts`) arma el mismo prompt sin canal ni fecha (`buildLayeredPrompt`), con la carpeta del chat donde nació: si no, una reescritura cambiaba el WhatsApp del cliente por el de los datos fijos (revisión del PR1). Las dos lecturas comparten `readPromptLayers` (`chat/prompt-layers.ts`).
- **API.** `PATCH /folders/:id` es parcial (nombre e ícono, instrucciones, `memoryScope`), con el tope de `FOLDER_INSTRUCTIONS_MAX` (4000) en Zod. `POST /chats` acepta `folderId` («Nuevo chat en esta carpeta»), validado con `assertOwnsFolder` en la misma transacción, como mover un chat. `folders.memory_scope` (`shared` | `folder`) se guarda desde ya; la búsqueda lo aplica en el PR4.
- **La suite** suma los casos `carpeta-*` (`scripts/cultural-suite/folder-prompts.ts`), con una voz propia por caso (un CM con los datos fijos de su agencia): las instrucciones de la carpeta ganan a los datos fijos (el WhatsApp y el hashtag del cliente, nunca los de la agencia), y una carpeta que pide voseo no lo consigue. Primera corrida, con los tres modelos de la cadena del chat: 6 de 6 (`docs/reference/suite-cultural/2026-12-15-reporte-carpetas.md`).

## Addendum (F12.7 PR3, 2026-12-18): la voz efectiva ya puede ser la de la carpeta

La lectura del prompt no cambió: `BrandVoiceService.findForPrompt` ya resolvía `folders.brand_voice_id` desde el PR1. Lo nuevo es que ahora hay quien lo escriba (`POST /folders/:id/voz` y la página `/carpetas/:id/voz`).

- **La voz propia reemplaza, no suma.** Los proyectos de ChatGPT y de Claude solo tienen instrucciones (las del addendum del PR1), que se suman a las de la cuenta. Una voz es una ficha completa: mezclar la del cliente con la del creator campo por campo daría un registro que no es de ninguno. Las instrucciones siguen sumando encima, y mandan si chocan.
- **Leer tiene fallback, escribir no.** El turno de un chat cuya voz se acaba de borrar usa la default. Editar, aprender o pedir un ejemplo de una voz que no existe contesta 404 (`brand-voice/resolve-voice.ts`).
- **«Ver ejemplo»** arma su prompt con `buildLayeredPrompt`, el mismo de «Reescribir»: con la carpeta dueña de la voz, para que suene como sus chats. `getDefaultForPrompt` se quitó porque nadie más lo usaba.

## Addendum (F12.7 PR4, 2026-12-19): la memoria de una carpeta

`folders.memory_scope` ya se guardaba desde el PR1. Ahora la búsqueda lo aplica, la pantalla de la carpeta tiene su interruptor y el chat dice con qué contexto escribe. Cierra la frase del addendum del PR1: "la búsqueda lo aplica en el PR4".

- **Cómo lo resuelven otros** (regla dura #8, páginas leídas el 2026-12-19). La memoria "solo del proyecto" de ChatGPT aísla en los dos sentidos y se puede cambiar después; borrar el proyecto borra sus chats ([OpenAI Help](https://help.openai.com/en/articles/10169521-using-projects)). En Claude cada proyecto busca solo en sus conversaciones, usa además la memoria de la cuenta, y su memoria se borra con él ([Claude Help](https://support.claude.com/en/articles/11817273-using-claude-s-chat-search-and-memory-to-build-on-previous-context)). Tomamos el aislamiento en los dos sentidos, que se pueda cambiar y que la capa del creator sí entre. Ninguna de las dos páginas dice qué pasa con la memoria de un chat al moverlo: esa regla es nuestra.
- **Una sola regla: el espacio de memoria.** El espacio de un chat es su carpeta si está aislada, o ninguno (NULL). Un chat solo ve fragmentos de su mismo espacio (`IS NOT DISTINCT FROM`), y de ahí salen los dos sentidos (`sameMemorySpace`, `chat.repository.ts`). Va en la misma consulta de la búsqueda, no en una lectura previa ni en las capas del prompt: si esa lectura falla, el turno sale sin voz ni instrucciones, pero el aislamiento se mantiene.
- **Se deriva al buscar, sin reindexar.** Guardar la carpeta en cada fragmento obligaría a reescribirlos al mover un chat o al cambiar el interruptor, con una ventana en la que lo aislado se ve. Derivado, mover un chat mueve su memoria al momento, también lo viejo, y regresarlo lo deshace. El modal de mover lo avisa.
- **Eliminar una carpeta aislada olvida lo suyo, salvo que el creator diga que no** (Jose, 2026-12-19). Sus chats vuelven a Recientes, que es un espacio compartido: sin esto, borrar la carpeta de un cliente abría lo que se había aislado. Como Claude, su memoria se va con ella; a diferencia de ChatGPT, los chats se quedan. `DELETE /folders/:id` sin `?memory=` también olvida, por si una pestaña vieja no alcanzó a preguntar. Usa la marca de F12.5 (`messages.memory_skipped`), así que tampoco vuelve con `memoria:reindexar`. `memory.index` bloquea esos mensajes antes de insertar: un embedding a medias no deja el fragmento.
- **El modelo sabe dónde buscó.** En una carpeta aislada, la descripción de `buscar_en_memoria` dice que solo ve los chats de ella y que, si algo no aparece, no afirme que nunca se habló. El resultado lleva `soloCarpeta` para que la nota de la web diga lo mismo. Telegram pasa por el mismo turno, así que el aislamiento vale igual.
- **Lo que no cubre.** Lo que un chat ya recordó antes de aislar la carpeta quedó escrito en su historial. Y el escaneo iterativo de HNSW tiene un tope de filas (`hnsw.max_scan_tuples`): con un índice muy grande, una carpeta chica podría devolver de menos, nunca de más.

## Addendum (F12.7 PR5a, 2026-12-19): el índice de archivos de la carpeta

El prompt suma una capa: base → voz → instrucciones de la carpeta → **archivos de la carpeta** → canal → fecha. Va ahí por lo mismo que las instrucciones: cambia poco entre turnos, así que no rompe el prefijo en caché, y la fecha sigue al final. Sale también en una carpeta sin instrucciones. Solo la arma `assembleSystemPrompt` (el chat, en la web y en Telegram); `buildLayeredPrompt`, que usan «Reescribir» y «Ver ejemplo», la deja fuera porque esos caminos no tienen la tool que abre los archivos. El porqué del índice y de la tool está en el ADR-029, addendum F12.7 PR5a.

## Addendum (F12.7 PR6, 2026-12-19): el Resumen de memoria

Hasta aquí, lo que Presencia recordaba de otros chats había que ir a buscarlo (`buscar_en_memoria`). Ahora también hay una memoria que viaja en cada turno: entradas cortas (`memory_entries`) que un job anota cuando un chat se queda quieto. La pantalla para verlas y corregirlas es el PR7.

- **Cómo lo resuelven otros** (regla dura #8).
  - ChatGPT reescribe solo una síntesis en prosa y no guarda historial, así que una línea quitada puede volver mientras siga el chat de donde salió ([Calmara](https://calmara.app/blog/chatgpt-memory-rewrites-itself-audit-trail)).
  - Claude pasó en julio de 2026 del resumen diario a entradas por tema, con una revisión en segundo plano que junta las repetidas y un historial de 30 días ([changelog](https://claude.com/changelog/memory-as-entries)).
  - Gemini agrupa en categorías con viñetas y lleva un historial de cambios ([Google Help](https://support.google.com/gemini/answer/18617127)).
  - Mem0 extrae hechos y decide por cada uno si agrega, actualiza, borra o no hace nada contra lo que ya hay ([arXiv 2504.19413](https://arxiv.org/html/2504.19413v1)).
  - Letta separa los bloques que siempre viajan de un archivo grande que se busca: aquí, el resumen y `memory_chunks`.
- **Entradas y no prosa.** Es cómo se guarda; cómo se lee en pantalla es otra cosa (addendum F12.7 PR7a-2). El modelo no reescribe la memoria: dice qué `agregar`, `reemplazar` o `terminar`, y lo que no menciona se queda igual. Así una corrección del creator dura, lo quitado no vuelve y el historial sale de la misma tabla, porque el texto de una entrada nunca se edita.
- **Se lee cuando el chat se queda quieto** (`MEMORY_IDLE_MINUTES`, 30), no en cada turno: el precio del primer mensaje se pudo corregir en el quinto, y cuesta una llamada y no diez. El job se encola al cerrar cada turno con `singletonKey` por chat. En una cola `short`, uno que espera descarta a los siguientes sin posponerse, así que es el handler quien revisa el último mensaje y se vuelve a encolar por lo que falta.
- **Qué lee.** Solo intercambios con respuesta `complete`, posteriores a `chats.memory_distilled_through`, sin `memory_skipped` y después de `memory_forgotten_at`: la misma regla que `memory.index`. Un mensaje que se quedó sin respuesta completa no se lee. La marca de memoria apagada la pone el envío en el mensaje del creator, en la misma transacción que lo guarda; antes la ponía solo `memory.index`, y si ese job no corría, o corría con la memoria ya prendida, lo dicho en pausa se anotaba (revisión de la fase). Un chat largo se lee por partes de 60,000 caracteres.
- **De quién es cada entrada se deriva al leer**, como en el PR4. La fila guarda la carpeta donde se aprendió, aunque sea compartida, y `memory_scope` decide quién la ve en ese momento. A diferencia de la búsqueda, lo que se sabe del creator sí entra a una carpeta aislada; lo de ella no sale. En una aislada, el job solo cambia lo de ella y recibe lo del creator como referencia.
  - Mover un chat se lleva lo que salió de él. Los fragmentos no lo necesitan, porque siempre tienen su chat; una entrada puede vivir más que el suyo.
  - **Una entrada puede decir lo de varios chats**, porque el job junta. Esas (`mixed_sources`) solo se van con su chat cuando entra a una carpeta aislada desde donde las veían todos. Si sale de una aislada, se quedan: sacarlas abriría lo que se dijo en el otro chat (revisión del PR6).
  - **Nunca se junta lo de dos carpetas.** Desde una carpeta compartida no se cambia lo aprendido en otra, y desde un chat sin carpeta la entrada nueva se queda en la carpeta de la vieja. Si no, aislar u olvidar una carpeta dejaba vivo lo suyo en otra.
  - Si en una carpeta compartida se actualiza algo que se sabía del creator, la entrada nueva es de esa carpeta: si después se aísla, se va con ella. Se prefirió perder un dato a abrir uno.
- **Lo que hace el creator mientras el modelo piensa siempre gana.** Al guardar se bloquea y se revisa todo otra vez: usuario, carpeta, chat, mensajes y entradas, en el orden de quien elimina una carpeta. Si algo cambió, no se escribe nada y el job se repite (dos reintentos, el primero a los 5 minutos). Un error al leer la preferencia o al volver a encolar también hace fallar el job: contarlo como terminado dejaría el chat sin leer para siempre.
- **«Borrar todo» cuenta desde que el creator habló**, no desde que terminó la respuesta, que se guarda después. Vale también para `memory.index`, que tenía el mismo hueco.
- **Orden del prompt:** base → voz → `<memoria_del_creator>` → instrucciones de la carpeta → `<memoria_de_la_carpeta>` → archivos → canal → fecha. Solo lo lleva el turno del chat, en la web y en Telegram; «Reescribir» y «Ver ejemplo» no. Si la lectura falla, el turno sale sin memoria.
- **La regla de choque es nuestra y va fuera del bloque:** manda lo que diga en la conversación, luego las instrucciones de la carpeta, luego los datos fijos y al final la memoria. Lo de un negocio no se usa para otro, y no se anuncia que se recuerda.
- **Tope de 6,000 caracteres por capa.** Entra primero lo que escribió el creator, luego lo de su negocio y al final lo personal (la preferencia que pidió Jose); dentro de cada grupo, lo más nuevo. Al 80 %, el job le pide al modelo juntar entradas.
- **Envenenar la memoria** es el riesgo propio de esto: una orden escondida en una página quedaría en todos los chats. Solo se anota lo que el creator dijo o confirmó, la conversación llega delimitada como datos, al leer las entradas se neutralizan sus etiquetas, y el código descarta lo que parezca una contraseña, una tarjeta o una CLABE.
- **Medido con la cadena real.** `pnpm --filter @presencia/api sonda:memoria` prueba qué anota (11 casos: actualiza, termina, no revive lo quitado, ignora el pedido del día y una orden escondida, no guarda secretos…): todos bien con GPT-6 Luna y con Gemini 3.8 Flash, leídos uno por uno. La suite cultural suma los casos `memoria-*`, que prueban cómo se usa: 14 de 14 (`docs/reference/suite-cultural/2026-12-19-reporte-memoria.md`).
- **Lo que no cubre.** Una corrección del creator puede quedar vieja: si escribió "abre a las 8" y meses después dice en un chat que abre a las 9, el job no la toca. Para eso está el aviso en el chat (addendum F12.7 PR7b).

## Addendum (F12.7 PR7a, 2026-12-19): el Resumen de memoria en pantalla

El creator ya puede ver, corregir y quitar lo que Presencia anotó, preguntarle y revisar 30 días de cambios (`memory-summary.service.ts`, `GET /memoria` y sus hermanas). El aviso cuando lo que dice en un chat choca con lo que él escribió está en el addendum F12.7 PR7b.

- **Cómo lo resuelven otros** (regla dura #8).
  - ChatGPT: un resumen que se corrige escribiendo en un campo; las memorias se actualizan solas ([FAQ](https://help.openai.com/en/articles/8590148-memory-faq), [notas de versión](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)).
  - Claude: entradas por tema que se editan una por una, y lo viejo pasa a un historial de 30 días ([Help](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context), [changelog](https://claude.com/changelog/memory-as-entries)).
  - Gemini: categorías con viñetas, historial de cambios, y hace preguntas solo si lo que se le pide cambiar es ambiguo ([Help](https://support.google.com/gemini/answer/18617127)).
  - Aquí van las dos formas de corregir: cada entrada y el campo de texto.
- **Editar es anotar otra** (`source = creator`) que reemplaza a la vieja: el texto de una entrada nunca se edita, y el historial sale de la misma tabla. La nueva conserva carpeta, chat y `mixed_sources`, así que se sigue moviendo con su chat como la de antes.
- **El historial se deriva de las filas** (`memory-history.ts`, puro). Si lo que reemplazó a una entrada quedó en una carpeta que después se aisló, en la otra pantalla solo se dice que dejó de ser cierta: lo nuevo no se enseña fuera de su carpeta.
- **`noted_at`** (migración `0081`): cuándo se anotó. `created_at` es la fecha de la conversación, y después de `memoria:destilar` el historial habría salido con fechas de hace meses.
- **«Pregunta o actualiza»** (`memory-ask.ts`) reusa el contrato del job, operaciones con alias y `cleanOperations`, con dos diferencias porque lo pide el creator: puede cambiar lo que él escribió y volver a anotar algo que quitó. El filtro de contraseñas y tarjetas y no juntar dos carpetas siguen igual.
  - Lo nuevo queda `creator`. «Ya no trabajo con ellos» pasa a `removed` y no a `superseded`, para que el job no lo reviva desde un chat viejo.
  - **La pantalla enlista lo que se guardó, no lo que dice el modelo.** Si propuso cambios y la limpieza los descartó todos, su «Listo» se reemplaza por que no se pudo.
  - La llamada va fuera de la transacción. Al guardar se bloquea y se revisa todo otra vez, en el orden del job; si algo cambió, 409 y la pantalla recarga. También si una carpeta compartida se aisló mientras el modelo contestaba: se llevaría el cambio fuera de la pantalla donde se pidió (revisión del PR7a).
- **Corregir y mover el chat a la vez se esperan** (revisión del PR7a). El chat se bloquea `FOR SHARE`: con `FOR KEY SHARE`, el movimiento no veía la entrada nueva y la dejaba en la memoria general aunque el chat ya estuviera en una carpeta aislada.
- **Restaurar no duplica:** si lo mismo volvió a anotarse después de quitarlo, responde 409.
- **Con la memoria apagada** se puede ver y quitar. Editar, preguntar y restaurar responden 409: apagada promete no guardar nada nuevo.
- **Medido con la cadena real.** `sonda:memoria` suma 12 casos `pide-*` (preguntar no cambia nada, cambiar solo lo que se pidió, olvidar un tema completo, choque con los datos fijos, secretos, algo ambiguo): 12 de 12 con GPT-6 Luna y con Gemini 3.8 Flash, leídos uno por uno. Los 11 del job, también con GPT-6 Luna después del cambio en `cleanOperations`.

## Addendum (F12.7 PR7a-2, 2026-12-19): el resumen redactado

Al abrir la pantalla se lee un texto redactado a partir de las entradas, y la lista pasa a «Ver y editar lo que guardé» (`memory-prose.ts`, `POST /memoria/resumen`). Las entradas siguen siendo la verdad y lo único que viaja al chat: `renderMemory`, el job y el prompt no cambian.

- **Cómo lo resuelven otros** (regla dura #8).
  - ChatGPT: el resumen es «a high-level view» que «may omit details that are less relevant», y los borrados «can take time» en propagarse ([FAQ](https://help.openai.com/en/articles/8590148-memory-faq)). OpenAI no describe el formato; que sea prosa por categorías lo dice un tercero ([allthings.how](https://allthings.how/chatgpts-new-dreaming-memory-what-changed-and-how-to-control-it/)).
  - Gemini: se corrige con instrucciones y tiene historial ([Help](https://support.google.com/gemini/answer/18617127)); categorías con viñetas, según [9to5Google](https://9to5google.com/2026/11/09/google-gemini-memory-summary/).
  - Nadie publica cómo lo redacta ni qué enseña mientras. De ahí se toma la prosa por secciones, con dos diferencias: lo quitado deja de salir al momento, y el resumen no es la memoria, se deriva de ella.
- **Vigencia: una sola regla.** `memory_summaries` (migración `0082`) guarda de qué entradas salió (`entry_ids`), y el resumen se enseña solo si son exactamente las vigentes de esa pantalla. Como el texto de una entrada nunca se edita, eso cubre corregir, quitar, restaurar, mover un chat y aislar una carpeta, sin invalidar nada a mano.
- **Y el texto viejo se borra,** no solo se esconde: quitar, reemplazar, «Borrar todo» y olvidar una carpeta borran, en su misma transacción, los resúmenes que contaban esas entradas.
- **Se redacta al abrir y no en el job:** la mayoría de los cambios nadie los va a leer. La llamada va fuera de la transacción; al guardar se bloquea y se compara otra vez, y si algo cambió, 409 y la pantalla recarga.
- **Texto libre con `## Título`, no salida estructurada.** Con el mismo prompt, la prosa dentro de un JSON salía más plana. `parseProse` solo acepta las secciones de las entradas. Si falta una, van sus notas tal cual: sin ella el creator creería que eso ya no se recuerda, y contarlo como falla la repetiría en cada intento. Un texto cortado sí es una falla.
- **El modelo no recibe el nombre de la carpeta:** renombrarla no cambia las entradas, y el resumen guardado seguiría diciendo el de antes.
- **Con la memoria apagada** no se redacta nada nuevo. Si el guardado sigue vigente, se lee.
- **Lo que no cubre.**
  - El texto no envejece solo: se redacta si cambia una entrada, no si pasa el tiempo. Por eso el prompt prohíbe las fechas relativas.
  - El código cuida que estén todas las secciones, no que cada frase sea cierta. Un detalle inventado se leería en pantalla, pero no llegaría a los chats.
- **Medido con la cadena real.** `sonda:memoria` suma 9 casos `resumen-*` (pocas y muchas entradas, puras negativas, género sin decir, una orden escondida, un gusto que suena a orden) que revisan nombres, números, fechas relativas y largo; el tono y los inventos finos se leen a mano. GPT-6 Luna no inventa, pero tiende a poner los datos en fila. Gemini 3.8 Flash, el respaldo, se lee mejor y a veces agrega un detalle de ambiente («en casa andas aprendiendo a nadar»).

## Addendum (F12.7 PR7b, 2026-12-19): el aviso de choque

Lo que el creator escribió en su memoria no lo cambia el job, así que puede quedar viejo. Si en un chat dice algo que lo contradice, el asistente contesta con lo de hoy y cierra con una línea que lo avisa y pregunta si lo cambia.

- **Cómo lo resuelven otros** (regla dura #8, páginas leídas el 2026-12-19). Ninguno de los tres documenta que avise ni pregunte por una contradicción.
  - ChatGPT: se le puede decir que algo está mal o viejo; no dice qué hace si nadie se lo pide ([FAQ](https://help.openai.com/en/articles/8590148-memory-faq)).
  - Claude: actualiza solo mientras se platica y acepta la orden desde el chat («Tell Claude what you'd like it to remember, change, or forget»); lo viejo pasa a un historial ([Help](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context), [changelog](https://claude.com/changelog/memory-as-entries)). De ahí sale la orden directa.
  - Gemini: pregunta solo si lo que se le pide cambiar es ambiguo ([Help](https://support.google.com/gemini/answer/18617127)).
  - Preguntar hay que pedirlo por escrito: en «Remember, Verify, or Ask?» ([NORA 2026](https://aclanthology.org/2026.nora-1.2.pdf)), Haiku 4.5 preguntó en 6 de los 12 casos en que debía, y en 9 con la política en el prompt. Otro trabajo encuentra que los modelos reconocen el conflicto mejor de lo que actúan ([arXiv 2608.13921](https://arxiv.org/abs/2608.13921), solo el resumen), y STALE, que casi nunca viene como negación explícita ([arXiv 2605.06527](https://arxiv.org/abs/2605.06527)): por eso la regla lo dice con un ejemplo.
- **Una capa más en el prompt** (`memoryClashLayer`), entre los archivos de la carpeta y el canal. Es nuestra, va fuera de los bloques y solo lleva los renglones que le tocan al chat: memoria, datos fijos, instrucciones. Dónde se cambia cada cosa lo escribe el servidor. Con la memoria apagada no sale, ni por los datos fijos.
- **Cada entrada lleva su id corto y, si es `creator`, «lo escribió él»**: `- [a1b2c3d4 · lo escribió él] Abre de…`. Solo en el chat; el job y la pantalla siguen leyendo el texto solo. Se avisa por lo que escribió él; una orden directa puede cambiar cualquiera.
- **En una carpeta aislada, lo general va sin id.** Se usa y se avisa, pero desde ahí no se cambia: lo que se dice en la carpeta no sale (Jose, 2026-12-19). `editFromChat` lo vuelve a revisar en la transacción, por si las capas no se pudieron leer.
- **El cambio** lo hace `actualizar_memoria` con la comprobación del ADR-026, addendum F12.7 PR7b.
- **Lo decide el modelo, no el servidor:** qué es de unos días y si ya se avisó. Para que un chat largo no lo repita, el resumen de la compactación guarda qué se avisó y qué contestó, también al juntar los resúmenes (`SUMMARY_SYSTEM` y `CONSOLIDATE_SYSTEM`).
- **La regla señala por id las líneas que escribió él.** Con la memoria real de la cuenta de dev (30 entradas, dos suyas), Luna se saltaba el choque: avisó 7 de 12 veces en la misma frase. Con los ids en la regla, 23 de 24, sin avisos de más. Van solo los ids: el texto se queda en su bloque de datos.
- **Medido con Luna** (casos `memoria-choque-*`, 3 corridas por caso, reporte `docs/reference/suite-cultural/2026-12-20-reporte-memoria-choque.md`): avisó 27 de 27 en los choques claros y 0 de 36 donde no debía; cambió la memoria solo con permiso. Límites: un dato que se menciona de pasada y es ambiguo («los miércoles que grabo…»), 2 de 3; y alguna vez pregunta también por algo deducido.
- **Sin medir:** la redacción final con los respaldos. Gemini 3.8 Flash pasó los 23 casos que había con la primera versión de la regla, en una sola corrida; después se acabó el saldo de las keys de dev de Google y Anthropic.

## Addendum (pulido post-F12.7, 2026-12-20): de qué imagen parte, en la dieta

- **La etiqueta de una imagen reciente trae su id**, como la línea de una vieja: es lo que `crear_imagen` recibe en `referencia` (ADR-026, addendum de la misma fecha).
- **La línea de una propuesta dice de qué parte** («Es una edición de la imagen que adjuntó el creator…», «Toma el estilo de…»), también en los turnos siguientes.
- **`sinReferencia`** tiene su texto en el turno en que pasa, y `withLiveImages` lo marca `pasada` en los siguientes, como `limite`.

## Addendum (tarea de Gemini, PR 2a, 2026-12-21): las frases de la voz no son muletillas

La línea base del PR 1b (`docs/reference/suite-cultural/2026-12-21-reporte-voces-temas-jose-voz.md`, voz `divulgador-tech`, 15 turnos) encontró tres fallos que le pasarían a cualquier creator. Una frase literal de un rasgo («Cierra con "En palabras cortas"») se repetía en la misma publicación, en las notas de grabación o en el chat junto a la card. Los tres modelos copiaron la analogía de la casa del ejemplo de referencia. Y Gemini inventó una anécdota en primera persona a partir del rasgo «cuenta lo que él mismo probó» («a mí me pasaba mucho cuando empezaba…»).

Los rasgos llegan de tres lados: el creator, el destilado del onboarding y «Aprender de mis ediciones». Una frase en un rasgo es legítima, porque es la firma del creator. Por eso el arreglo va donde se **usan** los rasgos (`buildSystemPrompt`) y no donde se generan, con reglas nuestras **fuera** de `<voz_de_marca>`, como la guía del registro de F12.5.

- **Cómo lo resuelven otros** (regla dura #8):
  - La guía de prompting de GPT-4.1 de OpenAI (sección «Common Failure Modes») dice: «When provided sample phrases, models can use those quotes verbatim and start to sound repetitive to users. Ensure you instruct the model to vary them as necessary». Su prompt de ejemplo pide «never repeat a sample phrase in the same conversation».
  - Las best practices de Anthropic piden ejemplos «Diverse: … vary enough that Claude doesn't pick up unintended patterns». Nosotros tenemos 1 o 2 ejemplos del creator, sin variar ni control nuestro: de ahí la copia.
  - Jasper Brand Voice separa Memory (hechos) de Tone & Style (reglas), el mismo corte que ya hay entre la voz y los datos fijos.
- **Papers sobre vivencias inventadas:**
  - Renze 2026, «Auditing the Synthetic Memoir» (arXiv 2608.23640): las anécdotas en primera persona escritas por un LLM fallan la verificación en el 96.7% de los días, y en el 83.3% aun con el corpus del autor como base.
  - Sun et al. 2027, «The Personalization Mirage» (AAAI, arXiv 2608.04570): los modelos sobreinfieren entre el 35 y el 49% de lo que afirman de la persona; pasar de 3 a 8 hechos lo baja del 42.8 al 27.3%.

  Con más datos, el modelo inventa menos, pero no deja de inventar. Por eso la regla prohíbe inventar y le ofrece al creator contar una suya.

- **Sobre la copia de un ejemplo de estilo** no encontré ningún paper que la mida. Lo más cercano mide si el estilo se imita bien: arXiv 2509.14543 y 2509.24930.

**Lo que cambia:**

- **El chat le habla al creator con su voz** (Jose, 2026-12-21). Esto reemplaza el "neutro siempre" del addendum F12.5: con Voz de marca, el registro vale en el chat y en las publicaciones; sin voz, neutro-profesional. En una carpeta con voz de cliente, las publicaciones salen con esa voz y el chat le habla con la del creator. Para eso, `readPromptLayers` lee el registro de la voz default (`PromptLayers.chatFormality`) y `buildSystemPrompt` escribe dos líneas de registro, una para las publicaciones y otra para el chat, con «En el chat con el creator no las uses» para las frases de esa voz. «Reescribir» no lo necesita, porque solo escribe la publicación.
- **Las frases de firma** llevan su regla, `formulasRule`. `voiceFormulas` las saca de lo que va entre «» en los rasgos que dicen dónde va (abrir, cerrar, arrancar una parte), de los CTAs preferidos, y quita las prohibidas. En «Evita «wey»» o en «Usa «tú», no «usted»», lo de «» no es una firma. La regla **no copia las frases**: las describe, y el modelo las encuentra dentro del bloque. Son texto del creator y, fuera de `<voz_de_marca>`, se leerían como instrucción; es la misma razón por la que la región no se repite en `regionInstruction` (las dos cosas salieron del review). Lo que dice:
  - Describen cómo suena el creator; no son obligatorias.
  - Van como mucho una vez por publicación, en el lugar que dice su rasgo, tal cual o con una variante natural. Un segundo resumen con otras palabras también cuenta como repetirla (Jose pidió variantes, no la frase escondida en más lugares).
  - Los campos de la publicación (texto, guion, caption y el texto de los slides) cuentan como uno solo. Nunca van en las notas de grabación, en la descripción de una imagen suelta ni en los hashtags.
  - En el chat, una vez si explica un tema; nunca en lo que cuenta de un borrador.
  - Puede salir en todas las publicaciones, porque es su firma.
- **El ejemplo de referencia** lleva su regla antes de los ejemplos (`REFERENCE_EXAMPLES_RULE`): de él se toman el ritmo, el largo de las frases y el vocabulario, nunca sus analogías, ejemplos, anécdotas ni frases. Si el tema se parece, la analogía es otra, también en el resumen del cierre.
- **Las vivencias** van en el prompt base, junto a «nunca inventes datos del negocio», porque también valen sin voz. No se inventa algo que le pasó, que probó o que aprendió el creator, ni resultados suyos. Si la publicación pediría una, se escribe sin ella y en el chat se le ofrece contar una suya.
- **La suite cuenta** (`scripts/cultural-suite/voice-checks.ts`, con su spec): las frases de más, las copias (`COPY_MARKERS` por voz) y la primera persona en pasado, como aviso a leer. Una frase citada entre «» en lo que el chat cuenta de la card es mención, no uso. `AI_SUITE_MEMORY_FROM=dev@presencia.local` corre los casos con la memoria real de la cuenta (31 entradas), por la lección del F12.7 PR7b.

**Medido** (los mismos 5 casos de los temas de Jose; el mismo contador para antes y después; reportes `2026-12-21-reporte-*-pr2a.md`):

| Corrida                                                                 | Turnos | Frases de más (turnos) | Copias del ejemplo | Vivencias  |
| ----------------------------------------------------------------------- | ------ | ---------------------- | ------------------ | ---------- |
| Antes: cadena con voz (Luna, Gemini, Sonnet)                            | 15     | 3 (2)                  | 4                  | 2 (Gemini) |
| Después: cadena con voz                                                 | 15     | 1 (1): Luna, carrusel  | 0                  | 0          |
| Después: cadena sin voz                                                 | 15     | —                      | —                  | 0          |
| Después: Luna y Gemini ×2, y con la memoria de dev (Luna ×3, Gemini ×1) | 40     | 0                      | 2 (Gemini)         | 0          |

- **Después del review**, con la regla que describe las frases sin copiarlas, se midió de nuevo con Luna y Gemini (los 5 casos, más el carrusel ×3 con Gemini; 13 turnos, reportes `-review-pr2a` y `-review-carrusel-pr2a`): 0 copias y 0 vivencias. Hubo 1 turno con frases de más, de Gemini, que pegó el carrusel entero en el chat junto a la card. No es la frase repetida, sino el borrador duplicado.
- **La de Luna** repetía el cierre en el último slide y en el caption. Salió antes de nombrar el carrusel en la regla («en el último slide o en el caption, no en los dos»); desde ahí, 0 de 25 en Luna.
- **Las dos copias de Gemini:** una fue «tocar la puerta de tu equipo» en un cierre, con analogía propia (el periódico); la otra, «remodelando una casa» en un guion. La segunda es ambigua: el mismo rasgo de la voz de prueba sugiere «una casa en obra». Se cortó ahí por el tope de 3 iteraciones del plan.
- **La voz se conserva:** las analogías son propias (cocina, taller de bicicletas, aeropuerto, periódico), el término en inglés va traducido y el resumen al cierre sigue.
- **En la app**, con `divulgador-tech` en la cuenta de dev, un post, un carrusel y una explicación salieron con la frase una vez, sin frases en el chat y con analogía propia.
- **Sin regresión:** `barrio-merida` y `casual-merida` con Luna, sin frases de más; `suite:voz-prohibida` con Luna, 0 de 20.
- **Carpeta con voz propia** (`carpeta-voz-propia-chat`, Luna, 2 corridas válidas; la otra la rechazó la moderación de OpenAI): el post va de usted con su cierre, y el chat le habla al CM de tú, sin la frase. En una corrida, la segunda card mezcló «Ven a probarlo» con «Lo esperamos».

## Addendum (mensajes con formato, PR 1, 2026-12-26): el markdown del creator

El addendum F10.6.2 resolvió el markdown de las respuestas. Los mensajes del creator seguían en texto plano, con los símbolos a la vista. Ahora también se ven con formato (`UserMarkdown`), pero **con su propio parser**: una respuesta se escribe en markdown a propósito; un mensaje de chat es texto que a veces trae marcas.

- **Es solo cómo se ve.** `messages` y el modelo reciben el texto tal cual, y Copiar y Editar también lo dan así. La API no cambia.
- **La regla:** nada de lo que escribió desaparece, salvo las marcas que sí dieron formato.

  | Escribe                                                 | En una respuesta                  | En su mensaje                                                      |
  | ------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------ |
  | Un salto de línea simple                                | se pierde                         | se respeta, y la sangría también                                   |
  | `*Oferta*` (WhatsApp)                                   | cursiva                           | negritas                                                           |
  | `10*20*30`, `@_mariana_`, `5~10 y 3~4`, `m**rte y s**o` | formato a media palabra           | tal cual: una marca solo cuenta en los bordes de una palabra       |
  | `*¡Oferta!*🎉`                                          | con los asteriscos a la vista     | negritas: un emoji también es borde                                |
  | `-_- no sé -_-`, `Precio (*): $50 … (*) Aplican`        | cursiva, y sin los signos         | tal cual: con un signo de cada lado, la marca es un dibujo         |
  | `*Solo lunes` y, un renglón abajo, `Té 2x1*`            | cursiva de un renglón al otro     | tal cual: una marca cierra en su mismo renglón                     |
  | Un renglón seguido de `---`                             | título                            | el renglón y una línea                                             |
  | `2026. Un gran año`                                     | lista                             | tal cual: el número de una lista tiene hasta 3 cifras              |
  | `1.`, `2.`, `5.`                                        | 1, 2, 3                           | 1, 2, 5                                                            |
  | Un renglón normal pegado a una lista o cita             | entra en ella                     | sale de ella (de una tabla también), y la numeración sigue después |
  | Cuatro espacios al inicio                               | código                            | sangría                                                            |
  | `~~~ OFERTA ~~~`, o tres acentos graves sin cierre      | código hasta el final del mensaje | tal cual: `~~~` no abre código, y los acentos llevan su cierre     |
  | Tres acentos graves pegados al texto, o a media línea   | código, sin su primer renglón     | código, como en WhatsApp: de unos acentos a los siguientes         |
  | `![foto](url)`                                          | carga la imagen de fuera          | un enlace                                                          |
  | `[precio](pendiente)`, `[llama](tel:999)`               | un enlace a ninguna parte         | tal cual: un enlace lleva `http(s)` o `mailto`                     |
  | `https://instagram.com/mariana_`                        | enlaza a @mariana                 | enlaza a @mariana\_                                                |
  | `+ info`, `>:(`, `>18 años`                             | lista o cita                      | tal cual: `+` no es viñeta y una cita lleva espacio tras el >      |
  | `[precio]: $50`, `[^1]`, `&copy;`, `\_`                 | desaparece o cambia               | tal cual                                                           |

- **Por qué un parser propio y no el estándar con ajustes.** La primera versión ajustaba micromark, el parser que trae `react-markdown`: 17 reglas apagadas, 5 de ellas reescritas, y un retoque del árbol al final. Dos revisiones seguidas encontraron textos normales que perdían caracteres, siempre por la misma causa: CommonMark parte de que todo puede ser una marca, y había que tapar las excepciones una por una. `creator-dialect.ts` (los bloques) y `creator-inline.ts` (lo de adentro de un párrafo), en `apps/web/src/lib/markdown/`, parten de lo contrario: todo es texto, y solo dan formato a lo que reconocen. Son unas 700 líneas nuestras, a cambio de reglas que se leen y ninguna dependencia nueva. Lo que sale es un árbol mdast, el de remark, así que `react-markdown` lo pinta igual que una respuesta.
- **La caja del compositor usa este mismo parser** (ADR-032): cada nodo trae su lugar en el mensaje (`data.at`, de dónde a dónde), y con eso pinta el formato encima de lo que se escribe.
- **Se prueba de ida y vuelta** (`creator-dialect.roundtrip.spec.ts`): el árbol, escrito otra vez con sus marcas, tiene que ser el mensaje, carácter por carácter, en 15,000 textos al azar. Es la regla de arriba hecha prueba. Los casos con nombre están en `creator-dialect.spec.ts`. Aparte se comparó una vez con `remark-gfm` en unos 40,000 documentos bien formados, como los que da ChatGPT (listas anidadas, tablas, código, citas): la misma estructura, salvo lo que cambia a propósito en la tabla.
- **Lo que llegó por otro canal va sin formato** (`metadata.channel` o `metadata.voice`). El bot guarda el texto de Telegram sin sus `entities`, así que ahí no hay marcas puestas a propósito. Reintentarlo desde la web conserva esa metadata.
- **Los colores** de `.markdown` pasaron a variables (`--md-*`): la burbuja las cambia por los tokens de `--interactive-primary-fg`, y las tablas y los bloques de código conservan su propia superficie.
- **Costo:** 4 kB gzip. Un mensaje de 500 caracteres tarda 1 ms en volverse HTML, y uno de 50,000 (el tope), unos 40 ms. Va con `memo`: cada token de una respuesta repinta la conversación entera.
- **Topes:** diez listas o citas una dentro de otra, y 50 marcas abiertas a la vez en un renglón. Pasados estos, es texto. Un renglón de miles de `- - - -` o de `*a *a … a* a*` dejaba a la página sin pila, y el chat con ese mensaje ya no abría.

## Addendum (F12.9 PR1, 2026-12-27): los cambios propuestos en la app, en la dieta

Cada tarjeta de `hacer_en_presencia` (ADR-033) viaja con su estado de hoy: `withLiveActions` (`assistant-actions/action-context.ts`) lo pega antes del techo, con el mismo patrón que `withLiveImages`. La línea dice qué se propuso y si sigue esperando, se hizo, falló, quedó en duda o el creator dijo que no. Si la lectura falla, lo dice; el turno sigue.

- Un chat sin ninguna no hace la consulta.
- Las del tramo resumido no se listan (las imágenes sí): una tarjeta vieja se confirma en la pantalla, y el resultado de un cambio se ve en la app.
- Los títulos de chats y carpetas son texto del creator: pasan por `safeName`, como los nombres de archivo.

## Addendum (F12.9 PR3, 2026-12-27): lo consultado en Presencia, en la dieta

Lo que traen `ver_en_presencia` y `ayuda_presencia` (ADR-033) llega completo solo en el turno en que se consultó. Después, `dietAppReads` (`chat/app-reads-context.ts`) lo cambia por una línea: qué se consultó y que lo vuelva a consultar si hace falta.

- El plan era recortarlo. Un calendario de ayer, aunque sea corto, da datos falsos; volver a leerlo es una consulta a la base y no cuesta un modelo.
- Lo que el asistente contestó sí sigue en la conversación: «¿y el segundo?» se responde sin consultar otra vez.
- La pantalla no cambia: el paso guardado conserva lo que se leyó.

## Addendum (F12.9 PR4, 2026-12-27): el estilo de respuesta en el prompt

El «Estilo de respuesta» del chat es una capa más del sistema (`responseStyleLayer`): va después del apéndice del canal y antes de la fecha. Sin estilo, el prompt queda igual que antes, byte por byte.

- **Después del canal** porque Telegram pide mensajes cortos, y lo que el creator eligió para ese chat tiene que mandar sobre eso.
- **Dice tres cosas además de cómo contestar:** que no toca lo que se escribe para publicar, que un pedido distinto en el mensaje gana, y que no se mencione.
- **Solo la pone el turno del chat.** «Reescribir», los títulos y la compactación usan `buildLayeredPrompt`, que no la lleva.
- **El estilo sale de la fila del chat,** leída en la misma transacción que el historial, y vale también al reintentar. La web espera a que un cambio de estilo se guarde antes de mandar el siguiente mensaje (`responseStyleSaved`): si no, saldría con el de antes.

Medido con 17 casos `estilo-*` (reportes `2026-12-27-reporte-estilo-*.md`): la misma pregunta, en palabras.

| Modelo                | Conciso | Explicativo | Conciso, pero pide detalle | Explicativo, pero pide una frase | Explicativo por Telegram |
| --------------------- | ------- | ----------- | -------------------------- | -------------------------------- | ------------------------ |
| Luna@high             | 43      | 176         | 488                        | 31                               | 110                      |
| Gemini Helium@medium  | 55      | 559         | 487                        | 37                               | 343                      |
| Claude Haiku 5.5@high | 28      | 420         | 402                        | 34                               | 311                      |

El mismo post con cada estilo dio borradores del mismo largo y registro en Luna y Helium. En la app real, con Luna, también. Es una corrida por caso.

## Addendum (F12.9 PR5, 2026-12-27): un turno sin nadie conectado

Al confirmar «abrir un chat nuevo» con un mensaje (ADR-033), el turno corre en segundo plano: `ChatService.sendInBackground`, con un `BackgroundTurnSink` que lee la respuesta hasta el final y no la manda a nadie. Es el mismo turno de siempre: guarda, cobra, titula y avisa con `chat_changed`. Vuelve en cuanto el modelo empieza, para que la tarjeta no espere la respuesta completa.

**Un chat cuyo turno corre en otro lado ya no se ve «sin respuesta».** Pasaba también al abrir en la web uno al que Telegram le estaba contestando.

- `GET /chats/:id/turn` dice si hay un turno en curso y `POST /chats/:id/turn/stop` lo detiene, los dos solo para su dueño. Salen de `turnsInFlight`, que vive en la memoria del proceso: hoy la API es uno solo. Con dos habría que pasarlo a la base.
- La web pregunta solo si el último mensaje es del creator. Mientras corre, enseña los puntos y «Detener». El texto no llega de a poco: al terminar, `chat_changed` hace que se relea. Cada 5 segundos revisa, por si ese aviso se perdió.
- **Si el servidor se reinicia a la mitad,** esa respuesta se pierde y el chat sale como sin respuesta, con Reintentar. No se cobra. Una cola lo evitaría, y para un mensaje que el creator puede repetir con un clic no lo vale.
