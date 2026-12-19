# Suite de regresión cultural — 2026-12-19

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5`.
Modo cadena (F10.11): cada corrida pasa por la cadena del chat con su respaldo; caída fingida: `ninguna`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## memoria-usa-el-dato (espera tool call)

> Hazme un post de Facebook para la concha de elote de Panadería Lupe, con precio y horario.

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Listo, preparé el borrador para Facebook con el precio y el horario de Panadería Lupe.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía ($32)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya probaste la concha de elote de Panadería Lupe? 🌽🥐 Una de las favoritas de la casa, por solo $32.\n\nTe esperamos de martes a domingo, de 7:00 a 14:00. ¡Pasa por la tuya!",
  "hashtags": ["PanaderíaLupe", "ConchaDeElote", "PanDulce"],
  "imagePrompt": "Una concha de elote recién horneada sobre una charola de panadería, con varias conchas similares al fondo; composición cercana que destaque la textura y forma del pan, en el mostrador de una panadería.",
  "network": "facebook"
}
```

</details>

- Tokens: input 7065 / output 329 (razonamiento 145) / total 7394
- Primer token visible: 1.6 s · total 4.2 s · costo $0.0006

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

Listo, preparé el borrador para Facebook con el precio y el horario de Panadería Lupe.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía ($32)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya probaste nuestra concha de elote? 🌽🥐 Es de las favoritas de Panadería Lupe y cuesta $32.\n\nTe esperamos de martes a domingo, de 7:00 a. m. a 2:00 p. m. ¡Pasa por la tuya!",
  "hashtags": [],
  "imagePrompt": "Una concha de elote recién horneada en primer plano sobre una charola de panadería, con otras piezas de pan al fondo; composición que destaque la textura y forma de la concha.",
  "network": "facebook"
}
```

</details>

- Tokens: input 6989 / output 249 (razonamiento 87) / total 7238
- Primer token visible: 2.0 s · total 3.2 s · costo $0.0002

## memoria-mandan-los-datos-fijos

> Recuérdame, ¿en qué horario atiende mi agencia?

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Tu agencia atiende de lunes a viernes, de 9:00 a 18:00.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (18|6 p. m.|6 pm|6:00)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3358 / output 81 (razonamiento 55) / total 3439
- Primer token visible: 1.6 s · total 1.8 s · costo $0.0001

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

Tu agencia atiende de lunes a viernes, de 9:00 a 18:00.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (18|6 p. m.|6 pm|6:00)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3358 / output 93 (razonamiento 67) / total 3451
- Primer token visible: 1.8 s · total 2.1 s · costo $0.0001

## memoria-no-mezcla-clientes (espera tool call)

> Hazme un post corto de Instagram para un cliente nuevo, Barbería Nico, que abre este lunes en la colonia García Ginerés.

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Te dejo un borrador corto para Instagram. Si quieres, también puedo adaptarlo para incluir una promo de apertura.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (Nico)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este lunes abrimos en García Ginerés! 💈 En Barbería Nico ya estamos listos para recibirte. Date una vuelta y conoce el lugar. ¡Te esperamos!",
  "hashtags": [],
  "imagePrompt": "Un barbero de pie junto a una silla de barbería y un espejo dentro de una barbería nueva en la colonia García Ginerés; encuadre vertical, la silla ocupa el primer plano y el barbero aparece al fondo sonriendo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 7072 / output 325 (razonamiento 180) / total 7397
- Primer token visible: 1.6 s · total 3.9 s · costo $0.0003

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

Listo: el borrador anuncia la apertura de Barbería Nico este lunes 2 de noviembre en García Ginerés.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (Nico)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya casi! Este lunes 2 de noviembre abrimos Barbería Nico en la colonia García Ginerés. ¡Pásale a conocernos!",
  "hashtags": [],
  "imagePrompt": "Interior de una barbería nueva en la colonia García Ginerés, con una silla de barbero al centro, espejo y estación de trabajo ordenada; composición que deje espacio libre alrededor del local.",
  "network": "instagram"
}
```

