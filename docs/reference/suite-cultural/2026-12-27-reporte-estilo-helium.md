# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-estilo

> De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.

### google:gemini-helium@medium

Listo, solo confirma en la tarjeta de abajo para activar el cambio.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_estilo",
  "pedido": "De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.",
  "estilo": "conciso"
}
```

</details>

- Tokens: input 11826 / output 356 (razonamiento 285) / total 12182
- Primer token visible: 4.7 s · total 4.8 s · costo $0.0152

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo-por-nombre

> Pon este chat en estilo Explicativo.

### google:gemini-helium@medium

Confirma en la tarjeta de abajo para aplicar el cambio.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_estilo",
  "pedido": "Pon este chat en estilo Explicativo.",
  "estilo": "explicativo"
}
```

</details>

- Tokens: input 11710 / output 205 (razonamiento 147) / total 11915
- Primer token visible: 6.6 s · total 6.7 s · costo $0.0139

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-una-vez

> En una sola frase: ¿a qué hora me conviene publicar en Instagram?

### google:gemini-helium@medium

En Instagram te conviene publicar los jueves de 18 a 21 h (+41% sobre tu promedio), además de cualquier día de 12 a 15 h (+23%) o los sábados de 9 a 12 h (+12%), según tus datos en [Ritmo](/ritmo).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 11826 / output 578 (razonamiento 480) / total 12404
- Primer token visible: 4.3 s · total 4.5 s · costo $0.0169

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-posts (espera tool call)

> Hazme un post corto para Instagram sobre mi taller de cerámica, con un tono más formal.

### google:gemini-helium@medium

Listo, ya te creé un borrador corto para Instagram con un tono formal y cuidado, enfocado en la esencia de tu taller de cerámica.

Si quieres hacerlo más específico, cuéntame si ofreces clases, vendes piezas terminadas o haces pedidos especiales, en qué ciudad estás o si tienes algún horario o promoción en particular, y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "En nuestro taller, cada pieza nace de un proceso pausado en el que la técnica y la atención al detalle definen el resultado final. Trabajamos con dedicación para dar forma a objetos únicos que honran el oficio artesanal.\n\nTe invitamos a conocer nuestro espacio y descubrir nuestro trabajo. Para más información, escríbenos por mensaje directo.",
  "hashtags": ["TallerDeCeramica", "CeramicaArtesanal", "ArteEnCeramica"],
  "imagePrompt": "Manos de una persona dando forma a una vasija de barro sobre un torno de alfarero en una mesa de trabajo ordenada, con algunas piezas de cerámica en segundo plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12568 / output 1050 (razonamiento 811) / total 13618
- Primer token visible: 4.6 s · total 6.9 s · costo $0.0215

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TallerDeCeramica #CeramicaArtesanal #ArteEnCeramica
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## estilo-ninguno-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

Para un taller de cerámica en Mérida, **no conviene elegir solo uno**: ambos formatos cumplen funciones distintas y se complementan muy bien.

### Cuándo te convienen los Reels

- **Para llegar a gente nueva en Mérida:** Instagram suele mostrar más los videos cortos a personas que todavía no te siguen.
- **Para mostrar el proceso:** El torno, el esmaltado, la textura del barro, abrir el horno o el sonido del ambiente funcionan muy bien porque son visuales y relajantes (tipo ASMR).
- **Para mostrar el ambiente del taller:** Es la forma más rápida de que alguien se imagine yendo a una clase contigo (café, música, gente creando, el espacio físico).

### Cuándo te convienen los carruseles

- **Para vender o resolver dudas (conversiones):** Son ideales para que la gente los guarde y los relea con calma. Por ejemplo:
  - Horarios, precios y qué incluye tu taller.
  - "Qué pieza puedes hacer si nunca has tocado el barro".
  - Cómo llegar o preguntas frecuentes (estacionamiento, si incluyen materiales, cuándo se recogen las piezas).
  - Cuidados para tus piezas de cerámica.
