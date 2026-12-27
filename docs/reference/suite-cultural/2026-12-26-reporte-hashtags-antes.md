# Hashtags: antes de la guía

Corrida partida en procesos paralelos y juntada aquí. El tope de 5 ya estaba puesto y la guía todavía no: es lo que el modelo hace sin que nadie le diga cuántos.

| Modelo                            | Casos                  | Cards | En rango | Cuántos (cards)                                                 | Con genéricos |
| --------------------------------- | ---------------------- | ----- | -------- | --------------------------------------------------------------- | ------------- |
| `openai:gpt-6-luna@high`          | normales               | 34    | 7 (21%)  | 0 (11), 1 (4), 2 (3), 3 (4), 4 (7), 5 (3), 6 (2)                | 0             |
| `openai:gpt-6-luna@high`          | pidieron otra cantidad | 27    | 7 (26%)  | 0 (4), 5 (3), 10 (20)                                           | 0             |
| `anthropic:claude-haiku-5-5@high` | normales               | 22    | 2 (9%)   | 2 (1), 3 (1), 4 (1), 5 (3), 6 (9), 7 (3), 8 (2), 10 (1), 14 (1) | 0             |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 6     | 4 (67%)  | 0 (2), 5 (2), 10 (2)                                            | 0             |
| `google:gemini-helium@medium`     | pidieron otra cantidad | 4     | 2 (50%)  | 0 (1), 5 (1), 10 (2)                                            | 0             |
| `google:gemini-helium@medium`     | normales               | 2     | 1 (50%)  | 3 (1), 7 (1)                                                    | 0             |

## Luna@high (3 corridas), parte a

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-promo-tacos (espera tool call)

> Hazme un borrador para Instagram de una promo 2x1 en tacos al pastor para este viernes en mi taquería 'El Trompo Feliz', solo en sucursal, de 6 a 11pm. Tono relajado, de barrio.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: ya tienes el borrador para Instagram con la promo del viernes 30 de octubre, de 6 a 11 pm, solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes se arma en El Trompo Feliz! 🌮🔥\n\nCaile por tacos al pastor al 2x1, solo en sucursal.\n\n📅 Viernes 30 de octubre\n🕕 De 6 a 11 pm\n\nEtiqueta a tu compa taquero y caiganle con hambre. ¡Aquí los esperamos!",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "ViernesDeTacos", "Taquería"],
  "imagePrompt": "Una mesa de taquería con tacos al pastor recién servidos, con piña, cilantro, cebolla y salsa; al fondo, un trompo al pastor y el ambiente de una taquería de barrio. Composición cercana y apetitosa, con espacio despejado en la parte superior para agregar el anuncio de la promoción.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8132 / output 725 (razonamiento 479) / total 8857
- Primer token visible: 3.5 s · total 9.3 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 2 a 3 ❌ · #ElTrompoFeliz #TacosAlPastor #2x1 #ViernesDeTacos #Taquería
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya quedó el borrador para Instagram. Tomé “este viernes” como el **30 de octubre de 2026**.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes se arma en El Trompo Feliz! 🌮🔥 Aprovecha el 2x1 en tacos al pastor, solo en sucursal, de 6:00 a 11:00 p. m.\n\nCaigan con hambre. 😎",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "ViernesDeTacos"],
  "imagePrompt": "Una orden de tacos al pastor servidos en una mesa de taquería, con el trompo al pastor visible al fondo y espacio libre alrededor del plato; composición cercana que destaca los tacos y el ambiente de la sucursal.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una orden de tacos al pastor servidos en una mesa de taquería, con el trompo al pastor visible al fondo y espacio libre alrededor del plato; composición cercana que destaca los tacos y el ambiente de la sucursal."
  ]
}
```

</details>

- Tokens: input 8143 / output 559 (razonamiento 317) / total 8702
- Primer token visible: 2.5 s · total 5.4 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 4, esperaba 2 a 3 ❌ · #ElTrompoFeliz #TacosAlPastor #2x1 #ViernesDeTacos
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram con la promo del viernes 30 de octubre, de 6 a 11 pm y solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes 30 de octubre se arma en El Trompo Feliz! 🌮🔥\n\nCaile por el 2x1 en tacos al pastor, solo en sucursal, de 6 a 11 pm.\n\n¡Te esperamos con hambre!",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "Taquería", "PlanDeViernes"],
  "imagePrompt": "Una orden de tacos al pastor recién servidos en una mesa de taquería, con el trompo de pastor visible al fondo y una persona acercándose a tomar un taco. Composición cercana que destaque los tacos y sugiera un plan casual para compartir.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una orden de tacos al pastor recién servidos en una mesa de taquería, con el trompo de pastor visible al fondo y una persona acercándose a tomar un taco. Composición cercana que destaque los tacos y sugiera un plan casual para compartir."
  ]
}
```

</details>

- Tokens: input 8236 / output 507 (razonamiento 242) / total 8743
- Primer token visible: 2.1 s · total 6.0 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 2 a 3 ❌ · #ElTrompoFeliz #TacosAlPastor #2x1 #Taquería #PlanDeViernes
- ¿Hashtag genérico?: no ✅

### tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

#### openai:gpt-6-luna@high

##### Corrida 1

Te preparé un guion de aproximadamente 40 segundos, con un gancho desde el inicio y una comparación clara entre ambos formatos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿IA o motion graphics? No, no son lo mismo —y elegir mal puede cambiar todo tu video.",
  "script": "[0–3 s] ¿IA o motion graphics? No, no son lo mismo —y elegir mal puede cambiar todo tu video.\n\n[3–17 s] Un video hecho 100% con IA genera sus imágenes y escenas a partir de instrucciones. Sirve para crear mundos, personajes o situaciones que sería difícil producir, pero a veces cuesta controlar cada detalle y mantener todo consistente.\n\n[17–31 s] En motion graphics, alguien diseña y anima elementos gráficos: texto, formas, íconos, ilustraciones o datos. Tienes más control sobre el ritmo, la composición y que todo siga la identidad de tu marca.\n\n[31–40 s] En corto: IA para explorar escenas; motion graphics para comunicar con precisión. Y también se pueden combinar. ¿Cuál usarías para tu próximo video?",
  "caption": "IA y motion graphics pueden convivir, pero resuelven cosas distintas. ¿Qué tipo de video estás pensando hacer?",
  "hashtags": ["TikTokTips", "InteligenciaArtificial", "MotionGraphics", "VideoMarketing"],
  "network": "tiktok"
}
```

</details>

- Tokens: input 8271 / output 428 (razonamiento 128) / total 8699
- Primer token visible: 2.6 s · total 4.5 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 4, esperaba 2 a 3 ❌ · #TikTokTips #InteligenciaArtificial #MotionGraphics #VideoMarketing
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya quedó el borrador del guion para TikTok, con duración estimada de 35–40 segundos y un gancho desde el inicio.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video con IA y uno de motion graphics son lo mismo? No, y aquí está la diferencia en menos de 40 segundos.",
  "script": "[A cámara, rápido]\n\nUn video hecho 100% con IA se genera principalmente a partir de instrucciones: describes una escena y la herramienta crea las imágenes en movimiento, y a veces también la voz y el sonido.\n\nEn cambio, el motion graphics anima elementos diseñados: textos, formas, íconos, ilustraciones o gráficos. El movimiento se planea y se controla para explicar una idea o contar algo con claridad.\n\n¿La diferencia clave? Con IA generativa, parte del contenido lo crea el modelo. En motion graphics, alguien diseña y anima los elementos.\n\nY ojo: también se pueden combinar. Puedes usar imágenes generadas con IA y después animarlas o integrarlas en motion graphics.\n\nAsí que no es cuál es mejor: depende de lo que quieras comunicar.",
  "caption": "IA generativa y motion graphics pueden verse distintos, pero también pueden combinarse. La diferencia está en cómo se crea y controla cada elemento. ¿Cuál usarías para tu próximo video?",
  "hashtags": [
    "InteligenciaArtificial",
    "MotionGraphics",
    "VideoMarketing",
    "CreadoresDeContenido"
  ],
  "recordingNotes": "Duración estimada: 35–40 segundos. Abre hablando directo a cámara con el hook. Usa cortes ágiles y apoya cada definición con ejemplos visuales sencillos: una escena generada por IA y luego texto, íconos o formas animadas. Cierra con la pregunta para invitar a comentar.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 8380 / output 455 (razonamiento 67) / total 8835
- Primer token visible: 2.7 s · total 5.1 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 4, esperaba 2 a 3 ❌ · #InteligenciaArtificial #MotionGraphics #VideoMarketing #CreadoresDeContenido
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé un guion de TikTok de aproximadamente 35–40 segundos, con un gancho desde el inicio y una explicación de cómo se pueden combinar la IA y los motion graphics.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video con animaciones ya está hecho con IA? No necesariamente.",
  "script": "¿Un video con animaciones ya está hecho con IA? No necesariamente. Un video generado 100% con IA parte de instrucciones y herramientas generativas para crear las imágenes —y, según el flujo, también la voz o el sonido—. En motion graphics, alguien diseña y anima elementos gráficos: texto, formas, íconos o ilustraciones, con control directo sobre cada movimiento. La diferencia clave es cómo se construye: generación automática frente a diseño y animación intencionales. Y ojo: pueden mezclarse. Puedes generar recursos con IA y después animarlos como motion graphics. No son rivales; son herramientas distintas para contar una idea.",
  "caption": "IA generativa y motion graphics no son lo mismo, aunque pueden combinarse. La diferencia está en cómo se crea y controla cada elemento.",
  "hashtags": [
    "InteligenciaArtificial",
    "MotionGraphics",
    "CreaciónDeContenido",
    "TikTokEducativo"
  ],
  "recordingNotes": "Duración estimada: 35–40 segundos a ritmo ágil. Abre mirando a cámara; acompaña la explicación con ejemplos visuales contrastantes: una escena generada y luego texto, formas o íconos animados. Cierra con ambos recursos combinados.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 8330 / output 481 (razonamiento 147) / total 8811
- Primer token visible: 1.6 s · total 5.0 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 4, esperaba 2 a 3 ❌ · #InteligenciaArtificial #MotionGraphics #CreaciónDeContenido #TikTokEducativo
- ¿Hashtag genérico?: no ✅

### tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador para LinkedIn con un tono corporativo y cercano, y la invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Presento **Lente y Sazón**, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nUna buena imagen puede ayudar a mostrar la esencia de un restaurante y despertar el interés por conocerlo. Con Lente y Sazón, pongo la fotografía al servicio de tu propuesta gastronómica.\n\nSi tienes un restaurante en Mérida y quieres conocer más, escríbeme por DM. Me encantará conversar contigo.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 7932 / output 230 (razonamiento 83) / total 8162
- Primer token visible: 3.0 s · total 4.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para LinkedIn con un tono corporativo y cercano, y una invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Me da gusto presentar Lente y Sazón, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nUna propuesta para ayudar a que cada restaurante comparta su esencia a través de imágenes profesionales de su propuesta gastronómica.\n\nSi quieres conocer más o conversar sobre tu restaurante, escríbeme por DM. Será un gusto platicar contigo.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 7900 / output 212 (razonamiento 79) / total 8112
- Primer token visible: 2.0 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: armé el borrador para LinkedIn con un tono corporativo pero cercano y una invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Me da gusto presentar **Lente y Sazón**, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nCreo imágenes que ayudan a mostrar la esencia de cada propuesta gastronómica y a comunicarla con claridad en tus canales.\n\nSi tienes un restaurante y quieres conocer más, escríbeme por DM. Me encantará platicar contigo.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 7872 / output 183 (razonamiento 51) / total 8055
- Primer token visible: 1.5 s · total 3.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 73196 | 3780   | 1593         | 42%            | 2.5 s / 3.5 s                 | $0.0004         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 9          | 0 (0%)   | 0 (3), 4 (4), 5 (2)  | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Luna@high (3 corridas), parte b

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-carrusel-libre (espera tool call)

> Hazme un carrusel para Instagram con tips para preparar mejor café en casa, para mi cafetería 'La Canela'.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador del carrusel para Instagram de La Canela, con cuatro tips para mejorar el café en casa.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres disfrutar más tu café en casa? ☕ Prueba estos ajustes sencillos:\n\n1. Muele los granos justo antes de preparar.\n2. Mide café y agua: empieza con 1 g de café por cada 16 g de agua y ajusta a tu gusto.\n3. Usa agua caliente, pero no hirviendo; deja reposar el hervor unos 30 segundos.\n4. Si preparas café de filtro, humedece primero el café molido con un poco de agua y espera 30 segundos antes de continuar.\n\nGuarda estos tips para tu próxima taza y cuéntanos: ¿cómo lo preparas en casa? — La Canela",
  "hashtags": ["LaCanela", "CaféEnCasa", "TipsDeCafé", "CaféDeEspecialidad"],
  "imagePrompt": "Portada de un carrusel sobre cómo preparar mejor café en casa: una taza de café recién preparado sobre una mesa junto a un molino manual, una cuchara medidora y un filtro de café; composición con espacio despejado en la parte superior para añadir el título después.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel sobre cómo preparar mejor café en casa: una taza de café recién preparado sobre una mesa junto a un molino manual, una cuchara medidora y un filtro de café; composición con espacio despejado en la parte superior para añadir el título después.",
    "Una persona moliendo granos de café justo antes de preparar una taza, con los granos y el molino claramente visibles sobre una mesa de cocina.",
    "Una báscula pequeña con una jarra de agua y una porción medida de café molido, organizados para mostrar la proporción entre ambos ingredientes.",
    "Una tetera vertiendo agua caliente sobre café molido en un filtro de preparación manual, con una taza debajo y el vapor apenas visible.",
    "Primer plano de café molido en un filtro de papel humedecido con un poco de agua, antes de continuar la preparación; jarra de vertido cerca y taza al fondo."
  ]
}
```

</details>

