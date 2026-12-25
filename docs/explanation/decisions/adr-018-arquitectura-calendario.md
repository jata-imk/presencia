# ADR-018 · Calendario: vista sobre las cards, construida a mano

**Decisión:** el módulo Calendario (F7) no tiene motor propio ni librería de calendario. Es una **vista** sobre `publication_cards`: lee de un endpoint de rango nuevo (`GET /api/cards`), escribe con el mismo `POST /cards/:id/schedule` que usa el drawer de Chat, guarda su estado en la **URL**, renderiza las horas en la **zona del usuario** (no la del navegador), y **deriva** la agrupación multi-red en cada render en vez de persistirla. La grilla, el eje horario y el drag & drop se escriben a mano.

**Razón:** las tres decisiones que parecían de librería (calendario, fechas, drag) no son la misma decisión. Solo una se resuelve comprando.

## Sin librería de calendario

FullCalendar, react-big-calendar y Schedule-X traen su propio DOM y su propio CSS. Lo que pide el diseño aprobado no es un calendario de eventos genérico: es panel de borradores + barra de cadencia + grupos multi-red unidos por un border-left continuo + cap de 3 con chip "+N más" + popover de conflicto anclado a la celda. Cada una de esas se pelearía contra la librería, y "tokens, no hex" (AGENTS.md #2) obliga a reescribir su tema entero de todos modos.

Lo que se evita comprando es poco: la matriz de 5-6 semanas desde el lunes (`lib/calendar/grid.ts`) y la posición vertical de un bloque por su hora son ~120 líneas sin ramas.

## Con librería de fechas: `@internationalized/date`

Acá sí. `scheduled_at` es `timestamptz` y viaja en UTC, pero la hora que se pinta es la de `users.timezone` (`America/Merida`, default `America/Mexico_City`): si el SO está en otra zona, `new Date(iso).getHours()` muestra un horario que **no** es el que PostFast va a publicar. Y la aritmética que el módulo necesita —"¿a qué día pertenece este instante?", "+30 minutos", "el lunes de esta semana"— es exactamente donde `Date` + `setHours` se equivoca en silencio al cruzar un cambio de horario de verano.

`@internationalized/date` (~8 KB, la misma de react-aria) da `ZonedDateTime` con IANA de verdad y tipos inmutables. El formateo sigue siendo `Intl` nativo encima, en `es-MX`.

Dos cosas hay que decir explícitas y están centralizadas en `lib/calendar/tz.ts`:

- **La semana empieza en lunes.** En CLDR la semana de `es-MX` empieza en domingo, así que `startOfWeek(date, "es-MX")` devuelve el domingo. Se pasa `"mon"` a mano.
- **Los formatters de fecha calendárica van fijados a UTC.** Reciben un `CalendarDate` (un día, sin instante); dejar que `Intl` aplique la zona local correría el día una casilla para cualquiera al oeste de Greenwich.

`components/schedule/date-utils.ts` (F6) sigue usando la zona del navegador. Es un hueco conocido de aquel módulo; el Calendario no lo hereda, y cuando se unifiquen el destino es este módulo.

## Sin librería de drag & drop

Ya estaba decidido: el addendum de ADR-014 dice que una propiedad con dos escritores —un gesto continuo y una animación state-driven— se anima con CSS + variable, nunca con motion, y que el arrastre es escritura directa al DOM sin duración ni curva. `SidebarResizeHandle.tsx` es el precedente. `dnd-kit` daría DnD por teclado, pero esa necesidad ya la cubre el menú ⋮ → "Reprogramar", que la spec exige igual para mobile (donde no hay drag).

## Un endpoint nuevo, no uno extendido

`GET /cards/conflicts` responde "¿choca con algo ya programado?" — solo `scheduled`, sin filtros — y lo consume el ScheduleDrawer para pintar sus markers. El Calendario pregunta otra cosa: "¿qué hay en pantalla?", en todos los estados, con filtros de red / estado / carpeta. Son dos preguntas distintas a la misma tabla; fusionarlas obligaría a que cada llamada declare qué mitad del comportamiento quiere.

`GET /api/cards?from&to` pega contra el índice `cards_calendar (user_id, scheduled_at)`, que existe desde el modelo inicial esperando justo esto. Sin paginación: el rango es un mes por construcción, y el techo duro (`MAX_CALENDAR_RANGE_DAYS = 100`) existe para que un `from` de 1970 no se traduzca en un scan de la tabla entera. El filtro por carpeta hace `INNER JOIN chats` — la carpeta vive en el chat, no en la card, así que una card huérfana (`chat_id` null, el chat se borró) nunca matchea un filtro por carpeta, y eso es correcto: ya no hay de dónde derivarla.

`GET /api/cards/drafts` es aparte porque los borradores **no tienen fecha**: no caen en ningún rango.

## El estado vive en la URL

`/calendario?v=semana&d=2026-08-23`. No en un store: así el back del navegador funciona, la vista se comparte por link, y el deep-link "Ver en calendario" de una card de Chat es simplemente una URL en vez de un canal de mensajes entre módulos. Los valores son las palabras en español que ve el usuario, porque la URL es parte de la interfaz.

Un solo escritor: se guarda el **día enfocado** y el mes se deriva de él. Guardar los dos por separado obliga a sincronizarlos en cada movimiento (flecha derecha el día 31 cambia de mes), que es donde aparecen los estados imposibles.

## La agrupación multi-red se deriva, no se guarda

Un grupo es "estas cards comparten `group_id` **y** el mismo `scheduled_at` exacto". No hay tabla, ni columna, ni flag. Por eso reprogramar una sola red rompe el grupo sin que nadie escriba nada, y devolverla a la hora original lo reconstituye — que es literalmente el comportamiento que pide `presencia-calendario.md` §4. Persistirlo obligaría a mantener sincronizado un espejo de algo que ya se puede leer.

## Cómo quedó el arrastre (F7 PR3)

`lib/calendar/use-drag-schedule.ts`, sin librería y sin motion:

- **Umbral de 6 px** antes de considerar que hay gesto. Es lo que deja convivir "click para ver" y "arrastrar para mover" en el mismo elemento; sin él, el temblor de mano de cualquier click abriría un arrastre.
- **`setPointerCapture` + listeners sobre el elemento agarrado**, no sobre `window` — igual que `SidebarResizeHandle`.
- **La posición del fantasma se escribe directo al DOM** (`ghost.style.transform`), cero renders por frame. Lo único que es estado de React es el día bajo el cursor, que cambia unas pocas veces por segundo y tiene que repintar los resaltados.
- **`elementFromPoint` para resolver el destino**, no `pointerenter` por celda: con el fantasma pegado al cursor, el puntero nunca "entra" a la celda de abajo. El fantasma lleva `pointer-events: none` justamente para que esa consulta lo atraviese.
- **Escape aborta** el gesto en curso.

**Mover conserva la hora de pared, no el instante.** Arrastrar un post de las 18:00 al martes lo deja a las 18:00 del martes, aunque en el medio haya un cambio de horario de verano y eso sean 23 o 25 horas reales. `movedToDay` lo resuelve con `toCalendarDateTime` + `toZoned`, no sumando milisegundos.

**Optimista, con recarga en el fallo.** La grilla se actualiza antes de que conteste el servidor: soltar tiene que sentirse instantáneo o el gesto pierde lo que lo hacía valer. Pero revertir a la copia local **no alcanza**: reprogramar es, del lado del servidor, cancelar el post viejo en el proveedor y crear uno nuevo (ADR-009), así que si lo segundo falla la card **no vuelve sola a donde estaba** — `CardsService` la deja en `draft` (rechazo explícito) o en `failed` (fallo ambiguo). Se revierte para que el hueco no dure el viaje de ida y vuelta, y enseguida se recarga para quedarse con la verdad.

**El click después del gesto.** El navegador dispara un `click` de compatibilidad al terminar cualquier gesto de puntero, y `stopPropagation` en el `pointerdown` no lo evita: son eventos distintos. Sin marcarlo, soltar una publicación abría además su vista. `justDragged()` (ventana de 250 ms) es lo que consulta quien atiende el click.

De paso quedó implementada una regla de la spec que faltaba: **click en un post abre SU vista; click en la celda abre el panel del día** — "intención específica vs intención general" (§3). Cada píldora corta la propagación hacia su celda.

**Soltar un borrador no programa.** Abre el drawer con la fecha puesta: el Calendario decide el DÍA y el Chat decide la hora, cada módulo con su responsabilidad.

## Las vistas Semana y Día (F7 PR4)

`lib/calendar/timeline.ts` es toda la geometría: minutos desde medianoche ↔ píxeles, imantado, carriles. Cuatro decisiones que el diseño no cerraba.

**El eje son 24 horas, no 6:00–23:00.** La spec dibujaba la franja útil, pero recortar significa que una publicación de las 02:00 existe en vista mes y **no existe** en semana — la misma card visible o no según dónde la mires. En vez de recortar, la vista abre desplazada a unas dos horas antes de ahora (`initialScrollTop`), que deja lo inmediato arriba sin esconder lo que acaba de pasar.

**Arrastrar en semana cambia día Y hora; en mes solo el día.** No es una inconsistencia: en mes la celda es un día entero y no dice nada de horarios, así que mover conserva la hora de pared. En semana la posición vertical **es** la hora, y soltar a la altura de las 14:00 tiene que programar a las 14:00 — cualquier otra cosa contradice lo que el usuario está viendo. El imantado es de 15 minutos: alcanzable con el mouse y suficientemente fino para dejar algo a las 14:15.

Eso obligó a que el motor del arrastre reporte **dónde** dentro del destino se soltó, no solo cuál era. `use-drag-schedule` expone `overOffsetY` y el destino se marca con `data-drop-time` cuando ese offset significa algo; la semántica la pone quien llama, el motor sigue sin saber de calendarios.

**Los solapes se reparten en carriles.** Dos publicaciones a las 18:00 y 18:15 ocupan la misma franja; `layoutDay` las parte en media columna cada una, como cualquier calendario. La alternativa —dejarlas superpuestas— hace que la de atrás sea ilegible y casi imposible de agarrar para arrastrarla. Un "racimo" es una cadena de entradas que se pisan entre sí, y todas comparten el mismo número de carriles para no quedar de anchos distintos sin motivo visible; un carril se reusa en cuanto su último bloque terminó. Como los posts no tienen duración, "se pisan" es que disten menos de `BLOCK_MINUTES` (una hora), que es el alto que ocupa un bloque.

**La vista Día no tiene banda lateral.** La spec la llenaba con horarios óptimos del Ritmo (F9). Mismo criterio que con las metas de la barra de cadencia: no se construye una superficie vacía esperando datos que no existen. Lo que la vista gana con todo el ancho son bloques más ricos, que es su razón de ser frente a semana.

## Regiones de scroll: la ruta declara que se hace cargo

Ver el addendum de [ADR-014](./adr-014-estrategia-de-animacion.md). En resumen: la ruta pone `handle: { ownScroll: true }` y `ProtectedLayout` apaga su contenedor genérico. Declarativo en la ruta, no un contexto nuevo: es información estática de la pantalla, y `useMatches()` ya la propaga.

## Responsive: tres bandas, no dos (F7 PR5)

El módulo tiene tres regiones que compiten por ancho (bandeja de borradores, grilla, panel del día) y no aguantan el mismo trato en todos los tamaños:

| Banda    | Borradores          | Celdas del mes     | Panel del día       | Arrastre |
| -------- | ------------------- | ------------------ | ------------------- | -------- |
| ≥1024    | columna de 300px    | píldoras con texto | inspector lateral   | sí       |
| 768–1023 | rail de 56px        | píldoras con texto | inspector lateral   | sí       |
| <768     | hoja inferior modal | puntos por estado  | hoja inferior modal | no       |

El corte de 1024 no es cosmético: con la bandeja abierta a 820px las celdas caen a ~66px de ancho y una píldora deja de leerse; como rail suben a ~101px. El estado se maneja igual que el sidebar del shell (`sidebar-store.ts`): lo que se guarda es **la decisión del usuario** (`userDraftsCollapsed: boolean | null`) y `null` significa "manda el viewport" (`userDraftsCollapsed ?? !isDesktop`). Así un colapso explícito sobrevive un resize y el default sigue siendo el correcto para cada banda.

Abajo de 768 el arrastre no existe (no hay puntero fino) y con él se va la única forma de mandar un borrador a una fecha. La reemplaza un botón **"Programar"** por borrador dentro de la hoja, que abre el `ScheduleDrawer` sin fecha precargada — el mismo drawer del drop, sin el gesto.

Las hojas inferiores del módulo comparten `components/calendar/BottomSheet.tsx` (backdrop + `FloatingFocusManager modal` + `lockScroll` + `sheetUp`). Son **modales**, a diferencia del inspector de escritorio: en un teléfono la hoja ocupa la pantalla, así que fingir que el fondo sigue vivo sería mentir. En la banda de 768–1023 conviven un panel del día NO modal y un `ScheduleDrawer` que ya es hoja modal; por eso el drawer marca su raíz con `data-schedule-drawer` en **las dos** ramas — sin esa marca, el primer click adentro del drawer cerraba el panel que lo abrió.

## Los filtros viven en la URL y se aplican en dos lugares distintos

`?carpeta=&red=&estado=` (`lib/calendar/filters.ts`), y a diferencia del resto del estado de la URL se escriben **sin** `replace`: cada cambio empuja una entrada de historial, que es lo que hace que el back deshaga un filtro en vez de sacarte del módulo. Los tres valores se validan antes de pedir —`carpeta` como uuid— porque un valor inventado se iba derecho al endpoint y volvía un 400 que el usuario veía como un banner de error sin causa visible. Red y estado son listas repetibles, carpeta es una sola. La grilla los aplica en el **servidor** (van como query al endpoint de rango) y la bandeja de borradores en el **cliente**: un borrador no tiene `scheduled_at`, así que nunca entra en una consulta por rango, y son pocos por definición. El DTO del borrador trae el chat y no la carpeta, así que la carpeta sale de `chats-store` (addendum del 2026-12-24); hasta entonces ese filtro se ignoraba en la bandeja.

`canceled` no está entre los estados filtrables: cancelar la programación devuelve la card a `draft`, así que un filtro "Cancelado" no encontraría nunca nada.

Detalle de implementación que cuesta caro olvidar: los memos y efectos que dependen de los filtros se anclan a una **clave string** (`filtersKey`), no al objeto. El objeto es nuevo en cada render y compararlo por referencia recarga en bucle (mismo bug que las `CalendarDate` en el PR1).

## Estados especiales

Cuatro tienen dueño claro y uno se decidió acá:

- **Primera vez** (sin posts y sin borradores), **periodo vacío** y **nada coincide con los filtros** son avisos flotantes que NO bloquean la grilla: el usuario tiene que poder seguir explorando y navegando meses.
- **Sin conexión** y **canal desconectado** van como banda ámbar arriba de la grilla, no como overlay: lo que ya se cargó sigue siendo útil.
- **Canal desconectado** sale de `GET /api/channels/disconnected` y **no** se cruza con las cards del periodo. Cruzarlo fue el primer intento y estaba mal: `cards` viene filtrado del servidor, así que marcar el filtro "Borrador" —o entrar por un link ya filtrado— hacía desaparecer el aviso con el problema intacto. El cruce tampoco agregaba nada: programar exige `social_account_id`, así que una red sin cuenta no puede tener nada programado. El fetch de desconectadas es perezoso en `use-channels.ts`; el Calendario lo pide explícitamente al montar porque es la pantalla donde eso importa.

El esqueleto se muestra **solo en la primera carga** del módulo (`everLoaded`): al cambiar de mes la grilla conserva lo anterior, que se lee mejor que parpadear a vacío y volver. `everLoaded` exige haber visto un ciclo completo (`loading` en true y de vuelta en false): el store arranca en `loading: false`, así que un efecto que solo mire `!loading` lo marca en el primer render y deja el esqueleto muerto.

"Primera vez" es una afirmación sobre la **cuenta**, no sobre el periodo: se decide con los chats (toda publicación nace en Chat, así que cero chats es cero publicaciones posibles) más cero borradores. Con `cards` —que es solo el rango visible— un usuario con meses de historial que avanzaba tres meses veía el onboarding.

## Correcciones del QA manual (F7.1)

**La semana empieza en domingo.** F7 arrancó en lunes tomando la spec al pie de la letra ("7 columnas, Lun a Dom"), pero esa frase describía una grilla, no una convención regional: el CLDR de es-MX empieza en domingo y es lo que espera un usuario mexicano. `WEEK_START` en `tz.ts` es la única fuente; el resto pasa por `weekStart()`. El único sitio que asumía lunes por su cuenta era el resaltado de fin de semana (columnas 5 y 6 → ahora 0 y 6). Queda una inconsistencia anotada: `components/schedule/date-utils.ts` tiene su propio `startOfWeekMonday`, usado por el `WeekStrip` del drawer, que no lee `WEEK_START`.

**El "+N más" se mide, ya no se asume.** `capEntries` usaba un tope fijo de 3 filas. Como la celda es `overflow-hidden`, en una pantalla más baja que ancha (1680×1050) las píldoras que no cabían se recortaban **sin sumarse al contador**: decía la verdad sobre el cap, no sobre lo que se ve. Ahora `MonthGrid` mide el alto real de una fila con un `ResizeObserver` y calcula el cupo; a 1050px de alto entran 4 y a 600px entra 1, y en los dos casos el número coincide con lo que falta.

**El esqueleto reserva el ancho de la bandeja.** Antes pintaba solo la grilla, así que al resolver la carga aparecía de golpe la columna de 300px y el calendario se encogía. Ahora recibe `withDrafts`/`draftsCollapsed` y la grilla arranca y termina en la misma caja.

## El modal "Ver" tiene tamaño fijo (F7.1)

440px de ancho y alto fijo de `85dvh`, no `max-h`. Dos motivos distintos:

- **El ancho** se acerca al de un teléfono, que es donde la publicación se va a ver de verdad. A 680px la previsualización se leía como un documento, no como un post.
- **El alto fijo** existe porque `max-h` hacía que el modal cambiara de tamaño entre una publicación de dos líneas y una de veinte, y peor: al navegar las redes de un grupo multi-red, saltaba en cada pestaña. Con alto fijo el encabezado y el pie quedan clavados, la previsualización se ancla arriba por el flujo normal del documento y el sobrante queda vacío abajo.

  Trampa que el review cazó: la zona de scroll tiene que ser un **bloque**, no un contenedor flex. En un `flex-col`, `min-height:auto` resuelve a `0` para un hijo cuyo overflow no es `visible` — y la card de previsualización es `overflow-hidden`. El resultado era que la card se comprimía al alto disponible y se recortaba sola, así que el scroller **nunca** desbordaba y no aparecía barra: una publicación de LinkedIn de 3000 caracteres se leía hasta la mitad y no había forma de llegar al resto. Medido: card de 167px con 614px de contenido. Con alto fijo este error es peor que con `max-h`, porque antes el contenedor al menos crecía.

La previsualización en sí sigue variando **por arquetipo** (`visual_first` / `video_script` / `text_first`) y no por red: lo único que cambia entre redes es logo, color y límite de caracteres. Hacerla fiel a cada feed es su propia tarea, anotada en el backlog de Notion — este PR solo le da el marco correcto.

## Interacción, tras el QA manual (F7.1)

**El arrastre es multi-card.** `DragState.cards` es una lista y no una card. Un grupo multi-red se ve como un bloque unido por un borde, así que arrastrar una sola de sus redes lo rompía en silencio — y la agrupación es derivada (`groupId` + `scheduledAt` idéntico), de modo que basta con que una cambie de instante. Ahora el gesto nace del **contenedor** del grupo y viaja con las N redes; el click sigue siendo por fila, que es lo que abre la publicación tocada. El líder (`cards[0]`) manda para el veredicto: todas comparten instante por definición.

**La bandeja de borradores es un destino de drop.** `data-drop-drafts` en el `<aside>`, detectado por el mismo `elementFromPoint` que ya resolvía las celdas. Soltar ahí una publicación programada la devuelve a borrador — el camino inverso al de programar, con la misma confirmación y el mismo Deshacer que "Cancelar programación" del menú. Solo se ofrece como destino cuando lo que viaja ya tiene fecha: arrastrar un borrador hacia la bandeja no significa nada.

**El conflicto se comprueba también al confirmar en el drawer**, y con el criterio duro (misma red, mismo instante exacto), no con la ventana blanda de ±30 minutos que el drawer ya usaba para avisar mientras se elige. Los dos conviven a propósito: el aviso informa durante la edición, el diálogo aparece al confirmar. Es el mismo `ConflictDialog` del arrastre, para que el mismo problema se vea igual sin importar por dónde se llegue.

**"Programar de todas formas"** es la cuarta salida del diálogo, con la jerarquía visual más baja. La spec dice que un conflicto informa y **nunca** bloquea; sin esa salida, quien de verdad quería dos publicaciones de la misma red a la misma hora tenía que rendirse y repetir la hora a mano.

**Los racimos de la vista Semana se miden en píxeles, no en minutos.** `layoutDay` cerraba racimo comparando `minutes >= clusterEnd` con `BLOCK_MINUTES` fijo, pero el bloque declara `minHeight` y crece con su contenido: un grupo de tres redes mide ~66px, o sea más de una hora de eje, e invadía el bloque de la hora siguiente — que, al no "pisarse" según los minutos, se dibujaba a ancho completo y quedaba encimado. Ahora `spanOf(entry)` convierte el alto real a minutos de eje y el reparto de carriles se hace sobre eso.

**Abajo de 1024px manda el ancho, no la preferencia.** Tanto la bandeja (`userDraftsCollapsed`) como el sidebar del shell (`userCollapsed`, que además persiste en `localStorage`) vuelven a `null` al cruzar el breakpoint hacia abajo. La decisión no se borra: se suspende, y al volver a escritorio se aplica de nuevo.

**Táctil.** Tres causas encadenadas, en orden de importancia:

1. La hoja del `ScheduleDrawer` usaba `h-full` en su contenido, y en la rama móvil el contenedor es `max-h-[85vh]` sin altura definida — `h-full` no aplica, el contenido crecía por contenido y el `overflow-hidden` de la hoja recortaba el pie. Los botones de confirmar quedaban **fuera de la pantalla** (medido: y=927 con viewport de 844) y el cuerpo tampoco desplazaba, porque nada lo obligaba a desbordar. `min-h-0 flex-1` junto al `h-full` arregla las dos ramas.
2. Esa misma rama no usaba `FloatingOverlay lockScroll`, a diferencia de `Modal` y `BottomSheet`: el documento de atrás seguía siendo la zona de scroll.
3. Los contenedores desplazables no declaraban `touch-action: pan-y` ni `overscroll-behavior: contain`, así que el gesto se encadenaba al padre.

## Descartado

- **Reutilizar `cards-store.ts`.** Indexa por `chatId` (`byChatId`), que es la pregunta del Chat. La del Calendario cruza chats, incluye cards huérfanas y cambia con los filtros. Compartir store obligaría a inventar una clave que sirva para las dos preguntas.
- **`date-fns` + `date-fns-tz`.** Más conocida, pero su soporte de zona es un add-on que convierte a `Date` local por dentro: más fácil equivocarse justo en el borde de DST, que es el único motivo por el que se trae una librería de fechas.
- **Un breakpoint único de 768.** Dejaba la banda de tablet con la bandeja de 300px comiéndose la grilla, o sin bandeja teniendo ancho de sobra. El rail resuelve las dos.
- **Guardar la preferencia de vista en el perfil.** El usuario que abre un link de semana quiere ver esa semana, no su default. La URL gana.
- **Grilla de 6 filas fijas.** Rellenar siempre a 6 deja una fila entera de días de otro mes en la mitad de los meses y, con filas `1fr`, le roba alto a los días que sí importan. Se renderizan las semanas que el mes realmente ocupa (5 o 6).

## Addendum (2026-09-16, F8.6) — un solo store de cards, normalizado

La entrada "Reutilizar `cards-store.ts`" de **Descartado** tenía razón sobre la pregunta y se equivocaba
sobre el remedio. El Chat y el Calendario siguen preguntando cosas distintas, pero tenerlas en dos stores
hacía que una misma card viviera en tres copias (`cards-store` por chat, `calendar-store` por rango y
bandeja, y la foto de `schedule-drawer-store`) que se sincronizaban a mano: cada acción terminaba en un
`refresh(chatId)` o un `reload()` para que la otra pantalla se enterara. F8.6 empuja cambios desde el
servidor (SSE), y con tres copias cada evento hubiera tenido que saber a qué copias tocar.

**Lo que quedó.** `stores/cards-store.ts` guarda cada card **una vez** (`byId`) y las vistas guardan ids:
`chatIds[chatId]`, `range.ids` (la consulta del Calendario) y `draftIds`. La "clave que sirva para las
dos preguntas" que se temía no hace falta: cada pregunta conserva su lista, y lo que comparten es la
entidad. `calendar-store.ts` se borró.

- **Pertenencia.** Cuando una card cambia, `apply()` actualiza la entidad y decide si sigue en cada
  lista con `lib/cards/membership.ts`, que es espejo exacto de `listDrafts` y `listByRange` del servidor.
  Así una card que el worker publica sale sola de una grilla filtrada por "Programado", y un borrador que
  se programa cruza de la bandeja a la grilla sin recargar. El filtro de carpeta se resuelve con la
  carpeta del chat (`chats-store`); si el cliente no conoce ese chat, no adivina: vuelve a pedir el rango.
- **Guardia de orden.** El DTO trae `updatedAt` y `apply()` ignora una versión más vieja que la que ya
  tiene. La misma card llega por la respuesta de una mutación, por una recarga y por el stream; sin la
  guardia, la que llega último gana aunque sea la más vieja. Empate gana la que llega, porque el optimismo
  del arrastre escribe copias con el mismo `updatedAt`.
- **Mutaciones.** Cancelar, programar y reprogramar aplican la card que devuelve el servidor en vez de
  recargar. `reload()` queda solo en caminos de error, donde no se sabe qué quedó.
- **El drawer** guarda ids y lee las cards vivas; su `key` sigue saliendo de los ids pedidos, así que un
  cambio de estado con el drawer abierto actualiza el encabezado sin remontarlo ni borrar lo que el
  usuario llenó. El callback `onDone` del drawer desapareció: existía solo para que el Calendario se
  enterara de algo que ahora ya ve.
- **Selectores con `useShallow`.** Las listas se arman desde `byId` en cada lectura; sin comparación
  superficial zustand v5 re-renderiza en bucle, y los `useMemo` de `calendario.tsx` (`entriesByDay`,
  `conflictDays`…) perderían su identidad estable.

Todos los stores llevan el middleware `devtools` de zustand con acciones nombradas, activo solo en dev,
para inspeccionarlos con Redux DevTools.

## Addendum (2026-09-29, F10.5 PR5) — programar juntas unifica el `group_id`

El chat gana la selección multired: marcar cards de turnos distintos y programarlas juntas (decisión del founder: "si las programé al mismo tiempo, son un grupo").

- **Cómo se agrupan.** Como el grupo sigue siendo derivado (`group_id` + mismo `scheduled_at`), `scheduleGroup` les asigna un `group_id` nuevo y común a las cards que programa cuando vienen de más de un grupo (`CardsService.unifyGroup`). Lo hace en su propia transacción, antes de programarlas, y con `notifyChanged`.
- **Qué no cambia.**
  - Las que se quedan en borrador (`keepDraft`) conservan el suyo.
  - Hermanas del mismo turno no se tocan.
  - El calendario no cambia: las ve y las arrastra como a cualquier grupo.
- **Horas distintas.** Con "Personalizar por red", comparten `group_id` pero no hora, así que no se juntan, igual que dentro de un turno.
- **Si una falla.** Si una card del lote falla al programarse, queda en borrador con el grupo nuevo. Es inocuo: sin hora, no forma grupo en el calendario.

## Addendum (2026-12-24) — la bandeja, en mazos por conversación

La bandeja deja de ser una lista plana: un mazo por conversación que se abre en su lugar (el porqué de producto está en `presencia-calendario.md` §3).

- **El grupo es derivado, como el multi-red.** `groupDrafts` (`lib/calendar/draft-groups.ts`) agrupa por `card.chatId` en cada render y no se guarda nada. Al entrar, el orden es el de primera aparición, porque `listDrafts` ya manda los borradores del más nuevo al más viejo.
- **El orden no cambia en vivo.** Una conversación que ya está en la bandeja conserva su lugar y solo las nuevas entran arriba (`stableOrder`). Reordenar mueve el mazo en el DOM, y eso le quita el puntero a la tarjeta que se arrastra: un borrador que llegaba por el stream cancelaba el gesto (`lostpointercapture`). También evita que un programado viejo que vuelve a borrador suba su conversación como si fuera la más reciente.
- **El título y la carpeta salen de `chats-store`, no del DTO.** Meter el título en la card serían dos copias del mismo dato: un chat renombrado se vería viejo en la bandeja hasta recargarla. Mover un chat de carpeta en otro dispositivo no llega por el stream (`moveToFolder` no avisa), así que poner el filtro de carpeta vuelve a pedir los chats, igual que la grilla le vuelve a preguntar al servidor.
- **Un chat tiene tres respuestas, no dos.** Encontrado, eliminado (`null`) y todavía no se sabe (`undefined`). Mientras no se sabe, el borrador conserva su mazo con el título genérico "Conversación" y pasa el filtro de carpeta; así nada salta de lugar ni se vacía en falso.
- **Quién carga los chats.** `useDraftGroups` no da por hecho que el sidebar ya los pidió: en móvil no está montado. Si un borrador apunta a un chat desconocido vuelve a pedir las dos listas, activos y archivados, y solo si no está en ninguna lo da por eliminado. Pregunta una vez por id: un chat borrado seguiría siendo desconocido tras cada respuesta y se pediría en bucle. Si la petición falla, reintenta cada vez más espaciado, hasta cada 32 s: `LiveCards` solo refresca listas que ya habían cargado, así que rendirse dejaría el título genérico hasta salir del Calendario.
- **Qué mazo está abierto vive en la ruta.** El panel se desmonta al cerrar la hoja móvil, y perdería el estado. El que sale abierto por default se queda fijo mientras siga en la bandeja: si siempre fuera el primero, un borrador que llega por el stream cerraría el mazo en uso, y desmontar la tarjeta que se arrastra cancela el gesto (`lostpointercapture`).

**Límites aceptados.** Con el filtro de carpeta puesto, un chat que se mueve en otro dispositivo no cambia la bandeja hasta volver a elegir el filtro (o si falla la petición de ese momento). La causa es que `moveToFolder` no avisa por el stream, y ahí va el arreglo: volver a pedir los chats en más momentos desde el cliente se probó y abría carreras con lo que el usuario hace en el sidebar. Y si un chat se archiva o desarchiva en otra pestaña justo entre las dos lecturas de la lista, sus borradores salen en "Sin conversación" hasta volver a entrar.

**Descartado:** un endpoint que devuelva los borradores ya agrupados (la agrupación tendría que rehacerse en el cliente con cada evento en vivo) y arrastrar el mazo entero (acción en bulk, no-objetivo de V1).
