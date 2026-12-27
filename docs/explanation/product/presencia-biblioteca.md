# Presencia — Módulo Biblioteca

> Este documento describe el repositorio de imágenes de Presencia: el módulo
> Biblioteca. Cubre QUÉ hace, POR QUÉ está diseñado así y CÓMO se siente
> usarlo. Para el producto a nivel macro, leer primero `presencia-overview.md`.
> Diseño: proyecto "Presencia - Biblioteca" en Claude Design (claro y oscuro,
> 1280 / 768 / 390). Se construye en F12.

---

## 1. Qué es y por qué importa

### Su rol

Biblioteca es donde vive **cada imagen** que pasó por Presencia: las que generó
la IA y las que subió el creator. Cada una recuerda de dónde salió (su chat, su
card) y en qué publicaciones se usa. Es el "Drive creativo" de la app, con una
diferencia: nadie tiene que acordarse de guardar.

Responde una pregunta que hoy no tiene respuesta: _"¿dónde quedó aquella imagen
del café que generé hace tres semanas?"_. Hasta F12 esa imagen solo se podía
encontrar abriendo el chat correcto y la card correcta.

### Qué NO es

- **No es el archivo de tus publicaciones.** Los textos, guiones y borradores
  viven en el Chat y se ven en el Calendario; se encuentran con la búsqueda
  global (Ctrl+K). Biblioteca guarda **medios**, no posts. Versiones viejas de
  estos documentos decían que "cada publicación generada se guarda en
  Biblioteca": lo que se guarda solo es la imagen.
- **No es un editor.** Regenerar, variar el estilo o recortar se hace en la
  card, donde está el contexto de la publicación.
- **No es curada.** Todo entra solo, lo elegido y lo descartado. Quien quiera
  limpiar, borra.

### El principio: una imagen, una fila

Una imagen existe una sola vez. Si la usas en tres cards, sigue siendo una
imagen con tres usos, no tres copias. De ahí salen dos datos distintos que la
pantalla nunca confunde:

- **Dónde nació:** el chat y la card donde se generó o se subió. No cambia
  al usarla en otro lado.
- **Dónde se usa:** las cards que hoy la tienen puesta. Cambia cada vez que
  eliges otra imagen en una card.

Una imagen puede no tener ninguna de las dos: la subiste directo a Biblioteca,
o la generaste suelta (sección 4).

**Si eliminas el chat donde nació, la imagen se queda.** Pierde ese dato: el
panel dice "Sin chat de origen", "Abrir en el chat" desaparece (y "Ver card",
si tampoco se usa en ninguna card), y ya no se encuentra buscando el título de
ese chat. Eliminar un chat nunca
elimina imágenes; eso se hace aquí.

---

## 2. Cómo se siente: un flujo completo

Martes. Jose quiere reusar una foto de su taller en un post nuevo de Instagram.

1. Abre **Biblioteca**. Arriba, cuatro atajos; abajo, sus imágenes en una
   cuadrícula pareja, agrupadas por fecha: "Hoy", "Esta semana", "Septiembre".
2. Escribe "taller" en el buscador. Encuentra tres: dos generadas y una foto
   suya. La búsqueda miró lo que pidió al generar, el texto alternativo y el
   título del chat.
3. Abre la foto. El panel de la derecha le dice que la subió él, que nació en
   el chat "Lanzamiento curso de fotografía" y que hoy no está en ninguna card.
4. Vuelve a su borrador de Instagram, toca la imagen de la card y elige
   **"Usar de Biblioteca"**. El mismo buscador, en un modal. Elige la foto y
   queda puesta.
5. De regreso en Biblioteca ve seis variantes viejas que ya no le sirven. Las
   marca y las elimina. Una estaba en una publicación programada: Presencia
   no la borra y le dice por qué.

---

## 3. Los componentes y su propósito

### Los atajos (bento)

Cuatro celdas que aplican un filtro con un clic; un segundo clic lo quita.

| Atajo                     | Qué muestra                                       |
| ------------------------- | ------------------------------------------------- |
| **Generadas esta semana** | Lo generado con IA en los últimos 7 días          |
| **Listas para publicar**  | Imágenes elegidas en cards que siguen en borrador |
| **Subidas por ti**        | Lo que subiste tú                                 |
| **Publicadas**            | Imágenes en cards ya publicadas                   |

El primero se llama "Esta semana" en el diseño. Se renombra porque la
cuadrícula tiene un grupo de fecha con ese mismo nombre que incluye también lo
subido: dos conjuntos distintos con una sola etiqueta.

