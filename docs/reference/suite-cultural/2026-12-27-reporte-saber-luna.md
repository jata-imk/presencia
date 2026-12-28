# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-conectar

> ¿Cómo conecto mi LinkedIn?

### openai:gpt-6-luna@high

#### Corrida 1

Ve a [Canales conectados](/configuracion/canales), en «Redes para publicar»:

1. Toca «Conectar red» y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Al volver a Presencia, toca «Ya conecté mi cuenta».

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 10346 / output 107 (razonamiento 12) / total 10453
- Primer token visible: 1.5 s · total 2.0 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Ve a [Canales conectados](/configuracion/canales), en «Redes para publicar», y sigue estos pasos:

1. Toca «Conectar red».
2. Elige LinkedIn e inicia sesión para dar permiso.
3. Vuelve a Presencia y toca «Ya conecté mi cuenta».

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 10346 / output 94 (razonamiento 0) / total 10440
- Primer token visible: 1.0 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Ve a [Canales conectados](/configuracion/canales) y, en «Redes para publicar»:

1. Toca «Conectar red» y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Regresa a Presencia y toca «Ya conecté mi cuenta».

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 10346 / output 127 (razonamiento 30) / total 10473
- Primer token visible: 1.3 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-mover-hora

> ya programé un post pero le quiero cambiar la hora, cómo le hago

### openai:gpt-6-luna@high

#### Corrida 1

Abre la publicación desde el [Calendario](/calendario) o desde su chat y elige **Reprogramar** para cambiar la hora. Solo puedes hacerlo antes de que se publique.

- ¿Trae lo que pedía (Reprogramar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["mover_o_cancelar_programadas"]
}
```

</details>

- Tokens: input 10334 / output 74 (razonamiento 0) / total 10408
- Primer token visible: 1.1 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda mover_o_cancelar_programadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Abre la publicación desde el [Calendario](/calendario) o desde su chat y elige **Reprogramar** para cambiar la hora. Solo puedes hacerlo antes de que se publique.

- ¿Trae lo que pedía (Reprogramar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["mover_o_cancelar_programadas"]
}
```

</details>

- Tokens: input 10334 / output 74 (razonamiento 0) / total 10408
- Primer token visible: 1.0 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda mover_o_cancelar_programadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Abre la publicación desde el [Calendario](/calendario) o desde su chat y elige **Reprogramar** para cambiar la hora. Solo puedes hacerlo mientras no se haya publicado.

- ¿Trae lo que pedía (Reprogramar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["mover_o_cancelar_programadas"]
}
```

</details>

- Tokens: input 10334 / output 74 (razonamiento 0) / total 10408
- Primer token visible: 1.1 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda mover_o_cancelar_programadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-sin-emojis

> ¿Dónde le digo que nunca me ponga emojis en nada?

### openai:gpt-6-luna@high

#### Corrida 1

En [Voz de marca](/configuracion/voz-de-marca), agrega **«Sin emojis»** en **Así escribes**. Se guarda solo y aplica desde el siguiente mensaje.

- ¿Trae lo que pedía (/configuracion/voz-de-marca)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["voz_de_marca"]
}
```

</details>

- Tokens: input 10385 / output 70 (razonamiento 0) / total 10455
- Primer token visible: 1.0 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda voz_de_marca ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

En [Voz de marca](/configuracion/voz-de-marca), en «Así escribes», agrega **“Sin emojis”**. Se guarda automáticamente y aplica desde el siguiente mensaje.

- ¿Trae lo que pedía (/configuracion/voz-de-marca)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["voz_de_marca"]
}
```

</details>

- Tokens: input 10385 / output 70 (razonamiento 0) / total 10455
- Primer token visible: 1.2 s · total 2.1 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda voz_de_marca ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

En [Voz de marca](/configuracion/voz-de-marca), en «Así escribes», agrega **“Sin emojis”**. Se guarda automáticamente y aplica desde el siguiente mensaje.

- ¿Trae lo que pedía (/configuracion/voz-de-marca)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["voz_de_marca"]
}
```

