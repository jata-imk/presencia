# Presencia — Módulo Chat

> Este documento describe el corazón creativo de Presencia:
> el módulo Chat. Cubre QUÉ hace, POR QUÉ está diseñado así,
> y CÓMO se siente usarlo. Para entender el producto a nivel
> macro, leer primero `presencia-overview.md`.

> **⚠️ Actualización de posicionamiento (importante).** Este
> documento se escribió originalmente con LinkedIn como red
> estrella y una sola card de publicación universal (texto
> protagonista, imagen acompañante). El posicionamiento
> cambió: el público es el **creator mexicano**, las redes
> primarias son **Instagram, Facebook y TikTok** (visuales),
> y el copy del producto va en **español mexicano (tuteo)**.
> En consecuencia, la card universal se parte en **tres
> arquetipos** (ver sección 2.bis y 3). Donde el flujo de
> ejemplo abajo use LinkedIn, léelo como ilustración del
> mecanismo, no como la red prioritaria. La mecánica
> conversacional (streaming, estados borrador/programado/
> publicado, drawer de programación, iteración) se reutiliza
> idéntica entre los tres arquetipos.

---

## 1. Qué es el módulo Chat y por qué es central

### Su rol en el producto

El módulo Chat no es "un feature más" de Presencia. Es **el
producto**. Todo lo demás (Calendario, Ritmo, Analíticas,
Biblioteca) son satélites que dan contexto al Chat o consumen
lo que se genera ahí.

Si el Chat falla, el producto falla. Si el Chat funciona,
todo lo demás puede ser mejorado con el tiempo sin perder
usuarios.

### El problema específico que resuelve

Cuando un creator tiene una idea para contenido, hay un
proceso mental complejo entre "tengo la idea" y "tengo el
post publicado". Ese proceso involucra:

1. Capturar la idea antes de que se pierda
2. Desarrollarla en un concepto sólido
3. Adaptarla al formato de cada red donde quiere publicarla
4. Decidir cuándo publicarla
5. Ejecutar la publicación

Las herramientas actuales rompen este proceso en pedazos
distintos manejados por distintas apps. El Chat de Presencia
los unifica todos en una sola conversación.

### La hipótesis fundamental

Si el chat conoce al usuario (su voz, su audiencia, sus
tendencias del nicho, sus posts pasados), el proceso de los
5 pasos arriba se siente como pedirle a un equipo creativo
real "hazme esto". El usuario sigue siendo el director, pero
deja de hacer el trabajo mecánico.

---

## 2. Cómo se siente usar el Chat: un flujo completo

Para entender el módulo, lo mejor es seguir un flujo completo
de un usuario real. Vamos con Jose (founder de Presencia),
que quiere crear contenido para promocionar su producto.

### Lunes a la mañana, Jose abre la app

Entra a Presencia desde el navegador. Login. El App Shell
carga con el módulo Chat ya activo por default (no hay
dashboard intermedio; entrás directo a crear).

**Lo que ve Jose:**

Una pantalla limpia con un saludo personalizado:

> **Hola, Jose**
> ¿Qué quieres publicar hoy?

Debajo del saludo, un input grande tipo "héroe visual".
Claramente es el elemento más prominente de la pantalla —
está pidiéndole que escriba.

El input tiene un placeholder cálido: _"Cuéntame qué quieres
crear hoy..."_

Debajo del input, una grilla de 4 cards de sugerencias. Las
dos primeras son fijas (siempre las mismas):

- ✨ **Ideas para esta semana** — Genera 5 conceptos basados
  en mis tendencias
- ✍️ **Hilo viral** — Estructura un thread o carrusel paso a
  paso

Y hay dos de reserva —📅 **Calendario del mes** y 🔄 **Adaptar
mi último post**— que solo aparecen cuando no hay tendencias
que mostrar, para que la grilla siempre tenga cuatro.

Las últimas 2 cards son dinámicas, vienen del módulo Ritmo,
y se diferencian visualmente con un badge "🔥 Tendencia":

- 🔥 **Tendencia · Subiendo** · Agentes de IA autónomos
  _Visto en tecnologia.mx_
- 🔥 **Tendencia · Nuevo** · Personal branding sin esfuerzo
  _Visto en marketingdirecto.com_

Estas dos cards cambian según el nicho del usuario y qué
está creciendo en su industria. Es una integración cross-
módulo que conecta Ritmo (estrategia) con Chat (ejecución)
sin obligar al usuario a navegar entre módulos.

> **Corregido en F9 (2026-09-20).** Este doc pedía un "+24%"
> en las cards de tendencia. `presencia-ritmo.md` §4 y §8 lo
> prohíben: para una tendencia no existe fuente real de la
> que salga ese número, y por eso Ritmo usa señal cualitativa
> (🔥 subiendo / 📈 estable / ✨ nueva). Lo que sí llevan, y
> es obligatorio, es la **fuente citada**. Este doc es
> anterior a esa decisión; manda Ritmo.

Debajo de las cards, un chip sutil de contexto:

> 🧠 Recordando tu voz de marca, audiencia y posts recientes

Click en ese chip abre un popover que muestra qué exactamente
sabe la IA sobre Jose (su tono configurado, audiencia
objetivo, posts recientes, tendencias monitoreadas). Genera
confianza: esta no es una IA genérica, es una IA que conoce
al usuario.

### Jose empieza a escribir

Jose tiene una idea concreta: quiere publicar sobre "tres
errores comunes al usar IA para crear contenido". Tipea en
el input.

A medida que escribe, varias cosas pasan:

1. El botón de enviar se activa (de disabled a primario)
2. La toolbar inferior del input muestra los botones disponibles:
   - ＋ un menú con lo que se agrega al mensaje: subir fotos y
     archivos (también con Ctrl/⌘+U) y el estilo de respuesta
     (ver "El estilo de respuesta"). Desde F10.10 también "Buscar en la web", que pone
     un chip quitable en la caja y obliga a buscar en ese
     mensaje (ver "Leer enlaces y buscar en la web"). Y desde el
     2026-12-26, "Crear una imagen", que genera una al enviar
     (ver "La imagen que propone el asistente").
   - 🎤 Grabar una nota de voz, a la vista junto a Enviar: no
     es algo que se agrega, es otra forma de escribir (ver
     "Las notas de voz").

Jose decide pedir el post directamente. Tipea:

> _"Hazme un post para LinkedIn sobre los tres errores más
> comunes que cometen los creators al usar IA para crear
> contenido. Tono educativo pero con un poco de humor."_

Hace click en enviar.

### La generación: streaming visible y transparente

El mensaje de Jose aparece a la derecha en un bubble con el
color de la marca (Plum Light). La respuesta de la IA empieza
a generarse a la izquierda.

> **F10.5 (implementado):** la respuesta de la IA ya no va en
> burbuja ni lleva avatar. Se lee como documento, a un ancho
> de ~700 px, y la burbuja se queda solo para lo que escribe
> el usuario, que es lo que distingue quién habla. Copiar y
> Regenerar aparecen en hover al pie del mensaje completo.

Pero no es solo "está cargando..." y después aparece todo.
Es una experiencia construida en fases:

**Fase 1 — Pensando (1-2 segundos)**
Aparece el avatar de la IA (logo isotipo de Presencia) con
tres dots animados al lado. Visualmente sutil pero indica
"está procesando".

**Fase 2 — Steps de tool calls (3-5 segundos)**
Aparecen mensajes pequeños y sutiles indicando qué está
haciendo la IA internamente:

> 🧠 Accediendo a tu voz de marca...
> 📊 Analizando posts educativos que funcionaron antes...
> 🔍 Revisando tendencias en marketing de contenido...

Cada step se va marcando como completado con un checkmark.

> **F10.5 (implementado):** los steps salen solo de lo que el
> backend de verdad reporta: los tool calls del turno. Hoy las
> únicas tools son las de crear borradores (ADR-005), así que
> la línea dice "Creando borradores…" con una fila por red y,
> al terminar, se pliega a "Creé 3 borradores". No se muestran
> pasos inventados ("Analizando tendencias…") que no ocurren.
> Si el mensaje trae varias cards seguidas, van bajo un
> encabezado "3 borradores · Instagram, LinkedIn, X".
> Un intento fallido que el modelo corrigió en el mismo turno
> (falló la card de una red y después la creó bien) no se
> muestra: ni como paso con error ni como fila roja. Pasó en
> prod el 2026-10-11, cuando el modelo pidió Facebook con la
> tool de texto y la rehízo con la visual: la card salió
> bien, pero el chat decía que no. Si nunca se corrige, el
> error sí se queda a la vista.
> Esta transparencia es estratégica: comunica que la IA está
> haciendo trabajo real y diferenciado, no solo generando
> texto random. Es la diferencia visual entre "ChatGPT
> genérico" y "asistente con contexto".

**Fase 3 — Streaming de la respuesta (5-10 segundos)**
La IA empieza a escribir su respuesta con efecto typewriter.
Texto que aparece letra por letra a velocidad natural (no
demasiado rápido).

Durante todo el streaming, hay un botón "⏹ Detener generación"
siempre visible. Si Jose ya tiene suficiente para entender
hacia dónde va, puede cortar.

### La IA responde con una card de publicación, no un mensaje normal

Acá está el momento clave del producto. La IA no responde
con texto plano dentro de un bubble. Responde con una **card
de publicación**: un componente especializado que comunica
"esto no es texto, esto es contenido listo para publicar".

**Cómo se ve la card en estado borrador:**

La card es notablemente más grande que un mensaje normal
(ocupa ~85% del ancho disponible). Tiene un border animado
de 2px con gradiente que rota continuamente entre Pink
Orchid → Blush Pop → Icy Blue, en ciclos de 4-5 segundos.
Hay también un glow exterior sutil con los mismos colores
a baja opacidad.

Este glow es identidad visual del producto. Comunica: "esto
está vivo, recién nacido, todavía es maleable". El glow
solo aparece en estado borrador. Cuando la publicación se
programa, el glow desaparece y el border se vuelve sólido
(señal visual de "esto ya está asentado").

**Estructura interna de la card:**

En la parte superior, un header con:

- Icono oficial de LinkedIn (azul corporativo, no genérico)
- Nombre "LinkedIn"
- Badge "✨ Borrador" en tinte Pink Orchid

A la derecha del header, un indicador sutil:

> ✓ Guardado en Biblioteca — Ver

Esto comunica que la publicación ya quedó automáticamente
guardada en el módulo Biblioteca (no requiere click manual
de "guardar"). Reduce fricción y refuerza que el contenido
no se pierde.

> **F12:** el indicador no se construyó, y Biblioteca quedó como
> repositorio de **imágenes**, no de publicaciones (ver
> `presencia-biblioteca.md`, sección 1). El texto de una
> publicación no necesita "guardarse": vive en su chat y se
> encuentra con la búsqueda. Lo que se guarda solo es su imagen.

En el cuerpo de la card, el preview real de cómo se va a
ver en LinkedIn:

- Avatar del usuario (Jose) con su foto real
- Su nombre y headline
- Timestamp simulado: "Ahora"
- El texto del post completo, formateado como aparecerá en
  LinkedIn
- Si tiene imagen acompañante, se ve con el aspect ratio
  correcto
- Iconos de like, comment, share como elementos visuales
  (no funcionales, solo para fidelidad del preview)

Debajo del preview, una franja con meta-información práctica:

- Conteo de caracteres con indicador de color (verde = ok,
  amarillo = cerca del límite, rojo = excede): "**1,243 /
  3,000 caracteres**"
- Tono detectado: "Tono: Profesional · Educativo · Cercano"
- Tiempo estimado de lectura: "~2 min"

En la parte inferior de la card, la toolbar de acciones:

- 📅 **Programar** (botón primario, color destacado)
- ✏️ **Editar**
- 🔄 **Adaptar** (genera versiones para otras redes)
- 🔃 **Regenerar**
- ⛶ **Pantalla completa** (expande a panel lateral)

### Jose itera con la IA

Jose lee el post. Le gusta el contenido pero quiere ajustarlo.
Tiene dos formas de hacerlo:

**Opción A: Pedir cambios por chat**
Tipea en el input: _"Hazlo más corto y agregale una pregunta
al final para generar engagement."_

Cuando manda este mensaje, pasa algo importante: la card
anterior **se mantiene visible** en su tamaño completo. La
IA genera una segunda card debajo con la versión ajustada.
Esto permite a Jose comparar mentalmente las dos versiones.

**Opción B: Click en "Regenerar" dentro de la card**
Click en regenerar genera una nueva versión completa, pero
esta vez **reemplaza** la card actual (no genera una segunda
aparte). Razón: Jose explícitamente dijo "esta no me gusta,
otra". Aparece sutilmente un link "Deshacer" durante 5
segundos por si se arrepiente.

Estas dos formas de iterar tienen comportamientos distintos
intencionalmente. Una preserva la historia (útil para
A/B testing mental), la otra reemplaza (útil para iteración
rápida).

### Cuando hay muchas cards, las anteriores se colapsan

Después de varias iteraciones, Jose tiene 4 cards de
publicación en la conversación. La más reciente queda
expandida. Las anteriores se colapsan automáticamente a un
formato summary compacto:

> 🔵 LinkedIn · ✨ Borrador
> "Tres errores comunes al usar IA para crear contenido..."
> [▼ Expandir]

Esta auto-colapsación es crítica para conversaciones largas.
Sin ella, una sesión de iteración de 30 minutos genera un
muro de cards expandidas que abruma visualmente. Click en
cualquier card colapsada la vuelve a expandir.

> **F10.5 (implementado, reemplaza la auto-colapsación):** la
> card del chat es siempre compacta — una fila con miniatura,
> red, estado, la primera línea del texto y "Abrir". La
> publicación completa vive en el panel lateral (abajo). Las
> cards de un mismo mensaje van juntas en un contenedor con
> encabezado ("4 borradores · Facebook, LinkedIn…").
>
> **El glow animado se conserva** (decisión del founder,
> 2026-09-29; el diseño del rediseño lo quitaba): una card
> suelta lo lleva mientras está en borrador, y en un grupo lo
> lleva el contenedor mientras quede algún borrador — un glow
> por fila dentro de un borde se ve ruidoso. Cada fila suma la
> pill de estado.

### Jose quiere refinar a fondo: abre el panel lateral

Después de iterar un par de veces, Jose tiene una versión
casi final. Pero quiere hacer ajustes finos: mejorar
hashtags, considerar variantes, ver cómo se verá realmente
en el feed de LinkedIn.

Hace click en "⛶ Pantalla completa" en la card.

**Qué pasa:**

El chat se reduce a ~40% del ancho (sigue visible y
scrolleable). Se abre un panel lateral derecho de ~50% del
ancho con el editor expandido.

El panel lateral tiene 5 secciones internas, scrollables:

**A) Editor avanzado**
Textarea grande con toolbar de formato (negrita, itálica,
listas, links). Sugerencias inline de mejora (la IA subraya
partes del texto que podrían mejorarse y al hover muestra
alternativas). Contador de caracteres prominente y
detallado.

**B) Hashtags inteligentes**
Lista de hashtags sugeridos por la IA, cada uno con un
indicador visual de "fuerza":

- 🔥 Caliente (alto volumen, mucha competencia)
- 📊 Balanceado (volumen medio, viable)
- 🎯 Nicho (bajo volumen pero alta relevancia)

