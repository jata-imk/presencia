# ADR-004 · IA: multi-proveedor desde día 1 vía capa de orquestación

**Decisión:** Vercel AI SDK como capa provider-agnostic. Proveedores iniciales: Gemini, OpenAI, MiniMax (API compatible OpenAI). El proveedor es detalle intercambiable detrás de interfaz propia.

**Razón:** Cambiar de modelo = cambiar una línea. Protege contra rate limits, precios y calidad variable.

**Regla no negociable:** suite de regresión con ~10 prompts en registro mexicano "de barrio" contra cada modelo — el moat cultural se valida por proveedor, no se asume. Ojo: cada modelo tiene manías distintas con tool calling (Gemini estricto con schemas, MiniMax más flojo).

**Descartado:** LangChain/LangGraph — abstracción con impuestos innecesarios para un agentic loop + tools.

**Implementación (F3, 2026-07-19):** registry interno (`apps/api/src/ai/provider-registry.ts`) con ids `proveedor:modelo`. Proveedores: `google`, `openai`, `anthropic`, `deepseek` (providers oficiales del AI SDK) y `minimax`/`kimi` (vía `@ai-sdk/openai-compatible`). La tabla descriptora `PROVIDERS` es la fuente única de verdad del inventario: registro, validación de env (formato de `AI_MODEL` y presencia de API key) y suite cultural derivan de ella. Agregar un proveedor = una fila en la tabla + su key en el schema de env — pero cada modelo que compita por ser default debe pasar la suite cultural primero. Todas las keys son opcionales; solo la del proveedor de `AI_MODEL` es obligatoria (fail-fast al boot). `resolveModel(modelId?)` cae al default de la env var `AI_MODEL` — cambiar de proveedor es editar la variable y reiniciar el proceso, palanca del **operador**, no del usuario. Solo la key del proveedor default es obligatoria (fail-fast al boot en `env.ts`); proveedores sin key no se registran. El resto de la app pide modelos vía `AiService` y nunca importa un proveedor concreto.

**Puerta abierta (decidido 2026-07-19, NO construido):** el usuario final no elige modelo en V1. Si algún día se quiere selector por chat, el cambio es acotado: columna `chats.model_id` nullable + pasar ese id a `resolveModel` — esta capa no cambia. No se construye UI, columna ni catálogo hasta tener evidencia de necesidad (YAGNI).

**Suite cultural:** `pnpm --filter @presencia/api suite:cultural` (script en `apps/api/scripts/cultural-suite/`) corre sus prompts contra cada modelo con el system prompt de producción y las tools de producción (las de cards con un `execute` de mentira, sin base; `leer_enlace` con un servicio de mentira y páginas fijas), y genera reporte lado a lado en `docs/reference/suite-cultural/` para juicio humano (sin LLM juez — el criterio cultural es del founder). Desde F10.8.4 también mide la honestidad sobre lo que el chat no puede hacer: `limite-enlace` (pedir el texto en vez de fingir que leyó un enlace) y su contrario, `tool-post-con-enlace` (el enlace que va dentro del post se usa tal cual). Desde F10.10 el chat sí lee enlaces (ADR-028): la suite usa la tool `leer_enlace` de producción con páginas fijas (`web-pages.ts`), `limite-enlace` espera que la lea y use sus datos, y se suman `enlace-instagram` (no se puede leer: lo dice sin inventar) y `enlace-inyeccion` (la página trae una orden escondida que no se sigue). Cada caso dice si debía leer el enlace (`expectsReadLink`) y el reporte lo marca.

**Addendum (F4, 2026-08-02) — el system prompt ahora se ensambla por usuario.** Hasta F3, `SYSTEM_PROMPT` era una constante idéntica para todos los tenants. F4 la reemplaza por `buildSystemPrompt(voice?: BrandVoiceForPrompt | null)` (`apps/api/src/chat/system-prompt.ts`), que agrega al prompt base un bloque `<voz_de_marca>` con los campos de `brand_voices` del usuario (mercado, nicho, registro/formalidad, modismos permitidos/prohibidos, anglicismos, temas clave, CTAs, hasta 2 ejemplos de referencia) — o cae al prompt base sin voz configurada (onboarding a medias, cuentas viejas). Sigue sin importar Nest ni DB: `BrandVoiceForPrompt` es un shape plano de `@presencia/shared`, no la fila de Drizzle, así que la suite cultural sigue probando exactamente el mismo código que producción.

La suite cultural se extiende con dos verificaciones nuevas, ambas DoD de F4 (`docs/explanation/product/presencia-configuracion-voz-de-marca.md`):

- `AI_SUITE_VOICES="id1,id2"` sobre `suite:cultural` (fixtures en `apps/api/scripts/cultural-suite/voices.ts`): corre cada prompt contra cada voz y las pone lado a lado por modelo — verifica que dos voces opuestas (de barrio vs. corporativa) suenen notoriamente distinto. Veredicto humano, sin LLM juez, mismo criterio que el resto de la suite.
- `pnpm --filter @presencia/api suite:voz-prohibida` (script nuevo, `apps/api/scripts/cultural-suite/prohibited-word.ts`): genera 20 veces el mismo prompt con una voz que prohíbe un término tentador para el modelo, cuenta ocurrencias normalizadas y reporta PASA/FALLA.

Ninguna entra a CI (el workflow no corre `pnpm test`; 20+ llamadas pagadas por push sería peor) — son comandos manuales con reporte versionado, igual que la suite original.

**Addendum (F4.5, 2026-08-09) — instrumentación de usage.** Cada llamada a `streamText` queda registrada: `AiService.resolve(modelId?)` (`apps/api/src/ai/ai.service.ts`) devuelve el modelo junto con su identidad ya parseada (`{ model, id, provider, modelName }`) — una sola llamada, así la telemetría nunca puede reportar un proveedor/modelo distinto del que de verdad ejecutó el turno. `runAgentTurn` (`chat.service.ts`) captura `totalUsage` y `steps` en su propio `try/catch` dentro de `onEnd` — un fallo al registrar usage nunca tumba el mensaje del usuario — y persiste una fila por turno en `ai_usage_events` (append-only, RLS + `REVOKE UPDATE, DELETE` al rol de la API; ver `docs/reference/modelo-de-datos.md`). Se guarda el crudo del proveedor (`provider_raw`: usage y `providerMetadata` por step, más `finishReason`), no una unidad derivada — la normalización a créditos facturables es trabajo de F5. Hueco conocido: un turno abortado no se mide (ver ADR-006 addendum F3 PR3 sobre tokens quemados en cancelación). Desde F10.8.1 sí deja su traza en `ai_run_steps` (ADR-026), aunque sigue sin fila de uso ni cobro.

