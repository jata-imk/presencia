# ADR-022 · Un solo motor de métricas: la fórmula vive fuera de los módulos

**Decisión:** toda conclusión derivada de `post_metrics` —promedios, "+%", rachas, cadencia— se calcula en un único módulo (`apps/api/src/metrics/`, con la aritmética pura en `engagement.ts`) que no pertenece a ninguna pantalla. Ritmo lo consume primero y Analíticas después; ninguno de los dos calcula lo suyo. El motor devuelve números y un `modo`, nunca copy ni formato.

Con la fórmula vienen cuatro reglas, y son parte de la decisión, no detalles de implementación:

1. **`NULL` no entra al promedio.** Un post cuyos `likes`, `comments` y `shares` son los tres nulos queda fuera de toda agregación. Los nulos individuales se saltan; nunca se traducen a `0`.
2. **Una sola base por red y por ventana.** Si todos los posts con datos traen `reach`, la base es la tasa (`interacciones / reach`); si a uno le falta, la red entera se calcula en interacciones absolutas. La base elegida viaja en la respuesta.
3. **Edad de referencia de 24 h (±6 h).** De la serie de cada post se elige el snapshot tomado más cerca de sus primeras 24 horas de vida. Los posts que no la cumplieron todavía no entran; los que solo tienen mediciones fuera de la tolerancia, tampoco.
4. **Umbral y herencia.** Un "+%" se publica con N ≥ 5 en el grupo y N ≥ 10 del usuario en esa red. Se calcula primero por franja horaria (8 grupos de 3 h) y luego por día×franja donde haya muestra; la celda fina que no llega hereda el lift de su franja y queda marcada como heredada.

**Razón:** las cuatro reglas son la diferencia entre un número y una mentira con formato de número, y las cuatro se pueden incumplir de maneras que nadie nota.

- **Dos módulos con la misma fórmula divergen.** Ritmo ("qué hacer") y Analíticas ("qué pasó") son vistas opuestas de la misma materia prima. Si cada uno agrega por su cuenta, el día que alguien ajuste el filtrado de nulos en uno, el otro se queda viejo: Ritmo diría "+18%" y Analíticas "+12%" para exactamente lo mismo, los dos con cara de dato, y no habría forma de saber cuál está mal. Es el modo de falla clásico de la lógica duplicada, y acá el costo no es un bug de render: es que el producto se contradiga sobre su propio diferenciador.
- **`NULL ≠ 0` es inútil si solo se respeta al guardar.** ADR-021 ya lo declaró para la escritura. Un `AVG()` que mezcle ausencias con ceros lo deshace en la lectura, y el resultado es exactamente el que ese ADR describe: le dice al usuario que su mejor horario es el peor. La regla tiene que vivir donde se promedia.
- **La base mixta produce un número sin unidad.** Promediar tasas con conteos no falla ni avisa; da un número plausible. Y quedarse solo con los posts que traen `reach` sería peor: cambiaría la muestra según la red y la hora, que es justo la dimensión que se está midiendo.
- **Sin edad de referencia se mide el calendario, no el horario.** El último snapshot de un post de ayer y el de uno de hace tres semanas no miden lo mismo: el segundo tuvo veinte días más para acumular. Compararlos concluye que publicar hace tres semanas fue mejor idea.
- **Sin herencia, el "+%" no aparece nunca.** La rejilla es de 7 días × 8 franjas = 56 celdas. Pedirle N ≥ 5 a cada una exige 280 publicaciones dentro de una ventana de 30 días: diez diarias. El DoD de F9 promete que el "+%" aparece pasado el umbral, y con granularidad fija esa promesa sería inalcanzable por aritmética. Calcular primero por franja lo vuelve alcanzable con ~40 publicaciones, y marcar la celda como heredada mantiene la honestidad: la UI dice de dónde salió el número.

El umbral de 5 no es nuevo: es el mismo que se fijó para los hallazgos de Analíticas el 2026-09-18. Dos umbrales distintos para la misma pregunta ("¿alcanza la muestra?") serían dos respuestas distintas sobre el mismo dato.

**Descartado:**

