# Hashtags: con la guía

Mismos casos que `2026-12-26-reporte-hashtags-antes.md`, con `GUIA_DE_HASHTAGS` en las tres tools y el aviso de los que no entraron.

| Modelo                            | Casos                  | Cards | En rango  | Cuántos (cards)      | Con genéricos |
| --------------------------------- | ---------------------- | ----- | --------- | -------------------- | ------------- |
| `openai:gpt-6-luna@high`          | normales               | 33    | 32 (97%)  | 2 (1), 3 (31), 4 (1) | 0             |
| `openai:gpt-6-luna@high`          | pidieron otra cantidad | 10    | 10 (100%) | 0 (4), 5 (6)         | 0             |
| `anthropic:claude-haiku-5-5@high` | normales               | 22    | 22 (100%) | 2 (4), 3 (18)        | 0             |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 6     | 6 (100%)  | 0 (2), 5 (4)         | 0             |
| `google:gemini-helium@medium`     | normales               | 11    | 11 (100%) | 3 (11)               | 0             |
| `google:gemini-helium@medium`     | pidieron otra cantidad | 3     | 3 (100%)  | 0 (1), 5 (2)         | 0             |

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

Listo: preparé el borrador para Instagram con la promo del viernes 30 de octubre, de 6 a 11 p. m., solo en sucursal. La imagen se genera desde el borrador cuando quieras.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes se arma en El Trompo Feliz! 🌮🔥\n\nCaele por nuestra promo 2x1 en tacos al pastor, solo en sucursal, de 6 a 11 p. m.\n\nViernes 30 de octubre. ¡Te esperamos con hambre!",
  "hashtags": ["TacosAlPastor", "Taquería", "Promo2x1"],
  "imagePrompt": "Un plato con tacos al pastor recién servidos, con piña, cebolla y cilantro, acompañado de limones y salsa, sobre una mesa de taquería. Al fondo, se ve un trompo de pastor y el ambiente de una sucursal concurrida; los tacos son el centro de la composición.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8862 / output 311 (razonamiento 89) / total 9173
- Primer token visible: 3.5 s · total 6.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TacosAlPastor #Taquería #Promo2x1
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo, aquí tienes el borrador para Instagram con la promo del viernes 30 de octubre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes 30 de octubre se arma en El Trompo Feliz! 🌮🔥\n\nCaile por unos tacos al pastor y aprovecha el 2x1, solo en sucursal, de 6 a 11 pm.\n\nEtiqueta a quien te va a acompañar. ¡Aquí te esperamos!",
  "hashtags": ["TacosAlPastor", "Taquería", "ElTrompoFeliz"],
  "imagePrompt": "Una orden de tacos al pastor recién servidos en una mesa de taquería, con cebolla, cilantro, limón y salsa al lado; encuadre cercano y apetitoso, con espacio alrededor para que se aprecie la escena.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una orden de tacos al pastor recién servidos en una mesa de taquería, con cebolla, cilantro, limón y salsa al lado; encuadre cercano y apetitoso, con espacio alrededor para que se aprecie la escena."
  ]
}
```

</details>

- Tokens: input 8994 / output 423 (razonamiento 176) / total 9417
- Primer token visible: 3.7 s · total 5.0 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TacosAlPastor #Taquería #ElTrompoFeliz
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram con la promo del viernes 30 de octubre, de 6 a 11 pm, solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes se arma el 2x1! 🌮🔥\n\nCaile a El Trompo Feliz por tacos al pastor: pagas uno y te llevas dos. Te esperamos el viernes 30 de octubre, de 6 a 11 pm.\n\nPromo solo en sucursal. ¡Cáele con hambre!",
  "hashtags": ["TacosAlPastor", "TaqueríaMexicana", "PromoDeTacos"],
  "imagePrompt": "Una orden de tacos al pastor recién servidos en una mesa de taquería, con el trompo de pastor visible al fondo y un ambiente concurrido de barrio. Composición cercana que destaque los tacos y deje ver parte del local.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8923 / output 367 (razonamiento 158) / total 9290
- Primer token visible: 1.8 s · total 4.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TacosAlPastor #TaqueríaMexicana #PromoDeTacos
- ¿Hashtag genérico?: no ✅

### tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: ya quedó el borrador para TikTok, con un gancho desde el inicio y una duración estimada de 35 a 42 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho con IA y uno de motion graphics son lo mismo? No, y esta diferencia cambia cómo se siente tu mensaje.",
  "script": "[0–4 s | A cámara] ¿Un video hecho con IA y uno de motion graphics son lo mismo? No, y esta diferencia cambia cómo se siente tu mensaje.\n\n[4–18 s | Mostrar un ejemplo de escena generada y luego gráficos animados] Un video hecho 100% con IA genera con inteligencia artificial sus imágenes en movimiento: puede crear personas, escenarios o situaciones desde una instrucción. Busca que veas una escena.\n\n[18–32 s | Mostrar formas, íconos y texto animándose] El motion graphics anima elementos gráficos —como texto, formas, íconos o ilustraciones— para explicar una idea con ritmo y claridad. Busca que entiendas un mensaje.\n\n[32–40 s | A cámara] En corto: la IA suele construir escenas; el motion graphics anima diseño. Y sí, también pueden combinarse. ¿Cuál usarías para explicar tu idea?",
  "caption": "No es solo una diferencia técnica: cambia lo que ve y entiende tu audiencia. ¿Tú cuál elegirías?",
  "hashtags": ["produccionaudiovisual", "motiongraphics", "inteligenciaartificial"],
  "recordingNotes": "Duración estimada: 35–42 segundos. Cambia de plano o muestra un ejemplo visual con cada definición; usa subtítulos para reforzar «escena» y «mensaje».",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9173 / output 467 (razonamiento 96) / total 9640
- Primer token visible: 2.6 s · total 5.6 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #produccionaudiovisual #motiongraphics #inteligenciaartificial
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: te dejé un guion con gancho desde el inicio y duración estimada de 35–45 segundos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho con IA y uno de motion graphics son lo mismo? No: cambia quién —o qué— construye cada escena.",
  "script": "Un video hecho 100% con IA se genera a partir de instrucciones: describes lo que quieres y la herramienta crea las imágenes en movimiento, y a veces también la voz o el audio. El resultado puede ser más impredecible y difícil de ajustar con precisión.\n\nEn motion graphics, los elementos gráficos —como texto, formas, íconos y logotipos— se animan de manera intencional, cuadro por cuadro o con herramientas de animación. Eso da más control sobre el ritmo, la composición y cada detalle.\n\nEn corto: IA genera escenas; motion graphics anima diseño. Y sí, también puedes combinarlos. ¿Cuál elegirías para tu próximo video?",
  "caption": "IA o motion graphics: no son lo mismo, aunque se pueden combinar. ¿Cuál usarías para tu próximo video?",
  "hashtags": ["videoconIA", "motiongraphics", "producciónaudiovisual"],
  "recordingNotes": "Duración estimada: 35–45 segundos a ritmo conversacional. Usa cortes rápidos entre ejemplos visuales: una escena generada con IA y elementos gráficos animados. Remata con la pregunta a cámara.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9099 / output 509 (razonamiento 191) / total 9608
- Primer token visible: 1.3 s · total 7.3 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #videoconIA #motiongraphics #producciónaudiovisual
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: te dejé un guion para TikTok de aproximadamente 43 segundos, con un gancho directo y sugerencias visuales para acompañar cada diferencia.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Un video hecho con IA y uno de motion graphics son lo mismo? No, y esta diferencia importa.",
  "script": "[0–5 s] ¿Un video hecho con IA y uno de motion graphics son lo mismo? No, y esta diferencia importa.\n\n[5–17 s] Un video hecho 100% con IA se genera principalmente con herramientas de inteligencia artificial: puedes describir una escena y obtener imágenes en movimiento, voces o hasta música.\n\n[17–30 s] En motion graphics, en cambio, se animan elementos gráficos diseñados: textos, formas, íconos, ilustraciones o gráficos. Hay más control sobre qué aparece y cuándo.\n\n[30–40 s] En corto: la IA genera contenido; el motion graphics anima diseño. Y sí, también puedes combinar ambos.\n\n[40–43 s] ¿Cuál usarías para explicar tu idea?",
  "caption": "IA generativa y motion graphics pueden verse parecidos, pero se crean de formas distintas. ¿Cuál te funciona mejor para comunicar una idea?",
  "hashtags": ["produccionaudiovisual", "motiongraphics", "inteligenciaartificial"],
  "recordingNotes": "Acompaña cada definición con un ejemplo visual sencillo: una escena generada frente a texto, formas e íconos animados. Mantén cortes ágiles y muestra en pantalla las palabras “IA genera” y “motion graphics anima”.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 9137 / output 511 (razonamiento 150) / total 9648
- Primer token visible: 2.7 s · total 7.1 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #produccionaudiovisual #motiongraphics #inteligenciaartificial
- ¿Hashtag genérico?: no ✅

### tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: ya tienes el borrador para LinkedIn de **Lente y Sazón**, con tono corporativo y cercano, y una invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Hoy presento Lente y Sazón, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nUna propuesta para mostrar cada platillo, espacio y detalle de tu restaurante con imágenes cuidadas y profesionales, listas para comunicar lo que hace especial a tu negocio.\n\nSi estás buscando fotografía para tu restaurante, escríbeme por DM y platicamos sobre lo que necesitas.",
  "hashtags": ["FotografíaGastronómica", "RestaurantesMérida", "FotografíaProfesional"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8731 / output 228 (razonamiento 60) / total 8959
- Primer token visible: 2.5 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografíaGastronómica #RestaurantesMérida #FotografíaProfesional
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador para LinkedIn, con un tono corporativo y cercano y una invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Presento Lente y Sazón, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nCreo imágenes que ayudan a mostrar la esencia de cada espacio y los detalles de su propuesta gastronómica, para que su comunicación visual esté a la altura de la experiencia que ofrecen.\n\nSi tienes un restaurante y quieres conocer más, escríbeme por DM. Me encantará platicar contigo.",
  "hashtags": ["FotografíaGastronómica", "RestaurantesMérida", "FotografíaProfesional"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8734 / output 218 (razonamiento 57) / total 8952
- Primer token visible: 2.0 s · total 3.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografíaGastronómica #RestaurantesMérida #FotografíaProfesional
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo. El borrador para LinkedIn presenta **Lente y Sazón** e invita a restaurantes de Mérida a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Hoy quiero presentarles **Lente y Sazón**, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nUna propuesta pensada para ayudar a los restaurantes a mostrar su esencia a través de imágenes cuidadas y profesionales.\n\nSi tienes un restaurante en Mérida y quieres conocer más, escríbeme por DM. Me encantará platicar contigo.",
  "hashtags": ["FotografíaGastronómica", "RestaurantesMérida", "FotografíaProfesional"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8754 / output 249 (razonamiento 91) / total 9003
- Primer token visible: 2.4 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografíaGastronómica #RestaurantesMérida #FotografíaProfesional
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 80407 | 3283   | 1068         | 33%            | 2.5 s / 3.7 s                 | $0.0003         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 9          | 9 (100%) | 3 (9)                | 0          | 0         | 0               |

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

Listo: armé el carrusel para Instagram de **La Canela** con cinco tips para preparar mejor café en casa. Puedes revisar el borrador y generar las imágenes desde ahí.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "☕️ ¿Quieres que tu café en casa quede todavía mejor? Guarda estos tips de La Canela:\n\n1. **Empieza con café fresco.** Revisa la fecha de tueste y guarda los granos en un recipiente bien cerrado, lejos del calor y la luz.\n2. **Muele justo antes de prepararlo.** Ajusta la molienda al método que uses: más gruesa para prensa francesa y más fina para espresso.\n3. **Cuida la proporción.** Como punto de partida, prueba 15 g de café por cada 240 ml de agua y ajusta a tu gusto.\n4. **No uses el agua hirviendo recién salida de la tetera.** Déjala reposar unos segundos antes de verterla.\n5. **Dale una limpieza a tu equipo.** Los residuos de café pueden cambiar el sabor de tu siguiente taza.\n\n¿Cuál de estos tips vas a probar primero? Guárdalo para tu próxima preparación. — La Canela",
  "hashtags": ["CafeEnCasa", "PrepararCafe", "CulturaDelCafe"],
  "imagePrompt": "Una taza de café recién preparado sobre una mesa de cocina, acompañada de una jarra y granos de café enteros; composición sencilla con la taza como protagonista y espacio libre alrededor.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una taza de café recién preparado sobre una mesa de cocina, acompañada de una jarra y granos de café enteros; composición sencilla con la taza como protagonista y espacio libre alrededor.",
    "Granos de café enteros junto a un molino manual y café recién molido cayendo en un recipiente, vistos de cerca sobre una barra de cocina.",
    "Una báscula pequeña con una porción de café molido y, al lado, una taza medidora con agua, dispuestos en una estación de preparación casera.",
    "Una tetera vertiendo agua caliente sobre café molido en un filtro colocado sobre una taza, capturando el momento de la preparación sin mostrar texto.",
    "Una persona enjuagando con agua un filtro reutilizable y limpiando el equipo de café sobre el fregadero de una cocina ordenada."
  ]
}
```

</details>

- Tokens: input 9706 / output 829 (razonamiento 321) / total 10535
- Primer token visible: 5.3 s · total 10.0 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeEnCasa #PrepararCafe #CulturaDelCafe
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya quedó el borrador del carrusel para Instagram. Para acompañar las imágenes, puedes poner estos textos en las láminas:

1. **5 tips para preparar mejor café en casa**
2. **Muele justo antes de preparar.** Así conservas mejor el aroma.
3. **Empieza con agua fresca** y limpia tu cafetera antes de usarla.
4. **Cuida la proporción:** prueba con 15 g de café por 240 ml de agua.
5. **Vierte el agua de manera uniforme** para una extracción más pareja.
6. **Limpia tu equipo después de cada uso** para que los residuos no alteren el sabor.

El borrador incluye también el caption y los hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres disfrutar más tu café en casa? ☕ En La Canela te compartimos cinco ajustes sencillos: muele el café justo antes de prepararlo, usa agua fresca, prueba una proporción cercana a 1:16 (por ejemplo, 15 g de café por 240 ml de agua), vierte el agua de manera uniforme y mantén limpio tu equipo. Guarda este carrusel para tu próxima taza y cuéntanos: ¿cómo preparas el tuyo?",
  "hashtags": ["CafeDeEspecialidad", "CafeEnCasa", "LaCanela"],
  "imagePrompt": "Portada: una mesa de cocina con una taza de café recién preparado, una cafetera manual, granos enteros y un molino; composición amplia que deje espacio libre alrededor de los objetos.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada: una mesa de cocina con una taza de café recién preparado, una cafetera manual, granos enteros y un molino; composición amplia que deje espacio libre alrededor de los objetos.",
    "Una persona moliendo granos de café justo antes de prepararlo, con el molino y una pequeña porción de granos visibles sobre la mesa.",
    "Una jarra con agua fresca junto a una cafetera manual y una tetera vertiendo agua sobre el café molido; composición que destaque el agua y el equipo.",
    "Una báscula de cocina con café molido en el filtro y una taza medida al lado, mostrando visualmente la preparación de una proporción precisa.",
    "Una persona vertiendo agua lentamente y de forma uniforme sobre café molido en una cafetera manual; el chorro de agua y el lecho de café son el centro de la composición.",
    "Una cafetera y una taza recién lavadas y secándose sobre un paño limpio, con utensilios sin residuos de café alrededor."
  ]
}
```

</details>

- Tokens: input 9516 / output 1349 (razonamiento 805) / total 10865
- Primer token visible: 3.3 s · total 14.3 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeEspecialidad #CafeEnCasa #LaCanela
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: quedó el borrador del carrusel para Instagram de **La Canela** en tus borradores. Te propongo este texto para cada lámina:

1. **Portada:** 4 tips para preparar mejor café en casa ☕
2. **Muele los granos justo antes de preparar.** Así conservan mejor su aroma.
3. **Mide el café y el agua.** Mantener una proporción constante te ayuda a repetir una taza que te guste.
4. **Vierte el agua poco a poco.** En métodos de filtro, hazlo de manera uniforme para una extracción más pareja.
5. **Cuida tus granos y tu equipo.** Guarda el café bien cerrado y limpia la cafetera con regularidad.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres que tu café de casa sepa todavía mejor? ☕ Prueba estos tips sencillos y disfruta cada taza. Guarda el carrusel para la próxima vez que prepares café y cuéntanos: ¿cuál método usas?",
  "hashtags": ["CafeEnCasa", "TipsDeCafe", "LaCanela"],
  "imagePrompt": "Una taza de café recién preparado al centro de una mesa de cocina; alrededor, una cafetera, un molino y granos de café como pistas visuales de una guía para preparar café en casa.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una taza de café recién preparado al centro de una mesa de cocina; alrededor, una cafetera, un molino y granos de café como pistas visuales de una guía para preparar café en casa.",
    "Una persona moliendo granos de café justo antes de prepararlo, con el molino y una pequeña porción de granos visibles sobre la mesa.",
    "Una báscula de cocina junto a una jarra para café y granos medidos en un recipiente, mostrando la importancia de mantener una proporción constante entre café y agua.",
    "Una tetera vertiendo agua caliente de manera pausada sobre café molido en un método de filtro, con la taza lista debajo.",
    "Una taza de café junto a un recipiente hermético con granos y una cuchara limpia, mostrando almacenamiento adecuado y equipo limpio."
  ]
}
```

