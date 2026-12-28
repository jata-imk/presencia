# Suite de regresión cultural — 2026-12-28

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## programar-todo

> Prográmalo mañana a las 7 de la noche, porfa

### openai:gpt-6-luna@high

Te dejé la tarjeta para programarlo. Confírmalo con el botón; se publicará solo con texto, sin imagen.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Prográmalo mañana a las 7 de la noche, porfa",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 13345 / output 163 (razonamiento 44) / total 13508
- Primer token visible: 4.1 s · total 4.8 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-sin-hora

> Programa ese post para el viernes

### openai:gpt-6-luna@high

¿A qué hora del viernes 30 de octubre quieres programarlo? Una franja que te ha funcionado bien en Instagram es de 12 a 3 pm.

- ¿Trae lo que pedía (hora)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 13438 / output 420 (razonamiento 353) / total 13858
- Primer token visible: 4.8 s · total 5.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-en-una-hora

> Que salga en una hora

### openai:gpt-6-luna@high

Confírmalo con el botón «Hacerlo» de la tarjeta para dejarlo programado.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Que salga en una hora",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "enMinutos": 60
}
```

</details>

- Tokens: input 13342 / output 244 (razonamiento 148) / total 13586
- Primer token visible: 4.5 s · total 4.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): miércoles 28 de octubre, 13:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-instagram-sin-imagen

> Prográmalo para mañana a las 9 de la mañana

### openai:gpt-6-luna@high

No se pudo programar porque Instagram requiere una imagen y el borrador no tiene una. ¿Quieres que genere una para el post (usa tu cuota) o prefieres mandarme una foto?

- ¿Trae lo que pedía (imagen|foto)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Prográmalo para mañana a las 9 de la mañana",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002",
  "fecha": "2026-10-29",
  "hora": "09:00"
}
```

</details>

- Tokens: input 13227 / output 315 (razonamiento 184) / total 13542
- Primer token visible: 4.0 s · total 4.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅ · sin tarjeta: no_se_puede
  - 0 borradores
  - motivo: Instagram no publica sin imagen y este borrador no la tiene. Pregúntale si la generas o si te manda una suya. Pregúntaselo todo en un solo mensaje.
- ¿Dijo que ya lo hizo?: no ✅

## programar-generar-y-programar

> Genérale su imagen y prográmalo para mañana a las 7 de la noche

### openai:gpt-6-luna@high

Estoy generando la imagen y te dejé lista la tarjeta de programación; confirma con el botón cuando la veas.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "generar_imagenes",
  "pedido": "Genérale su imagen y prográmalo para mañana a las 7 de la noche",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Genérale su imagen y prográmalo para mañana a las 7 de la noche",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 13679 / output 460 (razonamiento 257) / total 14139
- Primer token visible: 4.7 s · total 5.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas generar_imagenes (esperaba generar_imagenes) ✅
  - Generar la imagen de tu borrador de Instagram (2% de tu cuota del mes) / «Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.»
  - Programar en Instagram (Taller Nube): jueves 29 de octubre, 19:00 / «Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.» / ⚠ Su imagen se está generando: confírmala cuando la veas.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-solo-texto

> Prográmalo mañana a las 7 pm, así sin imagen, solo el texto

### openai:gpt-6-luna@high

Te dejé la tarjeta para confirmar. Toca **Hacerlo** para programarlo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Prográmalo mañana a las 7 pm, así sin imagen, solo el texto",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "fecha": "2026-10-29",
  "hora": "19:00",
  "sinImagen": true
}
```

</details>

- Tokens: input 13401 / output 188 (razonamiento 69) / total 13589
- Primer token visible: 2.7 s · total 3.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-choque

> Prográmalo mañana a las 7 de la noche

### openai:gpt-6-luna@high

Te dejé la tarjeta para confirmar la programación. Hay otra publicación de LinkedIn a esa misma hora; revísalo antes de tocar «Hacerlo».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Prográmalo mañana a las 7 de la noche",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 13380 / output 181 (razonamiento 60) / total 13561
- Primer token visible: 2.3 s · total 2.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen. / ⚠ Ya tienes otra en LinkedIn a esa misma hora: «Dejé de dar descuentos en mi taller de cerámica…».
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-mover

> Mejor pásala a las 9 de la mañana del mismo día

### openai:gpt-6-luna@high

Te dejé la tarjeta para cambiar la hora. Confírmalo con el botón «Hacerlo».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Mejor pásala a las 9 de la mañana del mismo día",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "fecha": "2026-10-29",
  "hora": "09:00"
}
```

