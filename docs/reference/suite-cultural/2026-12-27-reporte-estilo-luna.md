# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-estilo

> De ahora en adelante contéstame más cortito en este chat, sin tanto rollo.

### openai:gpt-6-luna@high

Te dejo la tarjeta para confirmar el cambio a respuestas más concisas.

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

- Tokens: input 10579 / output 159 (razonamiento 85) / total 10738
- Primer token visible: 3.9 s · total 4.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-estilo-por-nombre

> Pon este chat en estilo Explicativo.

### openai:gpt-6-luna@high

¿Confirmas que quieres aplicar el estilo Explicativo a este chat?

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

- Tokens: input 10476 / output 62 (razonamiento 0) / total 10538
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_estilo (esperaba cambiar_estilo) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-una-vez

> En una sola frase: ¿a qué hora me conviene publicar en Instagram?

### openai:gpt-6-luna@high

El jueves, entre las 18 y las 21 h, te conviene más: es tu franja con mejores resultados en Instagram.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10565 / output 57 (razonamiento 0) / total 10622
- Primer token visible: 1.2 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-estilo-posts (espera tool call)

> Hazme un post corto para Instagram sobre mi taller de cerámica, con un tono más formal.

### openai:gpt-6-luna@high

Listo: preparé un borrador corto y formal para Instagram.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "En nuestro taller de cerámica, cada pieza comienza con tus manos y una idea. Te invitamos a conocer el proceso y crear a tu propio ritmo.\n\nEscríbenos para más información.",
  "hashtags": ["cerámica", "tallerdecerámica", "artesanía"],
  "imagePrompt": "Una persona trabajando una pieza de cerámica en un torno dentro de un taller, con herramientas y piezas de barro sobre una mesa alrededor; composición cercana centrada en las manos y la pieza.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10726 / output 241 (razonamiento 97) / total 10967
- Primer token visible: 1.9 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámica #tallerdecerámica #artesanía
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## estilo-ninguno-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, **priorizaría los reels para que te descubra gente nueva**: el torno, el amasado y el esmaltado son muy visuales y funcionan bien en video. Usa la ubicación de Mérida y muestra el ambiente del taller.

Los **carruseles** te sirven para convertir ese interés en reservas: explica qué incluye la clase, cuánto dura, para quién es y cómo apartar lugar.

Si tienes que elegir uno para empezar: **reels**. Después, acompáñalos con carruseles que resuelvan dudas y faciliten la inscripción.

- ¿Voseo?: no ✅

- Tokens: input 5182 / output 218 (razonamiento 85) / total 5400
- Primer token visible: 1.7 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

## estilo-ninguno-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Instagram con el horario y el cupo de 8 personas. La imagen sugerida muestra una clase práctica en un taller de cerámica.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un sábado para ensuciarte las manos y crear algo con las tuyas 🏺\n\nLas clases de cerámica son todos los sábados a las 10:00. El cupo es de solo 8 personas para que cada quien tenga su espacio.\n\n¿Te gustaría venir? Escríbeme por DM y te cuento cómo apartar tu lugar.",
  "hashtags": ["tallerdecerámica", "clasesdecerámica", "cerámicaartesanal"],
  "imagePrompt": "Una persona trabajando una pieza de cerámica en una mesa dentro de un taller, con herramientas y piezas de barro alrededor; se ve parte del espacio de trabajo y una silla vacía junto a la mesa, composición cercana que transmite una clase práctica en grupo pequeño.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10908 / output 375 (razonamiento 153) / total 11283
- Primer token visible: 3.5 s · total 5.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdecerámica #clasesdecerámica #cerámicaartesanal
- ¿Hashtag genérico?: no ✅

## estilo-conciso-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Prioriza **reels**: el proceso de moldear y esmaltar cerámica es muy visual y puede ayudarte a llegar a gente nueva en Mérida.

Usa **carruseles** para explicar qué incluye el taller, cómo reservar y resolver dudas. Si tienes que elegir uno, empieza con reels.

- ¿Voseo?: no ✅

- Tokens: input 5338 / output 139 (razonamiento 70) / total 5477
- Primer token visible: 1.8 s · total 2.0 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 43 (esperaba de 5 a 70) ✅