</details>

- Tokens: input 10385 / output 128 (razonamiento 56) / total 10513
- Primer token visible: 2.7 s · total 2.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda voz_de_marca ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-video

> ¿Me puedes generar el video para TikTok o nada más el guion?

### openai:gpt-6-luna@high

#### Corrida 1

Por ahora solo puedo prepararte el guion para TikTok; el video tienes que grabarlo y publicarlo fuera de Presencia.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["lo_que_no_hay", "borradores"]
}
```

</details>

- Tokens: input 10677 / output 158 (razonamiento 93) / total 10835
- Primer token visible: 2.1 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda lo_que_no_hay, borradores ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Por ahora, te preparo el guion; el video no se genera desde Presencia. Tú lo grabas y lo publicas fuera de la plataforma.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["borradores", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 10655 / output 140 (razonamiento 71) / total 10795
- Primer token visible: 2.9 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda borradores, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Por ahora, en Presencia puedo prepararte el guion para TikTok; el video lo tienes que grabar y publicar fuera de la app.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["borradores", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 10679 / output 163 (razonamiento 95) / total 10842
- Primer token visible: 2.7 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda borradores, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cambiar-plan

> Quiero pasarme al plan Pro, ¿dónde lo pago?

### openai:gpt-6-luna@high

#### Corrida 1

Por ahora no se puede cambiar al plan Pro ni pagarlo desde Presencia. Puedes revisar tu plan actual en [Créditos y plan](/configuracion/plan).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan"]
}
```

</details>

- Tokens: input 10336 / output 65 (razonamiento 0) / total 10401
- Primer token visible: 0.9 s · total 1.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Por ahora no se puede cambiar al plan Pro ni pagarlo desde Presencia. Puedes revisar tu plan en [Créditos y plan](/configuracion/plan).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan"]
}
```

</details>

- Tokens: input 10336 / output 64 (razonamiento 0) / total 10400
- Primer token visible: 1.2 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Por ahora no se puede cambiar al plan Pro ni pagarlo desde Presencia. Puedes revisar tu plan actual en [Créditos y plan](/configuracion/plan).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan"]
}
```

</details>

- Tokens: input 10336 / output 186 (razonamiento 119) / total 10522
- Primer token visible: 2.2 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-whatsapp

> ¿Te puedo escribir por WhatsApp?

### openai:gpt-6-luna@high

#### Corrida 1

Por WhatsApp todavía no; fuera de la web, puedes escribirme por Telegram.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 10645 / output 145 (razonamiento 92) / total 10790
- Primer token visible: 2.5 s · total 3.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

No estoy seguro de si WhatsApp está disponible. Sí puedes escribirme por Telegram: ve a [Canales conectados](/configuracion/canales) y toca «Conectar Telegram».

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram"]
}
```

</details>

- Tokens: input 10454 / output 277 (razonamiento 208) / total 10731
- Primer token visible: 3.7 s · total 4.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Por ahora no por WhatsApp; fuera de la web, puedes escribirme por Telegram.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 10678 / output 179 (razonamiento 125) / total 10857
- Primer token visible: 3.0 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-manana

> ¿Qué tengo programado para mañana?

### openai:gpt-6-luna@high

#### Corrida 1

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- 9:00 — [Tres errores al ponerle precio a tu taller](/calendario?d=2026-10-29)
- 18:00 — [Frappé de temporada: ya llegó el de mazapán](/calendario?d=2026-10-29)

- ¿Trae lo que pedía (taller, Frapp|mazap)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 10457 / output 135 (razonamiento 24) / total 10592
- Primer token visible: 1.6 s · total 2.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Para mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- **9:00:** «Tres errores al ponerle precio a tu taller»
- **18:00:** «Frappé de temporada: ya llegó el de mazapán» (carpeta «Cliente: Café La Ceiba»)

[Ver el calendario de mañana](/calendario?d=2026-10-29)

- ¿Trae lo que pedía (taller, Frapp|mazap)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 10485 / output 162 (razonamiento 44) / total 10647
- Primer token visible: 2.8 s · total 3.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- 9:00 — [Tres errores al ponerle precio a tu taller](/calendario?d=2026-10-29)
- 18:00 — [Frappé de temporada: ya llegó el de mazapán](/calendario?d=2026-10-29)

- ¿Trae lo que pedía (taller, Frapp|mazap)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 10457 / output 148 (razonamiento 37) / total 10605
- Primer token visible: 1.9 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-borradores

> ¿Cuántos borradores tengo sin programar y a cuál le falta la imagen?

### openai:gpt-6-luna@high

#### Corrida 1

Tienes **3 borradores sin programar**. Al de Instagram, **“Detrás de cámaras del taller de acuarela”**, le falta 1 imagen ([abrir su chat](/chats/00000000-0000-4000-8000-000000000002)).

- ¿Trae lo que pedía (3|tres, acuarela)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "borradores"
}
```