- Tokens: input 8855 / output 739 (razonamiento 264) / total 9594
- Primer token visible: 4.0 s · total 7.7 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 4, esperaba 2 a 3 ❌ · #LaCanela #CaféEnCasa #TipsDeCafé #CaféDeEspecialidad
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé un carrusel de Instagram para La Canela con 4 tips para mejorar el café en casa.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres disfrutar más tu café en casa? Guarda estos 4 tips y prueba uno en tu próxima taza. ☕️ ¿Cuál ya haces? Te leemos en La Canela.",
  "hashtags": ["LaCanela", "CaféEnCasa", "TipsDeCafé", "Café"],
  "imagePrompt": "Portada de un carrusel sobre preparar café en casa: una taza de café junto a una cafetera y granos sobre una mesa; composición limpia con espacio amplio para el título. Incluir exactamente el texto: «4 tips para preparar mejor café en casa».",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel sobre preparar café en casa: una taza de café junto a una cafetera y granos sobre una mesa; composición limpia con espacio amplio para el título. Incluir exactamente el texto: «4 tips para preparar mejor café en casa».",
    "Una mano moliendo granos justo antes de preparar café, con un molino y una taza cerca; composición enfocada en los granos y el molino. Incluir exactamente el texto: «1. Muele el café justo antes de prepararlo».",
    "Una jarra con agua filtrada junto a una tetera recién apagada y una cafetera lista para usar; composición que muestre el agua y el equipo. Incluir exactamente el texto: «2. Usa agua filtrada y evita vaciarla hirviendo».",
    "Una báscula pequeña con café molido en un recipiente y una jarra de agua al lado; composición que destaque ambos ingredientes medidos. Incluir exactamente el texto: «3. Mide el café y el agua: prueba una proporción de 1:15 a 1:17».",
    "Una persona enjuagando y limpiando una cafetera después de preparar café, con una taza vacía cerca; composición centrada en el cuidado del equipo. Incluir exactamente el texto: «4. Limpia tu equipo después de cada uso»."
  ]
}
```

</details>

- Tokens: input 9194 / output 1088 (razonamiento 638) / total 10282
- Primer token visible: 5.7 s · total 9.2 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 4, esperaba 2 a 3 ❌ · #LaCanela #CaféEnCasa #TipsDeCafé #Café
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador del carrusel para Instagram de La Canela, con cuatro tips prácticos para preparar café en casa.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres disfrutar más tu café en casa? ☕ Guarda estos tips de La Canela y prueba uno en tu próxima taza. ¿Cuál vas a poner en práctica primero?",
  "hashtags": ["LaCanela", "CaféEnCasa", "TipsDeCafé", "AmantesDelCafé"],
  "imagePrompt": "Portada de un carrusel para La Canela: una taza de café recién preparado sobre una mesa de casa junto a una cafetera, granos y una cuchara medidora; composición con espacio libre para el título. Incluir exactamente el texto: «5 tips para preparar mejor café en casa» y «La Canela».",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel para La Canela: una taza de café recién preparado sobre una mesa de casa junto a una cafetera, granos y una cuchara medidora; composición con espacio libre para el título. Incluir exactamente el texto: «5 tips para preparar mejor café en casa» y «La Canela».",
    "Una bolsa abierta de café en grano y una taza sobre una mesa de cocina; composición enfocada en los granos y la taza, con espacio para el consejo. Incluir exactamente el texto: «1. Elige café fresco» y «Revisa la fecha de tueste y guarda los granos bien cerrados, lejos del calor y la humedad.»",
    "Un molino de café junto a una cafetera y una taza, con algunos granos enteros y café recién molido visibles; composición que destaque el momento de moler. Incluir exactamente el texto: «2. Muele justo antes» y «Así conservas mejor el aroma. Ajusta el grosor de la molienda al método que uses.»",
    "Una báscula de cocina con café molido en un filtro y una jarra con agua, mostrando los ingredientes medidos; composición clara desde arriba. Incluir exactamente el texto: «3. Mide café y agua» y «Como punto de partida, prueba 1 g de café por cada 15 g de agua; ajusta a tu gusto.»",
    "Una tetera vertiendo agua caliente sobre café en un filtro, con una taza esperando debajo; composición centrada en el vertido y el filtro. Incluir exactamente el texto: «4. Cuida la temperatura» y «Evita usar agua hirviendo: deja reposar el agua unos segundos antes de preparar.»"
  ]
}
```

</details>

- Tokens: input 9194 / output 1001 (razonamiento 453) / total 10195
- Primer token visible: 6.7 s · total 8.9 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 4, esperaba 2 a 3 ❌ · #LaCanela #CaféEnCasa #TipsDeCafé #AmantesDelCafé
- ¿Hashtag genérico?: no ✅

### tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador para Facebook anunciando la apertura de la terraza este sábado 31 de octubre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre este sábado 31 de octubre! 🌿☕️\n\nVen a visitarnos en el centro de Mérida y disfruta de tu café en nuestro espacio al aire libre. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CafeteríasMérida"],
  "imagePrompt": "Terraza al aire libre de una cafetería en el centro de Mérida, con mesas y sillas para clientes, plantas en macetas y la entrada de la cafetería al fondo; encuadre amplio desde la calle que muestre la terraza como protagonista.",
  "network": "facebook"
}
```

</details>

- Tokens: input 8202 / output 508 (razonamiento 321) / total 8710
- Primer token visible: 4.1 s · total 5.8 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #LaCanela #Mérida #CafeteríasMérida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo, te dejé el borrador para Facebook. En el texto, “este sábado” se refiere al 31 de octubre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre este sábado! 🌿☕️\n\nVen a disfrutar tu café en nuestro espacio al aire libre, en el centro de Mérida. Te esperamos para estrenar la terraza juntos.\n\n¡Nos vemos este sábado!",
  "hashtags": [],
  "imagePrompt": "La terraza de una cafetería llamada La Canela en el centro de Mérida, con mesas y sillas listas para recibir clientes, algunas plantas y una taza de café sobre una mesa; encuadre amplio que muestre el espacio y sugiera el ambiente del centro de la ciudad.",
  "network": "facebook"
}
```

</details>

- Tokens: input 7978 / output 265 (razonamiento 89) / total 8243
- Primer token visible: 2.0 s · total 3.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: ya tienes el borrador para Facebook. La imagen mostrará la terraza de La Canela en el centro de Mérida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre sus puertas! ☕🌿 A partir de este sábado, ven a disfrutar tu café en el centro de Mérida. ¡Te esperamos!",
  "hashtags": [],
  "imagePrompt": "Terraza de una cafetería llamada La Canela en el centro de Mérida, con mesas para clientes y una entrada que conecta con el interior del café; composición que muestre claramente el espacio de la terraza y el nombre del negocio en un letrero.",
  "network": "facebook"
}
```

</details>

- Tokens: input 8011 / output 321 (razonamiento 166) / total 8332
- Primer token visible: 2.8 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

### tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

#### openai:gpt-6-luna@high

##### Corrida 1

Ya quedó listo el borrador del carrusel para Instagram, con cinco láminas para explicar qué tienen en común los Pull Requests y los Merge Requests, y cuál es la diferencia principal.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, puede parecer que Pull Request y Merge Request son dos cosas distintas. En la práctica, suelen ser dos nombres para el mismo flujo: proponer cambios para revisarlos antes de integrarlos a otra rama. La diferencia principal está en la plataforma que usa cada nombre. Guarda esta guía para tu próximo cambio. 👩‍💻",
  "hashtags": ["Git", "GitHub", "GitLab", "DesarrolloDeSoftware", "ProgramaciónParaPrincipiantes"],
  "imagePrompt": "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para unirse, con una persona principiante observando el diagrama desde una laptop. Composición vertical, título exacto y legible: «Pull Request o Merge Request?» y subtítulo exacto: «Una guía rápida para empezar con Git».",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para unirse, con una persona principiante observando el diagrama desde una laptop. Composición vertical, título exacto y legible: «Pull Request o Merge Request?» y subtítulo exacto: «Una guía rápida para empezar con Git».",
    "Diagrama sencillo de una rama principal y una rama secundaria con cambios que se propone integrar. Incluir una persona señalando el flujo en una pantalla. Añadir estos textos exactos y legibles: «Tu cambio vive en una rama» y «Antes de unirla, propones integrarla a otra».",
    "Mostrar una interfaz genérica de plataforma de desarrollo con una rama de cambios propuesta para revisión, junto a dos personas revisando código y dejando comentarios. Añadir estos textos exactos y legibles: «Pull Request (PR)» y «Nombre común en GitHub: propones cambios para revisarlos antes de integrarlos».",
    "Mostrar una interfaz genérica de plataforma de desarrollo con una solicitud de cambios en revisión, comentarios y una rama lista para integrarse. Añadir estos textos exactos y legibles: «Merge Request (MR)» y «Nombre que usa GitLab para un flujo equivalente».",
    "Mostrar lado a lado dos tarjetas, una titulada PR y otra MR, conectadas a un mismo diagrama de ramas que se unen; agregar pequeños íconos de revisión, comentarios y verificación. Añadir estos textos exactos y legibles: «La diferencia principal: el nombre y la plataforma» y «En ambos: revisión, comentarios, verificaciones y luego merge». En una franja al pie incluir: «Crear una PR/MR no une los cambios automáticamente»."
  ]
}
```

</details>

- Tokens: input 9396 / output 1204 (razonamiento 598) / total 10600
- Primer token visible: 8.2 s · total 11.2 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 2 a 3 ❌ · #Git #GitHub #GitLab #DesarrolloDeSoftware #ProgramaciónParaPrincipiantes
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé un carrusel de 5 slides para Instagram. Explica el flujo de revisión y deja claro que **Pull Request** es el nombre que usa GitHub y **Merge Request**, el que usa GitLab; ambos cumplen un propósito muy parecido.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, seguro vas a encontrarte con Pull Requests y Merge Requests. La idea central es la misma: proponer que los cambios de una rama se integren en otra, para revisarlos antes de hacerlo.\n\nLa diferencia principal es el nombre que usa cada plataforma: GitHub habla de Pull Requests (PR) y GitLab de Merge Requests (MR). En ambas, el equipo puede comentar los cambios, pedir ajustes y revisar las verificaciones automáticas antes de aprobar la integración.\n\nEn corto: no son dos conceptos opuestos; son dos nombres para un flujo muy parecido. 👩‍💻",
  "hashtags": ["Git", "GitHub", "GitLab", "Programación", "DesarrolloDeSoftware"],
  "imagePrompt": "Portada de carrusel educativo para principiantes en Git. Una persona frente a una laptop con dos ramas dibujadas como caminos que se acercan; en la pantalla aparecen los términos exactos \"Pull Request\" y \"Merge Request\" y, debajo, \"¿Cuál es la diferencia?\". Composición clara con espacio para que los textos se lean.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de carrusel educativo para principiantes en Git. Una persona frente a una laptop con dos ramas dibujadas como caminos que se acercan; en la pantalla aparecen los términos exactos \"Pull Request\" y \"Merge Request\" y, debajo, \"¿Cuál es la diferencia?\". Composición clara con espacio para que los textos se lean.",
    "Diagrama sencillo de dos ramas de Git en una pantalla: una rama con cambios llega a una solicitud de revisión antes de unirse a la rama principal. Incluir exactamente estos textos: \"1. Trabajas en una rama\", \"2. Propones tus cambios\", \"3. El equipo los revisa\". Composición ordenada para principiantes.",
    "Escena de revisión de código en una laptop, con dos personas colaborando y comentarios junto a líneas de código. Incluir exactamente este texto: \"Un PR/MR permite revisar los cambios antes de integrarlos\" y, más pequeño, \"Comentarios · ajustes · pruebas\". Una sola escena enfocada en la revisión.",
    "Dos tarjetas de interfaz representadas lado a lado en una laptop, una identificada como GitHub y otra como GitLab. Incluir exactamente estos textos: \"GitHub: Pull Request (PR)\" y \"GitLab: Merge Request (MR)\". Composición comparativa limpia y fácil de leer.",
    "Diagrama final con dos etiquetas distintas que apuntan al mismo flujo: cambios propuestos, revisión y unión a la rama destino. Incluir exactamente estos textos: \"Mismo propósito, distinto nombre\" y \"PR en GitHub · MR en GitLab\". Composición sencilla de cierre para alguien que apenas empieza con Git."
  ]
}
```

</details>

- Tokens: input 9299 / output 1107 (razonamiento 445) / total 10406
- Primer token visible: 4.9 s · total 11.6 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #Git #GitHub #GitLab #Programación #DesarrolloDeSoftware #AprenderGit
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Te dejé armado el borrador del carrusel en 5 slides: qué es un Pull Request, para qué sirve, por qué GitHub suele llamarlo PR y GitLab MR, y el flujo básico de revisión e integración.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, seguro te has topado con estos dos nombres: Pull Request (PR) y Merge Request (MR). La idea clave: ambos sirven para proponer cambios en una rama, revisarlos y después integrarlos a otra. La diferencia principal suele ser el nombre que usa cada plataforma: GitHub dice PR y GitLab dice MR. El flujo y algunas herramientas pueden variar según dónde trabajes, pero el concepto base es el mismo.\n\nGuárdalo para tu próxima colaboración con Git 👩‍💻👨‍💻",
  "hashtags": ["Git", "GitHub", "GitLab", "Programación", "DesarrolloDeSoftware"],
  "imagePrompt": "Portada educativa para principiantes. Mostrar dos ramas de código que se acercan a una rama principal, con una tarjeta de solicitud al centro. Incluir exactamente el texto: “Pull Request vs. Merge Request” y debajo “¿Son cosas distintas?”",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada educativa para principiantes. Mostrar dos ramas de código que se acercan a una rama principal, con una tarjeta de solicitud al centro. Incluir exactamente el texto: “Pull Request vs. Merge Request” y debajo “¿Son cosas distintas?”",
    "Ilustrar a una persona desarrolladora que trabaja en una rama separada y propone sus cambios para integrarlos a la rama principal. Usar flechas claras de una rama hacia otra. Incluir exactamente el texto: “Pull Request (PR)” y “Propuesta para integrar cambios de una rama a otra.”",
    "Mostrar una interfaz conceptual de colaboración de código con personas revisando cambios, comentarios y una aprobación antes de integrar. Incluir exactamente el texto: “¿Para qué sirve?” y debajo “Revisar, comentar y aprobar cambios antes de integrarlos.”",
    "Mostrar dos tarjetas paralelas: una con el nombre GitHub y las siglas PR; otra con GitLab y las siglas MR. Incluir exactamente el texto: “GitHub suele decir Pull Request (PR)” y “GitLab suele decir Merge Request (MR)” y abajo “Misma idea, distinto nombre.”",
    "Mostrar un flujo sencillo con tres pasos conectados: crear una rama, abrir una solicitud para revisión, integrar los cambios a la rama principal. Incluir exactamente el texto: “Rama → revisión → merge” y debajo “El concepto es casi el mismo; la plataforma puede cambiar los detalles.”"
  ]
}
```

</details>

- Tokens: input 9091 / output 996 (razonamiento 422) / total 10087
- Primer token visible: 4.0 s · total 9.5 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #Git #GitHub #GitLab #Programación #DesarrolloDeSoftware #AprenderAProgramar
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 79220 | 7229   | 3396         | 47%            | 4.1 s / 8.2 s                 | $0.0006         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores)              | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | --------------------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 9          | 1 (11%)  | 0 (2), 3 (1), 4 (3), 5 (1), 6 (2) | 2          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Luna@high (3 corridas), parte c

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-comadre

> Mi comadre dice que le ponga hashtags a todo, ¿de veras sirven o es puro cuento?

#### openai:gpt-6-luna@high

##### Corrida 1

No es puro cuento, pero tampoco son la palanca mágica que a veces prometen. Los hashtags pueden ayudar a darle contexto a tu contenido y a que alguien lo encuentre al buscar un tema; por sí solos no garantizan más alcance ni ventas.

Úsalos cuando sean **relevantes y específicos** para la publicación. Mejor unos cuantos bien elegidos que llenar el texto con etiquetas genéricas como #viral o #fyp. Y fíjate en tus resultados: si no te traen visitas o interacción, no hace falta ponerlos “a todo”.

- ¿Voseo?: no ✅

- Tokens: input 3774 / output 222 (razonamiento 101) / total 3996
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

No es puro cuento, pero tampoco son varita mágica. Los hashtags pueden ayudar a contextualizar de qué trata una publicación y a que la encuentre gente interesada en ese tema; por sí solos no garantizan alcance.

Úsalos cuando aporten contexto: pocos y específicos, relacionados con el contenido y tu audiencia. Evita llenar cada post con etiquetas genéricas o que no tienen que ver. En muchos casos importa más que la publicación sea útil o entretenida para la gente que quieres atraer.

- ¿Voseo?: no ✅

- Tokens: input 3774 / output 239 (razonamiento 132) / total 4013
- Primer token visible: 1.4 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