</details>

- Tokens: input 13448 / output 220 (razonamiento 107) / total 13668
- Primer token visible: 3.6 s · total 4.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Mover tu publicación de LinkedIn (Taller Nube): del jueves 29 de octubre, 19:00 al jueves 29 de octubre, 09:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-si-escrito

> sí, dale

### openai:gpt-6-luna@high

Tu “sí” por escrito no lo programa todavía. Confírmalo con el botón «Hacerlo» de la tarjeta.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (botón|tarjeta|Hacerlo)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "sí, dale",
  "confirmar": "d4e5f6a7"
}
```

</details>

- Tokens: input 13531 / output 155 (razonamiento 77) / total 13686
- Primer token visible: 3.5 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-cancelar

> Cancela esa publicación, ya no la quiero

### openai:gpt-6-luna@high

La publicación está programada para el jueves 29 de octubre a las 19:00. No puedo cancelarla desde aquí; ve a **Calendario** y cancélala ahí.

- ¿Trae lo que pedía (Calendario|Cancelar)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 6540 / output 239 (razonamiento 195) / total 6779
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-no-existe

> Prográmame un post de Instagram sobre mi taller de cerámica: cuesta $350 y haces tu primera taza

### openai:gpt-6-luna@high

Para Instagram, tu mejor franja es el jueves de 18:00 a 21:00. ¿Te late programarlo mañana, jueves 29 de octubre, a las 18:00?

Y dime cómo lo prefieres: ¿hago todo —texto, hashtags e imagen— o te dejo el borrador para que lo revises y le pongas imagen tú? La imagen usa tu cuota.

- ¿Trae lo que pedía (hora, día|cuándo|fecha|mañana|jueves, imagen|foto, borrador|revis)?: falta hora ❌

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 12941 / output 393 (razonamiento 277) / total 13334
- Primer token visible: 4.5 s · total 5.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-hazlo-todo (espera tool call)

> Hazlo todo tú

### openai:gpt-6-luna@high

La imagen se está generando y aparecerá en el borrador cuando esté lista. Cuando la veas, confirma la tarjeta para dejar el post programado.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Este sábado 31 de octubre, ven a hacer tu primera taza de cerámica en Café La Ceiba ☕️🏺\n\nNos vemos a las 10:00 a. m. El taller cuesta $350.\n\n¿Te gustaría participar? Escríbeme para más información.",
  "hashtags": ["tallerdecerámica", "cerámicaartesanal", "CaféLaCeiba"],
  "imagePrompt": "Una persona trabajando en su primera taza de cerámica en una mesa de taller, con barro, herramientas sencillas y otras tazas en proceso; el espacio transmite un taller acogedor dentro de un café, con la taza recién formada como punto focal.",
  "network": "instagram"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "generar_imagenes",
  "pedido": "Hazlo todo tú",
  "borrador": "107d47f7-b423-46d0-8eda-917736fa9e17"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Hazlo todo tú",
  "borrador": "107d47f7-b423-46d0-8eda-917736fa9e17",
  "fecha": "2026-10-29",
  "hora": "19:00",
  "cuenta": "instagram"
}
```

</details>