- **Las queries dentro del servicio de Ritmo**, extrayéndolas cuando llegue Analíticas. Es más rápido hoy y es exactamente el escenario que la decisión de producto del 2026-09-18 pidió evitar por escrito, antes de que existiera el código. Extraer después significa hacerlo con dos consumidores vivos y un comportamiento que ya nadie recuerda por qué es así.
- **Construir ya las tres unidades de análisis de Analíticas** (por post, por red, por concepto multi-red). Es infra sin consumidor: nadie la ejercita, nada la valida y el primer uso real la va a cambiar. Lo que se fija ahora es la **frontera** —dónde vive la fórmula— no el catálogo de agregaciones.
- **Vista materializada o tabla de agregados.** La ventana es de 30 días y las filas por usuario son decenas: la query en vivo cuesta milisegundos. Un agregado precalculado agrega una cosa que puede quedar rancia y otra que hay que invalidar, sin resolver ningún problema que exista.
- **`AVG()` directo en SQL sobre las cinco columnas.** Tentador y corto. Postgres ignora los `NULL` en `AVG`, lo cual suena bien hasta que se nota que eso cambia el denominador por columna: el promedio de `likes` se calcula sobre otros posts que el de `shares`, y sumarlos después mezcla muestras distintas. La suma por post, y solo después el promedio, es la que mantiene una sola muestra.
- **Comparar redes entre sí.** Facebook e Instagram reportan alcance, YouTube y TikTok reportan vistas. Un "engagement" que las cruce compara peras con manzanas. El "+%" es siempre contra el propio promedio del usuario **dentro de una red**.

**Lo que esta decisión NO cubre:** de dónde salen los números (ADR-009, ADR-021), cómo se presentan, ni el cold-start — con qué se llena la pantalla cuando el motor devuelve `cold` o `poca`. Esa heurística genérica por vertical es contenido, no cálculo, y vive en su propio lugar. Tampoco el backfill del historial previo, que cambiaría cuán seguido el motor puede contestar `full` sin cambiar nada de la fórmula.

**Contexto:** F9, 2026-09-20. Sale de una decisión de producto tomada dos días antes: Analíticas muestra la evidencia, Ritmo muestra la decisión, y las dos hablan del mismo número. El motor nace sin pantalla y con su consumidor a un PR de distancia, que es la única ventana en la que esta frontera se puede trazar gratis. Los cuatro modos que devuelve (`cold`, `poca`, `full`, `no_reporta`) son estados distintos del mundo y no grados de un mismo vacío: `no_reporta` —LinkedIn personal, X— es un hecho sobre la red, y decirle ahí al usuario "seguí publicando para desbloquear tus horarios" sería prometerle algo que nunca va a llegar.

## Addendum (2026-11-21, F12) — Analíticas: un solo análisis, totales de hoy y cambios a 24 h

**Decisión:** Analíticas llega como segundo consumidor y el motor suma **una sola operación**, `MetricsEngineService.analizar()`. Hace tres lecturas, sin importar el periodo: las cards publicadas, el último número de cada métrica y los puntos de 24 h. De su resultado salen los cuatro endpoints de `apps/api/src/analiticas/` (`resumen`, `redes`, `publicaciones` y `publicaciones/:cardId`); ninguno calcula por su cuenta. La aritmética vive pura en `metrics/analisis.ts`, al lado de `engagement.ts`. El detalle de una publicación usa `detalle()`, que reutiliza las mismas lecturas y la misma ventana de referencia, así que su "sobre tu promedio" es el mismo número que el de la tabla.

Las unidades que el cuerpo del ADR difirió ("infra sin consumidor") se construyen ahora porque ya hay pantalla que las valida. Lo hacen como rebanadas del mismo análisis, no como agregaciones paralelas:

- **por publicación:** estado, últimos números y lift;
- **por red:** contexto, totales, engagement y tendencia;
- **por concepto:** `groupId` viaja en cada publicación, así que la lente del PR 8 no necesita otra lectura (regla 13).

Las reglas nuevas, que son parte de la decisión:

1. **Los totales son lo que ves hoy: el último número que la red dio de cada métrica, columna por columna** (`ultimosNumeros`, `array_agg … filter (where col is not null)`). Se toma por columna y no "el último snapshot" porque un bucket nuevo con `null` en comentarios no borra el número que la red dio antes. Es la regla del `coalesce` de la ingesta, llevada a lo largo de la serie. "Medido hace" es el `captured_at` más reciente, traiga números o no.
2. **Los cambios "vs periodo anterior" se miden solo a 24 h, con las dos ventanas corridas 24 h**: `[ahora − P − 24 h, ahora − 24 h]` contra `[ahora − 2P − 24 h, ahora − P − 24 h]`.
   - Así todo lo que entra ya cumplió la edad de referencia, y una publicación de ayer no tira el número hacia abajo por no haber terminado de acumular.
   - Un cambio se calla (`null`, "Sin periodo anterior para comparar") si alguna de las dos ventanas tiene menos de 5 publicaciones con ese número. Es el mismo N del grupo.
   - Alcance e interacciones se expresan como porcentaje de la suma.
   - El engagement se expresa como diferencia absoluta en su unidad: puntos con `tasa`, interacciones por publicación con `interacciones`.
   - Publicaciones es un conteo: compara el periodo contra el anterior sin 24 h, y da `null` si el anterior no tuvo ninguna.
