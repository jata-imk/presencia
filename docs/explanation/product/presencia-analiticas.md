# Presencia — Módulo Analíticas

> Este documento describe el módulo de evaluación de Presencia: Analíticas.
> Cubre QUÉ hace, POR QUÉ está diseñado así y CÓMO se siente usarlo. Para el
> producto a nivel macro, leer primero `presencia-overview.md`; para su
> gemelo que mira hacia adelante, `presencia-ritmo.md`. Diseño: proyecto
> "Presencia Analytics Overview" en Claude Design (escritorio 1440, claro; el
> oscuro y el móvil se derivan de los tokens y del patrón de Ritmo). Se
> construye en F12 sobre la ingesta de F8.7.

---

## 1. Qué es y por qué importa

### Su rol

Analíticas responde _"¿cómo me fue?"_. Es el **retrovisor**: muestra qué pasó
con cada publicación que ya salió, sin recomendar nada. Ritmo toma ese mismo
pasado y lo convierte en una decisión ("publica los martes a las 6"); Analíticas
enseña la evidencia.

| Módulo         | Mira hacia | Pregunta                              |
| -------------- | ---------- | ------------------------------------- |
| Ritmo          | Adelante   | ¿Cuándo y sobre qué debería publicar? |
| Calendario     | Ahora      | ¿Qué pasa esta semana?                |
| **Analíticas** | **Atrás**  | **¿Cómo me fue?**                     |

### Un solo número para los dos

Ritmo y Analíticas hablan de la misma materia prima, así que **calculan con la
misma fórmula** (ADR-022). Si Ritmo dice "+18%" y Analíticas "+12%" para lo
mismo, el producto se contradice sobre su propio dato y nadie puede saber cuál
está mal. Por eso ninguna de las dos pantallas calcula nada: las dos le
preguntan al mismo motor.

### El principio: un número solo vive donde puede sostenerse

Es la misma regla de honestidad de Ritmo. Aquí tiene cuatro consecuencias que
se repiten en todo el módulo:

1. **Lo que la red no reporta se dice, no se rellena.** "No disponible" nunca
   es un cero.
2. **Las redes no se comparan entre sí.** Instagram reporta alcance, TikTok
   reporta vistas: son unidades distintas. Toda comparación es contra **tu
   propio promedio en esa misma red**.
3. **Sin muestra suficiente, no hay conclusión.** Se dice cuántas
   publicaciones faltan.
4. **Coincidencia no es causa.** Los hallazgos se escriben en pasado y con su
   base: "tuvieron", no "funcionan".

---

## 2. Cómo se siente: un flujo completo

Domingo. Jose lleva dos meses publicando con Presencia.

1. Abre **Analíticas**. Arriba: "Rendimiento de 23 publicaciones · últimos 30
   días" y cuatro números con su cambio contra los 30 días anteriores.
2. **Tus mejores publicaciones:** cinco, con la primera en grande. Cada una
   dice cuánto rindió sobre su promedio en esa red.
3. **Hallazgos:** "En Instagram, tus carruseles tuvieron 2.4 veces más
   interacción que tus imágenes sueltas. Basado en 18 publicaciones." Con un
   botón: "Crear en Chat".
4. Otro hallazgo habla de su voz: "En Instagram, tus publicaciones sin emojis
   tuvieron 31% más interacción. Basado en 14." Con dos botones: "Agregar a
   «Así escribes»" y "No". Agrega el rasgo.
5. Baja a las lentes. En **Por red** ve que LinkedIn dice "No disponible":
   LinkedIn no comparte estadísticas de perfiles personales. En **Por
   publicación** ordena por fecha y abre una.
6. El detalle muestra sus métricas, cuándo se midieron y cómo le fue a la
   misma idea en otras redes. "Abrir chat de origen" lo regresa a donde la
   escribió.

Otro día, desde el Chat: en una card publicada da clic en **"Ver
estadísticas"** y cae directo en ese detalle.

---

## 3. Los componentes y su propósito

### La barra de control