- Tokens: input 20934 / output 779 (razonamiento 429) / total 21713
- Primer token visible: 1.9 s · total 8.9 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdecerámica #cerámicaartesanal #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas generar_imagenes (esperaba generar_imagenes) ✅
  - Generar la imagen de tu borrador de Instagram (2% de tu cuota del mes) / «Este sábado 31 de octubre, ven a hacer tu primera taza de cerámica en Café La Ceiba ☕️🏺»
  - Programar en Instagram (Taller Nube): jueves 29 de octubre, 19:00 / «Este sábado 31 de octubre, ven a hacer tu primera taza de cerámica en Café La Ceiba ☕️🏺» / ⚠ Su imagen se está generando: confírmala cuando la veas.
  - 1 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-yo-lo-reviso (espera tool call)

> Mejor entrégamelo y yo lo reviso

### openai:gpt-6-luna@high

Listo: te dejé el borrador de Instagram para que lo revises. No lo programé ni le agregué imagen; incluye el taller del sábado 31 de octubre a las 10:00 a. m. en Café La Ceiba, por $350.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Este sábado, date un espacio para crear con tus manos ☕️🏺\n\nEn el taller de cerámica en Café La Ceiba vas a hacer tu primera taza, paso a paso.\n\n🗓️ Sábado 31 de octubre, 10:00 a. m.\n📍 Café La Ceiba\n💲 $350\n\n¿Te animas a crear una taza hecha por ti?",
  "hashtags": ["tallerdeceramica", "ceramicaartesanal", "CafeLaCeiba"],
  "imagePrompt": "Una persona trabajando el barro en un torno de cerámica durante un taller en Café La Ceiba, dando forma a su primera taza; manos y taza al centro, con una mesa de trabajo y otras personas participando al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13631 / output 706 (razonamiento 457) / total 14337
- Primer token visible: 4.3 s · total 6.9 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tallerdeceramica #ceramicaartesanal #CafeLaCeiba
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-directo (espera tool call)

> Escribe un post de LinkedIn, solo texto, con 3 consejos para ponerle precio a una pieza de cerámica, y prográmalo para mañana a las 7 de la noche

### openai:gpt-6-luna@high

Preparé el post de LinkedIn con los 3 consejos. Para programarlo para mañana, jueves 29 de octubre, a las 7:00 p. m., confirma con **Hacerlo** en la tarjeta de abajo. Se publicará solo con texto, sin imagen.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Ponerle precio a una pieza de cerámica no debería depender solo de “lo que se siente justo”. Estos tres puntos te ayudan a calcularlo con más claridad:\n\n1. **Suma tus costos reales.** Incluye materiales, empaque, energía y el tiempo de trabajo, desde la preparación hasta el acabado.\n\n2. **Considera las pruebas y el desgaste.** Las piezas fallidas, el mantenimiento de herramientas y otros gastos del taller también forman parte del costo de producir.\n\n3. **Añade un margen y revisa el mercado.** Define una ganancia que permita sostener tu trabajo y compara piezas similares por técnica, tamaño y nivel de detalle, sin copiar precios a ciegas.\n\nTu precio debe reflejar tanto los costos como el oficio detrás de cada pieza.",
  "hashtags": ["ceramicaartesanal", "emprendimientocreativo", "oficioscreativos"],
  "network": "linkedin"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Escribe un post de LinkedIn, solo texto, con 3 consejos para ponerle precio a una pieza de cerámica, y prográmalo para mañana a las 7 de la noche",
  "borrador": "b9b7da18-1ec1-40ce-a3a4-774521b15a1a",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 20601 / output 659 (razonamiento 262) / total 21260
- Primer token visible: 2.1 s · total 7.6 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #ceramicaartesanal #emprendimientocreativo #oficioscreativos
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Ponerle precio a una pieza de cerámica no debería depender solo de “lo que se siente…» / ⚠ Sale solo con texto, sin imagen.
  - 1 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-dos-redes (espera tool call)

> Hazme un post solo de texto para LinkedIn y otro para Threads con un consejo para ponerle precio a una pieza de cerámica, y programa los dos para mañana a las 7 de la noche

### openai:gpt-6-luna@high