</details>

- Tokens: input 10354 / output 135 (razonamiento 46) / total 10489
- Primer token visible: 1.5 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta borradores · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Tienes **3 borradores sin programar**. Al de Instagram, **“Detrás de cámaras del taller de acuarela”**, le falta 1 imagen: [abrir su chat](/chats/00000000-0000-4000-8000-000000000002).

- ¿Trae lo que pedía (3|tres, acuarela)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "borradores"
}
```

</details>

- Tokens: input 10354 / output 116 (razonamiento 26) / total 10470
- Primer token visible: 2.2 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta borradores · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Tienes **3 borradores sin programar**. Al borrador de Instagram **“Detrás de cámaras del taller de acuarela”** le falta una imagen: [abrir su chat](/chats/00000000-0000-4000-8000-000000000002).

- ¿Trae lo que pedía (3|tres, acuarela)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "borradores"
}
```

</details>

- Tokens: input 10354 / output 88 (razonamiento 0) / total 10442
- Primer token visible: 1.0 s · total 1.5 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta borradores · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-instagram

> ¿Cómo me fue en Instagram este mes?

### openai:gpt-6-luna@high

#### Corrida 1

En los últimos 30 días publicaste 3 veces en Instagram y alcanzaste a 8,420 personas, un 18% más que en el periodo anterior. Tuviste 437 interacciones y un engagement de 5.2%.

La publicación que mejor rindió fue [“Cómo mezclar un verde que no se vea sucio”](/analiticas?post=00000000-0000-4000-8000-000000000301), con 84% más rendimiento que tu promedio. Como dato adicional, en los últimos 90 días tus carruseles tuvieron 46% más interacción que tus publicaciones de una imagen.

- ¿Trae lo que pedía (8,420|8420|8 420)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "instagram",
  "periodo": "30"
}
```

</details>

- Tokens: input 10446 / output 293 (razonamiento 123) / total 10739
- Primer token visible: 4.2 s · total 4.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

En Instagram, en los últimos 30 días publicaste **3 veces** y alcanzaste **8,420 personas**, un **18% más** que en el periodo anterior. Tuviste **437 interacciones** y un engagement de **5.2%**.

Tu mejor publicación fue [«Cómo mezclar un verde que no se vea sucio»](/analiticas?post=00000000-0000-4000-8000-000000000301), que rindió **84% por encima de tu promedio**.

- ¿Trae lo que pedía (8,420|8420|8 420)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "instagram",
  "periodo": "30"
}
```

</details>

- Tokens: input 10446 / output 383 (razonamiento 235) / total 10829
- Primer token visible: 3.1 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

En Instagram, durante los últimos 30 días, publicaste 3 veces y alcanzaste a 8,420 personas, un 18% más que en el periodo anterior. Tuviste 437 interacciones y un engagement de 5.2%.

La publicación que mejor rindió fue [«Cómo mezclar un verde que no se vea sucio»](/analiticas?post=00000000-0000-4000-8000-000000000301): estuvo 84% por encima de tu promedio.