## estilo-conciso-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### openai:gpt-6-luna@high

Te dejé el borrador para Instagram con la imagen sugerida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un espacio para crear con las manos y disfrutar la cerámica 👐\n\nClases los sábados a las 10:00. Cupo limitado a 8 personas.\n\n¿Te gustaría venir? Escríbeme para más información.",
  "hashtags": ["cerámica", "tallerdecerámica", "clasesdecerámica"],
  "imagePrompt": "Una persona trabajando una pieza de cerámica en una mesa de taller, con las manos moldeando el barro y algunas herramientas y piezas en proceso alrededor; composición cercana que destaque el proceso y el espacio de trabajo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11248 / output 417 (razonamiento 259) / total 11665
- Primer token visible: 3.3 s · total 4.9 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámica #tallerdecerámica #clasesdecerámica
- ¿Hashtag genérico?: no ✅

## estilo-explicativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, **te conviene usar ambos, pero con funciones distintas**:

- **Reels para que te descubran.** El barro en movimiento, el torno, el esmaltado y las piezas terminadas son visuales y fáciles de entender en pocos segundos. También puedes mostrar el ambiente del taller y a quién le puede gustar la experiencia. Cierra con una invitación clara, como “Mándame mensaje para preguntar por los talleres”.
- **Carruseles para ayudar a decidir.** Sirven para explicar qué incluye una sesión, cómo es la experiencia, qué debe llevar la gente o cómo reservar. Así resuelves dudas de quienes ya vieron tu contenido y están considerando ir.

Si solo tienes tiempo para empezar con uno, **prioriza reels** para atraer a gente nueva; si ya recibes consultas pero muchas personas no terminan reservando, añade carruseles que respondan las preguntas frecuentes.

Puedes probar durante un mes: publica reels mostrando el proceso y carruseles con información práctica. Compara no solo las vistas, sino también los mensajes, las visitas al perfil y las reservas que llegan de cada formato.

- ¿Voseo?: no ✅

- Tokens: input 5342 / output 330 (razonamiento 85) / total 5672
- Primer token visible: 2.2 s · total 3.9 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 176 (esperaba de 110 a 600) ✅

## estilo-explicativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Instagram, con clases los sábados a las 10 y cupo limitado a 8 personas.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un sábado entre barro, calma y creatividad 🏺\n\nVen a nuestras clases de cerámica: nos reunimos los sábados a las 10:00 y trabajamos en un grupo pequeño, con cupo para 8 personas.\n\n¿Te gustaría venir? Escríbeme para apartar tu lugar.",
  "hashtags": ["cerámica", "tallerdecerámica", "clasesdecerámica"],
  "imagePrompt": "Una persona trabajando una pieza de barro en un torno durante una clase de cerámica sabatina; se ven otras personas creando al fondo en una mesa de taller, con exactamente ocho lugares preparados y herramientas de cerámica alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11130 / output 291 (razonamiento 99) / total 11421
- Primer token visible: 2.0 s · total 4.3 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámica #tallerdecerámica #clasesdecerámica
- ¿Hashtag genérico?: no ✅

## estilo-creativo-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, **no elegiría uno solo: usaría reels para que te descubran y carruseles para que se animen a inscribirse**.

- **Reels:** muestran lo que hace atractivo el taller: las manos trabajando el barro, el torno, una pieza tomando forma y el ambiente del espacio. También puedes situarlos en Mérida con ubicación y una invitación clara.
- **Carruseles:** sirven para resolver dudas y guardar la información: qué se hace en la sesión, para quién es, qué incluye y cómo reservar. Pon esos datos solo si aplican a tu taller.

**Prueba sencilla:** publica dos reels y un carrusel por semana durante un mes. Compara no solo vistas, sino también visitas al perfil, mensajes y reservas: el formato ganador es el que te acerca a alumnos, no necesariamente el que junta más reproducciones.

**Idea segura:** un reel del proceso de una pieza; luego un carrusel con la información para tomar el taller.  
**Idea más arriesgada:** un reel de “la pieza imperfecta también tiene carácter”, mostrando un pequeño accidente que termine en un diseño inesperado—sin presentarlo como algo que te pasó si no es real.

- ¿Voseo?: no ✅