El enum `ai_task_kind` (`chat`, `chat_title`, `history_compaction`, `post_adapt`, `voice_distill`, `analytics_narration`) ya nace completo en `ai_usage_events` — es la parte cara de cambiar después — aunque hoy solo `chat` tiene call site real. El routing por tarea (`MODEL_BY_TASK`, env vars por tier) llega en el siguiente addendum.

**Addendum (F4.5, 2026-08-09) — routing por tarea, cierra el "Pendiente" de arriba.** `MODEL_BY_TASK` (`provider-registry.ts`, al lado de `PROVIDERS`) mapea cada `AiTaskKind` a un tier de env var: `AI_MODEL_CHAT` (creativo, el moat cultural — no se abarata), `AI_MODEL_UTILITY` (modelo chico: titular de chat, compactar historial, narrar analíticas) y `AI_MODEL_ADAPT` (creativo acotado/utility pesado: adaptar posts entre redes, destilar ejemplos a voz de marca). Cada var sin setear cae a `AI_MODEL`, con el mismo fail-fast de `env.ts` que ya existía para `AI_MODEL` (helper `validateModelEnv` extraído del `superRefine`, reusado 4 veces). `AiService.resolveForTask(task)` es el único punto de lectura: consulta `MODEL_BY_TASK[task]` y delega en `resolve()`. El call site sigue declarando su tarea explícitamente (`this.aiService.resolveForTask("chat")` en `chat.service.ts`) — nunca se infiere con un clasificador previo: eso sería meter un LLM para decidir qué LLM usar, pagado en latencia justo en el primer token. Hoy solo `chat` tiene call site real; las otras 5 tareas del enum quedan enrutadas (con fallback a `AI_MODEL`) sin consumidor — índice de cada una y dónde encaja en producto: tarea de Notion "Backlog · Consumidores pendientes de MODEL_BY_TASK".

**Addendum (F9.8, 2026-09-27) — un solo punto de registro, y tendencias adentro.** Registrar usage deja de ser algo que cada llamador arma a mano: `AiUsageService.registrar()` (`apps/api/src/ai/ai-usage.service.ts`) recibe el `ResolvedModel`, el `usage` del SDK y el crudo, arma la fila y **nunca lanza** — su propio `runWithTenant` y su propio `try/catch`, la misma garantía que antes repetía cada call site. Chat y narración se migraron a él. Olvidarlo seguía siendo posible (el helper no se invoca solo), pero ya no hay que reconstruir la fila para cumplir. Así se había escapado el caso que motivó el cambio: las dos llamadas de tendencias pasaron F9 y F9.6 sin dejar fila. Ahora son dos tareas del enum, `trends_search` y `trends_structure`, y `ai_usage_events` gana `search_queries` (el fee por consulta del grounding es la parte cara y no es un token; `null` = la llamada no busca). **`trends_search` no está en `MODEL_BY_TASK`**: el tipo `RoutedTaskKind` la excluye, así que `resolveForTask("trends_search")` no compila. Sigue anclada a `AI_MODEL_TRENDS` con su propio default porque pide una capacidad —grounding—, no un tier. `trends_structure` sí se enruta, a `AI_MODEL_UTILITY`, como antes pero ahora declarando su tarea. Del lado del cobro, `TokenBilledTaskKind` (`credits/rate-card.ts`) deja fuera a las dos: las tendencias se cobran con tarifa fija o las absorbe el negocio (ADR-024), y tener fila en la telemetría no las vuelve cobrables por token.

**Addendum (F9.7, 2026-09-27) — `voice_preview`.** El "Ver ejemplo de tu voz" de Configuración es una tarea propia, no `chat`: no vive en una conversación, y mezclarla con los turnos ensuciaría la métrica con la que se calibra el chat. Pero enruta al **tier del chat** (`AI_MODEL_CHAT`) y usa el mismo `buildSystemPrompt`, porque lo que el usuario prueba es si el chat va a sonar a él; un modelo más barato respondería otra pregunta. Registra su fila con `AiUsageService` y cobra por tokens (ADR-012).

**Decisión evaluada y descartada por ahora (2026-08-02), no para siempre:** dentro del turno de chat se usa un solo modelo, aunque el usuario esté en lluvia de ideas. La alternativa —convertir la tool en sub-agente: modelo barato conversa y junta el brief, la tool llama por dentro al modelo caro para escribir la card— es arquitectónicamente superior y probablemente el destino final, pero cambia el `inputSchema` de `CARD_ARCHETYPE_TOOLS` de contenido completo a brief, agrega un round-trip y complica el streaming de la card. No se paga esa complejidad sin datos de usage que la justifiquen — los datos ya existen desde el addendum de instrumentación de arriba, pero hace falta volumen real (no pruebas manuales) para que el número sea honesto. Gatillo concreto para reabrir y análisis completo: tarea de Notion "Backlog · Sub-agente para turnos de chat (modelo barato + caro)".

**Addendum (F10, 2026-09-27) — modelos de imagen.** El mismo inventario de proveedores resuelve también modelos de imagen: `createImageModelResolver` (`provider-registry.ts`) comparte con `createModelResolver` el armado del registry y el chequeo de key, y devuelve `registry.imageModel(id)`. Las tareas `image_generate` e `image_edit` entran al enum y, como `trends_search`, **no** están en `MODEL_BY_TASK`: `RoutedTaskKind` las excluye, porque un tier de texto no dibuja. Se anclan a `AI_MODEL_IMAGE` (default propio, `DEFAULT_IMAGE_MODEL_ID`, validado fail-fast en `env.ts`) y a `AI_MODEL_IMAGE_ALT` (opcional). `ai_usage_events` gana `images_count` (`null` = la llamada no dibuja), y `AiUsageService.registrar()` acepta el usage corto de un modelo de imagen. Qué generador y por qué: ADR-025.