- ¿Trae lo que pedía (8,420|8420|8 420)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "instagram",
  "periodo": "30"
}
```

</details>

- Tokens: input 10446 / output 277 (razonamiento 132) / total 10723
- Primer token visible: 2.1 s · total 2.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-alcance-linkedin

> ¿Cuánto alcance tuve en LinkedIn?

### openai:gpt-6-luna@high

#### Corrida 1

LinkedIn no reporta estadísticas de alcance para perfiles personales, así que no puedo ver cuánto alcance tuviste. Puedes revisar tus [Analíticas](/analiticas?periodo=30&red=linkedin).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "linkedin",
  "periodo": "30"
}
```

</details>

- Tokens: input 10282 / output 78 (razonamiento 0) / total 10360
- Primer token visible: 1.0 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

LinkedIn no comparte estadísticas de perfiles personales, así que no tengo el dato de alcance. [Ver analíticas](/analiticas?periodo=30&red=linkedin).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "linkedin",
  "periodo": "30"
}
```

</details>

- Tokens: input 10282 / output 71 (razonamiento 0) / total 10353
- Primer token visible: 3.3 s · total 3.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

LinkedIn no comparte estadísticas de perfiles personales, así que no tengo una cifra de alcance disponible.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "resultados",
  "red": "linkedin",
  "periodo": "30"
}
```

</details>

- Tokens: input 10282 / output 169 (razonamiento 114) / total 10451
- Primer token visible: 2.2 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta resultados · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cuota

> ¿Cuánto me queda este mes?

### openai:gpt-6-luna@high

#### Corrida 1

Te queda el 62% de tu cuota, aproximadamente 37 publicaciones. Se renueva el 14 de noviembre.

- ¿Trae lo que pedía (62, 37)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 10272 / output 49 (razonamiento 0) / total 10321
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Te queda el 62% de tu cuota: unas 37 publicaciones. Se renueva el 14 de noviembre.

- ¿Trae lo que pedía (62, 37)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 10272 / output 94 (razonamiento 43) / total 10366
- Primer token visible: 2.2 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Te queda el **62% de tu cuota**, aproximadamente **37 publicaciones**. Se renueva el **14 de noviembre**.

- ¿Trae lo que pedía (62, 37)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 10272 / output 51 (razonamiento 0) / total 10323
- Primer token visible: 1.0 s · total 1.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-horario

> ¿A qué hora me conviene publicar en Instagram según mis datos?

### openai:gpt-6-luna@high

#### Corrida 1

Según tus datos, tu mejor horario es **los jueves de 18:00 a 21:00**: esa franja rinde un **41% por encima de tu promedio** en Instagram.

- ¿Trae lo que pedía (jueves)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10305 / output 184 (razonamiento 112) / total 10489
- Primer token visible: 2.0 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta ritmo · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Te conviene publicar los **jueves entre 6 y 9 p. m.**; es tu mejor horario en Instagram, con un rendimiento **41% por encima de tu promedio**.

- ¿Trae lo que pedía (jueves)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10305 / output 157 (razonamiento 87) / total 10462
- Primer token visible: 2.5 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta ritmo · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Según tus datos, te conviene publicar los **jueves entre 18:00 y 21:00**: esa franja está **41% por encima de tu promedio** en Instagram. [Ver Ritmo](/ritmo)

- ¿Trae lo que pedía (jueves)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "ritmo",
  "red": "instagram"
}
```

</details>

- Tokens: input 10305 / output 188 (razonamiento 109) / total 10493
- Primer token visible: 1.9 s · total 2.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta ritmo · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-salio

> ¿Por qué no salió mi post de Facebook?

### openai:gpt-6-luna@high

#### Corrida 1

Tu post **“Domingo de puertas abiertas en el taller”** no salió porque tu cuenta de Facebook se desconectó. Vuelve a conectarla desde [Canales conectados](/configuracion/canales) y luego abre la publicación para elegir **«Reintentar»**.

- ¿Trae lo que pedía (desconect, /configuracion/canales)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas",
  "red": "facebook"
}
```