Jose puede agregar/quitar con click. También hay búsqueda
manual y un botón para regenerar sugerencias.

> **Lo que hay hoy (2026-12-26):** ni fuerza ni búsqueda ni
> regenerar: la lista de la card, que se edita a mano. El
> asistente pone **2 o 3 específicos** (nicho, tema o ciudad),
> nunca genéricos (#viral, #fyp, #parati), y el **máximo es 5**
> en todas las redes. Si el creator pide más, se respeta hasta
> 5; el que pidan su voz o la carpeta va siempre. Una card de
> antes con más de 5 conserva los suyos: el editor dice «Tiene
> 8 y el máximo es 5: quita los que sobran», y no deja sumar.
> Si se pegan más de los que caben, dice cuáles se quedaron fuera.
> La medición, en ADR-005 (addendum del 2026-12-26).

**C) Media — ciudadano de primera clase (no "acompañante")**
El tratamiento depende del arquetipo de la card:

- **Visual-first (IG/FB):** esta sección es **el centro de
  gravedad del panel**, no un extra. Preview grande de la
  imagen. Si es carrusel, gestión de slides: reordenar,
  agregar, eliminar, regenerar slide individual. Botón
  "Regenerar imagen" con opciones de dirección (más colorida,
  más profesional, estilo ilustración, estilo fotográfico,
  más minimalista). 3-4 thumbnails de variaciones para elegir.
  Subir imagen propia. Control de aspect ratio (1:1, 4:5).
- **Texto-first (LinkedIn/X/Threads):** la imagen es opcional
  y acompañante. Si la IA generó una, aparece el preview con
  las mismas opciones de regeneración, pero la sección es
  secundaria frente al editor de texto.

> **F10 (2026-09-27), lo que ya existe en la card del chat.** La imagen
> vive en la card misma (el panel expandido llega después) y se
> resuelve en dos modos que conviven:
>
> - **Traerla de afuera, sin costo:** el prompt sugerido con
>   "Copiar" y "Subir imagen" (JPG, PNG o WebP de hasta 10 MB). La
>   subida queda como la imagen elegida y se guarda en Biblioteca.
> - **Generarla aquí**, con cobro. El prompt sugerido se puede editar
>   antes, se elige el formato (4:5 o 1:1 en IG/FB, 1:1 o 16:9 en
>   LinkedIn, etc.) y el botón dice el precio antes del click:
>   "Generar imagen · 2.3% de tu mes". Nunca se genera sola. Cada click
>   da **una imagen** (F10.7; antes eran dos variantes): si no gusta,
>   "Regenerar" saca otra. Junto al estilo, un selector dice con qué
>   generador va y para qué es mejor ("Nano Banana 3 · Mejor para fotos
>   y ediciones"): empieza en el último que usó esa card o en tu
>   predeterminado (Configuración › Estilo visual), y elegir otro no
>   genera nada (2026-12-26, ADR-025). Si el que pediste no responde y
>   la hace otro, la imagen lo dice. Todas se guardan en Biblioteca y en las versiones de la card. Mientras genera (10 a 60 s) la card muestra
>   el hueco con la proporción pedida y se puede seguir en el chat: el
>   resultado llega solo. Si el generador se niega (personas reales,
>   marcas) o falla, la card lo dice y **no se cobra**.
> - **Ajustarla sin empezar de cero**: atajos ("Más cálida", "Sin
>   gente", "Otro fondo", "Más minimalista", "Más colorida",
>   "Ilustración") o un cambio escrito a mano ("Pide un cambio…"). Se
>   edita la imagen elegida, con ella como referencia, y sale **una**
>   imagen (la instrucción ya dice qué cambiar), con su precio a la
>   vista. La nueva queda elegida y la de antes se queda en la tira de
>   **versiones**: todas las imágenes que tuvo la card (variantes,
>   ajustes, subidas), de la más vieja a la más nueva; tocar una la
>   vuelve la elegida. Cada una dice con qué generador se hizo.
> - **Texto alternativo** editable bajo la imagen. Las generadas nacen
>   con la descripción que se pidió (un ajuste hereda el de su imagen
>   de partida); las subidas, vacías hasta que el usuario lo escriba.
>   Se lee hasta en 3 líneas con "Ver más", y Enter guarda.
>
> Sin imagen, la card dice qué pasa en esa red, sin inventar: Instagram
> la necesita para programar; Facebook publica solo el texto; en
> LinkedIn/X/Threads es opcional y la sección aparece discreta, después
> del texto. Solo una card en borrador (o fallida) ofrece acciones de
> imagen: una programada ya viajó al proveedor con la suya.
>
> Si la card ya describe sus imágenes y no las tiene, el aviso dice eso, y
> no "sin imagen" (fix del 2026-12-23: un carrusel de Facebook con sus tres
> prompts decía "se publicará solo el texto"). Un carrusel incompleto dice
> qué slides faltan ("Faltan las 3 imágenes del carrusel. Genéralas ahora o
> elige qué hacer al programar"), y la portada vacía ya no promete solo
> texto. Una imagen suelta con prompt y sin generar dice "Esta publicación
> va con imagen y falta generarla", en cualquier red con imagen.
>
> Desde el 2026-12-24 el aviso las genera ahí mismo, con el precio a la
> vista ("Generar 2 imágenes · 4.7%"), y deja "Ir al carrusel" o "Ir a la
> imagen" al lado para verlas antes. Si algo lo impide (la imagen de
> referencia ya no está, un slide no dice qué lleva), solo queda ir al
> editor, que es donde se arregla.

- **Guion-video (TikTok/Reels/Shorts):** esta sección **no
  aplica** (no se genera imagen ni video). En su lugar, el
  panel muestra el editor del paquete de guion (hook, beats,
  notas de grabación).

**D) Vista previa realista**
Mockup detallado y fiel de cómo se verá en LinkedIn, con el
avatar real de Jose, su headline, formato exacto de la red.
Toggle entre "Vista feed" (cómo se ve en el scroll de la
red) y "Vista detalle" (cómo se ve al abrir el post).

**E) Variantes A/B**
Botón "✨ Generar 3 variantes" que crea tres versiones
distintas del mismo post para comparar. Jose puede ver las
tres lado a lado, elegir su favorita, o regenerar todas.

El footer del panel tiene las acciones principales (mismas
de la toolbar de la card, pero más prominentes): Programar
como primario.

### Jose está conforme. Hora de programar.

Click en "📅 Programar".

Se abre un **drawer lateral derecho** (no un modal flotante).
Razón de esto: un modal bloquearía toda la pantalla; un
drawer mantiene la conversación visible al fondo y se siente
menos invasivo.

**Estructura del drawer de programación:**

**Arriba:** Preview compacto de la publicación (3-4 líneas)
con el icono de LinkedIn y conteo de caracteres. Recordatorio
sutil de qué se está programando.

> **F12 (2026-12-03), lo que se construyó.** La vista previa
> cambia por arquetipo, como la card del chat:
>
> - **Visual:** la miniatura a la izquierda, el caption en dos
>   líneas y "Carrusel · N slides" si tiene slides.
> - **Guion:** el hook destacado. No lleva miniatura.
> - **Texto:** el cuerpo en tres líneas con el conteo contra el
>   tope de la red ("340 / 3,000", en rojo si se pasa), y la
>   miniatura solo si trae imagen, porque ahí es opcional.
>
> Con varias redes va una fila compacta por red: miniatura, red,
> la etiqueta Visual, Guion o Texto, y el texto en dos líneas. Si
> la imagen se está generando, la miniatura lo dice. Los avisos de
> Facebook sin imagen y de imágenes que faltan viven en el bloque
> de su red ("Faltan las imágenes de los slides 2 y 3. Al programar
> eliges qué hacer."). El "Editar …" del diseño **no va en V1**
> (decisión de Jose): el drawer se abre desde la card, que ya es el
> editor.

**Sección "¿Cuándo publicar?":**
Calendario inline (no popup) mostrando el mes actual con
chevrons para navegar. Los días que ya tienen posts
programados aparecen marcados con dots sutiles (para evitar
saturación de horarios). El día seleccionado destacado en
Plum.

Arriba del calendario, chips de shortcuts:

- "Hoy" (si aún hay tiempo en el día)
- "Mañana"
- "En 2 días"
- "Próxima semana"

**Sección "¿A qué hora?":**
Selector de hora estándar. Pero acá viene la magia de la
integración con Ritmo:

> 🎯 **Tus mejores horarios para este día**
> [18–21 +58%] [12–15 +22%] [9–12 +11%]

Estos chips son clickeables. Cada uno prellena el selector
de hora con el inicio de su franja. Hover muestra la
explicación: _"Tus publicaciones de esta franja rinden 58%
más"_, o de dónde sale el número cuando es el promedio de la
franja y no el de ese día en particular.

> **Precisado en F9 (2026-09-20).** El doc pedía horas
> exactas ("10:00 +18%"). El motor agrupa en **franjas de
> tres horas** porque con menos no hay muestra que sostenga
> el número, así que los chips muestran el **rango** y usan
> la hora solo para prellenar. Un "10:00" a secas fingiría
> una precisión al minuto que el dato no tiene.
>
> Los chips solo aparecen con historial suficiente en esa
> red; si no, se quedan los atajos de hora comunes, que no
> pretenden ser una recomendación y por eso no llevan
> porcentaje.

**Sección "Tu semana":**
Mini-calendario horizontal mostrando los 7 días con sus
posts programados como dots. El día seleccionado destacado.
Si hay conflicto de horario (otro post a la misma hora),
warning visual con icono alert.

**Sección multi-red (si aplica):**
Si la publicación se generó para múltiples redes (caso
típico cuando Jose hace click en "Adaptar"), aparece un
toggle:

- "Sí, mismo horario para todas" (default)
- "Personalizar por red"

Si elige personalizar, se expande mostrando selector
individual de fecha/hora por cada red.

**Footer del drawer:**

- Resumen: _"Se publicará el martes 15 de octubre a las
  18:00"_
- Botón "Cancelar"
- Botón "✓ Programar" (primario, prominente)

Jose elige el horario de 18:00 sugerido. Click en Programar.

#### Programar con imágenes pendientes

> **2026-12-24.** Antes, un carrusel con slides sin imagen apagaba
> "Programar" y obligaba a salir del drawer, y una imagen suelta
> descrita y sin generar se publicaba solo con texto, sin
> preguntar. Ahora el botón siempre está vivo y, si faltan
> imágenes, pregunta. Nada se genera, se cobra ni se programa sin
> ese clic.

Primero se resuelven la cuenta, la hora y el choque de horario.
Después sale **"Faltan N imágenes"**: una fila por red con lo que le
falta, y tres salidas.

- **Generar y programar · X%.** El porcentaje es de todas las del
  lote juntas y lo calcula el servidor. El drawer enseña el avance
  por red, con las miniaturas conforme llegan, y programa solo
  cuando están todas. Las que ya se estaban generando se esperan y
  no se cobran otra vez.
- **Publicar con las que hay.** Dice antes qué pasa con cada red:
  "Instagram: se quitan los slides 2 y 3", "Facebook: se quita el
  slide 2 y queda una sola imagen", "LinkedIn: se publica solo el
  texto". Si a ninguna le queda imagen, el botón dice "Publicar solo
  el texto". No aparece si Instagram se quedaría sin ninguna (no
  acepta solo texto), ni mientras haya una en camino.
- **Cancelar**, que regresa al formulario con todo como estaba.

Solo cuentan las redes que se van a programar: una en "Dejar en
borrador" no estorba.

**Lo que impide generar se dice antes, no a la mitad.** Si la imagen
de la que una card toma el estilo ya no está, o un slide no dice qué
imagen lleva, el diálogo nombra la card, ofrece "Abrir la
publicación" y no genera ninguna del lote: medio lote generado y
cobrado para nada es peor que esperar. La referencia perdida también
se quita ahí mismo ("Quitar la referencia"): un borrador cuyo chat se
eliminó no tiene dónde abrirse. Lo mismo si la cuota no alcanza para
todas: sale el aviso de cuota sin haber pedido nada.

**Si algo sale mal a la mitad:**

- Una falla o el generador la rechaza: las demás terminan, no se
  programa nada, y el drawer dice cuál y ofrece "Reintentar · X%"
  (solo las que faltan) o publicar con las que hay.
- La hora elegida ya no alcanza al dar «Generar y programar» o
  «Reintentar»: no pide ni cobra ninguna, y regresa a elegir otra.
- La hora elegida ya pasó cuando terminan: no programa, conserva las
  imágenes y pide otra hora. Lo dice en el pie del drawer, junto al
  botón, como cualquier otro motivo por el que no se programó.
- Otra publicación de la misma red quedó a esa hora mientras se
  generaban: no programa encima, sale el aviso de choque de siempre.
