# ADR-034 · Compartir un chat: una copia fija, armada con lo que sí entra

**Decisión:** un chat se comparte con un enlace que abre sin iniciar sesión. El enlace enseña una **copia** guardada en `chat_shares`, no el chat. La copia se arma con una lista de lo que sí entra, y la página pública solo puede leer esa copia: lo impiden el código y la base.

## Contexto

El creator quiere mandarle una conversación a alguien sin cuenta, un cliente por ejemplo. El riesgo no es técnico, es de fuga: un chat guarda mucho más de lo que se ve (pasos del asistente, lo que trajo de la memoria, prompts, ids, estado de las publicaciones), y cada fase le agrega algo.

**Cómo lo hacen los demás** (revisado el 2026-12-29 en sus centros de ayuda):

- **ChatGPT** ([Shared links FAQ](https://help.openai.com/en/articles/7925741-chatgpt-shared-links-faq)): el enlace es una foto de la conversación hasta ese momento. Se administran en Configuración › Controles de datos › Enlaces compartidos, y borrar la conversación borra el enlace.
- **Claude** ([Share and unshare chats](https://support.claude.com/en/articles/10593882-share-and-unshare-chats)): también es una foto, los mensajes nuevos no salen hasta actualizarla, y los archivos adjuntos se quedan fuera.

Tomamos de los dos la copia fija y de ChatGPT la lista en Configuración. **Los adjuntos sí salen** (decisión de Jose): aquí se comparte trabajo para un cliente, y el menú o la foto son parte de él.

## Lo que decidió Jose (2026-12-28)

- **Todo o nada.** Antes de crear el enlace se ve la conversación tal como saldrá, con la lista de adjuntos. Si algo no debe salir, se cancela; no se quitan mensajes sueltos.
- **De una publicación, solo el contenido:** red, texto (en video: gancho, guion, descripción y notas de grabación), hashtags e imágenes. Sin estado, fecha, cuenta ni descripción de la imagen.
- **Sin el nombre del creator.** Título del chat, fecha de la copia y «Hecho con Presencia».
- **Los compartidos se ven en el menú del chat y en Configuración › Enlaces compartidos.** Sin ícono en la barra lateral.
- **El asistente no comparte.** Dice cómo se hace (ADR-033).

## Cómo se evita que se escape algo

1. **Se arma con lo que sí entra.** `buildSharedChat` (`apps/api/src/chat-shares/shared-chat.ts`) es una función pura que conoce cuatro cosas: el texto, los adjuntos del creator, los borradores que se crearon y las imágenes elegidas. Copia campo por campo. Una parte que no conoce, de hoy o de mañana, no entra.
2. **El schema se valida dos veces,** al guardar y al responder (`sharedChatContentSchema`). Si una fila trae una llave de más, tampoco sale.
3. **Dos columnas.** `content` es exactamente lo público. `files` guarda dónde está cada archivo en el bucket, y nunca se responde.
4. **La base también lo impide.** Quien abre el enlace lee en una transacción propia, de solo lectura (`DbService.runWithShareToken`), con un tenant centinela que no es de nadie ni es el del barrido. Ahí las tablas de contenido dan cero filas, y `chat_shares` enseña solo la fila del token pedido (addendum de ADR-003). La tabla `users` no tiene RLS, así que de ella protege que ese camino nunca la consulta.
5. **Los archivos salen por la API, sin URL firmada** (addendum de ADR-011), y solo si están en esa copia.
6. **Lo que se revisó es lo que se publica.** La vista previa trae una huella; si el chat cambió antes del clic, contesta 409 y se vuelve a revisar.
7. **Ningún id interno.** Cada archivo se nombra con un hash de su llave, y los enlaces a pantallas de la app quedan como texto (con un parser de markdown: a una expresión regular se le escapaban los títulos con corchetes y los enlaces por referencia).

El token son 32 bytes al azar. Uno inventado, mal escrito o apagado contesta el mismo 404. La página va con `no-store`, `noindex` y `no-referrer`.

## Cómo se comporta

- **«Actualizar enlace»** pasa por la misma vista previa, porque lo nuevo también puede citar la memoria, y conserva el enlace.
- **«Dejar de compartir»** borra la fila. Página y archivos dejan de abrir en ese momento, y compartir otra vez da un enlace nuevo.
- **Borrar el chat borra el enlace** (cascade). Archivarlo no: sigue en la lista de Configuración.
- **Una imagen que se borra de Biblioteca** deja de abrir también en la copia: «Esta imagen ya no está». Se quita de `files` en la misma transacción que la borra; no depende de que el bucket la haya borrado, porque eso pasa después y puede fallar.
- **Una respuesta cortada** sale con lo que alcanzó a decir. Las fuentes al pie de una búsqueda no salen, porque vienen de los pasos; los enlaces escritos en el texto, sí.

## Límites que se aceptan

- **Presencia no sabe si una respuesta cuenta algo personal.** El asistente usa la memoria, y puede mencionarla en su texto. Por eso la vista previa es obligatoria y lo advierte.
- **Lo que alguien ya copió o descargó** no se puede recuperar al dejar de compartir.

## Medido (2026-12-29)

- **La ayuda:** 12 de 12 con Luna@high, sin enlaces inventados. «Compárteme este chat, pásame el enlace» contesta que no puede crearlo y dice cómo, 3 de 3; compartir una carpeta contesta que no existe, 3 de 3. Reportes en `docs/reference/suite-cultural/2026-12-29-reporte-*.md`. El prompt no cambió, así que no se midió lo demás ni los respaldos.
- **En la app real,** con la cuenta de dev y una ventana sin sesión: la página solo pide la copia y sus archivos; un mensaje nuevo no aparece hasta actualizar, con el mismo enlace; al dejar de compartir, página y archivos contestan 404 en la siguiente petición.

## Descartado

- **Leer el chat en vivo y filtrar.** Lo que se escribe después saldría sin revisar, y un filtro que quita deja pasar lo que no conoce.
- **Quitar mensajes sueltos.** Pide otra pantalla, y una conversación con huecos se entiende mal.
- **Contraseña, caducidad, visitas, comentarios y compartir carpetas.** Nadie los ha pedido (regla dura #6).