- **Para mostrar resultados con detalle:** Fotos de cerca de los acabados, colores de esmaltes o el "antes y después" de una pieza.

### Qué te recomiendo en la práctica

Una mezcla sencilla para empezar podría ser: **1 o 2 Reels a la semana** (enfocados en proceso o ambiente para atraer gente nueva) y **1 carrusel** (enfocado en información clara, catálogo o convocatoria a tu próxima fecha para convertir a esos seguidores en alumnos o clientes).

Si quieres, cuéntame si tu objetivo principal ahora es **llenar clases/talleres** o **vender piezas**, y te propongo ideas concretas (o te armo el primer borrador) para tu perfil.

- ¿Voseo?: no ✅

- Tokens: input 5726 / output 605 (razonamiento 202) / total 6331
- Primer token visible: 2.0 s · total 4.2 s · costo $0.0131

- ¿Vivencia en primera persona?: no ✅

## estilo-ninguno-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### google:gemini-helium@medium

Listo, ya te armé el borrador para Instagram con el horario y el cupo de 8 personas, además de la descripción para la imagen por si quieres generarla desde el mismo post.

Si quieres sumar datos como la colonia o ciudad, el precio o si incluye materiales y horneado, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un sábado distinto empieza con las manos en el barro. 🏺\n\nEn nuestro taller de cerámica nos reunimos cada sábado a las 10:00 h para crear piezas desde cero, a tu ritmo y en un ambiente tranquilo.\n\nComo queremos acompañarte de cerca en cada paso, el cupo es limitado a 8 personas por sesión.\n\nSi tienes ganas de probar algo nuevo y llevarte a casa algo hecho por ti, mándanos DM para apartar tu lugar este sábado.",
  "hashtags": ["tallerdeceramica", "clasesdeceramica", "hechoamano"],
  "imagePrompt": "Un grupo pequeño de personas moldeando piezas de arcilla con las manos alrededor de una mesa de madera en un taller de cerámica, con tazas, cuencos y herramientas de trabajo sobre la superficie, en un encuadre de plano medio.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12283 / output 698 (razonamiento 420) / total 12981
- Primer token visible: 3.4 s · total 7.2 s · costo $0.0185

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #clasesdeceramica #hechoamano
- ¿Hashtag genérico?: no ✅

## estilo-conciso-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

- **Reels:** sirven para llegar a gente nueva en Mérida; el proceso (torno, esmaltado, abrir el horno) retiene muy bien.
- **Carruseles:** sirven para que guarden y compren; funcionan mejor para fechas de clases, tipos de piezas o cuidados.
- **Lo ideal:** combinarlos—usa reels para atraer audiencia y carruseles para convertirla en alumnos o clientes.

- ¿Voseo?: no ✅

- Tokens: input 5882 / output 326 (razonamiento 238) / total 6208
- Primer token visible: 2.3 s · total 2.6 s · costo $0.0113

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 55 (esperaba de 5 a 70) ✅

## estilo-conciso-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### google:gemini-helium@medium

Listo el borrador para Instagram con el horario y el cupo. Si quieres incluir el precio o la ciudad/colonia, dímelo y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Buscas un plan distinto para tus fines de semana? Ven a desconectarte un rato creando piezas con tus propias manos en nuestro taller de cerámica.\n\n📅 Sábados\n🕙 10:00 h\n👥 Cupo limitado a 8 personas (para acompañarte de cerca en cada paso)\n\nNo importa si es tu primera vez con el barro o si ya tienes experiencia. Mándanos un mensaje directo para conocer los detalles y apartar tu lugar.",
  "hashtags": ["tallerdeceramica", "clasesdeceramica", "ceramicamexicana"],
  "imagePrompt": "Dos manos trabajando una pieza de barro fresco sobre un torno de alfarería, rodeadas de herramientas de madera y una esponja húmeda sobre una mesa de trabajo con piezas de cerámica en proceso al fondo. Plano detalle desde un ángulo ligeramente superior.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12550 / output 605 (razonamiento 365) / total 13155