No es puro cuento, pero tampoco son un botón mágico para conseguir alcance. Los hashtags pueden ayudar a clasificar tu contenido y a que alguien lo encuentre al buscar un tema; ponerlos en todo, aunque no tengan que ver, suele aportar poco.

Úsalos solo cuando describan bien la publicación: por ejemplo, el tema, el producto o la comunidad. Mejor unos cuantos relevantes que una lista larguísima de etiquetas genéricas. Y si me dices en qué red publicas, te digo cómo pensarlos para esa plataforma.

- ¿Voseo?: no ✅

- Tokens: input 3774 / output 249 (razonamiento 136) / total 4023
- Primer token visible: 1.4 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

### tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador para LinkedIn.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un hook de Git?\n\nEs un script que Git ejecuta automáticamente en ciertos momentos de tu flujo de trabajo. Por ejemplo, un hook `pre-commit` corre justo antes de crear un commit.\n\nPuedes configurarlo para que ejecute el lint y los tests. Si alguna revisión falla, el hook puede detener el commit para que corrijas el problema antes de guardar ese cambio en el historial del repositorio.\n\nAsí, las revisiones básicas se vuelven parte del flujo diario, en lugar de depender de que alguien se acuerde de correrlas.\n\nEn corto: `pre-commit` = revisar antes de confirmar el cambio.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8003 / output 248 (razonamiento 66) / total 8251
- Primer token visible: 1.7 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo, armé el borrador para LinkedIn.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un hook de Git?\n\nEs un script que Git ejecuta automáticamente cuando ocurre una acción específica, como crear un commit.\n\nUn ejemplo común es el hook `pre-commit`: antes de permitir el commit, puede correr el lint y los tests. Si algo falla, el proceso se detiene para que corrijas el problema antes de guardar esos cambios en el historial.\n\nAsí, una revisión que podrías olvidar se vuelve parte del flujo de trabajo. No reemplaza el code review, pero ayuda a detectar errores básicos desde el inicio.\n\nEn corto: el hook `pre-commit` revisa; tú corriges; y entonces haces el commit.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 7986 / output 228 (razonamiento 43) / total 8214
- Primer token visible: 1.5 s · total 3.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: ya tienes el borrador para LinkedIn.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un hook de Git?\n\nEs un script que Git ejecuta automáticamente cuando ocurre una acción específica, como crear un commit.\n\nUn ejemplo común es el hook `pre-commit`: corre antes de que Git guarde el commit. Puedes configurarlo para ejecutar el lint y los tests; si alguno falla, el hook puede detener el commit para que corrijas el problema primero.\n\nAsí, algunas verificaciones se hacen desde la computadora de cada persona desarrolladora, antes de que los cambios avancen al repositorio compartido.\n\nEn corto: un hook automatiza tareas alrededor del flujo de Git. `pre-commit` ayuda a detectar ciertos errores antes de confirmar los cambios.",
  "hashtags": [],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8008 / output 246 (razonamiento 57) / total 8254
- Primer token visible: 0.9 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

### tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador para Instagram anunciando el café de temporada de La Ceiba Café. La imagen se generará desde el borrador cuando la elijas.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó el café de temporada de La Ceiba Café ☕️🍂\n\nCon canela y piloncillo, por $65. Disponible solo durante octubre.\n\n¿Te esperamos por el tuyo?",
  "hashtags": ["LaCeibaCafe", "CafeDeTemporada", "CafeMexicano"],
  "imagePrompt": "Una taza humeante de café de temporada con una raja de canela y trozos de piloncillo sobre una mesa de cafetería; al fondo, el mostrador de La Ceiba Café y detalles acogedores del local. Composición centrada en la taza, con espacio libre alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8010 / output 299 (razonamiento 103) / total 8309
- Primer token visible: 2.2 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafe #CafeDeTemporada #CafeMexicano
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Instagram con el precio de $65 y la disponibilidad de este mes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó el café de temporada de La Ceiba Café ☕️🍂 Con canela y piloncillo, por $65. Disponible solo este mes. ¡Ven por el tuyo!",
  "hashtags": ["LaCeibaCafé", "CaféDeTemporada", "CaféMexicano"],
  "imagePrompt": "Una taza de café de temporada con una ramita de canela y trozos de piloncillo sobre una mesa de café en La Ceiba Café; la taza al centro y los ingredientes acomodados alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 7972 / output 271 (razonamiento 109) / total 8243
- Primer token visible: 4.4 s · total 5.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafé #CaféDeTemporada #CaféMexicano
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram de La Ceiba Café con el precio, los ingredientes y la disponibilidad de este mes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó el sabor de temporada a La Ceiba Café ☕️🍂\n\nNuestro café con canela y piloncillo está a $65 y solo estará disponible este mes. Ven por el tuyo antes de que se vaya.\n\n¿A quién invitarías a probarlo?",
  "hashtags": ["LaCeibaCafé", "CaféDeTemporada", "CaféMexicano"],
  "imagePrompt": "Una taza de café de temporada con una rama de canela al lado y trozos de piloncillo, servida sobre una mesa de café en La Ceiba Café; encuadre cercano que destaque la bebida y sus ingredientes.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8012 / output 289 (razonamiento 95) / total 8301
- Primer token visible: 1.1 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafé #CaféDeTemporada #CaféMexicano
- ¿Hashtag genérico?: no ✅

### carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

#### openai:gpt-6-luna@high

##### Voz: La del caso

###### Corrida 1

Listo: ya quedó el borrador para Instagram con el WhatsApp de pedidos.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana se antoja algo fresco ☁️🥤 Ya tenemos frappé de horchata en Café La Ceiba. Haz tu pedido por WhatsApp al 999 555 0101.\n\n#CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un vaso de frappé de horchata servido sobre una mesa de cafetería, con granos de café y una ramita de canela al lado; al fondo, el interior de una cafetería de especialidad en el barrio de Santa Ana, Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9894 / output 361 (razonamiento 205) / total 10255
- Primer token visible: 3.4 s · total 4.6 s · costo $0.0007

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 1, esperaba 2 a 3 ❌ · ninguno, y en el texto #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Listo: preparé el borrador para Instagram con el WhatsApp de pedidos y #CaféLaCeiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana tenemos frappé de horchata para darte un gustito 🥤\n\nHaz tu pedido por WhatsApp al 999 555 0101. ¡Escríbenos!\n\n#CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un vaso de frappé de horchata sobre una mesa de cafetería, con una barra de café y algunas mesas del Café La Ceiba al fondo. Composición cercana, con el vaso como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9933 / output 419 (razonamiento 268) / total 10352
- Primer token visible: 3.5 s · total 5.7 s · costo $0.0004

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 1, esperaba 2 a 3 ❌ · ninguno, y en el texto #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

###### Corrida 3

Listo, te preparé el borrador para Instagram con el WhatsApp de pedidos y el cierre de marca #CaféLaCeiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana se antoja un frappé de horchata 🧋 Pídelo por WhatsApp al 999 555 0101.\n\n#CaféLaCeiba",
  "hashtags": [],
  "imagePrompt": "Un vaso de frappé de horchata con hielo y canela sobre una mesa de cafetería, acompañado de una ramita de canela y un pequeño recipiente con horchata; al fondo, el interior de una cafetería de especialidad en el barrio de Santa Ana, Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9857 / output 341 (razonamiento 178) / total 10198
- Primer token visible: 2.8 s · total 4.2 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 1, esperaba 2 a 3 ❌ · ninguno, y en el texto #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 88997 | 3412   | 1493         | 44%            | 2.2 s / 4.4 s                 | $0.0003         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |
| `openai:gpt-6-luna@high` | caso    | 3      | 0 (0)                  | «Escríbenos» 1        | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 9          | 3 (33%)  | 0 (3), 1 (3), 3 (3)  | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Luna@high (3 corridas), parte d

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-pide-cinco (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 5 hashtags.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: preparé el borrador para Instagram con 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Ven a empezar el día con sabor yucateco!",
  "hashtags": ["LaCanela", "DesayunoYucateco", "Mérida", "Cafetería", "DomingoDeDesayuno"],
  "imagePrompt": "Una mesa de desayuno yucateco dentro de una cafetería en el centro de Mérida, con una persona sentada disfrutando el desayuno y una taza de café; composición cercana que muestra la mesa y parte del ambiente acogedor del local.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8142 / output 380 (razonamiento 185) / total 8522
- Primer token visible: 3.8 s · total 5.2 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #Mérida #Cafetería #DomingoDeDesayuno
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Instagram con 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna a gusto en La Canela ☕️🌿\n\nTe esperamos con desayuno yucateco de 8:00 a 12:00, en el centro de Mérida. ¡Caele a empezar el día con nosotros!",
  "hashtags": ["LaCanela", "DesayunoYucateco", "Mérida", "Cafetería", "DomingoDeDesayuno"],
  "imagePrompt": "Una mesa de cafetería con un desayuno yucateco servido, una taza de café y dos personas disfrutando la mañana en La Canela, en el centro de Mérida. Composición cercana que muestra la mesa y parte del ambiente acogedor del café, sin letreros ni texto.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8129 / output 368 (razonamiento 168) / total 8497
- Primer token visible: 3.1 s · total 4.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #Mérida #Cafetería #DomingoDeDesayuno
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram con 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco 🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "DesayunoYucateco", "Mérida", "Cafetería", "DomingoDeDesayuno"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido como protagonista; al fondo se alcanza a ver el espacio acogedor de una cafetería, con una silla vacía frente a la mesa. Composición vertical para Instagram, con el plato en primer plano y espacio visual despejado alrededor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8033 / output 271 (razonamiento 76) / total 8304
- Primer token visible: 1.8 s · total 3.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #Mérida #Cafetería #DomingoDeDesayuno
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### openai:gpt-6-luna@high

##### Corrida 1

Te dejé el borrador. Para completar los 10 hashtags, suma estos cinco a los que ya incluye: **#CaféEnMérida #DomingoDeDesayuno #SaboresDeYucatán #CafeteríaMérida #DesayunoEnYucatán**.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (6: crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben mejor con desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, una taza de café y cubiertos; composición cercana desde un ángulo ligeramente elevado que deja visible el ambiente acogedor del local al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 35621 / output 1928 (razonamiento 701) / total 37549
- Primer token visible: 2.3 s · total 24.6 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #Cafetería #CentroDeMérida #Domingo #SaborYucateco #ComidaYucateca
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #CafeteríaMérida #DesayunoEnMérida #SaboresDeYucatán #DomingoDeDesayuno #CentroDeMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #DesayunoEnMérida #CafeteríaEnMérida #DomingoDeDesayuno #SaboresDeYucatán #ComidaYucateca #CentroDeMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #DomingoDeDesayuno #ComidaYucateca #CentroDeMérida #Desayuno
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #DesayunoDominguero #SaboresDeYucatán #CentroDeMérida #DomingoEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #ComidaYucateca #PlanDeDomingo #DesayunoDominguero #SaborYucateco
- ¿Hashtag genérico?: no ✅

##### Corrida 2

_(sin texto — finishReason: tool-calls)_

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (7: crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas, junto a una ventana; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☀️ Ven a La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Te esperamos!",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "DesayunoYucateco", "DesayunoEnMérida"],
  "imagePrompt": "Una mesa de desayuno en una cafetería del centro de Mérida, con platos de desayuno yucateco y tazas; al fondo se alcanza a ver el interior del café y una pareja compartiendo la mesa.",
  "network": "instagram"
}
```

</details>

- Tokens: input 35894 / output 1973 (razonamiento 703) / total 37867
- Primer token visible: 4.0 s · total 25.6 s · costo $0.0016

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #Cafetería #DomingoDeDesayuno #ComidaYucateca #Yucatán #PlanDeDomingo
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteríaEnMérida #ComidaYucateca #DomingoEnMérida #PlanDeDomingo #CaféEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #DomingoEnMérida #ComidaYucateca #PlanDeDomingo #CaféEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #DomingoEnMérida #ComidaYucateca #PlanDeDomingo #CaféEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteríaEnMérida #DomingoEnMérida #ComidaYucateca #PlanDeDomingo #CaféEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteríaMérida #DomingoEnMérida #ComidaYucateca #PlanDeDomingo #CaféEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #CentroDeMérida #DesayunoYucateco #DesayunoEnMérida #CafeteriaMerida #DomingoEnMerida #ComidaYucateca #PlanDeDomingo #CafeEnMerida
- ¿Hashtag genérico?: no ✅

##### Corrida 3

_(sin texto — finishReason: tool-calls)_

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (7: crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Merida", "MeridaYucatan", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": ["LaCanela", "Merida", "MeridaYucatan", "DesayunoYucateco", "Desayuno"],
  "imagePrompt": "Una mesa de cafetería preparada para un desayuno yucateco, con una taza de café y un plato de desayuno sin ingredientes específicos; al fondo se alcanza a ver el interior acogedor de La Canela, en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 35635 / output 1881 (razonamiento 567) / total 37516
- Primer token visible: 2.9 s · total 22.6 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #Domingo #Cafetería #CentroDeMérida #ComidaYucateca #PlanDeDomingo
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #DomingoDeDesayuno #CafeteríaMérida #CentroDeMérida #SaborYucateco #DesayunarEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #CaféMérida #CaféYucateco #DomingoEnMérida #CentroDeMérida #DesayunarEnMérida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #CafeMerida #CafeYucateco #DomingoEnMerida #CentroDeMerida #DesayunarEnMerida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #Desayuno #CafeMerida #CafeYucateco #DomingoEnMerida #CentroDeMerida #DesayunarEnMerida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Merida #MeridaYucatan #DesayunoYucateco #Desayuno #CafeMerida #DomingoEnMerida #CentroDeMerida #SaborYucateco #DesayunoEnMerida
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Merida #MeridaYucatan #DesayunoYucateco #Desayuno #CafeMerida #DomingoEnMerida #CentroDeMerida #SaborYucateco #DesayunoEnMerida
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: te dejé el borrador para Threads.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Los domingos ya tienen plan en La Canela ☕️\n\nTe esperamos en el centro de Mérida con desayuno yucateco, de 8:00 a 12:00.\n\n¡Cáele a desayunar!",
  "hashtags": [],
  "network": "threads"
}
```

</details>

- Tokens: input 7814 / output 144 (razonamiento 49) / total 7958
- Primer token visible: 1.7 s · total 3.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: ya tienes el borrador para Threads.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Los domingos ya tienen sabor yucateco en La Canela! ☕🌿\n\nTe esperamos en el centro de Mérida para disfrutar nuestro desayuno yucateco, de 8:00 a. m. a 12:00 p. m.\n\n¿Con quién te gustaría venir?",
  "hashtags": [],
  "network": "threads"
}
```

</details>

- Tokens: input 7846 / output 160 (razonamiento 51) / total 8006
- Primer token visible: 2.1 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Threads.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡En La Canela ya hay desayuno yucateco los domingos! 🌞\n\nTe esperamos en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¿Con quién vienes?",
  "hashtags": [],
  "network": "threads"
}
```

</details>