Razón: las cuatro preguntas más frecuentes ("¿qué hice esta semana?", "¿qué me
falta programar?") no deberían costar tres clics en filtros. En móvil van en
2×2, sin carrusel: un gesto horizontal escondería la mitad. Se ocultan mientras
buscas, para no competir con los resultados.

### La barra de herramientas

- **Buscador:** "Busca por prompt, texto alternativo o chat". Ignora acentos y
  filtra mientras escribes.
- **Filtros:** Origen (generada con IA / subida por ti), Red, Estado de la card
  (borrador, programado, publicado) y Elegidas / Descartadas. Un filtro activo
  muestra su valor y una ✕; "Limpiar filtros" los quita todos.
- **Cuadrícula o lista.** La lista es estilo Drive: nombre, chat, red, fecha y
  peso.
- **Sin selector de orden.** Lo más nuevo va arriba, siempre. Se agrega si
  alguien lo pide.

Con filtros o búsqueda aparece cuántas imágenes hay ("12 resultados"). Si
todavía quedan por cargar dice "Más de 60 resultados": el total exacto no se
sabe hasta llegar al final, y un número inventado sería peor que uno abierto.

### La cuadrícula

Celdas cuadradas iguales; la imagen se ve **completa**, sin recortes, sobre un
fondo tenue. Así el formato real (4:5, 1:1, 16:9) se reconoce de un vistazo.

Cada celda dice su origen (IA o subida), la red y el estado de su card, y lleva
la marca "Elegida" si está puesta en una publicación. Al pasar el cursor:
abrir, descargar y copiar el prompt.

El renglón principal de la celda es el chat donde nació. Sin chat dice
"Subida a Biblioteca" si la subiste directo aquí, y "Sin chat de origen" si
su chat se eliminó. La red y el estado son los de la card donde está puesta
hoy; si no está en ninguna, los de la card donde nació. Es la misma regla con
la que filtran "Red" y "Estado de la card", así que lo que dice la celda es lo
que encuentra el filtro.

Los grupos de fecha son "Hoy", "Esta semana" (los últimos siete días, igual
que el atajo) y después el mes.

**Los recortes no aparecen.** Cuando una imagen entra a un carrusel con otra
proporción, Presencia guarda una copia recortada; es la misma imagen, así que
Biblioteca muestra solo la original y cuenta el uso del recorte como suyo.

### El panel de detalle

Se abre a la derecha y empuja la cuadrícula; en tablet va encima, con velo, y
en móvil ocupa la pantalla con "Volver". Muestra:

- La imagen, con **Descargar** y **Eliminar**.
- **"Abrir en el chat"**, si nació en uno: lleva a esa conversación.
- **"Ver card"** lleva al chat de la card con su panel de publicación ya
  abierto, que es donde se edita: la primera card donde la imagen está puesta
  y, si no está en ninguna, la card donde nació. Una imagen subida directo a
  Biblioteca y puesta después en una card también lo tiene.
- **"Se usa en":** cada card que la tiene puesta, con su red y su estado; cada
  una abre su card. Una imagen puede estar en varias (sección "Elegir de
  Biblioteca"). Si no se usa en ninguna, dice en cuál nació.
- Origen, y si está "Elegida para su card" (su único uso es la card donde
  nació), "En uso" (está en otra card), "En 3 cards", o es una "Variante
  descartada".
- **Prompt**, con "Copiar". Es lo que pediste tú, no la instrucción interna que
  arma Presencia con tu estilo y tu nicho. Si la imagen salió de editar otra,
  dice "Instrucción de edición".
- **Texto alternativo.** Solo lectura aquí; se edita desde la card.
- **Historial de versiones:** la original y sus ediciones (también las
  ediciones de una edición), con la actual marcada. Se puede saltar de una a
  otra. No son todas las variantes de la card: las que salieron de otro
  "Generar" son imágenes aparte, cada una con su historial. Una imagen del
  chat que edita otra del chat también entra aquí; una que solo tomó su estilo,
  no (ver "A partir de tu imagen", §4).
- Fecha, dimensiones, peso y formato.

### Selección múltiple

Al marcar una imagen, todas muestran su casilla y aparece una barra flotante
con **Descargar** y **Eliminar**. Mientras hay selección, tocar una imagen la
marca en vez de abrirla. Esc la quita, y también buscar o cambiar un filtro:
eliminar algo que ya no está en pantalla sorprendería.

"Descargar" baja cada imagen por separado, sin zip: el navegador pide permiso
la primera vez que una página descarga varias, y con eso basta.

### Subir

Arrastra archivos a cualquier parte de la pantalla, o usa "Subir". JPG, PNG o
WebP de hasta 10 MB, varios a la vez, con el avance de cada uno. Los errores
dicen qué pasó y qué hacer:

- "Solo aceptamos JPG, PNG o WebP. Prueba con otro archivo."
- "El límite es 10 MB. Tu archivo pesa 14 MB. Prueba comprimirlo o sube uno
  más pequeño."

Lo subido aquí no tiene card ni chat: queda como "Subida a Biblioteca", lista
para usarse.

Suben hasta tres a la vez; las demás esperan su turno ("En espera"). Un
archivo que no pasa por tipo o por peso lo dice de inmediato, sin viajar. Si
nada de lo que arrastras es una imagen que aceptamos, la pantalla lo avisa
antes de que sueltes.

### "Elegir de Biblioteca"

El mismo buscador, en un modal, con tres pestañas (Todas, Generadas con IA,
Subidas por ti), sin los filtros de red y estado: aquí se busca una imagen, no
se administra la Biblioteca. Se abre desde la imagen de una card (o de un
slide del carrusel) con "Usar de Biblioteca", junto a "Subir" y "Usar una que
adjuntaste". Si no encuentras lo que buscas, "Subir desde tu equipo" está ahí
mismo: es la misma subida de la card, así que esa imagen nace en ella. Si una
búsqueda o una pestaña falla después de la primera carga, lo de antes se
queda atenuado con "No pudimos buscar en tu Biblioteca · Reintentar" arriba;
una pestaña sin imágenes lo dice ("Aún no tienes imágenes subidas por ti"),
sin pedir otras palabras.

Cualquier imagen tuya sirve para cualquier card, sin importar dónde nació, y
entra por referencia: es la misma imagen, no una copia. En un carrusel con
otra proporción, Presencia la recorta al entrar, como hace con todo lo que
entra a un carrusel; si esa imagen ya tiene un recorte en esa proporción (de
otro carrusel), se reutiliza en vez de recortarla otra vez.

La imagen que traes se queda en el historial de versiones de la card aunque
después generes o elijas otra: puedes volver a ella con un clic, igual que a
cualquier versión. Y se puede ajustar con IA ahí mismo; la edición nace en
esa card.

**Desde una carpeta** (F12.7), el mismo modal deja marcar varias y las agrega
juntas ("Agregar 3 imágenes"), porque el material de un cliente son varias
fotos. Las que ya están salen como "En la carpeta", y el pie dice cuántas caben
todavía. Ahí, "Subir desde tu equipo" sube la imagen a Biblioteca y de paso la
agrega a la carpeta: no hay card donde pueda nacer.

---

## 4. Imagen suelta: generar sin crear un borrador

Hasta F12 una imagen solo podía nacer dentro de una card. Era un no-objetivo
escrito (`presencia-chat.md` §6): "no hay un generador de imágenes genérico
desligado de una publicación". Jose lo sacó de ahí el 2026-11-06.

**Qué cambió de opinión:** a veces la imagen viene antes que el post. Un
creator quiere el fondo para una cita, una portada, una idea visual que
todavía no sabe en qué publicación va a caer. Obligarlo a crear un borrador
que no quiere, solo para tener dónde colgar la imagen, es fricción inventada.

**Qué no cambió:** Presencia no es Midjourney. La imagen suelta se guarda en
Biblioteca para **usarse en una publicación después**. No hay galería pública,
ni estilos fuera de los siete de Presencia, ni lotes de veinte.

### Desde dónde se pide

| Entrada             | Cómo funciona                                                                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Biblioteca**      | Botón "Generar imagen": describes lo que quieres, eliges proporción y generas                                                                                                       |
| **Chat, propuesta** | Le pides una imagen al asistente; él **propone** la descripción y la proporción, y tú das clic en "Generar"                                                                         |
| **Chat, directo**   | Si se lo pides ("genérame una imagen de…", "¿me la haces?", "¿me la das?" contestando a una propuesta), la genera sin clic. Decide el asistente; Presencia revisa que lo pediste tú |
| **Telegram**        | Lo mismo que el chat: la propuesta llega con "Generar · X% de tu cuota", o se genera directo si se lo pides. La foto te llega al chat de Telegram cuando termina                    |

La propuesta es el camino normal, por la misma razón que en una card: **nada se
cobra sin que tú lo pidas**. El asistente puede sugerir una imagen porque le
pareció buena idea; gastar tu cuota es decisión tuya.

El camino directo existe porque decir "hazme una imagen de un café" y recibir
un botón se siente burocrático (Jose lo vivió por Telegram, 2026-12-02). Quién
decide si lo que escribiste es una orden es el asistente: no hay una lista de
frases. Lo que Presencia revisa, sin interpretar nada, es que el asistente
copie la frase con que se lo pediste en tu último mensaje (una frase, no una
palabra suelta): así no genera por su cuenta, ni
porque se lo pidió una página que leyó o un archivo que le pasaste. Además,
nunca más de una imagen directa por mensaje, y con la misma cuota y el mismo
tope de 3 en vuelo que el clic. Si no se puede (sin cuota, en el tope), queda
como propuesta y el asistente te dice por qué. Si te propuso una y contestas
"¿me la das?", genera **esa**, no una nueva. Si solo la mencionas ("estaría
padre una imagen…") o le pides ideas, propone.

Desde el 2026-12-26 también se puede sin depender de cómo lo digas: con «Crear
una imagen» prendido en el menú ＋ del chat, ese clic es el permiso y el mensaje
siempre genera una.

En Telegram, la foto llega al tema donde la pediste (con "Generar" o
directo), con "Tu imagen está lista y ya está en tu Biblioteca." Si falla o el
filtro la rechaza, llega el aviso, sin cobro. Lo que generas con clic en la
web se queda en la web, aunque el chat también viva en Telegram.

En el chat, cada propuesta se genera por su cuenta: si el asistente te dio
dos opciones, puedes generar las dos a la vez, y ninguna frena a la de
Biblioteca. Dos clics sobre la misma propuesta (o dos pestañas) generan una
sola imagen y se cobran una vez. La imagen queda en Biblioteca con su chat
(F12 PR11).

### Qué se puede elegir

- **Proporción:** 1:1, 4:5 o 16:9, las mismas tres de las cards. Sin card no
  hay red que la decida. No hay vertical 9:16 (historias): ninguna card de
  Presencia la usa todavía.
- **Estilo:** por defecto el de tu Voz de marca. En Biblioteca se puede
  cambiar para esa imagen entre los estilos del catálogo, igual que al generar en una
  card. En el chat no hay selector: usa el de tu voz, y si quieres otro se lo
  dices al asistente en la descripción.
- **Una imagen por clic**, igual que en una card (decisión del 2026-10-07).

### Cómo se cobra

Igual que la imagen de una card: mismo asiento en el ledger, mismo costo, y
solo cuando la imagen se entrega. Si falla o el proveedor la rechaza, no se
cobra. El botón muestra el porcentaje de cuota, nunca créditos.

### Cómo quedó en Biblioteca (F12 PR10b)

- **Encabezado:** "Generar imagen" es el primario y "Subir" pasa a secundario (en móvil, solo el ícono). El estado vacío suma la tercera salida.
- **Una en vuelo por creator.** Si ya va una (otra pestaña, una recarga), "Generar" muestra esa en vez de pedir otra, sin segundo cobro.
- **Se puede cerrar el modal.** Mientras genera, la cuadrícula muestra una celda "Generando…" primera en "Hoy" (solo en la vista de cuadrícula y sin filtros ni búsqueda: con filtros no se sabe si la nueva los cumple). Tocarla reabre el modal. Al llegar, la imagen ocupa su lugar.
- **Con el modal cerrado, un toast dice cómo terminó:** "Tu imagen ya está en tu Biblioteca" (con "Ver" si estás en otra sección), o que falló o se rechazó, sin cobro.
- **Lista:** "Generar otra" limpia la descripción y conserva proporción y estilo.
- **Sin cuota:** el mismo modal de cuota del resto de la app, no un aviso dentro del modal como dibujó el diseño (decisión de Jose, 2026-11-30). Lo que se escribió se pierde.

### Cómo quedó en el chat (F12 PR11a-2a)

El bloque de la propuesta (diseño `rd-image.jsx` de "Presencia - Chat"): un borde, "Imagen" arriba y nada de card, red ni panel.

- **Propuesta:** la descripción (se toca para editarla) y la proporción, con "Generar · X% de tu cuota". Lo editado vive en la pantalla hasta el clic: recargar antes de generar vuelve a lo que propuso el asistente. Si la propuesta no es de hoy, el encabezado dice "Propuesta del 9 de nov".
- **Generando y lista:** el marco en su proporción (272, 300 o 420 px; en el celular, todo el ancho). Lista lleva "Ver en Biblioteca", que abre su detalle (`/biblioteca?imagen=…`), y "Descargar"; tocar la imagen la abre en grande.
- **Falló:** "Reintentar" con lo mismo que se pidió. **Rechazada:** el aviso, la descripción editable y "Generar" **con su precio** (el diseño lo quitaba; Jose lo dejó, 2026-12-02).
- **Eliminada:** si se generó y después la borraste de Biblioteca, el bloque dice "La eliminaste de tu Biblioteca" y la vuelve a ofrecer, con precio: generarla otra vez se cobra otra vez.
- **Sin cuota:** en el bloque, "Te quedaste sin cuota este mes. Ver plan", sin botón. A diferencia del modal de Biblioteca, no abre el modal de cuota: el bloque vive en la conversación, y el aviso se queda donde se pidió.
- **Tres en vuelo:** la cuarta no sale; el bloque dice "Ya tienes 3 imágenes generándose. Espera a que termine una." y el botón sigue ahí.

### Con qué generador se hace la imagen (2026-12-26)

El mismo selector de la card (ADR-025), en el modal de Biblioteca y en el bloque del chat. Dice el nombre del generador, y al abrirlo, para qué es mejor cada uno. Es una elección creativa, siempre a la vista, no un remedio para un rechazo: ni el aviso ni el asistente lo sugieren (decisión de Jose, 2026-12-04).

- **Elegir no genera ni cobra:** el siguiente "Generar", "Reintentar" u «Otra versión» va con el que se ve.
- **Dónde:** junto a "Generar" en el modal y en el bloque (propuesta, rechazada y eliminada), junto a "Reintentar" cuando falló y junto a «Otra versión» con la imagen lista. Con un solo generador configurado no aparece.
- **Con cuál empieza:** una propuesta nueva y "Generar otra", con el predeterminado del creator (Configuración › Estilo visual). Una que ya se pidió, con el suyo, también si falló, la rechazaron o se borró. Lo elegido vive en la pantalla hasta el clic.
- **«Usar siempre Nano Banana 3»**, al pie de la lista, lo vuelve el predeterminado de toda la cuenta sin salir de ahí.
- **Quién la hizo:** la imagen lista dice el nombre de su generador (en el modal; en el bloque, en la tira de versiones). Si el que se pidió estaba caído y dibujó otro, se dice bajo la imagen: «La hizo Nano Banana 3: Sunburst no respondió». En Telegram va en el texto de la foto.
- **Mismo precio**: una imagen cuesta lo mismo con cualquier generador.
- **La directa del chat y "Generar" en Telegram** también van con el predeterminado; con «Crear una imagen» del menú ＋, la del chat va con el que diga su chip ([presencia-chat.md](presencia-chat.md)). Si el asistente vuelve a generar una propuesta anterior (`propuestaAnterior`), repite lo que se pidió esa vez, generador incluido. Un rechazo sigue sin pasar solo al siguiente generador.

### A partir de tu imagen (pulido post-F12.7)

El creator puede pedir que la imagen parta de una que adjuntó en el chat, o de una que ya se generó en él. El generador la recibe de verdad: antes el asistente la describía y salía otra.

- **Dos formas.** Cambiarle algo («quítale el fondo», «ponle una canasta»): conserva lo que no se pidió cambiar y la proporción más cercana a la original, salvo que se pida otra. O «algo de este estilo»: otra escena con su paleta, su luz y su técnica, no con el estilo de la Voz de marca.
- **En el bloque,** una miniatura con «A partir de tu imagen» o «Inspirada en tu imagen», en todos los estados. En Telegram, la misma línea en el mensaje.
- **Se repite siempre:** «Generar», «Reintentar», «Otra versión», la que el asistente genera sin clic y el botón de Telegram parten de la misma imagen.
- **Si ya no está** (se borró, o es de otro chat), no se genera ni se cobra, y se dice: "La imagen de la que partía ya no está. Adjúntala de nuevo y pídela otra vez." Nunca sale una dibujada de cero en su lugar.
- **En el historial de versiones** de Biblioteca entran solo las que editan una imagen generada (Jose, 2026-12-20). Una inspirada es otra imagen, y la que parte de una foto adjunta no tiene original en Biblioteca.
- **Quitar el fondo** lo deja blanco liso, o del color que se pida. No hay fondo transparente: los generadores de hoy no lo dan, y el asistente no lo promete.
- **No en esta versión:** partir de varias imágenes a la vez, o de una de Biblioteca o de los archivos de la carpeta sin adjuntarla.

### Los slides de un carrusel, con el estilo de los otros (2026-12-23)

Al generar un slide desde una card, el generador recibe hasta 3 imágenes de los otros slides hechas en el mismo estilo, la portada primero. Son referencia de estilo, no de contenido, y se enseñan antes del clic («Con el estilo de:»). Cómo se ve está en [presencia-chat.md](presencia-chat.md), en el arquetipo visual.

- **En Biblioteca no cambia nada.** El slide nuevo es otra imagen, no una versión de sus referencias: no entra en su historial. Y ser referencia no impide eliminar una imagen; si se elimina antes de dibujar, el slide sale con las que queden.
- **La referencia la puede elegir el creator (2026-12-24).** «Usar el estilo de una imagen», en la card, acepta una de este chat o cualquiera de Biblioteca, también una foto subida, y también en una publicación de una sola imagen. En Biblioteca esa imagen no cambia ni cuenta como usada en la publicación: no se publica, solo se copia cómo se ve. Eliminarla sí se puede; la card avisa que ya no está y no genera hasta elegir otra o quitarla.
- **No en esta versión:** más de una referencia elegida, y elegir a mano cuáles de los otros slides acompañan. Generar un carrusel que no tiene ninguna imagen las dibuja todas a la vez, así que ninguna sirve de referencia a las demás.

### Versiones en el bloque del chat (post-F12 PR3)

Con la imagen lista, el bloque ofrece sacar otra de la misma propuesta, como el borrador (decisiones de Jose, 2026-12-15):

- **«Otra versión»** va con el generador del selector de al lado, que empieza en el de la que ves. Van en una fila discreta bajo "Ver en Biblioteca" y "Descargar". Cada versión se cobra como una imagen. La descripción no se edita aquí: para cambiar lo que se ve, se le pide al asistente, y eso es otro bloque.
- **La tira de versiones** aparece con dos o más, y cada una dice quién la hizo («Versión 2 · Nano Banana 3»). Tocar una la vuelve **la imagen del bloque, y se queda así** al recargar; el asistente también sabe cuál es. Una versión nueva queda elegida sola. Todas viven en Biblioteca; si borras una de ahí, sale de la tira.
- **Si la nueva falla o la rechazan**, el bloque dice que falló o que la rechazaron (con "Reintentar" o la descripción editable, como siempre), y la tira sigue debajo para volver a una que sí salió. Mientras se dibuja, dice "Generando otra versión…".
- **El asistente** ve la propuesta como lista mientras tenga alguna versión, cuántas tiene, y si la última que pediste va en camino, falló o la rechazaron.
- **En Telegram** no hay versiones: llega la foto de la que se generó ahí.

### Cómo lo usa el asistente (F12 PR11a-2b)

- **Cuándo propone:** cuando le pides una imagen suelta (un fondo, una portada, una ilustración). La imagen de un borrador no se propone suelta: se genera desde el borrador. Si pides opciones, dos como máximo; una tercera no se registra.
- **Proponer no es generar:** la herramienta solo deja la propuesta; nunca genera ni cobra. El asistente no dice "ya la generé" ni "ya está en tu Biblioteca" de algo que no generaste tú.
- **Salvo que se lo pidas (F12 PR11b):** si se lo pides, la manda a generar sin clic (ver "Desde dónde se pide"). En la web el bloque nace "generando"; en Telegram no llega mensaje aparte, solo la foto al terminar. Aun así no dice que ya está lista: dice que se está generando y que aparece cuando termine.
- **Sabe en qué quedó cada una:** en cada mensaje ve el estado de hoy de sus propuestas (sin generar, generándose, lista, falló, rechazada o borrada de Biblioteca), y si la editaste antes de generarla, con qué descripción salió. También las de la parte vieja de la conversación que ya solo ve resumida.
- **En Telegram:** la propuesta llega como texto ("Te propongo esta imagen:", la descripción y la proporción; diseño 2.4 de `rd-telegram.jsx`) con "Generar · X% de tu cuota" y "Abrir en Presencia" (F12 PR11b). Al tocar "Generar" el botón se va, y la foto llega al terminar. Sin cuota llega el aviso con tu plan; con el tope, el aviso en el globo, y el botón se queda.

### Solo imagen

- **Video con IA** sigue fuera (overview §8): caro, lento y de calidad dudosa.
- **Audio** no tiene dónde usarse: ninguna red de Presencia publica audio
  suelto, y las notas de voz de Telegram se transcriben y no se guardan.

---

## 5. Estados especiales

### Vacía

"Aquí vivirán todas tus imágenes. Cada imagen que generes desde una card del
chat se guarda sola, con su chat y su card de origen. También puedes subir las
tuyas." Con dos salidas: "Ir a Chats" y "Subir imágenes". La barra de
herramientas no aparece: no hay nada que filtrar.

### Sin resultados

"Sin resultados para «atardecer en la playa»" o "Ninguna imagen coincide con
estos filtros", y debajo qué se buscó: "Buscamos en prompts, textos
alternativos y títulos de chats. Prueba con otras palabras o quita algún
filtro." Un botón limpia todo.

### Cargando

Esqueletos con proporciones reales, para que la cuadrícula no brinque al
llegar las imágenes.

### Error

"No pudimos cargar tu Biblioteca. Tus imágenes siguen guardadas. Revisa tu
conexión e inténtalo de nuevo." Lo primero que se aclara es que no perdió
nada.

### Eliminar

Siempre pide confirmación y no tiene deshacer: "Se eliminará «cafe-luz.png» de
tu Biblioteca y no podrás recuperarla."

Lo que pasa depende de dónde esté puesta la imagen:

| La imagen está en…                        | Qué pasa                                                                                                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ninguna card                              | Se elimina                                                                                                                                                                |
| Un borrador (o una publicación que falló) | Se elimina y esa card se queda sin imagen. La confirmación dice cuántos borradores la pierden                                                                             |
| Una publicación **programada**            | **No se elimina.** "Esta imagen está en una publicación programada de Instagram. Cancela la programación para eliminarla." El diálogo lo dice antes, sin ofrecer eliminar |
| Una publicación ya publicada              | Se elimina. La publicación en la red no cambia; dentro de Presencia (Calendario, Analíticas) su miniatura pasa al ícono de su formato. La confirmación lo dice            |

**Por qué se bloquea la programada.** El diseño original avisaba "la card se
quedará sin imagen" y dejaba seguir. Eso sería mentira: al programar, la imagen
ya se entregó al proveedor de publicación, así que el post saldría con ella de
todos modos. Las alternativas eran tumbar la programación desde un clic en
otra pantalla (demasiado daño para un gesto de limpieza) o borrar y dejar que
se publique (el aviso tendría que decir "igual va a salir"). Bloquear y decir
qué hacer es lo único que no sorprende.

**Si una carpeta la tiene entre sus archivos** (F12.7), se elimina igual y sale
de esa carpeta: sus chats ya no la pueden abrir. La confirmación dice cuántas
carpetas la pierden: "1 carpeta dejará de tenerla, y sus chats ya no la podrán
abrir".

En una selección múltiple, las bloqueadas se quedan y las demás se eliminan;
el diálogo avisa cuántas se quedan antes de confirmar, y el resultado dice
cuántas se fueron y por qué se quedaron las otras.

Tampoco se elimina una imagen que se está editando en ese momento: la edición
la necesita hasta que termina. "Se está editando esta imagen. Espera a que
termine para eliminarla."

---

## 6. Decisiones de producto importantes

### Por qué cuadrícula pareja y no masonry

Masonry luce más, pero con proporciones mezcladas rompe el orden de lectura y
deja huecos irregulares al final de cada grupo de fecha. La cuadrícula pareja
se lee de izquierda a derecha, los encabezados de fecha cortan limpio y la
selección múltiple sigue un orden predecible. Es la vista de archivos de
Figma, no un tablero de Pinterest: se viene a encontrar, no a inspirarse.

### Por qué todo entra solo

Guardar a mano es una decisión más por imagen, y la respuesta casi siempre
sería "sí". El costo de guardar de más es un borrado; el de no guardar es una
imagen perdida que ya se pagó.

### Por qué se usa por referencia y no se copia

Si usar una imagen en otra card creara una copia, Biblioteca se llenaría de
duplicados idénticos y "¿dónde se usa esta imagen?" dejaría de tener respuesta.
La excepción es el recorte de carrusel, que sí es otro archivo, y por eso se
esconde detrás de su original.

### Por qué eliminar es definitivo

Una papelera es un segundo lugar donde viven las cosas, con su propia pantalla
y su propio vaciado. El creator que pide eliminar quiere que desaparezca. La
confirmación protege del clic equivocado; la papelera se agrega si aparecen
pérdidas reales.

### Por qué el prompt que se muestra es el tuyo

Al generar, Presencia arma una instrucción larga con tu estilo, tu nicho y el
encuadre de la red. "Copiar prompt" entrega lo que **tú** pediste: es lo que
reconoces y lo que tiene sentido pegar en otro lado. Las imágenes anteriores a
F10.6 solo tienen la instrucción completa, y eso es lo que muestran.

---

## 7. Lo que conscientemente NO incluye en V1

- **Video y audio.** Solo imágenes (sección 4).
- **Documentos (PDF, texto).** Los adjuntos del chat viven en su chat, y los
  documentos de una carpeta, en su carpeta (F12.7). Ninguno aparece aquí.
- **Carpetas, etiquetas o álbumes dentro de Biblioteca.** La organización es
  la búsqueda y los filtros.
- **Publicaciones de texto.** Biblioteca guarda medios (sección 1).
- **Editar, regenerar o variar desde Biblioteca.** Se hace en la card.
- **Editar el texto alternativo desde Biblioteca.** Se edita en la card.
- **Ordenar** por otra cosa que no sea la fecha.
- **Papelera y deshacer.**
- **Generar varias imágenes a la vez.**
- **Proporción vertical 9:16** para historias.
- **Fotos de referencia para la Voz de marca** (tu cara, tu producto). Sigue
  en el backlog desde F12.5; cuando llegue, saldrán de Biblioteca.

---

## 8. Cómo se integra con el resto del producto

**Con Chat:** cada imagen que se genera o se sube en una card aparece en
Biblioteca sola, con su chat de origen. "Abrir en el chat" regresa a él. El
asistente puede proponer imágenes sueltas (sección 4).

**Con las cards:** "Usar de Biblioteca" pone cualquier imagen tuya en
cualquier card. El historial de versiones de una card incluye la imagen que
trajiste de fuera, también después de reemplazarla.

**Con Calendario:** el filtro "Estado de la card" y el atajo "Listas para
publicar" leen el mismo estado que el Calendario.

**Con Analíticas:** las miniaturas de Analíticas son estas imágenes. Eliminar
la de una publicación ya publicada deja su ícono de formato allá; los números
no cambian.

**Con Configuración (Voz de marca):** el estilo de imagen de la voz se aplica
a las imágenes sueltas. El botón de «Tus ejemplos» que decía "Elegir de
Biblioteca" pasa a "Elegir de tus publicadas": un ejemplo de voz es un post,
no una imagen (ver `presencia-configuracion-voz-de-marca.md`).

**Con Carpetas (F12.7):** las imágenes de una carpeta salen de aquí. La carpeta
las cita, no las copia: quitar una de la carpeta la deja en Biblioteca, y
eliminarla de Biblioteca la saca de la carpeta. Estar en una carpeta no la pone
"en uso": ese estado habla de publicaciones. Los documentos (PDF, .md, .txt,
.csv, .json) se suben a la carpeta y no pasan por Biblioteca. Ver
`presencia-chat.md`, "Las carpetas tipo Projects".

---

## 9. Pendiente de diseño (brief para Claude Design)

Dos piezas de este módulo no estaban en el proyecto "Presencia - Biblioteca"
cuando se escribió esta spec. Jose las diseñó el 2026-11-16 a partir de este
brief (el modal y la celda "Generando…" están en `BibliotecaApp.dc.html`; el
bloque del chat, en "Presencia - Chat"). El brief se queda como registro de lo
que se pidió.

### 9.1 Modal "Generar imagen" (Biblioteca)

**Dónde:** botón "Generar imagen" en el encabezado de Biblioteca, junto a
"Subir". También en el estado vacío, como tercera salida.

**Qué pide:**

- Un campo de texto: "Describe la imagen que quieres". Hasta 2000 caracteres.
- Proporción: 1:1, 4:5, 16:9 (segmentado, con la silueta de cada una).
- Estilo: muestra el de tu Voz de marca, con la opción de cambiarlo solo para
  esta imagen (los de F10.6, el mismo selector de la card). El
  bloque del chat (9.2) no lleva selector de estilo.
- Botón "Generar · X% de tu cuota". Nunca créditos.

**Estados a dibujar:**

| Estado    | Qué se ve                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reposo    | El formulario                                                                                                                                                                             |
| Generando | El formulario bloqueado y la imagen en proceso (10 a 60 s). Se puede cerrar el modal: la imagen llega igual a la cuadrícula                                                               |
| Lista     | La imagen, con "Generar otra" y "Cerrar". Usarla en una publicación se hace desde la card, con "Usar de Biblioteca"                                                                       |
| Falló     | "No pudimos generar la imagen. No se cobró." + "Reintentar"                                                                                                                               |
| Rechazada | El proveedor no la quiso generar: "El generador no quiso crear esta imagen. Suele pasar con personajes conocidos, personas reales o contenido sensible: descríbela sin eso. No se cobró." |
| Sin cuota | El mismo modal de cuota del chat                                                                                                                                                          |

**En la cuadrícula:** mientras genera, una celda en proceso arriba de "Hoy".

**Anchos:** 1280 y 390, claro y oscuro.

### 9.2 La imagen en el chat

**Dónde:** dentro de la respuesta del asistente, como bloque propio (no es una
card de publicación: no tiene red, ni estado, ni panel).

**Estados a dibujar:**

| Estado            | Qué se ve                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Propuesta         | La descripción, la proporción (editable) y "Generar · X% de tu cuota"                                     |
| Generando         | El mismo bloque con la imagen en proceso. También es el estado inicial cuando el creator la pidió directo |
| Lista             | La imagen, "Ver en Biblioteca" y "Descargar"; el selector de generador, «Otra versión» y la tira          |
| Falló / Rechazada | Mismo copy que el modal, con el selector y "Reintentar" (o "Generar", si la rechazaron)                   |
| Sin cuota         | "Te quedaste sin cuota este mes" + "Ver plan"                                                             |

**Reglas:** el bloque sobrevive a recargar la página en cualquier estado. La
propuesta nunca caduca: se puede generar días después.

**Anchos:** el chat a 1280 (con y sin panel abierto) y 390, claro y oscuro.