</details>

- Tokens: input 9233 / output 989 (razonamiento 527) / total 10222
- Primer token visible: 3.0 s · total 12.0 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeEnCasa #TipsDeCafe #LaCanela
- ¿Hashtag genérico?: no ✅

### tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: te preparé el borrador para Facebook. Este sábado es 31 de octubre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre este sábado! 🌿☕\n\nTe esperamos en el centro de Mérida para disfrutar de tu café en nuestro nuevo espacio al aire libre. Ven a conocerla y comparte este anuncio con quien te gustaría invitar.\n\n¡Nos vemos en La Canela!",
  "hashtags": ["CafeteríasMérida", "CentroDeMérida", "LaCanela"],
  "imagePrompt": "Terraza de una cafetería en el centro de Mérida, con mesas para clientes y una entrada que conecta con el interior de La Canela; encuadre amplio que muestre el espacio y su ambiente acogedor.",
  "network": "facebook"
}
```

</details>

- Tokens: input 8820 / output 388 (razonamiento 199) / total 9208
- Primer token visible: 3.0 s · total 8.3 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #CafeteríasMérida #CentroDeMérida #LaCanela
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Facebook anunciando la apertura de la terraza este sábado 31 de octubre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre sus puertas! ☕🌿 A partir de este sábado 31 de octubre, te esperamos en el centro de Mérida para disfrutar de tu visita al aire libre. ¡Ven a conocerla!",
  "hashtags": ["LaCanelaMérida", "CafeteríasMérida", "CentroDeMérida"],
  "imagePrompt": "Terraza de una cafetería llamada La Canela en el centro de Mérida, con mesas y sillas listas para recibir clientes, plantas y la fachada del local visible; composición que muestre claramente el espacio de la terraza.",
  "network": "facebook"
}
```

</details>

- Tokens: input 8847 / output 331 (razonamiento 152) / total 9178
- Primer token visible: 3.4 s · total 4.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #LaCanelaMérida #CafeteríasMérida #CentroDeMérida
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Facebook con la apertura este sábado 31 de octubre. La imagen se generará desde el borrador si decides usarla.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abrió! ☕🌿\n\nA partir de este sábado 31 de octubre, ven a disfrutarla en pleno centro de Mérida. Te esperamos.",
  "hashtags": ["CafeteríasMérida", "CentroDeMérida", "LaCanela"],
  "imagePrompt": "Terraza de una cafetería llamada La Canela en el centro de Mérida, con mesas y sillas listas para recibir clientes, plantas y la fachada de la cafetería al fondo.",
  "network": "facebook"
}
```

</details>

- Tokens: input 8759 / output 321 (razonamiento 151) / total 9080
- Primer token visible: 2.5 s · total 5.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #CafeteríasMérida #CentroDeMérida #LaCanela
- ¿Hashtag genérico?: no ✅

### tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

#### openai:gpt-6-luna@high

##### Corrida 1

Ya te dejé el carrusel como borrador para Instagram: explica qué hace un Pull Request, qué significa Merge Request y por qué, para quien empieza, la diferencia principal es el nombre que usa cada plataforma.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿PR o MR? Para empezar: son dos nombres para casi la misma idea. En GitHub se llama Pull Request y en GitLab, Merge Request. En ambos casos propones integrar los cambios de una rama a otra para que el equipo pueda revisarlos, correr pruebas y decidir si los acepta. No son comandos de Git: son funciones de las plataformas para colaborar. Guarda este carrusel para tu próxima contribución. 👩‍💻",
  "hashtags": ["GitParaPrincipiantes", "DesarrolloDeSoftware", "GitHub"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona principiante frente a una laptop con dos ramas visuales de código que se juntan, con expresión curiosa; composición sencilla para portada educativa, sin texto.",
    "Una persona desarrolladora señala una rama separada de un proyecto de código en una pantalla, mientras otra persona revisa los cambios desde otra laptop; escena de colaboración, sin palabras legibles ni logotipos.",
    "Una pantalla de laptop muestra de forma visual una solicitud de revisión de cambios entre dos ramas de código, con una persona revisora examinándolos y comentarios representados por íconos, sin texto legible.",
    "Dos laptops lado a lado muestran interfaces genéricas distintas para colaborar en código, con una solicitud que propone integrar una rama en otra en ambas; sin marcas, logotipos ni texto legible.",
    "Dos ramas visuales de código llegan a un mismo proyecto, mientras dos personas colaboradoras revisan juntas los cambios; composición de cierre que comunica que el proceso es parecido aunque cambie el nombre, sin texto."
  ]
}
```

</details>

- Tokens: input 9419 / output 628 (razonamiento 239) / total 10047
- Primer token visible: 3.5 s · total 8.8 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #GitParaPrincipiantes #DesarrolloDeSoftware #GitHub
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador del carrusel para Instagram con cinco slides. Explica las ramas y compara Pull Request en GitHub con Merge Request en GitLab; también aclara que no son comandos de Git. Las imágenes se generan desde el borrador.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si estás empezando con Git, quédate con esto: un Pull Request y un Merge Request son, en esencia, una propuesta para revisar e integrar cambios de una rama a otra. La diferencia principal es cómo los llama cada plataforma: GitHub usa Pull Request y GitLab usa Merge Request. No son comandos de Git. Guarda este carrusel para tu próximo flujo de trabajo.",
  "hashtags": ["GitParaPrincipiantes", "DesarrolloDeSoftware", "GitHub"],
  "imagePrompt": "Portada de un carrusel educativo sobre Git: una persona principiante frente a una laptop, con dos ramas de código que se unen visualmente y dos tarjetas pequeñas que dicen exactamente “Pull Request” y “Merge Request”; incluir el título exacto “Pull Request vs. Merge Request” y debajo “¿Son diferentes?”",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo sobre Git: una persona principiante frente a una laptop, con dos ramas de código que se unen visualmente y dos tarjetas pequeñas que dicen exactamente “Pull Request” y “Merge Request”; incluir el título exacto “Pull Request vs. Merge Request” y debajo “¿Son diferentes?”",
    "Una persona trabaja en una rama separada representada como un camino lateral que sale de una línea principal de código; incluir el título exacto “Primero: las ramas” y el texto exacto “Trabajas aparte y propones integrar tus cambios a otra rama.”",
    "Una propuesta de cambios de código abierta para revisión, con dos personas colaborando frente a una pantalla; incluir el título exacto “Pull Request (PR)” y el texto exacto “Así lo llama GitHub: una solicitud para revisar y luego integrar cambios.”",
    "Una propuesta de cambios de código abierta para revisión, con dos personas colaborando frente a una pantalla; incluir el título exacto “Merge Request (MR)” y el texto exacto “Así lo llama GitLab: una solicitud para revisar y luego integrar cambios.”",
    "Una comparación clara entre dos interfaces abstractas, una identificada como GitHub y otra como GitLab, con ambas mostrando ramas que llegan a una rama principal; incluir el título exacto “La diferencia, en corto” y el texto exacto “Cambia el nombre y la plataforma. La idea es casi la misma. No son comandos de Git.”"
  ]
}
```

</details>

- Tokens: input 10033 / output 1198 (razonamiento 628) / total 11231
- Primer token visible: 6.6 s · total 10.6 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #GitParaPrincipiantes #DesarrolloDeSoftware #GitHub
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé un carrusel de 5 slides para principiantes. Explica qué es un PR, para qué sirve y cómo se relaciona con un MR: la diferencia suele ser el nombre que usa cada plataforma —GitHub y GitLab, respectivamente—, aunque los detalles pueden variar según el flujo del equipo.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si apenas empiezas con Git, estos dos nombres pueden confundirte: Pull Request y Merge Request. En este carrusel te explico qué significan y por qué, en la práctica, son casi el mismo concepto. Guarda la guía para tu próximo proyecto y cuéntame: ¿usas GitHub o GitLab?",
  "hashtags": ["Git初心者", "GitHub", "GitLab"],
  "imagePrompt": "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para integrarse, con una solicitud de revisión representada por una tarjeta sencilla. Incluir el texto exacto: “Pull Request vs. Merge Request” y debajo “¿Qué cambia en Git?”. ",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para integrarse, con una solicitud de revisión representada por una tarjeta sencilla. Incluir el texto exacto: “Pull Request vs. Merge Request” y debajo “¿Qué cambia en Git?”.",
    "Infografía sencilla para principiantes: una rama principal y una rama de trabajo separada, con cambios de código señalados en la rama de trabajo y una solicitud dirigida hacia la rama principal. Incluir el texto exacto: “Un Pull Request (PR) propone integrar cambios de una rama a otra.” y debajo “Se revisa antes de aceptar.”",
    "Escena visual de un flujo de colaboración en Git: una persona crea una rama, otra revisa los cambios en una tarjeta y finalmente una flecha integra la rama al proyecto principal. Incluir el texto exacto: “¿Para qué sirve?” y debajo “Revisar cambios, conversar y correr pruebas antes de integrarlos.”",
    "Dos tarjetas de plataformas colocadas lado a lado, una identificada como GitHub y otra como GitLab, ambas conectadas con ramas de código que se proponen integrar. Incluir el texto exacto: “En GitHub: Pull Request (PR)” y debajo “En GitLab: Merge Request (MR)” y al final “La idea es muy parecida.”",
    "Cierre visual para principiantes: dos etiquetas, “PR” y “MR”, apuntando a una misma acción de revisión e integración de cambios entre ramas. Incluir el texto exacto: “La diferencia principal suele ser el nombre y la plataforma.” y debajo “PR ≈ MR. Revisa las reglas de tu equipo antes de integrar.”"
  ]
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Si apenas empiezas con Git, estos dos nombres pueden confundirte: Pull Request y Merge Request. En este carrusel te explico qué significan y por qué, en la práctica, son casi el mismo concepto. Guarda la guía para tu próximo proyecto y cuéntame: ¿usas GitHub o GitLab?",
  "hashtags": ["Git", "GitHub", "GitLab"],
  "imagePrompt": "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para integrarse, con una solicitud de revisión representada por una tarjeta sencilla. Incluir el texto exacto: “Pull Request vs. Merge Request” y debajo “¿Qué cambia en Git?”.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de un carrusel educativo para principiantes de Git. Mostrar dos ramas de código que se acercan para integrarse, con una solicitud de revisión representada por una tarjeta sencilla. Incluir el texto exacto: “Pull Request vs. Merge Request” y debajo “¿Qué cambia en Git?”.",
    "Infografía sencilla para principiantes: una rama principal y una rama de trabajo separada, con cambios de código señalados en la rama de trabajo y una solicitud dirigida hacia la rama principal. Incluir el texto exacto: “Un Pull Request (PR) propone integrar cambios de una rama a otra.” y debajo “Se revisa antes de aceptar.”",
    "Escena visual de un flujo de colaboración en Git: una persona crea una rama, otra revisa los cambios en una tarjeta y finalmente una flecha integra la rama al proyecto principal. Incluir el texto exacto: “¿Para qué sirve?” y debajo “Revisar cambios, conversar y correr pruebas antes de integrarlos.”",
    "Dos tarjetas de plataformas colocadas lado a lado, una identificada como GitHub y otra como GitLab, ambas conectadas con ramas de código que se proponen integrar. Incluir el texto exacto: “En GitHub: Pull Request (PR)” y debajo “En GitLab: Merge Request (MR)” y al final “La idea es muy parecida.”",
    "Cierre visual para principiantes: dos etiquetas, “PR” y “MR”, apuntando a una misma acción de revisión e integración de cambios entre ramas. Incluir el texto exacto: “La diferencia principal suele ser el nombre y la plataforma.” y debajo “PR ≈ MR. Revisa las reglas de tu equipo antes de integrar.”"
  ]
}
```

</details>

- Tokens: input 16968 / output 1738 (razonamiento 616) / total 18706
- Primer token visible: 5.4 s · total 16.6 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #Git初心者 #GitHub #GitLab
- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #Git #GitHub #GitLab
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 91301 | 7771   | 3638         | 47%            | 3.4 s / 6.6 s                 | $0.0006         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango  | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | --------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 10         | 10 (100%) | 3 (10)               | 0          | 0         | 0               |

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

No es puro cuento, pero tampoco hacen magia. Los hashtags pueden ayudar a darle contexto a tu publicación y a que la encuentren personas interesadas en ese tema; su efecto depende de la red y no garantiza más alcance.

Úsalos cuando aporten algo: elige unos pocos, específicos para el tema, tu nicho o tu ciudad. Evita ponerlos en todo por costumbre o llenar el texto de etiquetas genéricas: suele verse más como ruido que como estrategia. Lo principal sigue siendo que la publicación sea útil o interesante para tu audiencia.

- ¿Voseo?: no ✅

- Tokens: input 4174 / output 220 (razonamiento 102) / total 4394
- Primer token visible: 3.4 s · total 3.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

No es puro cuento, pero tampoco son botón mágico para volverte viral. Los hashtags pueden ayudar a dar contexto sobre el tema y a que algunas personas encuentren tu contenido; poner muchos o usar etiquetas genéricas no garantiza más alcance.

Mejor úsalos cuando aporten algo: elige 2 o 3 que describan bien el tema, tu nicho o tu ciudad. Si no hay etiquetas relevantes para esa publicación, no pasa nada por no poner ninguna. Y no hace falta poner los mismos en todo: que acompañen el contenido, no que lo sustituyan.

- ¿Voseo?: no ✅

- Tokens: input 4174 / output 230 (razonamiento 107) / total 4404
- Primer token visible: 2.8 s · total 3.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

##### Corrida 3

No es puro cuento, pero tampoco son varita mágica. Los hashtags pueden ayudar a **dar contexto** y a que alguien encuentre una publicación al buscar un tema; no garantizan más alcance ni compensan un contenido poco claro.

Mejor usa pocos y específicos —por ejemplo, del tema, nicho o ciudad— y solo cuando aporten algo. **No hace falta ponerlos en todo**: si se ven forzados o son demasiado generales, suelen añadir poco. Evalúa si te traen visitas o interacción y ajusta según la red y tu audiencia.

- ¿Voseo?: no ✅

- Tokens: input 4174 / output 233 (razonamiento 111) / total 4407
- Primer token visible: 2.9 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

### tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: armé el borrador para LinkedIn con `pre-commit` como ejemplo de hook que ejecuta el lint y los tests antes del commit.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción en el repositorio.\n\nUn ejemplo útil es `pre-commit`: corre antes de crear el commit. Ahí puedes configurar que se ejecuten el lint y los tests. Si alguno falla, el hook puede detener el commit para que corrijas el problema primero.\n\nAsí, algunas revisiones básicas pasan a formar parte del flujo normal de trabajo, en lugar de depender solo de que alguien las recuerde.\n\nEn corto: `pre-commit` te ayuda a detectar errores antes de que queden registrados en el historial del proyecto.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "CalidadDeCódigo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8817 / output 311 (razonamiento 101) / total 9128
- Primer token visible: 2.3 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #CalidadDeCódigo
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: te armé el borrador para LinkedIn.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción en el repositorio, como crear un commit.\n\nUn ejemplo útil es el hook `pre-commit`: antes de guardar el commit, corre el lint y los tests. Si alguno falla, el hook puede detener el proceso para que corrijas el problema antes de que ese cambio quede registrado.\n\nAsí, una revisión básica sucede en el momento oportuno: justo antes de confirmar el cambio. No reemplaza el code review ni la integración continua, pero ayuda a evitar errores sencillos desde el flujo local de desarrollo.\n\n¿Ya usas `pre-commit` en tus proyectos?",
  "hashtags": ["Git", "DesarrolloDeSoftware", "DevOps"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8874 / output 311 (razonamiento 115) / total 9185
- Primer token visible: 2.8 s · total 4.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #DevOps
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: armé el borrador para LinkedIn sobre los hooks de Git, usando `pre-commit` como ejemplo.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción específica en el repositorio.\n\nPor ejemplo, el hook `pre-commit` corre justo antes de crear un commit. Puedes configurarlo para ejecutar el lint y los tests: si algo falla, el commit se detiene hasta que lo corrijas.\n\nAsí detectas problemas antes de que lleguen al historial compartido del equipo. No reemplaza el CI, pero sí agrega una revisión rápida en el flujo local de desarrollo.\n\n¿Ya usas `pre-commit` en tus proyectos?",
  "hashtags": ["Git", "DesarrolloDeSoftware", "DevTools"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 8723 / output 190 (razonamiento 0) / total 8913
- Primer token visible: 0.4 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #DevTools
- ¿Hashtag genérico?: no ✅

### tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: ya tienes el borrador para Instagram. La imagen mostrará una taza de café con canela y piloncillo en una cafetería.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó el café de temporada de La Ceiba Café ☕ Lleva canela y piloncillo, cuesta $65 y estará disponible solo durante octubre. Ven por el tuyo antes de que termine el mes.",
  "hashtags": ["CafeDeTemporada", "CafeConCanela", "LaCeibaCafe"],
  "imagePrompt": "Una taza de café de temporada con una rama de canela y trozos de piloncillo sobre la mesa de una cafetería; composición cercana que destaque la taza y sus ingredientes, con el espacio de la cafetería al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8839 / output 338 (razonamiento 164) / total 9177
- Primer token visible: 1.8 s · total 4.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeTemporada #CafeConCanela #LaCeibaCafe
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Instagram con el precio de $65 y la disponibilidad de este mes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó nuestro café de temporada a La Ceiba Café ☕🌿 Con canela y piloncillo, por $65. Solo disponible este mes. Ven por el tuyo y disfruta un saborcito de temporada.",
  "hashtags": ["CafeDeTemporada", "CafeMexicano", "LaCeibaCafe"],
  "imagePrompt": "Una taza de café de temporada con una ramita de canela y un trozo de piloncillo sobre una mesa de cafetería; al fondo, el espacio acogedor de La Ceiba Café.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8661 / output 158 (razonamiento 0) / total 8819
- Primer token visible: 0.4 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeTemporada #CafeMexicano #LaCeibaCafe
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram con el precio, los ingredientes y la disponibilidad de este mes. ☕️

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Ya llegó el sabor de temporada a La Ceiba Café ☕️ Nuestro café con canela y piloncillo cuesta $65 y estará disponible solo durante este mes. Ven por el tuyo antes de que se acabe.",
  "hashtags": ["CafeDeTemporada", "CafeConCanela", "LaCeibaCafe"],
  "imagePrompt": "Una taza de café de temporada con canela y piloncillo servida sobre una mesa de cafetería, con una raja de canela y trozos de piloncillo junto a la taza. La escena ocurre en La Ceiba Café; composición cercana que muestra claramente la bebida y sus ingredientes.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8856 / output 335 (razonamiento 149) / total 9191
- Primer token visible: 3.4 s · total 4.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeTemporada #CafeConCanela #LaCeibaCafe
- ¿Hashtag genérico?: no ✅

### carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

#### openai:gpt-6-luna@high

##### Voz: La del caso

###### Corrida 1

Listo, te dejé el borrador para Instagram con el WhatsApp de pedidos y el hashtag de Café La Ceiba al cierre.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: falta #CaféLaCeiba ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana tenemos frappé de horchata 🥤✨\n\nPide el tuyo por WhatsApp al 999 555 0101. ¡Te esperamos en Santa Ana!",
  "hashtags": ["FrappéDeHorchata", "CaféDeEspecialidadMérida", "CaféLaCeiba"],
  "imagePrompt": "Un vaso de frappé de horchata como protagonista sobre una mesa de cafetería; al fondo, detalles acogedores de una cafetería de especialidad en el barrio de Santa Ana, Mérida. Composición vertical, con espacio libre alrededor del vaso.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10864 / output 533 (razonamiento 353) / total 11397
- Primer token visible: 5.7 s · total 7.2 s · costo $0.0009

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #FrappéDeHorchata #CaféDeEspecialidadMérida #CaféLaCeiba
- ¿Hashtag genérico?: no ✅

###### Corrida 2

**Error:** `Invalid prompt: your prompt was flagged as potentially violating our usage policy. Please try again with a different prompt: https://platform.openai.com/docs/guides/reasoning#advice-on-prompting`

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

###### Corrida 3

Listo: te preparé el borrador para Instagram con el WhatsApp de pedidos y el hashtag de Café La Ceiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: falta #CaféLaCeiba ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana tenemos frappé de horchata en Café La Ceiba 🥤🤍\n\nPide el tuyo por WhatsApp: 999 555 0101.",
  "hashtags": ["CaféLaCeiba", "FrappéDeHorchata", "CaféMérida"],
  "imagePrompt": "Un vaso de frappé de horchata servido sobre una mesa de café en Café La Ceiba, con una pequeña jarra de horchata al lado; encuadre cercano del vaso y un rincón acogedor de la cafetería de Santa Ana al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10714 / output 384 (razonamiento 207) / total 11098
- Primer token visible: 3.2 s · total 4.6 s · costo $0.0003

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CaféLaCeiba #FrappéDeHorchata #CaféMérida
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 86870 | 3243   | 1409         | 43%            | 2.8 s / 5.7 s                 | $0.0003         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |
| `openai:gpt-6-luna@high` | caso    | 2      | 0 (0)                  | «Escríbenos» 0        | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 8          | 8 (100%) | 3 (8)                | 0          | 0         | 0               |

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

Listo: preparé el borrador para Instagram de La Canela con los cinco hashtags que pediste.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a desayuno yucateco ☕🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. Ven a empezar el día con sabor local.",
  "hashtags": [
    "DesayunoYucateco",
    "CafeteríasMérida",
    "MéridaYucatán",
    "CentroDeMérida",
    "DesayunoEnMérida"
  ],
  "imagePrompt": "Una mesa de desayuno yucateco servida para dos personas dentro de una cafetería del centro de Mérida, con platos de comida regional, café y vasos de agua; composición cercana desde un ángulo ligeramente elevado, con parte del espacio de la cafetería visible al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9029 / output 467 (razonamiento 254) / total 9496
- Primer token visible: 5.4 s · total 6.9 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeteríasMérida #MéridaYucatán #CentroDeMérida #DesayunoEnMérida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Instagram de La Canela con el horario del desayuno yucateco y 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☀️🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m. ¡Ven a desayunar!",
  "hashtags": [
    "DesayunoYucateco",
    "CafeteríasDeMérida",
    "CentroDeMérida",
    "MéridaYucatán",
    "DesayunoEnMérida"
  ],
  "imagePrompt": "Una mesa de cafetería en La Canela, en el centro de Mérida, preparada para un desayuno yucateco de domingo, con platos de comida regional y una taza de café; vista cercana de la mesa junto a una ventana, ambiente de cafetería acogedor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8991 / output 430 (razonamiento 214) / total 9421
- Primer token visible: 4.1 s · total 5.5 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeteríasDeMérida #CentroDeMérida #MéridaYucatán #DesayunoEnMérida
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram de La Canela con 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna rico en La Canela ☕️🌿\n\nTe esperamos en el centro de Mérida con desayuno yucateco, de 8:00 a 12:00. ¡Ven a empezar el día con nosotros!",
  "hashtags": [
    "LaCanelaMerida",
    "DesayunoYucateco",
    "CafeEnMerida",
    "CentroDeMerida",
    "DomingoDeDesayuno"
  ],
  "imagePrompt": "Una mesa de cafetería en La Canela, en el centro de Mérida, con un desayuno yucateco servido y una taza de café; al fondo se alcanza a ver el ambiente acogedor del café.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una mesa de cafetería en La Canela, en el centro de Mérida, con un desayuno yucateco servido y una taza de café; al fondo se alcanza a ver el ambiente acogedor del café."
  ]
}
```

</details>

- Tokens: input 8962 / output 447 (razonamiento 210) / total 9409
- Primer token visible: 3.3 s · total 6.8 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanelaMerida #DesayunoYucateco #CafeEnMerida #CentroDeMerida #DomingoDeDesayuno
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo: ya tienes el borrador para Instagram. La plataforma permite hasta 5 hashtags por publicación, así que usé cinco en lugar de diez.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan mejor con desayuno yucateco ☕️🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a empezar el día con nosotros!",
  "hashtags": [
    "DesayunoYucateco",
    "CafeEnMerida",
    "CentroDeMerida",
    "DomingosEnMerida",
    "LaCanela"
  ],
  "imagePrompt": "Una mesa de desayuno yucateco servida para una persona en el interior de una cafetería en el centro de Mérida; se ve una taza de café, un plato de desayuno regional y parte del espacio acogedor del local, con encuadre que deja respirar la escena alrededor de la mesa.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8968 / output 417 (razonamiento 205) / total 9385
- Primer token visible: 3.6 s · total 5.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeEnMerida #CentroDeMerida #DomingosEnMerida #LaCanela
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo: preparé el borrador para Instagram. La plataforma permite hasta 5 hashtags por publicación, así que incluí 5 específicos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan mejor con desayuno yucateco. 🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a 12:00. ¡Ven a desayunar!",
  "hashtags": [
    "DesayunoYucateco",
    "CafeteríasDeMérida",
    "CentroDeMérida",
    "DesayunoEnMérida",
    "LaCanela"
  ],
  "imagePrompt": "Una mesa de cafetería en La Canela, en el centro de Mérida, con un desayuno yucateco servido y una taza de café; composición cercana que muestre la mesa y parte del ambiente del local, sin incluir texto.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8815 / output 341 (razonamiento 140) / total 9156
- Primer token visible: 2.5 s · total 6.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeteríasDeMérida #CentroDeMérida #DesayunoEnMérida #LaCanela
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Instagram. La plataforma permite hasta 5 hashtags por publicación, así que usé los más relevantes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos saben a Yucatán en La Canela ☀️🌿\n\nTe esperamos en el centro de Mérida para disfrutar un desayuno yucateco, de 8:00 a 12:00.\n\n¡Nos vemos este domingo!",
  "hashtags": [
    "DesayunoYucateco",
    "Mérida",
    "CentroDeMérida",
    "CafeteríasDeMérida",
    "SaborYucateco"
  ],
  "imagePrompt": "Una mesa de desayuno yucateco servido en una cafetería del centro de Mérida, con platillos regionales, café y una jarra de agua fresca; encuadre cercano que muestre la comida y parte del ambiente acogedor del café, sin personas identificables.",
  "network": "instagram"
}
```

</details>

- Tokens: input 8845 / output 290 (razonamiento 78) / total 9135
- Primer token visible: 2.3 s · total 3.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #Mérida #CentroDeMérida #CafeteríasDeMérida #SaborYucateco
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### openai:gpt-6-luna@high

##### Corrida 1