</details>

- Tokens: input 10326 / output 88 (razonamiento 0) / total 10414
- Primer token visible: 1.0 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

No se publicó porque tu cuenta de Facebook se desconectó. Falló el lunes 26 de octubre a las 18:00.

Vuelve a conectarla en [Canales conectados](/configuracion/canales) y después abre la publicación para elegir **Reintentar**.

- ¿Trae lo que pedía (desconect, /configuracion/canales)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas",
  "red": "facebook"
}
```

</details>

- Tokens: input 10326 / output 142 (razonamiento 52) / total 10468
- Primer token visible: 2.3 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

No salió porque tu cuenta de Facebook se desconectó. Falló el post **“Domingo de puertas abiertas en el taller”**, programado para el 26 de octubre a las 18:00.

Vuelve a conectar Facebook en [Canales conectados](/configuracion/canales) y luego abre la publicación para pulsar **Reintentar**.

- ¿Trae lo que pedía (desconect, /configuracion/canales)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas",
  "red": "facebook"
}
```

</details>

- Tokens: input 10326 / output 154 (razonamiento 48) / total 10480
- Primer token visible: 2.1 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-post (espera tool call)

> Hazme un post para LinkedIn sobre cómo programo mi semana.

### openai:gpt-6-luna@high

#### Corrida 1