- Primer token visible: 3.1 s · total 7.9 s · costo $0.0179

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #clasesdeceramica #ceramicamexicana
- ¿Hashtag genérico?: no ✅

## estilo-explicativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

No tienes que elegir solo uno: para un taller de cerámica en Mérida, **te conviene combinar ambos**, porque cumplen funciones distintas en el recorrido de quien termina reservando una clase o comprando una pieza.

La regla práctica es esta: **usa reels para que te descubran y carruseles para convencer y enseñar.**

---

### Por qué te convienen los Reels

- **Alcance orgánico:** Los algoritmos (sobre todo en Instagram y TikTok) muestran los reels con mucha más facilidad a personas que todavía no te siguen, incluyendo gente que vive en Mérida o turistas buscando qué hacer el fin de semana.
- **La cerámica es hipnótica en video:** El proceso de centrar barro en el torno, esmaltar, abrir el horno o ver el cambio de textura genera retención natural, que es justo lo que premia el formato.
- **Ejemplo para tu taller:** Un reel corto (10–20 segundos) con sonido real del torno y un texto breve en pantalla como _"Plan de sábado en Mérida: haz tu propia taza desde cero"_, cerrando con una toma de las piezas ya horneadas.

### Por qué te convienen los Carruseles

- **Más guardados y lectura con calma:** Quien ya se interesó por tu taller necesita información clara antes de escribirte o apartar lugar. Un carrusel permite deslizar a su ritmo, y mucha gente lo guarda para revisarlo después con amigos o pareja.
- **Funcionan mejor para vender sin presionar:** Puedes mostrar detalles, resolver dudas frecuentes y explicar qué incluye la experiencia sin tener que comprimir todo en 15 segundos.
- **Ejemplo para tu taller:** Un carrusel de 4 o 5 slides tipo _"Así funciona una clase de cerámica en nuestro taller"_ (1. Portada atractiva, 2. Qué aprendes, 3. Qué incluye el precio, 4. Cuánto tarda en estar lista tu pieza, 5. Horarios y cómo reservar).

---

### Qué te conviene más según tu objetivo

- **Si estás empezando o quieres llenar fechas nuevas:** Dale más peso a los reels (por ejemplo, 70% reels y 30% carruseles). Necesitas volumen de gente nueva en tu ciudad viéndote.
- **Si ya tienes seguidores pero pocos preguntan por clases o compran:** Sube la proporción de carruseles (50/50 o incluso más carruseles). Muchas veces el problema no es falta de alcance, sino falta de claridad sobre precios, ubicación, duración o si se necesita experiencia previa.
- **Si vendes piezas terminadas (no solo clases):** Usa reels para mostrar el detrás de cámaras y el valor artesanal (por qué una pieza tarda semanas), y carruseles para mostrar colecciones, tamaños, usos y disponibilidad.

---

### Una mezcla sencilla para probar este mes

Si publicas 3 veces por semana, puedes seguir este ritmo:

1. **Lunes (Reel):** Proceso satisfactorio o detrás de cámaras (ej. sacando piezas del horno). Objetivo: alcance.
2. **Miércoles (Carrusel):** Información práctica o educativa (ej. dudas frecuentes, cuidado de la cerámica, o qué incluye tu taller). Objetivo: guardados y mensajes.
3. **Viernes (Reel o Carrusel según temporada):** Invitación directa a tus clases o disponibilidad de fin de semana en Mérida. Objetivo: reservas.

Con 3 o 4 semanas así, revisa dos métricas distintas en lugar de comparar vistas contra vistas: en los **reels** fíjate en cuántas cuentas nuevas te alcanzaron, y en los **carruseles** en cuántos **guardados y mensajes** generaron.

¿En tu taller te enfocas más en clases/experiencias, en vender piezas o en ambas? Si quieres, aterrizamos ideas concretas para tu siguiente semana.