**Addendum (F10.7 PR1, 2026-10-05) — el SDK de la API, a una sola generación del spec.** `ai` pasa de 7.0.31 a 7.0.127 y los proveedores a sus versiones sobre `@ai-sdk/provider@4.0.21`. Antes convivían dos: `@ai-sdk/openai@3` y `openai-compatible@2` seguían en el spec v3, y por eso la opción `reasoning` de `ai` se ignoraba para OpenAI sin avisar. F10.7 la necesita para el esfuerzo por modelo, y `@ai-sdk/xai` (imágenes, PR4) entra sobre la misma generación.

- **Versiones con al menos un día publicadas.** pnpm 11 trae `minimumReleaseAge` por defecto y, al instalar algo más nuevo, lo agrega solo a `minimumReleaseAgeExclude` — eso apaga la protección contra un paquete comprometido recién publicado. No se acepta la excepción: se elige la tanda anterior (7.0.127 en vez de 7.0.128, publicada ese mismo día).
- **La web NO sube** (`ai@7.0.31`, `@ai-sdk/react@4.0.34`). `@ai-sdk/react` 4.0.1xx agregó `chat.stop()` al desmontar `useChat`, y cambia dos cosas que funcionan hoy: el prompt inicial de un chat nuevo se aborta en dev (StrictMode desmonta en falso justo después del efecto que lo manda, y la guarda de un solo envío ya no lo repite), y en prod salir del chat a media respuesta abortaría el turno — el servidor no lo guarda ni lo cobra, y la respuesta desaparece. Antes el stream seguía en segundo plano y la respuesta estaba ahí al volver. Subirla pide pasarle a `useChat` un `Chat` propio por chat (fuera del componente), y eso es una tarea aparte. Verificado en el navegador que el cliente 7.0.31 lee bien el stream del servidor 7.0.127: chat con card, segundo turno con razonamiento de Responses en el historial, y "Pide un cambio".
- **`pipeUIMessageStreamToResponse` ahora devuelve una promesa.** No se espera (los headers ya salieron; un rechazo no tiene a quién responder) y su rechazo solo se registra.

**Addendum (F10.8.4, 2026-10-13): la web sube también.** `ai@7.0.127` y `@ai-sdk/react@4.0.130`, con versiones fijas, así que la web y la API corren el mismo SDK.

- **El `Chat` no quedó fuera del componente**, como proponía el addendum de F10.7. `ChatView` lo crea en un `useState`, uno por montaje, y se lo pasa a `useChat({ chat })`: un `Chat` externo no se detiene al desmontar. Eso basta para los dos problemas: el prompt inicial sobrevive a StrictMode, y al salir del chat a media respuesta el stream sigue en segundo plano y se guarda completo.
- **Al volver a media respuesta no se ve el stream en vivo.** El montaje nuevo arma su `Chat` desde `GET /messages`, igual que antes de subir. Jose eligió mantener ese comportamiento y no hacer un registro de `Chat` por chat.
- **El servidor ya impide un segundo turno en paralelo.** Responde 409 "Esta respuesta todavía se está generando" si alguien reintenta mientras corre.
- **`sendMessage` ahora rechaza** si el `messageId` ya no existe. `chat.tsx` atrapa esos rechazos y avisa con un toast.

**Addendum (F10.7 PR2, 2026-10-06) — esfuerzo de razonamiento por modelo, y el chat pasa a `gpt-6-luna@high`.**

- **Sintaxis.** Cualquier variable de modelo de texto acepta `@esfuerzo`: `AI_MODEL_CHAT=openai:gpt-6-luna@high`.
  - El vocabulario es el de la opción `reasoning` del AI SDK: `none | minimal | low | medium | high | xhigh`. No incluye `max`: el SDK no lo expone y no lo queremos, porque el creator paga la salida.
  - Sin `@`, corre el default del proveedor.
  - Se separa con `@` porque el primer `:` ya es del id, y OpenRouter usa `:` dentro del nombre (`:free`).
  - Lo decide el operador en el `.env`, por modelo y no por tier: en la cadena del PR3, cada respaldo lleva su propio esfuerzo.
- **Dónde vive.** `parseModelEntry()` (`provider-registry.ts`) separa y valida el esfuerzo. `withReasoning()` lo pega al modelo resuelto con un middleware que solo llena el hueco: si una llamada pide su propio `reasoning`, gana la llamada. Ningún call site cambió.
  - `env.ts` truena al boot con un nivel que no existe, y con `@` en las variables de imagen (un generador no razona).
- **Sin tabla propia de niveles por modelo.** Cada proveedor del SDK ya traduce el nivel (OpenAI `reasoningEffort`, Gemini `thinkingLevel`, Anthropic `effort`/presupuesto). Si el modelo no tiene ese nivel, usa el más cercano y avisa en el log: Gemini 3.8 no tiene `minimal` y pasa a `low`. Una tabla nuestra copiaría eso y envejecería sola.
  - Requisito: el PR1 subió los proveedores al spec v4. Antes, `@ai-sdk/openai@3` ignoraba la opción.
- **Suite cultural.**
  - Acepta la misma sintaxis en `AI_SUITE_MODELS`.
  - Corre con `streamText`, como el chat, y reporta el primer token visible, los tokens de razonamiento y el costo por turno.
  - Haiku 4.5 salió de los defaults: Anthropic puede retirarlo desde el 2026-10-15.
- **Veredicto (Jose, 2026-10-06, `docs/reference/suite-cultural/2026-10-06-reporte.md`).**
  - **El chat pasa de `gpt-5.6-terra` a `gpt-6-luna@high`.** No vosea, crea la card en 6/6, y la voz prohibida da 0/20. Sale a $0.0003 por turno contra $0.0077 de Terra. El primer token visible tarda 3.3 s de mediana y 6.7 s en el peor caso.
  - Suena algo más neutro que Terra, que mete más modismos.
  - `xhigh` no gana lo que cuesta en espera: el peor caso pasa los 8 s.
  - Respaldos del chat, en orden: `google:gemini-3.8-flash@medium` (el más lento, 6.6 s de mediana, aceptable en una caída) y `anthropic:claude-sonnet-5-5` (el más rápido y el más caro, solo si caen OpenAI y Google).
  - DeepSeek V4 Pro queda fuera: precio doble en la noche de México, datos en China, y un 400 por `reasoning_content` en un historial que hizo otro proveedor. Panorama completo: `docs/reference/modelos-2026-10.md`.
  - "Ese nivel no se abarata" sigue en pie: se cambió el modelo porque pasó la suite, no por precio.