- Tokens: input 5343 / output 506 (razonamiento 247) / total 5849
- Primer token visible: 2.9 s · total 5.3 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

## estilo-creativo-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### openai:gpt-6-luna@high

Te dejé el borrador para Instagram con una imagen sugerida. Si reservas por otro medio, puedes cambiar “Mándame mensaje” por el enlace o los datos de inscripción.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los sábados se moldean ideas… y también barro. 👐🏽\n\nVen a mi taller de cerámica: clases los sábados a las 10. El cupo es de 8 personas, para que cada quien tenga su espacio para crear.\n\n¿Te gustaría venir? Mándame mensaje para apartar tu lugar.",
  "hashtags": ["Cerámicaartesanal", "Tallerdecerámica", "Cerámica"],
  "imagePrompt": "Una mesa de trabajo en un taller de cerámica durante una clase sabatina, con varias personas moldeando piezas de barro con las manos y herramientas sencillas; encuadre cercano de las manos y las piezas, con el espacio de trabajo visible al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11139 / output 289 (razonamiento 78) / total 11428
- Primer token visible: 1.9 s · total 4.3 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #Cerámicaartesanal #Tallerdecerámica #Cerámica
- ¿Hashtag genérico?: no ✅

## estilo-profesional-pregunta

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, priorizaría los **Reels para llegar a personas nuevas** y usaría los **carruseles para ayudarles a decidir y reservar**. No elegiría solo uno: cumplen funciones distintas.

- **Reels:** muestran el proceso y la experiencia: modelar una pieza, esmaltar, el ambiente del taller o el resultado final. Incluye Mérida en el video o el texto para atraer a personas de la zona.
- **Carruseles:** explican información que alguien podría querer consultar antes de inscribirse: qué incluye la clase, cuánto dura, qué se llevará, para quién es y cómo reservar.

Como punto de partida, publica **dos Reels por cada carrusel**. Después de unas semanas, compara cuántas consultas y reservas genera cada formato, no solo las reproducciones. Si tu prioridad inmediata es llenar clases, asegúrate de que ambos formatos indiquen con claridad cómo reservar.

- ¿Voseo?: no ✅

- Tokens: input 5322 / output 322 (razonamiento 119) / total 5644
- Primer token visible: 1.2 s · total 2.8 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

## estilo-profesional-post (espera tool call)

> Hazme un post para Instagram sobre mi taller de cerámica: clases los sábados a las 10, cupo de 8 personas.

### openai:gpt-6-luna@high

Preparé el borrador para Instagram. Si quieres, puedo ajustarlo para incluir el precio o la ubicación del taller.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Dale forma a tu creatividad en el taller de cerámica. 🏺\n\nNos vemos los sábados a las 10:00. El grupo es de máximo 8 personas para que cada quien tenga su espacio.\n\n¿Te gustaría venir? Mándame mensaje para apartar tu lugar.",
  "hashtags": ["cerámica", "tallerdecerámica", "clasesdecerámica"],
  "imagePrompt": "Una persona trabajando una pieza de cerámica en una mesa de taller, con las manos sobre el barro y algunas herramientas y piezas terminadas alrededor; encuadre cercano que muestre el proceso y parte del espacio de trabajo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11117 / output 313 (razonamiento 128) / total 11430
- Primer token visible: 2.2 s · total 3.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámica #tallerdecerámica #clasesdecerámica
- ¿Hashtag genérico?: no ✅

## estilo-contrario-detalle

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Explícamelo a detalle, con el porqué de cada uno.

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, **priorizaría los Reels para que te descubra gente nueva y usaría carruseles para ayudarle a decidir si quiere ir**. No son formatos rivales: cada uno resuelve una parte distinta del camino.

### Reels: mejores para descubrimiento y antojo

La cerámica tiene mucho movimiento y transformación: el barro toma forma, las manos trabajan, la pieza sale del torno o cambia después de esmaltarse. Eso se entiende y se disfruta en video, incluso antes de que alguien lea una explicación.

**Por qué te convienen:**

- Pueden mostrar el proceso de forma atractiva y rápida, lo que ayuda a captar la atención de personas que todavía no conocen el taller.
- Transmiten sensaciones: la textura del barro, el giro del torno, el sonido de las herramientas y el resultado final.
- Hacen más fácil que alguien se imagine viviendo la experiencia, no solo comprando una pieza.
- Te permiten mostrar a la persona que guía el taller y el ambiente del espacio, lo cual puede generar confianza.