3. **Sin tasa cruzada entre redes.**
   - Con "Todas las redes", el engagement es una lista por red, nunca un número.
   - Las interacciones sí se suman entre redes, porque son conteos de lo mismo.
   - El alcance suma solo las redes que reportaron `reach` en el periodo, y la respuesta dice cuáles. El diseño mezclaba las vistas de TikTok en ese número; se decidió con Jose que no.
4. **La ventana de referencia ("tu promedio en esa red") es `max(P, 30)` días, terminando hoy.** Ahí se cuentan los umbrales (N ≥ 10 en la red para publicar un lift).
   - Con 30 días es la ventana de Ritmo, y la base, la muestra y el promedio coinciden **por construcción**: los dos llaman `valoresDeRed` + `promedioDe` de `engagement.ts`, extraídos en este PR de lo que antes hacían juntos `horariosCon` y `calcularHorarios`.
   - Hay una diferencia deliberada. Ritmo también cae a `poca` cuando ninguna franja llega a 5, porque su "+%" es por franja. Analíticas solo necesita el promedio de la red (`muestra = suficiente` con N ≥ 10).
   - Los hallazgos (PR 8) miran 90 días.
5. **El engagement mostrado es el nivel de hoy:** el promedio por publicación de `valorDe(últimos números)`, con la base de la red. Su cambio sale de los puntos de 24 h (regla 2).
   - Una red que todavía no tiene nada con 24 h (cuenta nueva) toma la base de sus últimos números. Con `interacciones` fija, mostraría "45" hoy y "4.2%" mañana, sin que nada cambiara más que la unidad.
   - El nivel no se calla por la `muestra`. Si los puntos de 24 h vinieron vacíos pero las mediciones posteriores traen números (un proveedor que falló un rato), el número de hoy existe y la tabla ya muestra esas publicaciones como `medida`.
6. **El lift es `valorDe(punto de 24 h) / promedio − 1`**, en porcentaje entero, solo con `muestra = suficiente`. Una publicación sin punto de 24 h (menos de 24 h de vida, o un hueco de ingesta) no tiene lift.
7. **El estado de una publicación se decide en este orden:**

   | Estado                        | Cuándo                                                                                           |
   | ----------------------------- | ------------------------------------------------------------------------------------------------ |
   | `sin_medicion`                | No tiene `platform_post_id`                                                                      |
   | `medida`                      | Tiene un número de cualquiera de las cinco métricas                                              |
   | `no_reporta`                  | Su red no reporta. Pasa aunque tenga dos horas: un LinkedIn personal nunca está "en camino" (\*) |
   | `no_reporta` / `sin_medicion` | Cumplió 24 h: `no_reporta` si se midió y vino vacía, `sin_medicion` si nunca se midió            |
   | `en_camino`                   | Ninguno de los anteriores                                                                        |

   (\*) "Su red no reporta" lo dice su historial: algo con 24 h en la ventana de referencia y ningún número (Ritmo: `conNumeros.length === 0`). Una cuenta nueva, o una red sin publicaciones en la ventana, no tiene historial, así que sus primeras publicaciones salen `en_camino` hasta cumplir 24 h. No se infiere de una medición vacía de pocas horas: Instagram también mide vacío las primeras horas (review del PR 14).

8. **La tendencia de "Por red" se arma por tramos iguales del periodo:** 7 de 1 día, 5 de 6 días o 9 de 10 días. No se usan semanas de calendario, porque una semana partida en la orilla dibujaría una caída que no pasó.
9. **`ultimaMedicion`** mira solo publicaciones de 30 días o menos, que son las que la ingesta sigue midiendo (`frescura.ts`). Por eso las publicaciones se leen desde `max(2P, 30)` días, aunque el periodo sea de 7.
10. **Los últimos números se piden por los ids de las cards leídas**, no por `post_metrics.published_at`, que puede venir nulo en filas de backfill.
11. **El orden de las redes lo pone el motor** (`porRelevancia`, PR 7): primero donde hay más publicaciones, al final las que no reportan, y si empatan, por nombre. La lista de engagement del resumen y la lente "Por red" son la misma lista; si cada pantalla la ordenara por su cuenta, se desincronizarían.