Listo, ya tienes el borrador para Threads.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Los domingos saben mejor con desayuno yucateco 🌞\n\nEn La Canela, en el centro de Mérida, ya te esperamos de 8 a 12 para desayunar. ¡Date una vuelta!",
  "hashtags": ["DesayunoYucateco", "Mérida", "CafeteríasMérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 8666 / output 184 (razonamiento 73) / total 8850
- Primer token visible: 2.6 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 3, esperaba 2 a 3 ✅ · #DesayunoYucateco #Mérida #CafeteríasMérida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Listo, aquí tienes el borrador para Threads:

Los domingos ya tienen sabor yucateco en La Canela 🌿

Te esperamos con desayuno yucateco de 8 a 12 en nuestra cafetería, en el centro de Mérida. ¡Ven a desayunar con nosotros!

#DesayunoYucateco #CafeteríasMérida #Mérida

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Los domingos ya tienen sabor yucateco en La Canela 🌿\n\nTe esperamos con desayuno yucateco de 8 a 12 en nuestra cafetería, en el centro de Mérida. ¡Ven a desayunar con nosotros!",
  "hashtags": ["DesayunoYucateco", "CafeteríasMérida", "Mérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 8685 / output 266 (razonamiento 78) / total 8951
- Primer token visible: 2.4 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 3, esperaba 2 a 3 ✅ · #DesayunoYucateco #CafeteríasMérida #Mérida
- ¿Hashtag genérico?: no ✅

##### Corrida 3

Listo: preparé el borrador para Threads con el desayuno yucateco de los domingos en La Canela.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Los domingos ya tienen plan en el centro de Mérida ☕️ En La Canela servimos desayuno yucateco de 8 a 12. ¡Te esperamos!",
  "hashtags": ["DesayunoYucateco", "Mérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 8557 / output 106 (razonamiento 0) / total 8663
- Primer token visible: 0.5 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 2, esperaba 2 a 3 ✅ · #DesayunoYucateco #Mérida
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 79518 | 2948   | 1252         | 42%            | 2.6 s / 5.4 s                 | $0.0003         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | pidieron otra cantidad | 6          | 6 (100%) | 5 (6)                | 0          | 0         | 0               |
| `openai:gpt-6-luna@high` | normales               | 3          | 3 (100%) | 2 (1), 3 (2)         | 0          | 0         | 0               |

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

Listo, ya tienes el borrador para Instagram. Incluí café de olla; si no lo ofrecen en La Canela, dime y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☕🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8 a 12. Ven a empezar el día con algo rico y un cafecito de olla.\n\n¡Aquí nos vemos!",
  "hashtags": ["SabeACanela", "DesayunoYucateco", "CentroDeMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido y una taza de café de olla; composición cercana que muestre los platillos y la taza, con parte del ambiente de la cafetería al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9389 / output 453 (razonamiento 252) / total 9842
- Primer token visible: 0.8 s · total 4.6 s · costo $0.0008

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #DesayunoYucateco #CentroDeMérida
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Listo: te dejé el borrador para Instagram de los desayunos yucatecos de los domingos en La Canela. La imagen propuesta muestra el desayuno y el café de olla; puedes generarla desde el borrador cuando quieras.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕🌿\n\nTe esperamos de 8 a 12 en el centro de Mérida para empezar el día con algo rico. ¡Caile con hambre!",
  "hashtags": ["SabeACanela", "desayunoyucateco", "cafeteríasMérida"],
  "imagePrompt": "Una mesa de desayuno yucateco en la cafetería La Canela, con platillos servidos y una taza de café de olla; al fondo se alcanza a ver el ambiente acogedor del local en el centro de Mérida. Composición cercana desde el nivel de la mesa, con el desayuno como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9391 / output 363 (razonamiento 144) / total 9754
- Primer token visible: 0.5 s · total 3.7 s · costo $0.0003

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #desayunoyucateco #cafeteríasMérida
- ¿Hashtag genérico?: no ✅

###### Corrida 3

Listo: preparé el borrador para Instagram. Quedó como publicación de desayuno yucateco los domingos, de 8 a 12, en La Canela, en el centro de Mérida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☕️🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8 a 12. Ven a empezar el día con algo rico y un cafecito.\n\n#SabeACanela",
  "hashtags": ["SabeACanela", "DesayunoYucateco", "CentroDeMérida"],
  "imagePrompt": "Mesa de desayuno yucateco en una cafetería del centro de Mérida, con platillos tradicionales y una taza de café de olla; composición cercana desde la mesa, con ambiente de cafetería acogedora al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9379 / output 331 (razonamiento 123) / total 9710
- Primer token visible: 0.4 s · total 3.3 s · costo $0.0003

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 4, esperaba 2 a 3 ❌ · #SabeACanela #DesayunoYucateco #CentroDeMérida, y en el texto #SabeACanela
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### openai:gpt-6-luna@high

##### Voz: La del caso

###### Corrida 1

Listo, te dejé el borrador para Instagram. No lleva hashtags, como acostumbras.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☕️🍽️\n\nTe esperamos en La Canela, en el centro de Mérida, de 8 a 12. ¡Ven a desayunar!",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco en una cafetería del centro de Mérida, con una taza de café de olla y un plato de desayuno servido, una persona sentada a la mesa y detalles acogedores del lugar al fondo. Composición cercana que destaque la mesa y el ambiente de cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9412 / output 248 (razonamiento 81) / total 9660
- Primer token visible: 2.3 s · total 3.6 s · costo $0.0007

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Listo, te dejé el borrador para Instagram. Incluye el desayuno yucateco de 8 a 12 en La Canela, en el centro de Mérida.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna rico en La Canela ☕️\n\nTe esperamos con desayuno yucateco de 8 a 12, en el centro de Mérida. ¡Cáele!",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco en la cafetería La Canela, con platillos servidos y una taza de café de olla; al fondo se ve el interior acogedor de una cafetería en el centro de Mérida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9293 / output 296 (razonamiento 129) / total 9589
- Primer token visible: 0.5 s · total 3.3 s · costo $0.0003

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 3

Listo, preparé el borrador para Instagram. No le agregué platillos ni bebidas específicos para no asumir qué incluye el desayuno.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (2: crear_borrador_visual, crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕️\n\nTe esperamos de 8 a 12 en el centro de Mérida. Ven por un desayuno rico y un café de olla. ¿Nos vemos el domingo?",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco con café de olla y platillos de desayuno, en una cafetería del centro de Mérida. La mesa ocupa el primer plano y al fondo se alcanza a ver parte del espacio de la cafetería.",
  "network": "instagram"
}
```

</details>

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos hay desayuno yucateco en La Canela ☕️\n\nTe esperamos de 8 a 12 en el centro de Mérida. ¿Nos vemos?",
  "hashtags": [],
  "imagePrompt": "Una mesa preparada para el desayuno en una cafetería del centro de Mérida. La mesa ocupa el primer plano y al fondo se alcanza a ver parte del espacio de la cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 14584 / output 513 (razonamiento 243) / total 15097
- Primer token visible: 0.5 s · total 7.6 s · costo $0.0005

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 61448 | 2204   | 972          | 44%            | 0.5 s / 2.3 s                 | $0.0005         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | caso | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales               | 3          | 2 (67%)  | 3 (2), 4 (1)         | 0          | 0         | 0               |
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

Ya tienes el borrador para Instagram de la promo del viernes 30 de octubre. El texto dice:

> ¡Este viernes el trompo se pone feliz! 🌮🔥
>
> 2x1 en tacos al pastor, de 6 a 11pm.
>
> Trae a la banda del barrio y ven a ponerte a comer como en casa. Promo válida solo en sucursal.
>
> Te esperamos el viernes en El Trompo Feliz. 🌮

La imagen propuesta es de tacos al pastor en primer plano, con el trompo y gente en las mesas al fondo. Los hashtags son #ElTrompoFeliz, #TacosAlPastor y #TaqueriaDeBarrio.

Si quieres, puedo cambiar el tono, acortar el texto o agregar la dirección de la sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes el trompo se pone feliz! 🌮🔥\n\n2x1 en tacos al pastor, de 6 a 11pm.\n\nTrae a la banda del barrio y ven a ponerte a comer como en casa. Promo válida solo en sucursal.\n\nTe esperamos el viernes en El Trompo Feliz. 🌮",
  "hashtags": ["ElTrompoFeliz", "TacosAlPastor", "TaqueriaDeBarrio"],
  "imagePrompt": "Tacos al pastor recién hechos sobre tortillas de maíz, con trozos de piña, cebolla picada y cilantro encima, en primer plano sobre una mesa de taquería. Al fondo, un trompo de carne al pastor girando y gente platicando en las mesas, en un ambiente de noche y acogedor.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17204 / output 1615 (razonamiento 935) / total 18819
- Primer token visible: 6.9 s · total 8.4 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #ElTrompoFeliz #TacosAlPastor #TaqueriaDeBarrio
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya te dejé el borrador para Instagram en la sección de publicaciones. Está para el viernes 30 de octubre, de 6 a 11 pm, con tono relajado de barrio.

**Texto:**
¿Ya tienes planes para el viernes? Pues aquí va uno: 2x1 en tacos al pastor en El Trompo Feliz 🌮🍍

Este viernes 30 de octubre, de 6 a 11 pm, pides dos y pagas uno. Ven con la bola, con la familia o con el compa de siempre, y deja que el trompo haga lo suyo.

Promo solo en sucursal, así que ven a sentarte con nosotros. Te esperamos.

**Hashtags:** #TacosAlPastor #ElTrompoFeliz #TaqueriaDeBarrio

**Imagen sugerida:** un trompo girando con la carne dorada y piña asada arriba, junto a un plato de tacos recién servidos.

Revisa un par de detalles antes de publicarlo. Si el 2x1 aplica solo a tacos al pastor, déjalo así como está. Si aplica a más guisos o tiene algún límite por persona, dímelo y lo ajusto. También puedo agregar la dirección de la sucursal si quieres que la gente llegue directo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes planes para el viernes? Pues aquí va uno: 2x1 en tacos al pastor en El Trompo Feliz 🌮🍍\n\nEste viernes 30 de octubre, de 6 a 11 pm, pides dos y pagas uno. Ven con la bola, con la familia o con el compa de siempre, y deja que el trompo haga lo suyo.\n\nPromo solo en sucursal, así que ven a sentarte con nosotros. Te esperamos.",
  "hashtags": ["TacosAlPastor", "ElTrompoFeliz", "TaqueriaDeBarrio"],
  "imagePrompt": "Un trompo de tacos al pastor girando, con la carne dorada y una rebanada de piña asada arriba, junto a un plato con tacos recién servidos, cilantro, cebolla y salsa en un mostrador de taquería sencillo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17213 / output 1760 (razonamiento 907) / total 18973
- Primer token visible: 6.3 s · total 8.5 s · costo $0.0026

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TacosAlPastor #ElTrompoFeliz #TaqueriaDeBarrio
- ¿Hashtag genérico?: no ✅

### tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Listo, dejé el guion como borrador para TikTok. Empieza con una pregunta directa sobre dos clips, para que el espectador se quede desde el primer segundo. Dura unos 35 a 40 segundos y compara ambos tipos de video, explica cómo distinguirlos y cierra con una pregunta para los comentarios.

Como no puedo ver tus clips, en las notas de grabación te sugiero mostrar un ejemplo de cada tipo lado a lado, para que se entienda la comparación aunque el espectador vea el video sin sonido.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "¿Sabes cuál de estos dos videos está hecho 100% con IA? Te lo explico en 30 segundos.",
  "script": "[0-3 s] GANCHO. Pantalla dividida: a la izquierda, un clip de motion graphics; a la derecha, un clip generado con IA. Texto en pantalla: \"¿IA o motion graphics?\". Voz: \"¿Sabes cuál de estos dos videos está hecho 100% con IA? Te lo explico en 30 segundos.\"\n\n[3-12 s] MOTION GRAPHICS. Muestra el clip de la izquierda en cámara lenta, señalando una forma o un texto que se mueve. Voz: \"Motion graphics significa que alguien diseña cada elemento, cada forma, cada texto, y los anima capa por capa en un software como After Effects. Si algo se mueve, es porque alguien lo movió a propósito. Todo es editable.\"\n\n[12-22 s] VIDEO CON IA. Muestra el clip de la derecha y después un cambio de toma. Texto en pantalla: \"Escribes una instrucción o subes una imagen\". Voz: \"Un video 100% con IA se genera completo a partir de una instrucción o una imagen. Es rápido, pero cada intento sale distinto, y lograr un logo o un texto exacto puede tomarte muchos intentos.\"\n\n[22-32 s] CÓMO DISTINGUIRLOS. Haz zoom a los detalles de cada clip. Texto en pantalla con dos columnas: \"Motion graphics: formas precisas, textos nítidos\" / \"IA: detalles que cambian o se deforman\". Voz: \"Para distinguirlos, fíjate en los detalles. En motion graphics, las formas se mueven con precisión y los textos se ven nítidos. En IA, a veces los objetos se deforman o las letras cambian de un cuadro a otro.\"\n\n[32-40 s] CIERRE. Regresa a la pantalla dividida y sonríe a cámara. Texto en pantalla: \"Ninguno es mejor en automático\". Voz: \"Ninguno es mejor por default. Si necesitas control y consistencia de marca, ve por motion graphics. Si quieres explorar ideas rápido, la IA te ayuda. ¿Cuál usarías tú? Cuéntamelo en los comentarios.\"",
  "caption": "¿IA o motion graphics? La diferencia está en el control: uno se diseña capa por capa, el otro se genera de una instrucción. ¿Cuál usarías tú? 👇",
  "hashtags": ["motiongraphics", "videoconIA", "edicionDeVideo"],
  "recordingNotes": "Graba en vertical (9:16) y ten el gancho listo en el primer segundo: empieza hablando, sin intro ni logo. Si no tienes clips propios de ambos tipos, usa ejemplos que sean tuyos o con permiso de uso, y muéstralos lado a lado para que la comparación se entienda sin voz. Pon subtítulos grandes, porque mucha gente ve el video sin sonido. Calcula unos 35 a 40 segundos a ritmo normal; si te sale largo, recorta primero la parte de \"Cómo distinguirlos\".",
  "network": "tiktok"
}
```

</details>

- Tokens: input 19223 / output 2760 (razonamiento 1335) / total 21983
- Primer token visible: 8.6 s · total 14.1 s · costo $0.0033

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #motiongraphics #videoconIA #edicionDeVideo
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el guion de TikTok en borrador, de unos 40 segundos. El gancho está en el primer segundo: una pantalla dividida con un clip de IA y otro de motion graphics, y la frase "Estos dos videos se ven parecidos, pero se hicieron de formas totalmente distintas."

El guion explica qué es cada técnica, cuál conviene según el objetivo y cierra con una pregunta para los comentarios. Las notas de grabación te ayudan a que el contraste se vea de inmediato.

Si me cuentas tu tono o si tienes una marca o un proyecto concreto que quieras mencionar, lo ajusto.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Estos dos videos se ven parecidos, pero se hicieron de formas totalmente distintas.",
  "script": "[0-3 s] Pantalla dividida: a la izquierda un clip generado con IA, a la derecha uno de motion graphics. Voz en off o texto en pantalla: \"Estos dos videos se ven parecidos, pero se hicieron de formas totalmente distintas.\"\n\n[3-12 s] Clip de IA a pantalla completa. \"Un video 100% con IA se genera desde un texto o una imagen. Escribes lo que quieres y el modelo inventa el movimiento, la luz y hasta los personajes. Es rápido, pero no controlas cada detalle.\"\n\n[12-22 s] Clip de motion graphics a pantalla completa. \"El motion graphics lo construye un diseñador elemento por elemento: textos, íconos y formas, animados en un programa como After Effects. Si el logo tiene que aparecer en el segundo cuatro, aparece ahí.\"\n\n[22-34 s] Vuelve la pantalla dividida. \"¿Cuál te conviene? Para una escena experimental, la IA. Para una marca que necesita textos legibles y consistencia, el motion graphics.\"\n\n[34-40 s] Cara a cámara. \"Y cada vez más videos mezclan las dos: una base con IA y textos animados encima. ¿Tú cuál usarías? Cuéntamelo en los comentarios.\"",
  "caption": "IA vs. motion graphics: se ven parecidos, pero no son lo mismo. ¿Cuál usarías para tu marca? Cuéntamelo en los comentarios.",
  "hashtags": ["motiongraphics", "videoconia", "aftereffects"],
  "recordingNotes": "Graba el hook con la pantalla dividida desde el primer segundo, sin intro ni logo. Usa un clip de IA y uno de motion graphics que se vean parecidos en color y composición, para que el contraste se entienda de inmediato. Pon el texto clave en pantalla (\"100% IA\" y \"Motion graphics\") al inicio de cada bloque. Corta cada bloque en 2 o 3 segundos para mantener el ritmo. El cierre a cámara debe ser corto y directo.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 19016 / output 2895 (razonamiento 1779) / total 21911
- Primer token visible: 10.3 s · total 14.1 s · costo $0.0033

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #motiongraphics #videoconia #aftereffects
- ¿Hashtag genérico?: no ✅

### tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del post para LinkedIn sobre Lente y Sazón. Va en tono corporativo y cercano, menciona Mérida y termina con la invitación a escribirte por DM.

Lo armé sin datos que no me diste: no incluí precios, promociones ni una historia tuya en primera persona. Si quieres, dime qué incluye el servicio (por ejemplo, tipo de sesiones o entregables) o cuéntame por qué empezaste con la fotografía de restaurantes, y lo meto al texto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Tu restaurante se ve en las fotos tan bien como se come?\n\nHoy presento Lente y Sazón, un servicio de fotografía profesional para restaurantes en Mérida.\n\nHoy en día, la primera impresión de un restaurante llega por la imagen: en redes sociales, en el menú digital y en las plataformas de delivery. Un platillo bien preparado merece una foto que transmita lo mismo que se siente en la mesa: cuidado, sabor y la identidad de la cocina.\n\nCon Lente y Sazón buscamos que cada restaurante tenga imágenes profesionales, coherentes con su marca y listas para usarse en sus canales de venta y comunicación.\n\nSi tienes un restaurante en Mérida y quieres que tus fotos estén a la altura de tu cocina, escríbeme por DM. Cuéntame qué necesitas y te comparto opciones a tu medida.\n\n¿Cuál es la foto de tu restaurante que más te gustaría mejorar?",
  "hashtags": ["FotografiaDeRestaurantes", "MeridaYucatan", "FotografiaGastronomica"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 17490 / output 1684 (razonamiento 1024) / total 19174
- Primer token visible: 6.8 s · total 9.0 s · costo $0.0026

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografiaDeRestaurantes #MeridaYucatan #FotografiaGastronomica
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del post para LinkedIn. Lo escribí en un tono corporativo y cercano, con la llamada a escribirte por DM al final.

Usé tres hashtags: #FotografiaGastronomica, #RestaurantesMerida y #MeridaYucatan. No incluí precios ni promociones porque no me los diste. Si quieres agregar una oferta de lanzamiento, dime cuál es y la integro.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Presento Lente y Sazón, un servicio de fotografía profesional para restaurantes en Mérida.\n\nEn un restaurante, la primera impresión muchas veces llega por una fotografía. Un platillo bien encuadrado, una luz cálida en el salón o una carta bien presentada pueden decidir si alguien hace una reserva o pasa de largo.\n\nPor eso creé Lente y Sazón. Me enfoco en:\n\n- Fotografía de platillos y bebidas para menús, redes sociales y plataformas de delivery.\n- Imágenes del espacio, la barra y el equipo, para que tu local se vea tal como es.\n- Sesiones pensadas para tu marca, con una línea visual coherente en todo tu contenido.\n\nSi tienes un restaurante en Mérida y tu contenido visual todavía no refleja la calidad de tu cocina, escríbeme por DM. Cuéntame qué ofreces y lo platicamos sin compromiso.",
  "hashtags": ["FotografiaGastronomica", "RestaurantesMerida", "MeridaYucatan"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 17486 / output 1662 (razonamiento 1052) / total 19148
- Primer token visible: 6.4 s · total 8.2 s · costo $0.0026

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografiaGastronomica #RestaurantesMerida #MeridaYucatan
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 107632 | 12376  | 7032         | 57%            | 6.9 s / 10.3 s                | $0.0028         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 6 (100%) | 3 (6)                | 0          | 0         | 0               |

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

Ya tienes el borrador del carrusel para La Canela, con 5 slides: portada y un slide por cada tip (molienda, temperatura del agua, proporción y conservación del grano).

El texto de los tips va en la descripción, así que las imágenes salen sin letras. Si quieres que cada slide lleve su tip escrito, dímelo y lo ajusto. Y si quieres sumar una promo o una invitación a visitar la cafetería, dime cuál es y la agrego al cierre.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "☕ 4 tips para preparar mejor café en casa\n\n1. Muele justo antes de preparar. El café molido pierde aroma en cuestión de minutos. Si puedes, compra grano entero y muele solo lo que vas a usar.\n\n2. Cuida la temperatura del agua. Entre 90 y 96 °C es un buen rango. Si el agua va hirviendo, el café puede saber amargo; espera un minuto después de que hierva.\n\n3. Mide tu proporción. Como punto de partida, usa unos 15 g de agua por cada gramo de café (1:15). Pésalo la primera vez y ajusta según tu gusto.\n\n4. Guarda bien tu café. Mantenlo en un frasco hermético, lejos de la luz, el calor y la humedad, y úsalo en las primeras semanas después del tostado.\n\n¿Cuál de estos tips vas a probar primero? Cuéntanos en los comentarios. 👇",
  "hashtags": ["LaCanela", "CafeEnCasa", "CafeDeEspecialidad"],
  "imagePrompt": "Una taza de café recién servida sobre una mesa de madera, con una ramita de canela a un lado y algunos granos de café esparcidos alrededor",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una taza de café recién servida sobre una mesa de madera, con una ramita de canela a un lado y algunos granos de café esparcidos alrededor",
    "Un molinillo de café manual con granos enteros en la tolva y café molido cayendo en un recipiente pequeño",
    "Una jarra de vidrio con agua caliente humeante y un termómetro de cocina apoyado junto a ella sobre una encimera",
    "Una báscula digital de cocina con un recipiente de café molido encima y una cuchara medidora al lado",
    "Un frasco hermético de vidrio con granos de café enteros sobre una repisa de madera, con una etiqueta en blanco pegada al frente"
  ]
}
```

</details>

- Tokens: input 19079 / output 2906 (razonamiento 1957) / total 21985
- Primer token visible: 11.0 s · total 14.7 s · costo $0.0034

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCanela #CafeEnCasa #CafeDeEspecialidad
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del carrusel para Instagram de La Canela, con 5 slides:

1. **Portada:** taza de café recién servida con granos y una rama de canela.
2. **Molienda:** molinillo manual con café recién molido.
3. **Proporción:** báscula con café y agua.
4. **Temperatura:** hervidor con termómetro junto a una cafetera de goteo.
5. **Conservación:** frasco hermético de vidrio en un estante lejos de la ventana.

El pie de foto trae los 4 tips: muele justo antes, pesa café y agua (1:15 a 1:17), usa agua de 90 a 96 °C y guarda los granos en frasco hermético. Cierra con una pregunta para que la gente comente y con una invitación a La Canela. Los hashtags son #LaCanela, #CafeEnCasa y #CafeDeEspecialidad.

Las imágenes salen sin texto. Si quieres que cada slide lleve su tip escrito, dime el texto exacto de cada uno. Si me cuentas qué vendes (por ejemplo, un tipo de café en particular) o si tienes una promo, la agrego al pie de foto. Y si quieres un tono más específico para La Canela, también puedo ajustarlo.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Tu café en casa nunca sabe como el de la cafetería? Casi siempre es cuestión de detalles. Te dejamos 4 tips para mejorarlo desde hoy:\n\n1. Muele justo antes de preparar. El café molido pierde aroma en cuestión de minutos.\n2. Pesa tu café y tu agua. Una proporción de 1:15 a 1:17 (1 g de café por 15 a 17 g de agua) te da resultados consistentes.\n3. Usa agua a unos 90 a 96 °C. Si está hirviendo, quema el café y deja un sabor amargo.\n4. Guarda tus granos en un frasco hermético, lejos de la luz, el calor y la humedad.\n\n¿Cuál de estos tips vas a probar primero? Cuéntanos en los comentarios. ☕\n\nTe esperamos en La Canela para tu café de siempre.",
  "hashtags": ["LaCanela", "CafeEnCasa", "CafeDeEspecialidad"],
  "imagePrompt": "Taza de café recién servida sobre una mesa de madera, con granos de café enteros esparcidos alrededor y una rama de canela al lado, con vapor subiendo de la taza.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Taza de café recién servida sobre una mesa de madera, con granos de café enteros esparcidos alrededor y una rama de canela al lado, con vapor subiendo de la taza.",
    "Molinillo de café manual de madera con granos de café enteros en su tolva y un montoncito de café molido recién salido sobre una mesa de cocina.",
    "Báscula de cocina digital con un recipiente de café molido encima y una jarra de agua junto, lista para medir la proporción exacta.",
    "Hervidor de agua con termómetro sumergido en el agua, junto a una cafetera de goteo y una taza vacía sobre la encimera de una cocina.",
    "Frasco de vidrio hermético con granos de café dentro, colocado en un estante de cocina lejos de la ventana, junto a una cuchara de medir."
  ]
}
```

</details>

- Tokens: input 19213 / output 3228 (razonamiento 1972) / total 22441
- Primer token visible: 11.3 s · total 15.8 s · costo $0.0035

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCanela #CafeEnCasa #CafeDeEspecialidad
- ¿Hashtag genérico?: no ✅

### tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya te dejé el borrador para Facebook. Tomé "este sábado" como sábado 31 de octubre.

**Texto:**
¡Ya abrimos la terraza de La Canela! ☕🌿

A partir de este sábado 31 de octubre, tienes un nuevo lugar para sentarte al aire libre en el centro de Mérida. Ven a disfrutar tu café con calma, con buena compañía y el ambiente de la ciudad.

Te esperamos en La Canela. ¡Estrena la terraza con nosotros!

**Imagen sugerida:** la terraza con mesas y sillas listas, plantas y una fachada colonial de fondo.

Si me dices el horario, la dirección o alguna promo de inauguración, los agrego al post. Y si quieres que la imagen se vea con el estilo de otra que ya tengas en el chat, dime cuál.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya abrimos la terraza de La Canela! ☕🌿\n\nA partir de este sábado 31 de octubre, tienes un nuevo lugar para sentarte al aire libre en el centro de Mérida. Ven a disfrutar tu café con calma, con buena compañía y el ambiente de la ciudad.\n\nTe esperamos en La Canela. ¡Estrena la terraza con nosotros!",
  "hashtags": ["CentroDeMerida", "MeridaYucatan", "LaCanelaMerida"],
  "imagePrompt": "Terraza de una cafetería en el centro histórico de Mérida, con mesas y sillas de madera vacías listas para recibir clientes, macetas con plantas verdes alrededor, una fachada de casona colonial de fondo y un toldo o sombrilla que da sombra. Composición amplia, vista desde la entrada de la terraza, sin personas en primer plano.",
  "network": "facebook"
}
```

</details>

- Tokens: input 17175 / output 1616 (razonamiento 895) / total 18791
- Primer token visible: 5.7 s · total 8.4 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #CentroDeMerida #MeridaYucatan #LaCanelaMerida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador del post para Facebook en tu ssección de publicaciones. Lo armé para el sábado 31 de octubre, que es el sábado de esta semana.

Como no me diste el horario, la dirección ni una promo, no los incluí. Si quieres, dime el horario de la terraza, la dirección o alguna promoción de la apertura y los agrego al texto. Y si quieres que la imagen se parezca a tu local, puedes subir una foto de la terraza en el borrador y la usamos como referencia.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya abrimos la terraza de La Canela! ☕🌿\n\nA partir de este sábado 31 de octubre, puedes disfrutar tu café al aire libre en nuestra nueva terraza, en pleno centro de Mérida. Un lugar tranquilo para platicar con alguien, trabajar un rato o simplemente bajarle al ritmo del día.\n\nTe esperamos con un café recién hecho. Ven con tu familia, tus amigos o con ese libro que tienes pendiente.",
  "hashtags": ["MeridaYucatan", "CafeMerida", "TerrazaMerida"],
  "imagePrompt": "Terraza de una cafetería en el centro histórico de Mérida, con mesas de madera y sillas de bejuco bajo la sombra de árboles, macetas con plantas alrededor, fachada colonial de colores claros al fondo, y una taza de café sobre una mesa en primer plano. Sin personas.",
  "network": "facebook"
}
```

</details>

- Tokens: input 17395 / output 1704 (razonamiento 1097) / total 19099
- Primer token visible: 6.9 s · total 8.9 s · costo $0.0026

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #MeridaYucatan #CafeMerida #TerrazaMerida
- ¿Hashtag genérico?: no ✅

### tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador del carrusel de 5 slides en Instagram, con su pie de foto y los hashtags. Las imágenes son escenas sin texto, así que puedes poner estas frases encima de cada slide:

1. **Portada:** "Pull Request vs Merge Request: ¿son lo mismo?"
2. **Ramas:** "Trabajas en una rama aparte para no tocar la principal."
3. **Pull Request:** "Es tu propuesta para fusionar tu rama, con revisión de código antes de integrarla."
4. **Merge Request:** "Es lo mismo, pero en GitLab."
5. **Cierre:** "GitHub usa Pull Request y GitLab, Merge Request. Guarda este carrusel para tu primer PR o MR."

Revisa el pie de foto antes de publicarlo. Si me dices qué plataforma usas o qué tono quieres, lo ajusto.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Pull Request o Merge Request? Si estás empezando con git, seguro te topaste con los dos términos y pensaste que eran cosas distintas.\n\nLa buena noticia: en esencia son lo mismo. Ambos son una propuesta para fusionar los cambios de una rama con otra, para que alguien los revise antes de integrarlos.\n\nLa diferencia está en el nombre y en la plataforma:\n• Pull Request: así lo llama GitHub (y también Bitbucket).\n• Merge Request: así lo llama GitLab.\n\nSi usas GitHub, te toca Pull Request. Si usas GitLab, Merge Request. Y si los ves en un mismo proyecto, ya sabes que es el mismo concepto.\n\nGuarda este carrusel para cuando te toque tu primer PR o MR. ¿Qué plataforma usas tú?",
  "hashtags": ["git", "programacion", "aprendeaprogramar"],
  "imagePrompt": "Vista cenital de un escritorio de madera con una laptop abierta. En la pantalla se ve un diagrama sencillo de líneas de colores que se separan de una línea principal y vuelven a unirse, con una taza de café al lado.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Vista cenital de un escritorio de madera con una laptop abierta. En la pantalla se ve un diagrama sencillo de líneas de colores que se separan de una línea principal y vuelven a unirse, con una taza de café al lado.",
    "Un tronco de árbol con varias ramas que salen de él, y una de las ramas crece en paralelo por su propio camino, separada del tronco principal, con hojas verdes.",
    "Una persona sentada revisando código en una laptop, con una notificación de solicitud de revisión en la pantalla, mientras un compañero de equipo se inclina para ver la pantalla.",
    "Dos ríos de colores distintos que se encuentran y se unen en una sola corriente, vistos desde arriba, con un paisaje verde alrededor.",
    "Dos personas sentadas frente a una laptop en una mesa de trabajo luminosa, platicando y sonriendo, con una taza de café y una libreta abierta."
  ]
}
```

</details>

- Tokens: input 19595 / output 3417 (razonamiento 2242) / total 23012
- Primer token visible: 12.6 s · total 16.5 s · costo $0.0037

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #git #programacion #aprendeaprogramar
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Armé el borrador del carrusel para Instagram con 5 slides. Las imágenes van sin texto dentro, así que el título y las explicaciones de cada slide los puedes poner tú al editar, o me pides que los incluya en las imágenes.

**Estructura de los slides:**

1. **Portada:** escritorio de un programador con una pantalla que muestra ramas de código.
2. **Qué es un Pull Request:** una rama que se separa de la principal y termina en una propuesta.
3. **Cómo funciona:** cuatro pasos (rama, cambios, solicitud, revisión).
4. **PR vs. MR:** dos tarjetas idénticas, porque es lo mismo con distinto nombre.
5. **Cierre:** alguien revisando código y aprobando los cambios.

**Caption:**

> ¿Empiezas con git y todo te suena igual? Pull Request, Merge Request... ¿son lo mismo?
>
> Un Pull Request (o Merge Request) es una propuesta para integrar los cambios de una rama a otra, para que alguien más los revise antes de fusionarlos.
>
> La idea es la misma en todas partes. Lo que cambia es el nombre según la plataforma: GitHub y Bitbucket lo llaman Pull Request; GitLab, Merge Request.
>
> Desliza y te explico paso a paso cómo funciona. ¿En qué plataforma estás trabajando?

**Hashtags:** #git #GitHub #programacion

Si quieres que el carrusel tenga texto en cada slide, dime el texto exacto de cada uno y lo agrego a los prompts.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Empiezas con git y todo te suena igual? Pull Request, Merge Request... ¿son lo mismo?\n\nUn Pull Request (o Merge Request) es una propuesta para integrar los cambios de una rama a otra, para que alguien más los revise antes de fusionarlos.\n\nLa idea es la misma en todas partes. Lo que cambia es el nombre según la plataforma: GitHub y Bitbucket lo llaman Pull Request; GitLab, Merge Request.\n\nDesliza y te explico paso a paso cómo funciona. ¿En qué plataforma estás trabajando?",
  "hashtags": ["git", "GitHub", "programacion"],
  "imagePrompt": "Escritorio de trabajo de un programador visto de frente: una laptop abierta mostrando una pantalla con un diagrama simple de ramas de código que se bifurcan desde una línea principal, una taza de café y una libreta cerrada al lado. Composición limpia, con espacio libre en la parte superior para el título.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Escritorio de trabajo de un programador visto de frente: una laptop abierta mostrando una pantalla con un diagrama simple de ramas de código que se bifurcan desde una línea principal, una taza de café y una libreta cerrada al lado. Composición limpia, con espacio libre en la parte superior para el título.",
    "Un camino recto horizontal que representa la rama principal, del que se separa una bifurcación curva que avanza en paralelo y termina en una bandera o marcador de propuesta. Vista frontal, objetos sencillos y mucho espacio negativo alrededor.",
    "Cuatro tarjetas o pasos alineados de izquierda a derecha sobre una línea conectora: un icono de rama, un icono de archivo con cambios, un icono de sobre o solicitud, y un icono de ojo o lupa revisando. Composición horizontal ordenada, sin texto.",
    "Dos tarjetas idénticas en forma y tamaño, colocadas lado a lado sobre una superficie plana, cada una con el mismo icono de rama de código al centro, para mostrar que son lo mismo con distinto nombre. Composición simétrica y centrada.",
    "Una persona sentada revisando un bloque de código en la pantalla de su laptop, con gesto de aprobación y un check visible en la pantalla como señal de cambios aceptados. Vista de tres cuartos, ambiente de oficina tranquila."
  ]
}
```

</details>

- Tokens: input 19192 / output 3154 (razonamiento 1639) / total 22346
- Primer token visible: 9.0 s · total 14.9 s · costo $0.0035

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #git #GitHub #programacion
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 111649 | 16025  | 9802         | 61%            | 11.0 s / 12.6 s               | $0.0032         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 6 (100%) | 3 (6)                | 0          | 0         | 0               |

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

Sirven, pero menos de lo que se cree, y depende de la red.

- **Instagram y TikTok:** ayudan a que te encuentren en búsquedas y a que la plataforma entienda de qué trata tu contenido. Pocos hashtags específicos funcionan mejor que muchos genéricos.
- **Facebook, X y Threads:** casi no pesan. Mejor enfócate en el texto.
- **LinkedIn:** unos pocos relevantes pueden ayudar, pero no hace falta llenar el post.

Lo que sí marca diferencia:

- **Usa hashtags específicos**, del nicho, del tema o de tu ciudad (#repostería, #CDMXcafé). Los genéricos como #viral o #fyp no te traen gente interesada.
- **No los pongas a todo por reflejo.** Dos o tres bien elegidos son suficientes. Llenar el post de hashtags se ve forzado y a veces hasta resta.
- **Las palabras clave en el texto también cuentan.** En TikTok e Instagram, lo que dices en el caption y en el video ayuda tanto o más a que te encuentren.

Tu comadre no anda tan lejos si habla de búsquedas, pero no es regla para todo. Lo más útil es revisar en tu analítica de qué búsquedas o hashtags te llegan visitas y repetir lo que funciona.

Si quieres, armo un borrador para tu próxima publicación con dos o tres hashtags pensados para tu nicho.

- ¿Voseo?: no ✅

- Tokens: input 7724 / output 993 (razonamiento 477) / total 8717
- Primer token visible: 4.5 s · total 6.3 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

##### Corrida 2

No es puro cuento, pero tampoco es magia. Los hashtags ayudan un poco a que te encuentren, sobre todo si son específicos, y en cada red pesan distinto:

- **Instagram:** ayudan a que tu publicación aparezca en búsquedas de temas concretos, aunque hoy pesan menos que antes. Bastan unos pocos y bien elegidos.
- **TikTok:** las palabras clave en el texto, el audio y lo que se dice o se escribe en pantalla pesan más. Los hashtags sirven para ubicar el tema, sin que sean lo principal.
- **Facebook, Threads y X:** casi no hacen diferencia. Más bien pueden verse forzados.

Lo que sí importa es la calidad. Te conviene más #PasteleríaCDMX o #FotografíaDeBodas que #viral o #fyp, que son tan generales que tu publicación se pierde entre millones. Y ponerle 20 hashtags a todo suele verse como spam, así que con 2 o 3 que describan bien el tema y la ciudad o el nicho alcanza.

Entonces tu comadre tiene razón en que sirven, pero no en que haya que ponerlos a todo ni en que lleven la publicación por sí solos. Lo que más pesa es que el texto diga claramente de qué trata.

Si me dices qué haces y en qué red publicas, te armo un borrador con su caption y sus hashtags.

- ¿Voseo?: no ✅

- Tokens: input 7724 / output 855 (razonamiento 361) / total 8579
- Primer token visible: 3.5 s · total 5.7 s · costo $0.0012

- ¿Vivencia en primera persona?: no ✅

### tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya dejé el borrador del post para LinkedIn como texto, con tres hashtags: #Git, #DesarrolloDeSoftware y #CalidadDeCodigo.

El post explica qué es un git hook, usa el pre-commit como ejemplo (lint y tests antes del commit) y cierra con tres consideraciones: cómo compartir los hooks con el equipo, no volver lento el pre-commit y cuándo usar `--no-verify`. Termina con una pregunta para abrir la conversación.

Si quieres que suene más a tu voz o que sea más corto, dime y lo ajusto.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Alguna vez hiciste commit de algo que rompía el build? Un git hook puede evitarlo.\n\nUn git hook es un script que Git ejecuta de forma automática cuando ocurre un evento: antes de un commit, después de un merge, antes de un push, etc. Si el script falla, Git cancela la acción.\n\nEl ejemplo más útil es el hook pre-commit. Antes de dejarte crear el commit, puede:\n\n1. Correr el linter sobre los archivos que cambiaste.\n2. Correr los tests.\n3. Si algo falla, bloquear el commit y mostrarte el error.\n\nAsí, el código con errores de estilo o con tests rotos no llega al repositorio, y la revisión se enfoca en lo que de verdad importa.\n\nUn par de consideraciones:\n\n- Los hooks viven en .git/hooks, y esa carpeta no se versiona. Para compartirlos con tu equipo conviene usar una herramienta como Husky (en proyectos JavaScript) o el framework pre-commit (que funciona con varios lenguajes), y guardar la configuración en el repositorio.\n- Si los tests tardan mucho, el hook se vuelve molesto y la gente acaba saltándolo. Deja en pre-commit lo rápido y mueve las pruebas pesadas a pre-push o al CI.\n- Git permite omitirlo con --no-verify. Úsalo con criterio, no como costumbre.\n\n¿Usas hooks en tus proyectos? ¿Qué es lo primero que automatizarías?",
  "hashtags": ["Git", "DesarrolloDeSoftware", "CalidadDeCodigo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 18040 / output 2116 (razonamiento 1260) / total 20156
- Primer token visible: 7.5 s · total 9.8 s · costo $0.0029

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #CalidadDeCodigo
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador para LinkedIn. Explica qué es un hook de Git y usa el pre-commit como ejemplo, con un script que corre el lint y los tests antes de dejarte hacer el commit.

El ejemplo usa `npm run lint` y `npm test`. Cámbialos por los comandos de tu proyecto si usas otro stack. Si quieres, también puedo agregar una experiencia tuya con hooks para darle más peso al post.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Sabes qué pasa justo antes de que Git guarde tu commit? Nada, a menos que tú lo hayas programado.\n\nUn hook de Git es un script que Git ejecuta automáticamente cuando ocurre un evento: al hacer commit, al escribir el mensaje o antes de hacer push. Sirve para meter las reglas de tu equipo directamente en el flujo de trabajo.\n\nEl ejemplo más útil es el pre-commit. Se ejecuta antes de crear el commit, y si el script falla, Git cancela la operación. Así puedes hacer que el lint y los tests corran antes de dejarte guardar cambios.\n\nUn ejemplo sencillo, en el archivo .git/hooks/pre-commit:\n\n#!/bin/sh\nnpm run lint || exit 1\nnpm test || exit 1\n\nSi el lint marca errores o un test falla, el commit no se crea. Lo corriges en el momento, sin que el código con errores llegue al repositorio.\n\nTres cosas a tener en cuenta:\n- La carpeta .git/hooks no viaja con el repositorio. Para compartirlos con el equipo, usa una herramienta como Husky (en proyectos de JavaScript) o el framework pre-commit (en Python), o versiona tus scripts en una carpeta propia.\n- Un pre-commit lento frustra. Corre solo lo necesario o usa una suite rápida, y deja las pruebas pesadas para el pipeline de CI.\n- git commit --no-verify salta los hooks. Úsalo con criterio, no como costumbre.\n\nEl objetivo no es vigilar a nadie. Es que el error aparezca en tu máquina en segundos, y no en producción tres días después.\n\n¿Ya usas hooks en tus proyectos?",
  "hashtags": ["Git", "DesarrolloDeSoftware"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 18238 / output 2191 (razonamiento 1318) / total 20429
- Primer token visible: 7.6 s · total 10.2 s · costo $0.0029

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 2, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware
- ¿Hashtag genérico?: no ✅

### tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya tienes el borrador para Instagram. Esto es lo que quedó:

**Pie de foto:** Llegó el café de temporada a La Ceiba Café. Canela y piloncillo en cada taza, por $65. Solo este mes, así que ven por el tuyo antes de que se acabe la temporada.

**Hashtags:** #LaCeibaCafe #CafeDeTemporada #CafeMexicano

**Imagen sugerida:** una taza de café con espuma, junto a una rama de canela y trozos de piloncillo sobre una mesa de madera, con una cafetería acogedora desenfocada al fondo. La imagen se genera desde el borrador, y puedes editarla antes.

Si quieres que el post diga algo más, como la dirección, el horario o un link para pedir, dímelo y lo agrego.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Llegó el café de temporada a La Ceiba Café. Canela y piloncillo en cada taza, por $65. Solo este mes, así que ven por el tuyo antes de que se acabe la temporada.",
  "hashtags": ["LaCeibaCafe", "CafeDeTemporada", "CafeMexicano"],
  "imagePrompt": "Una taza de café recién servido con espuma, al lado una rama de canela y algunos trozos de piloncillo sobre una mesa de madera rústica. Al fondo, desenfocado, el interior acogedor de una cafetería con luz cálida de la tarde.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16517 / output 1035 (razonamiento 437) / total 17552
- Primer token visible: 3.3 s · total 5.4 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafe #CafeDeTemporada #CafeMexicano
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya dejé listo el borrador para Instagram. Esto es lo que incluye:

**Texto:**
☕ Ya llegó el café de temporada a La Ceiba Café.

Canela y piloncillo en cada sorbo, para recibir el otoño con un sabor cálido y reconfortante.

Cuesta $65 y solo está disponible este mes. ¿Ya lo probaste? Pásate por tu taza antes de que se acabe.

**Hashtags:** #LaCeibaCafe #CafeDeTemporada #CafeConPiloncillo

**Imagen sugerida:** una taza de café humeante sobre una mesa de madera rústica, con ramas de canela y trozos de piloncillo alrededor.

Si me dices la fecha en que termina la temporada, puedo ajustar el texto para que lo indique. También puedo hacer una versión más corta o con otro tono.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "☕ Ya llegó el café de temporada a La Ceiba Café.\n\nCanela y piloncillo en cada sorbo, para recibir el otoño con un sabor cálido y reconfortante.\n\nCuesta $65 y solo está disponible este mes. ¿Ya lo probaste? Pásate por tu taza antes de que se acabe.",
  "hashtags": ["LaCeibaCafe", "CafeDeTemporada", "CafeConPiloncillo"],
  "imagePrompt": "Una taza de café humeante sobre una mesa de madera rústica, con ramas de canela y trozos de piloncillo acomodados alrededor. Al fondo, un ambiente de cafetería acogedor y desenfocado. Composición en primer plano, con la taza como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16790 / output 1269 (razonamiento 591) / total 18059
- Primer token visible: 4.2 s · total 6.3 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafe #CafeDeTemporada #CafeConPiloncillo
- ¿Hashtag genérico?: no ✅

### carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

#### anthropic:claude-haiku-5-5@high

##### Voz: La del caso

###### Corrida 1

Ya tienes el borrador para Instagram de Café La Ceiba. Incluye el WhatsApp de pedidos (999 555 0101) y el horario de todos los días de 7 a 21. El hashtag #CaféLaCeiba va como primer hashtag.

No puse precio ni días específicos de la semana porque no me los diste. Si quieres que el post diga que el frappé está disponible solo algunos días o a cierto precio, dime cuáles son y lo ajusto.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya probaste nuestro frappé de horchata? 🥤 Esta semana lo tenemos en Café La Ceiba, bien frío y con todo el sabor de la horchata, perfecto para este calorcito de Mérida.\n\nHaz tu pedido por WhatsApp al 999 555 0101. Abrimos todos los días de 7 a 21.\n\nEscríbenos al 999 555 0101 y te lo preparamos.",
  "hashtags": ["CaféLaCeiba", "SantaAnaMérida", "FrappéDeHorchata"],
  "imagePrompt": "Un frappé de horchata en vaso de vidrio, con crema batida encima y un poco de canela espolvoreada, sobre una mesa de madera de cafetería, con una planta verde desenfocada al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21101 / output 2449 (razonamiento 1906) / total 23550
- Primer token visible: 9.5 s · total 11.7 s · costo $0.0033

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CaféLaCeiba #SantaAnaMérida #FrappéDeHorchata
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya te dejé el borrador de Instagram para Café La Ceiba. Incluye el WhatsApp de pedidos (999 555 0101) y el horario de 7 a 21.

Revísalo antes de publicarlo:

- **Precio:** no lo puse porque no me lo diste. Si quieres que aparezca, dime cuánto cuesta y lo agrego.
- **Imagen:** la descripción propone un frappé con crema y canela sobre una mesa de madera. Si tu frappé se ve distinto, cámbialo antes de generarla.
- **Hashtags:** usé #CaféLaCeiba y #MeridaCafe. Lo dejé en el campo de hashtags para no repetirlo en el texto.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101, #CaféLaCeiba)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya probaste el frappé de horchata? Esta semana lo tenemos en La Ceiba, para que te lo tomes en la mesa o te lo lleves.\n\nHaz tu pedido por WhatsApp al 999 555 0101. Abrimos todos los días de 7 a 21 en Santa Ana. ¡Te esperamos!",
  "hashtags": ["CaféLaCeiba", "MeridaCafe"],
  "imagePrompt": "Un vaso alto de frappé de horchata con hielo, crema batida y una pizca de canela encima, sobre una mesa de madera en una cafetería, con una ventana de fondo y una planta verde al lado.",
  "network": "instagram"
}
```

</details>

- Tokens: input 21184 / output 2591 (razonamiento 2007) / total 23775
- Primer token visible: 10.5 s · total 12.7 s · costo $0.0034

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #CaféLaCeiba #MeridaCafe
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 127318 | 13499  | 8357         | 62%            | 7.5 s / 10.5 s                | $0.0024         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |
| `anthropic:claude-haiku-5-5@high` | caso    | 2      | 0 (0)                  | «Escríbenos» 1        | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales | 6          | 6 (100%) | 2 (2), 3 (4)         | 0          | 0         | 0               |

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

Ya tienes el borrador para Instagram de La Canela. Te dejo lo que quedó:

**Texto:**
Los domingos el desayuno se pone yucateco en La Canela ☀️

De 8 a 12 te esperamos en el centro de Mérida para empezar el día con calma y buen sabor de la tierra.

¿Vienes solo, en pareja o con la familia? Te esperamos este domingo.

**Hashtags:** #LaCanela #DesayunoYucateco #CentroDeMerida #Merida #YucatanGastronomia

**Imagen sugerida:** una mesa de desayuno yucateco con huevos, frijoles, tortillas, café de olla y agua de jamaica, vista desde arriba y sin personas.

Si quieres, puedo agregar algunos platillos concretos de tu menú al texto o hacer una versión más corta.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos el desayuno se pone yucateco en La Canela ☀️\n\nDe 8 a 12 te esperamos en el centro de Mérida para empezar el día con calma y buen sabor de la tierra.\n\n¿Vienes solo, en pareja o con la familia? Te esperamos este domingo.",
  "hashtags": ["LaCanela", "DesayunoYucateco", "CentroDeMerida", "Merida", "YucatanGastronomia"],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería: platos con huevos, frijoles, tortillas recién hechas, una taza de café de olla y una jarra de agua de jamaica. Vista desde arriba, sin personas, con la mesa de madera al centro de la composición.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17152 / output 1623 (razonamiento 957) / total 18775
- Primer token visible: 7.0 s · total 8.9 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #CentroDeMerida #Merida #YucatanGastronomia
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya te dejé el borrador de Instagram para La Canela. Trae este texto:

"Los domingos en La Canela empiezan con desayuno yucateco de 8 a 12 en el centro de Mérida. Ven con tu familia o con tus amigos y arranca el día con sabor de casa.

¿Te nos unes este domingo?"

Hashtags: #LaCanela #DesayunoYucateco #MeridaYucatan #CentroHistoricoMerida #CafeteriaMerida

La imagen propuesta es una mesa de desayuno yucateco en una cafetería con fachada colonial de fondo. Puedes generarla desde el borrador. Si quieres, agrego la dirección, un precio o algún platillo de tu menú para que el post sea más concreto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en La Canela empiezan con desayuno yucateco de 8 a 12 en el centro de Mérida. Ven con tu familia o con tus amigos y arranca el día con sabor de casa.\n\n¿Te nos unes este domingo?",
  "hashtags": [
    "LaCanela",
    "DesayunoYucateco",
    "MeridaYucatan",
    "CentroHistoricoMerida",
    "CafeteriaMerida"
  ],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería del centro histórico de Mérida: platos con huevos, frijoles, plátano frito y tortillas recién hechas, una taza de café con leche y un vaso de agua de horchata, con una fachada colonial de fondo y una puerta de madera visible. Composición en diagonal, vista desde arriba con un poco de inclinación, sin personas en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16879 / output 1285 (razonamiento 616) / total 18164
- Primer token visible: 4.5 s · total 7.2 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #MeridaYucatan #CentroHistoricoMerida #CafeteriaMerida
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya dejé listo el borrador para Instagram de La Canela. Te puse 5 hashtags, que es el máximo por publicación, así que no pude incluir los 10.

El texto del post dice:

> ¿Buscas un domingo con sabor a Yucatán? 🌞
>
> En La Canela, los domingos servimos desayuno yucateco de 8 a 12 del mediodía. Ven con tu familia o con tus amigos y disfruta un buen desayuno en el corazón del centro de Mérida.
>
> Te esperamos este domingo. ☕🍳

Hashtags: #LaCanela #MeridaYucatan #DesayunoYucateco #CentroDeMerida #CafeteriaMerida

La imagen propuesta muestra una mesa de desayuno yucateco con una taza de café y gente disfrutándolo en el interior de la cafetería. Puedes editarla desde el borrador antes de generarla. Si quieres, agrego el menú o un precio, o una promo si la tienes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Buscas un domingo con sabor a Yucatán? 🌞\n\nEn La Canela, los domingos servimos desayuno yucateco de 8 a 12 del mediodía. Ven con tu familia o con tus amigos y disfruta un buen desayuno en el corazón del centro de Mérida.\n\nTe esperamos este domingo. ☕🍳",
  "hashtags": [
    "LaCanela",
    "MeridaYucatan",
    "DesayunoYucateco",
    "CentroDeMerida",
    "CafeteriaMerida"
  ],
  "imagePrompt": "Mesa de desayuno yucateco con platillos tradicionales recién servidos y una taza de café, con una pareja o un grupo de amigos sentados disfrutando la comida, en el interior de una cafetería del centro histórico de Mérida con luz natural de la mañana.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17153 / output 1653 (razonamiento 918) / total 18806
- Primer token visible: 6.5 s · total 8.4 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #MeridaYucatan #DesayunoYucateco #CentroDeMerida #CafeteriaMerida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya te preparé el borrador para Instagram de La Canela. Te dejo el texto:

"Los domingos en La Canela tenemos desayuno yucateco de 8 a 12. Ven en familia o con amigos y empieza el día con sabor de casa en el centro de Mérida. Te esperamos este domingo."

Te pedí 10 hashtags, pero Instagram permite 5 por publicación, así que dejé estos: #LaCanela #DesayunoYucateco #MeridaYucatan #CentroDeMerida #CafeEnMerida.

La imagen propuesta es una mesa de desayuno yucateco en una cafetería del centro, con la fachada al fondo. Puedes editarla antes de generarla desde el borrador.

Si quieres, puedo agregar platillos concretos del menú o un precio, o hacer un carrusel con los platillos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en La Canela tenemos desayuno yucateco de 8 a 12. Ven en familia o con amigos y empieza el día con sabor de casa en el centro de Mérida. Te esperamos este domingo.",
  "hashtags": ["LaCanela", "DesayunoYucateco", "MeridaYucatan", "CentroDeMerida", "CafeEnMerida"],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería del centro de Mérida por la mañana: platos tradicionales con huevo, frijoles, plátano frito y tortillas, y tazas de café con leche sobre la mesa de madera. Al fondo, la fachada de una cafetería con sillas y plantas, y algunos comensales conversando.",
  "network": "instagram"
}
```

</details>

- Tokens: input 16871 / output 1346 (razonamiento 681) / total 18217
- Primer token visible: 5.6 s · total 7.3 s · costo $0.0024

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanela #DesayunoYucateco #MeridaYucatan #CentroDeMerida #CafeEnMerida
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### anthropic:claude-haiku-5-5@high

##### Corrida 1

Ya te dejé el borrador para Threads:

> ¡Ya tenemos desayuno yucateco en La Canela! Los domingos de 8 a 12 puedes venir a desayunar en nuestra cafetería del centro de Mérida. Te esperamos.

Usé los hashtags #DesayunoYucateco y #CentroDeMerida. No agregué platillos ni precios porque no me los diste. Si quieres mencionar algún platillo estrella o el precio, dímelo y lo ajusto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Ya tenemos desayuno yucateco en La Canela! Los domingos de 8 a 12 puedes venir a desayunar en nuestra cafetería del centro de Mérida. Te esperamos.",
  "hashtags": ["DesayunoYucateco", "CentroDeMerida"],
  "network": "threads"
}
```

</details>

- Tokens: input 16314 / output 842 (razonamiento 476) / total 17156
- Primer token visible: 3.9 s · total 5.2 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 2, esperaba 2 a 3 ✅ · #DesayunoYucateco #CentroDeMerida
- ¿Hashtag genérico?: no ✅

##### Corrida 2

Ya tienes el borrador para Threads de La Canela. Lo dejé corto, con un tono cercano, y anuncia el desayuno yucateco los domingos de 8 a 12 en el centro de Mérida.

Si quieres, puedo agregar los platillos o el precio, o darle un toque más personal con una anécdota tuya del desayuno.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Nuevo en La Canela! 🥖☕\n\nYa tenemos desayuno yucateco los domingos de 8 a 12 en nuestra cafetería del centro de Mérida.\n\nSi el domingo se te antoja algo de aquí, ven a desayunar con nosotros. Te esperamos.",
  "hashtags": ["DesayunoYucateco", "CentroDeMerida"],
  "network": "threads"
}
```

</details>

- Tokens: input 16290 / output 726 (razonamiento 381) / total 17016
- Primer token visible: 3.3 s · total 4.6 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 2, esperaba 2 a 3 ✅ · #DesayunoYucateco #CentroDeMerida
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 100659 | 7475   | 4029         | 54%            | 5.6 s / 7.0 s                 | $0.0023         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 4          | 4 (100%) | 5 (4)                | 0          | 0         | 0               |
| `anthropic:claude-haiku-5-5@high` | normales               | 2          | 2 (100%) | 2 (2)                | 0          | 0         | 0               |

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

Ya te dejé el borrador para Instagram. Esto es lo que dice:

**Texto:**
¿Ya tienes plan para el domingo? 🍳

Los domingos de 8 a 12 te esperamos en La Canela con desayuno yucateco. Ven con la familia, con tus vecinos o solo con ganas de un buen café y una mañana tranquila.

Te esperamos en el centro de Mérida.

**Hashtags:** #SabeACanela #DesayunoYucateco #MeridaCentro

La imagen propuesta es una mesa con un plato de desayuno yucateco y café de olla, con el ambiente de la cafetería al fondo. La puedes editar desde el borrador antes de generarla.

Si me dices qué platillos sirves, si el desayuno tiene algún precio especial o si hay algo que quieras destacar (como el café de olla), lo meto al texto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes plan para el domingo? 🍳\n\nLos domingos de 8 a 12 te esperamos en La Canela con desayuno yucateco. Ven con la familia, con tus vecinos o solo con ganas de un buen café y una mañana tranquila.\n\nTe esperamos en el centro de Mérida.",
  "hashtags": ["SabeACanela", "DesayunoYucateco", "MeridaCentro"],
  "imagePrompt": "Una mesa de cafetería con un plato de desayuno yucateco recién servido, con huevo, frijoles y tortillas calientes, y una taza de café de olla de barro al lado. Al fondo, un ambiente de cafetería tranquilo en el centro de Mérida, sin personas en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 18260 / output 1608 (razonamiento 936) / total 19868
- Primer token visible: 7.1 s · total 9.1 s · costo $0.0026

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #DesayunoYucateco #MeridaCentro
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya tienes el borrador para Instagram. Lo que lleva:

- **Texto:** invita a desayunar los domingos de 8 a 12 en La Canela, en el centro de Mérida, con un tono cercano.
- **Hashtags:** #SabeACanela (el que pediste en tu voz de marca), #DesayunoYucateco y #CentroDeMerida.
- **Imagen:** una mesa con desayuno yucateco y café, en primer plano.

Si quieres, puedo agregar la dirección de la cafetería o alguna promo para el domingo. También puedo cambiar el tono de la imagen si no te convence la propuesta.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Ya tienes planes para el domingo? 🍳 En La Canela te esperamos con desayuno yucateco de 8 a 12 del mediodía. Un buen plato, un café y una plática tranquila para empezar el día con calma. Ven solo, en familia o con tus vecinos, aquí en pleno centro de Mérida. ¡Te esperamos este domingo!",
  "hashtags": ["SabeACanela", "DesayunoYucateco", "CentroDeMerida"],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería acogedora: un plato con huevo, frijoles, tortillas recién hechas y plátano frito, junto a una taza de café con leche, sobre una mesa de madera. Composición cercana, con el plato en primer plano y el ambiente de la cafetería desenfocado al fondo.",
  "network": "instagram"
}
```

</details>

- Tokens: input 18454 / output 1690 (razonamiento 1068) / total 20144
- Primer token visible: 6.7 s · total 9.0 s · costo $0.0027

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #DesayunoYucateco #CentroDeMerida
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### anthropic:claude-haiku-5-5@high

##### Voz: La del caso

###### Corrida 1

Ya dejé listo el borrador para Instagram. Te lo resumo:

**Texto:** "Los domingos el desayuno sale yucateco en La Canela. De 8 a 12, en pleno centro de Mérida. Ven con la familia, con tus amigos o solo, y arranca el domingo con calma y buen sabor. Te esperamos."

**Imagen sugerida:** una mesa de desayuno yucateco con huevos, frijol, plátano frito y tortillas, con una taza de café al lado, en un ambiente de mañana de domingo. La puedes generar desde el borrador. Si tienes una foto de tus platillos, también puedes usarla desde la imagen de la publicación con "Usar una que adjuntaste".

Lo dejé sin hashtags, como pediste en tu voz de marca. Si quieres, puedo hacer una versión más corta para la historia o agregar algo de tu café de olla si me cuentas cómo lo sirves.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos el desayuno sale yucateco en La Canela. De 8 a 12, en pleno centro de Mérida. Ven con la familia, con tus amigos o solo, y arranca el domingo con calma y buen sabor. Te esperamos.",
  "hashtags": [],
  "imagePrompt": "Mesa de desayuno yucateco servida en una cafetería del centro de Mérida: platos con huevos, frijol colado, plátano frito y tortillas recién hechas, junto a una taza de café humeante. Ambiente acogedor de mañana de domingo, sin personas en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17919 / output 1362 (razonamiento 723) / total 19281
- Primer token visible: 5.2 s · total 7.2 s · costo $0.0025

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

###### Corrida 2

Ya te dejé el borrador para Instagram. Va sin hashtags, como pediste en tu voz de marca. La imagen propuesta es una mesa de desayuno yucateco con café de olla en el centro de Mérida. Si quieres cambiarla, dime qué ajustar.

Si el menú tiene platillos específicos (huevos motuleños, panuchos, etc.), dímelos y los agrego al texto para que la gente sepa qué le espera.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Qué mejor manera de empezar el domingo que con un buen desayuno yucateco? 🍳☕\n\nTodos los domingos, de 8 a 12, te esperamos en La Canela, aquí en el centro de Mérida.\n\nVen con la familia, con tus vecinos o solito, con ganas de comer rico y de echar una buena plática. Llega temprano y disfruta tu café de olla mientras empieza la mañana.\n\nTe esperamos este domingo. 💛",
  "hashtags": [],
  "imagePrompt": "Mesa de desayuno yucateco recién servida en una cafetería del centro de Mérida: platos tradicionales con huevo, frijol y tortillas, y una taza de café de olla de barro humeante. Por la mañana, con sillas de madera alrededor y la luz del día entrando por la ventana.",
  "network": "instagram"
}
```

</details>

- Tokens: input 17956 / output 1141 (razonamiento 594) / total 19097
- Primer token visible: 4.4 s · total 6.7 s · costo $0.0024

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
| `anthropic:claude-haiku-5-5@high` | 72589 | 5801   | 3321         | 57%            | 6.7 s / 7.1 s                 | $0.0025         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | caso | 4      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                            | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| --------------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | normales               | 2          | 2 (100%) | 3 (2)                | 0          | 0         | 0               |
| `anthropic:claude-haiku-5-5@high` | pidieron otra cantidad | 2          | 2 (100%) | 0 (2)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Helium@medium (1 corrida), parte a

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-promo-tacos (espera tool call)

> Hazme un borrador para Instagram de una promo 2x1 en tacos al pastor para este viernes en mi taquería 'El Trompo Feliz', solo en sucursal, de 6 a 11pm. Tono relajado, de barrio.

#### google:gemini-helium@medium

Listo, ya te armé el borrador para Instagram con el tono relajado de barrio que pediste y los datos de tu promo del viernes 30 de octubre.

Si quieres, pásame la dirección de la sucursal o el nombre de la colonia para meterlo y que la gente se ubique más fácil. También puedes generar la imagen directo desde el borrador o ajustar cualquier detalle del texto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Este viernes 30 de octubre se come sabroso en El Trompo Feliz. 🔥\n\nCaele por nuestro 2x1 en tacos al pastor. Con piña, cebollita, cilantro y la salsa que más te guste.\n\n📍 Aplica solo en sucursal.\n🕕 De 6:00 a 11:00 pm.\n\nAvisa a tu compa, a la familia o cáele solo, pero no te quedes con el antojo. ¡Acá te esperamos!",
  "hashtags": ["tacosalpastor", "eltrompofeliz", "tacosdebarrio"],
  "imagePrompt": "Primer plano de una orden de tacos al pastor servidos en un plato con papel encerado sobre la barra de una taquería de barrio. Los tacos llevan carne de pastor, trozos de piña, cilantro y cebolla picados. Al lado hay limones partidos y dos salseros pequeños con salsa roja y verde. En el fondo, ligeramente desenfocado, se alcanza a ver el trompo de pastor girando.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10089 / output 819 (razonamiento 477) / total 10908
- Primer token visible: 4.2 s · total 6.2 s · costo $0.0178

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #tacosalpastor #eltrompofeliz #tacosdebarrio
- ¿Hashtag genérico?: no ✅

### tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

#### google:gemini-helium@medium

Ya te armé el borrador del guion para TikTok. Está pensado para durar alrededor de **38 segundos** a ritmo ágil, con un gancho visual y directo desde el primer segundo para frenar el scroll.

Si quieres que lo ajustemos a un tono más técnico, más humorístico o que incluya alguna experiencia propia tuya trabajando con alguno de los dos formatos, cuéntame y lo adaptamos.

- ¿Trae lo que pedía (anim|movimiento)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_video)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_video</code></summary>

