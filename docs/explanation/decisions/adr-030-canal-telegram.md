# ADR-030 · Canal Telegram: un tema = un chat, por el mismo turno

> **Aceptado (2026-11-05, F11).** Construido en los PRs #202–#209 y en producción desde el 2026-11-04. Evidencia:
>
> - la sonda con un bot real: `docs/reference/telegram/2026-11-01-sonda.md` (iOS y Desktop) y `-sonda-2.md` (Telegram X en un Android viejo);
> - el bake-off de transcripción: `docs/reference/transcripcion/2026-11-01-bakeoff.md`;
> - la suite cultural con el apéndice del canal: `docs/reference/suite-cultural/2026-11-05-reporte-telegram*.md` (sección "Suite cultural con el apéndice", abajo);
> - la prueba en vivo con la cadena de modelos: `docs/reference/telegram/2026-11-05-prueba-en-vivo.md` (sección "Prueba en vivo", abajo).

**Decisión:** el bot de Telegram es otro adapter sobre el mismo chat (ADR-010). Un mensaje que llega por Telegram entra por **el mismo turno** que la web: la misma cadena de modelos con respaldo, las mismas tools (cards, `leer_enlace`, `buscar_en_web`, `ver_adjunto`), la misma traza y el mismo cobro en el ledger. Lo que cambia es solo la entrada (un update de Telegram en vez de un POST del composer) y la salida (mensajes de Telegram en vez del stream SSE).

**1 tema de Telegram = 1 chat de Presencia.** Desde el Bot API 9.3/9.4 (dic 2025 y feb 2026), el chat privado con un bot puede tener temas:

- **un tema que crea el creator → chat nuevo.** En iOS basta escribir fuera de un tema: Telegram crea uno implícito (`forum_topic_created.is_name_implicit: true`, nombrado con el principio del mensaje), y la app ya lo presenta como "Nuevo chat" / "Continuar último hilo";
- **"Continuar en Telegram" en la web → el bot crea el tema de ese chat** (`createForumTopic`);
- **el autotítulo del chat renombra el tema** (`editForumTopic`). Desktop lo muestra; **la app de iOS no**, ni reabriendo ni reiniciando (sonda, 2026-11-01). Se manda igual: es una limitación de ese cliente;
- **un mensaje sin `message_thread_id` → el último chat de Telegram de ese creator, con `/new` para empezar otro.** Solo llega de clientes sin temas (Telegram X: todo revuelto en un chat, sin tema en el update), porque iOS crea el tema implícito. Es la degradación del modelo de OpenClaw, solo para ellos. "Fuera de tema = chat nuevo" le abriría un chat por mensaje;
- **el bot nunca borra un tema:** `deleteForumTopic` borra también los mensajes del bot que había en él.

## Razón

**Por qué temas y no un chat rodante.** OpenClaw (el asistente personal de referencia de Jose) y Manus (en Telegram desde feb 2026) usan un solo hilo continuo:

- **OpenClaw:** una sesión `main` que va rodando, compartida por todos los canales de DM. `/new` o `/reset` la reinician, y hay cortes opcionales a las 4:00 a.m. (`session.reset.atHour`) o por inactividad (`idleMinutes`). [docs.openclaw.ai/session](https://docs.openclaw.ai/session)
- **Manus:** las tareas se orquestan dentro del mismo hilo.

Para un asistente sin lista de chats eso basta. Presencia sí la tiene: título, carpetas, fijados, y cada chat es un tema con sus cards. Con un hilo rodante, el paso del overview que dice "lo retoma en la web" se rompe: queda un chat eterno con las cards de semanas mezcladas. Jose descartó las variantes con corte automático (2026-11-01) por tres razones:

1. desde Telegram no podría elegir un chat que ya existe en la web;
2. no podría llevar dos conversaciones a la vez;
3. en Telegram siempre vería un solo chat eterno, aunque por detrás se partiera.

Los temas resuelven las tres.

**Streaming y "detener" nativos.** Las piezas de Telegram que reemplazan a sus equivalentes del canal web:

- **El texto que se va escribiendo:** `sendMessageDraft` (9.3; abierto a todos los bots desde la 9.5) y `sendRichMessageDraft` (10.1). La spec cruda dice que el draft es una vista previa efímera de 30 s y que al final se manda el mensaje completo.
- **Detener:** `can_stop` (10.3) muestra el botón, y el update `stopped_message_generation` es el "detener" de la web. Se guarda `stopped` igual (ADR-006).
- **La respuesta final va en HTML** (`sendMessage` con `parse_mode: "HTML"`), no como rich message (decisión de Jose, 2026-11-01). El rich (`sendRichMessage`, 10.1) acepta markdown con tablas, `<details>` y botones, y en iOS y Desktop se ve bien. Pero en un cliente viejo (Telegram X) sale **"Mensaje no compatible"** en lugar de la respuesta, y la API no dice qué cliente usa cada quien. El HTML se vio en los tres:
  - el markdown del modelo se convierte a HTML;
  - las tablas chicas van en `<pre>` alineado y las anchas como lista;
  - el "🎤 Escuché" va en `<blockquote expandable>`;
  - los botones son inline keyboard;
  - lo largo se parte en mensajes de 4,096.
- **Degradación:** los temas, el draft y el detener no existen en Telegram X, pero ahí simplemente no aparecen: el creator recibe la respuesta final igual. El rich es lo único que rompía.
- **Drafts con cuidado:** en la sonda, mandar cada 350 ms dio `429`, y un parcial con una etiqueta abierta (`<details>` cortado) dio `RICH_MESSAGE_CONTENT_REQUIRED`. El draft se espacia (~1 por segundo) y nunca se manda con una etiqueta HTML a medias.
- **Threaded Mode tiene un cargo extra solo sobre las compras con Telegram Stars** (BotFather). Presencia no vende por Stars: no aplica.

**Por qué no un framework de canales.** El Chat SDK de Vercel tiene un adapter de Telegram (`@chat-adapter/telegram`), pero:

- streamea con "publicar y editar" en vez de drafts;
- trata Telegram como conversación a nivel de canal, sin hilos (`lockScope: "channel"`, [guía](https://vercel.com/kb/guide/the-complete-guide-to-chat-sdk)).

Es el mínimo común entre plataformas: perderíamos justo los temas, los drafts y el detener. Se usa grammY (ADR-010) como cliente del Bot API.

**Transcripción de notas de voz.**

- OpenClaw prueba primero el modelo que responde, si acepta audio. Si no, sigue las keys en orden Groq → OpenAI → … y usa una CLI local solo sin keys ([docs.openclaw.ai/audio](https://docs.openclaw.ai/audio)).
- Aquí el audio no puede ir directo al modelo del chat: Sonnet, el último eslabón de la cadena, no acepta audio (desde el 2026-12-21 es Haiku 5.5, que tampoco lo acepta).
- Y la transcripción tiene que quedar como texto del mensaje: se ve en la web, entra a la memoria y la compactación la resume.
- Por eso es un paso propio, antes del turno.
- **Cadena:** `groq:whisper-large-v3-turbo` (~$0.0007/min, mínimo de 10 s por llamada), con `openai:gpt-4o-mini-transcribe` de respaldo ($0.003/min). Desde el 2026-12-21 el respaldo es `openai:gpt-transcribe` ($0.0045/min): OpenAI apaga `gpt-4o-mini-transcribe` el 2027-02-26 (addendum al final).
- **Whisper local en el VPS:** descartado. Son 4 vCores sin GPU compartidos con Postgres y la app; tarda más o menos lo que dura el audio, para ahorrar centavos al mes.
- **Bake-off con 9 notas reales de Jose** (6 guiones con lugares mayas, marcas, precios, anglicismos y muletillas, y 3 improvisadas, una con música fuerte y otra de más de 2 minutos):
  - **Groq:** WER 7.2% y 4.11 de 5 a ciegas; inventó un "¡Gracias!" al final de una nota (la alucinación de Whisper con el silencio); 0.7 s.
  - **OpenAI mini:** WER 5.2–5.7% y 4.67 de 5; no inventó nada; 1.5–2.3 s.
  - Los errores de los dos son sobre todo nombres propios.
- **Jose eligió Groq de principal**, con el texto tal cual y sin filtro de silencio. El público paga en pesos, y ~$1.40 al mes por creator intensivo pesa a esa escala. La diferencia de calidad es chica y el modelo del chat entiende igual. Claude recomendaba lo contrario por la alucinación; queda anotado por si los "¡Gracias!" llegan a molestar en la prueba en vivo. El filtro (`no_speech_prob` de los segmentos) es la salida si pasa.

## Vincular la cuenta (F11 PR3)

- **Deep link con código de un solo uso.**
  1. Configuración genera `https://t.me/<bot>?start=<código>` (`POST /api/telegram/link`).
  2. Telegram le muestra al creator "Iniciar", y el bot recibe `/start <código>` del usuario de Telegram que lo abrió. Es el único momento en que se sabe que esa cuenta de Telegram es de esa cuenta de Presencia.
  - **El código:** 32 bytes al azar en base64url (43 caracteres, dentro del límite de 64 de `start`). Vive 15 minutos y se usa una vez.
  - **Se guarda su sha256, nunca en claro:** quien lea la base no puede vincular su Telegram a otra cuenta.
  - **Un enlace nuevo invalida el anterior,** y nunca pisa un vínculo activo: la condición va en el mismo `ON CONFLICT`. Con una lectura previa, un `/start` canjeado entre la lectura y la escritura quedaba desconectado sin aviso (revisión del PR3).
  - **El vencimiento lo decide también Postgres** (`link_token_expires_at > now()` en el `UPDATE` que activa), no solo el reloj de la app.
  - **Al canjearlo, el hash se queda en la fila activa.** Así, reabrir el mismo enlace contesta "ya conectado". Si un Telegram ya conectado abre un código de otra cuenta, recibe "ese enlace ya no sirve": decirle "ya conectado" haría creer al dueño de ese código que se conectó.
- **Una fila por usuario y canal en `channel_links`** (migración 0059), que pasa por pendiente → activa → revocada y vuelve a pendiente al reconectar.
  - **Un Telegram activo en una sola cuenta,** con índice único parcial sobre las activas: una revocada no bloquea volver a vincular.
  - Si el Telegram ya está en otra cuenta, el bot pide `/disconnect`, y el código no se gasta. Desde el PR7a también se anota en la fila (`link_error`) para que la web lo diga.
  - Dos `/start` simultáneos con el mismo código canjean una sola vez: el `UPDATE` exige que la fila siga pendiente con ese hash.
- **Leer sin tenant con la policy `worker_scan`,** no con funciones `SECURITY DEFINER` como decía el plan. Es el patrón que el repo ya usa y prueba (0017, 0055).
  - El bot no sabe de quién es un update hasta buscarlo: `external_id` → `user_id` y hash del código → `user_id`.
  - Lee en modo barrido (`runWorkerScan`): solo `SELECT`, solo filas pendientes o activas, nunca revocadas.
  - Toda escritura vuelve a entrar con el tenant. `rls.spec.ts` lo prueba.
- **Desconectar:** desde la web (`DELETE /api/telegram/link`, y el bot avisa en Telegram) o con `/disconnect`. Los chats y sus mensajes se quedan: son la historia canónica.
- **Comandos en inglés** (`/start`, `/help`, `/disconnect` y, desde el PR4, `/new`) por convención (decisión de Jose, 2026-11-02). Su descripción en el menú de Telegram y todo lo que el bot contesta va en español.
- **El webhook** (`POST /api/telegram/webhook`, público):
  - compara el `X-Telegram-Bot-Api-Secret-Token` en tiempo constante;
  - contesta 200 en cuanto acepta el update y lo atiende después.
- **Sin tabla de updates para deduplicar,** que el plan proponía. Telegram solo reenvía lo que no aceptamos, y aceptamos antes de atender. Un `update_id` repetido por una respuesta perdida en la red lo frena un recuerdo en memoria de los últimos 500. Lo que no se aceptó, Telegram lo vuelve a mandar.
- **Los avisos de servicio no se contestan.** Telegram también manda como `message` cosas que nadie escribió: "tema creado", "mensaje fijado"… En iOS, escribir fuera de un tema manda dos updates: el aviso `forum_topic_created` y el mensaje. En la prueba en vivo del PR3 el bot contestó los dos, y la respuesta salió doble. Ahora solo se contesta lo que trae contenido del creator (`telegram-message.ts`). Es una lista de lo que sí se contesta, así que un aviso nuevo del Bot API se queda sin respuesta. Desde el PR4, el chat se crea con el primer mensaje real del tema, no con el aviso.
- **El bot vive solo en el proceso `app`** (TelegramModule no está en el worker): el turno se serializa con el candado en memoria de ese proceso. Sin `TELEGRAM_BOT_TOKEN` el canal está apagado y la API arranca igual. Si Telegram falla al arrancar (`init`, `setWebhook`, o el polling se cae con un 409), se reintenta solo a los 5 s, 15 s, 1 min y luego cada 5 min. El menú de comandos es cosmético y no frena el arranque. Apagar el módulo corta un arranque a medias, para que un reload de `tsx watch` no deje un polling huérfano. `env.ts` exige el secret en modo webhook y prohíbe el polling en producción.

## Conversar por Telegram (F11 PR4)

- **Un mensaje de texto entra por el turno de la web** (`ChatService.streamChat`), con `channel: "telegram"` y la zona del creator leída de la base (`users.timezone`; Telegram no trae sesión). La entrega la hace `TelegramSink` (`telegram/telegram-sink.ts`), el `TurnSink` del canal (addendum F11 PR2 de ADR-006).
- **Qué chat recibe** (`telegram_threads`, migración 0060):
  - El primer mensaje de un tema crea el chat; los siguientes caen en él.
  - Un tema con nombre puesto por el creator (`forum_topic_created.is_name_implicit` falso) le da su título al chat, como un renombre: el automático ya no lo toca ni se cobra, y el tema no se renombra. El aviso de "tema creado" llega antes que el mensaje y se recuerda 10 minutos.
  - Sin tema (Telegram X): el chat de la fila sin tema, hasta que `/new` la borra. Dentro de un tema, `/new` explica que basta con abrir otro.
  - Borrar el chat en la web suelta su tema: el siguiente mensaje empieza uno nuevo.
- **El título renombra el tema** (`editForumTopic`). `ChatEvents` (`chat/chat-events.ts`) avisa en el mismo proceso cuando se guarda un título: el automático renombra solo si el tema no tiene nombre del creator, y el que se escribe en la web, siempre.
- **Cómo se ve:**
  - **Mientras corre:** un draft con botón de detener (`sendMessageDraft` + `can_stop`). Empieza en _Pensando…_: con texto vacío Telegram pone su indicador, que en iOS es un globo sin texto durante todo el arranque del modelo (prueba en vivo). Luego muestra el texto o, si todavía no hay, la línea del paso ("Buscando 'café en Mérida'…", "Creando borrador para Instagram…"), con las mismas palabras que la lista de pasos de la web.
    - Se refresca una vez por segundo como mucho, sin encimar envíos, y se reenvía antes de 20 s porque un draft dura 30.
  - **Al terminar:** la respuesta en mensajes HTML (`telegram/telegram-html.ts`), las **fuentes** al final (la misma `webSources` de la web, movida a `packages/shared`), un mensaje por card con su red y el texto recortado, y el botón **"Abrir en Presencia"**.
    - Telegram rechaza un botón de URL a `localhost` o a una IP, así que en dev el enlace va en el texto.
  - **Detenida o fallida:** la nota con **"Reintentar"** (callback `retry:<id del mensaje>` → `regenerateChat`), en el chat de ese mensaje y no en el del lugar: tras `/new`, o con el chat borrado en la web, el lugar ya es de otro chat. El botón se quita al tocarlo.
- **El HTML se arma desde los tokens de `marked`, nunca pegando strings:** cada etiqueta que se abre se cierra, también con el markdown a medias de un draft. Así:
  - lo que Telegram no tiene se traduce: un encabezado es negritas, una lista son viñetas;
  - una tabla de hasta 40 columnas de ancho va en `<pre>` alineada, y una más ancha se vuelve una lista por fila (como `markdown.tables` de OpenClaw);
  - lo largo se corta por bloques en mensajes de hasta 4,096; un bloque que no cabe pierde el formato solo él;
  - si Telegram rechaza el HTML de todos modos, el mismo texto va sin formato.
- **En fila por tema, en memoria:**
  - Dos mensajes del mismo tema se contestan uno tras otro, y temas distintos corren en paralelo. Con más de 3 en espera, el bot pide calma.
  - **El handler nunca espera el turno:** con polling, grammY atiende un update a la vez, y esperar ahí detendría todo, también el botón de detener. **Tampoco lanza:** lo que corre sin que el bot lo espere no puede rechazar suelto (Node mataría el proceso `app`, con la web y el SSE), así que un fallo de la base se le dice al creator y se registra (revisión del PR4). Es el mismo criterio de OpenClaw (una cola por sesión) y del Chat SDK de Vercel (el turno fuera del handler del webhook).
- **Errores antes del turno** (las excepciones de Nest, por status): 402 → sin cuota, con el enlace a Plan; 409 → "estoy terminando otra respuesta"; 404 → el chat ya no existe, o esa respuesta ya no se puede reintentar.
- **Apéndice del canal en el prompt** (`channelInstruction`, `chat/system-prompt.ts`): respuestas más cortas, formato simple, sin botones de la web, y que los borradores llegan con un botón para abrirlos en Presencia. Va después de la voz y antes de la fecha de hoy (addendum F11 PR4 de ADR-006).
- **`@grammyjs/auto-retry`:** un 429 o un 5xx pasajero de Telegram se reintenta solo, con tope corto.
- **Updates que se piden:** `message`, `callback_query` (Reintentar y, desde F12 PR11b, "Generar" de una imagen) y `stopped_message_generation` (detener).
- **Fotos y archivos desde el PR5,** y notas de voz desde el PR6 (secciones siguientes).
- **La web ve el chat nacer:** el aviso en vivo de un chat que la pestaña no conoce lo suma a Recientes (antes se ignoraba). Verificado: el chat de un tema apareció con su título automático en una pestaña abierta antes de crearse.

## Fotos, álbumes y documentos (F11 PR5)

- **Entran como un adjunto de la web.** El bot baja el archivo (`getFile`, `telegram/telegram-files.ts`) y lo sube con `AttachmentsService.upload` (F10.9): las mismas validaciones por contenido, el mismo storage, las mismas partes `file` en el mensaje y el mismo `ver_adjunto` después. El caption es el texto del mensaje, y va después de los archivos, como en el composer.
- **Qué entra:** una foto (el tamaño más grande que trae; `processAttachment` la achica), y un documento PDF, de imagen o `.md/.txt/.csv/.json`.
  - Un documento se revisa por nombre y tipo **antes de bajarlo**: un `.docx` de 19 MB no se baja para rechazarlo.
  - Una foto HEIC mandada "como archivo" recibe "mándala como foto" (como foto, Telegram la convierte a JPEG).
  - Video, sticker, ubicación… reciben "eso todavía no lo leo", sin cobro.
- **20 MB:** es lo que el Bot API deja bajar a un bot (el tope de la web es 25 MB). Si Telegram dice que pesa más, ni se pide; si no lo dice, la bajada se corta al pasarse. El aviso: "súbelo desde la web". La URL de bajada lleva el token del bot, así que nunca va a un log ni a un error.
- **Un álbum es un mensaje.** Telegram manda un update por foto con el mismo `media_group_id`. La primera abre una ventana de 1.5 s (antes de cualquier `await`: con webhook las demás llegan en paralelo), toma su lugar en la fila del tema y resuelve al creator una sola vez (a quien no está conectado, un aviso por álbum, no diez). Las siguientes se suman y reinician la ventana; con 10 (el máximo de Telegram, y `ATTACHMENTS_PER_MESSAGE`) se cierra al instante. Las fotos se nombran `foto-1.jpg`, `foto-2.jpg`… para que el modelo y `ver_adjunto` las distingan.
- **Un archivo que falla se salta con aviso y el resto sigue,** como el chip con error que se quita en la web. Los avisos salen antes de la respuesta. Si ninguno entró, no hay turno ni cobro, aunque traiga caption: el caption hablaba de ese archivo ("resúmelo"), y solo el modelo no tendría qué leer.
- **Se suben sin chat** (`chatId: null`) y el turno los liga al enviar, como en la pantalla de chat nuevo de la web. Si todos fallan, no queda un chat vacío; los que se quedan sin mensaje los borra el barrido de adjuntos al día.
- **Mientras baja:** el draft dice _Leyendo tus archivos…_ con el botón de detener, que ya sirve, y el turno sigue en el mismo draft. Se refresca cada 20 s (un draft dura 30) y el turno no arranca hasta que el último llegó: si no, podía caer encima del _Pensando…_ (revisión del PR5). Detener en ese momento no guarda nada: "Lo detuviste antes de que empezara". Se bajan de 3 en 3, en el orden en que llegaron.
- **El lugar en la fila se toma antes de cualquier `await`**, también para el texto (revisión del PR5): saber de quién es el mensaje va dentro de la fila. Antes, una foto y el texto que la sigue, o dos textos seguidos, podían contestarse al revés según qué búsqueda volviera primero.
- **Un audio** (no nota de voz) se transcribe igual que una nota de voz (PR6). Dentro de un álbum recibe "mándamelos de uno en uno".
- **Aceptado, sin arreglo:** un "detener" justo mientras se crea el chat (una transacción de milisegundos) deja ese chat vacío; y una foto de un álbum que llegue más de 1.5 s después de la anterior abre otro mensaje. Con webhook, Telegram manda el álbum junto y solo reenvía lo que no aceptamos con un 200.
- **Foto sin caption y el texto aparte son dos turnos** (decisión de Jose, 2026-11-02): cada mensaje de Telegram es uno, igual que en la web. Se descartó esperar unos segundos un texto que acompañe a la foto: retrasaría toda foto sin caption.
- **413** (los archivos del mensaje pasan del presupuesto de 60k tokens, F10.9): "mándamelos en mensajes separados".

## Notas de voz y audios (F11 PR6)

- **La transcripción es el texto del mensaje del creator,** por el mismo turno:
  - el título, la memoria y la compactación la leen sin cambios;
  - `messages.voice_seconds` (migración `0061`) guarda cuánto duraba, y la web la recibe como `metadata.voice` y pinta "Nota de voz · 0:42" (PR7a);
  - el caption de un audio va después de la transcripción.
  - **El audio no se guarda.**
- **Qué entra:** `voice` y `audio` sueltos (`voiceOf`, `telegram/telegram-files.ts`).
  - Telegram manda un mp3 o un m4a como `audio`, con duración.
  - Un audio "como archivo" sigue el camino de los archivos y recibe su aviso.
  - La video-nota y el video no se leen.
- **Antes de bajar nada,** con lo que trae el update:
  - más de 10 minutos (`MAX_VOICE_SECONDS`) → aviso;
  - más de 20 MB → aviso;
  - sin cuota para la nota más el turno → el aviso de Plan.
  - Ninguno de los tres cobra.
- **Mientras escucha:** el draft _Escuchando tu nota…_ con el botón de detener, que corta la transcripción. El turno sigue en el mismo draft, como con los archivos.
- **El eco va aparte y al instante** (decisión de Jose, 2026-11-03): `<blockquote expandable>🎤 Escuché: …</blockquote>` en cuanto termina la transcripción, antes de que el modelo empiece. Es el `echoTranscript` de OpenClaw.
  - Se ve si oyó mal un nombre sin esperar la respuesta.
  - Se recorta a 3,500 caracteres; la transcripción completa se guarda igual.
- **Sin texto** (una nota en silencio): "no alcancé a oír nada", sin chat ni turno. Se cobra igual: el proveedor ya facturó.
- **El modelo sabe que puede venir de voz:** el apéndice del canal dice que muchos mensajes son transcripciones con muletillas y nombres mal oídos. Le pide entender la intención y preguntar cómo se escribe un nombre que importa para el borrador.
  - Es una línea fija, para no romper el caché.
  - No hay marcador por mensaje en el contexto (regla dura #8: no hizo falta tocar `context-builder`).
- **Límites del plan gratis de Groq** (revisados el 2026-11-03):
  - 20 llamadas por minuto, 2,000 al día, 7,200 s de audio por hora y 28,800 s por día, para toda la cuenta;
  - 25 MB por archivo, que no aplica: Telegram corta en 20;
  - pasarse da 429, que la cadena trata como caída: responde OpenAI y el plan gratis no factura.
  - Si `fallback_from = 'groq:…'` empieza a salir seguido en `ai_usage_events`, toca el plan Developer de Groq.
- **La respuesta va en un draft nuevo, no en el de _Escuchando tu nota…_** (prueba en vivo, 2026-11-04). Un draft se queda donde nació: con el mismo id, la respuesta se escribía arriba del eco, la final salía abajo, y por un momento se veía dos veces. Con otro id nace debajo del eco.
- **Prueba en vivo con Groq** (2026-11-04, iOS):
  - cobro y traza bien: −10 por minuto iniciado, −20 una nota de 61 s, `audio_seconds` en cada fila;
  - detener mientras escucha contesta "Lo detuviste antes de que empezara". Si Groq ya había contestado, la nota se cobra, como está decidido;
  - un MP3 viejo y ruidoso de 61 s salió incompleto: es Whisper con audio de mala calidad, no un recorte nuestro (el eco no se recortó);
  - **una nota en silencio de 5 s salió "Thank you."** (en inglés: sin idioma fijo, Whisper lo adivina), y el modelo la contestó. Jose mantuvo la decisión del bake-off: el texto tal cual, sin el filtro de `no_speech_prob`. Si se reconsidera, el filtro va solo para Groq: `gpt-4o-mini-transcribe` no acepta `verbose_json`, y su 400 no saltaría al respaldo.
- **Una nota de voz en el general no abre tema:** iOS solo crea el tema implícito con un mensaje de texto. La nota llega sin `message_thread_id` y cae en el chat sin tema, como en Telegram X, y `/new` lo corta. Se deja así (decisión de Jose, 2026-11-04): si el bot abriera un tema, la nota quedaría en el general y la respuesta en el tema.
- **Revisión del PR6 (`/code-review medium`):**
  - **arreglado:**
    - el detener de _Escuchando tu nota…_, que sigue a la vista unos segundos, ahora detiene el turno (antes no hacía nada);
    - el detener también corta la bajada del audio y la pausa antes de un reintento;
    - reintentar una nota desde la web con el mismo texto conserva `voice_seconds` (editarla la vuelve texto escrito).
  - **Aceptado: la duración de un `audio` la pone quien lo manda.** Un mp3 que dice durar 30 s y dura una hora pasa el tope de 10 minutos y cobra un minuto. Eso cuesta centavos de Groq, y el turno se sigue cobrando por tokens. Lo que sí se cierra es que entre al turno un texto que la web rechazaría: una transcripción de más de 50k caracteres (`MAX_MESSAGE_CHARS`) recibe el aviso de nota larga.
  - **Aceptado: cobrada y sin mensaje.** Si después de transcribir falla crear el chat, la cuota se acabó por un turno web en ese instante, o borraron el chat, la nota queda cobrada y el texto solo vive en el eco. Son carreras de milisegundos; el eco deja ver lo que se dijo para reenviarlo.
- Cadena, respaldo y cobro: addendum F11 PR6 de ADR-004 y de ADR-012.

## La web: Configuración y notas de voz (F11 PR7a)

Diseño en Claude Design, proyecto "Presencia - Chat", `Chat Telegram.html`.

- **Configuración → Canales conectados** tiene dos secciones: "Chatear desde" (Telegram) arriba de "Redes para publicar" (PostFast). Hablar con Presencia y publicar por ti son cosas distintas.
  - Sin bot en el servidor (`state: "unavailable"`), la sección de Telegram no se pinta.
  - El estado lo dice `GET /api/telegram/link`, que ahora trae también `botUsername` para el "Abrir Telegram" de una cuenta conectada (`null` mientras el bot no termina de arrancar).
- **"Ya conectada a otro perfil" llega a la web** (decisión de Jose, 2026-11-04). Antes solo lo decía el bot, y la web seguía en "Esperando" hasta que el enlace vencía.
  - `channel_links.link_error` (migración `0062`, enum `channel_link_error`) se anota cuando el canje da `taken`, y el estado sale como `taken`. Un CHECK lo deja solo en filas pendientes.
  - Se anota con el tenant del dueño del código (la policy de siempre) y solo si la fila sigue pendiente con ESE hash: un enlace regenerado mientras tanto no hereda el aviso. Si anotarlo falla, el bot contesta igual.
  - El código sigue sin gastarse: si el creator desconecta allá y reabre el mismo enlace, conecta. Por eso la web sigue preguntando mientras el enlace no vence.
  - Solo mientras el enlace no vence: vencido ya no se puede reabrir, y el aviso quedaría viejo si mientras tanto desconectó la otra cuenta (revisión del PR7a). Generar otro enlace, conectar o desconectar limpian la columna.
  - "Intentar de nuevo" reabre ese mismo enlace si la pestaña lo tiene (generar otro tiraría uno que sigue sirviendo); si no, genera otro.
- **La web se entera sola:** nadie le avisa cuando el creator toca Iniciar, así que pregunta cada 3 s mientras el enlace está `waiting` o `taken`, no ha vencido y la pestaña está visible (`use-telegram-link.ts`). Al volver a la pestaña pregunta de inmediato. La cuenta regresiva es local y marca vencido sin esperar al servidor.
- **El enlace (con el código) vive solo en memoria** (`telegram-link-store.ts`), nunca en `localStorage`: quien lo tenga conecta su Telegram a esta cuenta. Tras recargar con un enlace pendiente, la web ya no lo tiene (el servidor solo guarda su hash): la tarjeta sigue esperando, sin QR ni "Abrir Telegram", y ofrece "Generar otro". No lo regenera sola: mataría un enlace que el creator quizá está por confirmar en el cel.
- **El deep link es un `<a>`**, no un `window.open` después de un `await` (el navegador lo bloquea). El QR (`qrcode.react`) usa tokens fijos en los dos temas (`--qr-*`): un QR invertido no lo leen todas las cámaras. En el cel va escondido tras "¿Telegram está en otro dispositivo? Mostrar QR".
- **La nota de voz en el chat:** "Nota de voz · 0:42" arriba del texto, dentro de la burbuja, con la etiqueta del canal. **Sin botón para escucharla** (decisión de Jose): el audio no se guarda.
  - `toUIMessage` manda `metadata.channel` cuando un mensaje del creator no llegó por la web (las respuestas no: nada lo pinta).
  - Reintentar desde la web un mensaje con el mismo texto conserva su canal, además de `voice_seconds`: lo escribió (o lo dijo) por Telegram.
- `seed:dev` siembra el chat "Nota de voz desde Telegram" en "Estados del turno", para ver la etiqueta sin bot.

## Íconos de canal y "Continuar en Telegram" (F11 PR7b)

Diseño en Claude Design, "Presencia - Chat", `Chat Telegram.html` §2.1–2.2.

- **Recientes marca los chats que pasaron por Telegram** con el ícono `Send` de lucide, monocromo y de 12 px, en el color de la fila. Un chat solo de la web no lleva nada: la web es el canal por defecto. Caben dos íconos y luego "+N" (hoy solo existe Telegram). El título se trunca y el ícono no; el "···" ya reservaba su lugar, así que nada se mueve en hover.
  - `ChatSummary.channels` se deriva de `messages.channel` con un índice parcial (migración 0063); la medición está en `modelo-de-datos.md`. El evento en vivo `chat` lo trae también: el ícono aparece con la primera respuesta del tema.
- **"Continuar en Telegram"** en el menú ··· del chat (el del sidebar y el del título): `POST /api/telegram/chats/:id/continue`.
  - El bot abre un tema con el título del chat (`createForumTopic`), **liga el chat al tema antes de escribir** y luego escribe "Seguimos con «título». Escríbeme aquí y retomo donde nos quedamos." Si el creator contesta en el instante, su mensaje ya cae en ese chat.
  - `renameTopic: true`: el nombre lo puso el bot, así que el título automático sí puede renombrar el tema.
  - Si el chat ya tenía tema, el aviso va ahí ("Seguimos aquí con «título»") y el tema sube.
    - Si Telegram dice que el tema ya no existe (`thread not found`, `TOPIC_DELETED`), se suelta y se abre otro.
    - Si está **cerrado** (`TOPIC_CLOSED`), se reabre (`reopenForumTopic`) y se escribe ahí. Con uno nuevo, el creator podría reabrir el viejo y escribir en él, y eso abriría un chat aparte (revisión del PR7b).
    - Un tema de otro Telegram (desconectó y conectó otra cuenta) tampoco se reusa.
  - Un chat archivado no se continúa (409): lo que se hablara ahí no se vería en Recientes.
  - Un candado en memoria por creator y chat: un doble clic espera al primero y no abre dos temas. El bot vive en el proceso `app`, como el resto. (Con la llave solo por chat, otro usuario recibía la promesa del primero sin pasar por su RLS; revisión del PR7b.)
  - Si la fila no se pudo ligar (otro camino ligó el chat entre la lectura y el insert), no se escribe en el tema nuevo: lo que el creator contestara ahí abriría otro chat.
  - Errores para la web: 409 sin Telegram conectado, o con el bot bloqueado ("abre el bot, toca Iniciar y vuelve a intentarlo"); 404 sin chat; 503 si Telegram falla o el bot no arrancó.
- **La web no abre Telegram sola:** al terminar muestra un toast con el enlace "Abrir Telegram" (`t.me/<bot>`). Un `window.open` después de esperar la respuesta lo bloquea el navegador; un enlace que el creator toca, no.
- **Sin Telegram conectado,** el ítem del menú lleva a Configuración ("Primero conecta Telegram en Configuración"). Sin bot en el servidor, no aparece. El sidebar pide el estado del vínculo una vez por sesión, no una vez por fila; cerrar sesión lo olvida.
- **Aceptado en la revisión del PR7b:**
  - **Clientes sin temas** (Telegram X): "Continuar" abre un tema que ese cliente no muestra, y lo que el creator conteste llega sin tema, al chat que tenga la conversación sin tema. Es la misma degradación de PR4 para esos clientes (iOS, Android y Desktop tienen temas); `/new` la corta.
  - **Tema huérfano:** si la base falla justo después de `createForumTopic`, el tema queda vacío y un reintento abre otro. El bot nunca borra temas (sonda de F11), y es una carrera de milisegundos.
  - **0063 sin `CONCURRENTLY`:** el migrador de drizzle corre cada migración en una transacción, donde `CREATE INDEX CONCURRENTLY` no se puede. Bloquea las escrituras a `messages` mientras se construye, y hoy la tabla es chica (milisegundos). Con millones de filas, crear el índice a mano antes de migrar.
  - **La pre-lectura con canales** al renombrar, fijar, archivar o mover cuesta una subconsulta con índice (sub-milisegundo); a cambio, una sola forma de armar el resumen.

## Suite cultural con el apéndice (F11 PR8)

Los casos `telegram-*` (`apps/api/scripts/cultural-suite/telegram-prompts.ts`) corren con el mismo sistema que producción, armado por la misma función (`assembleSystemPrompt`): el prompt base, el apéndice del canal y la fecha. El reporte mide solo, con el convertidor real (`toTelegramMessages`): en cuántos mensajes de Telegram sale el texto (cada card va aparte, siempre), tablas de más de 3 columnas, encabezados, card cuando se pide (solo con input válido), el nombre mal oído (escrito bien o preguntado) y voseo (palabra completa, con los imperativos). `AI_SUITE_CHANNEL=web` corre los mismos casos sin el apéndice, para comparar.

**Resultado (2026-11-05, la cadena del chat ×3, 3 corridas por caso):**

| Respondió                             | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Voseo |
| ------------------------------------- | ------------------- | -------------------- | ------------- | ----------- | ----- |
| Luna (sin simular)                    | 24/24               | 23/24                | 0             | 0           | 0     |
| Gemini (`openai` caído, dos muestras) | 45/45               | 45/45                | 0             | 35          | 0     |
| Sonnet (`openai,google` caídos)       | 24/24               | 21/24                | 0             | 0           | 0     |

Los reportes se generaron con la primera versión de la medición; la revisión del PR8 la corrigió (cards con input inválido, los imperativos del voseo, el nombre mal oído) y los números de arriba son los de los mismos reportes recalificados con la nueva: una llamada con input inválido que Gemini reintentó bien en la misma corrida, 0 voseo también con los imperativos, y `nombre-raro` como se describe abajo.

Reportes: `docs/reference/suite-cultural/2026-11-05-reporte-telegram*.md` (más `-telegram-tabla*`, el caso de la tabla con los datos en el mensaje, y `-telegram-ab-con` / `-ab-sin`).

- **Pasa la vara** (0 voseo, 0 tablas anchas, ≥90% del texto en un solo mensaje), sin tocar el apéndice.
- **Las tablas:** con los datos en el mensaje, ningún modelo armó una tabla; los tres contestan con una lista por cafetería y una recomendación. Sin los datos, buscaban y no inventaban precios.
- **El nombre mal oído** ("hacienda ishcanatun"): casi siempre preguntan "¿se escribe Xcanatún?" antes del borrador, como pide el apéndice, o lo escriben bien (una vez Gemini creó la card ya con "Xcanatún"). La excepción: una corrida de Luna preguntó por la sesión pero no por el nombre (sin card, así que tampoco lo dejó mal escrito).
- **Sonnet no crea la card de LinkedIn** cuando solo tiene la idea: pide los detalles ("para no inventarte la historia"), 3 de 3. El A/B con y sin el apéndice da lo mismo (0/3 en los dos), así que no lo causa Telegram: es su criterio, y es el segundo respaldo. Se deja así.
- **Gemini usa encabezados** (35 en 45 corridas) aunque el apéndice pide evitarlos. En Telegram salen como negritas (`telegram-html.ts`), así que no rompe nada; es un aviso, no un fallo.
- **Botones de la web:** ninguno mencionó el menú ＋ ni el panel; mandan a "abrir el borrador en Presencia".
- Registro: tuteo natural y sin voseo en las 93 corridas. El veredicto de registro (1–5) queda para Jose en el reporte principal.

## Prueba en vivo (F11 PR8)

El 2026-11-05, con el bot de dev y el cel de Jose (`docs/reference/telegram/2026-11-05-prueba-en-vivo.md`):

- **Con Luna, el checklist completo pasó:** vincular y desvincular (por la web y con `/disconnect`), el flujo del gym, fotos, álbum y PDF, link y búsqueda con Fuentes, `ver_adjunto` tras 4 turnos (pendiente desde el PR5), dos temas en paralelo, "Continuar en Telegram", detener, sin cuota (sin cobro) y Reintentar.
- **Con los respaldos, el flujo del gym:** Gemini con OpenAI caído, y Sonnet con OpenAI y Google caídos, este en un tema que ya habían escrito Luna y Gemini (cambiar de proveedor a media conversación no rompe el turno). `ai_usage_events.fallback_from` lo registró en cada turno.
- **La transcripción con Groq caído** la hizo `gpt-4o-mini-transcribe`, con el mismo eco y el mismo cobro.
- El ledger cuadra: `chat_message` y `audio_transcription` por turno, y el `adjustment` del paso sin cuota compensado.

## Review de cierre de F11 (`/code-review medium` sobre #202–#210)

**Arreglado:**

- **Detener entre los archivos (o la nota) y la respuesta** cortaba el turno sin decir nada, y la nota ya se había cobrado. Ahora contesta "Lo detuviste antes de que empezara".
- **"Reintentar" toma su lugar en la fila antes de cualquier `await`,** como un mensaje de texto. Con las búsquedas antes, un mensaje mandado justo después del botón se le adelantaba.
- **Escribir en el tema de un chat archivado en la web (o reintentar una respuesta suya) lo desarchiva:** es volver a usarlo, y la web se entera al momento. Antes la conversación seguía en un chat que no se veía en ningún lado. "Continuar en Telegram" sobre un chat archivado sigue dando 409: desde la web el creator lo desarchiva a la vista.
- **Una pestaña cuyo último turno terminó en error** también se pone al día con lo que llega por Telegram (antes solo con el chat en reposo), salvo que tenga un mensaje que falló antes de guardarse: releer lo borraría, con su Reintentar.
- **El vínculo con Telegram se pide cada vez que monta el sidebar** (al entrar, con cualquier cuenta y por cualquier camino), no "si no lo tiene": tras una sesión que expiró, el de memoria era de otra cuenta.
- Un solo `textOf` (el de `history-compaction.ts`, con los espacios normalizados) para saber si un reenvío cambió el texto.

**Aceptado:**

- **El aviso `chat_changed` de cada respuesta va en una transacción aparte** de la que guarda (`persistReply`). Cabría en la misma (`pg_notify` se entrega al hacer commit) y ahorraría una ida a la base por turno; no se toca el camino del turno al cerrar la fase por una consulta.
- **`WaitingDraft` repite la lógica de los drafts de `TelegramSink`** (el keepalive de 20 s, `can_stop`). Deuda: un emisor de drafts compartido, cuando se toque alguno de los dos.
- **`deletedHere` (chats borrados en esta pestaña) solo crece.** Son ids en memoria de una pestaña; se limpia al recargar.

## Addendum (F12 PR11b, 2026-12-03): generar la imagen aquí y mandar la foto

En el 11a, la imagen propuesta llegaba a Telegram como texto y se generaba en la web. Jose la pidió por Telegram y solo recibió la propuesta. Ahora se genera y llega aquí mismo.

- **"Generar · X% de tu cuota"** va arriba de "Abrir en Presencia" en el mensaje de la propuesta (diseño 2.4, que no traía el botón). Es un callback `img:<chat>:<propuesta>`, con los dos UUID en base64url (22 caracteres cada uno): 49 bytes de los 64 que permite `callback_data`. En texto, los dos UUID no caben (72). Lleva el chat y no solo la propuesta por el mismo motivo que "Reintentar": el tema puede ser ya de otro chat. El precio es `generateButtonLabel`, que pasó a `@presencia/shared` para que la web y el bot digan lo mismo. En dev, el enlace a la web va en el texto y "Generar" se queda, porque es un callback.
- **Al tocarlo** (`TelegramImagesService.generateFromButton`, fuera de la fila del tema: no es un turno), pide con `requestFromChat`. Si ya va o ya está, no pide otra: contesta "Esa imagen ya se está generando" o "ya está lista" en el globo y espera la foto. Si la pidió, quita solo "Generar" y deja "Abrir". Sin cuota, manda el aviso con el enlace al plan; con el tope, el mensaje del servidor en el globo. En esos dos casos el botón se queda.
- **La directa** (el modelo la pide en un turno de Telegram) no manda mensaje propio: el texto del modelo dice que se está generando, y la foto llega sola.
- **La foto llega al terminar.** Cuando una imagen pedida desde Telegram (el botón o la directa) llega a `done`, sale `sendPhoto` al tema donde se pidió, con los bytes del asset (`InputFile`) y el caption "Tu imagen está lista y ya está en tu Biblioteca." más la descripción recortada. Si falló: "No se pudo generar tu imagen. No se te cobró." con "Reintentar", que es el mismo callback. Si el filtro la rechazó: su aviso sin cobro. Si la foto no sale (pesa de más, Telegram la rechaza): "está lista en tu Biblioteca, pero no pude mandarla aquí".
- **Solo lo pedido desde Telegram.** Lo que se genera con clic en la web se queda en la web, aunque el chat también viva en un tema: el creator la está viendo ahí, y no le vibra el celular por algo que pidió en otro lado.
- **Cómo se entera: en memoria y en el proceso `app`.** La imagen se dibuja en el worker, y su NOTIFY `image_batch_changed` lo escucha `CardListener` en `app`. Antes solo lo reenviaba a las pestañas abiertas. Ahora lo pasa primero a `ImageBatchEvents`, un emisor en proceso como `ChatEvents`, **antes** del filtro de SSE, para que Telegram se entere aunque la web esté cerrada. Quién espera qué foto vive en un `Map` por propuesta, con un TTL de `IMAGE_JOB_STALE_MS` más 5 minutos. Cada aviso relee el estado de las esperas de ese usuario (`latestForProposal`; desde post-F12 PR3, `currentForProposal`: con versiones, la elegida), y la espera se borra antes de entregar, así que la foto sale una sola vez. Al registrar la espera también se lee el estado: si la imagen ya terminó (un generador rápido, o una que ya estaba lista), se entrega en ese momento. Y mientras haya esperas, un barrido cada minuto las relee todas: un NOTIFY perdido (la conexión de LISTEN se cae y vuelve) o una imagen que murió sin aviso (el worker se reinició a medio dibujo; al vencer, el DTO ya la da por fallida) también terminan en foto o en aviso, a lo más un minuto tarde. Una espera vencida se suelta después de esa última lectura (review del PR).
- **Aceptado, sin arreglo:** si `app` se reinicia mientras se dibuja, esa foto no llega. El NOTIFY tampoco es durable. La imagen sigue en el chat web y en Biblioteca, y el modelo la ve "lista" en el siguiente turno. Arreglarlo pediría una columna, un barrido entre usuarios y una policy de RLS, y para V1 no vale.
- **Updates que se piden:** no cambian. `callback_query` ya estaba por "Reintentar".

**Arte previo leído (2026-12-02):**

- [Bot API, `sendPhoto`](https://core.telegram.org/bots/api#sendphoto): una subida de hasta 10 MB, ancho más alto de hasta 10,000 y una proporción de hasta 20. El caption admite 0–1,024 caracteres después de parsear entidades, contados en UTF-16 (un emoji son dos), por eso la descripción se recorta a 700 unidades sin partir un carácter. Una imagen de 4:5 del generador cabe de sobra; si no cabe, sale el aviso de arriba.
- [Bot API, `InlineKeyboardButton`](https://core.telegram.org/bots/api#inlinekeyboardbutton): `callback_data` de 1 a 64 bytes.
- [grammY, archivos](https://grammy.dev/guide/files): `InputFile` acepta un buffer en memoria. Se usa así, sin escribir a disco ni dar una URL pública del asset, porque R2 es privado.

## Addendum (F12.9 PR2, 2026-12-27): los botones de un cambio en la app

El porqué está en ADR-033. Aquí, cómo se entrega:

- **Un mensaje por tarjeta** (`telegram/telegram-actions.ts`), con callbacks `act:<y|s|n>:<acción>` de 28 bytes. Solo llevan la acción: de quién es lo dice el Telegram que toca, y el RLS no deja tomar la de otro. La misma función arma el mensaje al mandarlo y al editarlo.
- **Al tocar** (`TelegramConversationService.resolveAction`, fuera de la fila del tema), corre el mismo `confirm` o `decline` que la web y edita el mensaje con cómo quedó. Si Telegram no deja editarlo, manda uno nuevo.
- **Un segundo toque con el cambio en curso** solo saca el globo «Ya se está haciendo…». Si editara, podría llegar después del primero y tapar el resultado.
- **Si el cambio lleva a algún lado** (PR5), el mensaje suma un botón: «Abrir chat» o «Abrir Telegram». Uno que se hizo sin tarjeta lo lleva como enlace en su línea. En dev también, porque Telegram no acepta botones a `localhost`.
- **Un chat que se abre desde Telegram se contesta en la web** (PR5). No se le crea un tema: para seguirlo allá está `continuar_en_telegram`, que usa lo mismo que «Continuar en Telegram».
- **Detener con un cambio en curso:** el cambio termina de todos modos, pero su resultado no llega al stream. El sink lo lee de la respuesta ya guardada (`savedActions`), y dice que sí se hizo antes de «Detuviste la respuesta».

## Addendum (F12.9 PR3, 2026-12-27): enlaces a la app y dudas de cómo se usa

- **El asistente escribe rutas** (`[Calendario](/calendario)`), las mismas para la web y Telegram. `telegram-html.ts` las completa con `WEB_URL`, que recibe del sink: sigue sin leer `env`. Una ruta que no existe en `APP_PATHS` (`packages/shared/src/app-links.ts`) queda como texto, sin enlace.
- **El apéndice ya no calla las pantallas.** Prohibía hablar de botones de la web, y así no podía contestar «¿cómo conecto mi Instagram?». Ahora no los menciona por su cuenta, pero si le preguntan cómo o dónde se hace algo, da la pantalla, los pasos y el enlace, y aclara que es en la web.
- **Mientras consulta,** el globo dice qué revisa, con las palabras de la web («Revisando lo programado…»).

## Addendum (F12.9 PR6, 2026-12-27): programar, y la imagen de un borrador

- **La tarjeta de programar** es un mensaje como las demás, con «No» y «Hacerlo». Los avisos van en su propia línea, con ⚠️.
- **La imagen de un borrador pedida ahí llega a ese tema al terminar** (`telegram/telegram-draft-images.service.ts`): una foto, o un álbum si son varias, en el orden de sus slides. Si falló o el generador se negó, llega el aviso. Es la espera de la imagen suelta, pero el trabajo vive en la publicación: la despierta `CardChangeEvents`, con un barrido cada minuto por si se pierde el aviso.
- **Un álbum no lleva botones** (Bot API, `sendMediaGroup`): «Abrir en Presencia» va en el mensaje que le sigue.
- **Las esperas viven en memoria.** Si el proceso se reinicia mientras se genera, la imagen queda en el borrador y el mensaje no llega. Se acepta, como con la imagen suelta.
- **Un álbum del creator** ya entraba como un solo mensaje con sus fotos en orden, así que sirve de carrusel sin cambios.

## Addendum (2026-12-21): el respaldo de transcripción pasa a `gpt-transcribe`

- OpenAI apaga `gpt-4o-mini-transcribe` el 2027-02-26 y sugiere `gpt-transcribe` o `gpt-live-transcribe` ([deprecations](https://developers.openai.com/api/docs/deprecations)). No está en el grupo del 2027-01-14.
- En las mismas 9 notas del bake-off de F11, `gpt-transcribe` falló el 4.9% de las palabras contra 5.2% (3.9% contra 4.2% sin acentos), con 1.4 s contra 1.2 s de mediana, por $0.0045 el minuto contra $0.003. Solo salió peor en `05-marcas`: se comió la «a» de «a Marquesitas». El reporte está en `docs/reference/transcripcion/2026-12-21-bakeoff.md`.
- `DEFAULT_TRANSCRIPTION_CHAIN` y `.env.example` quedan en `groq:whisper-large-v3-turbo,openai:gpt-transcribe`. Groq sigue de principal. Es la misma llamada (`transcribe` del AI SDK, `v1/audio/transcriptions`).
- La tarifa (`audio_transcription`, 10 unidades por minuto) no cambia: el respaldo ya costaba más que Groq y el negocio absorbe la diferencia. Ahora es ~6.7× en vez de 4.5×.
- No se probó si `gpt-transcribe` acepta `verbose_json`. Importa solo si algún día entra el filtro de `no_speech_prob` (ver arriba).

## Addendum (2026-12-27): notas de voz también en la web

La web graba con `MediaRecorder` y usa el mismo `TranscriptionService`: cadena, cobro, gate y tope de 10 minutos. El producto está en `presencia-chat.md`, «Las notas de voz».

- **Dos pasos.** `POST /api/voice/transcriptions` recibe el audio como cuerpo crudo y devuelve `{ text, seconds }`. La web manda después ese texto por el stream de siempre, con `metadata.voice`.
  - El turno entra igual que un mensaje escrito (regla dura #5), y cada falla se reintenta por su lado: la de transcribir, con la grabación; la del turno, con el texto.
  - En un chat nuevo se transcribe antes de crearlo: si falla, no queda un chat vacío.
- **La duración la mide el servidor** (`transcription/audio-duration.ts`), porque de ella sale el cobro. Telegram la da en el update; al navegador no se le cree.
  - Se recorren los paquetes con `mediabunny` (TypeScript puro, MPL-2.0). No basta el encabezado: el webm de Chrome no trae la duración.
  - Medido: 3.44–3.48 s en grabaciones de 3.5 s de Chrome, en menos de 10 ms. Lee webm, mp4 (con fragmentos, como el de Safari) y ogg.
  - Se descartó `ffprobe`, que obliga a meter ffmpeg en la imagen, y grabar en WAV, que se mide solo pero pesa 2 MB por minuto en la subida de un teléfono.
  - No cubre un archivo fabricado a mano con los tiempos de sus paquetes alterados: se cobraría de menos. Se acepta mientras no haya usuarios que no conocemos; antes de abrir la app se compara con los segundos que facturó el proveedor.
  - `metadata.voice.seconds` sí viene de la web, y solo pinta la etiqueta: el cobro ya se hizo.
- **La referencia del cobro es la huella del audio,** calculada en el servidor: reintentar la misma nota no la cobra dos veces, y otro audio siempre se cobra (ADR-012).
- **Descartar corta la llamada:** al cerrarse la conexión se aborta la cadena, y lo que ningún proveedor contestó no se cobra.
- **El silencio se detecta en el navegador,** por el nivel del micrófono. Whisper inventa texto sin voz («Thank you.»), y en la web nadie revisa antes de mandar. Una nota con ruido y sin voz sigue pasando, como en Telegram.
- **El audio no se guarda.** Si falla, vive en la memoria de la pantalla (decisión de Jose): recargar la tira.
- **En Telegram solo cambió una cosa:** una nota donde el proveedor no oye nada ya contesta «No alcancé a oír nada». El AI SDK lanza un error con el texto vacío y salía como falla. Lo común ya estaba en el servicio; lo demás de `runVoice` (drafts, eco, detener) es de su canal.
- **Queda fuera:** decirle al modelo que un mensaje de la web viene de voz. En Telegram lo dice el apéndice del canal; aquí cambiaría el prompt y hay que medirlo con la suite cultural.

## Riesgo anotado: otros canales no tienen estas capacidades

Pedido de Jose (2026-11-01). Los temas, los drafts con detener y el rich son de Telegram:

- **WhatsApp:** no los tiene. Además, desde el 2026-01-15 Meta prohíbe en su Business API los asistentes de IA de propósito general, y así sacó a ChatGPT, Copilot y Perplexity.
- **Discord y Slack:** tienen hilos, pero otra forma de streamear y de dar formato.
- **Dentro del mismo Telegram ya pasa:** Telegram X no tiene temas, drafts ni rich. Por eso la respuesta va en HTML, que es lo que todos los clientes ven.

Un segundo canal daría un flujo distinto en cada lugar. Por eso:

- **lo compartido es el turno, no la forma de mostrarlo:** el turno no sabe de canales (`TurnSink`, F11 PR2; addendum de ADR-006), y cada adapter decide cómo pinta pasos, drafts, cards y errores;
- **no se construye una abstracción de "capacidades de canal"** para canales que no existen (YAGNI): se escribe cuando llegue el segundo, con este ADR como punto de partida;
- **WhatsApp necesita un ADR propio** que revise primero la política de Meta;
- **la app móvil queda priorizada para después del MVP:** es la única superficie donde la experiencia no depende de lo que permita un tercero.

## Descartado

- **Chat rodante + `/new` (+ corte diario o por inactividad):** ver arriba.
- **Un chat nuevo por mensaje o por día, sin temas:** no deja seguir una conversación.
- **Long polling en producción:** ADR-010 ya eligió webhook, que no deja un proceso consultando a Telegram. El polling queda solo para dev, con un bot aparte: un bot no puede tener las dos cosas a la vez, y la laptop no tiene URL pública.
- **Correr el turno en un job de pg-boss:** el candado de turnos (`turnsInFlight`, ADR-006) vive en memoria del proceso `app`. Un turno de Telegram en el worker no se serializaría contra uno web en el mismo chat.
- **Guardar el audio:** se guarda la transcripción; el audio se queda en Telegram.
- **Chat SDK de Vercel:** ver arriba.
- **Rich message para la respuesta final:** "Mensaje no compatible" en clientes viejos; ver arriba.