- **Periodo:** 7, 30 (por defecto) o 90 días.
- **Red:** todas, o una. La lista ofrece las redes donde publicaste en el
  periodo.
- Si la última medición tiene **6 horas o más**: "Actualizado hace 7 horas"
  (o "ayer", "hace 2 días"). La ingesta mide una vez al día lo que ya tiene
  más de dos días, así que con poca actividad la nota sale seguido. Siempre es
  cierta: es una nota, no una alarma.
- Periodo, red y lente viven en la URL: al volver del chat de origen con
  "atrás", la pantalla queda como estaba.

### El resumen del periodo

Cuatro números, cada uno con su cambio contra el periodo anterior del mismo
largo.

| Número            | Qué es                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Publicaciones** | Cuántas salieron en el periodo                                                                                                                                                              |
| **Alcance**       | Personas alcanzadas, sumando las redes que lo reportan. Dice cuáles                                                                                                                         |
| **Interacciones** | Me gusta + comentarios + compartidas                                                                                                                                                        |
| **Engagement**    | Con una red elegida: su tasa (interacciones entre alcance) o, si esa red no reporta alcance, interacciones por publicación. Con "Todas las redes": el desglose por red, sin un número único |

**Por qué el cuarto número no es uno solo.** Una "tasa de engagement" que mezcle
Instagram con TikTok promedia tasas con conteos: da un número que parece dato y
no tiene unidad. El diseño original lo mostraba como "4.4%"; en su lugar la
celda lista cada red con su número y su cambio. Al elegir una red, vuelve a
ser un solo número.

La lista va primero con las redes donde más publicaste, y al final las que no
reportan. Caben 4; con más, "y 2 redes más" lleva a la lente Por red. El orden
lo pone el motor, y es el mismo de la lente: las dos son la misma lista.

**Cómo se compara con el periodo anterior.** El total que ves es el de hoy (lo
mismo que ves en la red). Pero el cambio "vs periodo anterior" compara cada
publicación **en sus primeras 24 horas**: si no, una publicación de hace seis
semanas siempre le ganaría a una de ayer, solo por haber tenido más tiempo. Un
tooltip lo explica.