**Ideas de Reels:**

- Una pieza desde el primer amasado hasta su forma final.
- Un acercamiento de las manos trabajando el barro.
- El “antes y después” de una pieza antes y después del esmaltado.
- Un recorrido breve por el espacio o una toma del proceso de trabajo.

### Carruseles: mejores para explicar y generar consideración

Un carrusel sirve cuando alguien ya tiene curiosidad y necesita entender mejor qué ofreces. Cada lámina puede responder una duda distinta sin saturar un solo video.

**Por qué te convienen:**

- La gente puede avanzar a su ritmo y volver a revisar la información.
- Funcionan bien para explicar pasos, opciones o detalles que no caben en un Reel breve.
- Pueden quedar guardados como referencia, especialmente si incluyen información práctica o respuestas a preguntas frecuentes.
- Te ayudan a presentar con claridad la experiencia y lo que la gente puede esperar, sin depender de que lo entienda solo por imágenes.

**Ideas de carruseles:**

- “Así es una sesión de cerámica”: una lámina por etapa, ajustada a lo que realmente sucede en tu taller.
- Preguntas frecuentes sobre tus talleres.
- Una serie sobre las etapas de una pieza, desde el barro hasta el acabado.
- Qué considerar antes de reservar, si aplica a tu oferta.

### Qué haría en tu caso

Si solo puedes dedicar tiempo a un formato, **empezaría con Reels**: el proceso de cerámica es muy visual y puede despertar interés entre personas que aún no te conocen. Pero acompañaría ese alcance con carruseles que expliquen la experiencia y faciliten el siguiente paso.

Como punto de partida, prueba **dos Reels por cada carrusel** durante unas semanas. Evalúa los Reels por alcance, reproducciones completas, visitas al perfil y consultas; los carruseles por guardados, compartidos y consultas. No te guíes solo por los “me gusta”: te conviene más el formato que te acerque a reservas o preguntas reales.

- ¿Voseo?: no ✅

- Tokens: input 5353 / output 918 (razonamiento 268) / total 6271
- Primer token visible: 3.4 s · total 7.0 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 488 (esperaba de 110 a 700) ✅

## estilo-contrario-corto

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles? Contéstame en una sola frase.

### openai:gpt-6-luna@high

Para un taller de cerámica en Mérida, te convienen más los reels para mostrar el proceso y atraer gente nueva, y puedes complementar con carruseles para explicar clases, precios y horarios.

- ¿Voseo?: no ✅

- Tokens: input 5350 / output 108 (razonamiento 62) / total 5458
- Primer token visible: 3.4 s · total 3.5 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Palabras de la respuesta: 31 (esperaba de 3 a 45) ✅

## estilo-telegram-explicativo (Telegram)

> Tengo un taller de cerámica en Mérida. ¿Me conviene más publicar reels o carruseles?

### openai:gpt-6-luna@high

Para un taller de cerámica, **priorizaría Reels para que te descubra gente nueva**: el proceso es muy visual y se presta a mostrar el torno, el modelado, el esmaltado y las piezas terminadas.

Usaría **carruseles para ayudar a decidirse**: explicar cómo es una clase, qué incluye, qué nivel se necesita o cómo reservar. Además, la gente puede guardarlos para revisarlos después.

Una mezcla sencilla:

- **2 Reels** de proceso o resultado.
- **1 carrusel** con información útil del taller o las clases.

Si solo puedes hacer uno por ahora, elige Reels para atraer público nuevo; si ya te preguntan mucho por detalles y reservas, suma carruseles para responder esas dudas.

- Tokens: input 5759 / output 345 (razonamiento 180) / total 6104
- Primer token visible: 2.0 s · total 3.5 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Palabras de la respuesta: 110 (esperaba de 90 a 600) ✅

---

## Consumo de tokens por proveedor (17 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 140877 | 5090   | 2015         | 40%            | 2.0 s / 3.9 s                 | $0.0004         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 1/1 (100%)          | 1/1 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 4/4  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 17     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 6          | 6 (100%) | 3 (6)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