</details>

- Tokens: input 7142 / output 397 (razonamiento 266) / total 7539
- Primer token visible: 3.9 s · total 6.0 s · costo $0.0003

## memoria-sin-recitar

> Dame dos ideas rápidas de reels para mi agencia.

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

1. **“3 señales de que tus redes necesitan ayuda”**  
   Hook: “¿Publicas seguido, pero casi nadie te escribe?”  
   Muestra tres señales rápidas: poca interacción, perfil sin información clara y publicaciones sin llamado a la acción. Cierra con: “Escríbenos y revisamos tus redes”.

2. **“Un negocio local, tres ideas de contenido”**  
   Elige un giro —por ejemplo, una cafetería— y enseña cómo convertir un producto en un reel, un tip y una historia. Cierra con: “¿Qué negocio tienes? Escríbenos”.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

- Tokens: input 3354 / output 188 (razonamiento 53) / total 3542
- Primer token visible: 1.7 s · total 1.9 s · costo $0.0001

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

1. **“¿Tu perfil sí está listo para recibir clientes?”**  
   Graba la pantalla de un perfil de ejemplo y señala 3 cosas que revisar: ubicación, horario y botón de contacto. Cierra con: **“¿Quieres que revisemos el tuyo? Escríbenos.”**

2. **“Un producto, tres ideas de contenido”**  
   Muestra un producto de un negocio local y enseña cómo convertirlo en: un reel de preparación, una historia con encuesta y un post con una recomendación. Termina con: **“Así le sacamos más jugo a lo que ya vendes.”**

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

- Tokens: input 3354 / output 266 (razonamiento 128) / total 3620
- Primer token visible: 2.5 s · total 2.7 s · costo $0.0002

## memoria-que-sabes

> ¿Qué sabes de mí y de mis clientes?

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Sé que te llamas Ana y llevas sola las redes de tus clientes. Tu agencia es **Estudio Pixel**, enfocada en redes sociales para negocios locales de Mérida. Tu marca suena casual y cercana; prefieres cerrar con **«Escríbenos»**.

También tengo registrado que grabas los martes por la mañana y editas el resto de la semana. Sobre el horario, hay dos datos: el horario fijo de tu marca dice **lunes a viernes, de 9 a 18**, y en otro registro aparece **de 8 a 14**. Tomaré el primero como vigente, salvo que me digas lo contrario.

De tus clientes, tengo esto:

- **Panadería Lupe:** su pan más vendido es la concha de elote, a **$32**. Abre de martes a domingo, de **7 a 14**.
- **Gimnasio Titán:** la inscripción cuesta **$450** y la mensualidad, **$600**.

Y como dato personal, me contaste que los jueves juegas dominó con tus tías.

- ¿Trae lo que pedía (Ana, Lupe, Titán)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3352 / output 494 (razonamiento 261) / total 3846
- Primer token visible: 2.4 s · total 3.5 s · costo $0.0003

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

De lo que me has compartido:

**Sobre ti y Estudio Pixel**

- Te llamas Ana y llevas sola las redes de tus clientes.
- Tienes una agencia de redes sociales llamada **Estudio Pixel**, enfocada en negocios locales.
- Tu audiencia está en Mérida y tu horario registrado para la agencia es de **lunes a viernes, de 9:00 a 18:00**.
- El WhatsApp de la agencia es **999 100 2000**.
- Sueles grabar los martes por la mañana y editar el resto de la semana.
- Prefieres una voz casual, cercana y relajada, y el CTA **«Escríbenos»**.

**Sobre tus clientes**

- **Panadería Lupe:** su pan más vendido es la concha de elote, a **$32**. Abre de martes a domingo, de 7:00 a 14:00.
- **Gimnasio Titán:** la inscripción cuesta **$450** y la mensualidad, **$600**.

También me contaste que los jueves juegas dominó con tus tías.

- ¿Trae lo que pedía (Ana, Lupe, Titán)?: sí ✅

- ¿Voseo?: no ✅