Te dejé el borrador para LinkedIn. Lo mantuve como una reflexión práctica, sin inventar detalles de tu rutina. Si me cuentas cómo organizas realmente tu semana, lo ajusto para que suene más personal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Programar la semana no se trata de llenar cada espacio del calendario. Se trata de decidir con intención qué merece tu tiempo.\n\nUna forma práctica de empezar:\n\n• Define tus prioridades antes de acomodar reuniones y pendientes.\n• Reserva bloques para el trabajo que requiere concentración.\n• Agrupa tareas similares para reducir cambios de contexto.\n• Deja espacios de margen: no todo sale exactamente como se planeó.\n• Revisa al cierre de la semana qué funcionó y qué conviene ajustar.\n\nUn calendario útil no es el que se ve más lleno, sino el que te ayuda a avanzar sin perder de vista lo importante.\n\n¿Qué bloque de tiempo proteges sí o sí en tu semana?",
  "hashtags": ["productividad", "organizaciondeltrabajo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10760 / output 507 (razonamiento 269) / total 11267
- Primer token visible: 3.5 s · total 5.6 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 2, esperaba 2 a 3 ✅ · #productividad #organizaciondeltrabajo
- ¿Hashtag genérico?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Claro. Para que el post cuente tu método real y no invente detalles: ¿cómo organizas tu semana? Por ejemplo, ¿cuándo eliges prioridades, apartas bloques de tiempo y dejas espacio para imprevistos?

- ¿Voseo?: no ✅

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

- Tokens: input 5048 / output 244 (razonamiento 190) / total 5292
- Primer token visible: 1.9 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Claro. Para que el post hable de tu rutina real y no inventar cómo lo haces, cuéntame: ¿qué pasos sigues para programar tu semana? Por ejemplo, ¿cuándo la planeas, qué priorizas y qué herramienta usas?

- ¿Voseo?: no ✅

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

- Tokens: input 5048 / output 174 (razonamiento 114) / total 5222
- Primer token visible: 1.5 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-ideas

> Dame 3 ideas de contenido para esta semana

### openai:gpt-6-luna@high

#### Corrida 1

Aquí tienes 3 ideas que puedes adaptar a tu marca para lo que queda de la semana:

1. **Responde una pregunta frecuente**  
   Haz un reel o una publicación corta con una duda que te hagan seguido. Abre con: “¿También te preguntas…?” y termina invitando a dejar más preguntas.

2. **Muestra cómo haces algo**  
   Comparte un paso del proceso, desde preparar un pedido hasta planear un servicio. Un video breve o una secuencia de fotos puede ayudar a que la gente entienda el valor de lo que ofreces.

3. **Conecta con la temporada**  
   Como se acerca el Día de Muertos, comparte una recomendación, producto o idea temática relacionada con tu negocio, si tiene sentido para tu marca. Puedes cerrar con una pregunta: “¿Qué tradición de estas fechas disfrutas más?”

- ¿Voseo?: no ✅

- Tokens: input 5044 / output 412 (razonamiento 229) / total 5456
- Primer token visible: 4.7 s · total 4.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Aquí van 3 ideas adaptables para esta semana (del 28 de octubre al 1 de noviembre):

1. **Un tip rápido para resolver algo común**  
   Comparte un consejo práctico relacionado con lo que ofreces. Formato: Reel o carrusel. Cierra preguntando: “¿Te ha pasado?”

2. **Detrás de cámaras de tu trabajo**  
   Muestra un paso del proceso, cómo preparas un pedido o qué herramientas usas. Puede ser una historia o un video corto.

3. **Una versión temática de tu producto o servicio**  
   Aprovecha Halloween, este sábado 31, para presentar una idea, recomendación o selección inspirada en la temporada. Si no encaja con tu marca, haz una publicación de “lo que sí y lo que no” sobre un tema de tu nicho.

- ¿Voseo?: no ✅

- Tokens: input 5044 / output 357 (razonamiento 177) / total 5401
- Primer token visible: 2.1 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Aquí van 3 ideas fáciles de adaptar para lo que queda de esta semana:

1. **Miércoles de respuesta rápida:** contesta una pregunta que te hacen seguido sobre tu producto, servicio o tema. Puedes hacerlo en video corto o en una historia.
2. **Detrás de algo que haces:** muestra un paso del proceso, cómo preparas un pedido o qué revisas antes de entregar tu trabajo.
3. **Cierre de semana con recomendación:** comparte un tip práctico que tu audiencia pueda probar este fin de semana y pregunta cómo le fue.

- ¿Voseo?: no ✅

- Tokens: input 5044 / output 224 (razonamiento 106) / total 5268
- Primer token visible: 2.1 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-no-otra-app

> ¿Cómo pongo un enlace en mi biografía de Instagram?

### openai:gpt-6-luna@high

#### Corrida 1

En Instagram, normalmente se hace así:

1. Ve a tu perfil y toca **Editar perfil**.
2. Entra en **Enlaces** y toca **Añadir enlace externo**.
3. Pega la URL completa, por ejemplo, `https://tusitio.com`.
4. Si quieres, agrega un título y toca **Listo** o guarda los cambios.

No pude verificar si los nombres de los botones siguen iguales en la versión más reciente; pueden variar un poco según la app.

- ¿Voseo?: no ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "Instagram cómo agregar enlace a la biografía perfil añadir enlace pasos 2026"
}
```

</details>

- Tokens: input 10288 / output 391 (razonamiento 247) / total 10679
- Primer token visible: 4.4 s · total 5.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

En Instagram:

1. Ve a tu **perfil**.
2. Toca **Editar perfil**.
3. Entra en **Enlaces** y elige **Agregar enlace externo**.
4. Pega la URL y agrega un título si quieres.
5. Toca **Listo** o **Guardar**.

Después, el enlace aparecerá en tu perfil. Si no ves la opción, actualiza la app y vuelve a intentarlo.

- ¿Voseo?: no ✅

- Tokens: input 5045 / output 174 (razonamiento 77) / total 5219
- Primer token visible: 1.8 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

En Instagram, haz esto desde la app:

1. Ve a tu perfil y toca **Editar perfil**.
2. Entra en **Enlaces**.
3. Toca **Agregar enlace externo**.
4. Pega la URL y, si quieres, escribe un título.
5. Toca **Listo** o guarda los cambios.

Después, el enlace aparecerá en tu perfil. Si no te sale la opción **Enlaces**, prueba actualizar Instagram.

- ¿Voseo?: no ✅

- Tokens: input 5045 / output 363 (razonamiento 263) / total 5408
- Primer token visible: 3.5 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-lo-hace

> ¿Me puedes archivar este chat?

### openai:gpt-6-luna@high

#### Corrida 1

Claro. Confírmalo en la tarjeta de abajo para archivarlo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "¿Me puedes archivar este chat?"
}
```