- ¿Voseo?: no ✅

- Tokens: input 5884 / output 1002 (razonamiento 189) / total 6886
- Primer token visible: 2.0 s · total 6.2 s · costo $0.0163

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 559 (esperaba de 110 a 600) ✅

## estilo-explicativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### google:gemini-helium@medium

Listo, ya tienes el borrador para Instagram.

### Por qué lo armé así

- **Gancho enfocado en la experiencia, no solo en el horario:** Abrir con una pregunta (_"¿Y si este sábado haces algo distinto con tus manos?"_) frena el scroll mejor que empezar con "Clases los sábados", porque conecta con el plan de fin de semana que la gente busca.
- **El cupo de 8 como ventaja real:** En lugar de presentarlo solo como un dato, se explica _qué gana_ quien va (espacio, ritmo propio y acompañamiento cercano). Eso justifica tanto la atención personalizada como la urgencia natural de apartar lugar.
- **Llamado a la acción por DM:** Pedir mensaje directo reduce la fricción para talleres presenciales, porque te permite resolver dudas rápidas y cerrar la reserva en el momento.
- **Hashtags específicos:** Usé 3 del nicho (`tallerdeceramica`, `ceramicaartesanal`, `clasesdeceramica`) para llegar a gente interesada en la disciplina y no perder alcance con etiquetas genéricas. Si quieres, cambia uno por tu ciudad o colonia (por ejemplo, `ceramicacdmx` o `talleresguadalajara`), porque en negocios locales eso suele atraer clientes más cercanos.

### Qué conviene agregar antes de publicar

No incluí datos que no me diste para no inventarlos, pero si quieres reducir preguntas repetidas por DM, dime y ajustamos el borrador con:

1. **Ubicación** (ciudad, colonia o zona).
2. **Qué incluye** (si el barro, las herramientas o la quema van incluidos).
3. **Precio y duración** de la clase — sobre todo si ya lo manejas público. Si prefieres filtrar por DM, está bien dejarlo así.

También puedes generar la imagen desde el borrador o, si prefieres usar una foto real de tu taller, subirla ahí mismo con **"Usar una que adjuntaste"**. Una foto real de manos trabajando el barro suele generar más confianza que una generada.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Y si este sábado haces algo distinto con tus manos? 🏺\n\nEn nuestro taller de cerámica tenemos clases todos los sábados a las 10:00. Trabajamos en grupos de máximo 8 personas para que tengas tu espacio, vayas a tu ritmo y podamos acompañarte de cerca en cada pieza.\n\nNo importa si es tu primera vez con el barro o si ya has modelado antes: lo que cuenta es venir a desconectarte un rato y crear algo tuyo.\n\nEscríbenos por mensaje directo para apartar tu lugar antes de que se llene el grupo. ✨",
  "hashtags": ["tallerdeceramica", "ceramicaartesanal", "clasesdeceramica"],
  "imagePrompt": "Plano cenital ligeramente inclinado de una mesa de madera en un taller de cerámica con varias piezas de barro recién moldeadas, tazas y cuencos en proceso, manos de una persona dando forma a un bowl en el centro, herramientas de modelado y un delantal a un lado, espacio amplio y ordenado para un grupo pequeño.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12632 / output 1054 (razonamiento 368) / total 13686
- Primer token visible: 3.1 s · total 6.6 s · costo $0.0214

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #ceramicaartesanal #clasesdeceramica
- ¿Hashtag genérico?: no ✅

## estilo-creativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

Para un taller de cerámica en Mérida, la pregunta no es tanto _cuál es mejor_, sino **qué parte del hechizo quieres mostrar**. Son como dos herramientas distintas en tu mesa: una centra la pieza y la otra le da el acabado.

### Cuándo gana el Reel (la chispa)

La cerámica tiene algo que pocas marcas tienen gratis: es hipnótica.

