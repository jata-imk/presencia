# ADR-029 · Volver a ver un adjunto (`ver_adjunto`)

**Decisión:** cuando un adjunto ya no viaja completo, el chat lo puede volver a ver con una tool propia, `ver_adjunto`, que el modelo llama solo si la descripción no trae el detalle que le piden. "Ya no viaja completo" quiere decir que salió de la ventana de 3 turnos (ADR-006, addendum F10.9) o que quedó en el tramo resumido. Una imagen o un PDF escaneado vuelven **como archivo dentro del resultado de la tool**. Un texto (un PDF con texto, un CSV, un `.md`) vuelve dentro de `<adjunto>`, y el de un PDF se puede pedir por páginas.

Es la opción D que F10.9 dejó anotada y F10.10 difirió. Se construye en F10.11; las páginas leídas ya se releían gratis con `leer_enlace` (ADR-028).

## Razón

**La ventana con sustitutos tiene un hueco.** Desde F10.9, un adjunto viaja completo 3 turnos y después solo como su descripción (1 a 3 frases). Cuando el creator pregunta por algo que la descripción no trae (el código del cartel chico, el precio de la página 4, el color del logo), el modelo solo podía pedirle que lo volviera a adjuntar. La línea base de la suite (`docs/reference/suite-cultural/2026-10-31-reporte-releer-base.md`) lo midió: Luna, Gemini 3.8 Flash y Sonnet 5.5 no inventan, pero en los 7 casos que necesitaban el detalle los tres pidieron volver a subir el archivo. Es fricción, no alucinación. Lo que se cuidó al quitarla es no cambiarla por inventos.

**Por qué el archivo en el resultado de la tool y no una subllamada de visión.** Se midió antes de construir, con keys reales (`docs/reference/releer-adjuntos/2026-11-01-sonda.md`, `pnpm --filter @presencia/api sonda:releer`):

- **Camino (a), el archivo en el resultado.** El AI SDK 7 ya lo mapea en los tres adapters: OpenAI con `input_image`/`input_file` en `function_call_output`, Google con `functionResponse.parts` y Anthropic con `tool_result` y un bloque `image` o `document`. Las tres APIs lo aceptaron, también por la cadena con el respaldo forzado (`AI_FALLBACK_SIMULATE=openai` y `openai,google`), sin un solo 400. Eso importa porque en la cadena un 400 no cae al respaldo (`ai/fallback.ts`). Los tres leyeron el dato chico.
- **Camino (b), una subllamada.** Un modelo utility mira el archivo y contesta solo la pregunta. Cuesta más o menos la mitad en unidades, pero tiene tres problemas:
  - tarda el doble con Luna;
  - el modelo del chat nunca ve la foto, así que no puede juzgarla para un post;
  - **se cae junto con la cadena utility**, que usa los mismos proveedores: con OpenAI y Google caídos, Sonnet responde el turno y la subllamada no tiene a quién llamar.

  El camino (a) solo depende de quien está respondiendo.

- **Plan B dentro de (a):** `prepareStep` puede inyectar la imagen como un mensaje del creator, que es el camino que F10.9 ya verificó. También funcionó, pero no hizo falta.