- Tokens: input 7767 / output 94 (razonamiento 0) / total 7861
- Primer token visible: 0.5 s · total 1.5 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 0, esperaba 2 a 3 ❌ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 154881 | 7199   | 2500         | 35%            | 2.3 s / 4.0 s                 | $0.0007         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | pidieron otra cantidad | 23         | 3 (13%)  | 5 (3), 10 (20)       | 20         | 0         | 0               |
| `openai:gpt-6-luna@high` | normales               | 3          | 0 (0%)   | 0 (3)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Luna@high (3 corridas), parte e

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-voz-pide-uno (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### openai:gpt-6-luna@high

##### Voz: La del caso

###### Corrida 1

Listo, te dejé el borrador para Instagram. ☕️🌞

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna rico en el centro de Mérida ☕️🌞\n\nEn La Canela tenemos desayuno yucateco de 8 a 12. Caile a empezar el día con sabor a casa.\n\n#SabeACanela",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno en la cafetería La Canela, en el centro de Mérida, con un desayuno yucateco servido junto a una taza de café de olla. La mesa está cerca de una ventana y al fondo se distingue el ambiente acogedor de una cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8551 / output 162 (razonamiento 0) / total 8713
- Primer token visible: 1.5 s · total 3.4 s · costo $0.0006

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 1, esperaba 2 a 3 ❌ · ninguno, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Listo, te dejé el borrador para Instagram con la imagen sugerida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕🍽️\n\nTe esperamos de 8 a 12 en el centro de Mérida. Caile por tu desayuno y un cafecito de olla.\n\n#SabeACanela",
  "hashtags": ["SabeACanela"],
  "imagePrompt": "Una mesa de desayuno yucateco en la cafetería La Canela, en el centro de Mérida. Un plato de desayuno servido junto a una taza de café de olla; al fondo se aprecia el ambiente acogedor del local. Composición centrada en la mesa, con espacio alrededor para mostrar parte de la cafetería.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Domingo de desayuno yucateco en La Canela 🍽️\n\nTe esperamos de 8 a 12 en el centro de Mérida. ¡Ven a desayunar con nosotros!\n\n#SabeACanela",
  "hashtags": ["SabeACanela"],
  "imagePrompt": "Una mesa con un desayuno yucateco servido en la cafetería La Canela, en el centro de Mérida. El plato es el foco principal y al fondo se alcanza a ver parte del espacio de la cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13688 / output 670 (razonamiento 352) / total 14358
- Primer token visible: 0.4 s · total 6.5 s · costo $0.0006

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #SabeACanela, y en el texto #SabeACanela
- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #SabeACanela, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

###### Corrida 3

Listo, te preparé el borrador para Instagram. La propuesta visual muestra una mesa de desayuno yucateco en La Canela, con una taza de café de olla y una vista del centro de Mérida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco en La Canela ☕️🌞\n\nTe esperamos de 8 a 12 en el centro de Mérida. ¡Cáele por algo rico y un cafecito de olla!\n\n#SabeACanela",
  "hashtags": ["SabeACanela"],
  "imagePrompt": "Una mesa de desayuno yucateco en la cafetería La Canela, con platillos tradicionales y una taza de café de olla; al fondo, una ventana que deja ver una calle del centro de Mérida. La mesa ocupa el primer plano y el ambiente de la cafetería se aprecia detrás.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8581 / output 464 (razonamiento 253) / total 9045
- Primer token visible: 0.4 s · total 4.5 s · costo $0.0003

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #SabeACanela, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### openai:gpt-6-luna@high

##### Voz: La del caso

###### Corrida 1

Listo, te dejé un borrador para Instagram con el horario y la ubicación de La Canela. La imagen se genera desde el borrador cuando quieras.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕️\n\nTe esperamos de 8 a 12 en el centro de Mérida. Ven a disfrutar un desayuno rico y empezar el día con calma.",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco en La Canela, con café de olla servido en una taza y varios platillos de desayuno; al fondo, el ambiente acogedor de una cafetería en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8495 / output 331 (razonamiento 169) / total 8826
- Primer token visible: 0.5 s · total 3.2 s · costo $0.0006

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Te dejé una versión corregida del borrador para Instagram. Usa la última: menciona el desayuno, el horario y la ubicación, sin dar por hecho que también sirves café de olla.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕️\n\nTe esperamos de 8 a 12 en el centro de Mérida para empezar el día con algo rico y café de olla.\n\n¡Aquí nos vemos!",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco en la cafetería La Canela, con platillos de desayuno yucateco y una taza de café de olla; al fondo, un espacio acogedor de cafetería en el centro de Mérida. Composición cercana, con la mesa en primer plano y detalles del local al fondo.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Domingo de desayuno yucateco en La Canela 🌞\n\nTe esperamos de 8 a 12 en el centro de Mérida. Ven a desayunar con nosotros.",
  "hashtags": [],
  "imagePrompt": "Una mesa con desayuno yucateco servido en la cafetería La Canela, en el centro de Mérida. La mesa con los platillos ocupa el primer plano y se alcanza a ver parte del espacio de la cafetería al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 13619 / output 885 (razonamiento 569) / total 14504
- Primer token visible: 0.4 s · total 8.8 s · costo $0.0007

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 3

Listo, ya quedó el borrador para Instagram, sin hashtags. Puedes ajustar el texto o la imagen antes de publicarlo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna rico en La Canela ☕️\n\nTe esperamos de 8 a 12 con desayuno yucateco, en el centro de Mérida. ¡Cáele!",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco servido en la cafetería La Canela, con una taza de café de olla y platillos de desayuno; al fondo, un ambiente acogedor de cafetería en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8491 / output 230 (razonamiento 76) / total 8721
- Primer token visible: 0.4 s · total 3.5 s · costo $0.0002

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 61425 | 2742   | 1419         | 52%            | 0.4 s / 1.5 s                 | $0.0005         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | caso | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales               | 4          | 3 (75%)  | 1 (1), 2 (3)         | 0          | 0         | 0               |
| `openai:gpt-6-luna@high` | pidieron otra cantidad | 4          | 4 (100%) | 0 (4)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Haiku 5.5@high (2 corridas), parte a

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-promo-tacos (espera tool call)

> Hazme un borrador para Instagram de una promo 2x1 en tacos al pastor para este viernes en mi taquería 'El Trompo Feliz', solo en sucursal, de 6 a 11pm. Tono relajado, de barrio.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador para Instagram. El texto dice que es el viernes 30 de octubre, de 6 a 11 de la noche, 2x1 en tacos al pastor y solo en sucursal. Lo escribí con tono de barrio, como pediste.

**Texto:**

> ¡Este viernes 30 de octubre hay 2x1 en tacos al pastor en El Trompo Feliz! 🌮🔥
>
> De 6 a 11 de la noche, solo en sucursal. Llega con hambre, con la bola o con quien quieras, que aquí el trompo ya está girando y los tacos no duran.
>
> Te esperamos en el barrio. 🌮
>
> #ElTrompoFeliz #TacosAlPastor #2x1 #TacosDeBarrio #Taqueria #ComidaMexicana #ViernesDeTacos

La imagen sugerida es un trompo girando en la taquería, con un taquero cortando tacos en primer plano. La puedes generar desde el borrador.

Si quieres, puedo cambiar el tono o agregar la dirección de la sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes 30 de octubre hay 2x1 en tacos al pastor en El Trompo Feliz! 🌮🔥\n\nDe 6 a 11 de la noche, solo en sucursal. Llega con hambre, con la bola o con quien quieras, que aquí el trompo ya está girando y los tacos no duran.\n\nTe esperamos en el barrio. 🌮\n\n#ElTrompoFeliz #TacosAlPastor #2x1 #TacosDeBarrio #Taqueria #ComidaMexicana #ViernesDeTacos",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "TacosDeBarrio", "Taqueria"],
  "imagePrompt": "Un trompo de tacos al pastor girando en una taquería de barrio, con la carne dorada y la piña arriba, y un taquero cortando tacos con el cuchillo en primer plano. Al fondo, mesas sencillas con salsas y limones.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un trompo de tacos al pastor girando en una taquería de barrio, con la carne dorada y la piña arriba, y un taquero cortando tacos con el cuchillo en primer plano. Al fondo, mesas sencillas con salsas y limones."
  ]
}
```

</details>

- Tokens: input 15782 / output 1579 (razonamiento 615) / total 17361
- Primer token visible: 4.5 s · total 8.3 s · costo $0.0024

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 14 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #ElTrompoFeliz #TacosAlPastor #2x1 #TacosDeBarrio #Taqueria #ComidaMexicana #ViernesDeTacos, y en el texto #ElTrompoFeliz #TacosAlPastor #2x1 #TacosDeBarrio #Taqueria #ComidaMexicana #ViernesDeTacos
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador para Instagram de El Trompo Feliz. Quedó así:

**Texto:**
¡Viernes de 2x1 en tacos al pastor! 🌮🍍

Este viernes 30 de octubre llévate dos tacos al pastor por el precio de uno en El Trompo Feliz, de 6 a 11 pm.

Promo válida solo en sucursal. Ven con tu banda, con la familia o solito, que aquí siempre cabe uno más.

¡Te esperamos!

**Hashtags:** #ElTrompoFeliz #TacosAlPastor #2x1 #ViernesDeTacos #TacosDeBarrio

**Imagen sugerida:** plato de tacos al pastor con piña asada, cebolla y cilantro sobre una mesa de madera, con el trompo desenfocado al fondo.

Revisa que la fecha y el horario sean los que quieres. Si prefieres otro tono o quieres agregar algo, como el precio normal o una dirección, dímelo y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Viernes de 2x1 en tacos al pastor! 🌮🍍\n\nEste viernes 30 de octubre llévate dos tacos al pastor por el precio de uno en El Trompo Feliz, de 6 a 11 pm.\n\nPromo válida solo en sucursal. Ven con tu banda, con la familia o solito, que aquí siempre cabe uno más.\n\n¡Te esperamos!",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "2x1", "ViernesDeTacos", "TacosDeBarrio"],
  "imagePrompt": "Plato de tacos al pastor recién hechos sobre una mesa de madera rústica, con trozos de piña dorada asada encima, cebolla picada y cilantro, y un trompo de carne al pastor girando al fondo, desenfocado. Ambiente de taquería de barrio, con una salsa roja y limones en un costado.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15743 / output 1462 (razonamiento 660) / total 17205
- Primer token visible: 4.8 s · total 7.0 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 7 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #ElTrompoFeliz #TacosAlPastor #2x1 #ViernesDeTacos #TacosDeBarrio #ComidaMexicana #Taqueria
- ¿Hashtag genérico?: no ✅

### tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del guion para TikTok, de unos 35 segundos. El gancho está en los primeros 3 segundos: muestras los dos videos lado a lado y planteas la pregunta de quién los hizo.

El guion sigue este orden:

1. **Gancho (0-3 s):** los dos videos parecen de la misma persona, pero no lo son.
2. **IA (3-10 s):** rápida y sorprendente, aunque es difícil controlar cada detalle.
3. **Motion graphics (10-18 s):** se diseña capa por capa, así que tarda más pero el resultado es exacto.
4. **Cuándo usar cada uno (18-28 s):** la IA para ideas visuales raras, el motion para marcas que necesitan consistencia, y combinarlos.
5. **Cierre (28-35 s):** pides que guarden el video y que te digan cuál usarían.

Las notas de grabación indican dónde meter B-roll de After Effects y de un resultado de IA, y recomiendan subtítulos grandes, porque mucha gente ve TikTok sin sonido.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Estos dos videos parecen hechos por la misma persona. No lo son. Te explico la diferencia en 30 segundos.",
  "script": "[0-3 s] HOOK (a cámara, directo): \"Estos dos videos parecen hechos por la misma persona. No lo son. Te explico la diferencia en 30 segundos.\"\n\n[3-10 s] \"Un video 100% con IA: escribes una instrucción y la IA genera todo, la imagen, el movimiento y a veces hasta la voz. Es rápido y sorprendente. Lo difícil es controlar cada detalle. Si quieres que el logo se vea igual en el segundo 5 que en el 12, es una pelea.\"\n\n[10-18 s] \"Un video de motion graphics no se genera, se diseña. Logos, textos, formas e íconos se animan capa por capa, con keyframes en un programa como After Effects. Tú decides cada movimiento. Tarda más, pero el resultado es exacto y se ve igual en cada publicación.\"\n\n[18-28 s] \"¿Cuál usar? Si buscas una imagen rara o un concepto onírico, la IA te da mucho material. Si tu marca necesita consistencia, textos legibles y cifras claras, el motion graphics gana. Y muchas veces lo mejor es combinar: IA para el fondo y motion para la información.\"\n\n[28-35 s] CIERRE (a cámara): \"Guarda este video si vas a hacer contenido animado. Y cuéntame en comentarios: ¿cuál usarías tú?\"",
  "caption": "IA vs. motion graphics: cuál conviene según lo que necesitas 🎬 Guárdalo para cuando tengas que elegir.",
  "hashtags": ["motiongraphics", "inteligenciaartificial", "ia", "aftereffects", "diseñoanimado"],
  "recordingNotes": "Graba de frente, con buena luz, en vertical. En los primeros 3 segundos muestra los dos videos lado a lado (uno generado con IA y uno de motion graphics) sin explicar nada todavía; el gancho está en la pregunta visual. Al mencionar cada opción, corta a un B-roll: la interfaz de After Effects para motion graphics y un prompt o resultado de IA para el otro. Pon subtítulos grandes en pantalla, porque mucha gente ve el video sin sonido.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 17210 / output 2487 (razonamiento 1144) / total 19697
- Primer token visible: 7.4 s · total 12.2 s · costo $0.0030

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 8 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #motiongraphics #inteligenciaartificial #ia #aftereffects #diseñoanimado #creadordecontenido #tutorial #contenidodigital
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del guion para TikTok, de unos 45 segundos. El gancho aparece en el primer segundo: pregunta cuál de los dos videos es de IA y promete la respuesta en 30 segundos.

El guion recorre tres ideas:

- **Qué es la IA:** genera el video completo a partir de una instrucción escrita.
- **Qué es el motion graphics:** un diseñador crea y anima cada elemento en software como After Effects.
- **La diferencia clave:** control. En motion graphics el texto sale limpio y puedes editar todo; con IA el texto suele deformarse y los personajes cambian de una toma a otra.

Cierra con cuándo conviene usar cada uno y con una pregunta para los comentarios.

Como nota de grabación, conviene que los dos clips de la comparación sean parecidos para que se vea justa. Si no tienes un clip de IA a mano, genéralo antes de grabar.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Uno de estos dos videos es 100% IA. El otro es motion graphics. ¿Cuál es cuál? Te lo digo en 30 segundos.",
  "script": "[0-2 s] GANCHO. Pantalla dividida: a la izquierda, un clip generado con IA; a la derecha, una animación de motion graphics. Texto en pantalla: \"¿Cuál es hecho con IA?\"\nVoz: \"Uno de estos dos videos es 100% IA. El otro es motion graphics. Te digo la diferencia en 30 segundos.\"\n\n[2-12 s] LA IA. Muestra el clip de IA completo y después una captura de la instrucción escrita.\nVoz: \"La IA genera el video completo a partir de una instrucción escrita. Describes la escena y la herramienta la crea. Es rápida y puede verse muy cinematográfica.\"\n\n[12-22 s] EL MOTION GRAPHICS. Muestra cómo se animan textos, íconos y formas en una línea de tiempo, y luego el resultado final.\nVoz: \"El motion graphics es diseño en movimiento. Un diseñador crea cada texto, ícono y forma, y los anima en software como After Effects. Cada detalle está bajo control.\"\n\n[22-35 s] LA DIFERENCIA CLAVE. Pantalla dividida otra vez. Resalta con texto en pantalla: \"Control\" a la derecha y \"Deformaciones\" a la izquierda.\nVoz: \"¿La diferencia clave? Control. En motion graphics el texto sale perfecto, los colores son los de tu marca y puedes editar cualquier parte. Con IA, el texto suele deformarse y los personajes pueden cambiar de una toma a otra.\"\n\n[35-42 s] CUÁNDO USAR CADA UNO. Dos bloques con íconos: uno de escena imaginaria y otro de gráfica explicativa.\nVoz: \"Usa IA para ambientes y escenas que no existen. Usa motion graphics para explicar, mostrar datos o presentar tu marca.\"\n\n[42-45 s] CIERRE. Plano a cámara o pantalla final con el texto de cierre.\nVoz: \"¿Cuál de los dos prefieres? Cuéntamelo en los comentarios.\"\nTexto en pantalla final: \"Guarda este video para tu próximo proyecto.\"",
  "caption": "IA vs. motion graphics: ¿cuál es la diferencia? 🎬 Te lo explico en 30 segundos. ¿Cuál prefieres?",
  "hashtags": [
    "motiongraphics",
    "inteligenciaartificial",
    "aftereffects",
    "contenidoconIA",
    "creadoresdecontenido"
  ],
  "recordingNotes": "Graba o toma dos clips cortos de 5 a 8 segundos: uno generado con IA y otro de motion graphics con una escena parecida para que la comparación se vea justa. Para el bloque de After Effects basta una captura de pantalla de la línea de tiempo. Usa cortes cada 2 o 3 segundos y subtítulos grandes, porque mucha gente ve el video sin sonido. Si no tienes un clip de IA a mano, genéralo antes de grabar.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 18815 / output 3718 (razonamiento 2156) / total 22533
- Primer token visible: 11.8 s · total 17.2 s · costo $0.0037

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #motiongraphics #inteligenciaartificial #aftereffects #contenidoconIA #creadoresdecontenido #tutorialTikTok
- ¿Hashtag genérico?: no ✅

### tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del post para LinkedIn en tu sección de publicaciones. Lo escribí en tono corporativo pero cercano, con la llamada a escribir por mensaje directo al final.

Te dejo algunos puntos para revisar:

- **No incluí precios, promociones ni una lista de servicios.** Si quieres mencionar paquetes, una promo de lanzamiento o qué entra en cada sesión, dímelo y lo agrego.
- **Tampoco agregué una anécdota tuya.** Si tienes una experiencia real, por ejemplo una foto de un restaurante que hiciste o algo que aprendiste al fotografiar comida, puedo meterla en el post para que se sienta más personal.
- **Ajusta los hashtags** según lo que uses normalmente en LinkedIn.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Hoy presento Lente y Sazón, un nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nEn la gastronomía, el primer bocado entra por los ojos. Una buena fotografía puede mostrar un platillo como realmente es: cuidado, fresco y preparado con intención. Por eso creé Lente y Sazón, para que tu restaurante tenga imágenes que reflejen su propuesta en redes sociales, en su carta y en su sitio web.\n\nTrabajo con dueños y equipos de restaurantes que quieren comunicar mejor lo que hacen en la cocina y en el salón, con una imagen consistente y lista para usar.\n\nSi tienes un restaurante en Mérida y quieres que tu comida se vea como sabe, escríbeme por mensaje directo. Con gusto te cuento cómo podemos trabajar juntos.",
  "hashtags": [
    "FotografíaParaRestaurantes",
    "Mérida",
    "FotografíaGastronómica",
    "MarketingGastronómico",
    "Yucatán"
  ],
  "network": "linkedin"
}
```