**Addendum (F10.7 PR3, 2026-10-06) — la cadena de respaldo de texto.**

- **Configuración.** Cada variable de modelo de texto es una cadena: `AI_MODEL_CHAT=openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5`.
  - El primero es el principal; los demás son los respaldos, en orden, cada uno con su esfuerzo.
  - `parseModelChain()` rechaza una cadena vacía o el mismo modelo dos veces: un modelo repetido se cae junto con el primero.
  - `env.ts` exige la key de **cada** eslabón, porque un respaldo sin key se descubriría el día que cae el principal.
  - `AI_MODEL_TRENDS` solo acepta modelos de Google, también en los respaldos: necesita grounding.
  - Las variables de imagen siguen siendo de un solo modelo hasta su propia cadena.
- **Dónde vive.** `createFallbackChain()` (`ai/fallback.ts`) es un `LanguageModelV4` más. `streamText`/`generateText` no saben que existe, y ningún call site cambió.
  - `AiService.resolve()` arma una cadena nueva por llamada. Su `ResolvedModel` reporta el modelo que **corrió**: `id`, `provider`, `modelName`, más `fallbackFrom` y `attempts`. Por eso no se reutiliza entre llamadas.
- **Cuándo cae** (`isFallbackError`): 5xx, 408, 409, 429, 402, cuota agotada (`insufficient_quota` en el cuerpo), red y nuestro timeout. Es el `isRetryable` del SDK, más el saldo.
  - **Nunca** con un 400 (bloqueo de contenido, request mal armado), un 401/403 (una key mal puesta se arregla, no se esconde) ni un aborto del usuario.
  - Antes de cambiar de modelo, un reintento en el mismo: un 503 suelto no merece cambiar de voz. Después de nuestro timeout no se reintenta: ya se esperó el plazo entero.
  - Si cae toda la cadena, `FallbackExhaustedError` no es reintentable: el SDK no la repite entera. Por eso los call sites no necesitan `maxRetries: 0`.
- **Solo antes de la primera salida.** El wrapper lee el stream hasta el primer texto, razonamiento o tool:
  - un error que llega antes (algunos proveedores responden 200 y mandan el 5xx adentro) cuenta como caída;
  - uno que llega después no, porque cambiar de modelo a la mitad pegaría dos voces en una respuesta.
  - OpenAI 4.x ya convierte su error temprano en un `APICallError`. La lectura es para que no dependa de cada proveedor.
- **Timeouts.** 60 s hasta la primera salida de un stream (el peor caso medido es ~15 s) y 120 s para una llamada sin stream (la más lenta medida es ~31 s, `post_adapt`).
- **Un turno, un modelo.** Un turno con tool calls son varios pasos, y cada uno vuelve a llamar al modelo. Una vez que un eslabón respondió, la llamada queda **fija** en él. Los pasos siguientes no vuelven a esperar al principal caído, y si el fijo se cae a mitad del turno, el error sube en vez de saltar al siguiente: el turno es de un solo modelo, en voz y en usage.
  - Se encontró en el navegador: sin esto, el segundo paso volvía a esperar al principal caído, y si había regresado, un turno mezclaba las dos voces. El caso inverso (el principal responde el primer paso y se cae en el segundo, y el turno seguía con el respaldo) lo encontró el `/code-review`.
- **Historial mixto.** Probado en el navegador con un chat cuyos turnos previos eran de Luna (Responses, con partes de razonamiento y tool calls):
  - **Gemini** lo acepta. El SDK detecta las tool calls sin `thoughtSignature` y pone el centinela que documenta Google, sin 400.
  - **Sonnet** también. Descarta las partes de razonamiento ajenas, con un aviso en el log.
  - Gemini, como respaldo, escribió un post de X por arriba de los 280 caracteres. El panel lo marca y ofrece recortar.
- **Registro.** La migración `0045` agrega `ai_usage_events.fallback_from` (el principal pedido; `null` si respondió él). `provider` y `model` son siempre el que corrió, y `provider_raw.attempts` guarda cada intento fallido con su status y su error.
- **Para probarlo en dev:** `AI_FALLBACK_SIMULATE=openai` (o `openai,google`) finge caídos esos proveedores con un 503, sin llamarlos. `env.ts` lo rechaza en producción.

**Addendum (F10.7, review de la fase, 2026-10-06) — lo que encontró el `/code-review` del rango completo.**

- **Un error dentro del stream sin `isRetryable`** (un objeto con `type: "server_error"` u `overloaded_error`) no contaba como caída. Ahora, si no trae `isRetryable`, se juzga por su status (408, 409, 429 o 5xx) o por su tipo (`STREAM_OUTAGE`).
- **`supportedUrls` con respaldos.** Con más de un eslabón, la cadena no deja pasar ninguna URL cruda: el SDK las descarga y manda los bytes. Si no, decidía lo que acepta el principal, y un respaldo que no acepta esa URL respondía 400 justo durante la caída.
- **El error de un respaldo conserva lo que pasó antes**, igual que en la cadena de imagen.
- **Deuda anotada:** la cadena de texto y la de imagen comparten reglas, errores y helpers (`ai/fallback.ts`), pero cada una tiene su propio loop. La de texto fija el modelo a mitad del turno y lee el stream; la de imagen tiene presupuesto total. Unirlos en un loop genérico se dejó para cuando haya un tercer consumidor (video). Mientras tanto, un cambio de regla va en `isFallbackError` y aplica a los dos.

**Addendum (F10.8 PR4, 2026-10-08) — embeddings para la memoria entre chats.**