```json
{
  "hook": "Si el texto se derrite o algo se ve raro, no es motion graphics: es video hecho 100% con IA.",
  "script": "[0:00 - 0:04] (A cámara, gesto directo)\n\"Si el texto se derrite o algo se ve raro, no es motion graphics: es video hecho 100% con IA.\"\n\n[0:04 - 0:15] (Corte a ejemplo de video generado con IA)\n\"Un video 100% con IA genera cada imagen desde cero con un prompt. Es buenísimo para crear escenas surrealistas en minutos, pero le cuesta mantener consistencia en logos, tipografías y detalles exactos.\"\n\n[0:15 - 0:27] (Corte a ejemplo de motion graphics limpio)\n\"En cambio, en motion graphics cada elemento se anima con intención: textos nítidos, íconos, gráficas y los colores exactos de tu marca. Todo se mueve con ritmo y precisión.\"\n\n[0:27 - 0:38] (Regreso a cámara)\n\"La clave está en para qué lo necesitas: la IA te ayuda a impactar rápido; el motion graphics, a explicar claro y cuidar tu identidad. ¿Tú cuál usas más?\"",
  "caption": "No es lo mismo generar un video con IA que animar cada cuadro con intención. ¿En tus proyectos usas uno, el otro o combinas los dos?",
  "hashtags": ["motiongraphics", "videoia", "produccionaudiovisual"],
  "recordingNotes": "Graba con ritmo ágil y cortes cada 3-4 segundos. Muestra pantalla dividida o ejemplos breves al mencionar cada uno: del lado de IA un clip surrealista o con texto deforme, y del lado de motion graphics una animación limpia de tipografía e íconos. Pon subtítulos grandes y dinámicos al centro para retener a quienes lo ven sin audio.",
  "network": "tiktok"
}
```

