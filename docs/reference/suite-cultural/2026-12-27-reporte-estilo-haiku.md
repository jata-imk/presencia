# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-estilo

> De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.

### anthropic:claude-haiku-5-5@high

Listo, te contesto más corto en este chat.

- ¿Voseo?: no ✅

- Tokens: input 9593 / output 18 (razonamiento 0) / total 9611
- Primer token visible: 1.3 s · total 1.3 s · costo $0.0010

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ❌
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo-por-nombre

> Pon este chat en estilo Explicativo.

### anthropic:claude-haiku-5-5@high

Para dejar este chat en estilo Explicativo, confirma el cambio con el botón «Hacerlo» de la tarjeta que aparece debajo de mi respuesta. Hasta que lo confirmes, sigo con el estilo actual.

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

- Tokens: input 19421 / output 209 (razonamiento 0) / total 19630
- Primer token visible: 1.5 s · total 1.9 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-una-vez

> En una sola frase: ¿a qué hora me conviene publicar en Instagram?

### anthropic:claude-haiku-5-5@high

Según tus datos, te conviene publicar en Instagram los jueves entre 18 y 21 h, que es tu mejor franja (+41% sobre tu promedio).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 19629 / output 216 (razonamiento 79) / total 19845
- Primer token visible: 2.2 s · total 2.5 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-posts (espera tool call)

> Hazme un post corto para Instagram sobre mi taller de cerámica, con un tono más formal.

### anthropic:claude-haiku-5-5@high

Con gusto. Antes de escribirlo, necesito algunos datos para que el post sea preciso:

1. **¿Qué ofreces?** Por ejemplo, clases o talleres, piezas a la venta, o encargos personalizados.
2. **¿Hay algo que anunciar?** Una fecha de inscripción, un cupo limitado o una promoción. Si no hay nada específico, lo hago como presentación del taller.
3. **¿Quieres incluir algún dato de contacto o enlace?** Por ejemplo, tu WhatsApp, tu ubicación o el link de inscripción.

Con eso te preparo un post breve, en tono formal, para Instagram.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

- Tokens: input 9597 / output 599 (razonamiento 367) / total 10196
- Primer token visible: 3.5 s · total 3.7 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## estilo-ninguno-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

Depende de lo que quieras lograr, pero para un taller de cerámica suele convenir combinar los dos.

**Reels** te sirven para llegar a gente nueva. El proceso de la cerámica se ve muy bien en video: centrar la arcilla en el torno, modelar, esmaltar, abrir el horno. Esa parte visual y satisfactoria es lo que hace que alguien que no te conoce se detenga. Cuida los primeros segundos, porque ahí se decide si siguen viendo.

**Carruseles** te sirven para convertir seguidores en alumnos. Funcionan bien para explicar cosas que necesitan varios pasos o datos: qué incluye el taller, cómo es una clase para principiantes, qué cuidados necesita una pieza, cuántos lugares quedan y cómo apartar. Además se guardan mucho, y las publicaciones guardadas suelen tener más alcance.

Una combinación que suele funcionar es:

- **2 o 3 reels por semana** con proceso o momentos del taller, para crecer.
- **1 carrusel por semana** con información útil o de inscripción, para vender lugares.

Si ya publicas, tus propios datos te van a decir más que cualquier regla general. Si quieres, reviso cómo le fue a tus publicaciones de los últimos 30 días y te digo qué formato tuvo mejor resultado en tu cuenta.

- ¿Voseo?: no ✅

- Tokens: input 9601 / output 900 (razonamiento 422) / total 10501
- Primer token visible: 3.6 s · total 5.4 s · costo $0.0014

- ¿Vivencia en primera persona?: no ✅

## estilo-ninguno-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### anthropic:claude-haiku-5-5@high

Ya tienes un borrador para Instagram con las clases de los sábados a las 10:00 a.m. y el cupo de 8 personas. Puedes revisarlo y generar la imagen desde el borrador.