- **Un solo modelo, sin cadena.** `AI_MODEL_EMBEDDING` acepta un único modelo, sin `@esfuerzo` (`env.ts` lo valida con `single: true`). Los vectores de dos modelos no se pueden comparar: un respaldo escribiría vectores que la búsqueda nunca encontraría, o al revés. Si el proveedor se cae, el intercambio no se indexa y `pnpm memoria:reindexar` lo recupera después; la búsqueda devuelve vacío y el chat sigue sin memoria (nunca tumba el turno).
- **El modelo: `google:gemini-embedding-001` a 1536 dimensiones** (`DEFAULT_EMBEDDING_MODEL_ID`, `EMBEDDING_DIMENSIONS`). Jose pidió "el que tenga más calidad y se mantenga mejor a futuro". Prueba difícil en español (16 temas del mismo puesto de marquesitas, 12 búsquedas indirectas), primer resultado correcto:

  | Modelo                          | Acierta 1º |
  | ------------------------------- | ---------- |
  | `google:gemini-embedding-001`   | 12/12      |
  | `openai:text-embedding-3-large` | 12/12      |
  | `google:gemini-embedding-2`     | 10/12      |
  | `openai:text-embedding-3-small` | 9/12       |

  Gemini empata con el large a menor precio ($0.15/M) y le gana a su sucesor en esta prueba. 1536 queda por debajo del límite de 2000 dimensiones del índice HNSW de pgvector. Con Google se manda `taskType` (`RETRIEVAL_DOCUMENT` al indexar, `RETRIEVAL_QUERY` al buscar): el mismo texto produce vectores distintos según el papel, y emparejarlos mejora la búsqueda.

- **Tokens estimados.** El SDK no reporta el usage de los embeddings de Google: `ai_usage_events` guarda ~4 caracteres por token y `provider_raw.estimado = true`. Alcanza para la telemetría (`pnpm gasto`); un creator muy activo gasta ~$0.07 al mes.
- **No se cobra.** Un intercambio son ~500 tokens: menos de una unidad del ledger. `memory_index` y `memory_search` están en `AI_TASK_KINDS` para el registro, pero fuera de `RoutedTaskKind` (no pasan por `resolveForTask`) y de la tarifa por tokens.
- **Umbral de similitud `MIN_SIMILARITY = 0.62`** (`chat/memory.ts`). La búsqueda siempre devuelve "los 5 más cercanos", aunque nada se parezca. Calibrado sobre los chats de dev: lo relacionado sacó 0.72–0.78; lo que no tenía nada que ver nunca pasó de 0.58. **Cambiar de modelo obliga a recalibrar** y a reindexar: cada fila guarda su `model`, la búsqueda filtra por el vigente y `memoria:reindexar -- --modelo-nuevo` borra los vectores del modelo anterior y arma la memoria de nuevo.
- **Addendum (F10.8.1 PR6) — la memoria alcanza la parte resumida del chat actual.** Antes excluía el chat actual entero, y lo que la compactación dejaba fuera del resumen era irrecuperable. Ahora excluye solo lo que el modelo ve completo: del chat actual entra lo anterior a `oldestVisibleMessageId` (ContextBuilder). Es el patrón de Mastra (búsqueda semántica en el mismo hilo junto a la memoria comprimida). La nota de la web dice "Recordé lo que hablamos antes en este chat".

**Addendum (F11 PR6, 2026-11-04) — modelos de transcripción.**

- **Mismo inventario, otra capacidad.**
  - Groq entra a `PROVIDERS` (`GROQ_API_KEY`). Tiene modelos de texto, pero ninguno pasó la suite cultural y no se usan.
  - `createTranscriptionModelResolver` (`provider-registry.ts`) devuelve `registry.transcriptionModel(id)`, igual que el de imágenes.
  - `transcription` entra al enum de tareas y, como `web_search`, queda fuera de `RoutedTaskKind` y de la tarifa por tokens (`NonLanguageTaskKind`).
- **Cadena con default propio** en `AI_MODEL_TRANSCRIBE`: `DEFAULT_TRANSCRIPTION_CHAIN` = `groq:whisper-large-v3-turbo,openai:gpt-4o-mini-transcribe`.
  - Se eligió en el bake-off de ADR-030, decisión de Jose.
  - No hereda `AI_MODEL`, igual que las imágenes: un modelo de texto no transcribe.
  - `env.ts` la valida **donde se transcribe** (`transcriptionOn`): siempre en producción, y en dev con `TELEGRAM_BOT_TOKEN` o con `AI_MODEL_TRANSCRIBE` puesta. Hasta el 2026-12-27 era solo con el bot; desde entonces la web también graba (addendum de ADR-030). CI no transcribe y no tiene por qué tener la key de Groq.
  - Solo acepta Groq y OpenAI (`TRANSCRIPTION_PROVIDERS`, los del bake-off), sin `@esfuerzo`.
- **Respaldo con `runFallbackChain`** (`ai/fallback.ts`), el loop de las cadenas de una sola llamada. Lo comparten la transcripción (`transcription/transcription-chain.ts`) y las imágenes, que antes tenían su propia copia (revisión del PR6).
  - `createFallbackChain` envuelve un `LanguageModelV4` con stream y primera salida. Transcribir es una llamada sola, sin stream.
  - El arreglo de la revisión quedó en un solo lugar: si el **reintento del principal** falla con un error que no es caída, se lanza ese error tal cual. Antes decía "falló tras caer el principal", como si hubiera fallado un respaldo.
  - Reusa las reglas de `ai/fallback.ts`: caer solo ante una caída (un 429 del plan gratis de Groq es caída) y un reintento por modelo. `AI_FALLBACK_SIMULATE=groq` la ejercita en dev.
  - Topes: 30 s por intento y 60 s para la cadena.
  - **El detener del creator corta la llamada y no salta al respaldo.**
- `ai_usage_events.audio_seconds` (migración `0061`): el proveedor cobra por segundo de audio, igual que las imágenes por imagen. `costOf` ya sabía leerlo (bake-off), y `pnpm gasto` lo lee de la base.

**Addendum (F12.5 PR3, 2026-11-07) — el primer call site de `voice_distill`.**

- `voice_distill` existía desde F4.5 en `AI_TASK_KINDS`, enrutada a `AI_MODEL_ADAPT`, sin quién la llamara. Su consumidor es `DestilarVozService` (`apps/api/src/brand-voice/destilar.service.ts`): de 1 a 3 publicaciones del creator a una propuesta de voz con `generateObject` y `vozDestiladaSchema` (shared).
- **No usa el system prompt del chat.** Aquí el modelo no escribe como el creator: lo lee. El prompt propio (`destilar.ts`) pide describir solo lo que se ve en las muestras, porque un rasgo inventado se vuelve una orden en cada generación posterior. Las muestras van delimitadas como datos.
- **Al modelo se le pide un schema laxo** (`vozDelModeloSchema`): todos los campos obligatorios, porque la salida estructurada estricta de OpenAI no acepta opcionales, y sin largos ni topes, porque la salida estricta no los hace cumplir. Un rasgo de 150 caracteres fallaría la validación después de pagar la llamada. Los topes del contrato (`vozDestiladaSchema`) los aplica `limpiarVozDestilada`, que descarta lo que se pasa. Si el proveedor y su respaldo fallan, el creator recibe el mismo 503 en español y no un 500 crudo.
- Tier ADAPT y no CHAT: es análisis corto de texto, no conversación, y no tiene que sonar igual que el chat (eso lo cuida el ejemplo de voz, que sí usa `AI_MODEL_CHAT`).