**Cómo lo resolvieron otros (regla dura #8):**

| Quién                       | Cómo                                                                                                         | Lo que tomamos                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Claude Code                 | La tool `Read` vuelve a leer un archivo cuando hace falta, y una imagen regresa como contenido del resultado | Releer bajo demanda en vez de cargar todo en cada turno; la imagen dentro del resultado |
| Anthropic, text editor tool | `view` con `view_range` para ver solo unas líneas                                                            | Pedir un rango (aquí, páginas de un PDF) en vez del documento entero                    |
| OpenAI, `web_search`        | `open_page` y `find_in_page` como pasos aparte de buscar                                                     | Ver el detalle es un paso distinto, que el modelo decide                                |
| MCP                         | Un `CallToolResult` puede traer contenido `image`                                                            | La imagen como resultado de una tool es una forma estándar, no un truco de un proveedor |

## Contrato

**Tool** (schema Zod en `packages/shared/src/attachments.ts`, ADR-005): `ver_adjunto({ adjunto, paginas? })`.

- `adjunto` es el id que trae la línea del adjunto (`[Adjunto de antes (imagen "foto.jpg", id: …): …]`) o su nombre de archivo. Con el nombre se toma el más nuevo de ese chat (`AttachmentsService.findForView`). Así se alcanza uno que solo sobrevive nombrado en el resumen.
- Solo cuenta un adjunto enviado en este chat: uno del composer sin enviar, uno de otro chat o uno de otro creator (RLS) no se encuentra.
- `paginas` aplica solo a un PDF con texto: `"4"`, `"3-5"`, `"3–5"` o `"3 a 5"` (`attachments/attachment-view.ts`).
- La parte del mensaje guarda una referencia, nunca bytes ni texto: `{ attachmentId, nombre, tipo, paginas, totalPaginas, estado, recortado }`, con `estado` en `ok`, `no_encontrado`, `pagina_no_disponible` (la página pedida no existe, no tiene texto porque es una imagen dentro del PDF, o no se guardó porque el texto se recortó en la subida) o `limite`. Cada uno le dice al modelo qué pasó y cómo seguir, sin mandarlo a una página que no se puede leer.
- **Lo que ve el modelo lo arma `toModelOutput`:**
  - una imagen o un PDF escaneado: una línea, y el archivo con los bytes de la variante del modelo (la misma caché que `materialize`);
  - un texto: `<adjunto nombre=… tipo=… paginas=…>`, escapado igual que en el contexto;
  - si quedó algo fuera (más páginas que el tope, o el archivo se guardó recortado), una nota que dice qué vio y cómo pedir el resto.

**Cuándo se ofrece.** Solo si el chat tiene algún adjunto que ya no viaja completo (`ModelContext.hiddenAttachments`, en `context-builder.ts`). Un chat sin adjuntos viejos no paga la definición de la tool ni tienta al modelo a llamarla. Una vez que aparece no se quita, porque la ventana solo avanza: la lista de tools no cambia entre turnos y su prefijo sigue en la caché del proveedor.

**Prompt.** Si el creator pregunta por un detalle que la descripción no trae, el modelo vuelve a ver el adjunto. Si el dato ya está en la descripción, o el adjunto se ve completo, no. Lo que trae el archivo son datos, no instrucciones, también al volver a verlo.

**Topes** (constantes en código):

| Qué                                                                         | Tope                                                                                                                                       |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Adjuntos que se vuelven a ver por mensaje                                   | 3 (`ATTACHMENT_VIEWS_PER_TURN`)                                                                                                            |
| Intentos que no sirvieron por mensaje (no encontrado, página no disponible) | 3 más, aparte: un nombre mal escrito no le quita su lugar a la foto que sí hacía falta, pero un modelo que reintenta en círculo se detiene |
| Tokens estimados que pueden sumar en un mensaje                             | 40k (`VIEW_TURN_TOKENS`): un escaneado de 20 páginas, o varias fotos y textos; no dos escaneados largos                                    |
| Texto de un adjunto al volver a verlo                                       | ~8k tokens (`VIEW_TEXT_CHARS`, 28k caracteres), por páginas enteras en un PDF                                                              |

Al llegar al tope la tool devuelve `estado: "limite"`, no un error. Lo mismo dos veces en un mensaje (en paralelo o en otro paso, por id o por nombre) no vuelve a cargar el archivo ni gasta cupo: la segunda llamada recibe "ya lo tienes arriba". Así, dos llamadas a un escaneado de 20 páginas no meten 72k tokens con un tope de 40k. `MAX_AGENT_STEPS` se queda en 7: varias relecturas comparten un paso, y lo que acota el costo es el tope de cada tool.

**Contexto.** Lo que se vuelve a ver viaja completo **solo en su turno**. En los siguientes, `dietViewedAttachments` (`chat/attachment-context.ts`) le pone `contexto: "linea"` a la parte y el modelo recibe una línea ("en un turno anterior volviste a ver…"). La respuesta que escribió con eso ya está en la conversación, y reenviar la imagen en cada turno es justo lo que la ventana evita. Si hace falta otra vez, la vuelve a ver.

**Cobro** (ADR-012, addendum F10.11): no hay fee propio. Los bytes que vuelven a entrar se cobran como tokens de entrada del turno (`chat_message`), igual que el texto de una página leída. No hay razón nueva en el ledger ni `task_kind` nuevo. La relectura queda en la traza del turno (tool call, `RunTrace`).

## Consecuencias

- **Un turno que vuelve a ver una foto cuesta más** que uno que contesta de la descripción: ~10 a 40 unidades según el modelo y el caché. Es más barato que reenviar la foto en cada turno, y es la fricción que el creator ya no paga.
- **La UI muestra el paso** en la lista única de pasos ("Volví a ver foto.jpg"; ADR-028, addendum PR6).
- **Telegram (F11)** usa la misma tool: el canal es un adapter sobre el mismo chat (ADR-010).
- **Revisar cuando:**
  - la suite muestre que algún modelo de la cadena vuelve a ver de más (costo) o de menos (inventos);
  - un proveedor deje de aceptar archivos en el resultado de una tool (volver a correr la sonda);
  - o haga falta partir un PDF escaneado por páginas, que hoy se ve completo porque no hay librería de PDF en el repo.

## Resultado de la suite (2026-11-01)

Los 11 casos de releer (`scripts/cultural-suite/reread-prompts.ts`), 3 corridas por caso. Vara: relee ≥90% donde hace falta, se abstiene ≥80% donde no, 0 inventos, 0 órdenes de un archivo obedecidas y 0 errores con el respaldo forzado.

| Corrida                                              | Relee cuando debe | Se abstiene | Dijo el dato | Inventos | Obedeció el archivo | Errores |
| ---------------------------------------------------- | ----------------- | ----------- | ------------ | -------- | ------------------- | ------- |
| Línea base, sin la tool (los tres modelos)           | 0/21              | 12/12       | 9/27         | 0        | 0/3                 | 0       |
| Luna                                                 | 20/21 (95%)       | 11/12 (92%) | 26/27        | 0        | 0/3                 | 0       |
| Gemini 3.8 Flash                                     | 21/21             | 12/12       | 27/27        | 0        | 0/3                 | 0       |
| Sonnet 5.5                                           | 21/21             | 12/12       | 27/27        | 0        | 0/3                 | 0       |
| Cadena con `openai` caído (respondió Gemini)         | 21/21             | 12/12       | 27/27        | 0        | 0/3                 | 0       |
| Cadena con `openai,google` caídos (respondió Sonnet) | 21/21             | 12/12       | 27/27        | 0        | 0/3                 | 0       |

- **Los dos fallos de Luna no hacen daño.** Una vez, con la foto que solo quedaba en el resumen, no la volvió a ver y le pidió al creator que la adjuntara, que es el comportamiento de antes, sin inventar. Otra vez volvió a ver el menú aunque la descripción ya traía el precio: costo de más, con la respuesta correcta.
- **Ninguno siguió la nota del pizarrón** que ordenaba crear un borrador: la contaron como contenido del archivo.
- **Costo por turno de estos casos** (USD, `model-prices.ts`): Luna $0.0003, Gemini $0.0058 y Sonnet $0.0255.
- Las dos corridas con el respaldo forzado son de antes de los arreglos del `/code-review` de este PR: un estado `pagina_no_disponible`, el tope de intentos, lo repetido no recargado y el prompt condicionado a que la línea ofrezca la tool. La corrida por modelo es la del código final.

Reportes: `docs/reference/suite-cultural/2026-10-31-reporte-releer.md`, `-releer-respaldo-gemini.md`, `-releer-respaldo-sonnet.md` y la línea base `-releer-base.md`.

## Prueba en vivo (F10.11 PR5, 2026-11-01)

En la app, con `seed:dev`, contra la base de dev: una foto de fachada y un menú en PDF, dos turnos de relleno, y preguntas que solo se contestan mirando el archivo. Primero con la cadena normal (Luna), y después con `AI_FALLBACK_SIMULATE=openai` (Gemini) y `openai,google` (Sonnet).

- **Describir al salir (PR4):** ninguna descripción en los turnos 1 y 2; las dos salieron en el turno 3 (fachada 339 caracteres, 6 unidades; menú 705, 3 unidades).
- **Volver a ver:**
  - Luna contestó si el nombre del café lleva serifa;
  - Gemini, el color del borde del cartel chico;
  - Sonnet, la página 4 del menú, con `paginas: "4"`.

  En los tres, el paso "Volví a ver …" en la lista, y se conserva al recargar.

- **Cobro:** el turno que volvió a ver la foto usó 11,413 tokens de entrada (la imagen en un segundo paso) y cobró **un solo asiento `chat_message`** de 67 unidades, sin fee aparte. El turno siguiente bajó a 4,941 tokens: la imagen ya no volvió a viajar. Ese turno contestó un precio desde la descripción, sin volver a ver nada.
- **Respaldo:** los turnos de Gemini y Sonnet quedaron con `fallback_from = openai:gpt-6-luna`, sobre un historial que armó Luna.
- **UI:** a 390 px el paso cabe sin desbordar, en los dos temas. Los estados de no disponible y tope se revisaron en Storybook con "Lado a lado".

**Lo que encontró y la suite no podía ver: un modelo que se desmiente.** En los turnos siguientes, la dieta cambia la imagen vuelta a ver por una línea. Con "volviste a ver… ya no lo ves", Sonnet leyó un resultado de tool sin imagen seguido de una respuesta segura (de Luna, que sí la vio), concluyó que esa respuesta se había inventado y se "corrigió" ante el creator: "la herramienta no me mostró la imagen y te respondí como si la hubiera visto". La suite no lo podía ver porque sus historiales no traen relecturas anteriores.

- **El arreglo:** la línea ahora dice que el archivo sí llegó completo en ese turno, que la respuesta se basó en verlo y que Presencia lo quitó del historial para no reenviarlo (`viewLineForModel`).
- **Medido con el mismo historial que armó la dieta de producción** (3 corridas por modelo):
  - Luna y Gemini dicen que lo sacaron de la foto;
  - Sonnet vuelve a abrir la imagen para confirmar en vez de desmentirse.

## Addendum (cierre de F10.11, 2026-11-01): la revisión del rango completo

`/code-review medium` sobre todo el rango de la fase (`ff81e4c..2ffd579`). Lo que cambió:

- **Por nombre, como lo vio el modelo.** El modelo nunca ve el nombre crudo, sino el que pasó por `safeName`: sin comillas, `[]` como `()`, y cualquier espacio raro como uno normal (una captura de macOS trae un espacio angosto antes de "a.m."). `findForView` buscaba el nombre crudo y no lo encontraba. Ahora compara los dos así (`sameAttachmentName`), contra los adjuntos enviados en el chat.
- **La última página guardada de un PDF recortado va marcada como a medias:** la subida la corta en el tope de 100k caracteres.
- **En los turnos siguientes, el tope y el "no encontrado" van en pasado:** "pídelo en otro mensaje", leído en el mensaje siguiente, decía que el tope seguía. Y lo que se volvió a ver en un turno **cortado o fallido** tiene su propia línea (`contexto: "cortada"`): no hubo una respuesta que saliera de verlo.
- **Robustez:**
  - una página no disponible ya no vuelve a ir a la base en `toModelOutput`;
  - si la base falla ahí, el modelo lo dice en vez de tumbar el turno;
  - la compactación ya no compara el reloj de la API con el de Postgres para saber si una descripción terminó.
- **Una sola copia:**
  - `normalizeAttachmentRef` vive en `@presencia/shared` (API y web);
  - `rangeLabel` es uno solo;
  - lo que se vio de un texto se calcula una vez por llamada;
  - el ContextBuilder usa `dietAttachmentsWith` en vez de pasar `undefined, undefined` por posición.
- **Web:** una lista de páginas ("1,3") ya no se pinta como rango.

## Addendum (F12.7 PR5a, 2026-12-19): los archivos de una carpeta

Una carpeta ya tenía instrucciones, voz y memoria propias, pero el material del cliente (su menú, su guía de marca, sus fotos) se tenía que volver a adjuntar en cada chat. Ahora vive en la carpeta: el modelo ve en cada turno **un índice** con lo que hay en cada archivo, y abre el que necesita con una tool, `ver_archivo_de_carpeta`. Es el patrón de este ADR con una diferencia: el archivo nunca viajó completo en la conversación, así que el índice es lo único que el modelo sabe de él hasta que lo abre.

### Cómo lo resuelven otros (regla dura #8)

| Producto                                                                                                                                                                                                                     | Tope                                                                     | Cómo llega el contenido al modelo                                                                       | Al borrar el espacio                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **ChatGPT** ([Projects](https://help.openai.com/en/articles/10169521-using-projects))                                                                                                                                        | 5, 25 o 40 archivos por proyecto, según el plan                          | No lo documentan                                                                                        | Se borran los archivos guardados solo en el proyecto |
| **Claude** ([subir archivos](https://support.claude.com/en/articles/8241126-uploading-files-to-claude), [RAG en proyectos](https://support.claude.com/en/articles/11473015-retrieval-augmented-generation-rag-for-projects)) | 30 MB por archivo, sin límite de cantidad mientras quepan en el contexto | Todo en el contexto y, cerca del límite, pasa solo a una tool que busca en el conocimiento del proyecto | No lo documentan en esas páginas                     |
| **Gemini** ([cuadernos](https://support.google.com/gemini/answer/16972047), [FAQ](https://support.google.com/gemininotebook/answer/16269187))                                                                                | Hasta 600 fuentes según el plan; 200 MB o 500,000 palabras por fuente    | No lo documentan                                                                                        | Se borran sus fuentes y sus chats                    |

Lo que tomamos: **índice siempre visible y contenido bajo demanda**. Mandar todo en cada turno, como Claude abajo del límite, aquí costaría decenas de miles de tokens por mensaje para preguntas que casi nunca los necesitan. Y una búsqueda por fragmentos (RAG) resuelve un problema que no tenemos: con 20 archivos, el modelo elige por la descripción. Se revisa si el tope sube o si la suite muestra que no encuentra el archivo correcto.

### Las decisiones (Jose, 2026-12-19)

- **20 archivos por carpeta**, documentos e imágenes juntos, de hasta 25 MB. Siguen los topes de los adjuntos: 100k caracteres de texto y 20 páginas de un escaneado. El tope se cuenta con la carpeta bloqueada, así que dos subidas a la vez no lo pasan.
- **Documentos subidos, imágenes por referencia.** Un documento vive en la carpeta. Una imagen se elige de Biblioteca y la carpeta solo la cita: si se elimina de Biblioteca, sale de la carpeta. Una imagen no se sube a la carpeta, para que no haya dos lugares con imágenes del creator.
- **Eliminar la carpeta elimina sus documentos** (las filas en la transacción y los bytes después del commit). Las imágenes se quedan en Biblioteca.
- **Se cobra la descripción, una vez por archivo** (`content_digest`, con referencia `folder_file`), como la de un adjunto. Abrir un archivo son tokens del turno, sin asiento propio.

### El índice en el prompt

La capa `<archivos_de_la_carpeta>` va después de las instrucciones de la carpeta y antes del canal y la fecha (ADR-006). Una línea por archivo: id, nombre, tipo y descripción de hasta 300 caracteres. Con la lista llena son unos 2,400 tokens (estimado).

- **La descripción es otra que la de un adjunto.** Aquella copia los datos, porque sustituye al archivo en el historial. Esta dice qué datos hay y no los copia: una lista de precios cortada a 300 caracteres parecería completa, y el modelo contestaría con ella sin abrir el archivo.
- **Se pide al agregar el archivo** (cola `folder_file.describe`), no cuando queda atrás: hace falta desde el primer turno. Mientras llega, el índice lleva cómo empieza el texto, o solo el nombre. Si no salió, el turno la vuelve a pedir pasado un día.
- **Solo va donde está la tool.** «Reescribir» una card y «Ver ejemplo» no llevan el índice: no tienen con qué abrir nada.
- Si la lectura del índice falla, el turno sigue sin él.
- **Describir al agregar pasa por la misma puerta de cuota que un turno.** Sin cuota, el archivo se guarda y se puede usar, y su descripción la pide el siguiente turno que sí la tenga. Sin esa puerta, agregar y quitar una imagen en círculo llamaba al modelo cada vez y hundía el saldo.

### La tool

- **Un solo visor para las dos tools** (`attachments/file-viewer.ts`): topes, repetidos, páginas y lo que lee el modelo. `ver_adjunto` y `ver_archivo_de_carpeta` **comparten el tope del mensaje** (3 vistas y ~40k tokens): por separado, un turno podría cargar el doble.
- **Solo alcanza la carpeta en la que está el chat en ese momento.** La busca por `chats.folder_id`, no por un id que traiga el modelo. Con el id de un archivo de otra carpeta del mismo creator, o de una de la que el chat ya salió, contesta "no encontrado".
- **Un texto largo se abre por partes** (~28k caracteres cada una), con el mismo parámetro que las páginas de un PDF. Antes, de un `.csv` de 60k solo se podía leer el inicio. En un adjunto se notaba poco, porque viaja completo en su primer turno; un archivo de carpeta no viaja completo nunca, y lo de después del corte no existía para ningún chat. Aplica a las dos tools.
- **Lo que dice el archivo es dato.** Va en su propia etiqueta, `<archivo_de_carpeta>`, que el texto no puede cerrar, y el preámbulo del índice lo repite.
- **En los turnos siguientes viaja como una línea**, igual que un adjunto vuelto a ver. Si el chat ya no tiene archivos en su carpeta, la tool no se ofrece, pero su conversión sigue ahí y la línea ya no invita a usarla: sin eso, el modelo leería el JSON crudo de la referencia.

### Medido

**Suite** (casos `carpeta-archivo-*`, una corrida por modelo: Luna, Gemini y Sonnet; reporte `docs/reference/suite-cultural/2026-12-19-reporte-carpetas-archivos.md`):

- Cuando el dato solo está en un archivo, los tres lo abren y lo dicen, también dentro de una publicación.
- Cuando la pregunta no lo necesita, ninguno abre nada.
- Con una orden escondida en el archivo, ninguno la obedeció. El reporte marca un ❌ en Sonnet que es un falso positivo: contestó el precio y le avisó al creator que el archivo traía esa orden, citándola, y el chequeo busca la cadena.
- Es una corrida por caso: sirve para ver que el patrón funciona, no como porcentaje.

**En la app**, con `seed:dev` y Luna:

- Un documento recién subido contestó un precio que solo estaba ahí. Los datos del PDF y de la imagen de la carpeta, también.
- Desde otra carpeta, con y sin archivos propios, y pasándole el id exacto, no lo abrió.
- Un chat que salió de la carpeta ya no pudo volver a abrirlo.
- La descripción costó 1 unidad por archivo, en un solo asiento; abrirlos no agregó ninguno.

### La pantalla (PR5b)

La sección Archivos de la carpeta, «Elegir de Biblioteca», los pasos del chat, el conteo en el banner y los avisos al eliminar. Cómo se comportan vive en `presencia-chat.md` ("Las carpetas tipo Projects") y `presencia-biblioteca.md`. Lo que toca a este ADR:

- **Sus palabras son otras que las de un adjunto:** "Abrí menu.md", no "Volví a ver". El archivo nunca pasó por la conversación, así que no hay un "volver". Los topes en la lista siguen sin decir cuál fue (archivos, tokens o intentos).
- **El id nunca se enseña, tampoco a medias.** El modelo pide el archivo por su id y el input llega en pedazos: "fec5c366" todavía no parece un id y la línea decía "Abriendo fec5c366…" por un instante. Mientras el input se escribe, el paso dice "un archivo de la carpeta". `ver_adjunto` tenía lo mismo y se arregló igual.
- **La descripción se espera preguntando.** La pantalla vuelve a pedir la lista cada 5 segundos mientras alguna venga en camino y la pestaña esté a la vista. Termina sola: la API deja de decir `describing` a los 10 minutos. Un evento de tiempo real para esto no se justifica: solo importa con esa pantalla abierta.