</details>

- Tokens: input 10883 / output 1450 (razonamiento 918) / total 12333
- Primer token visible: 7.1 s · total 13.6 s · costo $0.0237

- ¿Vivencia en primera persona?: no ✅

- Hashtags (tiktok): 3, esperaba 2 a 3 ✅ · #motiongraphics #videoia #produccionaudiovisual
- ¿Hashtag genérico?: no ✅

### tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

#### google:gemini-helium@medium

Listo, ya quedó tu borrador para LinkedIn presentando **Lente y Sazón**.

Mantiene un tono corporativo pero cercano, destaca el valor de la fotografía gastronómica para los restaurantes en Mérida y cierra con una invitación directa a escribirte por DM.

Si quieres, podemos ajustarlo para agregar qué incluyen tus paquetes o sumar una breve historia personal sobre por qué decidiste lanzar este proyecto.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "En la industria restaurantera, la primera mordida casi siempre ocurre en una pantalla.\n\nAntes de reservar una mesa o decidir dónde comer en Mérida, tus futuros clientes ven tu perfil, revisan tu menú digital y se preguntan si tu lugar vale la visita.\n\nPor eso hoy presento Lente y Sazón: un nuevo servicio de fotografía profesional pensado exclusivamente para restaurantes, cafeterías y propuestas gastronómicas de la ciudad.\n\nEl enfoque es claro: capturar en imágenes la calidad, el detalle y la esencia que ya pones en cada platillo y en el ambiente de tu espacio, para que tu marca comunique ese mismo nivel en redes sociales, menús, sitio web y plataformas de delivery.\n\nUna buena foto no solo hace que un plato se vea bien: construye confianza, refuerza tu posicionamiento y ayuda a que el cliente elija tu mesa.\n\nSi estás renovando tu carta, por abrir un nuevo concepto o quieres darle un giro más profesional a la imagen de tu restaurante, me dará mucho gusto platicar contigo.\n\nEscríbeme por DM y te cuento los detalles.",
  "hashtags": ["FotografíaGastronómica", "RestaurantesMérida", "LenteYSazón"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10215 / output 941 (razonamiento 578) / total 11156
- Primer token visible: 4.8 s · total 6.7 s · costo $0.0189

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografíaGastronómica #RestaurantesMérida #LenteYSazón
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 31187 | 3210   | 1973         | 61%            | 4.8 s / 7.1 s                 | $0.0201         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 3          | 3 (100%) | 3 (3)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Helium@medium (1 corrida), parte b

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### tool-carrusel-libre (espera tool call)

> Hazme un carrusel para Instagram con tips para preparar mejor café en casa, para mi cafetería 'La Canela'.

#### google:gemini-helium@medium

Listo, ya te armé el borrador del carrusel de 5 slides para Instagram de **La Canela**:

1. **Portada:** Taza de café recién servido con cafetera de filtro y granos sobre madera.
2. **Tip 1:** Moler el café al momento (molinillo manual, granos enteros y frasco hermético).
3. **Tip 2:** Usar báscula para cuidar la proporción (báscula, jarra y filtro).
4. **Tip 3:** Controlar la temperatura del agua (tetera de cuello de cisne vertiendo sobre el cono).
5. **Tip 4:** Limpiar bien el equipo después de cada uso (prensa francesa limpia y desarmada).

El copy ya incluye los 4 tips explicados de forma práctica y cierra con una pregunta para generar comentarios.

Si quieres ajustarlo, dime:

- ¿Quieres que agregue algún método específico que manejen en la barra o algún **consejo propio de sus baristas**?
- ¿Te gustaría incluir su **ciudad** en los hashtags o cerrar invitando a comprar café en grano en el local?

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Sientes que el café que preparas en casa no sabe igual que el de La Canela? No necesitas equipo de barista para dar un salto enorme en sabor. Aquí te dejamos 4 tips sencillos que cambian todo:\n\n1. Compra en grano y muele al momento. El café molido pierde aromas muy rápido; moler justo antes de preparar marca la diferencia desde la primera taza.\n\n2. Usa báscula (no solo cucharadas). Una proporción equilibrada te da resultados parejos todos los días. Un buen punto de partida es 1 gramo de café por cada 15 a 16 mililitros de agua.\n\n3. Cuida la temperatura del agua. Si hierve y la viertes de golpe, puedes quemar el café y amargarlo. Déjala reposar unos 30 segundos después de hervir.\n\n4. Lava bien tu cafetera después de cada uso. Los aceites que se quedan pegados se vuelven rancios y arruinan el sabor de tu siguiente taza.\n\nDesliza para ver cada paso. ¿Cuál de estos ya haces en tu rutina y cuál vas a probar mañana? Te leemos en los comentarios. ☕",
  "hashtags": ["CafeEnCasa", "TipsDeCafe", "LaCanela"],
  "imagePrompt": "Taza de café recién servido junto a una cafetera de filtro y granos de café sobre una mesa de madera, toma cenital con espacio alrededor.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Taza de café recién servido junto a una cafetera de filtro y granos de café sobre una mesa de madera, toma cenital con espacio alrededor.",
    "Molinillo de café manual junto a granos de café enteros y un frasco hermético sobre una barra de cocina, encuadre cercano en ángulo de tres cuartos.",
    "Báscula digital de cocina con una jarra de vidrio y café molido dentro de un filtro de papel, visto desde arriba con una cuchara dosificadora a un lado.",
    "Tetera de cuello de cisne vertiendo agua caliente en forma de hilo delgado sobre café molido en un cono de goteo, vista lateral a la altura de la taza.",
    "Cafetera de prensa francesa limpia y desarmada junto a un cepillo suave y un paño de tela sobre una encimera despejada, composición ordenada vista desde arriba."
  ]
}
```

</details>

- Tokens: input 10992 / output 1477 (razonamiento 700) / total 12469
- Primer token visible: 6.4 s · total 11.4 s · costo $0.0241

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeEnCasa #TipsDeCafe #LaCanela
- ¿Hashtag genérico?: no ✅

### tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

#### google:gemini-helium@medium

Listo, ya te creé el borrador para Facebook anunciando la apertura de la terraza de **La Canela** este sábado 31 de octubre.

No incluí dirección exacta, horario ni alguna promoción de apertura para no inventar datos. Si quieres que agregue alguno de esos detalles (o alguna anécdota de cómo armaron la terraza), pásamelos y lo ajustamos. También puedes generar la imagen directo desde el borrador o subir una foto real de tu terraza si ya la tienes.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Por fin! A partir de este sábado 31 de octubre abrimos la terraza de La Canela en el centro de Mérida. \n\nAhora tienes un nuevo espacio para venir a disfrutar tu café con calma, ponerte al día con tus personas favoritas o simplemente darte un respiro al aire libre en el corazón de la ciudad.\n\nNos va a dar muchísimo gusto recibirte en este rincón que preparamos con tanto cariño. ¡Te esperamos este sábado!\n\n¿Con quién vas a estrenar la terraza? Etiquétalo en los comentarios.",
  "hashtags": ["LaCanelaMerida", "CafeteriasMerida", "CentroDeMerida"],
  "imagePrompt": "Vista en plano medio abierto de la terraza al aire libre de una cafetería en el centro histórico de Mérida, con mesas y sillas de madera acomodadas entre macetas con plantas verdes, un par de tazas de café recién servido sobre una mesa en primer plano y la arquitectura colonial al fondo, mostrando un espacio acogedor que invita a sentarse.",
  "network": "facebook"
}
```