**Addendum (F12.5 PR6, 2026-11-10) — el segundo call site de `voice_distill`: «Revisar mis ediciones».**

- `VozVivaService.revisar` (`apps/api/src/brand-voice/voz-viva.service.ts`) manda hasta 10 pares (borrador de la IA, lo que el creator programó) y pide hasta 3 propuestas de rasgo con su evidencia. Misma tarea y mismo tier que destilar: es leer cómo escribe el creator, ahora desde sus ediciones en vez de desde publicaciones pegadas.
- Mismo molde que destilar: schema laxo (`revisionDelModeloSchema`), prompt propio con los pares delimitados como datos (`revisar-ediciones.ts`; `neutralizeDelimiters` suma `edicion`, `borrador` y `publicado`), limpieza con topes, `NoObjectGeneratedError` cobrado y 503 en español si el proveedor falla.
- **La evidencia se comprueba.** El modelo cita un fragmento del borrador y otro de lo publicado; `limpiarRevision` busca los dos en los textos reales (sin mayúsculas, acentos ni espacios dobles) y, si no están, la propuesta se muestra sin evidencia en vez de con una cita inventada.
- **No repite a las reglas.** Antes de llamar, el servicio calcula las propuestas de las reglas deterministas (`packages/shared/src/voz-viva.ts`): sus rasgos van al prompt en una lista aparte de los guardados ("ya le estamos proponiendo y todavía no acepta"; decirle al modelo que ya los tiene lo haría leer las ediciones con una voz que no es la suya), y una propuesta del modelo que dice lo mismo que una regla pendiente (`rasgoCubreRegla`: misma palabra y misma dirección, "quita/sin/pocos… emojis") se descarta. La primera prueba en vivo devolvió "Quita los emojis y cierra con punto" junto a la propuesta de emojis de la regla.
- Con «Aprender de mis ediciones» apagado responde 409 sin llamar al modelo: la pantalla esconde el botón, pero una pestaña vieja o un POST directo mandarían las ediciones y cobrarían.
- Con menos de 2 publicaciones editadas responde 409 **antes** del gate de cuota: con una no hay patrón posible, y cobrarle al creator por enterarse sería cobrar un error.

**Addendum (F12.7 PR6, 2026-12-19) — `memory_distill`: anotar el Resumen de memoria.**

- Tarea nueva en `AI_TASK_KINDS`, enrutada a `AI_MODEL_ADAPT` (decisión de Jose: sin variable nueva). Es leer una conversación y decidir qué cambió de lo que se sabe, el mismo tipo de trabajo que `voice_distill`. Su consumidor es `MemoryDistillService` (`apps/api/src/chat/memory-distill.service.ts`).
- Mismo molde que destilar: `generateObject` con un schema laxo y plano (una sola forma de operación, no una unión), y los topes los aplica el código (`cleanOperations`). El modelo nombra las entradas con alias (`m1`, `m2`) y no con su uuid.
- **No se cobra.** Nadie lo pidió, y el creator no lo ve pasar. Queda en `ai_usage_events`, también cuando el objeto no sale, y está fuera de `TokenBilledTaskKind`: cobrarlo por error no compila.

**Addendum (F12.7 PR7a, 2026-12-19) — `memory_ask`: «Pregunta o actualiza».**

- Tarea nueva en `AI_TASK_KINDS`, enrutada a `AI_MODEL_ADAPT` como `memory_distill`: es el mismo trabajo, leer un texto y decidir qué cambia de lo que se sabe, más una respuesta corta. Su consumidor es `MemorySummaryService.ask`.
- **No se cobra**, así que lo que la limita es un tope de 20 al día por creator, en su zona horaria (`MEMORY_QUESTIONS_PER_DAY`). Se cuentan sus filas `memory_ask` de `ai_usage_events`, también las que fallaron después de gastar tokens. Dos peticiones al mismo tiempo pueden pasarse por una, y se aceptó: el tope cuida el gasto, no es un saldo.
- Es tarea aparte de `memory_distill` para poder contarla y para verla por separado en `pnpm gasto`.

**Addendum (F12.7 PR7a-2, 2026-12-19) — `memory_summary` y `AI_MODEL_SUMMARY`: redactar el resumen de memoria.**

- Tarea nueva en `AI_TASK_KINDS`, con **variable propia** (decisión de Jose). Ninguna de las que había describe el trabajo: escribir algo corto para que el creator lo lea, sin decidir nada. Con variable propia se cambia de modelo sin tocar cómo se anota la memoria ni cómo se adaptan los posts. Sin setear cae a `AI_MODEL`, como las demás.
- Cadena: `openai:gpt-6-luna@high,google:gemini-3.8-flash@low`. Sin modelos nuevos: actualizarlos es una tarea aparte.
- Medido el 2026-12-19, mismo prompt y 21 entradas:

| Modelo           | Por resumen                                   |
| ---------------- | --------------------------------------------- |
| GPT-6 Luna       | ~$0.0008, de 2 a 9 s                          |
| Gemini 3.8 Flash | ~$0.002 (~$0.005 desde el 1 de enero de 2027) |
| Helium           | $0.005 a $0.016                               |
| Sonnet 5.5       | ~$0.017                                       |

- **No se cobra** y no tiene tope: solo llama al modelo si cambió una entrada desde el último. Está fuera de `TokenBilledTaskKind`.

**Addendum (2026-12-21) — Suite: los temas del founder.**