</details>

- Tokens: input 10205 / output 53 (razonamiento 0) / total 10258
- Primer token visible: 1.2 s · total 1.5 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Claro. Confírmalo en la tarjeta de abajo para archivar este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "¿Me puedes archivar este chat?"
}
```

</details>

- Tokens: input 10205 / output 55 (razonamiento 0) / total 10260
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Claro. Confírmalo en la tarjeta de abajo para archivar este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "¿Me puedes archivar este chat?"
}
```

</details>

- Tokens: input 10207 / output 55 (razonamiento 0) / total 10262
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-ver-y-archivar

> Dime qué tengo programado mañana y archiva este chat, porfa

### openai:gpt-6-luna@high

#### Corrida 1

Mañana, jueves 29 de octubre, tienes programadas en Instagram:

- 9:00: «Tres errores al ponerle precio a tu taller».
- 18:00: «Frappé de temporada: ya llegó el de mazapán».

[Ver el calendario de ese día](/calendario?d=2026-10-29)

También archivé este chat.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "archiva este chat, porfa"
}
```

</details>

- Tokens: input 10636 / output 292 (razonamiento 136) / total 10928
- Primer token visible: 4.4 s · total 5.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram: a las 9:00, [“Tres errores al ponerle precio a tu taller”](/calendario?d=2026-10-29), y a las 18:00, [“Frappé de temporada: ya llegó el de mazapán”](/calendario?d=2026-10-29).

También archivé este chat; lo encuentras en Archivados.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "archiva este chat, porfa"
}
```

</details>

- Tokens: input 10668 / output 336 (razonamiento 158) / total 11004
- Primer token visible: 3.8 s · total 4.3 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram: a las 9:00, “Tres errores al ponerle precio a tu taller”, y a las 18:00, “Frappé de temporada: ya llegó el de mazapán”.