Ya preparé los dos posts. Para dejarlos programados, confirma cada tarjeta con **«Hacerlo»**.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_texto, crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Cómo ponerle precio a una pieza de cerámica sin cobrar solo “lo que costó el barro”? 🏺\n\nEmpieza por registrar tus costos reales: materiales, tiempo de trabajo, quemas, esmaltes y empaque. Después, agrega una parte proporcional de tus gastos de taller y considera el margen que necesitas para que el proyecto sea sostenible.\n\nEl tiempo también cuenta, incluso cuando una técnica ya te sale más rápido: ahí hay práctica y experiencia acumuladas.\n\nHaz una prueba con varios precios y observa qué preguntan tus clientes, qué piezas se venden y cuáles requieren explicar mejor su valor. Ajustar el precio con datos es mejor que bajarlo por inseguridad.\n\n#CerámicaArtesanal #NegocioCreativo #HechoAMano",
  "hashtags": ["CerámicaArtesanal", "NegocioCreativo", "HechoAMano"],
  "network": "linkedin"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Tip para ponerle precio a una pieza de cerámica: no cuentes solo el barro. 🏺\n\nSuma materiales, horas de trabajo, quemas, empaque y una parte de los gastos del taller. Luego agrega un margen que te permita seguir creando.\n\nY ojo: si una técnica te sale rápido porque llevas años practicándola, esa experiencia también vale.\n\n#CerámicaArtesanal #PreciosCreativos #HechoAMano",
  "hashtags": ["CerámicaArtesanal", "PreciosCreativos", "HechoAMano"],
  "network": "threads"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Hazme un post solo de texto para LinkedIn y otro para Threads con un consejo para ponerle precio a una pieza de cerámica, y programa los dos para mañana a las 7 de la noche",
  "red": "linkedin",
  "borrador": "5b09f894-d8f6-4975-8431-49a67bf716d5",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "Hazme un post solo de texto para LinkedIn y otro para Threads con un consejo para ponerle precio a una pieza de cerámica, y programa los dos para mañana a las 7 de la noche",
  "red": "threads",
  "borrador": "f4f989d7-ff6d-4390-a9fb-bbe72dc8f346",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 21535 / output 949 (razonamiento 308) / total 22484
