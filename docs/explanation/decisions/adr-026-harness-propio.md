# ADR-026 · Harness propio sobre AI SDK

**Decisión:** Presencia arma su propio _harness_ de agente sobre el Vercel AI SDK, y no adopta un framework de agentes (Mastra, OpenAI Agents SDK, LangGraph). Los frameworks se estudian **como referencia** antes de construir cada pieza.

Un harness es todo lo que rodea al modelo para que haga trabajo real. En nuestro caso, la línea queda así:

| Pieza                                     | Quién la pone | Dónde                                                                                |
| ----------------------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| Loop de agente (modelo → tool → modelo)   | AI SDK        | `streamText` + `stopWhen` en `chat/chat.service.ts`                                  |
| Tool calling y validación de input        | AI SDK        | `tool()` con schemas Zod (ADR-005)                                                   |
| Streaming al navegador                    | AI SDK        | `pipeUIMessageStreamToResponse` (ADR-006)                                            |
| Abstracción de proveedores                | AI SDK        | `createProviderRegistry` (ADR-004)                                                   |
| Respaldo entre proveedores, timeouts      | **Nuestro**   | `ai/fallback.ts` (ADR-004, addendum F10.7)                                           |
| Qué ve el modelo en cada turno (contexto) | **Nuestro**   | `history-window.ts`, `context-diet.ts` (ADR-006)                                     |
| Adjuntos: qué viaja y cuándo (F10.9)      | **Nuestro**   | `attachment-context.ts`, `AttachmentsService.materialize` (ADR-006, addendum F10.9)  |
| Compactación de chats largos              | **Nuestro**   | `chat_summaries`, job `chat.compact` (ADR-006, addendum F10.8)                       |
| Memoria entre chats                       | **Nuestro**   | `memory_chunks` + pgvector, tool `buscar_en_memoria` (ADR-004, addendum F10.8)       |
| Resumen de memoria                        | **Nuestro**   | `memory_entries`, job `memory.distill` (ADR-006, addenda F12.7 PR6 a PR7a-2)         |
| Memoria estructurada del usuario          | **Nuestro**   | Voz de marca ([doc de producto](../product/presencia-configuracion-voz-de-marca.md)) |
| Sesiones y persistencia                   | **Nuestro**   | `chats`, `messages` con RLS (ADR-003)                                                |
| Cobro por uso                             | **Nuestro**   | Ledger de créditos (ADR-012)                                                         |
| Telemetría de gasto                       | **Nuestro**   | `ai_usage_events` (ADR-004, addenda F4.5 y F9.8)                                     |
| Trabajo en segundo plano                  | **Nuestro**   | pg-boss (ADR-008)                                                                    |

## Razón

**Lo que nos diferencia no viene en ningún framework.** El valor de Presencia está en las piezas de abajo de la tabla: el contexto que entiende las cards como publicaciones vivas, el cobro en la misma transacción que el mensaje, el aislamiento por RLS, la Voz de marca y la cadena de respaldo que solo admite modelos que pasaron la suite cultural. Un framework trae versiones genéricas de esas piezas, y habría que pelear contra ellas para tener las nuestras.

**Lo genérico ya lo tenemos de un tercero.** El loop, las tools, el streaming y los proveedores son del AI SDK. No estamos reinventando el agente: estamos construyendo la capa de producto encima de uno.

**Lo evaluado (2026-10-09), y por qué no:**

- **Mastra.** Es el más compatible (está construido sobre el AI SDK) y trae memoria por capas: mensajes recientes, búsqueda semántica con pgvector, _working memory_ y _observational memory_. Pero guarda sus hilos y mensajes en tablas propias (`mastra_threads`, `mastra_messages`) que aíslan por un filtro `resourceId`, no por RLS de Postgres (choca con ADR-003). Su compactación no sabe qué es una card ni cuánto cobrar por resumir. Adoptarlo sería reescribir el chat, el SSE y el store de la web para obtener piezas que ya existen.
- **OpenAI Agents SDK.** Centrado en OpenAI: su compactación (`responses.compact`) solo funciona con modelos de OpenAI, y nuestra cadena cae a Gemini y a Claude. Los otros proveedores entran por un adapter de extensión.
- **LangGraph.** Ejecución durable por grafos, con checkpoints y aprobación humana. Resuelve flujos de días con pausas; nuestros turnos son de 7 pasos como máximo (5 hasta F10.10).

**Qué se toma de ellos como referencia** (cada pieza nueva de harness empieza por ver cómo la resolvieron):

- **Resúmenes por bloques** que se agregan en vez de reescribirse: _observational memory_ de Mastra y CliffCompaction (no resumir resúmenes; la caché del prefijo sobrevive).
- **Tracing por run y por paso:** el modelo Trace → Span del OpenAI Agents SDK.
- **ContextBuilder** con nombre propio: "almacenamiento ≠ memoria ≠ contexto".
- **Umbral de compactación por costo, no por ventana:** Mastra comprime a los 30k tokens; nosotros a los 40k (ADR-006, addendum F10.8). Claude Code y Codex compactan cerca del 60–90% de la ventana porque son agentes de código con mucho estado vivo, que no es nuestro caso.

