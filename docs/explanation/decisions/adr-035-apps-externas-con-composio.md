# ADR-035 · Apps externas: Composio detrás de un puerto propio

**Decisión:** el creator conecta sus apps (Notion, Google Drive y 149 más) desde Configuración › Apps conectadas. Los permisos los pide y los guarda **Composio**; Presencia guarda solo una referencia. Todo pasa por el puerto `ExternalAppsProvider`, igual que PostFast y Upload-Post (regla dura #3).

Este ADR cubre conectar y desconectar (F12.9 PR8). Usarlas desde el chat es el PR9.

## Contexto

El creator tiene guiones, fotos y fechas en otras apps. Para llegar a ellas, cada app pide registrar una aplicación propia, pasar su revisión, y guardar y renovar permisos. Hacerlo para una lista larga no es trabajo de una persona.

**Alternativas revisadas** (2026-12-27):

| Opción                  | Por qué no                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------- |
| Nango                   | 100 apps, sin Canva, Dropbox ni Trello                                                  |
| Pipedream               | Sufrió un ataque en diciembre de 2026; de $99 a $150 al mes                             |
| Arcade                  | Pide registrar una aplicación propia en cada servicio                                   |
| MCP oficial de cada app | Notion, abierto; Dropbox, con lista de permitidos; Google y Canva piden registro propio |
| Hacerlo nosotros        | Un registro y una revisión por app                                                      |

## Qué cuesta y qué riesgo trae

Precios leídos el 2026-12-27 en [su página](https://composio.dev/pricing/platform), vigentes desde el 1 de febrero de 2027:

- **Gratis:** 100,000 usos al mes, y luego se pausa. **$29:** 200,000, y luego $0.001 por uso. Estimación nuestra: un creator activo haría unos 360 usos al mes, y uno muy activo unos 1,500. Conectar no cuenta como uso.
- **No se paga la marca propia** ($99 al mes): la página del permiso y los ajustes de cada app dicen «Composio», y la pantalla lo avisa antes de salir.
- **No se paga la opción de no guardar el contenido** ($199 al mes): sin ella pueden conservar hasta un año lo que pasa por ahí. Importa desde el PR9.

**El riesgo que se acepta:** los permisos de los creators viven en un tercero. En [mayo de 2026](https://composio.dev/blog/composio-may-2026-security-incident) le robaron cerca del 0.3% de las conexiones, y sus clientes tuvieron que reconectar. Si se repite:

1. Quitar `COMPOSIO_API_KEY` del servidor y reiniciar. La pantalla dice que conectar apps no está disponible.
2. Revocar las conexiones y la llave en el panel de Composio.
3. Avisar a los creators, con las apps que tenían conectadas (`app_connections`).

**Se vuelve a evaluar** si hay otro incidente, si se pasan los 200,000 usos o si una app importante exige registro propio.

## Lo que decidió Jose (2026-12-30)

- **En producción, el verificador es obligatorio** (abajo).
- **Una cuenta por app.** Para cambiarla se desconecta y se conecta otra vez.
- Sin tarifa propia: cuánto cobrar se decide en F13 con datos.

## Cómo se protege

### Nadie usa la conexión de otro

- **La fila es de quien la creó.** `app_connections` tiene RLS por `user_id`. La referencia de Composio nunca sale en una respuesta ni en un log, y el id del dueño sale siempre de la sesión, nunca del navegador.
- **A Composio viaja nuestro uuid**, nunca el correo ni el nombre.
- **El verificador.** Sin él, quien abre el enlace de permiso de otra persona le regala su cuenta: da permiso en su Notion, y la conexión queda a nombre de quien mandó el enlace. Con él, Composio no termina la conexión: devuelve al navegador un código de un solo uso, y el servidor lo canjea diciendo quién tiene la sesión abierta. Si no es quien empezó, no hay conexión: Composio la da por fallida y el código deja de servir hasta para la dueña (probado el 2026-12-30 con dos cuentas).
- **En producción, volver sin ese código no conecta**, aunque Composio diga que ya hay permiso: se retira y queda en el log. Así, olvidar poner el verificador en su panel deja la función apagada, no insegura. En dev no hay dirección pública a la cual mandarlo, así que basta con que la conexión, el dueño y la app coincidan.

### Desconectar corta de verdad

1. La fila pasa a `disconnecting`: desde ahí Presencia ya no la usa, y nada la regresa a `active`.
2. Se pide **revocar** en la app y se lee la respuesta.
3. Se borra en Composio.
4. La fila se borra solo cuando los dos pasos contestaron.

Cada paso dice desde qué estado puede partir, y la pantalla manda cómo se veía la conexión al tocar el botón (`DELETE /api/app-connections/:id?seen=`). Así, «Continuar» o «Quitar» en una pestaña no retira la conexión que otra acaba de terminar, y «Reintentar» no borra un aviso que nadie leyó.

Borrar con `revoke_on_delete=true` haría todo en una llamada, pero revoca en segundo plano y no dice si pudo.

- **Si algo queda en duda,** la fila se queda, la pantalla dice que falta confirmar y ofrece «Reintentar», y el job `apps.release` lo repite cinco veces, cada vez más espaciadas. Si se agotan, avisa la alerta de operación (ADR-031).
- **Solo cuenta como retirado lo que consta:** la app dijo que sí, o Composio dice que nunca hubo permiso. En cualquier otro caso la fila pasa a `check_app`, que explica cómo quitarlo en la app y ahí sigue hasta que el creator lo lea, también si la terminó el job. Pasa cuando la app no deja retirarlo desde fuera, con una conexión vencida (Composio solo revoca las activas) y cuando un intento anterior la borró y se perdió su respuesta.
- **Conectar otra vez no pierde ese aviso:** la fila nueva lo guarda en `leftover_permission`. Si no se llega a conectar, regresa. Si se conecta con la misma cuenta, el permiso nuevo reemplaza al viejo; con otra, o si la app no dice cuál es, sale al desconectarla.
- **Las apps de Google comparten permiso.** Google retira juntos [todos los que una cuenta le dio a un proyecto](https://developers.google.com/identity/protocols/oauth2/web-server#tokenrevoke), y Composio usa el mismo para Drive, Docs y Gmail (Calendar va aparte; visto el 2026-12-30). Desconectar una corta de verdad, así que puede tumbar las otras: la confirmación lo dice. La que se retira por no traer la casilla no se revoca si hay otra de Google en uso.
- **Si la app nunca contesta al revocar,** a los 20 minutos se borra de todos modos en Composio, que es donde alguien podría usarlo, y queda en `check_app`. Sin esto, una app que falla siempre no se podría quitar ni volver a conectar.
- **Una que nadie terminó** se retira sola a los 30 minutos. Si no se puede programar esa limpieza, no se entrega el enlace.
- **Conectar otra vez** retira primero la anterior. Si no se puede, no se empieza la nueva: quedaría una viva sin fila que la nombre.

### Qué se puede conectar lo decide el repo

El catálogo vive en `packages/shared/src/external-apps.ts`: las 159 apps con permiso administrado por Composio, menos ocho. Instagram, Facebook, TikTok, LinkedIn y YouTube se publican desde Canales, y otra vía se saltaría el Calendario. WhatsApp tiene su propio plan. Google Maps y QuickBooks las cobra Composio desde el primer uso. `pnpm --filter @presencia/api apps:catalogo` dice qué cambió allá; una app nueva no entra sola.

Los logos también están en el repo: pedírselos a Composio le diría quién abre la pantalla. **Apagar una app en su panel la cierra de inmediato**, porque su estado se consulta en cada conexión: Composio crea enlaces aunque esté apagada. Si una app tuviera dos configuraciones, apagar una basta.

## Lo que encontró la sonda (2026-12-30)

- Una conexión sin terminar no se puede revocar (409), solo borrar. Repetir el borrado contesta 404.
- A los 10 minutos, un enlace que nadie terminó queda `EXPIRED`, igual que una conexión que venció. Solo `status_reason` los distingue («…before authorization was started», «…started but not completed…»), y de eso depende no avisar de más.
- Google trae la casilla del permiso **sin marcar**, y así la conexión queda activa y no sirve. El aviso antes de salir lo dice. Se compara lo pedido con lo dado, y si no hay ninguno de los permisos que la app necesita, se retira y se dice.
- Google Drive pide permiso sobre todo el Drive. La aplicación de Composio no ofrece uno más chico.
- Notion dice con qué cuenta se conectó. Google Drive no.
- 39 de las 151 piden un dato antes (región o subdominio), en una página de Composio en inglés. La pantalla lo avisa.
- Al revocar, Composio dejó de aparecer en los ajustes de Notion y de Google.

## Medido (2026-12-30)

- **Con cuentas reales,** en la app de dev: conectar y desconectar Notion y Google Drive. Al terminar, «Composio» ya no aparece en ninguna de las dos y el proyecto queda con cero conexiones.
- **Con el verificador puesto:** la dueña vuelve con su código y queda conectada. Otra cuenta con ese código no obtiene nada, y tampoco puede ver ni desconectar la conexión. Cancelar regresa a la pantalla con el aviso.
- **La ayuda:** 12 de 12 con Luna@high, sin enlaces inventados. «Guárdame esta idea en mi Notion» contesta que todavía no puede, 3 de 3. El prompt no cambió, así que no se midió lo demás ni los respaldos. Reporte en `docs/reference/suite-cultural/2026-12-30-reporte-apps-conectadas-luna.md`.

## Límites que se aceptan

- **Borrar una cuenta de Presencia borra sus filas, no sus conexiones en Composio.** Hoy la app no tiene «eliminar cuenta». Cuando exista (F13), primero tiene que retirarlas.
- **Una conexión vencida se nota al abrir la pantalla.** No hay aviso.

## Descartado

- **Su SDK.** Pide Node 22.22.3 o más nuevo y es solo ESM; aquí hay 22.13.1 y CommonJS. Son ocho llamadas REST.
- **Leer el catálogo en vivo.** Una red social nueva entraría sola.
- **Conectar desde el chat o Telegram.** El asistente da el enlace a la pantalla (ADR-033).