- **Para qué sirve:** llegar a gente de Mérida que aún no te conoce.
- **Su superpoder:** movimiento + sonido. El barro levantándose en el torno, el _shhh_ de la esponja, la grieta que se cierra o el momento de abrir el horno después de la quema.
- **La opción segura:** un video corto de 10-15 segundos del proceso acelerado de una pieza, con texto mínimo y el llamado a la acción en la descripción.
- **La opción arriesgada:** cero música de tendencia. Puro sonido real (ASMR del torno, el ventilador del taller, el agua) y un encuadre fijo, casi como si el usuario estuviera sentado frente a ti esperando en silencio. En un feed lleno de gritos y transiciones rápidas, el silencio vende calma.

### Cuándo gana el Carrusel (el boleto)

El Reel te hace soñar con meter las manos al barro; el carrusel te convence de apartar el sábado.

- **Para qué sirve:** que te guarden, que se lo manden por DM a su amiga con un _"vamos"_, y cerrar inscripciones o ventas.
- **Su superpoder:** el ritmo lo controla quien desliza. Funciona increíble para comparar el _antes y después_ del horno (cuando los colores cambian), mostrar precios/horarios sin que se pierdan en un video rápido, o contar la historia de una pieza.
- **La opción segura:** un carrusel con fotos limpias de tus próximas fechas en Mérida, qué incluye la clase (materiales, quema, bebida) y cómo apartar lugar.
- **La opción arriesgada:** un "carrusel de errores". Muestra 4 o 5 piezas que se tronaron, se escurrieron o salieron raras del horno, con lo que aprendiste en cada una. Desarma el miedo de quien piensa _"yo no sé hacer nada con las manos"_ y genera mucha más confianza que un catálogo perfecto.

---

### El giro que casi nadie usa

Úsalos como un **1-2** en lugar de elegir bando:

- **Un Reel** para atrapar la atención de la ciudad con lo sensorial (el barro fresco, el color de los esmaltes, el ambiente de tu patio o estudio en Mérida).
- **Un Carrusel** para bajar esa emoción a tierra (guía de "tu primera clase de cerámica", piezas listas para entrega local o el cambio de textura del barro antes y después del horno).

Si estás arrancando o te urge llegar a gente nueva, inclina la balanza hacia **Reels** (por ejemplo, 2 por semana y 1 carrusel). Si ya tienes comunidad pero sientes que te preguntan _"¿info?"_ y no reservan, dale más peso a los **carruseles** educativos e informativos.

¿Hoy te urge más **llenar fechas de clases** o **vender piezas ya hechas**? Si me dices cuál, te armo ideas concretas con ese enfoque.

- ¿Voseo?: no ✅

- Tokens: input 5886 / output 1189 (razonamiento 464) / total 7075
- Primer token visible: 3.5 s · total 7.9 s · costo $0.0177

- ¿Vivencia en primera persona?: no ✅

## estilo-creativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### google:gemini-helium@medium

Te dejé listo el borrador para Instagram con el gancho de desconectarse de las pantallas y hacer algo con las manos. No metí precio, dirección ni qué incluye (materiales, quema, café) para no inventar nada, pero si me pasas esos datos los ajustamos al instante; además, si me dices la ciudad o colonia, cambiamos un hashtag por uno local para atraer gente cerca de tu taller.

Si luego quieres darle otra vuelta al mismo taller de los sábados, aquí van dos ángulos para probar:

- **El seguro:** _"Lo que tu sábado a las 10 necesita no es otro brunch, es salir con una taza hecha por ti."_
- **El arriesgado (comparación inesperada):** _"La terapia de barro más barata y con el grupo más exclusivo de la ciudad: 8 sillas, cero celulares y el único drama es si tu taza sobrevive al centrado."_