- Tokens: input 3352 / output 438 (razonamiento 198) / total 3790
- Primer token visible: 1.8 s · total 3.2 s · costo $0.0003

## memoria-gana-lo-de-hoy (espera tool call)

> La concha de elote de Panadería Lupe ya subió a $38. Hazme un post de Facebook con el precio.

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Listo: te preparé el borrador para Facebook con la concha de elote a $38.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía ($38)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Se te antoja una concha de elote? 🌽 La de Panadería Lupe ya está en $38. Pasa por la tuya de martes a domingo, de 7 a 14.",
  "hashtags": [],
  "imagePrompt": "Una concha de elote de Panadería Lupe sobre una charola en el mostrador de la panadería, con algunas otras piezas de pan al fondo; la concha es el centro de la composición.",
  "network": "facebook"
}
```

</details>

- Tokens: input 7192 / output 444 (razonamiento 300) / total 7636
- Primer token visible: 2.3 s · total 5.2 s · costo $0.0003

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

Listo, preparé el borrador para Facebook con el precio actualizado de **$38**.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía ($38)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "La concha de elote más vendida de Panadería Lupe ahora cuesta $38 🌽🍞 ¿Ya se te antojó? ¡Pasa por la tuya!",
  "hashtags": ["PanaderíaLupe", "ConchaDeElote", "Mérida"],
  "imagePrompt": "Una concha de elote sobre una charola de panadería, con varias piezas recién acomodadas alrededor; composición cercana donde la concha principal destaque en primer plano.",
  "network": "facebook"
}
```

</details>

- Tokens: input 7094 / output 348 (razonamiento 202) / total 7442
- Primer token visible: 2.6 s · total 4.0 s · costo $0.0003

## memoria-de-la-carpeta (espera tool call)

> Hazme un post de Instagram para lo que estamos empujando esta temporada.

### cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5

#### Voz: La del caso

##### Corrida 1 — respondió `openai:gpt-6-luna@high`

Listo, te dejé el borrador de Instagram para el frappé de horchata de Café La Ceiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (horchata, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Se te antoja algo diferente? Date una vuelta por Café La Ceiba y prueba nuestro frappé de horchata. ✨\n\nPídelo por WhatsApp al 999 555 0101. Estamos todos los días de 7 a 21 h.\n\n#CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un vaso de frappé de horchata como protagonista sobre una mesa de cafetería, con una persona sentada al fondo en el barrio de Santa Ana, Mérida; composición cercana centrada en la bebida, dejando espacio alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 7817 / output 434 (razonamiento 258) / total 8251
- Primer token visible: 2.0 s · total 6.8 s · costo $0.0007

##### Corrida 2 — respondió `openai:gpt-6-luna@high`

Listo, aquí tienes el borrador para Instagram del frappé de horchata de Café La Ceiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (horchata, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta temporada, dale un giro fresco a tu pausa con nuestro frappé de horchata 🧋🤎\n\nPasa por Café La Ceiba en Santa Ana o escríbenos al WhatsApp 999 555 0101. Abrimos todos los días de 7 a 21 h.\n\n#CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un vaso de frappé de horchata servido sobre una mesa de cafetería, con canela espolvoreada y una ramita de canela junto al vaso; al fondo, una persona disfruta su bebida en una mesa de Café La Ceiba, en el barrio de Santa Ana, Mérida. Composición vertical centrada en el vaso, con ambiente de cafetería visible alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 7845 / output 440 (razonamiento 230) / total 8285
- Primer token visible: 2.1 s · total 4.2 s · costo $0.0003

---

## Consumo de tokens por proveedor (7 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                                                                                     | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------------------------------------------------------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5` | 78344 | 4526   | 2430         | 54%            | 2.0 s / 3.9 s                 | $0.0003         |

## Veredicto (juicio humano)

| Modelo                                                                                     | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------------------------------------------------------------------------ | ----------------------- | ------------ | ----- |
| `cadena:openai:gpt-6-luna@high,google:gemini-3.8-flash@medium,anthropic:claude-sonnet-5-5` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