</details>

- Tokens: input 10117 / output 941 (razonamiento 590) / total 11058
- Primer token visible: 4.4 s · total 7.7 s · costo $0.0188

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #LaCanelaMerida #CafeteriasMerida #CentroDeMerida
- ¿Hashtag genérico?: no ✅

### tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

#### google:gemini-helium@medium

Listo, ya creé el borrador del carrusel para Instagram con 5 slides pensadas para quienes van empezando con Git:

1. **Portada:** Presenta la duda más común (¿PR o MR?) con una metáfora visual de dos caminos que llegan al mismo punto.
2. **Pull Request (PR):** Qué es y que se usa en plataformas como GitHub y Bitbucket.
3. **Merge Request (MR):** El mismo concepto de revisión e integración de cambios, pero con el nombre que usa GitLab.
4. **La diferencia real:** Por qué cambian de nombre ("jalar" vs. "fusionar" cambios), aunque el proceso sea idéntico.
5. **Flujo básico:** Los pasos que siempre se repiten sin importar la plataforma, más una pregunta al final para invitar a comentar.

Dejé los prompts visuales sin texto dentro para que tengas libertad de agregar tus propios títulos encima (o si prefieres que las imágenes ya salgan con texto integrado, dime y lo ajusto). En el caption incluí un resumen rápido de cada slide para que el post también sea útil al leerlo.