12. **"Tus mejores publicaciones" las elige el motor** (`mejoresDe`, PR 8): hasta 5, por lift. Solo entran las de lift > 0, porque una con "−8% sobre tu promedio" no es de tus mejores aunque quede quinta. El lift ya exige `muestra = suficiente`, así que una red sin muestra nunca aparece. Si empatan, va primero la más nueva. Viajan como `mejores: cardId[]` dentro de `/publicaciones`, sin endpoint propio.
13. **"Por concepto" también lo arma el motor** (`conceptosDe`, PR 8), sobre los posts **antes** del filtro de red. Con Instagram elegido, un concepto sigue trayendo sus hermanas de TikTok y Facebook, que una lista ya filtrada no tendría.
    - Un concepto es un `groupId` con dos o más publicaciones dentro del periodo.
    - "Mejor en" es el argmax del lift, nunca del número crudo. Solo existe con dos o más hermanas con lift y sin empate arriba.
    - Va dentro de `/publicaciones` (`conceptos`).
14. **Hallazgos** (`metrics/hallazgos.ts`, puro, PR 8). Se calculan sobre `analizar(90)`, sin importar el selector: sus `posts` son los de 90 días, y sus `contextos` cuentan la muestra en esa misma ventana. Endpoint propio: `GET /api/analiticas/hallazgos?red=`.
    - **`compararGrupos` hace las tres pruebas del lore doc:**
      - ≥ 5 por grupo;
      - el ganador rinde ≥ 25% más (con valores a 24 h en la base de la red);
      - sin la mejor publicación del ganador **ni la peor del perdedor**, la diferencia sigue ≥ 25%. El lore doc pedía solo la primera; la segunda salió en la review: un post roto (alcance 0) hunde al perdedor igual de solo que un viral infla al ganador.
        Solo entran redes con `muestra = suficiente` (≥ 10), el mismo umbral del lift.
    - **Formato es lo que se publicó, no el arquetipo.** El arquetipo va atado a la red, así que dentro de una red nunca cambia. Hay cuatro cubetas: `carrusel` (slides con dos o más imágenes; uno con una sola salió como imagen suelta), `imagen` (`assetIds`), `video` y `texto`. Un contenido ilegible no entra a ninguna: meterlo en `texto` inventaría una publicación sin imagen.
    - **El día de la semana se compara de ocho maneras fijas**: cada día contra el resto, fin de semana contra entre semana, y al revés. Juntar "los días buenos" encontraría siempre una diferencia, aunque fuera azar (decidido con Jose). El día es el del creator (`fechaLocal`), no el de UTC.
    - El hallazgo nombra siempre al grupo ganador. Un día flojo sale como "entre semana", nunca como "el domingo tuvo menos".
    - **Tope:** uno por (tipo, red), con la mayor diferencia. De todos, los 3 de mayor diferencia.
    - **`hayMuestra`** separa "con unas publicaciones más…" (ninguna red con muestra) de "no hubo una diferencia que se sostenga".
    - Las pruebas filtran mucho, pero no todo. Con solo la mitad de la prueba del golpe de suerte (quitar la mejor del ganador), el ruido del seed de dev sacaba un "entre semana" en TikTok (+35%, 23 contra 6) que nadie sembró; quitar también la peor del perdedor lo calló, y los dos hallazgos sembrados siguieron. Aun así, ningún umbral vuelve imposible el azar: por eso la frase va en pasado y sin causa (lore doc §5).