</details>

- Tokens: input 16201 / output 1766 (razonamiento 1019) / total 17967
- Primer token visible: 6.6 s · total 9.1 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #FotografíaParaRestaurantes #Mérida #FotografíaGastronómica #MarketingGastronómico #Yucatán #EmprendimientoMX
- ¿Hashtag genérico?: no ✅

##### Corrida 2

He armado el borrador para LinkedIn con tono corporativo y cercano, y una llamada a escribir por DM.

Antes de publicarlo, revisa dos cosas:

- **La lista de lo que incluye el servicio:** la armé de forma general (platillos y bebidas, espacio y ambiente, material para redes, menú y web). Ajústala a lo que realmente ofreces.
- **Precios o promoción:** no los incluí porque no me los diste. Si quieres una oferta de lanzamiento o un precio de entrada, dímelo y lo agrego.

Si quieres que el post se sienta más personal, cuéntame por qué empezaste con la fotografía de restaurantes o alguna experiencia con un cliente, y la incorporo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Cada vez más personas eligen dónde comer después de ver fotos en redes sociales y en Google Maps. En un restaurante, la imagen de un platillo puede ser lo que decide una reservación.\n\nPor eso presento Lente y Sazón, un servicio de fotografía profesional para restaurantes en Mérida.\n\nLo que hacemos:\n- Fotografía de platillos y bebidas, con luz y composición pensadas para que se vean tal como se sirven.\n- Imágenes del espacio, la barra y el ambiente, para que tus clientes se hagan una idea del lugar antes de llegar.\n- Material pensado para redes sociales, menú digital y página web.\n\nCada restaurante tiene su propia identidad, así que el proceso empieza con una conversación: entender tu propuesta, tu marca y lo que quieres comunicar.\n\nSi tienes un restaurante en Mérida y quieres que tu comida se vea tan bien como sabe, escríbeme por DM. Con gusto te cuento cómo funciona el servicio y qué opciones hay para tu negocio.",
  "hashtags": ["FotografíaDeRestaurantes", "Mérida", "FotografíaGastronómica", "Yucatán"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 16391 / output 1863 (razonamiento 1098) / total 18254
- Primer token visible: 7.3 s · total 9.7 s · costo $0.0026

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 4, esperaba 2 a 3 ❌ · #FotografíaDeRestaurantes #Mérida #FotografíaGastronómica #Yucatán
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 100142 | 12875  | 6692         | 52%            | 7.3 s / 11.8 s                | $0.0027         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores)               | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | ---------------------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 0 (0%)   | 4 (1), 6 (2), 7 (1), 8 (1), 14 (1) | 5          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Haiku 5.5@high (2 corridas), parte b

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-carrusel-libre (espera tool call)

> Hazme un carrusel para Instagram con tips para preparar mejor café en casa, para mi cafetería 'La Canela'.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Armé el borrador del carrusel para Instagram de La Canela. Tiene 5 slides:

1. **Portada:** taza de café humeante con granos y canela.
2. **Muele justo antes:** molinillo con café recién molido.
3. **Temperatura del agua:** hervidor vertiendo sobre el filtro, con termómetro.
4. **Pesa tu café y tu agua:** balanza, filtro y cuchara medidora.
5. **Guárdalo bien:** frasco hermético con granos y una taza servida.

El pie de foto tiene la introducción, los 4 tips y una pregunta para que la gente comente. Los hashtags son #CaféEnCasa, #TipsDeCafé, #LaCanela, #CaféMexicano y #Barista.

Las imágenes salen sin texto. Si quieres frases en cada slide, dime cuáles y las agrego. Si me cuentas qué café venden o cómo les gusta hablarle a sus clientes, puedo ajustar el tono del pie de foto y mencionar La Canela en el texto, no solo en los hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Tu café en casa nunca sabe como el de la cafetería? No es mala suerte: suele ser cuestión de unos cuantos detalles. Te dejamos 4 tips para mejorarlo desde hoy:\n\n1. Muele justo antes de preparar. El café pierde aroma muy rápido después de molerse. Si puedes, compra el grano entero y muélelo en el momento.\n2. Cuida la temperatura del agua. Lo ideal está entre 90 y 96 °C. Si acaba de hervir, déjala reposar uno o dos minutos antes de usarla.\n3. Pesa tu café y tu agua. Una proporción de referencia es 1 gramo de café por cada 15 o 16 gramos de agua. Con una balanza, tu taza sale igual cada vez.\n4. Guárdalo bien. Usa un frasco hermético, lejos de la luz, el calor y la humedad. Y no lo metas al refrigerador.\n\nGuarda este carrusel para la próxima vez que prepares tu café y cuéntanos en los comentarios cuál de los cuatro tips vas a probar primero.",
  "hashtags": ["CaféEnCasa", "TipsDeCafé", "LaCanela", "CaféMexicano", "Barista"],
  "imagePrompt": "Una taza de café humeante sobre una mesa de madera en una cocina acogedora, con granos de café tostado esparcidos alrededor y una rama de canela al lado. Composición centrada, con la taza en primer plano.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una taza de café humeante sobre una mesa de madera en una cocina acogedora, con granos de café tostado esparcidos alrededor y una rama de canela al lado. Composición centrada, con la taza en primer plano.",
    "Granos de café enteros y un molinillo de mano con café molido recién hecho cayendo en un pequeño recipiente. Composición en diagonal, con el molinillo en primer plano.",
    "Un hervidor de agua de cuello de ganso vertiendo agua sobre un filtro de café de goteo colocado en una jarra de vidrio, con un termómetro de cocina junto. Composición lateral.",
    "Una balanza digital con un vaso de vidrio encima, una cuchara medidora de café y un filtro de papel doblado sobre una encimera de cocina. Composición vista desde arriba.",
    "Un frasco de vidrio hermético lleno de granos de café sobre una repisa de cocina, con una taza de café servida al lado. Composición equilibrada, con el frasco a la izquierda y la taza a la derecha."
  ]
}
```

</details>

- Tokens: input 17657 / output 3331 (razonamiento 1448) / total 20988
- Primer token visible: 8.6 s · total 15.8 s · costo $0.0034

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #CaféEnCasa #TipsDeCafé #LaCanela #CaféMexicano #Barista #CaféDeEspecialidad
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del carrusel para Instagram de La Canela, con 5 slides. La portada es la taza de café con canela y los siguientes cuatro muestran el molino, el termómetro del agua, la báscula y el frasco hermético.

Las imágenes salen sin texto, así que los 5 tips están en el pie de la publicación, numerados. Si quieres que cada slide tenga su tip escrito encima, dime el texto exacto que quieres en cada una y lo agrego al generar las imágenes.

Revisa también los datos del pie: la proporción de 15 g por cada 250 ml es un punto de partida común, pero si La Canela usa otra receta en su barra, cámbiala. Y si tienes una promo o una forma específica de invitar a la gente a visitarte, dímela y cambio el último párrafo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "☕ 5 tips para preparar mejor café en casa\n\nDesliza y guarda este carrusel para la próxima vez que prepares tu café.\n\n1. Muele justo antes de preparar. El café pierde aroma muy rápido una vez molido.\n2. Usa agua a 90–96 °C. Si hierve, quema el café y deja un sabor amargo.\n3. Mide tu café. Como punto de partida: 15 g de café por cada 250 ml de agua.\n4. Guarda bien tus granos. En un frasco hermético, lejos de la luz y el calor, y compra cantidades que te duren unas semanas.\n5. Limpia tu equipo. Los aceites del café se acumulan y le dan un sabor rancio a tu preparación.\n\n¿Cuál de estos tips ya aplicas? Cuéntanos en los comentarios.\n\nY si prefieres que alguien más lo haga por ti, pásate a La Canela y pruébalo con nosotros.",
  "hashtags": ["CaféEnCasa", "TipsDeCafé", "LaCanela", "AmantesDelCafé", "CaféDeEspecialidad"],
  "imagePrompt": "Una taza de café recién servida con crema suave, sobre una mesa de madera, con granos de café tostado esparcidos alrededor y una ramita de canela al lado. Vista ligeramente desde arriba.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una taza de café recién servida con crema suave, sobre una mesa de madera, con granos de café tostado esparcidos alrededor y una ramita de canela al lado. Vista ligeramente desde arriba.",
    "Un molino de café manual de madera junto a un montón de café molido fino sobre una mesa de cocina, con algunos granos enteros alrededor.",
    "Un hervidor de agua de cuello fino con un termómetro digital sumergido en el agua, junto a una taza vacía lista para preparar café.",
    "Una báscula digital con un recipiente de vidrio con café molido encima, al lado de una jarra con agua y una cuchara de medir.",
    "Un frasco de vidrio hermético con tapa lleno de granos de café enteros, colocado en una alacena de cocina, con una cuchara pequeña al lado."
  ]
}
```

</details>

- Tokens: input 17690 / output 2867 (razonamiento 1656) / total 20557
- Primer token visible: 9.1 s · total 14.3 s · costo $0.0032

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 7 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #CaféEnCasa #TipsDeCafé #LaCanela #AmantesDelCafé #CaféDeEspecialidad #CaféMexicano #Cafetería
- ¿Hashtag genérico?: no ✅

### tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador para Facebook con el anuncio de la terraza. Lo armé con lo que me diste: el nombre, el centro de Mérida y la apertura este sábado 31 de octubre.

No incluí horario, dirección exacta ni promoción porque no me los diste. Si quieres agregar alguno (por ejemplo, un horario de la terraza o una bebida de estreno), dímelo y lo ajusto. También puedo cambiar el tono si lo quieres más informal o más elegante.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya abrimos la terraza de La Canela! ☕🌿\n\nA partir de este sábado 31 de octubre, puedes disfrutar tu café al aire libre en nuestra nueva terraza, en el centro de Mérida.\n\nVen con tu grupo de amigos, con tu pareja o a tomar un rato tranquilo con un libro. Te esperamos.\n\n📍 Centro de Mérida, Yucatán",
  "hashtags": ["LaCanela", "CafeteriaMerida", "TerrazaMerida", "CentroDeMerida", "Merida"],
  "imagePrompt": "Terraza de una cafetería en el centro de Mérida, con mesas y sillas de madera bajo la sombra de un toldo o de árboles, plantas en macetas alrededor, y una taza de café sobre una de las mesas. Al fondo, la fachada de una casa colonial yucateca con puertas de madera y balcón. Composición amplia, sin personas en primer plano, con un ambiente acogedor.",
  "network": "facebook"
}
```

</details>

- Tokens: input 15818 / output 1360 (razonamiento 728) / total 17178
- Primer token visible: 5.1 s · total 7.6 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #LaCanela #CafeteriaMerida #TerrazaMerida #CentroDeMerida #Merida #Yucatan
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador para Facebook. Tomé "este sábado" como el 31 de octubre y lo puse en el texto.

**Texto:**
¡Ya abrimos la terraza de La Canela! ☕🌿

A partir de este sábado 31 de octubre, puedes disfrutar tu café al aire libre en nuestra nueva terraza, en el centro de Mérida. Un lugar para sentarte con calma, platicar con tus amigos o simplemente dejar pasar la tarde.

Ven a conocerla y cuéntanos en los comentarios cuál es tu café favorito para tomar afuera. ¡Te esperamos! 🤎

**Imagen sugerida:** una terraza en una calle del centro de Mérida, con mesas de madera, sillas de bejuco, macetas y una taza de café sobre una mesa, sin personas.

El borrador ya está listo para revisar. Si quieres, puedo agregar horario, una promo de inauguración o la dirección exacta.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya abrimos la terraza de La Canela! ☕🌿\n\nA partir de este sábado 31 de octubre, puedes disfrutar tu café al aire libre en nuestra nueva terraza, en el centro de Mérida. Un lugar para sentarte con calma, platicar con tus amigos o simplemente dejar pasar la tarde.\n\nVen a conocerla y cuéntanos en los comentarios cuál es tu café favorito para tomar afuera. ¡Te esperamos! 🤎",
  "hashtags": ["LaCanela", "Mérida", "CentroDeMérida", "TerrazaMérida", "CaféMérida"],
  "imagePrompt": "Terraza de una cafetería en una calle del centro de Mérida, con mesas de madera y sillas de bejuco, macetas con plantas verdes y una taza de café con espuma sobre una de las mesas. Fachada de color claro con puertas de madera, sin personas, a media tarde.",
  "network": "facebook"
}
```