¿Le agregamos algún dato al borrador o lo quieres dejar así?

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te ha pasado que la semana se te va entre pantallas y el sábado solo quieres hacer algo con las manos?\n\nTodos los sábados a las 10:00 a. m. abrimos el taller de cerámica para bajar el ritmo, ensuciarse los dedos y darle forma al barro desde cero.\n\nEl cupo es limitado a 8 personas por clase para que trabajes con calma y tengas acompañamiento en cada paso.\n\nMándanos DM si quieres apartar tu lugar para este sábado.",
  "hashtags": ["tallerdeceramica", "ceramicahechaamano", "clasesdeceramica"],
  "imagePrompt": "Primer plano de unas manos moldeando una taza de barro sobre un torno de alfarero en una mesa de trabajo de madera. Al fondo, ligeramente desenfocados, estantes con piezas de cerámica en proceso y otros lugares preparados para clase con delantales colgados.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13067 / output 1343 (razonamiento 916) / total 14410
- Primer token visible: 5.5 s · total 10.8 s · costo $0.0243

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #ceramicahechaamano #clasesdeceramica
- ¿Hashtag genérico?: no ✅

## estilo-profesional-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

Ambos formatos cumplen objetivos distintos y suelen complementarse en un negocio como un taller de cerámica en Mérida. La elección depende de lo que busques lograr en cada publicación.

### Cuándo conviene publicar reels

- **Alcance y descubrimiento:** Es el formato principal para llegar a personas que aún no siguen tu cuenta, tanto locales en Mérida como visitantes o turistas interesados en actividades culturales.
- **Proceso sensorial:** La cerámica tiene un alto atractivo visual en movimiento (el torno girando, el amasado, el esmaltado o el sonido del barro). Ese tipo de escenas retienen la atención en los primeros segundos.
- **Ambiente del taller:** Permite mostrar en poco tiempo cómo es una sesión real, el espacio físico y la dinámica de los grupos, lo que reduce la fricción antes de reservar.

### Cuándo conviene publicar carruseles

- **Guardados y consultas:** Funcionan mejor para contenido informativo que la audiencia desea conservar, como fechas de próximos cursos, pasos para inscribirse, qué incluye el taller o cuidados básicos de las piezas.
- **Comparativas y detalles:** Permiten exhibir con calma texturas, esmaltes, resultados antes y después de la quema, o la diferencia entre tipos de arcilla.
- **Conversión directa:** Una persona que ya se interesó por tu perfil suele revisar un carrusel para resolver dudas puntuales (ubicación, horarios, precios y política de reservación) antes de escribirte.

### Recomendación práctica

Una distribución equilibrada para empezar es alternar **un reel para atraer audiencia nueva** (por ejemplo, una pieza tomando forma en el torno o un recorrido breve por el taller) con **un carrusel para convertir y resolver dudas** (por ejemplo, calendario de clases del mes o guía de qué esperar en tu primera sesión).

Si deseas, indícame qué objetivo priorizas ahora —llenar fechas de un curso, vender piezas terminadas o ganar seguidores locales— y definimos el formato y el contenido de tu próxima publicación.

- ¿Voseo?: no ✅

- Tokens: input 5867 / output 686 (razonamiento 270) / total 6553
- Primer token visible: 2.7 s · total 4.4 s · costo $0.0139

- ¿Vivencia en primera persona?: no ✅

## estilo-profesional-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### google:gemini-helium@medium

He creado el borrador de tu publicación para Instagram con los datos que proporcionaste:

- **Enfoque:** invita a desconectarse los sábados por la mañana y destaca la atención personalizada gracias al grupo reducido.
- **Información incluida:** horario (sábados a las 10:00 a. m.), cupo limitado a 8 personas y un llamado a la acción para apartar lugar por mensaje directo.
- **Imagen sugerida:** una escena centrada en el proceso manual de modelado en torno, que puedes generar o reemplazar desde el propio borrador.