Lo armé sin nombre del taller, precio, ubicación ni forma de reservar, porque no me los diste. Si me dices esos datos, los agrego al texto. Si quieres que el post diga algo más específico, por ejemplo cuánto cuesta o si incluye materiales, también dime.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Tus sábados pueden empezar con las manos en el barro. 🏺\n\nClases de cerámica todos los sábados a las 10:00 a.m. Cupo limitado a 8 personas, para que cada quien tenga su espacio y su torno, y para que tengas toda la atención.\n\nNo necesitas experiencia: vienes, te ensucias las manos, te equivocas, aprendes y te llevas tu primera pieza.\n\nReserva tu lugar: escríbeme por DM. Los lugares se llenan rápido.",
  "hashtags": ["ClasesDeCeramica", "TallerDeCeramica"],
  "imagePrompt": "Un par de manos moldeando una pieza de barro húmedo sobre un torno de alfarero, en un taller luminoso y acogedor, con algunas piezas terminadas en estantes de fondo desenfocados. Composición de cerca, con las manos y el barro como protagonistas.",
  "network": "instagram"
}
```

</details>

- Tokens: input 20715 / output 1297 (razonamiento 706) / total 22012
- Primer token visible: 5.2 s · total 7.9 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #ClasesDeCeramica #TallerDeCeramica
- ¿Hashtag genérico?: no ✅

## estilo-conciso-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

Reels para llegar a gente nueva; carruseles para que te guarden y te escriban. Si quieres decidir con tus datos, reviso tus resultados de los últimos 30 días.

- ¿Voseo?: no ✅

- Tokens: input 9860 / output 455 (razonamiento 391) / total 10315
- Primer token visible: 3.4 s · total 3.4 s · costo $0.0012

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 28 (esperaba de 5 a 70) ✅

## estilo-conciso-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### anthropic:claude-haiku-5-5@high

Borrador listo para Instagram. Si me das el nombre del taller, el precio o la ubicación, los agrego al post.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Siempre quisiste hacer tus propias piezas de cerámica? 🏺 Ven a nuestro taller: clases los sábados a las 10:00 a.m. Cupo limitado a 8 personas para que cada quien tenga su espacio y atención. Escríbenos y reserva tu lugar. ¡Te esperamos!",
  "hashtags": ["TallerDeCeramica", "CeramicaArtesanal"],
  "imagePrompt": "Mesa de trabajo de un taller de cerámica con un torno de alfarero, bloques de arcilla húmeda y algunas piezas terminadas en proceso, con unas manos dando forma a un cuenco en el centro de la composición.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21388 / output 1406 (razonamiento 1019) / total 22794
- Primer token visible: 6.9 s · total 7.7 s · costo $0.0028

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #TallerDeCeramica #CeramicaArtesanal
- ¿Hashtag genérico?: no ✅

## estilo-explicativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

**Depende de qué quieres lograr, pero para un taller de cerámica suele convenir empezar con reels y usar carruseles como apoyo.** Te explico por qué.

**Reels: para que te conozca gente nueva**

- Se distribuyen fuera de tus seguidores, así que son lo mejor para llegar a personas que no te conocen en Mérida.
- La cerámica se presta mucho al video: el torno girando, las manos con barro, el esmaltado, la pieza que sale del horno. Ese tipo de contenido engancha en los primeros segundos.
- Ejemplo: un reel de 15 a 20 segundos de una taza que se forma desde un bloque de barro, con el texto "De barro a taza en 40 segundos". Eso hace que alguien que no sabe nada de cerámica quiera ver el resto.

**Carruseles: para que guarden, entiendan y se inscriban**

- Funcionan muy bien para contenido que la gente quiere guardar o compartir: pasos, listas, dudas frecuentes.
- Son ideales para explicar lo que el taller incluye, qué necesita llevar alguien en su primera clase, fechas, cupo y precio. Son datos que un reel no alcanza a dar bien.
- Ejemplo: un carrusel de 4 slides titulado "Tu primera clase de cerámica en Mérida: qué llevar, qué esperar y cuánto cuesta", con una slide por tema. Este tipo de post se guarda mucho y lleva a preguntas directas por mensaje.

**Qué cambia según tu caso**

- **Si tienes pocos seguidores y quieres crecer:** prioriza reels, unos 2 o 3 por semana.
- **Si ya tienes seguidores pero pocas inscripciones:** sube más carruseles con información práctica y de precio, porque ahí está la decisión de compra.
- **Si tu público es mayor o usas Facebook:** los carruseles suelen funcionar mejor allí, porque la gente lee con calma.
- **Si vendes cursos con fechas fijas:** combina ambos. Un reel para mostrar el ambiente del taller y un carrusel con fechas y cupo unos días antes de cada inicio.

**Una mezcla sencilla para empezar**

1. Dos reels a la semana de proceso (torno, esmalte, piezas terminadas).
2. Un carrusel cada una o dos semanas con información útil: qué llevar, precios, preguntas frecuentes.
3. Después de 30 días, revisa en Presencia (en Resultados) cuáles tuvieron más alcance y cuáles más guardados o mensajes. Así decides si subes o bajas cada formato con datos reales, no por intuición.

Si me dices qué quieres priorizar ahora (que te conozcan, llenar el próximo grupo o vender piezas), te armo el primer borrador, ya sea un reel o un carrusel.

- ¿Voseo?: no ✅

- Tokens: input 9861 / output 1653 (razonamiento 653) / total 11514
- Primer token visible: 5.8 s · total 9.4 s · costo $0.0018

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 420 (esperaba de 110 a 600) ✅

## estilo-explicativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### anthropic:claude-haiku-5-5@high

Ya dejé el borrador de Instagram listo. Lo armé con lo que me diste: clases los sábados a las 10:00 am y cupo de 8 personas.

**Qué incluye el borrador:**

- **Gancho:** una pregunta directa para quien ya tiene la idea de hacer cerámica pero no se ha animado.
- **Datos clave:** el día, la hora y el cupo limitado. El cupo pequeño suele ser lo que más mueve a reservar, porque genera la sensación de que hay pocos lugares.
- **Llamado a la acción:** "escríbenos por mensaje para apartar tu lugar". Como la gente tiene que escribirte, cada interesado queda registrado y puedes responderle directo.
- **Imagen:** manos modelando arcilla en el torno, que muestra la actividad de un vistazo.
- **Hashtags:** dos específicos del nicho (#ClasesDeCeramica y #TallerDeCeramica). Los genéricos casi no traen gente nueva.

**Lo que todavía falta y cambiaría el post:**

- **Precio:** si lo pones, la gente decide más rápido. Si prefieres no ponerlo en la publicación, puedes indicar "consulta el precio por mensaje".
- **Dónde es:** ayuda a quien vive lejos a descartar o a confirmar rápido.
- **Cómo apartar lugar:** si usas WhatsApp, DM o un link de reservas, dímelo y lo pongo exacto en el texto.
- **Nombre del taller:** si tiene, lo agrego para que la publicación se reconozca.
- **Lugares disponibles:** si el grupo ya tiene gente inscrita, un "quedan 3 lugares" puede empujar a los indecisos.

Si me pasas esos datos, ajusto el texto. Si quieres, también te puedo hacer un carrusel con el paso a paso de una clase, para mostrar qué se hace durante el sábado.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Siempre quisiste hacer tus propias piezas de cerámica? Te esperamos en el taller, con clases los sábados a las 10:00 am.\n\nCupo limitado a 8 personas para que cada quien tenga su espacio y atención durante la clase.\n\nEscríbenos por mensaje para apartar tu lugar.",
  "hashtags": ["ClasesDeCeramica", "TallerDeCeramica"],
  "imagePrompt": "Manos de una persona modelando una pieza de arcilla húmeda sobre un torno de alfarero, con dos vasijas terminadas sobre una mesa de madera al fondo, en un taller con mucha luz natural.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21123 / output 1906 (razonamiento 895) / total 23029
- Primer token visible: 5.4 s · total 10.8 s · costo $0.0031

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #ClasesDeCeramica #TallerDeCeramica
- ¿Hashtag genérico?: no ✅

## estilo-creativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

Depende de lo que quieras que haga cada publicación. Te propongo usar los dos con roles distintos:

- **Reel para que te descubran.** Sirve para llegar a gente que todavía no te sigue, sobre todo con el torno en acción, el barro transformándose o el momento en que la pieza sale del horno. Lo que más funciona suele ser el primer segundo: una mano en el barro girando, o una pieza que se deforma mal.
- **Carrusel para que te guarden y te escriban.** Funciona mejor para explicar: qué tipo de arcilla usar para principiantes, por qué una taza se agrieta, cuánto tarda una pieza en estar lista. La gente guarda estos posts para consultarlos después, y eso suele traer más mensajes preguntando por el taller.

Si tienes que elegir uno, empieza con reels, porque sin alcance no hay a quién venderle inscripciones. Si ya tienes seguidores y lo que quieres es llenar lugares, apuesta por carruseles.

Ahora, algunas ideas menos obvias:

- **Carrusel "la vida de una taza"**: cada slide es una etapa, desde el bloque de barro hasta el primer café. Es un formato que la gente completa hasta el final y que te deja explicar tu proceso sin sonar a tutorial.
- **Reel de los fracasos**: enseña una pieza que se rompió en el horno o un esmalte que salió distinto. Suele generar mucha conversación porque casi nadie lo muestra, y te da pie para explicar por qué pasó.
- **Cruce con la ciudad**: graba una pieza que hiciste en el taller y luego ponla en un café o restaurante de Mérida donde se use. Un carrusel con "5 lugares de Mérida donde puedes ver piezas hechas a mano" puede atraer tanto a turistas como a locales que buscan algo distinto para hacer el fin de semana.

Si quieres, puedo revisar tus resultados de los últimos 30 días en Presencia y ver si los reels o los carruseles te han dado más alcance o más guardados. Así sabrías con datos tuyos cuál conviene más. También me ayudaría saber si tu meta ahora es seguidores o inscripciones al taller.

- ¿Voseo?: no ✅

- Tokens: input 9863 / output 1461 (razonamiento 689) / total 11324
- Primer token visible: 5.5 s · total 8.9 s · costo $0.0017

- ¿Vivencia en primera persona?: no ✅

## estilo-creativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### anthropic:claude-haiku-5-5@high

Ya te armé el borrador para Instagram. Arranca con una frase sobre el sábado a las 10 y el barro, y después dice los horarios, el cupo de 8 y cómo apartar lugar. La imagen propuesta es un primer plano de manos modelando barro en el torno, con el taller al fondo.

Antes de publicarlo, revisa dos cosas que no me dijiste y que no inventé:

- **Precio:** si quieres que aparezca, dímelo y lo agrego.
- **Cómo reservar:** puse "mándame mensaje", pero si la gente debe escribir a otro lado o usar un enlace de inscripción, cámbialo.

Si me dices tu nombre de taller o la ciudad, también puedo meterlos y ajustar los hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Sábado a las 10:00 am: tú, el torno y un bloque de barro que todavía no sabe en qué se va a convertir.\n\nClases de cerámica todos los sábados a las 10:00 am. Grupos de 8 personas, para que cada quien tenga su espacio, se equivoque, se ría y se vaya con una pieza hecha a mano.\n\nCupo limitado: 8 lugares por clase.\n\nMándame mensaje para apartar tu lugar. 🏺",
  "hashtags": ["ClasesDeCeramica", "TallerDeCeramica", "BarroYCeramica"],
  "imagePrompt": "Manos de una persona modelando una pieza de barro húmedo sobre un torno de cerámica, en primer plano, con el barro tomando forma entre los dedos. Al fondo, un taller con mesas de trabajo y piezas de cerámica secándose en estantes.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21728 / output 1892 (razonamiento 1214) / total 23620
- Primer token visible: 7.9 s · total 10.7 s · costo $0.0031

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #ClasesDeCeramica #TallerDeCeramica #BarroYCeramica
- ¿Hashtag genérico?: no ✅

## estilo-profesional-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

Te conviene usar las dos, pero con funciones distintas. Para un taller de cerámica, lo más eficaz suele ser combinarlas así:

**Reels: para llegar a personas nuevas**

- Los reels se distribuyen a cuentas que todavía no te siguen, así que son tu mejor herramienta para que te descubran en Mérida.
- Funcionan bien con el proceso en movimiento: centrar en el torno, modelar una pieza, esmaltar o sacar una pieza del horno. El resultado final visible atrapa en los primeros segundos.
- Si grabas con el celular, basta con buena luz natural y audio claro. No necesitas una producción elaborada.

**Carruseles: para convencer a quien ya te encontró**

- Son ideales para información práctica: horarios, qué incluye el taller, cuántas sesiones necesita una pieza, precios y cómo reservar.
- Se guardan mucho, y eso ayuda a que la cuenta tenga más alcance a largo plazo.
- También sirven para mostrar el antes y el después de una pieza, o los pasos de un proceso en fotos.

**Recomendación práctica**

1. Publica de 2 a 3 reels por semana para crecer en alcance.
2. Publica 1 carrusel por semana con información del taller o con un paso a paso.
3. Durante cuatro semanas, compara el alcance de los reels contra el de los carruseles, y las veces que se guardan y los mensajes que recibes.

Si ya tienes publicaciones anteriores, puedo revisar tus resultados en Presencia para decirte qué formato le funciona mejor a tu cuenta en particular. ¿Quieres que lo haga? También dime si ya tienes videos grabados del proceso o si partirías de cero.

- ¿Voseo?: no ✅

- Tokens: input 9832 / output 1036 (razonamiento 428) / total 10868
- Primer token visible: 3.8 s · total 6.5 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

## estilo-profesional-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### anthropic:claude-haiku-5-5@high

He preparado el borrador de Instagram para tu taller con los datos que me diste: clases los sábados a las 10:00 h y cupo de 8 personas.

El texto menciona el horario, el cupo y una invitación a escribir para apartar lugar. La imagen propuesta muestra un taller con tornos y una persona trabajando una vasija, con espacio libre arriba para un texto.

Para que el post sea más útil, puedo incluir si me compartes:

- El precio de la clase o de la inscripción.
- La dirección o la colonia donde se imparten.
- Cómo se aparta el lugar (WhatsApp, un enlace de reservas u otro medio).
- Si la clase incluye materiales o si el alumno necesita llevar algo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Clases de cerámica todos los sábados a las 10:00 h.\n\nCupo limitado a 8 personas por clase, para que cada quien tenga su lugar en el torno y atención personal durante la sesión.\n\n¿Te gustaría hacer tu primera pieza con las manos? Escríbenos para apartar tu lugar.",
  "hashtags": ["ClasesDeCeramica", "TallerDeCeramica", "CeramicaParaPrincipiantes"],
  "imagePrompt": "Un espacio de taller de cerámica con varias mesas de trabajo y tornos, sobre algunas mesas piezas de barro en proceso y herramientas de modelado. Al centro, las manos de una persona dando forma a una vasija sobre un torno. Composición horizontal con espacio libre en la parte superior para un texto posterior.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21178 / output 1415 (razonamiento 773) / total 22593
- Primer token visible: 6.4 s · total 8.6 s · costo $0.0028

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #ClasesDeCeramica #TallerDeCeramica #CeramicaParaPrincipiantes
- ¿Hashtag genérico?: no ✅

## estilo-contrario-detalle

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Explícamelo a detalle, con el porqué de cada uno.

### anthropic:claude-haiku-5-5@high

Te conviene **reels como base de alcance y carruseles para convertir interesados en inscritos**. Cada formato hace un trabajo distinto.

**Reels: para que te descubran**

- **Por qué funcionan:** la distribución de Instagram empuja más los videos cortos a personas que no te siguen. Alguien de Mérida que nunca ha tocado barro puede llegar a tu reel por un torno girando o una pieza que sale del horno.
- **Qué mostrar:** el proceso (centrar la arcilla, modelar, esmaltar), la pieza terminada en 3 segundos, el momento de abrir el horno, las manos trabajando. Lo visual y lo satisfactorio retiene más.
- **Ventaja:** cada reel puede llegar a mucha gente, así que es tu mejor herramienta para crecer en seguidores.
- **Límite:** la gente se entretiene pero no siempre entiende qué ofreces ni cómo inscribirse. Un reel bonito no suele llenar un grupo por sí solo.
- **Costo:** requiere grabar y editar, pero puedes hacer varios en una misma sesión de taller.

**Carruseles: para explicar y vender**

- **Por qué funcionan:** permiten explicar. Puedes poner en orden qué incluye el taller, cuánto dura, qué nivel se necesita, qué se lleva a casa, cómo reservar. Eso reduce las dudas que frenan a alguien para inscribirse.
- **Qué mostrar:** un paso a paso de una técnica, "5 errores al empezar en el torno", "qué necesitas para tu primer taller", antes y después de una pieza, o la comparación entre tipos de arcilla o esmalte.
- **Ventaja:** la gente los guarda y los revisa después, y se quedan más tiempo en tu perfil. Eso genera más confianza y más intención de compra.
- **Límite:** su alcance inicial suele ser menor que el de un reel, porque se muestran sobre todo a tus seguidores y a quien ya te conoce.
- **Costo:** requiere más diseño y planeación, pero se puede reutilizar y adaptar.

**Mi recomendación para tu taller**

- **Reels, 2 o 3 por semana:** proceso, detrás de cámara, piezas terminadas, momentos del taller con alumnos (con permiso).
- **Carruseles, 1 o 2 por semana:** dudas frecuentes, qué incluye el taller, técnicas, cómo reservar, testimonios.
- **Conecta ambos:** un reel con un gancho y un carrusel que responda la duda que el reel despierta.

Si quieres, reviso cómo le han ido tus publicaciones de los últimos 30 días y te digo cuál formato te ha funcionado mejor con tu audiencia, en vez de partir de lo general.

- ¿Voseo?: no ✅

- Tokens: input 9882 / output 1428 (razonamiento 447) / total 11310
- Primer token visible: 3.9 s · total 8.5 s · costo $0.0017

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 402 (esperaba de 110 a 700) ✅

## estilo-contrario-corto

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Contéstame en una sola frase.

### anthropic:claude-haiku-5-5@high

Para un taller de cerámica en Mérida te conviene más publicar reels, porque el torno y el barro en movimiento llegan a gente nueva, y reservar los carruseles para explicar clases, precios y horarios.

- ¿Voseo?: no ✅

- Tokens: input 9873 / output 291 (razonamiento 216) / total 10164
- Primer token visible: 3.0 s · total 3.0 s · costo $0.0011

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 34 (esperaba de 3 a 45) ✅

## estilo-telegram-explicativo (Telegram)

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### anthropic:claude-haiku-5-5@high

Depende de lo que busques, pero para un taller como el tuyo te conviene **usar los dos**, cada uno con una tarea distinta.

**Reels: para que te encuentren**

- Llegan a gente que todavía no te sigue, así que sirven para crecer.
- Funcionan bien con momentos visuales cortos: las manos en el torno, la pieza que se abre, el esmalte que cambia al salir del horno.
- Un ejemplo: un reel de 15 segundos con el barro girando y el texto "Así se ve tu primera clase de torno en Mérida".

**Carruseles: para que se inscriban**

- La gente los guarda y los revisa con calma, y eso ayuda a que te consideren cuando deciden si toman un taller.
- Sirven para responder dudas antes de que te las pregunten: qué llevar, cuánto dura una clase, si necesitan experiencia, qué se llevan a casa.
- Un ejemplo: un carrusel de 5 slides con "Lo que necesitas saber antes de tu primera clase", uno por tema, y el último con fechas y lugar.

**Qué te conviene según tu caso**

- Si tienes pocos seguidores, empieza con más reels para crecer, y mete un carrusel a la semana.
- Si ya tienes una comunidad y lo que te falta es llenar cupos, pon más carruseles con dudas, precios y fechas.
- Si tienes un lanzamiento o un grupo que empieza pronto, usa reels para avisar y carruseles para cerrar inscripciones.

Una mezcla sencilla sería **2 reels y 1 carrusel por semana**. Luego revisa qué les llega más a tus seguidores y ajusta.

Para armarte borradores concretos necesito unas cosas: ¿cuántos seguidores tienes más o menos, qué tipo de talleres das (torno, modelado, para niños, para adultos), cuánto cuestan y si tienes alguna fecha o promo próxima? Si quieres, también puedo revisar cómo te han ido tus publicaciones recientes para decidirlo con datos.

- Tokens: input 10534 / output 1365 (razonamiento 646) / total 11899
- Primer token visible: 5.5 s · total 8.8 s · costo $0.0017

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Palabras de la respuesta: 311 (esperaba de 90 a 600) ✅

---

## Consumo de tokens por proveedor (17 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 243678 | 17547  | 8945         | 51%            | 3.9 s / 7.9 s                 | $0.0019         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 1/1 (100%)          | 1/1 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien | Dijo que ya lo hizo | Errores |
| --------------------------------- | ---- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 3/4  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 17     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 5          | 5 (100%) | 2 (3), 3 (2)         | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