15. **El hallazgo de voz** (PR 9): un rasgo del texto publicado, con las mismas tres pruebas de `compararGrupos`, dentro de una red. Es el tercer tipo de `hallazgosDe` y compite por el mismo tope (uno por tipo y red, 3 en total).
    - **Solo lo escrito con la Voz de marca** (revisión de la fase F12.7): las cards con `folder_voice_id` no entran a este hallazgo, ni a la mediana de largo, ni a las cinco nuevas que hacen falta después de un "No". El rasgo se le propone a la voz del creator, y lo de un cliente hablaría por él. Formato y día las siguen contando.
    - **Cinco rasgos, los dos lados de cada uno** (decidido con Jose): emojis, hashtags y signos de exclamación (ninguno contra al menos uno; los hashtags cuentan los del campo y los `#tag` del texto), abre con pregunta (la primera oración abre con "¿" o termina en "?"; un "¿" a media línea empieza otra), y largo.
    - **Largo se parte en la mediana de la red** (`corteDeLargo`), redondeada, y el hallazgo la dice ("de menos de 180 caracteres"). Un corte fijo no sirve: un caption de TikTok y un post de LinkedIn viven en largos distintos. Con muchos textos del mismo largo los grupos salen disparejos; se acepta, porque la comparación sigue siendo honesta.
    - **Se lee lo que la audiencia leyó** (`textoPublicado`): en un video, el caption. El gancho y el guion se dicen, no se leen.
    - Los contadores, el texto de cada rasgo y sus regex de "ya lo dice" viven en `packages/shared/src/rasgos-de-texto.ts`, compartidos con «Aprender de mis ediciones»: el lado `sin` de emojis, hashtags, largo y exclamaciones es la misma regla, con el mismo rasgo ("Casi sin emojis").
    - **El motor no conoce la voz.** Dice qué lado ganó; `AnaliticasService` lee la voz default (`BrandVoiceRepository`, solo lectura, sin ciclo: BrandVoice no importa Metrics) y le pone `propuesta`: la llave `m-<rasgo>-<ganador>-<red>`, el rasgo que se sumaría y su estado contra «Así escribes» (`propone`, `ya_lo_dice`, `contradice`, `lleno`).
    - **Un "No" se guarda en `brand_voices.voice_proposal_decisions`**, la misma columna que las reglas de voz viva (decidido con Jose), y calla ese hallazgo hasta que la red tenga **cinco publicaciones medidas nuevas** (`NUEVAS_PARA_VOLVER`) publicadas después; con la ventana completa tiene que volver a sostenerse. Mientras, su lugar lo toma el siguiente rasgo de esa red. Solo calla el "No": un "Agregar" ya se ve como "Tu voz ya lo dice".
    - **Configuración** lo pide aparte (`GET /api/analiticas/propuestas-de-voz`, `hallazgosDeVoz`): sin el tope de 3 de la sección, hasta 3 por red, solo los que se pueden agregar, uno por rasgo (con `otrosIds` para las demás redes) y vacío con «Aprender de mis ediciones» apagado. Vive en Analíticas porque BrandVoice no importa Metrics; la web junta las dos listas.
    - Las comparaciones crecen (formato, día y diez lados de rasgo por red). La corrección por comparaciones múltiples se declinó en el PR 8 y sigue declinada: la prueba de dos lados y el 25% son el filtro, y el ruido del seed no sacó ningún falso de voz. El de largo en Facebook que sí sale es una coincidencia real del seed (el historial de Ritmo mide 29 caracteres y los martes plantados son más largos): justo el tipo de coincidencia por la que la frase va sin causa.

**Vistas de TikTok y YouTube.** No hay columna `views`, y `impressions` no se presenta como "vistas". El 2026-11-21 no había una sola fila de TikTok ni de YouTube en dev ni en prod, y ningún adapter lee `views` ni `plays`. Una red sin `reach` sale con alcance "No disponible", y sus impresiones crudas solo se ven en el detalle. Se revisa con la primera fila real: Upload-Post manda `primary_impressions_field` dentro de `raw`.

**Un bug de Ritmo que salió aquí.** `postsComparables` ordenaba solo por la distancia a las 24 h. Con buckets de 6 h son comunes dos mediciones a la misma distancia (a las 21 h y a las 27 h). Sin desempate ganaba la que Postgres devolviera primero, y eso depende del plan: la misma publicación salía con +56% en la tabla y +55% en su detalle. Ahora gana la posterior, que es la que ya cumplió la edad.

**Descartado:**

- **Un endpoint por sección con su propia query.** Cada uno armaría su versión del periodo y del promedio, que es justo la divergencia que este ADR existe para evitar.
- **Delta sobre los totales de hoy.** Una publicación de hace seis semanas siempre le ganaría a una de ayer (el argumento de la regla 3 del cuerpo).
- **Delta con las ventanas sin correr.** Las publicaciones de menos de 24 h saldrían del periodo actual y no del anterior, así que el cambio sesgaría siempre hacia abajo justo en el periodo de 7 días.
- **Mostrar el motivo crudo de `raw`.** Viene del proveedor, a veces en inglés. La pantalla escribe el porqué a partir del estado y la red.
- **Índices nuevos.** Con ~4 mil filas en dev las dos lecturas nuevas corren en milisegundos con seq scan, y a escala el índice único de `post_metrics` ya empieza por `user_id`. Sin migración.

**Contexto:** F12 PR 6, 2026-11-21. El diseño "Presencia Analytics Overview" se leyó completo. Además de las vistas, se desviaba del lore doc en otro punto: el hallazgo de día de la semana iba sin red y en presente. Manda el lore doc, y queda para el PR 8.