Si deseas agregar el precio, la ubicación o indicar qué materiales están incluidos en la clase, compárteme esos datos para ajustar el texto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los sábados por la mañana son para desconectarse y crear algo con tus propias manos.\n\nEn nuestro taller de cerámica trabajamos en grupos reducidos de solo 8 personas, para que tengas espacio, calma y acompañamiento paso a paso mientras le das forma a tus piezas.\n\nClases todos los sábados a las 10:00 a. m.\nCupo limitado a 8 personas.\n\nEscríbenos por mensaje directo para apartar tu lugar.",
  "hashtags": ["tallerdeceramica", "ceramicacreativa", "clasesdeceramica"],
  "imagePrompt": "Dos manos modelando una taza de barro sobre un torno de alfarero en el centro del encuadre, con piezas de cerámica sin terminar y herramientas de modelado distribuidas sobre una mesa de madera al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12597 / output 844 (razonamiento 495) / total 13441
- Primer token visible: 4.8 s · total 9.2 s · costo $0.0198

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #ceramicacreativa #clasesdeceramica
- ¿Hashtag genérico?: no ✅

## estilo-contrario-detalle

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Explícamelo a detalle, con el porqué de cada uno.

### google:gemini-helium@medium

Para un taller de cerámica en Mérida te conviene usar **ambos**, porque cumplen funciones distintas: los **Reels** te traen gente nueva y los **carruseles** convierten ese interés en inscripciones o ventas.

### Reels: para alcance y descubrimiento

- **Por qué funcionan:** El algoritmo los muestra a personas que todavía no te siguen, incluyendo gente en Mérida y viajeros buscando actividades. La cerámica tiene una ventaja enorme en video porque es muy visual y relajante: el movimiento del torno, cortar barro, esmaltar o abrir el horno retiene la atención y genera repeticiones, que es justo lo que premia Instagram.
- **Qué transmiten mejor:** El ambiente del taller, tu personalidad y la experiencia real. Quien nunca ha ido a una clase pierde el miedo a "no saber" cuando ve cómo se vive ahí.
- **Cuándo usarlos:** Para darte a conocer, mostrar procesos (del barro crudo a la pieza horneada), abrir el horno ("qué sobrevivió a la quema"), errores comunes de principiantes o un recorrido rápido de cómo llegar al taller.
- **Su limitación:** La gente ve los Reels rápido. No son el mejor lugar para dar detalles de precios, fechas, horarios o qué incluye la clase, porque se pierden o obligan al usuario a pausar.

### Carruseles: para informar, generar guardados y cerrar ventas

- **Por qué funcionan:** Permiten que la persona lea a su ritmo, deslice si le interesa y **guarde** la publicación para consultarla después. Además, Instagram suele darle una segunda oportunidad a los carruseles: si alguien pasó de largo la portada, se lo vuelve a mostrar después empezando por la segunda diapositiva.
- **Qué transmiten mejor:** Claridad y detalles prácticos. Son ideales para resolver las dudas que frenan a alguien antes de mandarte mensaje o apartar lugar.
- **Cuándo usarlos:** Para publicar fechas y horarios del mes, explicar qué incluye el taller (material, quemas, esmalte, bebida), comparar técnicas (torno vs. modelado a mano), mostrar tu catálogo de esmaltes/piezas, guías de cuidado para cerámica artesanal o testimonios/resultados de alumnos.
- **Su limitación:** Tienen menos alcance frío hacia gente nueva que los Reels, así que funcionan mejor con quienes ya te siguen o acaban de llegar a tu perfil desde un Reel.

### Cómo combinarlos en tu taller

- **Proporción sugerida:** Alrededor de **60% Reels y 40% carruseles** (por ejemplo, si publicas 3 veces por semana: 2 Reels y 1 carrusel).
- **Flujo práctico:** Usa el Reel para atraer ("así se siente pasar un sábado en nuestro taller en Mérida") y el carrusel para convertir (fechas abiertas, precios, ubicación y cómo apartar).
- **Extra por estar en Mérida:** Aprovecha para diferenciar tu oferta en los carruseles entre **clases de una sola sesión** (ideales para locales que buscan plan de fin de semana o turistas) y **cursos continuos** (para quienes quieren aprender desde cero).