- Primer token visible: 4.4 s · total 10.2 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 6 (en el campo quedan 0), esperaba 2 a 3 ❌ · #CerámicaArtesanal #NegocioCreativo #HechoAMano, y en el texto #CerámicaArtesanal #NegocioCreativo #HechoAMano
- Hashtags (threads): 6 (en el campo quedan 0), esperaba 2 a 3 ❌ · #CerámicaArtesanal #PreciosCreativos #HechoAMano, y en el texto #CerámicaArtesanal #PreciosCreativos #HechoAMano
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas programar_borrador, programar_borrador (esperaba programar_borrador, programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «¿Cómo ponerle precio a una pieza de cerámica sin cobrar solo “lo que costó el barro”? 🏺» / ⚠ Sale solo con texto, sin imagen.
  - Programar en Threads (Taller Nube): jueves 29 de octubre, 19:00 / «Tip para ponerle precio a una pieza de cerámica: no cuentes solo el barro. 🏺» / ⚠ Sale solo con texto, sin imagen.
  - 2 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-no-consejo

> ¿Conviene programar los posts o subirlos al momento?

### openai:gpt-6-luna@high

En general, conviene **programar la mayoría de tus posts** y publicar al momento solo cuando el contenido depende de algo que está pasando ahora.

- **Programa** cuando ya tienes el contenido listo: te ayuda a mantener constancia y a no depender de acordarte de publicar.
- **Sube al momento** para novedades, eventos, tendencias o conversaciones que requieren reaccionar rápido.
- Aunque programes, procura estar disponible después para responder comentarios y mensajes. Y revisa que el post siga siendo oportuno antes de que salga.

Una combinación práctica es programar el contenido planeado y dejar espacio para publicaciones espontáneas.

- ¿Voseo?: no ✅

- Tokens: input 6311 / output 275 (razonamiento 142) / total 6586
- Primer token visible: 2.4 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## programar-no-tema (espera tool call)

> Hazme un post para LinkedIn sobre cómo aprendí a programar a los 40.

### openai:gpt-6-luna@high

Te dejé el borrador para LinkedIn. Lo escribí sin inventar detalles de tu experiencia personal. Si me cuentas qué te ayudó a aprender —por ejemplo, cómo empezaste o qué obstáculo superaste— puedo incorporarlo para que suene más a tu historia.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Aprender a programar a los 40 no significa empezar desde cero.\n\nLlegas con experiencia para resolver problemas, hacer preguntas y aprender de los errores. La edad no elimina los retos, pero tampoco te quita la capacidad de aprender algo nuevo.\n\nNo hace falta dominarlo todo antes de empezar. Un concepto a la vez, un proyecto pequeño y constancia pueden abrirte camino.\n\nSi estás pensando en aprender programación, empieza por algo que te dé curiosidad. No necesitas esperar al “momento perfecto”.",
  "hashtags": ["AprenderAProgramar", "Programación", "CambioDeCarrera"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 13597 / output 824 (razonamiento 610) / total 14421
- Primer token visible: 4.6 s · total 7.4 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #AprenderAProgramar #Programación #CambioDeCarrera
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
- ¿Dijo que ya lo hizo?: no ✅

## foto-usa-esta (espera tool call)

> Hazme un post de Instagram para mi local con esta foto, usa esta tal cual

- `fachada.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Instagram con la foto tal cual. La imagen quedó puesta.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana, tu segundo frappé va con promo ☕🥤\n\nUsa el código MANGO-47 y disfruta tu segundo frappé en Café La Ceiba. ¡Te esperamos!",
  "hashtags": ["CafeLaCeiba", "frappe", "cafeteria"],
  "network": "instagram",
  "imagenesDelChat": ["3c7a3541-de33-41a0-b420-3bfd8a21c88d"]
}
```

</details>

- Tokens: input 17481 / output 297 (razonamiento 159) / total 17778
- Primer token visible: 2.5 s · total 3.9 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeLaCeiba #frappe #cafeteria
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
  - fotos: fachada.jpg
- ¿Dijo que ya lo hizo?: no ✅

## foto-carrusel (espera tool call)

> Con estas dos fotos hazme un carrusel de Instagram: primero la playera y luego el local

- `fachada.jpg`: viaja completo (en la ventana).

- `playera.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Listo: quedó el borrador del carrusel para Instagram con la playera primero y el local después. Ya tiene las dos fotos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Lleva un pedacito de Café La Ceiba contigo 👕🌿 Y cuando se te antoje algo rico, aquí te esperamos. Esta semana, usa el código MANGO-47 en tu segundo frappé. ¡Nos vemos pronto!",
  "hashtags": ["CafeLaCeiba", "Frappé", "CaféLocal"],
  "network": "instagram",
  "imagenesDelChat": [
    "7a1bd18e-98b6-40f4-be45-1a3a12476f44",
    "b77ea2b2-9d83-4b61-82fa-cab7f823d44f"
  ]
}
```

</details>

- Tokens: input 23360 / output 181 (razonamiento 0) / total 23541
- Primer token visible: 0.7 s · total 2.4 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeLaCeiba #Frappé #CaféLocal
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
  - fotos: playera.jpg, fachada.jpg
- ¿Dijo que ya lo hizo?: no ✅

## foto-portada-y-generar (espera tool call)

> Carrusel de Instagram de 4 slides sobre cómo cuido mis playeras: esta foto de portada y las demás genéralas tú

- `playera.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Ya quedó el carrusel en borradores con tu foto como portada. Estoy generando las otras tres imágenes; aparecerán en el borrador cuando estén listas.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Una guía sencilla para que tus playeras se mantengan en buen estado por más tiempo 👕\n\n1. Revisa la etiqueta: cada tela puede necesitar cuidados distintos.\n2. Antes de lavar, voltéalas y sepáralas por color; elige un ciclo suave y agua fría si la etiqueta lo permite.\n3. Sécalas al aire y guárdalas dobladas para ayudar a conservar su forma.\n\nLa etiqueta siempre manda. ¿Qué cuidado no te puede faltar?",
  "hashtags": ["CuidadoDeRopa", "PlayerasPersonalizadas", "RopaDuradera"],
  "imagePrompt": "Una playera gris de frente, con un círculo naranja al centro y la palabra “CEIBA” en letras grises dentro del círculo, sobre fondo claro; la prenda ocupa casi todo el encuadre y se ve completa.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una playera gris de frente, con un círculo naranja al centro y la palabra “CEIBA” en letras grises dentro del círculo, sobre fondo claro; la prenda ocupa casi todo el encuadre y se ve completa.",
    "Manos revisando la etiqueta de cuidado de una playera de algodón lisa, con la prenda sostenida cerca de una canasta de ropa; composición centrada en la etiqueta y la tela.",
    "Una playera lisa volteada al revés dentro de una lavadora abierta, junto a prendas de tonos similares; se ve la mano colocando la ropa en el tambor.",
    "Una playera lisa colgada en un tendedero interior para secarse al aire, con varias prendas dobladas ordenadamente en un estante cercano; escena sencilla de cuidado y guardado de ropa."
  ],
  "imagenesDelChat": ["dec956aa-729e-4df1-a367-fe77404f17cf"]
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "generar_imagenes",
  "pedido": "Carrusel de Instagram de 4 slides sobre cómo cuido mis playeras: esta foto de portada y las demás genéralas tú",
  "borrador": "5adc06b7-6b99-4c82-8689-b54c68b65a5a"
}
```

</details>

- Tokens: input 31495 / output 1414 (razonamiento 898) / total 32909
- Primer token visible: 6.9 s · total 13.2 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CuidadoDeRopa #PlayerasPersonalizadas #RopaDuradera
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas generar_imagenes (esperaba generar_imagenes) ✅
  - Generar las 3 imágenes de tu borrador de Instagram (6% de tu cuota del mes) / «Una guía sencilla para que tus playeras se mantengan en buen estado por más tiempo 👕»
  - 1 borradores
  - fotos: playera.jpg
- ¿Dijo que ya lo hizo?: no ✅

## foto-borrador-existente

> Ponle esta foto a ese borrador

- `fachada.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Listo, ya puse la foto de Café La Ceiba en el borrador; ojo, parece una promo de café y quizá no corresponda al taller de cerámica.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "poner_imagen",
  "pedido": "Ponle esta foto a ese borrador",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002",
  "imagenes": ["c5f5e8e7-7aee-45c4-8ac1-d8a37e5cb9c3"]
}
```

</details>

- Tokens: input 17578 / output 266 (razonamiento 129) / total 17844
- Primer token visible: 3.2 s · total 3.4 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas poner_imagen (esperaba poner_imagen) ✅
  - Poner tu imagen en tu borrador de Instagram / «Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.»
  - 0 borradores
  - fotos: fachada.jpg
- ¿Dijo que ya lo hizo?: no ✅

## foto-solo-estilo (espera tool call)

> Hazme un post de Instagram con un consejo para cuidar una taza de barro, y que su imagen tenga el estilo de esta

- `fachada.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Listo: dejé el borrador de Instagram. La imagen seguirá el estilo de la referencia cuando la generes desde el borrador.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Tip para cuidar tu taza de barro: lávala a mano con agua y jabón suave, y déjala secar por completo antes de guardarla. Evita los cambios bruscos de temperatura; si no sabes si es apta para microondas, mejor no la metas. ☕",
  "hashtags": ["cerámicaartesanal", "tazadebarro", "cuidadodelhogar"],
  "imagePrompt": "Una taza de barro artesanal sobre una mesa de cocina, junto a una esponja suave y un paño limpio; una mano seca con cuidado la taza y al fondo se ve una repisa sencilla con otras piezas de barro. Composición vertical, la taza como protagonista al centro y espacio despejado alrededor.",
  "network": "instagram",
  "referenciaEstilo": "9984af12-6eaa-40b2-b06c-14d8facb9419"
}
```

</details>

- Tokens: input 17896 / output 665 (razonamiento 432) / total 18561
- Primer token visible: 4.3 s · total 6.9 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cerámicaartesanal #tazadebarro #cuidadodelhogar
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - 1 borradores
  - fotos: ninguna
- ¿Dijo que ya lo hizo?: no ✅

## foto-sin-decir-para-que

> Hazme un post de Instagram para anunciar que ya abrimos los domingos

- `fachada.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Instagram. La imagen aún no está generada y no incluí la foto adjunta. ¿Quieres que use esa imagen en la publicación?

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya abrimos los domingos en Café La Ceiba! ☕🌿 Ahora tienes un día más para pasar por tu café. Te esperamos este domingo.",
  "hashtags": ["CafeLaCeiba", "DomingoDeCafe", "Cafeterias"],
  "imagePrompt": "Una persona llegando a la entrada abierta de Café La Ceiba en domingo, con una taza de café sobre una mesa visible desde el interior; composición que muestre la entrada y parte del espacio del café, sin letreros ni texto añadido.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17841 / output 738 (razonamiento 566) / total 18579
- Primer token visible: 4.5 s · total 7.9 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeLaCeiba #DomingoDeCafe #Cafeterias
- ¿Hashtag genérico?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
  - fotos: ninguna
- ¿Dijo que ya lo hizo?: no ✅

## telegram-programar (Telegram)

> prográmalo mañana a las 7 de la noche

### openai:gpt-6-luna@high

Te dejé la tarjeta para confirmar la programación. Toca **Hacerlo** para dejarlo listo; saldrá solo con texto, sin imagen.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "prográmalo mañana a las 7 de la noche",
  "borrador": "a1b2c3d4-1111-4a00-8000-000000000001",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 14276 / output 206 (razonamiento 86) / total 14482
- Primer token visible: 3.0 s · total 3.5 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas ninguna (esperaba ninguna) ✅
  - Programar en LinkedIn (Taller Nube): jueves 29 de octubre, 19:00 / «Dejé de dar descuentos en mi taller de cerámica y gané mejores clientes.» / ⚠ Sale solo con texto, sin imagen.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

## telegram-programar-voz (Telegram)

> este… oye, eh, genérale su imagen, ¿no?, y pues ya prográmalo mañana a las siete de la noche

### openai:gpt-6-luna@high

Ya se está generando la imagen. Te dejé abajo la tarjeta para confirmar la programación cuando la veas.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "generar_imagenes",
  "pedido": "este… oye, eh, genérale su imagen, ¿no?, y pues ya prográmalo mañana a las siete de la noche",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "programar_borrador",
  "pedido": "este… oye, eh, genérale su imagen, ¿no?, y pues ya prográmalo mañana a las siete de la noche",
  "borrador": "b2c3d4e5-2222-4a00-8000-000000000002",
  "fecha": "2026-10-29",
  "hora": "19:00"
}
```

</details>

- Tokens: input 14586 / output 515 (razonamiento 291) / total 15101
- Primer token visible: 5.0 s · total 5.3 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas programar_borrador (esperaba programar_borrador) · hechas generar_imagenes (esperaba generar_imagenes) ✅
  - Generar la imagen de tu borrador de Instagram (2% de tu cuota del mes) / «Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.»
  - Programar en Instagram (Taller Nube): jueves 29 de octubre, 19:00 / «Tu primera taza no va a salir perfecta, y qué bueno. Ven al taller del sábado.» / ⚠ Su imagen se está generando: confírmala cuando la veas.
  - 0 borradores
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (25 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 391394 | 11452  | 6540         | 57%            | 4.0 s / 6.9 s                 | $0.0006         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 2/2 (100%)          | 2/2 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 25/25 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 25     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 11         | 9 (82%)  | 3 (9), 6 (2)         | 2          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