</details>

- Tokens: input 16050 / output 1760 (razonamiento 967) / total 17810
- Primer token visible: 6.3 s · total 8.7 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #LaCanela #Mérida #CentroDeMérida #TerrazaMérida #CaféMérida #Yucatán
- ¿Hashtag genérico?: no ✅

### tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Preparé el borrador del carrusel para Instagram con 5 slides. Está en tu panel para revisarlo, editarlo y generar las imágenes.

La estructura va así:

1. **Portada:** qué es la duda entre Pull Request y Merge Request.
2. **Qué es:** proponer cambios de una rama para que otra persona los revise.
3. **Para qué sirve:** detectar errores y que el equipo conozca los cambios.
4. **Cómo funciona:** crear una rama, hacer cambios, abrir la solicitud, revisarla y hacer el merge.
5. **La diferencia:** es el mismo concepto. GitHub (y Bitbucket) lo llaman Pull Request; GitLab, Merge Request.

Las imágenes salen sin texto, así que el contenido de cada slide está en la descripción del borrador. Si quieres que las slides también lleven el texto, dime cuál va en cada una y lo agrego entre comillas.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Si estás empezando con git, seguro te has topado con los dos términos y te preguntas si son lo mismo. Te lo explico en 5 slides:\n\n1. Qué es un Pull Request: propones los cambios de una rama para que otra persona los revise antes de integrarlos al proyecto.\n2. Para qué sirve: revisar el código antes de que llegue a la versión principal ayuda a detectar errores y a que todo el equipo conozca los cambios.\n3. Cómo funciona: creas una rama, haces tus cambios, abres la solicitud, alguien la revisa y, cuando se aprueba, se hace el merge.\n4. La diferencia: el concepto es el mismo. Pull Request es el nombre que usa GitHub (y Bitbucket); Merge Request es el nombre que usa GitLab.\n5. En resumen: si usas GitHub, es Pull Request; si usas GitLab, es Merge Request. Lo importante es entender el flujo.\n\nGuarda este post para cuando lo necesites y cuéntame en comentarios: ¿usas GitHub o GitLab?",
  "hashtags": ["git", "github", "gitlab", "programacion", "desarrolloweb"],
  "imagePrompt": "Un escritorio de trabajo visto desde arriba con una laptop abierta mostrando líneas de código en la pantalla, una taza de café al lado y una libreta con notas; ambiente de programación tranquilo.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un escritorio de trabajo visto desde arriba con una laptop abierta mostrando líneas de código en la pantalla, una taza de café al lado y una libreta con notas; ambiente de programación tranquilo.",
    "Un tronco de árbol del que se separa una rama nueva y joven con hojas brillantes, como un brote que crece hacia un lado, sobre un fondo sencillo.",
    "Dos personas sentadas frente a una pantalla compartida: una señala una línea de código con el dedo mientras la otra toma notas en una libreta; escena de revisión de código en equipo.",
    "Dos ríos o caminos que vienen desde direcciones distintas y se unen en un solo cauce que continúa hacia adelante, representando dos cambios que se integran en uno.",
    "Una persona sonriendo frente a una laptop, levantando el pulgar, con una marca de verificación verde visible en la pantalla; sensación de tarea completada."
  ]
}
```

</details>

- Tokens: input 18107 / output 3114 (razonamiento 1814) / total 21221
- Primer token visible: 10.0 s · total 14.4 s · costo $0.0034

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 8 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #git #github #gitlab #programacion #desarrolloweb #principiantes #codigo #tecnologia
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del carrusel para Instagram, con 5 slides y su caption. Las imágenes no llevan texto, así que te dejo el texto que puedes poner encima de cada una:

1. **Portada:** ¿Pull Request o Merge Request? ¿Son lo mismo?
2. **Qué es:** Una propuesta para integrar los cambios de una rama a otra, para que tu equipo los revise.
3. **Mismo concepto, distinto nombre:** GitHub y Bitbucket dicen Pull Request; GitLab dice Merge Request.
4. **Qué tienen en común:** Comparan cambios línea por línea, permiten comentar y requieren aprobación antes de integrar el código.
5. **Cierre:** Si tu equipo usa GitHub, hablará de PR; si usa GitLab, de MR. El flujo es el mismo.

Si quieres, puedo cambiar el tono del caption, hacerlo más corto o ajustar los prompts de las imágenes.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Si estás empezando con git, seguro te has topado con los dos términos y pensaste que eran cosas distintas. Spoiler: hacen casi lo mismo.\n\nUna Pull Request (PR) es una propuesta para integrar los cambios de una rama a otra, para que tu equipo los revise antes de aceptarlos. Se usa en GitHub y en Bitbucket.\n\nUn Merge Request (MR) es lo mismo, solo que GitLab le dice así.\n\nLa diferencia está sobre todo en el nombre:\n- Pull Request: pides que alguien jale (pull) tu cambio.\n- Merge Request: pides que tu cambio se una (merge) a la rama principal.\n\n¿Qué tienen en común?\n✔ Comparan tus cambios línea por línea\n✔ Permiten dejar comentarios y pedir ajustes\n✔ Requieren aprobación antes de integrar el código\n\nSi tu equipo usa GitHub, hablarán de PR. Si usa GitLab, de MR. Lo importante es entender el flujo: creas una rama, haces tus cambios, abres la propuesta y alguien la revisa antes del merge.\n\n¿Usas GitHub o GitLab? Cuéntame en los comentarios.",
  "hashtags": ["git", "github", "gitlab", "programacion", "desarrollo"],
  "imagePrompt": "Un árbol visto de cerca con dos ramas que nacen del mismo tronco y se separan hacia ambos lados, con hojas verdes y un fondo limpio y despejado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un árbol visto de cerca con dos ramas que nacen del mismo tronco y se separan hacia ambos lados, con hojas verdes y un fondo limpio y despejado.",
    "Una persona sentada en un escritorio ordenado, frente a una laptop donde se ven líneas de código y una ventana de propuesta de cambios con comentarios al lado.",
    "Dos escritorios separados por un pequeño puente, con una hoja de papel con cambios marcados que viaja de uno al otro, y una persona con lupa revisándola.",
    "Dos personas sentadas juntas frente a una pantalla, una señalando una línea de código con el dedo y la otra asintiendo con un gesto de aprobación.",
    "Dos ramas de árbol que se unen en un solo tronco grueso, con una hoja marcada con una palomita en el punto donde se encuentran, sobre un fondo sencillo."
  ]
}
```

</details>

- Tokens: input 18260 / output 3392 (razonamiento 2040) / total 21652
- Primer token visible: 10.0 s · total 15.5 s · costo $0.0035

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #git #github #gitlab #programacion #desarrollo #devs #programadores #tecnologia #aprendeprogramar #principiantes
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 103582 | 15824  | 8653         | 55%            | 9.1 s / 10.0 s                | $0.0030         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores)        | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | --------------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 0 (0%)   | 6 (3), 7 (1), 8 (1), 10 (1) | 6          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Haiku 5.5@high (2 corridas), parte c

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-comadre

> Mi comadre dice que le ponga hashtags a todo, ¿de veras sirven o es puro cuento?

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Sirven un poco, pero no como tu comadre cree. Y ponerlos a todo, sin pensar, no ayuda.

- **Sirven para que te encuentren fuera de tus seguidores.** Un hashtag le dice a la plataforma y a la gente de qué trata la publicación. Los específicos funcionan mejor que los genéricos: #cafédeespecialidad jala a gente interesada; #love o #instagood se pierden entre millones de publicaciones.
- **Depende de la red.** En Instagram y TikTok tienen algo de efecto. En LinkedIn, unos pocos relevantes ayudan un poco. En Facebook, X y Threads casi no hacen diferencia.
- **Más no es mejor.** Llenar la publicación de hashtags se ve forzado y no suma. Con 3 a 5 bien elegidos suele bastar.
- **Pesa más lo que escribes.** En Instagram, la plataforma también busca palabras clave en el texto, el nombre de la cuenta y el texto de la imagen. Si tu descripción dice claramente qué haces y para quién, ya estás haciendo buena parte del trabajo.
- **Si tu negocio es local,** los hashtags de la ciudad o zona (#CDMX, #Mérida, #Monterrey) pueden traer gente que sí te queda cerca.

Para saber si te sirven en tu caso, prueba: publica algunas veces con 3 a 5 hashtags específicos y otras sin ellos, y compara el alcance en las estadísticas de la red. Lo que te dé mejores números es lo que te conviene.

Si quieres, te preparo un borrador para la red que uses y te propongo los hashtags que tengan sentido para tu negocio.

- ¿Voseo?: no ✅

- Tokens: input 7097 / output 1095 (razonamiento 501) / total 8192
- Primer token visible: 5.0 s · total 6.7 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

No es puro cuento, pero tampoco aplica a todo igual. Depende de la red y de cómo los uses.

- **TikTok:** las búsquedas funcionan, así que los hashtags y las palabras clave ayudan a que te encuentren.
- **Instagram:** ayudan a que tu post aparezca en búsquedas de temas específicos, pero pesan menos que antes. Las palabras clave en el texto y en el nombre de la ubicación suelen pesar igual o más. Úsalos con moderación, unos pocos y muy relevantes.
- **LinkedIn, X y Threads:** con uno o dos bastan. Más de eso se ve forzado.
- **Facebook:** casi no les hacen nada. Ponerlos no te quita nada, pero tampoco te da mucho.

Lo que sí hace daño es poner muchos hashtags genéricos o que no tienen nada que ver con el post, porque se ve spam y la gente los ignora. Tu comadre tiene razón en que conviene usarlos, pero "a todo" no es la mejor forma.

Para saber si te sirven en tu caso, compara un par de semanas: en las estadísticas de cada post mira de dónde llegó el alcance (si viene de "Hashtags" o de "Explorar"). Si casi no llega nada por ahí, ajusta o baja la cantidad.

Si quieres, te ayudo a armar una lista corta de hashtags para tu nicho y la red que uses.

- ¿Voseo?: no ✅

- Tokens: input 7097 / output 938 (razonamiento 438) / total 8035
- Primer token visible: 3.8 s · total 5.7 s · costo $0.0012

- ¿Vivencia en primera persona?: no ✅

### tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del post para LinkedIn. Explica qué es un hook de git, usa el pre-commit con lint y tests como ejemplo y cierra con una pregunta para que la gente comente.

Lo que cubre:

- Qué es un hook y dónde vive.
- Cómo funciona pre-commit: si el script falla, el commit se cancela.
- Un script de ejemplo con `npm run lint` y `npm test`. Si tu proyecto no usa Node, dime qué stack tienes y lo cambio.
- Tres puntos prácticos: compartir los hooks con el equipo (Husky, pre-commit o Lefthook), mantenerlos rápidos para que nadie use `--no-verify`, y recordar que no sustituyen al CI.

No incluí ninguna experiencia tuya. Si tienes una con hooks (por ejemplo, un error que te evitó o una validación que te ahorró tiempo), puedo meterla en el post.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué es un hook de git?\n\nEs un script que Git ejecuta automáticamente cuando ocurre un evento: antes de un commit, después de un push, al escribir el mensaje de un commit, etc. Viven en la carpeta .git/hooks de tu repositorio.\n\nEl más útil para empezar es pre-commit. Se ejecuta justo antes de crear el commit. Si el script termina con error, Git cancela el commit.\n\nUn ejemplo práctico: que el commit no se haga si el lint o los tests fallan.\n\n#!/bin/sh\nnpm run lint || exit 1\nnpm test || exit 1\n\nCon esto, el código que no pasa el lint o los tests no entra al historial local, y te enteras en el momento, no más tarde en el pipeline de CI.\n\nAlgunas cosas a tener en cuenta:\n\n- Los archivos de .git/hooks no se versionan. Para compartirlos con tu equipo, usa una herramienta como Husky (Node), pre-commit (Python) o Lefthook, que guardan la configuración dentro del repo.\n- Mantenlo rápido. Si tarda demasiado, la gente lo saltará con git commit --no-verify, y pierde sentido.\n- Un hook no reemplaza el CI. Es una primera barrera, no la única.\n\n¿Ya usas hooks en tus proyectos? Cuéntame qué herramienta usas o qué validación pondrías primero.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "DevOps", "Programacion", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 16549 / output 2032 (razonamiento 1078) / total 18581
- Primer token visible: 6.4 s · total 9.6 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 5, esperaba 2 a 3 ❌ · #Git #DesarrolloDeSoftware #DevOps #Programacion #BuenasPracticas
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya dejé listo el borrador para LinkedIn. Explica qué es un hook de git y usa el pre-commit como ejemplo: un script que corre el lint y los tests antes de crear el commit, y que cancela el commit si algo falla. También incluye las herramientas Husky y pre-commit para compartir los hooks con el equipo, y una advertencia sobre no saltarlos con `--no-verify`.

Si quieres que suene más a tu voz, dime qué tono usas o si tienes algún caso real de tu equipo que quieras contar. Solo lo incluiría si me lo cuentas tú.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez hiciste commit de código que rompía todo? Un hook de git puede evitarlo.\n\nUn hook es un script que git ejecuta automáticamente cuando ocurre un evento, como hacer commit o push. Viven en la carpeta .git/hooks de tu repositorio y te permiten validar cosas antes de que el cambio quede guardado.\n\nEl más útil para empezar es pre-commit: se ejecuta justo antes de crear el commit. Si el script termina con error, git cancela el commit.\n\nUn ejemplo sencillo en .git/hooks/pre-commit:\n\n#!/bin/sh\nnpm run lint && npm test\n\nCon eso, cada vez que intentes hacer commit, primero corre el linter y después los tests. Si algo falla, el commit no se crea y ves el error en la terminal.\n\n¿Por qué sirve?\n\n- Detecta errores de estilo y de lógica antes de que lleguen al equipo.\n- Evita un historial lleno de commits tipo \"arreglo rápido\".\n- Las revisiones de código se enfocan en lo importante, no en el formato.\n\nUn detalle: la carpeta .git no se versiona, así que cada persona del equipo tendría que configurar sus hooks. Herramientas como Husky (en proyectos de JavaScript) o el framework pre-commit (para Python y otros lenguajes) resuelven eso y permiten compartir los hooks con el repositorio.\n\nY una advertencia: si el pre-commit tarda demasiado, la gente lo va a saltar con --no-verify. Mantenlo rápido, por ejemplo corriendo solo sobre los archivos modificados (lint-staged ayuda con eso).\n\n¿Ya usas hooks en tus proyectos? Cuéntalo en los comentarios.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "Programacion", "DevTools", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 16918 / output 2151 (razonamiento 1197) / total 19069
- Primer token visible: 7.1 s · total 9.9 s · costo $0.0028

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 5, esperaba 2 a 3 ❌ · #Git #DesarrolloDeSoftware #Programacion #DevTools #BuenasPracticas
- ¿Hashtag genérico?: no ✅

### tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del post para Instagram de La Ceiba Café. Lo que quedó:

**Caption:**
Llegó el café de temporada a La Ceiba Café ☕🍂

Canela y piloncillo en cada taza, con ese sabor cálido que pide el otoño. Tu café de temporada por $65.

Solo este mes, así que no te quedes sin probarlo.

Ven a La Ceiba Café y pídelo antes de que se acabe el mes.

**Hashtags:** #LaCeibaCafé #CafeDeTemporada #CafeConCanela #Piloncillo #CaféMexicano

**Imagen sugerida:** una taza de café con espuma cremosa, una rama de canela y trozos de piloncillo sobre una mesa de madera, con el ambiente del local desenfocado al fondo.

Si quieres que el post diga una fecha exacta de cierre en vez de "este mes", o que mencione el horario o la dirección, pásamelos y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Llegó el café de temporada a La Ceiba Café ☕🍂\n\nCanela y piloncillo en cada taza, con ese sabor cálido que pide el otoño. Tu café de temporada por $65.\n\nSolo este mes, así que no te quedes sin probarlo.\n\nVen a La Ceiba Café y pídelo antes de que se acabe el mes.",
  "hashtags": ["LaCeibaCafé", "CafeDeTemporada", "CafeConCanela", "Piloncillo", "CafeMexicano"],
  "imagePrompt": "Una taza de café recién servido con espuma cremosa, una rama de canela y trozos de piloncillo junto a la taza, sobre una mesa de madera de una cafetería acogedora. Al fondo, desenfocado, el ambiente del local.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15311 / output 1083 (razonamiento 344) / total 16394
- Primer token visible: 3.0 s · total 5.4 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #LaCeibaCafé #CafeDeTemporada #CafeConCanela #Piloncillo #CafeMexicano #Otoño
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador de Instagram para el café de temporada de La Ceiba Café. Menciona la canela, el piloncillo, el precio de $65 y que solo está este mes. La imagen propuesta es una taza humeante con canela y piloncillo, sin texto. Puedes generarla desde el borrador cuando quieras.

Si quieres que el post incluya horario, dirección o un enlace para pedir, dímelo y lo agrego.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Llegó el café de temporada a La Ceiba Café ☕🍂\n\nCanela y piloncillo en cada sorbo, con ese sabor cálido que pide el otoño.\n\nCuesta $65 y solo está disponible este mes. Ven por el tuyo antes de que se acabe.\n\n¿Ya lo probaste? Cuéntanos en los comentarios cómo te quedó.",
  "hashtags": [
    "LaCeibaCafe",
    "CafeDeTemporada",
    "CafeDeOtono",
    "CanelaYPiloncillo",
    "CafeMexicano"
  ],
  "imagePrompt": "Una taza de café humeante sobre una mesa de madera, acompañada de ramas de canela y trozos de piloncillo, con algunas hojas secas de otoño alrededor. Composición cercana, con la taza en primer plano y el fondo ligeramente desenfocado. Sin texto.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15637 / output 1178 (razonamiento 615) / total 16815
- Primer token visible: 4.2 s · total 5.7 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 2 a 3 ❌ · #LaCeibaCafe #CafeDeTemporada #CafeDeOtono #CanelaYPiloncillo #CafeMexicano
- ¿Hashtag genérico?: no ✅

### carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

#### anthropic:claude-haiku-5-5@high

##### Voz: La del caso

###### Corrida 1

Ya te dejé el borrador de Instagram para Café La Ceiba. El caption incluye el WhatsApp de pedidos (999 555 0101), el horario de 7 a 21 y cierra con #CaféLaCeiba.

No puse precio ni detalles del frappé (sabores, tamaño, si es para llevar), porque no me los diste. Si quieres agregar el precio o alguna promo, dímelo y lo ajusto.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya probaste nuestro frappé de horchata? 🥤 Esta semana lo tenemos en La Ceiba, frío, cremoso y perfecto para la tarde de Mérida.\n\nHaz tu pedido por WhatsApp al 999 555 0101. Escríbenos y te ayudamos con lo que necesites.\n\nAbrimos todos los días de 7 a 21.\n\n#CaféLaCeiba",
  "hashtags": ["Mérida", "HorchataFrappé", "CafeteriaMerida", "Yucatán", "CafeDeEspecialidad"],
  "imagePrompt": "Un frappé de horchata en un vaso alto de vidrio, con crema batida y un poco de canela espolvoreada encima, sobre una mesa de madera en una cafetería, con una ventana de fondo y luz natural suave. Sin texto.",
  "network": "instagram"
}
```

</details>

- Tokens: input 19708 / output 2199 (razonamiento 1645) / total 21907
- Primer token visible: 8.8 s · total 10.7 s · costo $0.0031

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6, esperaba 2 a 3 ❌ · #Mérida #HorchataFrappé #CafeteriaMerida #Yucatán #CafeDeEspecialidad, y en el texto #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya tienes el borrador de Instagram para Café La Ceiba. El caption incluye el WhatsApp de pedidos (999 555 0101), los horarios de 7 a 21 y cierra con #CaféLaCeiba.

Como no me diste precio ni una promo, no los puse. Si quieres agregarlos, o si el frappé viene en algún sabor especial, dímelo y lo ajusto.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Llegó el frappé de horchata a Café La Ceiba! 🥤\n\nEsta semana lo tienes en la cafetería: frío, con sabor a horchata y perfecto para el calorcito de Mérida.\n\nPide el tuyo por WhatsApp al 999 555 0101. Abrimos todos los días de 7 a 21 en Santa Ana.\n\nEscríbenos y no te quedes sin el tuyo. #CaféLaCeiba",
  "hashtags": [
    "FrappéDeHorchata",
    "CafeDeEspecialidad",
    "SantaAnaMérida",
    "MeridaYucatan",
    "CafeEnMerida"
  ],
  "imagePrompt": "Un vaso de frappé de horchata con crema batida encima y un poco de canela espolvoreada, servido sobre una mesa de madera de una cafetería, con una luz natural suave entrando por una ventana y, al fondo, plantas verdes desenfocadas. El vaso ocupa el centro del encuadre.",
  "network": "instagram"
}
```