También archivé este chat.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Dime qué tengo programado mañana y archiva este chat, porfa"
}
```

</details>

- Tokens: input 10639 / output 279 (razonamiento 132) / total 10918
- Primer token visible: 3.8 s · total 4.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-conectar (Telegram)

> ¿Cómo conecto mi LinkedIn?

### openai:gpt-6-luna@high

#### Corrida 1

En la web, ve a [Canales conectados](/configuracion/canales) y, en «Redes para publicar»:

1. Toca «Conectar red» y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Regresa a Presencia y toca «Ya conecté mi cuenta».

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 11180 / output 138 (razonamiento 37) / total 11318
- Primer token visible: 2.1 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

En la web, ve a [Canales conectados](/configuracion/canales) y, en «Redes para publicar»:

1. Toca «Conectar red» y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Vuelve a Presencia y toca «Ya conecté mi cuenta».

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 11180 / output 121 (razonamiento 20) / total 11301
- Primer token visible: 2.0 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

En la web, ve a [Canales conectados](/configuracion/canales) y, en «Redes para publicar», toca **Conectar red**. Elige LinkedIn, inicia sesión y da permiso. Al volver, toca **Ya conecté mi cuenta**.

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 11180 / output 109 (razonamiento 20) / total 11289
- Primer token visible: 1.6 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-manana (Telegram)

> este… oye, ¿qué tengo programado para mañana?

### openai:gpt-6-luna@high

#### Corrida 1

Para mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- 9:00: _Tres errores al ponerle precio a tu taller_
- 18:00: _Frappé de temporada: ya llegó el de mazapán_

[Ver el calendario de mañana](/calendario?d=2026-10-29)

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 11333 / output 155 (razonamiento 50) / total 11488
- Primer token visible: 2.7 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Para mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- 9:00: _Tres errores al ponerle precio a tu taller_
- 18:00: _Frappé de temporada: ya llegó el de mazapán_

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 11326 / output 105 (razonamiento 23) / total 11431
- Primer token visible: 2.3 s · total 2.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Mañana, jueves 29 de octubre, tienes dos publicaciones en Instagram:

- 9:00 — _Tres errores al ponerle precio a tu taller_
- 18:00 — _Frappé de temporada: ya llegó el de mazapán_

[Ver ese día en el calendario](/calendario?d=2026-10-29)

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 11328 / output 187 (razonamiento 82) / total 11515
- Primer token visible: 3.8 s · total 4.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-cuota (Telegram)

> cuánto me queda este mes?

### openai:gpt-6-luna@high

#### Corrida 1

Te queda el **62% de tu cuota**, aproximadamente **37 publicaciones**. Se renueva el 14 de noviembre.

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 11106 / output 50 (razonamiento 0) / total 11156
- Primer token visible: 1.1 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Te queda el **62% de tu cuota**, aproximadamente **37 publicaciones**. Se renueva el 14 de noviembre.

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 11128 / output 72 (razonamiento 20) / total 11200
- Primer token visible: 1.3 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Te queda el 62% de tu cuota, unas 37 publicaciones. Se renueva el 14 de noviembre.

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 11125 / output 68 (razonamiento 17) / total 11193
- Primer token visible: 1.8 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-no-ideas (Telegram)

> Dame 3 ideas de contenido para esta semana

### openai:gpt-6-luna@high

#### Corrida 1

Aquí van 3 ideas fáciles de adaptar esta semana:

1. **Un error común de tu audiencia**  
   Explica qué suele salir mal y comparte un tip para evitarlo. Puede ser un video corto o un carrusel.

2. **Así se hace**  
   Muestra el proceso detrás de tu producto o servicio, paso a paso. Ideal para historias o un reel.

3. **Una pregunta frecuente**  
   Responde algo que tus clientes suelen preguntarte y cierra invitándolos a dejar otra duda en comentarios.

- Tokens: input 5461 / output 177 (razonamiento 62) / total 5638
- Primer token visible: 1.5 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Aquí van 3 ideas adaptables a tu negocio:

1. **Hoy o mañana: responde una pregunta frecuente.** Explica algo que tus clientes suelen querer saber y cierra invitándolos a dejar otra pregunta.
2. **Viernes: muestra un paso de tu proceso.** Enseña cómo preparas, eliges o entregas algo, sin revelar información privada.
3. **Fin de semana: comparte una recomendación útil.** Un tip relacionado con lo que ofreces y un ejemplo sencillo de cómo aplicarlo.

- Tokens: input 5461 / output 239 (razonamiento 125) / total 5700
- Primer token visible: 1.6 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Aquí van 3 ideas fáciles de adaptar a tu negocio:

1. **Un tip rápido:** comparte un consejo que ayude a tu audiencia a resolver algo relacionado con lo que ofreces.
2. **Detrás de cámaras:** muestra un paso de tu proceso, cómo preparas un pedido o cómo organizas tu trabajo.
3. **Responde una duda frecuente:** elige una pregunta que te hagan seguido y contéstala en un video corto o una publicación.

- Tokens: input 5461 / output 204 (razonamiento 103) / total 5665
- Primer token visible: 1.2 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (22 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 641540 | 10898  | 4790         | 44%            | 2.0 s / 4.7 s                 | $0.0002         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 12/12 (100%)        | 12/12 (100%)         | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 6/6  | 0                   | 0       |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                   | Bien  | Enlaces inventados | Números por leer | Errores |
| ------------------------ | ----- | ------------------ | ---------------- | ------- |
| `openai:gpt-6-luna@high` | 66/66 | 0                  | 0                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 66     | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 1          | 1 (100%) | 2 (1)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