Por eso las dos ventanas del cambio van corridas un día: "los últimos 7 días"
de la comparación terminan ayer a esta hora, y lo que salió hoy aparece en el
total pero todavía no en el cambio. Con menos de 5 publicaciones medidas en
cualquiera de las dos ventanas, el cambio no se muestra ("Sin periodo anterior
para comparar"): con dos publicaciones por semana, "+300%" es ruido. El
engagement cambia en puntos ("+0.4 pts") o en interacciones por publicación
("+9"); el alcance y las interacciones, en porcentaje; las publicaciones, en
unidades ("+4").

### Tus mejores publicaciones

Las cinco que más rindieron **sobre tu promedio en su red**. Un TikTok con
"+62% sobre tu promedio en TikTok" y un post de Instagram con "+40% sobre tu
promedio en Instagram" sí se pueden ordenar entre sí; "6.8% contra 5.9%" no.

Solo aparecen publicaciones de redes donde ya hay muestra (10 medidas; ver
"Qué ventana mira cada cosa" en la sección 4), y solo las que **superaron** su
promedio: una con "−8% sobre tu promedio" no es de tus mejores aunque quede
quinta. Por eso pueden ser menos de cinco. La sección nunca inventa un ranking:

- Sin muestra en ninguna red: "Con unas publicaciones más te diremos cuáles
  rindieron por encima de tu promedio."
- Con muestra, pero ninguna arriba de su promedio: "En este periodo ninguna
  publicación superó tu promedio."

Si la imagen de una publicación se eliminó de Biblioteca, su miniatura muestra
el ícono de su formato, igual que en el Calendario. Aplica también a la tabla
y al detalle.

La primera va más ancha y más alta. Con menos de cinco, las tarjetas guardan
su tamaño y el espacio que sobra queda vacío: una sola no se estira a todo el
ancho. Cada tarjeta abre el detalle de su publicación, y al cerrarlo vuelves a
la tarjeta. En móvil son tarjetas horizontales, con la miniatura a un lado.

### Hallazgos

Hasta tres tarjetas. Cada una dice qué se vio, **en qué red**, sobre cuántas
publicaciones, y ofrece una acción. Miran siempre tus últimos 90 días, y el
subtítulo de la sección lo dice. Detalle en la sección 5.

### Las tres lentes

Tres formas de ver las mismas publicaciones:

- **Por red.** Una tarjeta por red: su engagement, cuántas publicaciones,
  alcance (o lo que reporte), interacciones y unas barras con la evolución del
  periodo. Una red que no reporta lo dice ahí mismo, con cuántas publicaciones
  tuvo. Con una red elegida arriba, la lente muestra solo esa.
  - Las barras son tramos iguales del periodo (7 de un día, 5 de seis o 9 de
    diez), no semanas de calendario. Solo se rotulan los extremos: la fecha del
    primer tramo y "Hoy". Cada barra dice su rango y su valor al pasar el mouse
    ("28 oct – 3 nov · 5.6%"). El tramo más alto va en rosa, y uno sin
    publicaciones medidas es un muñón gris, no un cero.
- **Por publicación.** Una tabla: miniatura, red y título, fecha, alcance,
  interacciones y **"Sobre tu promedio"** (el rendimiento; el diseño la
  llamaba "Engagement"). Se ordena por cualquier columna, y lo que no tiene
  número va siempre al final. Una publicación de menos de 24 horas dice "hace
  2 horas" en vez de su fecha. En móvil cada fila es una tarjeta.
- **Por concepto.** La misma idea publicada en varias redes, lado a lado. "Mejor
  en TikTok" sale de dónde rindió más **sobre tu promedio de esa red**, no del
  número más grande, y solo aparece cuando al menos dos de sus redes tienen
  con qué compararse. Solo incluye lo que se adaptó a más de una red dentro de
  Presencia y salió en el periodo. Con una red elegida arriba, muestra las
  ideas que pasaron por ella, con todas sus redes: comparar entre ellas es el
  punto de la lente. Tocar una red abre el detalle de esa publicación.
  - Cada red lleva una barra que sale de un eje común: a la derecha lo que
    rindió sobre tu promedio, a la izquierda lo que quedó abajo. La escala es
    la misma para toda la lente, así que dos barras iguales son el mismo
    número aunque estén en ideas distintas.
  - Una red sin número dice por qué, en corto y con su razón: "En camino",
    "No disponible" (la red no reporta), "Sin medición" o "Sin comparar"
    (menos de 24 horas, o la red todavía sin 10 publicaciones medidas).
  - Sin ideas en más de una red en el periodo: "Todavía no adaptas una idea a
    más de una red en este periodo."

### El detalle de una publicación

Un panel de 470 px encima de la pantalla, con velo (pantalla completa en
móvil, con "Volver"). Se abre desde una fila de "Por publicación", que queda
resaltada, o llegando con `?post=<cardId>`. Se cierra con la X, con Esc o
tocando el velo, y el foco vuelve a la fila. Abrir y cerrar reemplaza la
entrada del historial, como el periodo y la red: "atrás" saca de Analíticas
(si llegaste desde el chat, regresas al chat).

- **Vista previa** (la portada, vertical para un guion de video; sin imagen,
  el título sobre el tinte), red, fecha y hora de publicación y carpeta
  ("Sin carpeta" si no tiene). Debajo, el texto, recortado con "Ver más".
- **Sobre tu promedio en {Red}:** el mismo número de la fila. El diseño no lo
  traía, pero es el número central de toda la pantalla. Sin él, "sin
  comparar" y por qué: se compara a las 24 horas, o la red todavía no tiene
  10 publicaciones medidas, o la red no reporta.
- **Métricas:** alcance, impresiones, me gusta, comentarios y compartidas, las
  que esa red reporte. Lo que no llegó dice "No disponible", y una nota abajo
  lo nombra ("TikTok no reportó alcance para esta publicación"). Una
  publicación sin ningún número (en camino, no reporta, sin medición) no
  enseña cinco "No disponible": en su lugar va la caja de su estado, con su
  porqué (§4).
- **Cuándo se midió:** "Medido hace 3 horas".
- **En otras redes · sobre tu promedio:** si es parte de un concepto. Cada
  red abre su propio detalle en el mismo panel.
- **Acciones:** "Ver en Instagram" (si guardamos el enlace), "Abrir chat de
  origen" (llega al chat con el panel en esa card) y "Adaptar a otra red"
  (lo mismo, con el composer precargado: "Adapta el borrador de Instagram a ";
  en móvil llega sin el panel, que taparía el composer). Sin chat de origen,
  esas dos no aparecen.
- **Estados propios:** cargando, "No encontramos esa publicación" (borrada,
  ajena o sin publicar) y error con "Reintentar".

### "Ver estadísticas"

El botón que estaba apagado desde F6 se prende en toda card publicada y lleva a
Analíticas con el detalle de esa publicación abierto (`/analiticas?post=`):

- **Chat:** en el banner de "Publicado" y en el pie del panel de la
  publicación. Los dos conviven: el banner se va con el scroll.
- **Calendario:** en el menú ⋮ de la publicación y en el modal "Ver" (en un
  grupo multi-red, el de la pestaña activa).

También se prende si la publicación no tiene medición (se publicó por un
proveedor que no devuelve el id del post): el detalle abre en "Sin medición
para esta publicación" y dice por qué, en vez de esconder el botón sin
explicación.

---

## 4. Cómo se mide, sin letra chiquita

### De dónde salen los números

De la misma ingesta que Ritmo (F8.7): Presencia le pregunta a la red por cada
publicación, seguido al principio (cada hora en sus primeras 12) y cada vez
menos, hasta los 30 días. Después de eso el número se congela: es el último
que se midió.

### Qué reporta cada red

| Red                        | Qué da                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------- |
| Instagram, Facebook        | Alcance, impresiones, me gusta, comentarios, compartidas                           |
| TikTok, YouTube            | Me gusta, comentarios, compartidas; dicen dar vistas en vez de alcance (ver abajo) |
| Threads                    | Lo que reporte de las cinco                                                        |
| LinkedIn (perfil personal) | **Nada.** LinkedIn solo comparte estadísticas de páginas de empresa                |
| X                          | **Nada** por ahora                                                                 |

**Las vistas, todavía sin confirmar.** Al construir el motor (F12, noviembre de 2026) no había una sola publicación medida de TikTok ni de YouTube, y no se
supo en qué campo llegan las vistas. Hasta ver la primera, el alcance de esas
redes dice "No disponible" y su detalle muestra las impresiones tal como
llegan; no se presenta nada como "vistas" sin haberlo comprobado (addendum F12
de ADR-022).

### Los cuatro estados de una publicación

| Estado             | Cuándo                                                                                                      | Qué se ve                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Medida             | Tiene al menos un número, de cualquiera de las cinco métricas                                               | Sus métricas                                                        |
| Métricas en camino | Salió hace poco y la red aún no reporta                                                                     | "Métricas en camino. Instagram suele tardar unas horas en reportar" |
| No reporta         | La red contestó sin números                                                                                 | "No disponible", con el motivo de esa red                           |
| Sin medición       | Presencia no pudo seguirla (se publicó por un proveedor que no devuelve el identificador de la publicación) | "Sin medición para esta publicación"                                |

Son estados distintos del mundo, no grados del mismo vacío. Decirle "sigue
publicando para ver tus números" a alguien con perfil personal de LinkedIn
sería prometerle algo que nunca va a llegar. Por eso, en una red que no
reporta, una publicación de hace dos horas ya dice "No disponible" y no
"Métricas en camino". Pasadas las 24 horas, una que la red contestó vacía es
"No reporta", y una que nunca se pudo medir es "Sin medición".

### Qué ventana mira cada cosa

El periodo elegido (7, 30 o 90 días) decide **qué publicaciones se listan**.
No decide con cuántas se saca un promedio: con 7 días casi nadie tendría
muestra, y las secciones aparecerían y desaparecerían al cambiar el selector.

| Qué                                                          | Ventana                                                                                                        |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Resumen, lentes, tabla                                       | Las publicaciones del periodo elegido                                                                          |
| Cambio "vs periodo anterior"                                 | El periodo elegido contra el anterior del mismo largo, las dos ventanas corridas 24 horas                      |
| "Tu promedio en esa red" (mejores, rendimiento, "Mejor en…") | El periodo elegido o los últimos 30 días, lo que sea más largo. Con 30 días es el mismo promedio que usa Ritmo |
| Hallazgos                                                    | Siempre los últimos 90 días, sin importar el selector. La sección lo dice: "En tus últimos 90 días"            |

Los umbrales (10 publicaciones medidas en la red, 5 por grupo) se cuentan
dentro de esa ventana, no dentro del periodo elegido.

---

## 5. Hallazgos, y la voz

### Qué es un hallazgo

Una diferencia en **tus** publicaciones, dentro de **una** red, que aguanta
tres pruebas:

1. **Muestra:** al menos 5 publicaciones en cada grupo comparado y 10 en esa
   red. Es el mismo umbral de Ritmo: dos umbrales para la misma pregunta
   ("¿alcanza la muestra?") serían dos respuestas distintas.
2. **Tamaño:** una diferencia de al menos 25%.
3. **No depende de un golpe de suerte:** si quitas la mejor publicación del
   grupo ganador y la peor del otro, la diferencia sigue ahí. Un solo post
   viral (o uno que salió roto) no es un patrón.

Todo se compara a las 24 horas de publicado, para que la edad no decida.

### Qué se compara

| Tipo                  | Ejemplo                                                                                                           | Acción                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| **Formato**           | Carrusel contra imagen suelta; imagen contra solo texto                                                           | "Crear en Chat"                   |
| **Día de la semana**  | En Facebook, los martes contra el resto de la semana; o fin de semana contra entre semana                         | "Ver en Ritmo"                    |
| **Rasgo de tu texto** | Con y sin emojis, con y sin hashtags, corto contra largo, abre con pregunta o no, con y sin signos de exclamación | "Agregar a «Así escribes»" / "No" |

Los rasgos se leen del texto que se publicó, no del borrador. En un video, del
caption: el gancho y el guion se dicen, no se leen.

- **Cada rasgo tiene dos lados**, y gana el que rindió más: "sin emojis" o
  "con emojis", "abre con una pregunta" o "no abre con una pregunta". Lo que
  se propone sumar depende del lado ("Casi sin emojis" o "Usa emojis").
- **Corto contra largo** se parte en la mediana de esa red, y el hallazgo dice
  el corte: "tus publicaciones de menos de 180 caracteres". Un corte fijo no
  sirve: un caption de TikTok y un post de LinkedIn viven en largos distintos.
- **Emojis, hashtags y signos de exclamación:** ninguno contra al menos uno.
- **Solo cuenta lo que escribiste con tu Voz de marca** (F12.7). Lo que salió
  de una carpeta con voz propia es de ese cliente, y no dice nada de cómo
  escribes tú. En formato y día sí cuenta.

- **Formato** es lo que se publicó (carrusel, una imagen, video o solo texto),
  no el tipo de card: en cada red el tipo de card es siempre el mismo
  (Instagram siempre es visual, TikTok siempre es video), así que "video
  contra texto" nunca puede pasar dentro de una red.
- **Día de la semana** se compara de pocas maneras y siempre las mismas: un
  día contra el resto de la semana, o fin de semana contra entre semana. Buscar
  "tus mejores días" y juntarlos encontraría una diferencia siempre, aunque
  fuera azar. El día es el tuyo, en tu zona horaria.
- El hallazgo nombra siempre al grupo que rindió más. Un día flojo no se dice
  solo ("el domingo tuvo menos"); aparece como su otra cara, "entre semana".
- Como mucho uno por tipo y por red, y en la sección los tres de mayor
  diferencia. Con una red elegida arriba, solo los de esa red.
- "Crear en Chat" abre un chat nuevo con la idea escrita en la caja ("Quiero
  hacer un carrusel para Instagram sobre ") y **no la manda**: el tema lo
  pones tú. "Ver en Ritmo" abre Ritmo en esa red.
- Sin hallazgos, la sección dice por qué:
  - Ninguna red con muestra: "Con unas publicaciones más encontraremos
    patrones en tu contenido."
  - Hay muestra, pero ninguna diferencia aguantó las pruebas: "Todavía no hay
    una diferencia que se sostenga en tus últimos 90 días."

### Cómo se dice

> En Instagram, tus publicaciones sin emojis tuvieron 31% más interacción que
> las que sí llevan. Basado en 14 publicaciones (6 sin, 8 con).

Desde el doble, la diferencia se dice en veces: "tus carruseles tuvieron 2.4
veces más interacción que tus publicaciones de solo texto".

- **En pasado.** "Tuvieron", nunca "funcionan mejor" ni "te conviene".
- **Con su red y su base**, siempre.
- **Sin causa.** Presencia vio una coincidencia en tus datos; no sabe por qué
  pasó. Puede que los posts sin emojis fueran, además, los de un tema que le
  importa más a tu audiencia.

### La voz ↔ el engagement

Cuando el hallazgo es sobre un rasgo de tu texto, es también una pista sobre
tu voz. Funciona igual que «Aprender de mis ediciones»
(`presencia-configuracion-voz-de-marca.md`, sección 14), con otra evidencia:
allá, lo que tú corriges; aquí, cómo le fue.

- **"Agregar a «Así escribes»"** suma el rasgo ("Casi sin emojis") a tu Voz de
  marca. Desde ahí, lo que Presencia escriba por ti lo respeta. La tarjeta
  confirma ahí mismo ("Agregado a tu voz" + "Ver mi voz"); la próxima vez que
  entres ya se ve como "Tu voz ya lo dice". Al dar clic se vuelve a mirar tu
  voz de ese momento: si mientras tanto llenaste los 8 rasgos, o agregaste el
  lado contrario (desde otra red de la misma sección), lo dice y no agrega
  nada.
- **"No"** se anota: ese hallazgo no vuelve a preguntar con la misma
  evidencia, solo con publicaciones posteriores. En concreto, vuelve cuando esa
  red tiene cinco publicaciones medidas nuevas y el hallazgo se sigue
  sosteniendo con los 90 días completos. Mientras, su lugar en la sección lo
  toma el siguiente. La tarjeta sale de la vista al decir "No"; el hueco se
  llena la próxima vez que cargue la pantalla.
- **"Ver mi voz" y "Revisar mi voz"** llevan a Configuración › Voz de marca,
  directo a «Así escribes».
- **Si tu voz ya lo dice** ("Sin emojis"), el hallazgo se muestra sin botón:
  confirma lo que ya haces.
- **Si tu voz dice lo contrario** ("Usa muchos emojis"), no hay "Agregar". El
  hallazgo dice "Tu voz dice «Usa muchos emojis»" y ofrece "Revisar mi voz",
  que lleva a Configuración › Voz de marca, y "No", que hace lo mismo que en
  una propuesta: se anota y no vuelve con la misma evidencia. Presencia nunca
  cambia ni quita un rasgo por su cuenta.
- **La propuesta también aparece en Configuración › Voz de marca**, junto a
  las de tus ediciones, con el mismo punto de aviso. Decidir en un lugar la
  resuelve en los dos. Ahí no compite con formato ni día: salen las que se
  pueden agregar, de todas tus redes. Si dos redes (o tus ediciones) proponen
  el mismo rasgo, es una sola tarjeta. "Tu voz dice lo contrario" no sale
  ahí: ya estás en la pantalla donde se revisa.
- **Con «Aprender de mis ediciones» apagado**, las propuestas no aparecen en
  Configuración. El hallazgo en Analíticas sigue ahí: es un dato sobre tus
  publicaciones, y viniste a verlo.

**Nada cambia sin que digas que sí.** Es la misma promesa de toda la voz viva.

---

## 6. Estados especiales

### Cero absoluto

Sin publicaciones: "Todavía no hay datos. Cuando publiques tus primeras
piezas, aquí vas a ver cómo te fue." Con "Crear mi primera publicación".

### Poca data

Hay publicaciones pero no alcanzan para comparar. Los números se muestran; los
cambios dicen "Sin periodo anterior para comparar"; Hallazgos dice "Con unas
publicaciones más encontraremos patrones en tu contenido". Nada se inventa.

### Métricas en camino

Una publicación de hace dos horas aparece con su aviso azul en vez de ceros.

### Red que no reporta

LinkedIn personal y X: su tarjeta en "Por red" lo dice y cuenta sus
publicaciones. No es un error ni algo que el creator pueda arreglar.

### Cuenta por reconectar

La red sí reporta, pero la conexión se cayó: "Necesitamos permiso para ver tus
estadísticas de Instagram" + "Reconectar", que lleva a Configuración › Canales
conectados.

### Datos desactualizados

Si la última medición tiene 6 horas o más: "Actualizado hace 7 horas" en la
barra de control. Lo demás se ve igual; es una nota, no una alarma.

### Cargando

Esqueletos con la forma real de cada sección.

### Error

"No pudimos cargar tus analíticas. Tus datos siguen ahí. Inténtalo de nuevo."

- "Reintentar". (El diseño no lo traía.)

### Publicación fuera del periodo

Si "Ver estadísticas" abre una publicación más vieja que el periodo elegido,
el detalle abre igual. La lista de atrás no cambia.

---

## 7. Decisiones de producto importantes

### Por qué una vista y no tabs por sección

Mismo razonamiento que Ritmo: resumen, mejores y hallazgos son lo que se lee
de un vistazo; las lentes son para escarbar. Una sola pantalla, ordenada de
lo que se mira a lo que se consulta.

### Por qué las lentes sí son tabs

Las tres muestran **lo mismo** cortado distinto. Verlas a la vez sería repetir
la información tres veces.

### Por qué "sobre tu promedio" y no el número crudo

El número crudo premia a la red, no a la publicación. Un TikTok mediocre
siempre va a tener más vistas que un gran post de LinkedIn. "Sobre tu promedio
en esa red" responde lo que el creator quiere saber: cuáles de **mis**
publicaciones salieron mejor de lo normal.

### Por qué los hallazgos piden tanto para aparecer

Un hallazgo falso es peor que ninguno: el creator cambia su contenido por un
ruido. Con 5 contra 5 publicaciones la estadística es frágil; por eso además
del umbral se pide una diferencia grande y que no dependa de un solo post. Los
primeros meses habrá pocos hallazgos, y está bien.

### Por qué el hallazgo de voz propone y no aplica

Presencia ve coincidencias, no causas. La decisión de cambiar cómo suena una
marca es del creator, y con un clic es suficiente fricción para que sea suya.

### Por qué sin librería de gráficas

Las únicas gráficas son barras chicas. Se dibujan a mano, como los mapas de
calor de Ritmo y el Calendario (ADR-018): una librería pesaría más que todo lo
que se dibuja.

---

## 8. Lo que conscientemente NO incluye en V1

El diseño de Claude Design dibuja más de lo que V1 construye. Lo que queda
fuera, y por qué:

- **Tipo de contenido por IA** (educativo, personal, promocional…), su columna
  y su filtro. Necesita clasificar cada publicación con un modelo. Es el
  insight del overview ("tus posts educativos…") y es el primer candidato
  cuando V1 esté en uso.
- **Historial importado.** Publicaciones anteriores a Presencia, con su marca
  "Importada". Depende de un endpoint del proveedor que nadie ha sondeado.
- **Métricas de cuenta:** seguidores, visitas al perfil, alcance de la cuenta.
  La ingesta es por publicación; esto sería otra tabla y otro job, y nacería
  vacío.
- **Reporte en PDF** y **filtro por carpeta o cliente.** Son la herramienta
  del community manager. F12.7 hizo de cada carpeta un cliente, pero estos dos
  quedaron en el backlog, sin fase.
- **Periodo personalizado.** Tres ventanas alcanzan, y las publicaciones dejan
  de medirse a los 30 días.
- **Guardadas, tiempo de visualización, espectadores únicos.** La ingesta
  normaliza cinco métricas.
- **Gráfica de evolución por publicación.** Los datos existen; el detalle
  muestra el último número.
- **Comparar redes entre sí** y **benchmarks contra otros creators.**
- **Predicción** ("este post va a explotar"). Mismo no-objetivo que en Ritmo.
- **Actualización en vivo.** Los números cambian cada hora; se refrescan al
  entrar.

---

## 9. Cómo se integra con el resto del producto

**Con Ritmo:** mismo motor, verbo opuesto. El hallazgo de día de la semana
manda a Ritmo, que es donde se decide el horario.

**Con Chat:** "Ver estadísticas" en las cards publicadas trae aquí. "Crear en
Chat" de un hallazgo abre un chat nuevo con el formato precargado, como las
propuestas de Ritmo. "Abrir chat de origen" regresa a donde nació la
publicación.

**Con Calendario:** "Ver estadísticas" en las publicaciones del pasado.

**Con Configuración (Voz de marca):** los hallazgos de rasgos proponen
ajustes a «Así escribes» (sección 5).

**Con Biblioteca:** las miniaturas son las imágenes de Biblioteca. Si una se
elimina, la publicación muestra el ícono de su formato; sus números no
cambian.

---

## 10. Pendiente de diseño (brief para Claude Design)

El proyecto "Presencia Analytics Overview" cubre el núcleo en escritorio y
claro. Falta una pieza nueva y dos ajustes; el oscuro y el móvil se derivan en
código.

### 10.1 El hallazgo de voz (pieza nueva)

**Dónde:** en "Hallazgos", junto a los de formato y día. Misma tarjeta, con
otra acción.

**Contenido:** la frase del hallazgo, su base ("Basado en 14 publicaciones (6
sin, 8 con)") y una línea chica que diga qué se agregaría: "Se suma a «Así
escribes»: Casi sin emojis".

**Variantes a dibujar:**

| Variante             | Qué se ve                                                                            |
| -------------------- | ------------------------------------------------------------------------------------ |
| Propone              | "Agregar a «Así escribes»" (primario) y "No"                                         |
| Agregado             | Confirmación en la misma tarjeta: "Agregado a tu voz" + "Ver mi voz"                 |
| Ya lo dice tu voz    | Sin botones: "Tu voz ya lo dice: «Sin emojis»"                                       |
| Contradice tu voz    | "Tu voz dice «Usa muchos emojis»" + "Revisar mi voz" y "No"                          |
| «Así escribes» lleno | 8 rasgos ya: "Tu voz ya tiene 8 rasgos. Quita uno para agregar este." + "Ver mi voz" |

**Referencia:** la tarjeta de propuesta de «Aprender de mis ediciones» en
"Voz de marca v3". Debe sentirse de la misma familia.

**Anchos:** 1440 y 390, claro y oscuro.

### 10.2 Ajuste: la celda de engagement con "Todas las redes"

En lugar de "4.4%", una lista corta: logo de la red, su número y su unidad
("5.2%" o "86 por publicación"), hasta 4 redes. Con una red elegida, vuelve al
número grande del diseño actual.

### 10.3 Ajuste: "Tus mejores publicaciones"

El número grande de cada tarjeta pasa de "6.8% engagement" a "+62% sobre tu
promedio en TikTok". El número crudo queda como dato secundario.

### 10.4 Lo que se quita del diseño

El botón "Generar reporte", el filtro "Todas las carpetas", "Personalizado" en
el periodo, la columna y el filtro "Tipo de contenido", la marca "Importada",
el bloque "Métricas de cuenta", y en el detalle las filas de guardadas, tiempo
promedio y espectadores únicos (sección 8).