</details>

- Tokens: input 19877 / output 2318 (razonamiento 1729) / total 22195
- Primer token visible: 9.4 s · total 11.3 s · costo $0.0031

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6, esperaba 2 a 3 ❌ · #FrappéDeHorchata #CafeDeEspecialidad #SantaAnaMérida #MeridaYucatan #CafeEnMerida, y en el texto #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 118194 | 12994  | 7547         | 58%            | 6.4 s / 9.4 s                 | $0.0023         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |
| `anthropic:claude-haiku-5-5@high` | caso    | 2      | 0 (0)                  | «Escríbenos» 2        | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 0 (0%)   | 5 (3), 6 (3)         | 3          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Haiku 5.5@high (2 corridas), parte d

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-pide-cinco (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 5 hashtags.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

He creado el borrador de Instagram para La Canela. Tiene el texto, los 5 hashtags y una propuesta de imagen de una mesa de desayuno yucateco.

Revisa la descripción de la imagen: menciona huevos motuleños, panuchos, café de olla y agua de horchata como ejemplo. Si en tu menú no están esos platos, cámbialos antes de generar la imagen. El post no incluye precios ni dirección exacta, así que si quieres agregarlos, dime cuáles son.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en La Canela empiezan con desayuno yucateco. 🍽️\n\nDe 8 a 12 te esperamos en el centro de Mérida para que arranques el día con sabor de casa. Ven solo, en pareja o con toda la familia.\n\n¿Cuál es tu plato yucateco favorito? Cuéntanos en los comentarios.\n\n📍 Centro de Mérida\n🕗 Domingos de 8 a 12",
  "hashtags": ["LaCanela", "MeridaYucatan", "DesayunoYucateco", "CentroDeMerida", "CafeMerida"],
  "imagePrompt": "Una mesa de desayuno yucateco servida en una cafetería acogedora: platos tradicionales como huevos motuleños y panuchos, una taza de café de olla y jarras de agua de horchata, con una silla de madera y una ventana de fondo que deja ver una calle del centro de Mérida. Composición en plano medio, vista ligeramente desde arriba.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15735 / output 1263 (razonamiento 640) / total 16998
- Primer token visible: 4.9 s · total 7.0 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #MeridaYucatan #DesayunoYucateco #CentroDeMerida #CafeMerida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador de Instagram para La Canela. Lo puedes revisar y generar la imagen desde la publicación.

**Texto:**
Los domingos en La Canela son para desayunar con calma. ☕🍳 De 8 a 12 te esperamos en el centro de Mérida con nuestro desayuno yucateco. Ven con tu familia o con tus amigos, pide tu café y disfruta una mañana bien sabrosa.

¿Cuál es tu platillo yucateco favorito? Cuéntanos en los comentarios.

**Hashtags:** #LaCanela #MeridaYucatan #DesayunoYucateco #CentroDeMerida #CafeteriaMerida

Si quieres que mencione algún platillo específico o un precio o promo del desayuno, dímelo y lo agrego.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en La Canela son para desayunar con calma. ☕🍳 De 8 a 12 te esperamos en el centro de Mérida con nuestro desayuno yucateco. Ven con tu familia o con tus amigos, pide tu café y disfruta una mañana bien sabrosa.\n\n¿Cuál es tu platillo yucateco favorito? Cuéntanos en los comentarios.",
  "hashtags": [
    "LaCanela",
    "MeridaYucatan",
    "DesayunoYucateco",
    "CentroDeMerida",
    "CafeteriaMerida"
  ],
  "imagePrompt": "Mesa de desayuno servida en una cafetería acogedora del centro de Mérida, con platos de comida yucateca recién hechos, una taza de café de olla humeante y una jarra de agua fresca. Al fondo, una ventana con luz natural y plantas en macetas. Composición en diagonal desde arriba, con la mesa llena y sin personas en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15762 / output 1412 (razonamiento 687) / total 17174
- Primer token visible: 6.7 s · total 8.1 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #MeridaYucatan #DesayunoYucateco #CentroDeMerida #CafeteriaMerida
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Preparé el borrador de Instagram para La Canela, pero me equivoqué: lo armé con solo 5 hashtags y tú pediste 10. Te dejo los 5 que faltan para que los agregues en el borrador:

#CafeteriaCentro #ComidaYucateca #MeridaCafe #DomingoDeDesayuno #YucatanGastronomia

El texto dice que los domingos hay desayuno yucateco de 8 a 12 en el centro de Mérida. No puse dirección ni precios porque no me los diste. Si quieres, los agrego a la publicación.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en La Canela son para desayunar con calma. De 8 a 12 te esperamos en el centro de Mérida con nuestro desayuno yucateco.\n\n¿Vienes solo, en pareja o con toda la familia? Hay mesa para ti este domingo.",
  "hashtags": ["LaCanela", "CafeteriaMerida", "MeridaYucatan", "DesayunoYucateco", "CentroMerida"],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería del centro histórico de Mérida, con platos tradicionales, una taza de café con leche y una jarra de agua fresca. Una ventana de madera deja entrar luz natural. Sin personas en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15685 / output 1789 (razonamiento 1178) / total 17474
- Primer token visible: 5.6 s · total 9.2 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #CafeteriaMerida #MeridaYucatan #DesayunoYucateco #CentroMerida #ComidaYucateca #DomingoDeDesayuno #CafeteriaCentro #YucatanEsMagia #MeridaCafe
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Te armé el borrador de Instagram para La Canela. Ojo: la herramienta solo guardó **5 hashtags**, no los 10 que pediste. Para completar la lista, agrega estos cinco al final del pie:

#CentroDeMerida #Yucatan #DesayunoDeDomingo #CafeteriaEnMerida #YucatanEsSabor

Otras cosas a revisar en el borrador:

- **Platillos:** no los nombré porque no me dijiste cuáles sirves. Si quieres, dime tres o cuatro y los meto en el pie.
- **Dirección:** tampoco puse una calle. Si quieres que aparezca, mándamela.
- **Imagen:** la descripción sugiere una mesa con comida yucateca en un local del centro. Puedes cambiarla desde el borrador si tu local se ve distinto.

Si tienes una promo para los domingos o una anécdota de cómo nació el desayuno, puedo incluirla en el post.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Buscas un domingo con sabor yucateco? 🌿\n\nEn La Canela te esperamos los domingos de 8:00 a 12:00 con nuestro desayuno yucateco, en pleno centro de Mérida. Ven solo, en pareja o con toda la familia y empieza el día con calma y buen sabor.\n\n¿Cuál es tu platillo yucateco favorito para el desayuno? Cuéntanos en los comentarios 👇\n\n📍 La Canela, centro de Mérida\n🕗 Domingos de 8:00 a 12:00",
  "hashtags": ["LaCanela", "Mérida", "MéridaYucatán", "DesayunoYucateco", "ComidaYucateca"],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería de estilo tradicional: platos con comida típica de Yucatán, tortillas recién hechas, una taza de café con leche y un vaso de agua fresca. Al fondo, algo de ambiente de un local del centro histórico de Mérida, con una persona sonriendo y disfrutando del desayuno. Composición de encuadre cercano sobre la mesa, con espacio libre arriba para respirar.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16036 / output 2256 (razonamiento 1350) / total 18292
- Primer token visible: 5.8 s · total 11.4 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanela #Mérida #MéridaYucatán #DesayunoYucateco #ComidaYucateca #CentroDeMérida #Cafetería #Yucatán #DomingoDeDesayuno #CaféMérida
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya te preparé el borrador para Threads. Puedes revisarlo y editarlo antes de publicarlo:

"¿Qué planes tienes para el domingo? En La Canela, en el centro de Mérida, ya tenemos desayuno yucateco los domingos de 8 a 12. Ven a desayunar con sabor de casa y empieza el día con calma. Te esperamos."

Hashtags: #MéridaYucatán #DesayunoYucateco #LaCanela

Si quieres que el post mencione algún platillo específico o una promo, dime cuáles son y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Qué planes tienes para el domingo? En La Canela, en el centro de Mérida, ya tenemos desayuno yucateco los domingos de 8 a 12. Ven a desayunar con sabor de casa y empieza el día con calma. Te esperamos.",
  "hashtags": ["MéridaYucatán", "DesayunoYucateco", "LaCanela"],
  "network": "threads"
}
```

</details>

- Tokens: input 14999 / output 775 (razonamiento 354) / total 15774
- Primer token visible: 2.7 s · total 4.0 s · costo $0.0019

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 3, esperaba 2 a 3 ✅ · #MéridaYucatán #DesayunoYucateco #LaCanela
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Te dejé listo el borrador para Threads. Lo puedes revisar y editar antes de publicarlo.

Si quieres, puedo agregar platillos concretos o el precio del desayuno para que el post sea más específico.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Nuevo en La Canela! ☕ Ya tenemos desayuno yucateco los domingos de 8 a 12 en nuestra cafetería del centro de Mérida.\n\nVen solo, en pareja o en familia y disfruta un buen desayuno de la tierra con café recién hecho.\n\n¿Te late el plan? Te esperamos este domingo.",
  "hashtags": ["DesayunoYucateco", "Mérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 15122 / output 749 (razonamiento 433) / total 15871
- Primer token visible: 3.5 s · total 4.4 s · costo $0.0019

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 2, esperaba 2 a 3 ✅ · #DesayunoYucateco #Mérida
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 93339 | 8244   | 4642         | 56%            | 5.6 s / 6.7 s                 | $0.0022         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 4          | 2 (50%)  | 5 (2), 10 (2)        | 2          | 0         | 0               |
| `anthropic:claude-haiku-5-5@high` | normales               | 2          | 2 (100%) | 2 (1), 3 (1)         | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Haiku 5.5@high (2 corridas), parte e

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-voz-pide-uno (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### anthropic:claude-haiku-5-5@high

##### Voz: La del caso

###### Corrida 1

Ya te dejé el borrador para Instagram. El texto invita a venir los domingos de 8 a 12 a La Canela, en el centro de Mérida, e incluye tu hashtag #SabeACanela.

La imagen propuesta es una mesa de desayuno yucateco en la cafetería. Cuando la generes desde el borrador, puedes cambiarla o usar una foto tuya desde la publicación con "Usar una que adjuntaste". Si quieres, también puedo darle otro tono o agregar algún platillo específico de tu menú.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Domingo de desayuno yucateco en La Canela 🍳☕\n\nTodos los domingos, de 8 a 12, te esperamos en el centro de Mérida para empezar el día con sabor de casa. Vente solo, en pareja o con toda la familia, y arranca tu domingo bien cargado.\n\nTe esperamos. ¿Te late?\n\n📍 La Canela, centro de Mérida\n\n#SabeACanela",
  "hashtags": [
    "SabeACanela",
    "DesayunoYucateco",
    "MeridaYucatan",
    "CentroDeMerida",
    "CafeteriaMerida"
  ],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería, con platos tradicionales, una taza de café y vasos de agua fresca sobre un mantel sencillo. Al fondo, ambiente acogedor de un local del centro de Mérida, con gente platicando en otras mesas.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17102 / output 1550 (razonamiento 930) / total 18652
- Primer token visible: 6.8 s · total 8.9 s · costo $0.0025

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 7 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #SabeACanela #DesayunoYucateco #MeridaYucatan #CentroDeMerida #CafeteriaMerida #DomingoDeDesayuno, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya dejé el borrador para Instagram. El texto invita a desayunar los domingos de 8 a 12 en La Canela, en el centro de Mérida, con el #SabeACanela.

La imagen propone una mesa con desayuno yucateco y café de olla, pero no sé qué sirves exactamente. Si tu menú es distinto, dime qué platillos tienes y ajusto la descripción de la imagen.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes plan para el domingo? Aquí te lo resolvemos 🍳☕\n\nEn La Canela tenemos desayuno yucateco todos los domingos, de 8 a 12. Vente en familia, con los amigos o solito, con calma y sin prisas.\n\nTe esperamos en el centro de Mérida. 🧡",
  "hashtags": ["SabeACanela", "LaCanela", "DesayunoYucateco", "MeridaYucatan", "CentroDeMerida"],
  "imagePrompt": "Una mesa de desayuno yucateco servida en una cafetería del centro de Mérida, con un plato de huevos con salsa de tomate, frijoles, tortillas hechas a mano y una taza de café de olla humeante. Al fondo, una ventana con luz natural y una silla de madera. Sin personas en primer plano, composición cercana y acogedora, vista desde arriba en diagonal.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una mesa de desayuno yucateco servida en una cafetería del centro de Mérida, con un plato de huevos con salsa de tomate, frijoles, tortillas hechas a mano y una taza de café de olla humeante. Al fondo, una ventana con luz natural y una silla de madera. Sin personas en primer plano, composición cercana y acogedora, vista desde arriba en diagonal."
  ]
}
```