## Tracing (F10.8.1 PR3)

Cada turno de chat tiene un `runId`. Se registra en tres lugares:

- **`ai_run_steps`** (nueva): un renglón por paso de modelo y por tool, con tiempo, tokens y caché.
- **`messages.run_id`**: la respuesta que produjo el turno.
- **`ai_usage_events.run_id`**: el turno mismo y todo lo que dispara (búsqueda de memoria, título, compactación, indexado). Los jobs reciben el `runId` en su payload.

Se captura con los callbacks del AI SDK (`onStepStart`, `onStepFinish`, `experimental_onToolCallFinish`, `onAbort`), sin OpenTelemetry. Los pasos se juntan en memoria (`ai/run-trace.ts`) y se escriben juntos al final, una sola vez. Es el modelo Trace → Span del OpenAI Agents SDK, reducido a lo que necesitamos: responder "¿qué paso tardó?" y "¿cuánto salió de caché?". Se lee con `pnpm --filter @presencia/api traza`.

Un turno cortado por el creator no se cobra ni deja fila de uso (hueco conocido desde F4.5), pero ahora sí deja traza: así se ve cuánto tardó antes del corte.

## Cuándo reevaluar

Este ADR se reemplaza (no se edita) si aparece alguno de estos casos:

- **Flujos durables con aprobación humana:** un agente que planea y programa una semana entera, se detiene a esperar que el creator apruebe y sigue al día siguiente. Ahí LangGraph o los workflows de Mastra ahorran construir checkpoints.
- **Subagentes:** un agente que delega en otros (por ejemplo, uno que investiga tendencias mientras otro redacta).
- **Un canal que exija otro runtime** (por ejemplo, voz en tiempo real).

## Descartado

- **Una interfaz `AgentRuntime` para cambiar de runtime** (propio, Agents SDK, Mastra). YAGNI: no hay un segundo runtime en el plan, y la costura que importa ya existe en el `LanguageModel` del AI SDK.
- **Adoptar un framework "para no mantener" la memoria y la compactación.** Lo que se ahorra en mantener se paga en migrar datos, en perder RLS y en adaptar el framework a las cards y al cobro.

## Fuentes