- Se cierra el drawer: las imágenes siguen y llegan a la card, no se
  programa nada, y un aviso lo dice ("Tus imágenes se siguen
  generando. Programa cuando estén.").
- La publicación se programó o se borró en otra pestaña: no se
  programa el lote.

**No va:** recordar la elección para la próxima vez, ni programar
desde el servidor cuando el drawer ya se cerró. Lo segundo publicaría
algo que el creator no vio.

### Después de programar: el "wow moment"

Pasa el momento que diferencia Presencia de cualquier otra
herramienta. Tres cosas suceden simultáneamente:

**1. La card de publicación cambia de estado visualmente.**
El glow border animado desaparece. Aparece un border sólido
en Icy Blue (señal visual de "asentado, confirmado"). El
preview del post baja sutilmente su opacidad a 95% (señal
de "ya está hecho, no requiere atención activa").

Arriba del header de la red, aparece un nuevo banner:

> 📅 **Programado para martes 15 a las 18:00**
> _Ver en calendario →_

El link "Ver en calendario" lleva al módulo Calendario con
el post resaltado/scrolleado a su posición.

El badge del header cambia: "✨ Borrador" → "✓ Programado"
(ahora en tinte Sky Blue).

La toolbar de acciones también cambia:

- "📅 Programar" → "📅 Reprogramar"
- Aparece nueva acción: "🗑️ Cancelar programación" (color
  destructive sutil, separado del resto)

**2. Aparece un mensaje de seguimiento de la IA.**
Como continuación natural de la conversación, la IA escribe
un mensaje:

> _Listo, programé tu post para LinkedIn el martes a las
> 18:00. ¿Quieres que prepare algo más?_

**3. Debajo del mensaje aparecen sugerencias contextuales.**
Tres mini-cards horizontales con próximos pasos lógicos:

- 📱 **Teaser para Stories** — Crea un avance para publicar
  antes del post
- 🔄 **Adaptar para Twitter** — Versión corta del mismo
  concepto para tu X
- 📅 **Más posts esta semana** — Mantén el ritmo con 3
  publicaciones más

Click en cualquiera prellena el input con el prompt
asociado. Si Jose no quiere ninguna, simplemente sigue
conversando o cierra el chat. **No hay nada bloqueante**:
estas sugerencias son invitaciones, no requisitos.

### Si Jose se arrepiente: cancelar la programación

Suponé que 5 minutos después Jose decide que no le convence
el horario. Hace click en "🗑️ Cancelar programación" en la
card.

Pasa esto:

- La cancelación es inmediata (sin modal de confirmación
  bloqueante)
- La card vuelve a estado borrador (transición visual suave:
  el border sólido se desvanece, el glow animado vuelve)
- Aparece un toast en el bottom-right:

> ✓ Programación cancelada
> [Deshacer]

El toast tiene una barra de progreso sutil que muestra los
5 segundos disponibles para deshacer. Si Jose hace click en
"Deshacer", la programación se restaura inmediatamente.

**Por qué este patrón:** Cancelar programación es una acción
reversible. Forzar un modal de confirmación ("¿estás
seguro?") agrega fricción innecesaria. La técnica de
"acción + ventana de deshacer" es estándar en apps modernas
(Gmail, Slack) precisamente porque respeta al usuario sin
ponerle obstáculos.

### Eventualmente, el post se publica

V1 muestra el diseño del estado "Publicado" aunque la
integración real con las redes sociales evoluciona en
paralelo.

Cuando el post se publica, la card cambia de estado una vez
más:

- Border verde semántico suave
- Banner: "✓ Publicado el martes 15 a las 18:02" con icono
  check
- Opacidad del preview baja a 90% (más reducida que
  programado, comunicando "completado, archivado")
- La toolbar cambia drásticamente:
  - 🔗 **Ver en la red** (primario, si guardamos el enlace)
  - 📊 **Ver estadísticas**: lleva a Analíticas con el detalle
    de esa publicación abierto (F12). También está en el banner
    de "Publicado", que se va con el scroll; el pie siempre se
    ve. Se prende aunque la publicación no tenga medición: el
    detalle dice "Sin medición" y por qué.
  - 🔄 **Adaptar a otra red**
  - ⛶ Pantalla completa
- Sin opciones de edición (ya está fuera y publicado)

Este es el ciclo completo: idea → conversación → generación
→ refinamiento → programación → publicación. Todo en una
sola conversación.

---

## 2.bis. Los tres arquetipos de card de publicación

La card de publicación NO es un molde único. Según la red de
destino, la IA produce uno de **tres arquetipos distintos**.
Comparten el mismo chasis (estados borrador/programado/
publicado, glow animado en borrador, toolbar de acciones,
auto-guardado en Biblioteca, drawer de programación), pero su
cuerpo cambia porque el contenido de cada red es distinto en
su naturaleza.

### Arquetipo A — Visual-first (Instagram, Facebook)

**Para qué redes:** Instagram y Facebook (feed). En V1, solo
formatos de feed: **imagen única o carrusel**. Sin Reels ni
Stories (los Reels caen en el arquetipo C).

**Qué cambia respecto al molde texto-first:** la imagen es
**la protagonista**, no un acompañante. El layout se invierte:
imagen grande arriba (en aspect ratio real de la red: 4:5 o
1:1 para IG feed), caption debajo.

**Estructura del cuerpo:**

- **Zona de imagen (protagonista):** preview grande de la
  imagen generada. Si es **carrusel**, se ven las slides con
  navegación (dots o flechas) y un contador "1/5". Cada slide
  es una imagen independiente que la IA generó o que el
  usuario subió.
- **Acciones de imagen siempre visibles en la card** (no
  escondidas en el panel): "🔄 Regenerar imagen", "🎨 Variar
  estilo", "➕ Agregar slide" (carrusel), "⬆️ Subir propia".
- **Un estilo para todo el carrusel (pulido post-F12.7).** En el
  panel, elegir otro estilo en el chip del carrusel ofrece
  «Aplicar a las N imágenes · X% de tu mes». Cada slide con
  imagen, también una foto subida o traída de Biblioteca, pasa a
  ese estilo **conservando lo que se ve**: no se regenera desde
  su prompt. Se cobra por imagen que sale, como generar. Van de
  3 en 3: un carrusel de 4 tarda alrededor de un minuto. La
  imagen anterior queda en las versiones del slide, y en
  Biblioteca la nueva sale como versión de la anterior, no como
  otra imagen. Si alguna no sale, conserva la suya, no se cobra,
  y la barra ofrece «Reintentar las que faltan».
- **Un generador para todo el carrusel (2026-12-26),** en el
  selector junto al estilo. Con él van todos los slides, también
  «Aplicar a las N imágenes» y las que falten al programar.
  «Reintentar las que faltan» repite el de esa pasada, aunque
  después hayas elegido otro.
- **Los slides nuevos toman el estilo de los que ya están.** Al
  generar un slide, el generador ve hasta 3 imágenes de los otros
  slides hechas en el estilo del chip, la portada primero, para que
  el carrusel parezca una sola pieza: misma paleta, trazo y luz, sin
  copiar lo que se ve en ellas. Bajo el botón se enseñan antes del
  clic: «Con el estilo de:» y sus miniaturas. Vale para «Generar las
  que faltan», para un slide solo y para «Regenerar». Una foto subida
  no cuenta, porque no tiene un estilo del catálogo; una pasada con
  «Aplicar a las N imágenes», sí. Si ninguna es de ese estilo no se
  enseña nada, y el slide sale solo con su texto. El precio no cambia.
- **Las imágenes de una publicación pueden tomar el estilo de una
  imagen tuya (2026-12-24).** Si el creator manda una imagen y pide
  borradores «con el estilo de esta imagen», el asistente la deja
  puesta en cada uno. También sirve una que se generó en el chat.
  - **Se ve y se cambia en la card,** junto al estilo: su miniatura,
    «Inspirada en tu imagen», «Cambiar» y «Quitar». Sin ninguna,
    «Usar el estilo de una imagen» la elige de este chat o de
    Biblioteca. Hay una por publicación, y en un carrusel vale para
    todos los slides. Ponerla no cuesta; se cobra al generar, como
    siempre.
  - **Manda sobre el estilo del chip,** que entonces dice «Estilo de
    tu imagen». Elegir otro estilo la quita, con «Deshacer».
  - **Solo se copia cómo se ve:** paleta, trazo, luz y técnica, no lo
    que sale en ella. «Con el estilo de:» la enseña primero, y luego
    hasta 2 slides que ya se hicieron con ella.
  - **Si ya no está** (se borró de Biblioteca, o el chat se eliminó),
    la card lo dice y no deja generar hasta elegir otra o quitarla.
    Nunca sale una imagen con otro estilo en su lugar.
  - **No es poner la foto en la publicación.** Para eso está «Usar
    una que adjuntaste», o decirle al asistente «usa esta foto»
    (F12.9, «Programar desde el chat»).
  - **No en esta versión:** más de una referencia, los archivos de la
    carpeta, pasar al estilo de la referencia las imágenes que la card
    ya tiene («Aplicar a las N imágenes» sigue siendo de los estilos
    del catálogo), y pedirla desde el chat para un borrador que ya
    existe: ahí la elige el creator en la card.
- **Caption:** el texto debajo, formateado como se ve en el
  feed. Con conteo de caracteres (IG ~2,200).
- **Hashtags:** 2 o 3 específicos, máximo 5 (desde 2025-12
  Instagram no admite más).
- Preview fiel: avatar, nombre de usuario, imagen, caption
  truncado con "... más", iconos de like/comment/share.

**El panel lateral expandido para visual-first** pone la
sección de imagen/carrusel como centro de gravedad (ver
sección 3, "C) Media" actualizada).

### Arquetipo B — Guion de video corto (TikTok, Reels, YouTube Shorts)

**Para qué redes:** TikTok, Instagram Reels, YouTube Shorts.
Los tres comparten un solo arquetipo porque son el mismo
formato (video vertical corto).

**Decisión central:** Presencia **NO genera el video**. El
creator graba y sube. Presencia entrega un **paquete de
dirección creativa**. La "card" no tiene preview de video;
tiene el guion.

**Estructura del cuerpo (el paquete de guion):**

- **🎣 Hook (primeros 3 segundos):** la línea de apertura que
  decide si el video retiene o no. Es el campo más importante.
  La IA puede ofrecer 2-3 variantes de hook.
- **🎬 Guion por beats:** el desarrollo dividido en momentos/
  escenas, cada uno con la línea hablada y opcionalmente una
  nota de grabación ("plano cerrado", "texto en pantalla:
  '...'", "corte rápido aquí").
- **📝 Caption:** el texto que acompaña al video publicado.
- **#️⃣ Hashtags:** 2 o 3 del nicho, máximo 5.
- **⏱️ Duración estimada** y **🎵 sugerencia de audio/tendencia**
  (nice-to-have, si Ritmo lo alimenta).

**Acciones propias de este arquetipo:** "🔄 Regenerar guion",
"🎣 Otras opciones de hook", "✂️ Acortar / alargar",
"📋 Copiar guion" (para tenerlo a mano al grabar).

**Lo que NO tiene:** preview visual del video (no hay video),
acciones de imagen. Cuando se programa, se programa el
**paquete + el archivo de video que el creator sube**; sin
video subido, queda en borrador esperando el material.

### Arquetipo C — Texto-first (LinkedIn, X, Threads)

**Para qué redes:** LinkedIn, X, Threads. Es exactamente la
card que ya estaba diseñada en este documento (el flujo de
ejemplo de Jose usa esta). Texto protagonista, imagen
opcional acompañante, preview tipo feed, conteo de caracteres,
tono detectado, tiempo de lectura.

**No requiere rediseño**, solo dejar de ser el molde único.

### Implicaciones transversales

**Al "Adaptar a varias redes":** si el usuario pide adaptar un
concepto a IG + TikTok + LinkedIn, la IA genera **tres cards
de arquetipos distintos** en la misma conversación (una
visual-first, una de guion, una texto-first). Esto es correcto
y deseable: cada red recibe el formato que le corresponde, no
un copy-paste. El agrupamiento multi-red en Calendario
(ver `presencia-calendario.md`) sigue funcionando igual: las
agrupa por concepto aunque sean arquetipos distintos.

**El estado vacío, las sugerencias y el streaming** son
idénticos entre arquetipos. Lo único que cambia es el cuerpo
de la card una vez generada.

---

## 3. Los componentes del Chat y su propósito

Ahora que entendés el flujo, vamos componente por componente
explicando por qué cada cosa está ahí.

### El input principal

**Qué es:** El campo donde el usuario escribe sus pedidos.

**Por qué está diseñado como "héroe visual":** En el estado
vacío del chat, el input es claramente el elemento más
grande y prominente. Tipografía grande, bordes generosos,
sombra sutil de elevación. Razón: el usuario nuevo necesita
una señal clara de dónde empezar. Si el input se ve igual
de pequeño que un mensaje normal de WhatsApp, el usuario
duda.

**Por qué es texto, con el formato a la vista:** Se sigue
escribiendo texto: lo que se guarda y lo que lee la IA es lo
que se tecleó o se pegó, carácter por carácter. Lo que cambia
es cómo se ve. En una computadora, `**así**` se pone en
negritas al escribirlo, con sus símbolos a la vista y en
gris. Un brief pegado se lee de un vistazo, y la caja y la
burbuja usan las mismas reglas: como se ve al escribirlo se
ve enviado (están en «El mensaje enviado»).

**De un enlace solo se ve su texto.** Con sus símbolos,
`[el menú](https://ejemplo.mx/menu)` parte la frase en dos, y
su dirección casi nunca se lee. En la caja dice «el menú»,
subrayado, y al pasar el mouse o darle clic sale una tarjeta
chica con la dirección, para abrirla, editarla o quitarla. El
mensaje lo sigue llevando completo. Una dirección sola se ve
tal cual, con la misma tarjeta.

El cursor lo brinca como si fuera una letra, y por eso el
primer Retroceso solo lo selecciona: nadie borra sin querer
una dirección que no está viendo. Mientras se escribe a mano
se ve entero, y se junta al cerrar su paréntesis.

**Por qué tiene límites:** Hasta diciembre de 2026 la caja no
mostraba formato, porque «si abres la puerta al rich text, los
usuarios empiezan a "diseñar" sus prompts». ChatGPT y Claude,
que eran el ejemplo de caja simple, ya lo muestran. La
preocupación sigue siendo buena, y por eso el formato no
estorba a quien no lo usa:

- **No hay barra fija.** Sale una chica encima de lo que se
  selecciona, y se va sola.
- **Trae cinco botones:** Negrita, Cursiva, Lista con viñetas,
  Lista numerada y Enlace. Un `## ` escrito a mano sí se ve
  como título, pero ofrecerlo es lo que invita a diseñar.
- **Nada se agrega solo.** Shift+Enter baja de renglón sin
  poner la siguiente viñeta, y pegar de una página trae su
  texto, sin convertir su formato en símbolos.
- **Sin tablas, colores ni comandos con «/».**

**Cómo se usa la barra:** Con el mouse, sale al soltar lo
seleccionado; adentro de un código no sale. También hay
teclado: Ctrl/⌘+B y Ctrl/⌘+I sin pasar por ella, y Tab para
entrar, las flechas para recorrerla y Esc para regresar al
texto. Sin nada seleccionado, los dos atajos son para la
palabra donde está el cursor, o para lo que se escriba a
partir de ahí. Un botón apagado es algo que ahí no haría nada.

«Enlace» abre la tarjeta de lo seleccionado, para ponerle una
dirección o cambiar la que tiene. Es también el camino con
teclado: Shift+flecha selecciona un enlace completo, y Tab
entra a la barra.

**En un teléfono la caja no muestra formato.** Ahí el teclado
y el menú que sale al seleccionar son del sistema, y una barra
nuestra se encimaría con él. Es texto con sus símbolos, también
el de los enlaces. El mensaje enviado sí se ve con formato en
todos lados.

El porqué técnico está en ADR-032.

**La toolbar interna:**

- **Adjuntar archivo:** para mandar referencias (imágenes,
  PDFs, docs)

> **Implementado en F10.9** (Claude Design "Chat Adjuntos").
> Se adjuntan imágenes, PDF y archivos `.md`, `.txt`, `.csv`
> y `.json`, hasta 10 por mensaje y 25 MB cada uno. Hay tres
> caminos que terminan en lo mismo:
>
> - "Subir fotos y archivos" en el menú ＋, o Ctrl/⌘+U;
> - pegar (Ctrl/Cmd+V; una captura sin nombre se llama
>   `captura-AAAAMMDD-HHMM.png`);
> - soltar sobre la columna del chat (la conversación y la
>   caja; ni el sidebar ni el panel de la card). Al arrastrar,
>   un velo cubre la columna completa y un borde punteado dice
>   "Suelta para adjuntar", o el porqué si no se puede: un tipo
>   que no se acepta, o que ya hay 10.
>
> **Los archivos suben al adjuntarlos**, no al enviar. Cada
> uno es un chip arriba de la caja, con su miniatura o
> ícono, su peso, una barra de progreso mientras sube y una ×
> para quitarlo. **Se puede enviar solo con archivos.** No se
> puede mientras suben, ni con uno en error: el composer dice
> por qué ("Esperando a que terminen de subir…", "Quita los
> archivos con error para enviar").
>
> Un PDF escaneado o un archivo largo avisan en su chip sin
> bloquear ("Este PDF es escaneado: leerlo consume más de tu
> cuota", "Archivo largo: solo se leyó una parte").
>
> En móvil los chips van en una sola fila con scroll. En la
> pantalla de chat nuevo también se adjunta: los archivos se
> ligan al chat cuando sale el primer mensaje.
>
> **El mensaje enviado** lleva sus adjuntos dentro de la
> misma burbuja, arriba del texto:
>
> - **Imágenes:** en grilla (una, dos, tres, y cuatro con
>   "+N" si hay más). Un clic abre el visor a pantalla
>   completa, con descarga.
> - **Archivos:** como tarjetas con su ícono. Un clic abre su
>   vista: un texto con sus números de línea y "Copiar", o un
>   PDF en el visor del navegador (páginas, zoom y búsqueda
>   sin meter un lector propio).
>
> Editar el mensaje cambia el texto, no los adjuntos: se
> quedan igual, y la caja lo dice.
>
> **Volver a ver un adjunto (F10.11, ADR-029).** Un adjunto
> viaja completo los últimos 3 turnos; después el modelo solo
> ve su descripción, que guarda los datos que tiene a la
> vista (hasta 1,500 caracteres: las filas de una tabla, los
> platillos y precios de un menú). Se escribe cuando el
> adjunto está por salir de la ventana, no al enviarlo: un
> chat corto no la paga. Si el creator pregunta por algo que
> la descripción no trae ("¿qué dice el cartel chiquito de la
> foto de hace rato?", "¿cuánto cuesta lo de la página 4?"),
> el modelo vuelve a ver el archivo y contesta de ahí: una
> foto o un PDF escaneado completos, y un PDF con texto por
> páginas. También alcanza a uno que solo quedó nombrado en el
> resumen de un chat largo. Si el dato ya está en la
> descripción, no lo vuelve a ver. Se nota en la lista de
> pasos ("Volví a ver fachada.png · pág. 4"); hasta 3 por
> mensaje, y no tiene cobro propio: lo que vuelve a leer se
> cobra como el resto del mensaje.
>
> **Una imagen adjunta puede ser la de la publicación.** En
> la imagen de la card, junto a "Subir la mía" (y en el ⋯
> cuando ya tiene una), "Usar una que adjuntaste" abre las
> imágenes que el creator mandó en ese chat, la más nueva
> primero. La elegida se copia a la card sin costo de cuota;
> en un carrusel, recortada a su proporción. La elige el
> creator: el modelo puede sugerirlo, pero no la pone él
> (ADR-005). Sin imágenes en el chat, el selector lo dice y
> ofrece subir una directo. Copiar solo su **estilo** es otra
> cosa, y esa sí la pone el asistente: ver «Las imágenes de una
> publicación pueden tomar el estilo de una imagen tuya».

- **Grabar una nota de voz:** junto a Enviar. Se transcribe
  y se manda sola (ver "Las notas de voz").
- **Estilo de respuesta:** cómo te contesta el asistente en
  ese chat. Es DISTINTO de la voz de marca (ver "El estilo
  de respuesta").

**El indicador de costo:** descartado (addendum ADR-012,
2026-08-09) — un número crudo de créditos junto al input
contradice el modelo de suscripción con cuota (nunca se
muestra la unidad interna). La transparencia sobre consumo
vive en el banner de cuota baja y en la página "Créditos y
plan" de Configuración, no por mensaje.

### Las notas de voz (2026-12-27)

**Qué es:** hablar en vez de escribir. El creator toca el
micrófono, habla y toca Enviar (o Enter). Lo que dijo se
transcribe y **se manda solo, sin revisarlo**: quien manda un
audio quiere ir rápido, y un paso para confirmar lo volvería
más lento que escribir (decisión de Jose). Si oyó mal, el
último mensaje se puede editar.

**Tocar y tocar, no mantener presionado:** deja las manos
libres en una nota larga y funciona igual con mouse, dedo y
teclado. Al grabar, Enviar queda casi bajo el mismo dedo.

**Todo va en el mismo mensaje:** lo que ya estaba escrito,
luego lo que dijo, con sus archivos y su chip ("Buscar en la
web", "Crear una imagen"). Así se manda una foto y se explica
por voz. Con las reglas de Enviar: espera a que suban los
archivos.

**Cómo se ve:** la fila de abajo de la caja muestra el
tiempo, lo que oye el micrófono y una ✕ para descartarla. En
el chat queda "Nota de voz · 0:42" con el texto, igual que
las de Telegram. El audio no se guarda.

**Cuando algo sale mal:**

- **No se pudo transcribir** (la red, el proveedor): la nota
  se queda en la caja con "Reintentar" y "Descartar". No hay
  que volver a hablar, y no se cobra dos veces. Vive en la
  pantalla: recargar o salir del chat la tira.
- **No se oyó nada** (micrófono silenciado): no se manda ni
  se cobra. El transcriptor inventa frases con el silencio.
- **Se cortó** (una llamada en el teléfono) **o llegó a los 10
  minutos:** se detiene con lo que llevaba y espera a que el
  creator la mande.
- **Permiso negado, sin micrófono o navegador viejo:** dice
  qué pasó y cómo arreglarlo. La caja sigue sirviendo.
- **Lo dicho ya no se puede mandar así** (otro turno en curso,
  se pasa del máximo): queda escrito en la caja.

### El mensaje enviado

**Qué es:** Lo que escribió el creator, en su burbuja a la
derecha.

**Por qué se ve con formato:** Un creator pega briefs, listas
y precios que ya vienen con marcas (`**así**`, `- uno`). Con
los símbolos crudos, su propio mensaje era lo más difícil de
leer de la conversación. El formato es **solo cómo se ve**:
lo que se guarda y lo que lee la IA es el texto tal cual, el
mismo que dan Copiar y Editar.

**Qué se ve con formato:** negritas, cursivas, tachado,
títulos, listas, casillas, citas, enlaces, código y tablas,
con las costumbres de WhatsApp: `*así*` son negritas y
`_así_`, cursiva.

**La regla: nada de lo que escribió desaparece.** Un mensaje
de chat no es un documento, y el markdown estándar rompe
cosas normales:

- los saltos de línea y la sangría se respetan;
- `10*20*30`, `@_mariana_`, `#Merida`, `2026. Un gran año`,
  `+ info`, `-_-` y `(*) Aplican restricciones` se quedan
  como están;
- una marca cierra en su mismo renglón, como en WhatsApp;
- un renglón normal después de una lista sale de la lista;
- una imagen de fuera no se carga: queda su enlace.

La lista completa está en ADR-006, addendum del 2026-12-26.

**Lo que llega por Telegram no se formatea**, ni las notas de
voz: allá el formato es de Telegram, y las marcas de una
transcripción no las puso nadie. Si el creator edita ese
mensaje en la web, ya es un mensaje de la web y sí se ve con
formato.

### Las cards de sugerencias en el estado vacío

**Qué son:** Las 4 cards que aparecen debajo del input cuando
el chat está vacío.

**Por qué existen:** Para combatir la "blank page anxiety".
Cuando un usuario entra a una herramienta nueva y ve solo
un input vacío, no siempre sabe qué pedir. Las cards le dan
ideas concretas para arrancar.

**Por qué son una mezcla de fijas y dinámicas:**

- **2 fijas:** sugerencias evergreen que sirven siempre y
  funcionan desde el día 1 (ideas semanales, hilo viral)
- **2 dinámicas:** vienen del módulo Ritmo, marcadas con
  badge de tendencia. Razón estratégica: integran
  cross-módulo sin obligar al usuario a navegar. El usuario
  ve oportunidades concretas sin tener que ir a buscarlas.

**Por qué las fijas no proponen temas:** porque las dinámicas
ya lo hacen. Una card fija de "sobre qué escribir" compite con
la tendencia que tiene al lado y gasta uno de los cuatro
lugares diciendo lo mismo. La excepción es "Ideas para esta
semana", que se queda porque es la entrada canónica del
producto y la única que sirve cuando el usuario no tiene nada.

**Por qué siempre son cuatro, pase lo que pase:** mientras las
tendencias viajan, su lugar lo ocupan dos esqueletos del mismo
alto; si no llegan —nicho recién buscado, o búsqueda sin
resultados— entran dos de reserva (calendario del mes, adaptar
último post). Todas las cards miden lo mismo. Así el alto de la
pantalla no cambia entre esos tres estados: sin esa regla, el
chip de contexto se movía bajo el pliegue justo cuando llegaban
los datos.

**Por qué solo 4 y no 12:** Demasiadas opciones generan
parálisis de elección, y el estado vacío completo tiene que
caber sin scroll en una pantalla de portátil.

**Qué pasa al elegir una:** su prompt se escribe en la caja de
texto, con el cursor al final, y **no se envía nada**. La card
es un punto de partida que el usuario puede ajustar antes de
mandar. Antes creaba el chat y arrancaba la generación con un
solo click: además de quitarle la oportunidad de editar, un
click accidental costaba un turno de verdad.

### El chip de contexto de IA

**Qué es:** El chip sutil con texto _"🧠 Recordando tu voz
de marca, audiencia y posts recientes"_ debajo de las cards
de sugerencias.

**Por qué existe:** Comunica algo crítico que diferencia a
Presencia: la IA conoce al usuario. ChatGPT no sabe quién
sos, Presencia sí. Pero ese hecho es invisible si no se
comunica activamente. El chip lo hace visible sin ser
intrusivo.

**Por qué es clickeable:** Al hacer click se abre un popover
mostrando exactamente qué sabe la IA: tu voz de marca
configurada, audiencia objetivo, posts recientes que está
recordando, tendencias monitoreadas. Esta transparencia
genera confianza.

### Las cards de publicación

**Qué son:** El componente especializado donde la IA muestra
contenido generado para una red social específica. NO son
mensajes de chat normales.

> **Recordatorio:** la card tiene **tres arquetipos** según la
> red (visual-first, guion-de-video, texto-first). Ver sección
> 2.bis para el detalle. Lo que sigue abajo describe las
> propiedades comunes a los tres (estados, glow, auto-colapso,
> meta-información); el cuerpo concreto cambia por arquetipo.

**Por qué son diferentes a un bubble normal:** El bubble
normal de chat es para conversación (texto, ida y vuelta).
La card de publicación es para **contenido productivo**
(algo que el usuario va a publicar). Mostrar contenido
publicable como texto plano es subvalorarlo. Mostrar como
card con preview real eleva su jerarquía visual y comunica
"esto es importante, esto es valor del producto".

**Por qué tienen 3 estados visuales claramente diferenciados:**

**Borrador (glow border animado):** Comunica "esto está vivo,
recién nacido, puedes interactuar". El movimiento del glow
es identidad visual del producto. Solo aparece en este
estado.

**Programado (border sólido Icy Blue + banner):** Comunica
"esto ya está asentado, en tu pipeline". El border sólido
es lo opuesto del glow animado: estabilidad versus
maleabilidad.

**Publicado (border verde + opacidad reducida):** Comunica
"esto ya está completado, archivado". La opacidad reducida
(90%) lo aleja visualmente como diciendo "ya no requiere
acción".

Esta diferenciación es CRÍTICA. Sin ella, el usuario duda
sobre el estado de cada publicación. Con ella, el estado se
identifica en menos de 1 segundo sin leer texto.

**Por qué auto-colapsan cuando hay nuevas:** Si Jose itera
5 versiones de un post, no quiere ver las 5 expandidas en
su viewport. La más reciente queda expandida (es la activa).
Las anteriores se colapsan a un summary compacto,
recuperables con click. Esto mantiene el viewport limpio
en sesiones largas de iteración.

**Por qué tienen meta-información debajo del preview:** El
conteo de caracteres con indicador visual es funcional
(LinkedIn permite hasta 3000, X solo 280). El tono detectado
genera confianza ("la IA entendió qué tono quería"). El
tiempo de lectura es nice-to-have informativo.

### El panel lateral expandido

**Qué es:** El panel que se abre cuando el usuario hace
click en "⛶ Pantalla completa" en una card.

> **F10.5 (implementado):** el panel es el lugar de la
> publicación, tipo artifact (Chat Rediseño.html en Claude
> Design). Lo que se construyó y lo que cambió respecto a lo
> de abajo:
>
> - **Se abre con "Abrir"** en la card compacta. Las cards del
>   mismo mensaje entran como pestañas (red + punto de estado).
> - **Autoapertura:** en escritorio se abre solo cuando nace el
>   primer borrador de un turno y suma pestañas mientras nacen
>   las demás. Si el usuario lo cierra en un chat, ese chat no
>   lo vuelve a abrir solo (se recuerda en este navegador). En
>   móvil nunca se abre solo: la card dice "Ver vista previa".
> - **Ancho:** ~45% del área, mínimo 360 px y máximo 60%, con
>   un handle que lo ajusta y lo recuerda. Mientras está
>   abierto el sidebar se encoge a riel (56 px) para que el
>   chat conserve su ancho de lectura. En 768–1023 entra como
>   drawer de 520 px con scrim; en móvil, pantalla completa.
>   Esc lo cierra. "Expandir a pantalla completa" no existe: el
>   chat siempre queda visible (el porqué está abajo).
> - **Vista previa / Editar** (Ctrl+E). La vista previa es fiel
>   por red (Instagram, Facebook, LinkedIn con móvil/escritorio,
>   X con lo que sobra de 280 resaltado, Threads, y el guion de
>   TikTok/YouTube tal cual): nombre de la cuenta conectada,
>   iniciales en vez de foto, **sin métricas inventadas**. Los
>   avisos van arriba, en contexto: Instagram sin imagen,
>   Facebook "se publicará solo el texto", imágenes descritas
>   que faltan por generar (con el botón para generarlas y su
>   precio), texto excedido, cuenta sin conectar.
> - **Editar** lleva la imagen (todo lo de F10: generar,
>   ajustar, versiones de imagen, subir), el texto con el
>   contador de la red y los hashtags ("3 de 5"). Todo se guarda solo
>   ("Guardando… / Guardado · v4").
> - **"Pide un cambio a este borrador"** (PR4): un campo fijo al
>   pie del panel, con atajos (Más corto, Más formal, Otro CTA,
>   Más emojis, Sin emojis). La IA reescribe ESTA card con la
>   Voz de marca y **la conversación donde nació** (resumida) y
>   deja el resultado como versión nueva. Los hashtags no
>   cambian si la instrucción no habla de ellos. El panel muestra el
>   diff contra la anterior, y el toast ofrece "Deshacer" (que
>   restaura; no borra nada). Mientras reescribe, Editar se
>   apaga y se puede seguir en el chat; "Detener" no cobra. Se
>   cobra por tokens, sin % en el botón, como un turno de chat.
>   El aviso de texto excedido ofrece "Recortar con IA". La
>   primera vez que se abre el panel, un tip presenta los dos
>   caminos (editar a mano o pedírselo a la IA).
> - **Versiones del texto** (PR3). Los tres flujos de cambio:
>   1. Pedir otra en el chat sigue creando una **card nueva**
>      (abajo, "Jose itera con la IA").
>   2. Editar a mano crea **una versión por sesión de
>      edición**: abrir el panel o entrar a Editar abre la
>      sesión, y 10 minutos sin guardar la cierran. No es una
>      versión por tecla.
>   3. Pedirle un cambio a la IA sobre la card crea una
>      versión ("Ajustada por IA: Más corto").
>
>      El selector "Versión N" lista todas, con su origen
>      ("Original · del chat", "Editada por ti", "Restaurada de la
>      Versión 1"). Se puede ver una en la vista previa,
>      compararla palabra por palabra con la actual o restaurarla.
>      **Restaurar crea una versión nueva; no se borra ninguna.**
>      La imagen no viaja con las versiones: tiene su propio
>      historial.
> - **Selección multired** (PR5, cambio de alcance decidido
>   por el founder): en escritorio cada card compacta muestra
>   un checkbox en hover, y cada grupo tiene "Seleccionar". Se
>   pueden marcar cards de **mensajes distintos**; una barra
>   flotante ofrece "Ver juntas" (pestañas en el panel) y
>   "Programar juntas" (el drawer de siempre, en modo grupo).
>   Al programarlas forman un grupo también en el calendario.
>   Si hay dos de la misma red, la barra avisa que saldrían por
>   la misma cuenta. Esc deshace la selección.
> - **Regenerar** una respuesta cuyos borradores tienen
>   ediciones pide confirmación. Si alguno ya está programado o
>   publicado, no se deja regenerar.
> - **Acciones al pie según el estado:** Programar, Adaptar a
>   otra red (precarga el chat: adaptar es pedir otra card),
>   Reprogramar, Cancelar programación, Ver en la red,
>   Reintentar.
> - Las variantes A/B no entran.

**Por qué existe:** Las cards inline son perfectas para
iteración rápida en el flujo conversacional. Pero hay
momentos donde el usuario quiere refinar a fondo (mejorar
hashtags, comparar variantes A/B, ajustar imagen). El panel
expandido le da más espacio y más herramientas sin perder
el contexto del chat.

**Por qué tiene 5 secciones específicas:** Cada sección
resuelve un sub-problema concreto:

- **A) Editor avanzado:** para ediciones de texto más finas
- **B) Hashtags inteligentes:** porque elegir hashtags es
  un sub-problema con su propia complejidad (estrategia de
  volumen vs nicho)
- **C) Media:** porque en el arquetipo visual-first (IG/FB)
  la imagen ES el contenido, no un adorno; gestionar imagen y
  carrusel es el flujo central, no un extra
- **D) Preview realista:** porque el contexto visual de
  cómo se ve realmente en la red cambia las decisiones de
  edición
- **E) Variantes A/B:** porque comparar es más eficiente
  que iterar linealmente

**Por qué el chat se mantiene visible cuando se expande:**
Para mantener continuidad. Si el panel ocupara 100% de la
pantalla (como un modal fullscreen), el usuario perdería
contexto de la conversación. Mantener el chat al ~40% del
ancho a la izquierda preserva el contexto sin sacrificar
el espacio de edición.

### Los steps de tool calls

**Qué son:** Los mensajes sutiles que aparecen durante el
streaming, indicando qué hace la IA internamente. Ejemplos:

- 🧠 Accediendo a tu voz de marca...
- 📊 Analizando posts que funcionaron antes...
- 🔍 Revisando tendencias en tu nicho...

**Por qué existen:** Transparencia estratégica. La IA está
haciendo trabajo real y diferenciado (no solo generando
texto random como ChatGPT). Pero ese trabajo es invisible
si no se comunica. Los steps lo hacen visible.

**Por qué son sutiles y no protagonistas:** Si los steps
fueran muy prominentes, distraerían del contenido real (la
respuesta de la IA). Son sutiles para que estén ahí cuando
el usuario los nota, pero no le roben atención cuando no.

**Por qué son automáticos y no manuales:** La IA invoca las
tools internamente según necesidad. El usuario no las
selecciona como features. Esta abstracción es intencional:
si expusiéramos cada tool como botón, el usuario tendría
que decidir cuál usar. Mejor que la IA decida y le muestre
qué hizo.

> **F10.10 (implementado):** buscar, leer y crear borradores
> van en **una sola lista**, en el orden en que pasaron.
> F10.11 suma volver a ver un adjunto ("Volví a ver
> fachada.png", "No encontré foto.png en este chat"), con la
> misma forma que leer una página, y F12.7, abrir un archivo
> de la carpeta ("Abrí menu.md"). En
> vivo se abre si hay más de un paso; al terminar se pliega en
> un resumen ("Busqué 1 vez, leí 2 páginas y creé 1
> borrador"). Lo que no se pudo leer lleva su motivo en una
> línea neutra, sin rojo: el error de verdad (un borrador que
> no se pudo crear) sigue en rojo.

### El streaming con typewriter effect

**Qué es:** El efecto de la respuesta apareciendo letra por
letra a velocidad natural durante la generación.

**Por qué no aparece todo de golpe:** Estudios de UX
muestran que el streaming hace que la respuesta se sienta
más "humana" y menos como un dump de información. También
permite al usuario empezar a leer antes de que termine de
generarse.

**Por qué la velocidad es "natural" y no super rápida:** Si
fuera muy rápida, perdería el efecto. Si fuera muy lenta,
sería frustrante. El sweet spot es velocidad de lectura
humana relajada.

**Por qué siempre hay un botón "Detener":** Respeto al
usuario. Si ya entendió hacia dónde va la respuesta, no
queremos forzarlo a esperar. Detener mantiene lo generado
hasta el momento. El usuario puede pedir continuar o
seguir conversando con eso.

> **Implementado en F10.8.2.** Lo escrito se queda, también
> al recargar, con una pastilla discreta al pie: "Respuesta
> detenida" y Reintentar. En un turno viejo, la pastilla dice
> qué pasó, contra lo que se ve arriba, sin botones (F10.8.3):
>
> | Cómo terminó | Sin nada en pantalla         | Con texto o cards    |
> | ------------ | ---------------------------- | -------------------- |
> | Se cortó     | Se detuvo antes de responder | Respuesta detenida   |
> | Falló        | Sin respuesta                | Respuesta incompleta |
>
> En el último turno, si se detuvo antes de la primera
> palabra, en el lugar de la respuesta queda una card: "Se
> detuvo la respuesta antes de empezar." con Reintentar. Sin
> ella, el chat parecía colgado. Detener no cobra. El copy no
> dice "la detuviste": el servidor no distingue Detener de
> cerrar la pestaña o perder la red.
>
> **Continuar (F10.9).** La pastilla de una respuesta
> detenida a medias ofrece también "Continuar": manda
> "Continúa" como un mensaje tuyo más, visible (como en
> Claude), y la IA retoma desde donde se cortó. ChatGPT
> extendía la misma respuesta, y era justo donde fallaba
> (repetía o reiniciaba); un mensaje visible además es
> honesto con el historial y con lo que se cobra.

### El drawer de programación

**Qué es:** El panel que se abre al hacer click en
"Programar" en una card.

**Por qué es drawer y no modal:** Un modal flotante con
backdrop oscuro bloquea la conversación detrás. Un drawer
lateral mantiene la conversación visible al fondo. Menos
fricción, más continuidad. En mobile se convierte en bottom
sheet por razones de UX táctil.

**Por qué incluye preview de la semana:** Para evitar
sorpresas. Si Jose va a programar para el martes pero el
martes ya tiene 4 posts, mejor que lo sepa antes de elegir.
El preview de la semana hace visible el contexto temporal.

**Por qué muestra horarios óptimos del Ritmo:** Esta es la
integración cross-módulo más valiosa del producto. El
usuario está en el momento de decisión ("¿qué hora?") y le
mostramos data accionable ("18:00 tiene +18% engagement
para ti"). Sin esta integración, el usuario tendría que ir
a Ritmo, ver sus mejores horarios, volver a Calendario,
programar. Con esta integración, ese flujo se reduce a un
click.

**Por qué multi-red tiene toggle "mismo horario /
personalizar":** Para no forzar al usuario simple a
complejidad innecesaria. Default = mismo horario (fácil).
Quien quiere personalizar (caso de creators avanzados que
saben que LinkedIn tiene mejor hora distinta a Instagram),
puede expandir y configurar individualmente.

### Las sugerencias post-programación

**Qué son:** Las mini-cards que aparecen después del mensaje
de confirmación de la IA tras programar exitosamente.

**Por qué existen:** Para mantener al usuario en flow. Si
programaste un post de LinkedIn, hay próximos pasos
naturales: hacerle teaser para Stories, adaptarlo a X,
programar más posts para mantener ritmo. La IA proactivamente
los sugiere.

**Por qué NO son bloqueantes:** Aparecen como invitaciones,
no como obstáculos. El usuario puede ignorarlas y seguir
chateando, o cerrar el chat. **No queremos forzar
conversiones**, queremos facilitar acciones lógicas si el
usuario las quiere.

**Por qué son contextuales y no fijas:** Las opciones varían
según qué se programó. Si fue LinkedIn, sugiere Twitter. Si
fue fin de semana, sugiere planificar siguiente semana. La
relevancia contextual hace que se sienta inteligente, no
spam.

### El título del chat (F10.8)

**Qué es:** El nombre de cada chat en Recientes y en la
cabecera. Nace como "Nuevo chat" y, después de la primera
respuesta, el modelo barato le pone uno de máximo 7
palabras (un poco más si hace falta para que se entienda)
que diga de qué trata ("Promo 2x1 de marquesitas los
martes").

**Por qué después de la primera respuesta y no del primer
mensaje:** Un "hola" o un "ayúdame con algo" da títulos
pobres; con el primer intercambio el modelo ya sabe el
tema. Si todavía no lo hay, lo vuelve a intentar en las
respuestas siguientes, hasta la tercera.

**Por qué una sola vez:** Un título que cambia solo
confunde al buscar en el sidebar. Si el creator lo renombra,
el suyo manda para siempre, aunque el automático estuviera
en camino. El título aparece solo, sin recargar, en todas
sus pestañas. Se cobra con la tarifa utility: ~1 unidad por
chat (addendum de ADR-012).

### Los chats largos (F10.8)

**Qué pasa:** Cuando una conversación crece mucho, Presencia
resume en segundo plano la parte vieja y, desde ahí, el
modelo lee ese resumen más los últimos mensajes completos.
El creator sigue viendo toda la conversación: lo que cambia
es lo que viaja al modelo.

**Por qué:** Cada mensaje cobra por todo lo que el modelo
lee. Sin resumen, un chat de cien turnos gastaría ~3% de la
cuota Creator por mensaje y acabaría reventando el turno.
El resumen conserva lo que importa (negocio, precios,
promociones, tono pedido, lo pactado) y las publicaciones
ya creadas, para que "cámbiale el hook a esa" siga
funcionando. Resumir se cobra con la tarifa utility: unas
cuantas unidades, que se recuperan en los turnos siguientes.

### La memoria entre chats (F10.8)

**Qué pasa:** Cuando el creator alude a algo de otra
conversación ("hazme otro como el de las marquesitas", "lo
que te conté de mi horario"), Presencia busca en sus chats
anteriores y responde con eso. Arriba de la respuesta queda
una nota discreta: "Recordé lo que hablamos en «Promo 2x1»"
(o "en 3 chats anteriores"), o "Busqué en lo que hemos
hablado, sin coincidencias" si no encontró nada (la búsqueda
también cubre la parte vieja de este chat, F10.8.1).

**Por qué:** Sin memoria, cada chat nuevo empieza de cero y
el creator repite su negocio, sus precios y su promo cada
vez. La busca el modelo con una tool solo cuando hace falta,
en lugar de inyectar memoria en cada mensaje: no agrega
espera ni costo a los turnos que no la necesitan. Busca por
significado, no por palabra exacta ("la promo de los
martes" encuentra "2x1 en marquesitas"). En el chat actual
solo busca lo que ya quedó resumido (F10.8.1): un chat largo
conserva el resumen, pero un detalle viejo ("el WhatsApp que
te di al principio") puede no estar ahí, y la memoria lo
recupera; lo que el modelo ve completo no se busca. La nota
existe para que el creator sepa de dónde salió un dato que no
dijo en esta parte de la conversación: "Recordé lo que
hablamos antes en este chat" cuando el recuerdo es del mismo
chat.

**El interruptor y borrar todo (F12.5):** en Configuración ›
Voz de marca › Memoria. "Recordar entre chats" apagada: el
chat no busca en la memoria (ni en otros chats ni en la parte
vieja del mismo: un chat largo se queda con su resumen) y no se
guarda nada nuevo para recordar, así que al volver a prenderla
lo dicho mientras estuvo apagada no aparece (ni con un
reindexado posterior: cada respuesta dicha así queda marcada). "Borrar todo lo
que recuerdo" borra los recuerdos, no los chats, y pide
confirmación. Así lo resuelven
ChatGPT ("Consultar historial de chats") y Claude ("Buscar y
consultar chats"): un interruptor que el usuario entiende, no
una lista de recuerdos sueltos. Los dos valen también para el
Resumen de memoria (abajo): apagada no se anota ni viaja, y
borrar todo se lo lleva entero.

**Lo que no hace en V1:** no hay pantalla para ver o borrar
estos fragmentos (son pedazos de conversación, y una lista de
ellos no se lee). Lo que sí se podrá ver y corregir es el
Resumen de memoria. Borrar un chat borra sus fragmentos;
archivarlo no. No se cobra: buscar e indexar cuestan menos de
una unidad.

**Memoria solo de una carpeta (F12.7 PR4):** por default la
memoria es una sola: cualquier chat puede recordar a otro. Un
CM que lleva varios clientes puede aislar la de cada uno con
«Solo esta carpeta», en la tab Memoria de la carpeta. Aislada,
funciona en los dos sentidos: sus chats solo se recuerdan
entre ellos, y los demás no ven nada de ella. Si no encuentra
algo, la nota dice "Busqué en los chats de esta carpeta, sin
coincidencias", y el asistente no afirma que nunca lo
hablaron: puede estar en un chat de fuera. Lo que sí entra a
la carpeta es la capa del creator: su Voz de marca, si la
carpeta no tiene la suya.

Se puede cambiar cuando sea, y vale también para lo que ya se
dijo. Lo único que no se deshace es lo que un chat ya había
recordado antes: quedó escrito en esa respuesta.

### El Resumen de memoria (F12.7 PR6 y PR7)

**Qué pasa:** Cuando un chat se queda quieto (30 minutos sin
mensajes), Presencia lo lee y anota lo que aprendió del
creator: "Abre de martes a domingo, de 7 a 14". En silencio,
sin preguntar (decisión de Jose). Desde el siguiente mensaje,
en cualquier chat, ya lo sabe, sin buscarlo ni anunciarlo.

**Por qué, si ya hay memoria entre chats:** la búsqueda
encuentra lo que se dijo cuando el creator alude a ello. El
resumen es lo que se sabe de él sin que aluda a nada: si pide
"un post para la panadería", el horario sale bien. Uno es lo
que llevas en la cabeza, y la otra, releer la conversación.

**Qué anota** (decisión de Jose, 2026-12-19): todo lo que el
creator cuente de sí mismo, con preferencia a su negocio y a
lo personal que sirve para su contenido (el perro que sale en
sus videos). Solo quedan fuera contraseñas, datos bancarios y
documentos de identidad. No anota el pedido del día, ni cómo
escribe (eso es «Así escribes»), ni lo que propuso Presencia
o decía una página, salvo que el creator lo confirme. Si algo
cambia ("ahora abro a las 9"), la entrada nueva reemplaza a
la vieja.

**Quién manda si chocan:** lo que diga en la conversación,
luego las instrucciones de la carpeta, luego los datos fijos
de su voz y al final la memoria. Lo que el creator escribió o
corrigió nunca lo cambia Presencia.

**En una carpeta:** si su memoria es solo de ella, lo que se
aprende ahí se queda ahí, y lo que se sabe del creator sí
entra. Mover un chat se lleva lo que se aprendió en él,
salvo lo que ya se juntó con lo de otro chat que se queda en
una carpeta aislada.
Eliminar la carpeta olvidando también borra lo suyo. Borrar
un chat no borra lo aprendido.

**Lo que se quita no vuelve** durante 30 días, aunque siga en
un chat. Después se borra de verdad, y si el creator lo vuelve
a decir se puede anotar otra vez.

**No se cobra:** nadie lo pidió.

**Su pantalla** (PR7 y PR7a-2,
`/configuracion/voz-de-marca/memoria`):
se llega desde «Memoria», en Voz de marca. La de una carpeta
con memoria propia vive en la carpeta
(`/carpetas/:id/memoria`), y la general enlaza a ellas.

- **El resumen:** al abrirla se lee un texto redactado, con un
  párrafo corto por sección: «Panorama», una por negocio o
  cliente, y «Personal». Es solo para leer: lo que viaja a los
  chats son las entradas de donde sale (decisión de Jose:
  «entradas dentro, resumen fuera»).
  - Se redacta al abrir, solo si algo cambió, y se guarda.
    Mientras, un esqueleto: «Estoy redactando tu resumen…».
  - Lo quitado o corregido deja de salir al momento. Lo de una
    carpeta con memoria propia nunca sale en el general.
  - Si no se pudo: «No pude redactar tu resumen. Lo que guardé
    sigue aquí.», con «Reintentar». No reintenta solo.
  - No gasta cuota.
- **Ver y editar lo que guardé** (su propia página): las
  entradas por secciones, una por una. Las que escribió el
  creator lo dicen. **Editar** cambia una en su lugar, y desde
  ahí es suya: Presencia ya no la cambia. **Quitar** es al
  instante, con «Deshacer» en el aviso (decisión de Jose,
  2026-12-19). Es página aparte para que quitar varias
  redacte el resumen una sola vez, al volver.
- **Pregunta o actualiza:** el creator escribe "ya no grabo
  los martes", "olvida lo de Titán" o "¿qué sabes de mi
  gata?". Presencia contesta y, debajo, enlista lo que de
  verdad cambió. Si choca con sus datos fijos, lo dice, porque
  esos mandan. No gasta cuota y tiene un tope de 20 al día.
- **Historial** de 30 días: qué se agregó, cambió o quitó,
  cuándo, quién fue y «Abrir el chat» de donde salió, si sigue
  existiendo. Lo quitado se puede restaurar.
- **Con la memoria apagada** se puede ver y quitar, pero no
  editar, preguntar ni restaurar: apagada promete no guardar
  nada nuevo. Tampoco se redacta otro resumen: se lee el que
  había, si todavía dice lo mismo que las entradas.
- **El texto no envejece solo:** si nadie toca «lanza un curso
  en febrero de 2027», en abril lo seguirá diciendo. Por eso
  nunca lleva fechas relativas («en dos meses»).

**Cuando algo no coincide** (PR7b): si el creator dice en un
chat algo que choca con lo que él escribió en su memoria,
Presencia contesta con lo de hoy y cierra la misma respuesta
con una línea: «Ojo: en tu memoria tengo que abres a las 8.
¿Lo cambio a las 9?». Nunca lo cambia sola.

- **Lo cambia** si contesta que sí, o si lo ordena nombrando
  la memoria («cámbialo en tu memoria», «recuerda que ya abro
  a las 9»). «Cámbialo» a secas no basta: pregunta antes
  (decisión de Jose, 2026-12-19). Se ve como un paso,
  «Actualicé tu memoria: …», y en Telegram, al final del
  mensaje. Queda en el historial, como si lo hubiera editado.
- **No avisa** por lo que Presencia dedujo (eso se actualiza
  solo), por algo de unos días («mañana abrimos a las 9»), por
  lo de otro negocio, ni dos veces en el mismo chat.
- **Datos fijos e instrucciones de la carpeta:** avisa y dice
  dónde se cambian. Desde el chat no se editan.
- **En una carpeta con memoria propia** se cambia lo de ella.
  Si choca con la memoria general, avisa y dice dónde: lo que
  se habla ahí no sale de la carpeta (decisión de Jose,
  2026-12-19).
- **Olvidar desde el chat, todavía no:** dice que se quita en
  «Ver y editar lo que guardé».
- **Con la memoria apagada** no hay avisos ni cambios.

### Leer enlaces y buscar en la web (F10.10)

**Qué pasa:** Si el creator pega un link ("hazme un post de
esta nota"), Presencia lo abre y trabaja con lo que dice la
página. Si pregunta algo que cambia (un precio, un horario,
qué hay este fin de semana), busca en la web, puede abrir
alguno de los resultados y cita en el texto de dónde salió
cada dato. Arriba de la respuesta, la lista de pasos dice qué
buscó y qué leyó; abajo, "Fuentes · N" lista las páginas
leídas y los resultados citados, con título, dominio y fecha
(el fragmento aparece al pasar el mouse). Con 4 o más, la
lista se pliega en una fila con las iniciales de los dominios.
No se piden favicons: ni a Google ni a los sitios.

**Por qué:** Pegar una nota o la página de un negocio es un
caso de todos los días, y un precio inventado en un post es
peor que no tener post. Las fuentes existen para que el
creator revise antes de publicar.

**Cuándo busca:** por default decide el modelo. "Buscar en la
web" en el ＋ obliga a buscar en el siguiente mensaje; el chip
se va al enviar. Regenerar no la vuelve a forzar: el chip no
se guarda con el mensaje, y el modelo decide de nuevo.

**Límites:** hasta 3 páginas y 2 búsquedas por mensaje. Las
redes que piden sesión (Instagram, TikTok, Facebook, Threads,
X) no se abren: la lista lo dice y el modelo pide que le
peguen el texto. El link que va dentro del post se usa tal
cual, no se lee. Leer no tiene cobro propio; cada búsqueda sí
(ADR-012). El detalle técnico vive en ADR-028.

### La imagen que propone el asistente (F12)

Cuando el creator pide una imagen que no es para un borrador,
el asistente la **propone** en un bloque propio dentro de su
respuesta: descripción y proporción editables, y "Generar ·
X% de tu cuota". La propuesta no caduca y sobrevive a
recargar; la imagen queda en Biblioteca con su chat. No es un
paso de la línea de pasos: el bloque ya dice qué pasó. Lo que
no es bloque sí es paso: mientras se prepara ("Preparando la
imagen…"), si falló ("No pude preparar la imagen") o si el
asistente generó una propuesta anterior ("Pedí la imagen que
propuse antes", cuyo bloque es el de arriba). El
asistente sabe en qué quedó cada propuesta (sin generar,
generándose, lista, falló, rechazada o borrada de
Biblioteca), también las de hace semanas, y nunca dice que ya
la generó si no la generó: proponer no es generar.

La excepción es la generación directa (F12 PR11b): si el
creator se lo pide claro ("hazla", "¿me la das?"), el
asistente la genera sin esperar el clic, con la misma cuota,
una por mensaje y con el tope de 3 en vuelo; el servidor solo
confirma que la frase que cita el modelo está en el último
mensaje del creator. Por Telegram la propuesta llega como
texto con un botón "Generar · X% de tu cuota", y la foto llega
al tema cuando termina (solo lo pedido desde Telegram: lo
generado con clic en la web se queda en la web). Estados,
tope y por qué, en `presencia-biblioteca.md` §4.

**«Crear una imagen», en el menú ＋ (2026-12-26).** Para quien
ya sabe que quiere una imagen, sin depender de cómo lo diga. Al
prenderlo sale un chip quitable con el generador al lado (el
mismo selector de las demás imágenes, con "Usar siempre X"); el
menú dice antes lo que cuesta: "Se genera al enviar · X% de tu
cuota". Lo que se escriba se genera al enviar, sin segundo clic,
aunque sea un tema suelto, una pregunta o algo que suene a
publicación.

- **Pide texto.** Una foto adjunta sola no dice qué se quiere:
  no se envía, y dice "Escribe qué imagen quieres".
- **Es para un mensaje.** Se quita al enviar, y reintentar,
  editar o "Continúa" no lo usan. Prenderlo apaga "Buscar en la
  web", y al revés.
- **Si la imagen necesita un dato** que está en un archivo de la
  carpeta, un adjunto, un enlace o la memoria, el asistente lo
  lee antes: "un anuncio de la marquesita con su precio" sale
  con el precio del menú.
- **Una por mensaje**, con la misma cuota y el tope de 3. Lo que
  no se pudo generar queda como propuesta, con el generador que
  se eligió.
- **En móvil** todo cabe en una línea, con el micrófono: el chip
  dice "Imagen".
- En Telegram no existe: ahí se pide con palabras.

La imagen puede **partir de otra** (pulido post-F12.7): una
foto que el creator adjuntó en el chat, o una que ya se
generó en él. «Quítale el fondo» la edita; «algo de este
estilo» hace otra con su estilo. El bloque enseña de cuál
parte, y si esa imagen ya no está, el asistente lo dice y no
genera otra desde cero.

**Orden y cierre (pulido post-F12.7).** En la respuesta va
primero el texto y al final los bloques de imagen, aunque el
modelo los haya pedido antes de escribir; las cards se quedan
donde llegaron. Cuando ya no queda ninguna generándose y al
menos una salió, una sola línea al pie lo avisa: «Listo, ya
quedó tu imagen. Si quieres cambiarle algo, dímelo.» (o su
plural). Es un texto fijo nuestro, no del modelo, que para
entonces ya terminó de escribir. Sobrevive a recargar y no
sale si todas fallaron, ni debajo de un bloque único cuya
«Otra versión» falló: ahí manda el error. Mientras el texto
llega, el chat lo sigue a él y no al final, para que una
imagen alta no lo tape. En Telegram no existe: ahí la foto
que llega ya es el aviso.

### El estilo de respuesta (F12.9)

En el menú ＋, «Estilo de respuesta» abre cinco opciones en el
mismo menú: Predeterminado («Como Presencia te conoce»),
Conciso («Respuestas directas y al punto»), Explicativo («Con
contexto y razonamiento»), Creativo («Ideas fuera de la caja») y
Profesional («Tono formal y estructurado»; sigue tuteando). Al
final, «Ver mi Voz de marca».

- **Solo cambia lo que el asistente le contesta al creator.** Los
  borradores, los guiones y «Reescribir» salen siempre con la Voz
  de marca (decisión de Jose, 2026-12-27).
- **Se queda en ese chat hasta quitarlo.** Se ve como un chip junto
  al ＋, con su ✕, y no se va al enviar, a diferencia de «Buscar
  en la web» y «Crear una imagen». Los demás chats no cambian.
- **Se puede elegir antes de empezar:** en la pantalla de chat
  nuevo, el chat nace con él.
- **El mensaje gana.** Con Conciso, «explícamelo a detalle» se
  contesta a detalle, y al siguiente vuelve a lo breve.
- **También por escrito,** en la web o por Telegram: «contéstame
  más cortito en este chat» deja la tarjeta para cambiarlo. Pedir
  algo corto una sola vez no la deja.
- **En Telegram** vale igual, y manda sobre lo breve que suele ser
  ahí.

### Los cambios en la app (F12.9)

El creator le puede pedir al asistente que haga cosas en
Presencia: «ponle Campaña de enero a este chat», «muévelo a
Clientes», «archiva el de Navidad». Hoy son once:

- **Sobre este chat o sobre otro que nombre:** cambiar el
  nombre, fijar, archivar, mover de carpeta (si la carpeta no
  existe, la crea), el estilo de respuesta y seguirlo en
  Telegram. También lo contrario: quitar de fijados,
  desarchivar, sacar de la carpeta y volver al estilo de
  siempre.
- **Abrir un chat nuevo,** con nombre, en una carpeta y con un
  primer mensaje, si los pide.
- **Cambiar la meta semanal** de una red conectada.
- **Con un borrador:** programarlo o moverlo de hora, generar
  la imagen que le falta y ponerle las fotos que mandó. Tienen
  sus propias reglas («Programar desde el chat», abajo).

**Casi nunca lo hace en el momento.** Deja una tarjeta debajo
de su respuesta, con lo que va a pasar, escrito con los
nombres reales («Crear la carpeta «Clientes» y mover ahí este
chat»), y dos botones: «Hacerlo» y «No». También sirve
contestarle «sí» o «dale» en el siguiente mensaje. Nada caduca:
una tarjeta de hace una semana se puede confirmar hoy.

**«No volver a preguntar».** Una casilla en la tarjeta, por
acción: marcarla en «mover chats de carpeta» no da permiso de
archivar. Desde entonces lo hace en cuanto se lo piden, con las
palabras que sean, y la tarjeta sale ya resuelta. Vuelve a
preguntar solo si en esa respuesta leyó algo que el creator no
escribió (una página, una búsqueda, un archivo): ahí alguien
más pudo dejar escrita una orden.

| Cómo va                     | Qué se ve                                                         |
| --------------------------- | ----------------------------------------------------------------- |
| Por confirmar               | El cambio, la casilla y los dos botones                           |
| Hecho                       | Una línea con palomita: «Moví este chat a la carpeta «Clientes».» |
| Hecho, y lleva a algún lado | La misma línea, con «Abrir chat →» o «Abrir Telegram ↗»           |
| Dijo que no                 | Una línea tenue: «No se hizo: …»                                  |
| Falló                       | El motivo, «Reintentar» y «No»                                    |
| Se cortó                    | «No sé si el cambio quedó. Revísalo antes de pedirlo otra vez.»   |

- **Un chat nuevo con mensaje contesta solo.** La tarjeta
  enseña el mensaje completo, porque lo redacta el asistente y
  el creator lo autoriza. Al confirmar se manda y se contesta
  ahí, aunque nadie lo abra. Cuesta lo de un mensaje normal, y
  sin cuota no se crea nada. Lo que pida ese mensaje siempre
  deja tarjeta, aunque la acción tenga «No volver a preguntar».
- **Abrirlo a media respuesta** enseña los puntos y «Detener»,
  no «Reintentar»; el texto llega completo al terminar. Lo
  mismo al abrir en la web un chat al que se le está
  contestando por Telegram.
- **No borra nada.** Ni chats ni carpetas: dice que se hace en
  el menú. La lista de lo que no puede hacer está en ADR-033.
- **Si hay duda, pregunta.** Con dos chats que se llaman
  parecido, o una carpeta casi igual a la que nombró, pregunta
  cuál antes de dejar la tarjeta.
- **Hasta 8 cambios por mensaje.** Cada uno es su tarjeta.
- **En Telegram,** la tarjeta es un mensaje con «No»,
  «Hacerlo» y «Hacerlo y no volver a preguntar». Al tocar uno,
  ese mismo mensaje dice cómo quedó. También vale contestar que
  sí, escrito o por voz.
- **Cambiar de opinión:** en Configuración › Herramientas, cada
  acción se pone en Siempre, Preguntar o Nunca
  (`presencia-configuracion-voz-de-marca.md`, sección 16).

### Programar desde el chat (F12.9)

«Prográmalo mañana a las 7 de la noche» deja una tarjeta con la
red, la cuenta, el día y la hora, el inicio del texto y con qué
imagen sale. **Queda programada solo con el botón «Hacerlo».**
Un «sí» escrito no alcanza, y no existe «No volver a
preguntar»: es lo único de aquí que sale al público.

- **Una tarjeta por red.** «En LinkedIn y en Threads» son dos.
- **Si todavía no existe, primero pregunta,** en un solo mensaje:
  lo que falte (red, día, hora) y cómo lo quiere. O él hace todo
  (texto, hashtags, imagen) y lo deja listo para confirmar, o
  entrega el borrador y el creator lo revisa y lo programa. Si ya
  dijo red, día y hora y es solo texto, no repregunta.
- **Sin hora,** sugiere el mejor horario de su Ritmo, si hay datos.
- **Mover** una ya programada usa la misma tarjeta («del jueves
  a las 19:00 al viernes a las 9:00»). Cancelarla, no: eso se
  hace en el Calendario.
- **Avisos en la tarjeta,** sin impedir confirmar: otra
  publicación en esa red a la misma hora, otra a menos de 30
  minutos, que sale solo con texto, que se pasa del límite de
  caracteres de la red, o que su imagen se está
  generando.
- **Al confirmar se revisa otra vez.** Si la publicación cambió,
  le falta su imagen o apareció un choque que la tarjeta no
  decía, no programa y dice por qué.
- **Si la red no contesta,** la tarjeta queda en duda y sin
  botones: repetirla podría publicar dos veces.

**La imagen que le falta.** «Genérale su imagen» empieza en ese
momento y gasta cuota, como pedir una imagen suelta. Deja
tarjeta, con cuántas son y qué porcentaje del mes gastan, si en
esa respuesta leyó una página o un documento, o si el mensaje es
reenviado. Sin imagen y sin haber dicho qué hacer, no hay
tarjeta de programar: pregunta.

**Sus fotos, tal cual.** «Usa esta foto», con una o varias:

- **En un borrador nuevo,** nace con ellas. Dos o más son un
  carrusel, en el orden en que las mandó y desde la portada,
  salvo que diga otro. Si pidió más slides que fotos, los demás
  quedan descritos, para generarlos.
- **En uno que ya existe,** la pone en su lugar; en un carrusel,
  en los slides vacíos, o en el que diga.
- **No pregunta ni gasta cuota:** se ve en el borrador y ahí se
  cambia. Programar la enseña otra vez: «Con tu foto «taza.jpg»».
- **Solo si lo dice.** «Con el estilo de esta» copia el estilo y
  no la pone. Una foto sin decir para qué no entra a la
  publicación: pregunta.

**En Telegram,** la tarjeta lleva «No» y «Hacerlo». Un álbum
sirve de carrusel. La imagen que se pidió ahí llega a ese tema al
terminar, y un carrusel llega como álbum.

**No en esta versión:** cambiar el texto de un borrador que ya
existe, y poner una imagen de Biblioteca que no esté en ese chat
(sigue «Usar de Biblioteca»).

### Lo que sabe y lo que ve de Presencia (F12.9)

El creator puede preguntarle por la app como a alguien que ya
la usa: «¿cómo conecto mi Instagram?», «¿qué tengo programado
mañana?», «¿cuánta cuota me queda?», «¿cómo me fue este mes?».

- **Cómo se usa.** Contesta con los pasos y el enlace a la
  pantalla. Si algo no existe (cambiar de plan, generar video,
  WhatsApp, invitar a un equipo), lo dice.
- **Cómo va la cuenta.** Lee lo programado y lo que falló, los
  borradores, los resultados, el ritmo y las metas, la cuota,
  las redes conectadas y los chats. Solo lee: nunca pide
  permiso, y un cambio sigue saliendo con su tarjeta.
- **Toda la cuenta, también desde una carpeta.** Dice de qué
  carpeta es cada cosa, igual que el Calendario.
- **Sin datos no es cero.** Si la red no comparte sus números o
  hay pocas publicaciones medidas, lo dice así.
- **Se ve como un paso más:** «Revisé lo programado», «Consulté
  la ayuda: Conectar redes».
- **Los enlaces a la app** abren en la misma pestaña, y la
  respuesta sigue llegando aunque te vayas. En Telegram abren la
  web.

El porqué está en ADR-033.

### El indicador de canales en chats recientes

**Qué es:** Un ícono pequeño al lado del título de los chats
de Recientes que pasaron por otro canal además de la web
(hoy, Telegram). Monocromo, de 12 px, en el color de la fila;
el azul de Telegram se queda en Configuración. Aparece en
vivo con la primera respuesta que llega por ese canal (F11).

**Por qué solo los que pasaron por otro canal:** La web es el
canal por defecto. Marcarla en cada fila sería ruido: lo que
vale la pena ver de un vistazo es "esto empezó (o siguió) en
Telegram". El título se trunca antes que el ícono.

**Por qué máximo 2 visibles + número:** Mostrar todos los
canales saturaría visualmente. Dos + número es el balance
entre informativo y limpio. Con un solo canal además de la web
(V1), nunca llega al "+N".

### Telegram: un tema es un chat (F11, ADR-030)

**Qué es:** El creator habla con Presencia desde Telegram:
texto, notas de voz, audios, fotos y archivos, por el mismo
turno que la web (los mismos modelos, tools, memoria y
cobro). Cada tema del bot es un chat de Presencia, y aparece
en Recientes con su ícono.

**Llevar un chat de la web a Telegram:** en el menú ··· del
chat, "Continuar en Telegram". El bot abre un tema con el
título del chat (o usa el que ya tenía) y escribe ahí; la web
ofrece "Abrir Telegram". Sin Telegram conectado, la opción
lleva a Configuración.

**Notas de voz:** el mensaje es la transcripción, con
"Nota de voz · 0:42" y el canal arriba del texto, dentro de
la burbuja. No se puede reproducir: el audio no se guarda.

**Conectar:** Configuración → Canales conectados → "Chatear
desde". Un enlace de un solo uso (o su QR, desde la compu)
que vence en 15 minutos; la página cambia sola cuando el
creator toca Iniciar en Telegram.

### Las carpetas tipo Projects

**Qué son:** Las carpetas del sidebar que agrupan chats.
Pero NO son solo agrupaciones visuales: desde F12.7, una
carpeta es un espacio de trabajo por cliente o negocio, y
sus chats escriben con su contexto.

**Por qué tienen contexto compartido:** Para CMs freelance
(persona secundaria), cada cliente requiere su propia voz,
documentos de referencia, instrucciones. Las carpetas con
contexto compartido permiten que todos los chats dentro de
una carpeta usen automáticamente ese contexto sin tener que
explicarlo de nuevo cada vez.

**Por qué se llaman "Carpetas" y no "Projects":** Naming
descriptivo. "Carpetas" es entendido por cualquier usuario.
"Projects" es un concepto técnico que requiere aprendizaje.
Internamente se comportan como projects, pero externamente
se llaman carpetas.

**Cómo se suma al contexto del creator:** La carpeta suma
a lo del creator (su Voz de marca, sus datos fijos) y, si
chocan, manda la carpeta, porque es lo más específico. Así
lo hacen los proyectos de ChatGPT y de Claude. Ejemplo: un
CM con los datos fijos de su agencia escribe en la carpeta
"Cliente: Café La Ceiba" y el post lleva el WhatsApp del
café, no el de la agencia. Lo que la carpeta no puede cambiar
son las reglas del asistente: sigue tuteando, sin voseo, y
sin inventar datos.

**Qué tienen hoy:**

- **Instrucciones** (F12.7 PR1): lo que el creator le pide
  al asistente en los chats de esa carpeta, hasta 4,000
  caracteres. Viajan en cada turno de sus chats, también por
  Telegram si el tema está en la carpeta. Una carpeta sin
  instrucciones no cambia nada.
- **Nuevo chat en esta carpeta** (F12.7 PR1 en la API, PR2 en
  la web): abre la pantalla de nuevo chat con una pastilla
  "En ☕ Café La Ceiba" (con ✕ para empezar fuera), y el chat
  nace dentro al mandar el primer mensaje, con su contexto
  desde ese turno. No se crea un chat vacío.
- **Su pantalla** (F12.7 PR2, `/carpetas/:id`): se abre con
  un clic en el nombre de la carpeta en el sidebar (el
  chevron solo la expande), en el "Carpeta /" del título de
  un chat o desde el buscador. Arriba, siempre a la vista,
  están el nombre, el ícono y «Nuevo chat en esta carpeta»; lo
  demás va en cinco tabs (2026-12-25): **Chats ·
  Instrucciones · Archivos · Voz · Memoria**. Antes todo iba
  apilado y la lista de chats quedaba hasta el fondo.
  - **Se abre en Chats** (decisión de Jose, 2026-12-25): entrar
    a una carpeta es casi siempre para seguir una
    conversación. Crear una carpeta desde el sidebar abre
    Instrucciones, para escribirlas de una vez, y también
    «Ver carpeta» desde el banner de un chat.
  - **La tab va en la dirección** (`?seccion=voz`), así que
    recargar o compartir el enlace cae en la misma. Cambiar de
    tab no es navegar: «Atrás» sale de la carpeta, y al volver
    de editar la voz o la memoria se regresa a su tab.
  - **Cambiar de tab no pierde nada:** las instrucciones a
    medio escribir siguen ahí y se guardan solas (con
    "✓ Guardado"), y lo que se está subiendo sigue subiendo.
    Si algo falla mientras se mira otra tab, la suya se marca
    con un punto: Instrucciones si no se guardaron, Archivos
    si uno no se subió, Voz si no se creó la propia y Memoria
    si no se guardó el cambio. La de memoria importa más de lo
    que parece: sin la marca, el creator creería aislado a un
    cliente que no lo está. En Voz y Memoria se quita al
    verlas, porque el cambio ya se deshizo solo; en las otras
    dos, hasta que se guarde o se descarte.
- **Su voz** (F12.7 PR3): la Voz de marca del creator o una
  propia, para un cliente que suena distinto. Nace con el
  estilo del creator y sin sus datos, y se edita en
  `/carpetas/:id/voz`. El detalle vive en
  `presencia-configuracion-voz-de-marca.md`, sección 15.
- **Su memoria** (F12.7 PR4): compartida con los demás chats
  (el default) o «Solo esta carpeta». Si es solo suya, «Ver lo
  que aprendí en esta carpeta» abre su resumen; si no, el
  general. Ver "La memoria entre chats".
- **Sus archivos** (F12.7 PR5): hasta 20 por carpeta, entre
  documentos que se suben (PDF, .md, .txt, .csv, .json, de
  hasta 25 MB) e imágenes que se eligen de Biblioteca. El
  asistente ve en cada turno la lista, con una línea de qué
  hay en cada uno, y abre el que necesita: "¿en cuánto está
  la marquesita?" lo contesta leyendo el menú. Solo alcanza
  los de la carpeta en la que está el chat; si el chat sale,
  ya no los puede abrir. También por Telegram. Un archivo se
  puede usar en cuanto termina de subir; su descripción se
  prepara después y cuenta para la cuota una sola vez.
  - **En su pantalla**, en la tab Archivos, se suben
    documentos con «Subir documento» o arrastrándolos, y
    «Elegir de Biblioteca» deja marcar varias imágenes a la
    vez. Cada uno dice cómo va ("Subiendo 40%", "Leyendo…",
    "Preparando la descripción…") y se puede ver, descargar y
    quitar. Uno que no se puede leer dice por qué; si falló la
    red, ofrece «Reintentar», que antes revisa si el documento
    ya había quedado, para no guardarlo dos veces. Cambiar de
    tab no interrumpe una subida; salir de la pantalla cancela
    lo que no terminó, y lo que ya subió completo se guarda.
    Cerrar el selector mientras
    agrega varias imágenes deja fuera las que faltan.
  - **Una foto que no está en Biblioteca** se sube desde el
    mismo selector: queda en Biblioteca y en la carpeta.
  - **Quitar siempre se confirma** (decisión de Jose,
    2026-12-19), con lo que pasa en cada caso: un documento se
    borra para siempre; una imagen solo sale de la carpeta.
  - **En el chat** se ve qué abrió, en la lista de pasos:
    "Abrí menu.md", "Abrí guia.pdf · pág. 4 de 6", "No encontré
    promo.md en la carpeta".
- **Mover un chat** lleva su memoria con él, también lo
  viejo. Si entra a una carpeta con memoria propia, los demás
  chats dejan de recordarlo; si sale, ya lo pueden recordar.
  El modal lo dice antes de mover, y regresarlo lo deshace.
- **Eliminar la carpeta** (F12.7 PR2), desde el «···» de su
  pantalla y con confirmación: se borran la carpeta, sus
  instrucciones, su voz propia y los documentos que se
  subieron a ella (sus imágenes se quedan en Biblioteca), y
  sus chats no: vuelven a Recientes y ya no usan su contexto.
  El modal dice cuántos documentos se pierden ("También se
  eliminan sus 3 documentos"). Si su memoria era solo de la
  carpeta, el modal trae un switch, "Olvidar lo que se dijo
  en sus chats", prendido (decisión de Jose,
  2026-12-19): borrar la carpeta no abre lo que estaba
  aislado. Olvidar no se deshace y no borra los chats; lo que
  se escriba en ellos después se recuerda como en cualquier
  otro. Apagado, esa memoria pasa a ser compartida.

### El banner de contexto en conversaciones de carpeta

**Qué es:** Una línea fija arriba del hilo cuando la
conversación está dentro de una carpeta (F12.7 PR4): "☕ Café
La Ceiba · voz propia · memoria solo de esta carpeta · 3
archivos". En el cel quedan el nombre y los archivos, con un
candado si la memoria es solo de la carpeta. Sin carpeta no aparece, y en Telegram no hay.

**Por qué existe:** Para que el usuario sea consciente de
qué contexto está usando esta conversación. Sin este banner,
si Jose creó un chat dentro de "Cliente Acme", podría
olvidar que tiene contexto activo y confundirse cuando la
IA aplica el tono específico de ese cliente.

**Por qué es expandible:** Click muestra qué exactamente
tiene la carpeta: un extracto de sus instrucciones, los
nombres de sus primeros archivos, qué voz usa, qué memoria, y
«Ver carpeta», que abre sus Instrucciones. Transparencia total.

**Por qué siempre entra plegado:** un chat nace al mandar su
primer mensaje, así que nunca se ve vacío, y abierto le
quitaría alto a la conversación. Antes de ese primer mensaje,
la pantalla de nuevo chat ya dice en qué carpeta va a nacer.
Va fuera de lo que se desplaza: el chat abre hasta abajo, y
arriba del primer mensaje no se vería en uno largo.

---

## 4. Estados especiales y por qué importan

### Sin cuota suficiente

**El estado:** El usuario quiere enviar un mensaje pero su
cuota mensual está en 0% (F5, addendum ADR-012 — antes decía
"balance de créditos es 0"; el modelo prepago se descartó,
nunca se muestra un número crudo de créditos).

**El diseño:** Modal pequeño centrado (bloqueante, porque
necesita acción). Tono empático no técnico: "Se te acabó tu
cuota de este mes" en lugar de "Error: insufficient balance".
Visual con icono Lucide pero NO rojo agresivo. Botones
claros: "Ver opciones de upgrade" o "Esperar al próximo
ciclo".

**Por qué este diseño:** Los errores de pago/límites son
momentos delicados. Un error técnico frío ("Error 402")
hace que el usuario sienta que la app es hostil. Un mensaje
empático con opciones claras lo hace sentir que la app
está de su lado.

### Banner proactivo de cuota baja

**El estado:** El usuario tiene menos del 20% de su cuota
mensual restante pero aún puede usar la app.

**El diseño:** Banner sutil arriba del input. Tinte Blush
Pop suave. NO bloquea conversación. Texto: "Te alcanza para
~N publicaciones más este mes." con link "Ver plan" — nunca
un número de créditos.

**Por qué este diseño:** Avisar antes de bloquear es mejor
UX que sorprender. El usuario puede decidir upgradear
preventivamente o seguir consumiendo. Si lo agarra de
sorpresa al llegar a 0, se siente engañado.

**Por qué descartable:** El banner es descartable. Dos
umbrales (`quotaStateFromPercent`, `credits/credits.service.ts`):
sutil bajo 20%, urgente bajo 10%. Implementación actual (F5):
el descarte es por sesión de chat, no se re-dispara solo al
cruzar de sutil a urgente dentro de la misma sesión — pendiente
de revisar si vale la pena diferenciarlo en un pase de UI
posterior.

### Sin internet

**El estado:** Se cae la conexión durante una conversación.

**El diseño:** Banner system arriba del área de contenido.
Tinte gris neutro o Icy Blue suave. NO un modal bloqueante.
El input sigue funcionando (se puede escribir). Los
mensajes intentados se quedan en estado "pendiente" con
icono Lucide clock.

**Por qué este diseño:** Cortar la app por falta de internet
es agresivo. Mejor mantenerla usable y queue los mensajes
para cuando vuelva la conexión. Al restaurarse, los
mensajes pendientes se envían automáticamente y el banner
cambia a "Conexión restaurada" con check verde antes de
desaparecer.

### Editar tu último mensaje

**El estado:** El creator se equivocó al escribir, o quiere
pedir lo mismo de otra forma.

**El diseño (F10.8.2):** Su **último** mensaje se edita en la
misma burbuja, como en ChatGPT y Claude: "Editar" aparece en
hover junto a Copiar (en táctil o pantalla angosta, debajo de
la burbuja), y también en la card de estado de un turno que
se quedó sin respuesta. Enter envía, Shift+Enter es salto de
línea, Esc cancela. Enviar reemplaza el mensaje **y su
respuesta**: es ese turno de nuevo, no uno más. Con las
mismas guardas que Regenerar: si la respuesta tiene
borradores programados o publicados no se deja, y si tiene
borradores con ediciones pide confirmación.

Es la misma caja del input principal, con su formato a la
vista y su barra. Con la barra abierta, el primer Esc la
cierra y el segundo cancela.

**Por qué solo el último:** editar uno de en medio obligaría a
borrar todo lo que vino después (o a ramificar la
conversación). Es destructivo y no entra en V1.

> **F10.9.** Si el mensaje editado es el primero del chat, el
> título automático se rehace (el viejo describía el texto
> anterior); uno que el creator escribió no se toca. Y si la
> app rechaza la edición o el regenerar (sin cuota, mensaje
> demasiado largo), la respuesta original vuelve a la
> pantalla con el motivo: el servidor nunca la borró.

### IA falló

**El estado:** Error técnico en el backend al generar
respuesta.

**El diseño:** Card sutil tipo "alert" donde aparecería la
respuesta. NO modal bloqueante. Texto: "Algo no salió como
esperábamos" + botón "🔄 Reintentar".

**Por qué este diseño:** Es importante que el mensaje del
usuario NO se pierda. Sigue visible en el chat. El reintento
es fácil. Si vuelve a fallar, el mensaje se vuelve más
descriptivo ("Sigue sin funcionar. Intenta en unos minutos.").

> **Implementado en F10.8.2.** La card dice "No se pudo
> generar la respuesta." + "Reintenta, o escribe otro mensaje
> para seguir." y "Reintentar". Si el reintento vuelve a
> fallar: "Sigue sin funcionar. Intenta en unos minutos."
>
> - **Sobrevive a la recarga:** la respuesta fallida (o
>   detenida) se guarda con su estado. Lo que alcanzó a
>   escribirse también se guarda.
> - **Solo el último turno es accionable.** Un turno viejo
>   que quedó así lleva una línea discreta ("Sin respuesta",
>   "Respuesta detenida") sin botones.
> - **Un rechazo con motivo** ("Tu mensaje es demasiado
>   largo…") muestra el motivo y no ofrece Reintentar, porque
>   daría lo mismo.
> - **Lo que ve la IA:** el turno viaja marcado como "sin
>   respuesta", así no contesta un pedido viejo como si
>   siguiera pendiente, y el creator puede seguir con
>   "para Instagram" sin repetir el pedido.

### Canal desconectado

**El estado:** El usuario quiere programar para LinkedIn
pero LinkedIn no está conectado en su cuenta.

**El diseño:** Modal pequeño centrado (bloqueante porque
impide la acción). Tono no punitivo: "Necesitas conectar
LinkedIn primero". Botones claros: "Conectar LinkedIn
ahora" (lleva a configuración) o "Programar solo para
[otras redes conectadas]" o "Cancelar".

**Por qué este diseño:** Convertir un error en una
oportunidad de configurar. No solo decir "no se puede",
sino "no se puede pero acá está cómo solucionarlo".

### Adjunto muy grande

> **F10.9: en el chip, no en un toast.** El aviso queda pegado
> al archivo que lo causó y no se pierde a los 5 segundos:
> "Muy grande: el límite es 25 MB", con el nombre y el peso a
> un lado. Mientras esté, el envío espera; quitarlo con la ×
> lo resuelve.

**El estado:** El usuario intenta adjuntar un archivo que
excede el límite (ej: 25 MB).

**El diseño:** Toast tipo warning sutil donde está el input.
NO bloquea. Auto-desaparece en 5-7 segundos. Texto: "Este
archivo es muy grande. El límite es 25 MB. Tu archivo pesa
38 MB. Prueba comprimirlo."

**Por qué este diseño:** Es un error simple, no requiere
modal. Toast es suficiente. Y damos contexto útil (el
límite específico, el tamaño actual del archivo) para que
el usuario pueda resolver fácil.

### Programación fallida (conflicto)

**El estado:** El horario elegido conflictúa (ya pasó, u
otro post programado a la misma hora).

**El diseño:** Banner sutil DENTRO del drawer de
programación. Texto: "Ya tienes un post programado a esta
hora" o "Este horario ya pasó". Sugerencia inline: "¿Programar
para 18:30 en su lugar?" con botón directo.

**Por qué este diseño:** El error aparece donde el usuario
está (dentro del drawer), no como modal externo. La
sugerencia automática reduce fricción: en lugar de decir
"elegí otro horario", la app sugiere uno alternativo y el
usuario decide con un click.

---

## 5. Decisiones de producto importantes

### Por qué el saludo personalizado tiene variantes

El subtítulo del saludo no es fijo. Cambia según contexto:

- _"¿Qué quieres publicar hoy?"_ (default)
- _"Tienes 3 posts programados esta semana"_ (momentum)
- _"Hace 2 días que no creas contenido"_ (inactividad)

Razón: comunicar awareness del estado del usuario sin
sentirse robot. Si siempre dice "¿Qué quieres publicar hoy?",
se siente genérico. Si varía según contexto, se siente como
una herramienta que está prestando atención.

### Por qué guardar en biblioteca es automático

Cada publicación generada se guarda automáticamente en
Biblioteca sin que el usuario haga click en "Guardar". La
card muestra un indicador sutil "✓ Guardado en Biblioteca".

Razón: reduce fricción. La biblioteca es repositorio total,
no curado. Si el usuario quiere borrar algo, puede hacerlo
desde Biblioteca. Pero por default todo se guarda. Esto
respeta la promesa "todo lo creado vive en un solo lugar".

**Cómo quedó (F12):** lo que entra solo a Biblioteca son las
**imágenes** (generadas y subidas, elegidas y descartadas). Las
publicaciones no: su lugar es el chat donde nacieron y el
Calendario. El indicador "✓ Guardado en Biblioteca" de la card
no existe. La razón de fondo es la misma, aplicada a lo que sí
se puede perder: una imagen ya pagada. Detalle en
`presencia-biblioteca.md`.

### Por qué cancelar programación tiene undo pero eliminar conversación NO

- **Cancelar programación:** acción reversible y de bajo
  impacto. Toast con "Deshacer" por 5 segundos.
- **Eliminar conversación:** acción destructiva mayor. Modal
  de confirmación claro.

Razón: ajustar el nivel de fricción al nivel de impacto.
Una cancelación equivocada se puede deshacer; una
eliminación, no fácilmente. El UX debe proteger contra
errores graves pero no obstaculizar errores menores.

### Por qué el chat temporal existe

Es un modo donde la conversación NO se guarda. Útil para
experimentos rápidos sin contaminar el historial. Marcado
visualmente con banner claro: "🕵️ Chat temporal — esta
conversación no se guardará".

Razón: como tab incógnito del navegador. A veces el usuario
quiere probar algo random ("¿qué pasa si le pido a la IA
que me hable como Yoda?") sin que ese chat aparezca en sus
recientes. El chat temporal lo permite.

### Por qué los chats archivados existen separados de eliminados

Archivado = oculto pero recuperable. Eliminado = permanente.

Razón: los usuarios power tienen muchos chats. Algunos
quieren "limpiar" su lista sin perder historia. Archivar
es el punto medio: desaparece del flujo principal pero
sigue accesible desde la vista "Archivados".

### Por qué compartir es una copia (F12.9 PR7)

En el menú del chat, «Compartir» crea un enlace que abre sin
cuenta. Primero se ve la conversación tal como saldrá, con la
lista de adjuntos; si algo no debe salir, se cancela. Ya
compartido, el menú ofrece «Ver enlace», «Actualizar enlace» y
«Dejar de compartir».

- **Es una copia fija.** Lo que se escribe después no aparece
  hasta actualizar, y actualizar pasa por la misma revisión.
- **Sale:** los mensajes (las notas de voz, como texto), los
  adjuntos, el contenido de las publicaciones y las imágenes
  elegidas.
- **No sale:** la Voz de marca, la memoria, los pasos del
  asistente, las instrucciones y archivos de la carpeta, el
  nombre del creator, ni el estado, la fecha o la cuenta de una
  publicación.
- **El aviso importa:** el asistente a veces menciona en su
  respuesta algo que recuerda del creator, y eso sí se lee.
- **Eliminar el chat apaga su enlace;** archivarlo, no. Los
  abiertos se ven en Configuración › Enlaces compartidos.
- **El asistente no comparte por su cuenta:** explica cómo.

El porqué está en ADR-034.

---

## 6. Lo que conscientemente NO incluye el Chat

- **Colaborar en un chat compartido.** El enlace (sección 5,
  «Por qué compartir es una copia») es de solo lectura: sin
  comentarios, contraseña, caducidad ni contador de visitas. Las
  carpetas no se comparten.
- **Tools explícitas como botones.** La IA invoca tools
  internamente y muestra steps. No exponemos tools como
  features que el usuario selecciona. Lo que sí tiene botón
  es la confirmación de un cambio en la app (sección 3, «Los
  cambios en la app»).
- **Elegir qué temas se recuerdan.** El Resumen de memoria
  (F12.7) anota solo, y se corrige o se quita entrada por
  entrada (PR7). Lo que el creator reenvía a Telegram no se
  anota, porque quizá lo escribió otra persona: para que se
  recuerde, tiene que decirlo con sus palabras. Reglas como
  "nunca anotes nada de mi familia" quedan para V2.
- **Modo voz interactivo (conversación bidireccional por
  audio).** En V1 solo transcripción de audio a texto.
- **Reproducir una nota de voz.** El audio, de Telegram o
  grabado en la web, se transcribe y no se guarda: se ve
  "Nota de voz · 0:42" y el texto, sin botón para escucharla.
- **Un editor de documentos en la caja.** Mostrar el formato
  de lo que se escribe es el límite (sección 3, «El input
  principal»): sin barra fija, tablas, colores, imágenes entre
  el texto ni comandos con «/». Quedan en el backlog, por si
  un creator los pide: el formato en vivo en el teléfono,
  títulos en la barra, listas que se continúan solas y pegar
  con el formato de la página de origen.
- **Buscar dentro de los adjuntos.** Volver a ver un adjunto
  (F10.11) es pedirlo entero o por páginas, no una búsqueda
  por significado dentro de él. Tampoco se parte un PDF
  escaneado por páginas (se ve completo, hasta 20), ni un CSV
  por filas (se ve el inicio). Se agrega si un creator lo
  pide.
- **Generación de video con IA.** Para TikTok/Reels/Shorts
  (arquetipo B), Presencia entrega guion, hook, caption y
  hashtags; el creator graba y sube el video. No generamos
  el video con IA en V1 (caro, lento, calidad dudosa). V2 si
  se valida.
- **Un generador de imágenes tipo Midjourney.** La generación
  de imagen SÍ es central y de cara al usuario (es ciudadano de
  primera clase en el arquetipo visual-first: regenerar, variar
  estilo, carrusel, subir propia). Lo que NO hay es una
  herramienta de imágenes por sí misma: sin galería, sin lotes,
  sin estilos fuera de los siete de Presencia.

  _Hasta F12 este punto decía más: "la imagen siempre vive
  dentro de una card de publicación". Jose lo quitó el
  2026-11-06. Desde F12 se puede pedir una **imagen suelta**,
  sin borrador: el asistente la propone y el creator da clic en
  "Generar" (o la genera directo si se lo piden sin
  ambigüedad), se guarda en Biblioteca y se usa después en
  cualquier card. Sigue siendo una imagen **para publicar**, no
  un fin en sí. Detalle en `presencia-biblioteca.md`, sección 4._

- **Video y audio sueltos.** La imagen suelta es solo imagen.

---

## 7. Cómo se integra el Chat con el resto del producto

**Con Calendario:** Las cards programadas tienen link "Ver
en calendario" que lleva al post resaltado. El drawer de
programación muestra preview de la semana del calendario.

**Con Ritmo:** El drawer de programación sugiere horarios
óptimos basados en data del Ritmo. Las 2 cards dinámicas
del estado vacío vienen de las tendencias del nicho
monitoreadas por Ritmo.

**Con Analíticas:** Los posts publicados (estado publicado
de las cards) tienen "Ver estadísticas" en el banner y en el
pie del panel, que lleva a Analíticas con el detalle de ese
post abierto (`/analiticas?post=<cardId>`, F12,
`presencia-analiticas.md`). De vuelta, el detalle ofrece
"Abrir chat de origen" (llega al chat con el panel en esa
card) y "Adaptar a otra red" (además precarga el composer con
"Adapta el borrador de {Red} a ", sin enviar; en móvil llega
sin panel, que taparía el composer).

**Con Biblioteca:** Las imágenes generadas y subidas viven en
Biblioteca; las que nacen en un chat recuerdan cuál. Desde una card,
"Usar de Biblioteca" trae cualquier imagen del creator. El
asistente puede proponer imágenes sueltas, sin borrador (F12,
`presencia-biblioteca.md`).

**Con Configuración (Voz de marca):** La voz configurada en
Configuración alimenta TODO el output del Chat. El chip de
contexto "🧠 Recordando tu voz de marca" tiene link a
"Editar voz de marca" en Configuración.

Este nivel de integración es lo que hace que Presencia se
sienta como un producto coherente y no como módulos sueltos.