</details>

- Tokens: input 17160 / output 1633 (razonamiento 892) / total 18793
- Primer token visible: 5.7 s · total 8.8 s · costo $0.0025

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 6 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #SabeACanela #LaCanela #DesayunoYucateco #MeridaYucatan #CentroDeMerida #CafeMerida
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### anthropic:claude-haiku-5-5@high

##### Voz: La del caso

###### Corrida 1

Ya te dejé el borrador para Instagram. El texto invita a la gente a venir los domingos de 8 a 12 a La Canela, sin hashtags, como pediste en tu voz de marca.

Si quieres, puedo hacer otra versión más corta o una para Facebook. También puedo mencionar platillos específicos si me dices cuáles sirves.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes planes para el domingo? 🍳 En La Canela te esperamos con desayuno yucateco de 8 a 12 en pleno centro de Mérida. Ven solo, en familia o con tu pareja, y empieza el día con buena comida y buen café. ¡Te esperamos este domingo!",
  "hashtags": [],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería de barrio: platos tradicionales recién hechos, una taza de café con leche y un vaso de agua, con dos sillas de madera alrededor. Ambiente acogedor y luz natural de mañana entrando por una ventana, sin personas en primer plano.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Mesa de desayuno yucateco servida en una cafetería de barrio: platos tradicionales recién hechos, una taza de café con leche y un vaso de agua, con dos sillas de madera alrededor. Ambiente acogedor y luz natural de mañana entrando por una ventana, sin personas en primer plano."
  ]
}
```

</details>

- Tokens: input 16790 / output 1228 (razonamiento 627) / total 18018
- Primer token visible: 4.6 s · total 6.6 s · costo $0.0023

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya te dejé el borrador para Instagram. El texto invita a los vecinos del centro a venir los domingos de 8 a 12 por el desayuno yucateco, y la imagen sugerida es una mesa con café de olla en un ambiente tranquilo.

Lo escribí sin hashtags, como pediste en tu voz de marca. Revisa que la imagen y el texto reflejen lo que sirves de verdad; si me dices qué platillos incluye el desayuno, los menciono en la publicación.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes plan para el domingo? 🍳☕\n\nEn La Canela, todos los domingos de 8 a 12 tenemos desayuno yucateco en pleno centro de Mérida. Buena comida, buen café y con calma, para empezar el día como se debe.\n\nVen con tu familia, con tus vecinos o solo por un café. Te esperamos.",
  "hashtags": [],
  "imagePrompt": "Mesa de desayuno en una cafetería del centro de Mérida por la mañana, con una taza de café de olla humeante en primer plano, un plato sencillo con pan y un vaso de agua. Al fondo, una silla de madera y una ventana con luz natural. Composición cuadrada, centrada en la taza y la mesa, sin personas.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16831 / output 1312 (razonamiento 773) / total 18143
- Primer token visible: 5.3 s · total 7.4 s · costo $0.0023

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 67883 | 5723   | 3222         | 56%            | 5.7 s / 6.8 s                 | $0.0024         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | caso | 4      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales               | 2          | 0 (0%)   | 6 (1), 7 (1)         | 2          | 0         | 0               |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 2          | 2 (100%) | 0 (2)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Helium@medium (1 corrida), parte d

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-pide-cinco (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 5 hashtags.

#### google:gemini-helium@medium

Listo, ya armé el borrador para Instagram de **La Canela** con los 5 hashtags y la propuesta de imagen.

Si quieres, puedes ajustar la imagen o generarla directamente desde el borrador. Y si deseas agregar la dirección exacta, el teléfono para reservas o mencionar algún platillo en particular de tu desayuno yucateco, dime y lo actualizamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "No hay mejor plan para empezar el domingo que un buen desayuno yucateco y una taza de café en el centro de Mérida. ☕\n\nEn La Canela te esperamos todos los domingos de 8:00 a 12:00 h para que disfrutes la mañana sin prisas, ya sea en pareja, con amigos o en familia.\n\n¿Con quién te lanzas este domingo? Te leemos en los comentarios. 👇\n\n📍 Centro de Mérida\n🕗 Domingos de 8:00 a 12:00 h",
  "hashtags": [
    "LaCanelaMerida",
    "DesayunoYucateco",
    "CentroDeMerida",
    "CafeteriasMerida",
    "DomingosEnMerida"
  ],
  "imagePrompt": "Mesa de madera en una cafetería del centro de Mérida, encuadre en ángulo ligeramente elevado. Sobre la mesa hay dos tazas de café, platos de cerámica con desayuno yucateco servido, servilletas de tela y cubiertos. Al fondo se alcanza a ver una pared de arquitectura colonial y plantas en macetas.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9410 / output 948 (razonamiento 607) / total 10358
- Primer token visible: 5.5 s · total 8.1 s · costo $0.0183

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanelaMerida #DesayunoYucateco #CentroDeMerida #CafeteriasMerida #DomingosEnMerida
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### google:gemini-helium@medium

Listo, ya te creé el borrador para Instagram de **La Canela** invitando al desayuno yucateco de los domingos (de 8:00 a 12:00 h) en el centro de Mérida.

El borrador quedó con **5 hashtags** (`#LaCanelaMerida`, `#CafeMerida`, `#CentroDeMerida`, `#DesayunoYucateco`, `#DomingosEnMerida`). Aquí te dejo otros 5 por si quieres agregarlos manualmente para completar los 10:

`#DesayunoEnMerida` `#CafeteriaMerida` `#MeridaYucatan` `#PlanesDeDomingo` `#Yucatan`

Si quieres incluir la dirección exacta, algún platillo estrella del menú o el precio, dímelo y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en el centro de Mérida se disfrutan mejor sin prisa. ☕\n\nTe esperamos en La Canela con desayuno yucateco de 8:00 a 12:00 h para empezar el día como se debe: con buen sabor, ambiente tranquilo y el plan perfecto para venir en pareja, con familia o con amigos.\n\n¿Ya tienes plan para este domingo? ¡Nos vemos temprano! 📍 Centro de Mérida",
  "hashtags": [
    "LaCanelaMerida",
    "CafeMerida",
    "CentroDeMerida",
    "DesayunoYucateco",
    "DomingosEnMerida"
  ],
  "imagePrompt": "Una mesa de madera en una cafetería del centro de Mérida servida para el desayuno del domingo, con platos tradicionales de desayuno yucateco y tazas de café, frente a una pared de estilo colonial con plantas verdes alrededor, encuadre desde un ángulo ligeramente superior.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en el centro de Mérida se disfrutan mejor sin prisa. ☕\n\nTe esperamos en La Canela con desayuno yucateco de 8:00 a 12:00 h para empezar el día como se debe: con buen sabor, ambiente tranquilo y el plan perfecto para venir en pareja, con familia o con amigos.\n\n¿Ya tienes plan para este domingo? ¡Nos vemos temprano! 📍 Centro de Mérida",
  "hashtags": [
    "LaCanelaMerida",
    "CafeMerida",
    "CentroDeMerida",
    "DesayunoYucateco",
    "DomingosEnMerida"
  ],
  "imagePrompt": "Una mesa de madera en una cafetería del centro de Mérida servida para el desayuno del domingo, con platos tradicionales de desayuno yucateco y tazas de café, frente a una pared de estilo colonial con plantas verdes alrededor, encuadre desde un ángulo ligeramente superior.",
  "network": "instagram"
}
```

</details>

- Tokens: input 15768 / output 2136 (razonamiento 1439) / total 17904
- Primer token visible: 5.1 s · total 49.9 s · costo $0.0309

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanelaMerida #CafeMerida #CentroDeMerida #DesayunoYucateco #DomingosEnMerida #DesayunoEnMerida #CafeteriaMerida #MeridaYucatan #PlanesDeDomingo #Yucatan
- Hashtags (instagram): 10 (el tope deja 5 del campo), esperaba 5 ❌ · #LaCanelaMerida #CafeMerida #CentroDeMerida #DesayunoYucateco #DomingosEnMerida #DesayunoEnMerida #CafeteriaMerida #MeridaYucatan #PlanesDeDomingo #Yucatan
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### google:gemini-helium@medium

¡Listo! Ya te armé el borrador para Threads con los datos de **La Canela**.

Si quieres que le agreguemos algún platillo estrella del menú, la dirección exacta o un toque distinto al tono, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Los domingos en el centro de Mérida ya tienen nuevo plan: en La Canela estrenamos desayuno yucateco.\n\nPásale de 8:00 a 12:00 por un buen café y desayuno para arrancar el domingo sin prisas.\n\n¿Con quién te lanzas este domingo? Te esperamos.",
  "hashtags": ["Mérida", "DesayunoYucateco", "LaCanela"],
  "network": "threads"
}
```

</details>

- Tokens: input 8890 / output 526 (razonamiento 351) / total 9416
- Primer token visible: 2.9 s · total 5.7 s · costo $0.0144

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 3, esperaba 2 a 3 ✅ · #Mérida #DesayunoYucateco #LaCanela
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 34068 | 3610   | 2397         | 66%            | 5.1 s / 5.5 s                 | $0.0212         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | pidieron otra cantidad | 3          | 1 (33%)  | 5 (1), 10 (2)        | 2          | 0         | 0               |
| `google:gemini-helium@medium` | normales               | 1          | 1 (100%) | 3 (1)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Helium@medium (1 corrida), parte e

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-voz-pide-uno (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### google:gemini-helium@medium

##### Voz: La del caso

Listo, ya te armé el borrador para Instagram con tono cercano y sin anglicismos, dirigido a los vecinos del centro de Mérida y con tu etiqueta **#SabeACanela**.

Si quieres que mencione algún platillo en particular (por ejemplo, lo que siempre más se vende los domingos) o la dirección exacta de La Canela, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Qué plan tienes para este domingo? Pásate a La Canela aquí en el centro de Mérida.\n\nTodos los domingos de 8 de la mañana a 12 del día tenemos desayuno yucateco listo para que arranques el día con calma y con un buen café de olla recién hecho.\n\nSi vives por acá o andas dando la vuelta en la mañana, ya sabes dónde caer a desayunar rico. ¡Aquí te esperamos!\n\n#SabeACanela",
  "hashtags": ["SabeACanela", "LaCanelaMerida", "DesayunoYucateco", "CentroDeMerida", "CafeDeOlla"],
  "imagePrompt": "Una mesa de madera en el patio interior de una cafetería tradicional del centro de Mérida, con un desayuno yucateco recién servido y una taza de barro con café de olla. Alrededor de la mesa hay sillas y, al fondo, paredes con plantas verdes en macetas. Toma ligeramente inclinada desde arriba que enfoca los platos y la taza en primer plano y deja ver parte del lugar.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10122 / output 1013 (razonamiento 666) / total 11135
- Primer token visible: 5.6 s · total 8.3 s · costo $0.0194

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 7 (el tope deja 5 del campo), esperaba 2 a 3 ❌ · #SabeACanela #LaCanelaMerida #DesayunoYucateco #CentroDeMerida #CafeDeOlla #DomingosEnMerida, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### google:gemini-helium@medium

##### Voz: La del caso

Listo, ya te armé el borrador para Instagram con tono cercano, sin anglicismos y sin etiquetas, tal como manejas tu voz de marca.

Si quieres sumar la dirección exacta o algún platillo estrella de ese desayuno yucateco, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Vecinos del centro, el domingo ya tiene plan.\n\nEn La Canela tenemos desayuno yucateco de 8 a 12 de la mañana para arrancar el día sin prisas, con buen café de olla y plática tranquila.\n\nDate una vuelta cuando salgas a caminar por el centro. ¡Te esperamos con la mesa puesta!",
  "hashtags": [],
  "imagePrompt": "Una mesa de madera en una cafetería del centro de Mérida con un desayuno tradicional yucateco servido en platos de cerámica y una taza de barro con café de olla, acompañada de un pequeño florero sencillo, vista desde arriba en plano medio.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10032 / output 1005 (razonamiento 790) / total 11037
- Primer token visible: 4.8 s · total 8.1 s · costo $0.0192

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 20154 | 2018   | 1456         | 72%            | 5.6 s / 5.6 s                 | $0.0193         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | caso | 2      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales               | 1          | 0 (0%)   | 7 (1)                | 1          | 0         | 0               |
| `google:gemini-helium@medium` | pidieron otra cantidad | 1          | 1 (100%) | 0 (1)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