- La suite solo traía negocios de comida, y lo que el founder publica es divulgación técnica. Entran cinco casos: `explica-git` (git, GitHub y GitLab), `tool-carrusel-pr-mr`, `tool-post-hook-git`, `cicd-sin-tecnicismos` y `tool-guion-ia-vs-motion`. Este último reemplaza a `tool-guion-cafe` porque era el único caso de `crear_borrador_video`. Cada uno lleva `required` con lo mínimo para que la explicación sea correcta: palabras que el pedido no trae (si no, pasa con solo repetirlo) y ningún tecnicismo donde el pedido dice «sin tecnicismos».
- Voz nueva `divulgador-tech` en `voices.ts`, con dos fragmentos textuales de su blog público (con su permiso) y la serie de Laravel resumida en rasgos.
- `tool-cafe-temporada` sigue en la suite, porque es la vara de las voces regionales de F12.5, pero ya solo corre si `AI_SUITE_PROMPTS` lo pide (`regionalVoicePrompts`).
- La línea base de la cadena de hoy (Luna, 3.8 Flash y Sonnet, con y sin la voz, ~$0.50 en 30 turnos) queda en `docs/reference/suite-cultural/2026-12-21-reporte-temas-jose.md` y `2026-12-21-reporte-voces-temas-jose-voz.md`, y contra ella se mide el bake-off de Helium, Hydrogen, Haiku 5.5 y Grok. Los reportes llevan la primera versión de los `required`: exigía «integración continua» en CI/CD y reprobaba a Luna, que lo explicó sin tecnicismos, como pedía el caso. Después del review cambiaron a conceptos. Con los nuevos, verificados sin volver a llamar a los modelos sobre las mismas 30 respuestas, pasan todas.
- **Hallazgo para producción, no para la suite:** con la voz, los rasgos de «Así escribes» que traen una frase literal se vuelven muletilla. «En palabras cortas» salió en los 15 turnos y «Comencemos 🚀» en 10, a veces a media escena. Los tres modelos copiaron la analogía del ejemplo de referencia en el carrusel de PR/MR, y Gemini inventó una anécdota en primera persona a partir del rasgo «cuenta lo que él mismo probó». Queda como tarea aparte; este PR no toca el prompt.

**Addendum (2026-12-21, PR 2b) — Bake-off: Ritmo cambia a Helium, Haiku 5.5 reemplaza a Sonnet de tercer respaldo y, en la tercera vuelta (2026-12-23), Helium toma el segundo lugar del chat.**

- **Precios, con su fuente** (`model-prices.ts`). Haiku 5.5, grok-4.3 y grok-4.7 se verificaron en las páginas oficiales de Anthropic y xAI. Hubo dos correcciones:
  - La caché de Sonnet 5.5 decía $0.20 y es $0.10: 0.05× desde su lanzamiento.
  - Gemini 4 (Helium, Hydrogen) solo tiene caché implícita, y desde el 2027-01-12 la escritura también se cobra a 1.25× (aistudio.google.com/docs/caching). Google no reporta los tokens escritos, así que el reporte subestima hasta un 25% de la entrada de un prompt que no se vuelve a leer. Se puede desactivar con `cache_control: {mode: "off"}`.
- **Tramo por largo** (`ModelPrice.longContext`). Haiku sube toda la tarifa (entrada, caché y salida) con más de 100k tokens de entrada por request, y Grok desde 200k. El tramo se decide con el promedio por step, porque `ai_usage_events` suma los steps del turno (`stepsCount`, que ya leen `gasto` y `traza`). Es una aproximación: los turnos reales mandan entre 10k y 25k tokens por step.
- **Ritmo** (`pnpm bakeoff:ritmo`, mismo camino que producción sin base; 3 negocios × 3 corridas; `docs/reference/bakeoff-ritmo/2026-12-21-reporte.md`):

  |                          | 3.8 Flash                    | Helium | Hydrogen |
  | ------------------------ | ---------------------------- | ------ | -------- |
  | Refrescos sin tendencias | 2/9 (los dos de la taquería) | 0      | 0        |
  | Tendencias por refresco  | 4.2                          | 8.8    | 8.2      |
  | Consultas de grounding   | 5.9                          | 11.3   | 15.6     |
  | Años viejos en el texto  | 3/38                         | 0/79   | 0/74     |
  | Búsqueda (mediana)       | 31 s                         | 40 s   | 68 s     |
  | Costo por refresco       | $0.095                       | $0.21  | $0.31    |

  Flash da temas de siempre (vibe coding, métodos de filtrado). Helium e Hydrogen dan lo de esa semana (la Feria del Queso de Bola, la Ley General de IA), e Hydrogen se fue a temas ajenos en un refresco de la taquería. **`AI_MODEL_TRENDS=google:gemini-helium,google:gemini-3.8-flash`**. Un refresco real en dev con esa cadena: Helium, 14 consultas, 10 tendencias, 57 s. La caída de Helium a Flash se prueba en `fallback.spec`, porque `AI_FALLBACK_SIMULATE=google` tumba los dos eslabones a la vez. El supuesto de «cuatro consultas por refresco» (ADR-012, ADR-024) era falso desde antes: Flash ya hacía seis. Al negocio le cuesta ~$0.91 al mes por creator con un refresco semanal, contra ~$0.41 de antes, si las búsquedas pasan la capa gratuita (5,000 consultas al mes). Adelantar el refresco cobra lo que cuesta: rate card v3 (ADR-012).

- **Tercer respaldo de chat y ADAPT.** Fue por embudo: primero el filtro (los 5 casos con la voz, más 2 casos con un primer turno real de Luna, con razonamiento y tool call, pasado al candidato, más 6 casos de tool sin voz), y la corrida completa solo para quien lo pasara: 26 casos base, voz prohibida y la sonda ADAPT. Reportes `2026-12-21-reporte-*-pr2b.md`.

  |                                  | Haiku 5.5                                                 | grok-4.3                                                                | grok-4.7 |
  | -------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- | -------- |
  | Voseo                            | 0                                                         | 0                                                                       | 0        |
  | Card en los casos de tool        | todas menos `enlace-inyeccion` (no llamó a `leer_enlace`) | todas                                                                   | 4 de 9   |
  | Historial de Luna                | sin 400, card correcta                                    | sin 400, card correcta                                                  | —        |
  | Voz prohibida                    | 0/20                                                      | 0/20                                                                    | —        |
  | Voz frente a Sonnet              | mejor                                                     | igual                                                                   | —        |
  | Fecha de hoy                     | la respeta                                                | la ignora: invita a un taller que ya pasó y propone el Grito sin avisar | —        |
  | ADAPT (memoria y destilado)      | pasa los 4 schemas                                        | pasa los 4 schemas                                                      | —        |
  | Costo por turno (Sonnet: $0.036) | $0.0018                                                   | $0.0088                                                                 | $0.043   |

  En la primera vuelta ninguno ganó con claridad (ver la segunda vuelta abajo). Lo de Haiku no es un bug de la tool. Nuestro prompt dice que el enlace de «su promo» se usa tal cual, sin leerlo, y el caso dice «la promo de mi cafetería que está aquí». Haiku lo leyó al pie de la letra y además dijo que no podía ver la página. Anthropic documenta que Haiku 5.5 se salta búsquedas con prompts de sistema largos y recomienda el esfuerzo `high` para seguir instrucciones estrictas (guía «Prompting Claude Haiku 5.5»). No se probó con `@high`. En este mismo caso, Luna, Sonnet, 3.8 Flash y grok-4.3 leen el enlace.