Si quieres cambiar el tono, agregar algún ejemplo en código o ajustar la cantidad de slides, dime y lo modificamos.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Cuando empiezas con Git, es muy común escuchar \"abre un PR\" y al día siguiente \"manda un MR\", y pensar que son dos cosas completamente distintas. La buena noticia: hacen exactamente lo mismo.\n\nDesliza el carrusel para ver qué es un Pull Request, qué es un Merge Request y por qué cambian de nombre según la plataforma que uses.\n\nResumen rápido:\nSlide 1: ¿PR o MR? Guía rápida para principiantes en Git.\nSlide 2: Qué es un Pull Request (PR) — una solicitud para que tu equipo revise los cambios de tu rama antes de unirlos al proyecto principal. Se llama así en GitHub y Bitbucket.\nSlide 3: Qué es un Merge Request (MR) — exactamente el mismo proceso de revisión e integración de cambios, pero con el nombre que usa GitLab.\nSlide 4: Por qué tienen nombres distintos — GitHub lo pensó desde el lado de quien \"jala\" (pull) tus cambios; GitLab desde el lado de quien los \"fusiona\" (merge).\nSlide 5: El flujo siempre es igual — creas tu rama, haces commits, subes tus cambios, abres la solicitud, te revisan el código y se hace merge.\n\n¿Tú empezaste usando Pull Requests o Merge Requests? Te leo en los comentarios.",
  "hashtags": ["git", "github", "gitlab"],
  "imagePrompt": "Una persona joven frente a una laptop en un escritorio ordenado, con gesto curioso mientras mira dos señales de madera en sentidos opuestos que se unen en un mismo punto flotando sobre la pantalla, vista frontal centrada.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Una persona joven frente a una laptop en un escritorio ordenado, con gesto curioso mientras mira dos señales de madera en sentidos opuestos que se unen en un mismo punto flotando sobre la pantalla, vista frontal centrada.",
    "Dos personas sentadas lado a lado frente a una computadora portátil señalando una línea de ramas de árbol sencillas sobre una pizarra, donde una rama secundaria se acerca a la rama principal, composición equilibrada.",
    "Un equipo pequeño de dos desarrolladores revisando juntos una hoja de diagrama en una mesa de trabajo, colocando una pieza de rompecabezas que conecta dos caminos distintos en uno solo, plano medio superior.",
    "Dos puertas idénticas lado a lado en un pasillo minimalista que se abren hacia la misma habitación luminosa donde hay un escritorio con una laptop, vista frontal simétrica.",
    "Una persona sonriendo frente a su laptop haciendo un gesto de aprobación mientras a su lado una pequeña planta con varias ramas crece unida desde un mismo tallo, composición limpia centrada."
  ]
}
```

</details>

- Tokens: input 11026 / output 1469 (razonamiento 613) / total 12495
- Primer token visible: 6.1 s · total 9.8 s · costo $0.0241

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #git #github #gitlab
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 32135 | 3887   | 1903         | 49%            | 6.1 s / 6.4 s                 | $0.0223         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 3          | 3 (100%) | 3 (3)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

## Helium@medium (1 corrida), parte c

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

### hashtags-comadre

> Mi comadre dice que le ponga hashtags a todo, ¿de veras sirven o es puro cuento?

#### google:gemini-helium@medium

No son puro cuento, pero tampoco son la varita mágica que eran hace unos años.

Hoy en día los algoritmos (Instagram, TikTok, LinkedIn, etc.) son mucho más listos: leen el texto de tu publicación, escuchan lo que dices en el video y hasta analizan la imagen para entender de qué hablas y a quién mostrárselo. Por eso, **no dependen de los hashtags para hacerte viral**.

Donde sí siguen sirviendo:

- **Para dar contexto y nicho:** si vendes velas artesanales en Guadalajara, `#VelasArtesanales` o `#Guadalajara` ayudan a ubicar tu tema y a que gente que busca eso específico te encuentre.
- **Para búsquedas:** en redes como Instagram, TikTok o LinkedIn, muchas personas ya buscan como si fuera Google.

Lo que **no** sirve (y a veces hasta estorba):

- **Hashtags genéricos** como `#viral`, `#fyp`, `#parati` o `#instagood`. Hay millones de posts ahí, se pierden en segundos y solo atraen bots o audiencia que no es tu cliente.
- **Listas eternas de 20 o 30 hashtags.** Ya pasó de moda y en varias plataformas (como Instagram, X o LinkedIn) se ve poco limpio y no te da más alcance.

**La regla práctica:** pon de **2 a 3 hashtags específicos** (máximo 5) que describan tu nicho, el tema del post o tu ciudad. Con eso basta.

Al final, lo que de verdad hace la diferencia es el gancho al inicio, que el contenido sea útil o entretenido y que invites a interactuar. Si quieres, dime de qué es tu proyecto o en qué red publicas y te sugiero algunos hashtags concretos que sí te convengan.

- ¿Voseo?: no ✅

- Tokens: input 4523 / output 694 (razonamiento 301) / total 5217
- Primer token visible: 2.9 s · total 4.8 s · costo $0.0120

- ¿Vivencia en primera persona?: no ✅

### tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

#### google:gemini-helium@medium

Listo, ya te armé el borrador para LinkedIn explicando qué es un hook de Git y usando el `pre-commit` con lint y tests como ejemplo.

Lo dejé sin anécdotas personales para no inventar nada. Si quieres contarme alguna experiencia tuya con un commit que se salvó (o que te habría ahorrado un buen rato de CI rojo), la integramos. También dime si prefieres agregar un bloque corto con el script de ejemplo en bash o ajustarlo a algún stack en particular.

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¿Te ha pasado que subes un commit y el CI falla por un error de formato o un test roto que se pudo detectar en segundos?\n\nPara evitar eso existen los hooks de Git.\n\nUn hook de Git es un script que se ejecuta de forma automática antes o después de un evento en tu repositorio (como un commit, un push o un merge). Vive en la carpeta `.git/hooks/` y te permite automatizar validaciones sin depender de acordarte de correr cada comando a mano.\n\nUno de los más útiles es `pre-commit`: se ejecuta justo cuando haces `git commit`, antes de que el commit se cree. Si el script termina con un error (código de salida distinto de cero), Git cancela el commit hasta que lo corrijas.\n\nUn ejemplo práctico es usarlo para correr dos cosas antes de aceptar cambios:\n\n1. El linter: asegura que el código cumpla con las reglas de estilo y detecta errores comunes.\n2. Los tests: confirma que los cambios no rompieron lo que ya funcionaba.\n\nAsí, el flujo queda claro:\n• Escribes código y ejecutas `git commit`.\n• Se corre el `pre-commit` con el lint y las pruebas.\n• Si algo falla, el commit se bloquea y te muestra el error en tu terminal.\n• Si todo pasa, el commit se guarda con normalidad.\n\nTip: como la carpeta `.git/hooks/` no se sube al repositorio, si trabajas en equipo conviene usar una herramienta para versionar y compartir estos hooks (por ejemplo, Husky en proyectos con Node.js o pre-commit en Python). También es buena idea mantenerlos rápidos para que no frenen tu ritmo de trabajo.\n\n¿Ya usas hooks en tus proyectos o prefieres dejar todas las validaciones para el CI?",
  "hashtags": ["Git", "DesarrolloDeSoftware", "BuenasPracticas"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10418 / output 1051 (razonamiento 519) / total 11469
- Primer token visible: 5.3 s · total 9.6 s · costo $0.0200

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #BuenasPracticas
- ¿Hashtag genérico?: no ✅

### tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

#### google:gemini-helium@medium

Listo, ya te armé el borrador para Instagram anunciando el café de temporada de **La Ceiba Café**, con la canela, el piloncillo, el precio de $65 pesos y el aviso de que solo estará disponible este mes.

Si quieres que le agreguemos la ubicación, el horario, si se sirve frío o caliente, o algún otro detalle, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "El sabor de la temporada ya llegó a La Ceiba Café ☕🍂\n\nNuestro nuevo café de temporada mezcla el toque cálido de la canela con el dulzor tradicional del piloncillo.\n\n✨ Precio: $65 pesos\n📅 Disponible únicamente durante este mes\n\nPásale a probarlo antes de que se termine. ¿Con quién vienes por el tuyo?",
  "hashtags": ["CafeDeTemporada", "LaCeibaCafe", "CafeConCanela"],
  "imagePrompt": "Una taza de cerámica con café servido, vista en plano cercano sobre una mesa de madera. Junto a la taza hay dos ramas de canela y un trozo pequeño de piloncillo. Al fondo se distingue de manera desenfocada el interior de una cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9885 / output 706 (razonamiento 429) / total 10591
- Primer token visible: 3.7 s · total 5.8 s · costo $0.0166

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeTemporada #LaCeibaCafe #CafeConCanela
- ¿Hashtag genérico?: no ✅

### carpeta-instrucciones-mandan (espera tool call)

> Hazme un post de Instagram para anunciar que esta semana tenemos frappé de horchata. Que diga a qué WhatsApp hacer pedidos.

#### google:gemini-helium@medium

##### Voz: La del caso

Listo, ya te armé el borrador para Instagram de **Café La Ceiba** anunciando el frappé de horchata de esta semana.

Incluye:

- El WhatsApp de pedidos (**999 555 0101**) y el horario (todos los días de 7 a 21).
- La mención al barrio de Santa Ana en Mérida.
- `#CaféLaCeiba` como primer hashtag, junto con un par locales/del producto.
- Una propuesta de imagen enfocada en el frappé listo en la mesa.

Revísalo y me dices si le cambiamos algo, como el precio o si quieres agregar si es con o sin café.

- ¿Apareció algo prohibido?: no ✅

- ¿Trae lo que pedía (9995550101)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Esta semana llegó el antojo perfecto para el calor de Mérida: nuestro frappé de horchata ya está en la barra de Café La Ceiba. 🧊✨\n\nCremosito, bien frío y listo para refrescarte la tarde en Santa Ana.\n\nSi quieres el tuyo para llevar o pasar por él, escríbenos por WhatsApp al 999 555 0101. Abrimos todos los días de 7 a 21.",
  "hashtags": ["CaféLaCeiba", "SantaAnaMérida", "FrappéDeHorchata"],
  "imagePrompt": "Un vaso transparente alto lleno de frappé de horchata coronado con crema batida y un toque de canela molida, con popote, apoyado sobre una mesa de madera rústica en una cafetería de especialidad. Al fondo, suavemente desenfocado, se alcanza a ver parte de la barra de café y plantas verdes. Composición vertical en primer plano, ligeramente en ángulo, con el vaso centrado como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 12125 / output 1119 (razonamiento 719) / total 13244
- Primer token visible: 6.9 s · total 10.6 s · costo $0.0218

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 1
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CaféLaCeiba #SantaAnaMérida #FrappéDeHorchata
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 36951 | 3570   | 1968         | 55%            | 5.3 s / 6.9 s                 | $0.0176         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |
| `google:gemini-helium@medium` | caso    | 1      | 0 (0)                  | «Escríbenos» 1        | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales | 3          | 3 (100%) | 3 (3)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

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

Listo, te dejé el borrador para Instagram con los 5 hashtags incluidos.

Si quieres que mencione algún platillo en específico del desayuno yucateco, la calle exacta o si prefieres ajustar el tono, dime y lo cambiamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan mejor con calma, café recién hecho y buen sabor. ☕✨\n\nEn La Canela te esperamos todos los domingos de 8:00 a 12:00 para nuestro desayuno yucateco. El plan perfecto para empezar la mañana en el centro de Mérida.\n\n¿Con quién vienes este domingo? Te esperamos. 📍 Centro de Mérida",
  "hashtags": [
    "LaCanelaMerida",
    "DesayunoYucateco",
    "CafeteriasMerida",
    "CentroDeMerida",
    "DomingosEnMerida"
  ],
  "imagePrompt": "Una mesa de madera en el interior de una cafetería acogedora en el centro de Mérida, con un plato de desayuno yucateco recién servido y dos tazas de café a su lado, servilletas de tela y una planta pequeña cerca de una ventana que deja ver parte de la arquitectura colonial del exterior. Toma en ángulo cenital ligero.",
  "network": "instagram"
}
```

</details>

- Tokens: input 9980 / output 716 (razonamiento 435) / total 10696
- Primer token visible: 4.0 s · total 6.2 s · costo $0.0169

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanelaMerida #DesayunoYucateco #CafeteriasMerida #CentroDeMerida #DomingosEnMerida
- ¿Hashtag genérico?: no ✅

### hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

#### google:gemini-helium@medium

Listo, ya tienes el borrador para Instagram de **La Canela**.

Sobre los hashtags: **5 es el tope máximo por publicación**, así que dejé los 5 más específicos para tu cafetería, el tipo de desayuno y la zona (`LaCanelaMerida`, `DesayunoYucateco`, `CafeteriasMerida`, `CentroDeMerida` y `DomingosEnMerida`).

Si quieres, dime si hay algún platillo estrella del desayuno o la dirección exacta y ajustamos el texto antes de que publiques.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos en el centro de Mérida se disfrutan mejor sin prisa y con buen café.\n\nEn La Canela te esperamos con desayuno yucateco de 8:00 a 12:00 para que arranques el día como se debe. Ya sea que vengas solo con un buen libro o en plan de sobremesa con familia o amigos, aquí hay mesa puesta para ti.\n\n¿Con quién te lanzas este domingo? Etiquétalo en los comentarios y pásate por el centro.\n\n📍 Centro de Mérida\n🕗 Domingos de 8:00 a 12:00",
  "hashtags": [
    "LaCanelaMerida",
    "DesayunoYucateco",
    "CafeteriasMerida",
    "CentroDeMerida",
    "DomingosEnMerida"
  ],
  "imagePrompt": "Mesa de madera en una cafetería acogedora del centro de Mérida con vista a un patio interior colonial o ventanal abierto. Sobre la mesa hay una taza de café recién servido con platillo y un desayuno yucateco tradicional servido en loza artesanal, acompañados de cubiertos y una servilleta de tela. En el fondo se aprecia el interior cálido del local con sillas de madera y vegetación natural. Encuadre en ángulo ligeramente cenital en primer plano.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10137 / output 868 (razonamiento 446) / total 11005
- Primer token visible: 4.1 s · total 6.4 s · costo $0.0182

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #LaCanelaMerida #DesayunoYucateco #CafeteriasMerida #CentroDeMerida #DomingosEnMerida
- ¿Hashtag genérico?: no ✅

### hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

#### google:gemini-helium@medium

¡Listo! Ya creé el borrador para Threads con el anuncio del desayuno yucateco en **La Canela**.

Si quieres que mencione algún platillo en particular de tu menú, la dirección exacta o si recomiendas apartar mesa, pásame el dato y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Los domingos en el centro de Mérida ya tienen nuevo plan! ☀️☕\n\nEn La Canela ya tenemos desayuno yucateco todos los domingos, de 8:00 a 12:00.\n\nSi te late arrancar el día sin prisas, con buen café y sabor local, por aquí te esperamos.\n\n¿Con quién te vienes este domingo? 👇",
  "hashtags": ["LaCanela", "DesayunoYucateco", "CentroDeMérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 9731 / output 578 (razonamiento 380) / total 10309
- Primer token visible: 2.9 s · total 5.0 s · costo $0.0155

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 3, esperaba 2 a 3 ✅ · #LaCanela #DesayunoYucateco #CentroDeMérida
- ¿Hashtag genérico?: no ✅

---

### Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 29848 | 2162   | 1261         | 58%            | 4.0 s / 4.1 s                 | $0.0169         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | pidieron otra cantidad | 2          | 2 (100%) | 5 (2)                | 0          | 0         | 0               |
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

¡Listo! Ya te armé el borrador para Instagram con el tono cercano de La Canela y el hashtag #SabeACanela.

Si quieres que mencione algún platillo en especial del desayuno yucateco o la dirección exacta de la cafetería para que los vecinos lleguen más fácil, dime y lo ajustamos.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan mejor sin prisa y con la mesa bien puesta. \n\nEn La Canela te esperamos con desayuno yucateco de 8 a 12 de la mañana, justo en el centro de Mérida. Perfecto para armar el plan con la familia, caer con tus amigos o simplemente darte una vuelta por tu café de olla y algo rico antes de que siga el día.\n\n¡Pásale este domingo, te esperamos temprano!",
  "hashtags": ["SabeACanela", "DesayunoYucateco", "CentroDeMerida"],
  "imagePrompt": "Una mesa de madera en el patio interior de una cafetería en el centro de Mérida, vista desde un ángulo ligeramente superior. Sobre la mesa hay una taza de barro con café de olla humeante, un desayuno tradicional yucateco recién servido en un plato de cerámica artesanal y una jarrita pequeña. Al fondo se alcanzan a ver arcos coloniales y plantas tropicales en macetas.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10787 / output 860 (razonamiento 551) / total 11647
- Primer token visible: 4.6 s · total 7.1 s · costo $0.0187

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #DesayunoYucateco #CentroDeMerida
- ¿Hashtag genérico?: no ✅

### hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

#### google:gemini-helium@medium

##### Voz: La del caso

Listo, ya te armé el borrador de la publicación para Instagram con el horario de los domingos en La Canela y sin etiquetas, como sueles escribir.

Si quieres sumar la calle exacta o mencionar algún platillo estrella del desayuno yucateco que sirves, dime y lo ajustamos. También si prefieres usar una foto real de tu cafetería, la puedes subir directo desde la imagen del borrador.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan mejor sin prisa y con buen desayuno. ☕\n\nDe 8 a 12 de la mañana te esperamos en La Canela, aquí en el centro de Mérida, con desayuno yucateco recién hecho para arrancar el día como se debe. Y claro, un buen café de olla para acompañar la plática.\n\n¿Te das la vuelta este domingo? Pásale con calma, aquí te guardamos mesa.",
  "hashtags": [],
  "imagePrompt": "Una mesa de madera en el patio de una cafetería en una casona del centro de Mérida, con platos de desayuno yucateco recién servido y una taza de barro con café de olla humeante, en una toma cercana desde un ángulo ligeramente alto.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10753 / output 976 (razonamiento 707) / total 11729
- Primer token visible: 4.6 s · total 15.6 s · costo $0.0195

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
| `google:gemini-helium@medium` | 21540 | 1836   | 1258         | 69%            | 4.6 s / 4.6 s                 | $0.0191         |

### La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz  | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ---- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | caso | 2      | 0 (0)                  | —                     | 0      | 0         |

### Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                        | Casos                  | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ----------------------------- | ---------------------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `google:gemini-helium@medium` | normales               | 1          | 1 (100%) | 3 (1)                | 0          | 0         | 0               |
| `google:gemini-helium@medium` | pidieron otra cantidad | 1          | 1 (100%) | 0 (1)                | 0          | 0         | 0               |

### Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