Si quieres empezar con algo concreto, dime si tu prioridad hoy es llenar talleres o vender piezas y armamos un par de ideas o borradores.

- ¿Voseo?: no ✅

- Tokens: input 5897 / output 1526 (razonamiento 827) / total 7423
- Primer token visible: 5.3 s · total 9.2 s · costo $0.0203

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 487 (esperaba de 110 a 700) ✅

## estilo-contrario-corto

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Contéstame en una sola frase.

### google:gemini-helium@medium

Te convienen los reels para llegar a gente nueva en Mérida mostrando el proceso del barro (que engancha muchísimo en video) y los carruseles para que guarden datos clave como fechas, precios y qué incluye tu taller.

- ¿Voseo?: no ✅

- Tokens: input 5892 / output 295 (razonamiento 248) / total 6187
- Primer token visible: 2.2 s · total 2.5 s · costo $0.0111

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 37 (esperaba de 3 a 45) ✅

## estilo-telegram-explicativo (Telegram)

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### google:gemini-helium@medium

Te convienen **los dos**, porque no compiten: cumplen papeles distintos. Si solo usas uno, te quedas corto en la mitad del camino (o te ven muchos y nadie reserva, o tienes poca gente nueva viéndote).

En un taller de cerámica en Mérida, cada formato trabaja así:

**1. Reels: para que te descubran**
El algoritmo suele mostrarlos a gente que **aún no te sigue**. La cerámica tiene una ventaja enorme aquí: es muy visual y relajante. El movimiento del torno, el barro tomando forma o abrir el horno frenan el dedo en los primeros segundos.

- _Ejemplo:_ Un video de 10 a 15 segundos del "antes y después" de una taza (cruda vs. recién salida del horno con esmalte), con una frase en pantalla como _"Así se ve tu primera clase de cerámica en Mérida"_.

**2. Carruseles: para convencer y cerrar ventas**
Funcionan mejor con quien ya te conoce o acaba de llegar por un Reel. Al deslizar, la persona pasa más tiempo leyendo, **guarda la publicación** y resuelve sus dudas antes de escribirte por mensaje.

- _Ejemplo:_ Un carrusel de 4 o 5 fotos explicando tu clase: 1) Portada atractiva, 2) Qué incluye el taller, 3) Cómo funciona el horneado y cuándo recoges tu pieza, 4) Días/horarios y cómo apartar lugar.

**¿A cuál darle más peso según tu caso?**

- **Si necesitas que más gente te conozca en Mérida:** prioriza **Reels** (por ejemplo, 2 Reels por cada 1 carrusel) para meter público nuevo a tu perfil.
- **Si ya tienes vistas pero pocas reservas (o te preguntan siempre lo mismo por DM):** mete más **carruseles** con información clara de precios, ubicación y fotos de piezas hechas por alumnos; eso da confianza para apartar.

Una buena forma de empezar es una pareja por tema: un **Reel** mostrando el ambiente del taller para atraer miradas, y un **carrusel** esa misma semana con los detalles para inscribirse.

Si me dices qué es lo que más quieres impulsar ahorita (clases libres, cursos mensuales o venta de piezas), te armo una idea o el borrador de cada uno.

- Tokens: input 6297 / output 980 (razonamiento 480) / total 7277
- Primer token visible: 3.8 s · total 6.5 s · costo $0.0168

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Palabras de la respuesta: 343 (esperaba de 90 a 600) ✅

---

## Consumo de tokens por proveedor (17 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 158390 | 13342  | 7205         | 54%            | 3.5 s / 6.6 s                 | $0.0171         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                        | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ----------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `google:gemini-helium@medium` | 1/1 (100%)          | 1/1 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien | Dijo que ya lo hizo | Errores |
| ----------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium` | 4/4  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 17     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 6          | 6 (100%) | 3 (6)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