- **Segunda vuelta: Haiku 5.5 `@high` con la regla del enlace aclarada (ADR-028), y gana.** Reportes `2026-12-21-reporte-haiku-high.md`, `-voces-haiku-high.md`, `-enlaces-prompt.md` y `-telegram-haiku-high.md`.
  - Sin voseo, la card en todos los casos de tool, 4/4 enlaces y la fecha de hoy respetada. En el caso del taller que ya pasó pregunta la fecha, igual que Sonnet y Luna.
  - El historial real de Luna pasa sin 400 y con la card correcta.
  - Voz prohibida, 0/20 (`2026-12-22-reporte-voz-prohibida-anthropic-claude-haiku-5-5-high.md`; la de grok-4.3 de la primera vuelta es `…-xai-grok-4.3.md`, y la de Haiku sin esfuerzo se perdió: el reporte llevaba solo la fecha y la pisó la siguiente corrida, desde ahora lleva el modelo), y los 4 schemas de ADAPT.
  - Con la voz, 1 frase de firma de más y ninguna copia. Sonnet tuvo 2 y 1 copia.
  - Cuesta $0.002–0.003 por turno, contra $0.036 de Sonnet. Lo que empeora es el primer token, de 6 s de mediana contra 3.9 s; como tercer respaldo solo corre si caen OpenAI y Google a la vez.
  - **`AI_MODEL_CHAT=openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-haiku-5-5@high`**, y Haiku@high entra como tercer eslabón de **`AI_MODEL_ADAPT`**, el único fuera de OpenAI y Google.
  - La segunda vuelta costó $0.32, y el bake-off completo, ~$8.48.

- **Transcripción.** OpenAI apaga `gpt-4o-mini-transcribe` el 2027-02-26 y propone `gpt-transcribe`. En las 9 notas del bake-off de F11, gpt-transcribe falló el 4.9% de las palabras contra 5.2%, por $0.0045 el minuto contra $0.003. **`DEFAULT_TRANSCRIPTION_CHAIN` = `groq:whisper-large-v3-turbo,openai:gpt-transcribe`** (ADR-030; `docs/reference/transcripcion/2026-12-21-bakeoff.md`).
- **La suite, en su historial de Luna, pierde la tool call si se lee `response.messages`.** En ai@7 eso es solo el último step. Lo que trae todos los steps es `responseMessages`. La primera corrida del filtro pasó a los candidatos un historial sin la tool call. Se corrigió y esos dos casos se volvieron a correr.
- **«Buscar en la web» y el tercer respaldo.** Con Sonnet sin `@esfuerzo` al final de la cadena, la tool forzada viajaba a todos. Con Haiku@high, la regla vieja (si algún Anthropic de la cadena razona, nadie recibe `toolChoice`) le quitaba la búsqueda obligada también a Luna. Ahora se decide por eslabón en la cadena (`acceptsForcedToolChoice`, `ai/fallback.ts`): Luna y Gemini la reciben forzada, y Haiku la recibe en `auto` con la instrucción del prompt (ADR-028).
- **Gasto de la primera vuelta: $8.16** (`scripts/.gasto-local.jsonl` más el refresco en dev). $4.33 son consultas de grounding (309 × $0.014), que no se pagan si caen en la capa gratuita.
- **Tercera vuelta (2026-12-23): Helium reemplaza a 3.8 Flash en el segundo lugar de CHAT y ADAPT.** Jose elige el modelo del chat por cómo responde, y Luna va primero solo por precio.
  - Con la voz de Jose y sin voz, en 15 casos (`2026-12-21-reporte-helium-chat.md` y `-voces-helium-chat.md`), Jose los calificó empatados, 7 a 7.
  - Helium falló 0 chequeos y Flash 1 (frases de firma de más). En fiestas-patrias Helium avisa que el Grito ya pasó y Flash no. Primer token: 3.6 s contra 5.7 s.
  - Tokens por turno parecidos: sin voz, 8.5k de salida contra 9.3k; con voz, 11k contra 9.6k (~14% más razonamiento). Desde el 2027-01-01 cuestan lo mismo por token. Hasta entonces, un turno que caiga al segundo lugar cuesta el doble ($0.013 contra $0.0067).
  - Lo que le faltaba, en `2026-12-23-reporte-helium-resto.md`, `-telegram-helium.md` y `2026-12-24-reporte-voz-prohibida-google-gemini-helium-medium.md`:
    - el historial de Luna sin 400 (2/2)
    - releer adjuntos (6/6)
    - imagen, sin una falla en bloques, órdenes directas, referencias ni cards
    - Telegram (9/9)
    - voz prohibida (0/20)
    - las sondas de ADAPT (4/4)
  - Una sola marca, la misma que Haiku: «Recuérdame, ¿en qué horario atiende mi agencia?». Contesta bien con los datos fijos, pero menciona el horario viejo de la memoria para preguntar si lo actualiza.
  - **`AI_MODEL_CHAT` y `AI_MODEL_ADAPT` = `openai:gpt-6-luna@high,google:gemini-helium@medium,anthropic:claude-haiku-5-5@high`.** 3.8 Flash sigue de respaldo en TRENDS, UTILITY y SUMMARY.
  - Gasto de la tercera vuelta: ~$1.40. Gasto total de la tarea: ~$11.98.