- [Mastra: Observational Memory](https://mastra.ai/blog/observational-memory) y [Memory overview](https://mastra.ai/en/docs/memory/overview).
- [Mastra: PostgreSQL storage](https://mastra.ai/reference/storage/postgresql).
- [OpenAI Agents SDK: OpenAIResponsesCompactionSession](https://openai.github.io/openai-agents-python/ref/memory/openai_responses_compaction_session/).
- [Compactación en Codex CLI, Claude Code y OpenCode](https://codex.danielvaughan.com/2026/04/14/context-compaction-deep-dive-codex-cli-claude-code-opencode/).
- [CliffCompaction (arXiv 2609.26779)](https://arxiv.org/abs/2609.26779).
- [Chroma: Context Rot](https://research.trychroma.com/context-rot).
- [Mem0: cómo funciona](https://docs.mem0.ai/core-concepts/how-it-works) y [LongMemEval (arXiv 2410.10813)](https://arxiv.org/abs/2410.10813).

## Addendum (F12 PR11a-2b, 2026-12-02): proponer no es ejecutar

**Qué cambió:** el chat tiene su primera tool cuya acción le cuesta al creator y no la decide el modelo: `crear_imagen` (`apps/api/src/images/image.tool.ts`). El modelo **propone** una imagen suelta (descripción y proporción) y el creator la genera con un clic, aunque sea días después (ADR-025, addendum F12 PR11a-1). La pregunta de harness era dónde vive esa espera.

**Decisión:** una tool sin efectos más una acción aparte, fuera del loop del modelo.

- `execute` solo arma la propuesta: una llave nueva (`proposalId`, que es el `requestId` del POST), la descripción, la proporción y la fecha. No recibe dependencias, así que no puede tocar la base, cobrar ni encolar. Tope de 2 por turno con un contador en el closure, como `leer_enlace`.
- La parte del mensaje guarda esa propuesta, y la web la pinta como un bloque con "Generar". El clic es un POST normal (`/api/chats/:chatId/image-generations`) que genera y cobra sin turno del modelo.
- `toModelOutput` le da al modelo una línea de estado en lugar del JSON. En el turno de la propuesta dice que todavía no existe y que no diga que ya la generó; en los siguientes, el estado de hoy, que pega la dieta (ADR-006, addendum F12 PR11a-2b).
- Es el patrón de `leer_enlace` (ADR-028): la parte guarda una referencia, el estado vive en su tabla y `toModelOutput` le da forma.

**Por qué no la aprobación del AI SDK.** `needsApproval` en la tool está deprecado y se reemplaza por `toolApproval` en `streamText` (`ai@7.0.127`; `@ai-sdk/provider-utils@5.0.53` `dist/index.d.ts` L2131-2135; `ai` L3753). Sus partes pasan por `approval-requested` → `approval-responded` → `output-denied` o la ejecución. Leído en el runtime (`ai/dist/index.js` L10571): `convertToModelMessages` **descarta las partes en `approval-requested` anteriores al último mensaje del usuario**. Una propuesta sin clic desaparecería para el modelo en cuanto el creator escribe otra cosa, y aprobar ejecutaría la tool dentro de un turno nuevo del modelo. La propuesta tiene que vivir días y generarse sin turno: no cabe ahí.

**Arte previo leído (2026-12-02):**

- **AI SDK `toModelOutput`** (`@ai-sdk/provider-utils@5.0.53` `dist/index.d.ts` L2156-2175; [Tools and tool calling, "Multi-modal Tool Results"](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling); [referencia de `tool`](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool)). El output completo se guarda en la parte; el modelo ve lo que devuelve `toModelOutput`, que corre en `convertToModelMessages` en cada turno. Por eso a `convertToModelMessages` se le pasan las mismas tools (`chat.service.ts`). Es la pieza que se adopta.
- **AI SDK aprobación** ([Tool Execution Approval](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling), [Chatbot tool usage](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage)). Descartada por lo de arriba.
- **OpenAI `image_generation`** ([guía](https://developers.openai.com/api/docs/guides/tools-image-generation)). El modelo decide y genera en el acto, sin paso de propuesta. Se toma la idea de un item con id estable y su prompt revisado para referirlo después sin reenviar bytes (aquí, `proposalId` y la descripción). No se toma que genere sin clic: nada se cobra sin que el creator lo pida (`presencia-biblioteca.md` §4). La generación directa con guarda determinista es el PR 11b.
- **Mastra** ([Agent approval](https://mastra.ai/docs/agents/agent-approval)): `requireApproval`, y `suspend()` / `resumeStream()` sobre un snapshot por `runId`. El run queda bloqueado hasta reanudarlo.
- **OpenAI Agents SDK JS** ([Human in the loop](https://openai.github.io/openai-agents-js/guides/human-in-the-loop/)): `interruptions` y `RunState` serializado. El mismo modelo de run pausado.

Los tres frameworks resuelven "el agente espera a un humano" pausando el run. Aquí el run no espera: termina, y el clic es otra acción. Eso no es el caso de "flujos durables con aprobación humana" de "Cuándo reevaluar": no hay un plan que siga después del clic. Si mañana un agente necesita retomar su propio trabajo después de aprobar, ese sí es el caso.

**Lugar para el 11b (generación directa):** el input queda `{ descripcion, proporcion }`, y el 11b le suma su bandera con una guarda en el servidor; la línea de estado ya sabe decir "generando". Su tope va junto al de las propuestas, en el closure.

## Addendum (F12 PR11b, 2026-12-03): generar sin aprobar, con la cita

**Qué cambió:** Jose probó el 11a por Telegram (2026-12-02): pidió una imagen y solo le llegó la propuesta. `crear_imagen` ahora también **genera sin clic** cuando el creator lo pide. La propuesta sigue siendo el default; la directa es la excepción.

**Quién decide que es una orden: el modelo.** Decisión de Jose: nada de tabla de frases, reglas de idioma ni un clasificador aparte. "¿Me la das?", "¿me ayudas con eso?" o "sí, dale" contestando una propuesta son órdenes. "Estaría padre una imagen…" puede generarse o proponerse. "Dame ideas" y "un post con foto" no generan nada. El prompt suma una excepción a "Proponer no es generar" sin reescribirla (`system-prompt.ts`), y la suite mide la vara (`docs/reference/suite-cultural/2026-12-03-reporte-imagen-directa.md`).

**Lo que verifica el servidor: cosas que no interpretan lenguaje.**

- **La cita.** El input suma `generarAhora`, `pedido` y `propuestaAnterior`. `pedido` son las palabras del creator copiadas de su último mensaje, y `quoteAppearsIn` (`images/direct-quote.ts`, puro) comprueba que aparecen ahí. Normaliza mayúsculas, acentos, espacios y puntuación, y exige palabras completas: "me la das" empata con "¿Me la das?", y "la" no empata dentro de "palabra". Y tiene que ser una frase, no una palabra suelta: mide al menos 8 caracteres normalizados, o la mitad del mensaje si este es más corto. Un "sí, dale" que es todo el mensaje vale, y "¿me la das?" también dentro de un mensaje largo; un "la" o un "dame" sueltos no. Sin ese piso, una página leída o un adjunto que le dijera al modelo `pedido: "la"` pasaba en casi cualquier mensaje (review del PR). Sigue sin interpretar: quien juzga si es orden es el modelo. El "último mensaje" es el texto del último mensaje `user` del historial (el caption en Telegram, la transcripción en una nota de voz; `lastUserMessage`). Lo que frena: que el modelo genere por su cuenta, o porque se lo pide una página leída o un adjunto. La orden tiene que estar en el texto del creator. Sin la cita, queda como propuesta (`sinGenerar: "cita"`).
- **Una directa por mensaje**, con un contador en el closure, igual que el tope de propuestas. Cuenta dentro del tope de 2 bloques por turno. El contador nace con cada turno, así que al rehacer la respuesta la tool también pregunta qué propuestas del chat se mandaron a generar desde ese mensaje (`startedForMessage`: las que van o salieron, por su `created_at` contra el del mensaje). Si ya salió otra, esta no sale, aunque esta vez el modelo vaya por el otro camino (una anterior en vez de una nueva, o al revés). La misma no cuenta: se reusa.
- **La cuota y el tope de 3 en vuelo**, los mismos del clic (`requestDirect` → `requestFromChat`, ADR-025). Sin cuota o en el tope, queda como propuesta y el modelo lo dice (`sinGenerar: "cuota" | "tope"`).
- **Una llave determinista.** El `requestId` de una directa nueva es un UUID derivado de `sha256(chatId:userMessageId)` (`directRequestId`). "Reintentar" la respuesta rehace la tool con el mismo mensaje, encuentra su generación y la reusa si va, ya salió o el creator la borró (ya se cobró). Si falló o la rechazaron, se pide otra.
- **`propuestaAnterior`.** "¿Me la das?" después de una propuesta genera ESA, no una nueva. El id corto que el modelo ve en sus líneas se resuelve contra las propuestas del historial (un prefijo de 8 o más caracteres que empate con una sola), y la generación usa su `proposalId`: el bloque de arriba pasa a "generando" y no nace uno duplicado. El output es `{ proposalId: null, generaPropuesta }`, que la web no pinta, como `limite`. Un id que no resuelve no se adivina: queda como propuesta nueva sin generar (`sinGenerar: "no-encontrada"`) y el modelo se entera.
  - **Solo si es ESA tal cual** (QA en prod, 2026-12-04). Si la `descripcion` o la `proporcion` que manda el modelo no son las de la propuesta, no es la anterior: es una imagen nueva, con su bloque y su llave, y el de antes queda como estaba. Antes la generación usaba la descripción guardada y tiraba la nueva: "quítale los personajes" después de un rechazo volvía a mandar el prompt con los personajes, lo rechazaban otra vez, y el asistente decía que generaba la nueva. La comparación ignora mayúsculas, acentos y puntuación (`isSameImage`): el modelo ve la descripción pasada por `safeName`. Si el modelo parafrasea un "¿me la das?", sale un bloque nuevo con la misma imagen; es el error barato, contra generar otra cosa y decir lo contrario. Un id que no resuelve sigue siendo `sinGenerar: "no-encontrada"`.

**Lo que ve el modelo.** `toModelOutput` de una directa dice que **se está generando y todavía no está lista**: "no digas que ya la generaste". Cada `sinGenerar` tiene su línea, con lo que le toca decir al creator. Una `generaPropuesta` de un turno anterior se lee en pasado; el estado de hoy va en la línea de la propuesta original (ADR-006, addendum F12 PR11b).

**Arte previo leído (2026-12-02):**

- **CaMeL**, "Defeating Prompt Injections by Design" (Debenedetti et al., [arXiv 2503.18813](https://arxiv.org/abs/2503.18813)), §2 y §5.2. Separa el flujo de control, que sale solo de la petición del usuario, del flujo de datos, y adjunta a cada valor su procedencia, que una política revisa antes de una tool con efectos. Se toma el principio: el argumento que autoriza el efecto (`pedido`) tiene que venir del texto del usuario, y el servidor lo comprueba sin preguntarle al modelo. No se toma el intérprete ni el LLM en cuarentena: aquí el único dato que importa es la cita, y comprobarla cuesta un `includes`.
- **OpenAI Agents SDK JS**, tool guardrails ([Guardrails](https://openai.github.io/openai-agents-js/guides/guardrails/)). Una función revisa el input de una tool antes de ejecutarla y puede rechazar la llamada o reemplazar su resultado, sin humano de por medio. Es la forma que se usa aquí: la revisión vive en `execute`, y si no pasa, la tool devuelve la propuesta con su razón en lugar de lanzar. El modelo sigue y lo explica.
- **OpenAI `image_generation`** ([guía](https://developers.openai.com/api/docs/guides/tools-image-generation)), ya citado en el 11a: el modelo genera en el acto. La directa se le parece, con dos diferencias: hay una guarda (la cita) y la imagen no está lista dentro del turno.

**Descartado:**

- **Tabla de frases o reglas por idioma:** Jose no la quiere, y cada creator lo dice distinto.
- **Un clasificador aparte** (otro modelo que decida si es orden): un turno más de latencia y de costo para algo que el modelo del chat ya está leyendo.
- **Aprobación del AI SDK:** ver el addendum del 11a.

## Addendum (F12.7 PR7b, 2026-12-19): cambiar la memoria, con la cita y nombrándola

`actualizar_memoria` (`apps/api/src/chat/memory-update.tool.ts`) es la primera tool que cambia algo que el creator escribió. El modelo decide que se lo pidió; el servidor comprueba que sus palabras lo respalden, con la misma cita del addendum F12 PR11b (`quoteAppearsIn`) y un requisito más.

- **La cita sola no basta.** «Ahora abro a las 9» también está en su mensaje, y no es una orden. Hay dos formas de autorizar el cambio:
  - **Contestar a la pregunta.** `pregunta` tiene que aparecer en la respuesta anterior de Presencia, y esa respuesta, nombrar la memoria. Un «sí» a otra cosa no la cambia. Un «no» tampoco: se busca en el mensaje completo y no en la cita, que la escoge el modelo. Aquí la cita puede ser corta («Sí. Y dame otra idea»).
  - **Ordenarlo.** Las palabras citadas tienen que nombrar la memoria («memoria», «recuerda que», «acuérdate», «anota que», «apúntalo»…), sin negarlo: «no lo guardes en tu memoria» no vale. El verbo solo no basta: «recuerda a mis clientes que abrimos a las 9» pide un post, y «guárdalo», un borrador. Es una lista corta de palabras, que en F12 se descartó para las imágenes. Aquí se acepta (Jose, 2026-12-19) porque el error barato es otro: si falta una palabra, sale una pregunta de más; si sobrara permiso, cambiaría sin avisar algo que él escribió.
- **Si no pasa, no falla:** devuelve `sin_permiso`, y el modelo pregunta. La web no lo pinta como paso (`memoryUpdateShown`).
- **Nunca lanza, y dice qué pasó:** `toModelOutput` contesta en palabras si cambió o no, también en los turnos siguientes. El paso en la web y la línea en Telegram salen del resultado, no de lo que diga el modelo.
- **Guarda por el camino de «Editar»** (`MemorySummaryService.editFromChat`): mismos candados, misma fila nueva que reemplaza a la vieja. Tope de 3 por mensaje, de uno en uno. Cada cambio le da otro id a la línea; si el modelo repite el de antes en el mismo turno, la tool le dice cómo quedó y cuál es el nuevo, para que un segundo cambio no pise al primero.
- **Lo que no cubre.** Una orden escondida en un texto que el creator pega en su mensaje sí está en su mensaje, así que pasa la cita. Ahí solo protege el modelo (caso `memoria-choque-sin-permiso`), y el cambio quedaría a la vista en el paso y en el historial. Una página leída o un adjunto no pueden: su texto no es del mensaje.

## Addendum (pulido post-F12.7, 2026-12-20): la imagen de la que parte, por su id

`crear_imagen` solo aceptaba texto. El modelo veía la foto del creator y la describía, y el generador dibujaba otra. El input suma `referencia` (el id de un adjunto, o el id corto de una imagen que ya se generó en el chat), `usoReferencia` (`editar` | `inspirar`) y `cambiarProporcion`.

- **El modelo nombra, el servidor resuelve.** El id se busca contra este chat: primero las propuestas con imagen (la versión elegida), luego los adjuntos enviados (`findForReference`, por id o por nombre). Los bytes nunca pasan por la tool.
- **Se fija al proponer.** El part guarda la imagen exacta: la miniatura del bloque y lo que recibe el generador son la misma, aunque se genere días después o el creator elija otra versión.
- **Si no la encuentra, no hay propuesta** (`sinReferencia`). No abre bloque, no cobra y no gasta el tope del mensaje, para que el modelo pueda corregir el id. También cuando dice cómo usar una imagen y no cuál. La línea que lee le pide decirlo y no ofrecer otra de cero en su lugar.
- **Si hay duda, se pregunta antes de cobrar** (review del PR). Con el mismo `sinReferencia` y sin costo: dos fotos con el mismo nombre (las de Telegram se llaman todas `foto.jpg`), una imagen que todavía se dibuja, una consulta que falló, una referencia sin `usoReferencia`, o una edición con otra proporción que la de la imagen generada y sin `cambiarProporcion`.
- **Una directa reusada guarda la imagen de la que partió ella**, no la que el modelo nombró al rehacer la respuesta. Si no, «Otra versión» mandaba la orden vieja con otra foto.
- **Las versiones de una imagen son la misma imagen** al generar una propuesta anterior: si el creator elige otra versión después, la propuesta se genera con la que fijó.
- **La proporción de una edición la pone el servidor**, la más cercana a la de la imagen: el modelo no conoce sus medidas. Con `cambiarProporcion` vale la que pidió el creator.
- **Una reciente también trae su id** (`[Adjunto: imagen "…", id: …]`). Antes solo lo traían las que ya habían salido de la ventana.

**Arte previo leído (2026-12-20):**

- **OpenAI `image_generation`** ([guía](https://developers.openai.com/api/docs/guides/tools-image-generation)): `action` es `auto`, `generate` o `edit`, y una imagen anterior se edita por su id. Se toma separar editar de generar y referirse por id. No se toma `auto`: si el modelo se equivoca, aquí tiene que notarse y no salir una imagen distinta.
- **xAI** ([Image generation](https://docs.x.ai/developers/tools/image-generation)): el mismo `action`, y puede editar cualquier imagen de la conversación, adjunta o generada. Es el alcance que se adopta. Biblioteca y los archivos de la carpeta quedan fuera.
- **Google ADK** ([codelab de tools multimodales](https://codelabs.developers.google.com/adk-multimodal-tool-part-1)): la tool recibe el identificador del archivo y no sus bytes, y ese identificador se escribe junto a la imagen en el contexto. Es la forma que se usa aquí.
- **OpenAI, guía de imágenes** ([Image generation](https://developers.openai.com/api/docs/guides/image-generation)): `gpt-image-2` procesa siempre la imagen de entrada en alta fidelidad, sin perilla, y eso cuesta más tokens de entrada.

**Medido con Luna** (`docs/reference/suite-cultural/2026-12-20-reporte-imagen-referencia.md`, 19 casos `imagen-*`, 3 corridas): partió de la imagen correcta, y con el uso correcto, 18 de 18 veces. Con un PDF adjunto no propuso nada y lo dijo, 3 de 3. El único fallo fue de otra regla: «una imagen para otra publicación» se leyó una vez como borrador. **Sin medir:** los respaldos. Las keys de dev de Anthropic y Google no tienen saldo.

**La suite también encontró un error de antes:** con dos `crear_imagen` en el mismo paso, las dos pasaban el tope de una directa por mensaje, porque el contador subía después de un `await`. Compartían la llave del mensaje, así que el asistente decía que iban dos y salía una. Ahora el lugar se aparta antes de esperar nada.

**Descartado:** inferir la referencia en el servidor ("hay una foto en el mensaje, úsala"). Una foto en el chat no quiere decir que la imagen parta de ella.

## Addendum (2026-12-24): el estilo de una imagen del chat, también en un borrador

Las tools de borrador visual y de texto suman `referenciaEstilo` (ADR-005): el id de una imagen de este chat de la que las imágenes de la card copian el estilo. Es la misma regla del addendum del 2026-12-20, «el modelo nombra, el servidor resuelve», y ahora la misma pieza.

- **Un solo buscador.** `findReference` salió de `crear_imagen` a `images/find-reference.ts`, y `chat.service.ts` arma sus fuentes una vez por turno para las dos. «Esta imagen» quiere decir lo mismo en ambas: las propuestas con imagen (la versión elegida) y los adjuntos enviados, por id o por nombre, solo de este chat.
- **Si no la encuentra, la tool termina bien** y lo dice en el output, con qué hacer: no crear otra y explicarle al creator cómo elegirla. `crear_imagen` hace lo contrario, no propone nada, porque ahí reintentar no deja basura.
- **Son tres pedidos que se parecen,** y el prompt de sistema los separa: copiar el estilo de una imagen (`referenciaEstilo`), poner su foto en la publicación («Usar una que adjuntaste») y una foto que solo está en el chat, que no pone nada. La cuarta regla salió de medir: si el borrador ya existe, no se crea otro.
- **No se infiere en el servidor.** Se mantiene lo descartado el 2026-12-20: que haya una foto en el mensaje no quiere decir que se copie.

**Arte previo leído (2026-12-24):**

- **OpenAI, guía de prompts de imagen** ([Image prompting](https://developers.openai.com/api/docs/guides/image-prompting)): «Assign roles to references. Identify each input by number and purpose: subject, style, clothing, or background». Se toma para el prompt del generador, que ahora distingue la imagen del creator de los otros slides (ADR-025). También pide describir aparte el sujeto nuevo, y por eso `imagePrompt` sigue siendo obligatorio al pasar una referencia.
- **Google ADK** (ya citado el 2026-12-20): la tool recibe el identificador y no los bytes.

**Medido (2026-12-24)**, sin generar imágenes: el modelo escribe el borrador y se compara la referencia guardada en la card.

| Pedido, en la app real con la cuenta de dev                   | Bien                                            |
| ------------------------------------------------------------- | ----------------------------------------------- |
| Borradores con el estilo de la imagen que adjunta             | 12 de 12                                        |
| Hay una foto y no habla de su estilo: no la pasa              | 12 de 12                                        |
| «Usa esta foto en el post»: no la pasa y explica cómo ponerla | 6 de 6                                          |
| El estilo de una imagen generada en el chat                   | 6 de 6                                          |
| El estilo de una foto que ya salió de la ventana              | 6 de 6                                          |
| Copiar el estilo en un borrador que ya existe: no crea otro   | 13 de 13 (4 de 6 antes de decirlo en el prompt) |

La suite cultural (`borrador-estilo-*`, 6 casos por 3 corridas, con la memoria de la cuenta de dev) queda en `docs/reference/suite-cultural/2026-12-24-reporte-estilo-del-borrador.md`: 18 de 18. Los `imagen-*` corrieron en el mismo reporte como regresión y partieron de la imagen correcta 18 de 18 veces; los dos fallos que marca son preguntas razonables del modelo (de cuál de sus cafeterías hablar, y cuál de dos imágenes generar primero). Los respaldos de la cadena se midieron aparte, con 2 corridas por caso: Gemini 3.8 Flash, 12 de 12; Sonnet 5.5, 12 de 12.

## Addendum (2026-12-26): el chip como permiso

La generación directa (addendum del 2026-12-03) depende de que el modelo entienda que le están ordenando una imagen, y no deja escoger generador. «Crear una imagen», en el menú ＋, quita las dos cosas: el creator lo prende, ve el chip con su generador, escribe, y al enviar se genera.

- **El permiso es el clic, no unas palabras.** Con `createImage` en el body, `crear_imagen` ya no exige `generarAhora` ni la cita. Lo demás sigue igual: una directa por mensaje (la segunda queda como propuesta), la cuota y el tope de 3 en vuelo. Una página o un archivo no pueden prender el chip, así que la defensa contra una orden ajena no se pierde.
- **Primero puede leer, después está obligado** (`images/force-image.ts`). En los dos primeros pasos el modelo tiene que llamar una tool, pero solo ve `crear_imagen` y las que leen: un archivo de la carpeta, un adjunto, un enlace y la memoria. Después solo queda `crear_imagen`. Las de borrador no están (con `required`, el modelo cumplía con una), ni la búsqueda web, que se cobra aparte y tiene su propio chip.
- **En cuanto la pide, se suelta.** Si no, volvería a llamarla hasta gastar los 7 pasos. Con un input inválido se insiste, hasta 4 pasos. El AI SDK conserva las instrucciones del paso anterior, así que soltarla también las cambia: la nota nueva dice que la imagen ya está pedida y que no haga un borrador que nadie pidió (salió 1 de 3 veces sin decirlo). Si la imagen de partida no se encontró, la tool no dejó nada: también se suelta, pero sin esa nota, para que el modelo la corrija o lo explique en vez de hacer otra desde cero.
- **Con el chip siempre sale una imagen nueva.** Si el modelo nombra una propuesta que ya tiene imagen o que se está dibujando, se genera otra, con su descripción completa y la misma imagen de partida: contestar «ya estaba lista» dejaría sin nada a quien pidió otra, quizá con otro generador. Una propuesta sin generar sí se genera en su bloque.
- **El part guarda el generador del chip**, también si no se pudo generar por cuota o por el tope. Con él arranca el selector del bloque, y con él se genera si el creator dice «¿me la das?» después. Uno que ya no está en la lista del servidor es el predeterminado, no un 400: aquí no hay quien elija otro.
- **El chip vale para un mensaje.** Reintentar, editar y «Continúa» no lo usan, igual que «Buscar en la web». Son excluyentes: cada uno obliga una tool distinta.
- **La tool forzada ya no viaja en el `toolChoice` del AI SDK**, sino en `providerOptions`, y la pone la cadena en cada eslabón (`forceTool`, `ai/fallback.ts`). El SDK revisa la respuesta contra su `toolChoice` y falla el turno si no trae la llamada; no sabe que a Haiku 5.5@high se la bajamos a `auto`, donde contestar con texto es válido. Lo encontró la suite, y le pasaba igual a «Buscar en la web» (ADR-028).

**Arte previo leído (2026-12-26):**

- **OpenAI `image_generation`** ([guía](https://developers.openai.com/api/docs/guides/tools-image-generation)): «To force the image generation tool call, you can set the parameter `tool_choice`». Se toma que el modo imagen obligue la tool. No se toma forzarla desde el primer paso: aquí el dato puede estar en un archivo.
- **AI SDK, control del loop** ([Loop control](https://ai-sdk.dev/docs/agents/loop-control)): `prepareStep` con fases, cada una con sus `activeTools` y su `toolChoice`. Es la forma que se usa.
- **OpenAI Agents SDK** ([PR #263](https://github.com/openai/openai-agents-python/pull/263)): regresa `tool_choice` a `auto` después de ejecutar una tool, porque forzarla «could cause models to get stuck in an infinite tool call loop». Es por qué se suelta.

**Medido (2026-12-26)**, con el generador de mentira y sin generar imágenes. Una corrida está bien si pide una sola imagen, sin preguntar antes ni hacer un borrador.

| Qué                                                               | Bien     |
| ----------------------------------------------------------------- | -------- |
| Luna, suite `chip-*` (7 casos por 3)                              | 21 de 21 |
| Gemini Helium, el segundo de la cadena                            | 21 de 21 |
| Haiku 5.5@high, el tercero                                        | 20 de 21 |
| Luna en la app real, cuenta de dev: 5 frases sueltas por 3        | 14 de 15 |
| Lo mismo, con el precio que solo está en un archivo de la carpeta | 12 de 12 |

- **La que falta en la app real** pidió la imagen y además hizo un borrador. De ahí salió la nota de después de pedirla; con ella, la frase que suena a publicación salió bien 8 de 8 en la suite. En la app no se volvió a medir.
- **El archivo de la carpeta fue lo difícil.** Con la regla dicha de paso, Luna abría el menú 5 de 12 veces; con más detalle, 9 de 12; las demás buscaba en la memoria o dejaba el espacio del precio en blanco (nunca lo inventó). Con una nota aparte, al final y solo si la carpeta tiene archivos (`FOLDER_FILES_NOTE`), 12 de 12. Ofrecer la memoria hasta el segundo paso no ayudó (8 de 12) y se quitó.
- **Se comparó con forzar la imagen desde el primer paso.** En los 6 casos sin archivo empatan, 18 de 18 cada una. Con archivo esa variante no se midió: no puede abrirlo.
- **Lo que falla en Haiku** es que a veces contesta con texto, porque recibe la tool en `auto`. El turno sale, sin imagen.
- El reporte de Luna queda en `docs/reference/suite-cultural/2026-12-26-reporte-crear-imagen.md`. Los casos `imagen-*`, sin chip, corrieron como regresión: 19 de 19.

## Addendum (F12.9 PR1, 2026-12-27): los cambios en la app

«Proponer no es ejecutar» deja de ser solo de las imágenes: es la regla de todo cambio que el asistente haga en la app, y tiene su propio ADR (ADR-033). Lo que comparten: la tool guarda una propuesta, el clic corre fuera del loop, y el modelo decide si el creator lo pidió, con su cita. Lo que cambia: si en esa respuesta el modelo leyó algo de fuera (una página, un archivo), la cita ya no alcanza y decide el botón, porque ese texto puede traer órdenes.

## Addendum (F12.9, 2026-12-27): lo reenviado no son palabras del creator

La cita comprueba que las palabras están en el último mensaje, no quién las escribió. Un mensaje que el creator reenvía a su bot de Telegram quizá es de un cliente, así que con la marca de `chat/forwarded.ts`:

- **`actualizar_memoria`** contesta `sin_permiso`, y el asistente le pregunta. El «sí» del creator, ya escrito por él, vale.
- **`crear_imagen`** deja la propuesta con su botón, sin cobrar. «Crear una imagen» del menú ＋ sigue valiendo: ese lo prende el creator.
- **El Resumen de memoria** (ADR-006, addendum F12.7 PR6) no lee ese intercambio. Lo que un cliente cuente en un reenviado no se anota solo; si importa, el creator lo dice con sus palabras. La búsqueda entre chats sí lo encuentra, como parte de la conversación.

Cuenta igual un archivo de audio, porque el que se comparte desde otra app llega sin decir que es reenviado. Una nota de voz grabada en el chat es del creator.

Límites que se aceptan, porque fallan hacia preguntar de más:

- **Confirmar un reenviado sin repetir el dato** («sí, ese es mi horario, recuérdalo») no garantiza que se anote: el resumen lee ese «sí» y su respuesta, no el reenviado. Pasárselo con una etiqueta dejaría la protección en manos del modelo, y habría que medirlo.
- **Lo que el creator escribe junto a un archivo de audio** va en el mismo texto que la transcripción, así que tampoco cuenta como suyo: la imagen queda propuesta y la memoria pregunta.

## Addendum (F12.9 PR6, 2026-12-27): generar la imagen de un borrador sin otro clic

`generar_imagenes` pide las imágenes que le faltan a un borrador con el mismo `ImageGenerationService.request` de su botón, y **gasta cuota sin otro clic si el creator lo pidió.** Es la misma regla que la imagen directa: el modelo decide si lo pidió, y el servidor comprueba la cita. Lo que cambia es de dónde sale el permiso: es una acción con «Siempre» de fábrica (ADR-033), así que se puede apagar en Configuración › Herramientas.

- **Deja tarjeta, con cuántas son y qué porcentaje gastan,** si en esa respuesta leyó una página o un documento, o si el mensaje es reenviado. Una foto en el mensaje no la obliga: «esta de portada y las demás genéralas tú» es un solo pedido.
- **Rehacer la respuesta no genera otra vez** (`once`), y nunca se gastan más de las que decía la tarjeta.
- **Pide lo mismo que el panel:** `missingImageRequest` vive en `packages/shared` y la usan los dos.
- **`CardChangeEvents`:** el aviso de que una card cambió llega también a quien no es una pestaña. Telegram lo usa para mandar la imagen al terminar (ADR-030).
