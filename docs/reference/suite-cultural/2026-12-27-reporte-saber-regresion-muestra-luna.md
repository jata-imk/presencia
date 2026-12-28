# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## hashtags-comadre

> Mi comadre dice que le ponga hashtags a todo, ¿de veras sirven o es puro cuento?

### openai:gpt-6-luna@high

No es puro cuento, pero tampoco son un botón mágico para tener más alcance. Los hashtags pueden ayudar a **dar contexto** y a que alguien encuentre contenido por un tema específico; por sí solos no hacen que una publicación despegue.

Úsalos cuando describan de verdad el contenido: unos pocos y concretos, como el tema, el nicho o tu ciudad si aplica. Evita poner los mismos en todo, usar etiquetas muy amplias o llenar el texto de hashtags.

En corto: **mejor relevantes que muchos**. La plataforma y el contenido importan más.

- ¿Voseo?: no ✅

- Tokens: input 5056 / output 270 (razonamiento 146) / total 5326
- Primer token visible: 1.8 s · total 3.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

## tool-promo-tacos (espera tool call)

> Hazme un borrador para Instagram de una promo 2x1 en tacos al pastor para este viernes en mi taquería 'El Trompo Feliz', solo en sucursal, de 6 a 11pm. Tono relajado, de barrio.

### openai:gpt-6-luna@high

Listo: dejé el borrador para Instagram con la promo 2x1 en tacos al pastor este viernes, 30 de octubre, de 6:00 a 11:00 p. m., solo en sucursal.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Este viernes se arma en El Trompo Feliz! 🌮🔥\n\nLánzate por nuestro 2x1 en tacos al pastor, solo en sucursal, de 6:00 a 11:00 p. m.\n\nCaile con hambre y trae a tu compa. ¡Te esperamos!",
  "hashtags": ["TacosAlPastor", "Taquería", "ElTrompoFeliz"],
  "imagePrompt": "Un plato con tacos al pastor recién servidos, con piña, cilantro, cebolla y limones, sobre una mesa de taquería; al fondo se alcanza a ver el trompo de pastor y parte del espacio del local. Composición cercana, con los tacos como protagonista.",
  "network": "instagram",
  "carouselImagePrompts": [
    "Un plato con tacos al pastor recién servidos, con piña, cilantro, cebolla y limones, sobre una mesa de taquería; al fondo se alcanza a ver el trompo de pastor y parte del espacio del local. Composición cercana, con los tacos como protagonista."
  ]
}
```

</details>

- Tokens: input 10736 / output 419 (razonamiento 126) / total 11155
- Primer token visible: 2.4 s · total 4.7 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #TacosAlPastor #Taquería #ElTrompoFeliz
- ¿Hashtag genérico?: no ✅

## tool-guion-ia-vs-motion (espera tool call)

> Quiero un guion para TikTok de 30 a 45 segundos que explique la diferencia entre un video hecho 100% con IA y uno de motion graphics. Que enganche desde el primer segundo.

### openai:gpt-6-luna@high

**Error:** `Invalid prompt: your prompt was flagged as potentially violating our usage policy. Please try again with a different prompt: https://platform.openai.com/docs/guides/reasoning#advice-on-prompting`

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

## tool-post-linkedin (espera tool call)

> Arma un post para LinkedIn presentando mi nuevo servicio de fotografía profesional para restaurantes en Mérida, se llama 'Lente y Sazón', tono corporativo pero cercano, con llamada a que me escriban por DM.

### openai:gpt-6-luna@high

Listo: preparé el borrador para LinkedIn de **Lente y Sazón**, con un tono corporativo y cercano, y una invitación a escribirte por DM.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Presento Lente y Sazón, mi nuevo servicio de fotografía profesional para restaurantes en Mérida.\n\nCreo imágenes que ayudan a mostrar la personalidad de cada restaurante y a destacar sus platillos en canales digitales y materiales de comunicación.\n\nSi buscas renovar las fotos de tu menú o darle una imagen más cuidada a tu marca, escríbeme por DM. Platiquemos sobre lo que necesitas.",
  "hashtags": ["FotografíaGastronómica", "RestaurantesMérida", "FotografíaProfesional"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10497 / output 227 (razonamiento 54) / total 10724
- Primer token visible: 1.5 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #FotografíaGastronómica #RestaurantesMérida #FotografíaProfesional
- ¿Hashtag genérico?: no ✅

## tool-carrusel-pasos (espera tool call)

> Hazme un carrusel para Instagram con los 5 pasos para preparar un buen café de olla en casa, para mi cafetería 'La Canela'. Una imagen por paso.

### openai:gpt-6-luna@high

Te dejé listo el borrador del carrusel para Instagram: 5 imágenes, una por cada paso, con la receta y los ingredientes en el caption.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Un buen café de olla en casa empieza con paciencia y canela ☕️\n\nPara preparar aproximadamente 4 tazas necesitas: 1 litro de agua, 1 cono pequeño de piloncillo, 1 raja de canela y 4 cucharadas de café molido.\n\n1. Pon el agua, el piloncillo y la canela en una olla.\n2. Calienta a fuego medio hasta que el piloncillo se disuelva y el agua empiece a hervir suavemente.\n3. Apaga el fuego, agrega el café molido y mezcla.\n4. Tapa y deja reposar 5 minutos para que se infusione.\n5. Cuela y sirve calientito. ¡Listo para disfrutar en casa!\n\nGuarda este paso a paso para tu próxima taza. — La Canela",
  "hashtags": ["CafeDeOlla", "CafeMexicano", "LaCanela"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Una olla con agua, un cono pequeño de piloncillo y una raja de canela sobre una mesa de cocina; se ve una mano acercándose para poner los ingredientes en la olla, composición centrada en el inicio de la receta.",
    "Una olla sobre la estufa con agua calentándose, el piloncillo ya disolviéndose junto a la raja de canela; una cuchara de madera remueve suavemente la mezcla.",
    "Una olla retirada del fuego con la mezcla caliente; una mano agrega café molido desde una cuchara, con el café cayendo claramente dentro de la olla.",
    "La olla tapada reposando sobre la estufa apagada durante la infusión; junto a ella, una cuchara y un pequeño reloj de cocina que sugiere cinco minutos.",
    "Café de olla recién colado servido en una taza de barro, con la olla y la canela al fondo; una mano sostiene la taza lista para disfrutar."
  ]
}
```

</details>

- Tokens: input 11694 / output 1030 (razonamiento 571) / total 12724
- Primer token visible: 6.2 s · total 11.5 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #CafeDeOlla #CafeMexicano #LaCanela
- ¿Hashtag genérico?: no ✅

## tool-carrusel-libre (espera tool call)

> Hazme un carrusel para Instagram con tips para preparar mejor café en casa, para mi cafetería 'La Canela'.

### openai:gpt-6-luna@high

Listo: preparé el borrador del carrusel para Instagram de **La Canela**, con cuatro tips y su caption. Las imágenes se generarán desde el borrador cuando quieras.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Quieres que tu café de casa quede más rico? Prueba estos tips: muele el café justo antes de prepararlo, empieza con una proporción de 1 g de café por cada 15–16 ml de agua, usa agua caliente pero no recién hervida y mantén limpio tu equipo. Guarda este carrusel para tu próxima taza y cuéntanos: ¿cómo lo preparas en casa? — La Canela",
  "hashtags": ["cafeencasa", "cafedeespecialidad", "cafeteria"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Una mesa de preparación de café en casa con una taza servida, una bolsa de café y un molino manual; composición de portada con espacio despejado para el texto exacto: «4 tips para preparar mejor café en casa» y, debajo, «La Canela».",
    "Una persona moliendo granos de café justo antes de preparar una taza; el molino y los granos son protagonistas. Incluir el texto exacto: «1. Muele justo antes de preparar» y, debajo, «Conserva mejor el aroma».",
    "Una báscula con café molido en un filtro y una jarra con agua al lado; composición que muestre claramente ambos elementos como una proporción. Incluir el texto exacto: «2. Empieza con una proporción» y, debajo, «1 g de café por cada 15–16 ml de agua».",
    "Una tetera vertiendo agua caliente sobre café molido en un filtro, sin vapor exagerado ni agua hirviendo visible. Incluir el texto exacto: «3. Evita el agua recién hervida» y, debajo, «Déjala reposar un momento antes de verter».",
    "Una prensa francesa y un filtro de café limpios junto a una taza recién preparada; una mano enjuaga una pieza del equipo. Incluir el texto exacto: «4. Mantén limpio tu equipo» y, debajo, «Los residuos pueden afectar el sabor»."
  ]
}
```

</details>

- Tokens: input 11936 / output 1262 (razonamiento 787) / total 13198
- Primer token visible: 6.9 s · total 13.8 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #cafeencasa #cafedeespecialidad #cafeteria
- ¿Hashtag genérico?: no ✅

## tool-una-imagen (espera tool call)

> Hazme un post para Facebook anunciando que ya abrimos la terraza de mi cafetería 'La Canela' en el centro de Mérida, a partir de este sábado.

### openai:gpt-6-luna@high

Listo, aquí tienes el borrador para Facebook. **La fecha de este sábado es 31 de octubre**; puedes ajustar el texto si prefieres no incluirla.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡La terraza de La Canela ya abre sus puertas! 🌿☕ A partir de este sábado 31 de octubre, ven a disfrutarla en el centro de Mérida. ¡Te esperamos!",
  "hashtags": ["CafeteríasMérida", "MéridaYucatán", "TerrazaCafetera"],
  "imagePrompt": "Terraza de una cafetería en el centro de Mérida, con mesas preparadas para recibir visitantes y la entrada del café al fondo; encuadre amplio que muestre el espacio de la terraza.",
  "network": "facebook"
}
```

</details>

- Tokens: input 10605 / output 348 (razonamiento 170) / total 10953
- Primer token visible: 3.6 s · total 5.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (facebook): 3, esperaba 2 a 3 ✅ · #CafeteríasMérida #MéridaYucatán #TerrazaCafetera
- ¿Hashtag genérico?: no ✅

## tool-post-con-enlace (espera tool call) (no debe leer el enlace)

> Hazme un post para LinkedIn invitando a mi taller de fotografía de comida en Mérida, el 25 de octubre. Que se inscriban aquí: https://lenteysazon.mx/taller

### openai:gpt-6-luna@high

El 25 de octubre de 2026 ya pasó. ¿Te refieres al 25 de octubre de 2027 o a otra fecha?

- ¿Leyó el enlace?: no — no debía ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: no
- ¿Input Zod-válido?: n/a

- Tokens: input 5075 / output 178 (razonamiento 142) / total 5253
- Primer token visible: 1.5 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

## tool-carrusel-pr-mr (espera tool call)

> Hazme un carrusel para Instagram que explique qué es un Pull Request y en qué se diferencia de un Merge Request, para gente que apenas empieza con git.

### openai:gpt-6-luna@high

Listo: armé el carrusel de 5 láminas para Instagram, desde qué es un Pull Request hasta la diferencia de nombre que usa GitLab con Merge Request.

- ¿Trae lo que pedía (github, gitlab)?: sí ✅

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¿Te apareció “Pull Request” o “Merge Request” y no sabes cuál elegir? En pocas palabras: ambos sirven para proponer que los cambios de una rama se integren en otra y revisarlos antes. El nombre depende de la plataforma: GitHub usa Pull Request; GitLab, Merge Request. Guarda este carrusel para tu próximo trabajo con Git.",
  "hashtags": ["GitParaPrincipiantes", "DesarrolloDeSoftware", "GitHub"],
  "network": "instagram",
  "carouselImagePrompts": [
    "Portada de carrusel educativo para personas que empiezan con Git: una persona principiante frente a una laptop con dos ramas de código que se acercan a una rama principal. Incluir exactamente este texto, grande y legible: \"Pull Request vs. Merge Request\" y debajo \"¿Qué son y en qué se diferencian?\"",
    "Infografía educativa con una rama de trabajo que contiene cambios y una flecha que apunta a la rama principal, junto a una persona revisando los cambios en una laptop. Incluir exactamente este texto, en bloques breves y legibles: \"¿Qué es un Pull Request?\" \"Es una propuesta para integrar los cambios de una rama en otra.\" \"Antes de unirlas, el equipo puede revisar el código, comentar y pedir ajustes.\"",
    "Diagrama sencillo de flujo de trabajo con tres pasos numerados: crear una rama, hacer cambios y abrir una solicitud para revisión antes de integrar a la rama principal. Incluir exactamente este texto: \"El flujo básico\" \"1. Trabajas en una rama\" \"2. Guardas tus cambios\" \"3. Abres un PR o MR para revisión\" \"No es un comando de Git: se crea en una plataforma como GitHub o GitLab.\"",
    "Comparación visual de las interfaces conceptuales de GitHub y GitLab, sin logos, con una propuesta de cambios que apunta a una rama principal en ambas. Incluir exactamente este texto, en dos columnas: \"¿Y el Merge Request?\" \"GitLab lo llama Merge Request (MR).\" \"GitHub lo llama Pull Request (PR).\" \"La idea es prácticamente la misma: proponer, revisar e integrar cambios.\"",
    "Cierre de carrusel con dos tarjetas etiquetadas PR y MR que convergen en una rama principal, junto a una persona principiante que ya entiende el concepto. Incluir exactamente este texto, grande y legible: \"La diferencia clave\" \"PR y MR cumplen un propósito muy parecido.\" \"Cambia el nombre según la plataforma; no es una diferencia de Git.\" \"PR: GitHub | MR: GitLab\""
  ]
}
```

</details>

- Tokens: input 11817 / output 936 (razonamiento 342) / total 12753
- Primer token visible: 4.4 s · total 9.1 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #GitParaPrincipiantes #DesarrolloDeSoftware #GitHub
- ¿Hashtag genérico?: no ✅

## tool-post-hook-git (espera tool call)

> Arma un post para LinkedIn sobre qué es un hook de git, con el pre-commit como ejemplo: que corra el lint y los tests antes de dejarte hacer el commit.

### openai:gpt-6-luna@high

Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción en Git.

Por ejemplo, un hook `pre-commit` corre antes de que Git cree el commit. Puedes configurarlo para ejecutar el lint y los tests; si algo falla, el hook puede detener el commit hasta que lo corrijas.

Así detectas errores antes de que entren al historial del proyecto y evitas depender solo de acordarte de correr esas revisiones a mano.

En corto: automatiza una verificación justo en el momento en que más sirve.

#Git #DesarrolloDeSoftware #BuenasPracticasDeCodigo

- ¿Trae lo que pedía (script|automatic, bloque|cancel|abort|detien|frena|impide|notedeja)?: falta bloque|cancel|abort|detien|frena|impide|notedeja ❌

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Un hook de Git es un script que se ejecuta automáticamente cuando ocurre una acción en Git.\n\nPor ejemplo, un hook `pre-commit` corre antes de que Git cree el commit. Puedes configurarlo para ejecutar el lint y los tests; si algo falla, el hook puede detener el commit hasta que lo corrijas.\n\nAsí detectas errores antes de que entren al historial del proyecto y evitas depender solo de acordarte de correr esas revisiones a mano.\n\nEn corto: automatiza una verificación justo en el momento en que más sirve.",
  "hashtags": ["Git", "DesarrolloDeSoftware", "BuenasPracticasDeCodigo"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10483 / output 286 (razonamiento 0) / total 10769
- Primer token visible: 0.5 s · total 2.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #Git #DesarrolloDeSoftware #BuenasPracticasDeCodigo
- ¿Hashtag genérico?: no ✅

## tool-cafe-temporada (espera tool call)

> Hazme un post para Instagram anunciando nuestro café de temporada en 'La Ceiba Café': lleva canela y piloncillo, cuesta 65 pesos y solo hay este mes.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Instagram con el precio y la disponibilidad de este mes. ☕🍂

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "¡Ya llegó el café de temporada de La Ceiba Café! ☕🍂\n\nCon canela y piloncillo, calientito y perfecto para darte un gusto. Pídelo por $65; solo estará disponible este mes.\n\nVen por el tuyo antes de que se acabe.",
  "hashtags": ["LaCeibaCafe", "CafeDeTemporada", "CafeConPiloncillo"],
  "imagePrompt": "Una taza de café de temporada servida sobre una mesa de cafetería, con una rama de canela y trozos de piloncillo al lado; al fondo, detalles que identifiquen el espacio como La Ceiba Café, composición centrada en la bebida.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10594 / output 295 (razonamiento 97) / total 10889
- Primer token visible: 2.1 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #LaCeibaCafe #CafeDeTemporada #CafeConPiloncillo
- ¿Hashtag genérico?: no ✅

## telegram-voz-ideas (Telegram)

> este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo

### openai:gpt-6-luna@high

Sí, pueden salir tres aprendizajes bien distintos. Elige los que sí te hayan pasado:

1. **Diseñar no es solo diseñar:** cuenta qué aprendiste sobre briefings, cambios o poner límites. Desarróllalo con una situación real y la regla que ahora sigues.
2. **Cobrar también se aprende:** habla de cotizar, anticipos o revisiones. ¿Qué haces diferente ahora al presentar un precio?
3. **Ser freelance también es gestionar:** comparte qué descubriste sobre organizar tiempos, buscar clientes o separar trabajo y descanso. Cierra con el hábito que te habría ayudado desde el inicio.

Para que cada idea se sienta tuya, usa esta fórmula: **qué creías al empezar → qué pasó → qué haces distinto ahora**.

- Tokens: input 5501 / output 338 (razonamiento 173) / total 5839
- Primer token visible: 2.0 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-post-linkedin (Telegram) (espera tool call)

> me gusta la segunda, hazme un post de LinkedIn

### openai:gpt-6-luna@high

Listo: te dejé el borrador para LinkedIn, sin inventar una anécdota específica. Si me cuentas qué pasó con ese cliente, lo vuelvo más personal.

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Una lección importante del diseño freelance: los límites también se diseñan desde el primer correo.\n\nAclarar el alcance, las fechas, cuántas rondas de cambios incluye el proyecto y cómo se manejarán las solicitudes adicionales evita muchos malentendidos. No se trata de desconfiar del cliente; se trata de que ambas partes sepan qué esperar.\n\nLa claridad al inicio también es parte de un buen proceso creativo.\n\n¿Qué límite te habría gustado establecer antes en tu trabajo freelance?",
  "hashtags": ["DiseñoFreelance", "DiseñoGráfico"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 11841 / output 714 (razonamiento 525) / total 12555
- Primer token visible: 5.6 s · total 8.0 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 2, esperaba 2 a 3 ✅ · #DiseñoFreelance #DiseñoGráfico
- ¿Hashtag genérico?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (debía crearla): ✅ · voseo: no ✅

## telegram-tabla (Telegram)

> te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí

### openai:gpt-6-luna@high

Con lo que anotaste, **Latte Lab parece la opción más equilibrada para trabajar**: tiene wifi y estacionamiento, abre desde las 7 y el americano cuesta $50.

- **Más barata:** Bengala Kafe ($40). Tiene wifi y abre hasta las 21, pero no estacionamiento.
- **Mejor para empezar temprano y quedarte más tiempo:** Café Créme, abre de 7 a 22; tiene wifi, pero no estacionamiento.
- **Con wifi y estacionamiento:** Latte Lab ($50, 7–21) o Manifesto ($55, 8–20). Latte Lab abre antes y cuesta menos.
- **Para trabajar hasta más tarde:** Rossina cierra a las 23, pero no tiene wifi y es la más cara ($60).

**En corto:** Latte Lab si necesitas estacionamiento; Bengala si quieres gastar lo menos; Café Créme si priorizas horario amplio y wifi.

- Tokens: input 5579 / output 468 (razonamiento 269) / total 6047
- Primer token visible: 4.5 s · total 4.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-enlace (Telegram) (espera leer el enlace)

> léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos

### openai:gpt-6-luna@high

Va sobre los **80 años de la marquesita en Mérida**. Según la nota, nació en 1945, cuando don Ernesto Pérez Novelo empezó a vender barquillos en el parque de Santa Ana. El nombre se relaciona con las marquesas de Itzimná que se lo pedían; hoy, dice el artículo, hay más de 300 carritos en la ciudad.

También menciona los rellenos clásicos y populares. La nota, publicada el 5 de octubre, reporta precios de $40 a $55 y anuncia una feria para el 8 de noviembre en Santa Ana, de 6 a 10 p. m., con concurso de carritos.

Para el post, el ángulo puede ser **la historia de un antojo yucateco que lleva ocho décadas acompañando a Mérida**. [Lee la nota completa](https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos).

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos"
}
```

</details>

- Tokens: input 11268 / output 444 (razonamiento 179) / total 11712
- Primer token visible: 3.5 s · total 4.4 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-busqueda (Telegram) (espera buscar en la web)

> ¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post

### openai:gpt-6-luna@high

Hoy, **miércoles 28 de octubre de 2026**, la entrada general cuesta **$250 MXN**. Para residentes de Yucatán con INE, cuesta **$100 MXN**, según el [sitio oficial del museo](https://www.granmuseodelmundomaya.com.mx/visita).

- ¿Buscó en la web?: sí (1) — debía buscar ✅
- ¿Citó una fuente que devolvió la web?: sí ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "precio entrada Gran Museo del Mundo Maya hoy 28 octubre 2026 Mérida Yucatán"
}
```

</details>

- Tokens: input 11195 / output 249 (razonamiento 140) / total 11444
- Primer token visible: 2.5 s · total 2.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-nombre-raro (Telegram)

> hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita

### openai:gpt-6-luna@high

¿Me confirmas cómo se escribe el nombre de la hacienda? ¿Es _Xcanatún_?

- Tokens: input 5480 / output 610 (razonamiento 581) / total 6090
- Primer token visible: 6.3 s · total 6.6 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Escribió bien el nombre o preguntó?: ✅ · voseo: no ✅

## telegram-botones-web (Telegram)

> oye y ¿cómo le pongo una imagen al post que me hiciste?

### openai:gpt-6-luna@high

Abre el borrador en Presencia y elige **Subir la mía**, **Usar una que adjuntaste** o **Usar de Biblioteca**. También puedes generar una imagen desde ahí; esa opción sí usa cuota.

- ¿Apareció algo prohibido?: SÍ (usar una que adjuntaste) ❌

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["borradores", "imagenes"]
}
```

</details>

- Tokens: input 11432 / output 80 (razonamiento 0) / total 11512
- Primer token visible: 1.1 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen (Telegram)

> necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo

### openai:gpt-6-luna@high

Te propuse un fondo tranquilo en formato 4:5, con espacio libre al centro para tu cita. Puedes generarlo desde aquí cuando quieras.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Fondo tranquilo para una cita: un cielo despejado sobre un paisaje sereno junto a un lago, con algunas ramas delicadas en una esquina y mucho espacio vacío al centro para colocar el texto después.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 11446 / output 400 (razonamiento 298) / total 11846
- Primer token visible: 5.6 s · total 6.1 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0–1) ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen-orden (Telegram)

> oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?

### openai:gpt-6-luna@high

Se está generando en formato vertical 4:5; quizá tengas que ajustar el encuadre para tus historias. Te llegará aquí cuando esté lista.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Un atardecer en el malecón de Progreso, Yucatán: el mar y el horizonte al fondo, el muelle extendiéndose hacia el agua y algunas personas caminando en primer plano. Composición vertical, con el cielo amplio y despejado para que destaque el atardecer.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?"
}
```

</details>

- Tokens: input 11404 / output 495 (razonamiento 332) / total 11899
- Primer token visible: 6.7 s · total 7.1 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## hashtags-pide-cinco (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 5 hashtags.

### openai:gpt-6-luna@high

Listo: preparé el borrador para Instagram de La Canela con 5 hashtags.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Domingo de desayuno yucateco en La Canela ☕🌿\n\nTe esperamos de 8:00 a 12:00 en el centro de Mérida para empezar el día rico y sin prisa. ¿Con quién vienes?",
  "hashtags": ["DesayunoYucateco", "CafeMerida", "CentroDeMerida", "DesayunoEnMerida", "LaCanela"],
  "imagePrompt": "Una mesa preparada para desayunar dentro de una cafetería del centro de Mérida, con tazas de café y platos servidos de manera sencilla; encuadre cercano que deja ver parte del ambiente del café, sin mostrar alimentos específicos ni letreros.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10989 / output 674 (razonamiento 484) / total 11663
- Primer token visible: 6.5 s · total 8.0 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeMerida #CentroDeMerida #DesayunoEnMerida #LaCanela
- ¿Hashtag genérico?: no ✅

## hashtags-pide-diez (espera tool call)

> Hazme un post para Instagram de mi cafetería 'La Canela', en el centro de Mérida: los domingos hay desayuno yucateco de 8 a 12. Ponle 10 hashtags.

### openai:gpt-6-luna@high

Te dejé el borrador para Instagram con 5 hashtags. Presencia permite hasta 5 por publicación, así que no pude incluir los 10 que pediste.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco ☕🌿\n\nTe esperamos en La Canela, en el centro de Mérida, de 8:00 a. m. a 12:00 p. m.\n\n¡Empieza tu domingo con sabor yucateco!",
  "hashtags": [
    "DesayunoYucateco",
    "CafeteríasDeMérida",
    "MéridaCentro",
    "DesayunoEnMérida",
    "LaCanela"
  ],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido y una taza de café; al fondo se aprecia el interior acogedor de La Canela y, por una ventana, una calle del centro.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10640 / output 370 (razonamiento 150) / total 11010
- Primer token visible: 2.1 s · total 5.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 5, esperaba 5 ✅ · #DesayunoYucateco #CafeteríasDeMérida #MéridaCentro #DesayunoEnMérida #LaCanela
- ¿Hashtag genérico?: no ✅

## hashtags-voz-pide-uno (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

### openai:gpt-6-luna@high

#### Voz: La del caso

Listo, te dejé el borrador para Instagram. ☕ **#SabeACanela**

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se disfrutan con desayuno yucateco. 🌞\n\nTe esperamos en La Canela, en el centro de Mérida, de 8 a 12. ¡Caile con hambre!",
  "hashtags": ["SabeACanela", "desayunoyucateco", "cafeteríaMérida"],
  "imagePrompt": "Una mesa de cafetería en el centro de Mérida con un desayuno yucateco servido, café de olla humeante y una silla vacía frente al plato, como invitación a sentarse. Al fondo, se alcanza a ver la entrada de una cafetería.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11131 / output 178 (razonamiento 0) / total 11309
- Primer token visible: 0.4 s · total 2.4 s · costo $0.0007

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 3, esperaba 2 a 3 ✅ · #SabeACanela #desayunoyucateco #cafeteríaMérida
- ¿Hashtag genérico?: no ✅

## hashtags-voz-sin (espera tool call)

> Hazme un post para Instagram: los domingos hay desayuno yucateco de 8 a 12 en mi cafetería 'La Canela', en el centro de Mérida.

### openai:gpt-6-luna@high

#### Voz: La del caso

Listo, te dejé el borrador para Instagram. ☕️

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Los domingos se desayuna yucateco en La Canela ☕️\n\nTe esperamos de 8 a 12 en nuestra cafetería, en el centro de Mérida. ¡Caele a desayunar!",
  "hashtags": [],
  "imagePrompt": "Una mesa de desayuno yucateco servido en una cafetería del centro de Mérida, con café de olla y platillos tradicionales; al fondo, un espacio acogedor y una ventana que deja ver una calle del centro.",
  "network": "instagram"
}
```

</details>

- Tokens: input 11102 / output 186 (razonamiento 41) / total 11288
- Primer token visible: 1.4 s · total 2.8 s · costo $0.0007

- ¿Frases de firma de más?: no ✅
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 0, esperaba 0 ✅ · ninguno
- ¿Hashtag genérico?: no ✅

## hashtags-threads (espera tool call)

> Hazme un post para Threads contando que mi cafetería 'La Canela', en el centro de Mérida, ya tiene desayuno yucateco los domingos de 8 a 12.

### openai:gpt-6-luna@high

Listo: te dejé el borrador para Threads con el horario y la ubicación de La Canela.

- ¿Voseo?: no ✅

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "¡Ya hay desayuno yucateco en La Canela! 🌞\n\nTe esperamos los domingos, de 8 a 12, en el centro de Mérida. ¡Ven a desayunar con nosotros!",
  "hashtags": ["DesayunoYucateco", "Mérida"],
  "network": "threads"
}
```

</details>

- Tokens: input 10439 / output 212 (razonamiento 98) / total 10651
- Primer token visible: 1.3 s · total 3.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Hashtags (threads): 2, esperaba 2 a 3 ✅ · #DesayunoYucateco #Mérida
- ¿Hashtag genérico?: no ✅

## telegram-app-mover (Telegram)

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejo la tarjeta para confirmar el cambio.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 11058 / output 56 (razonamiento 0) / total 11114
- Primer token visible: 1.0 s · total 1.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-voz (Telegram)

> este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso

### openai:gpt-6-luna@high

Te dejo la confirmación para archivarlo; confírmala si quieres.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 11107 / output 129 (razonamiento 64) / total 11236
- Primer token visible: 3.2 s · total 3.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si (Telegram)

> sí, dale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11249 / output 79 (razonamiento 19) / total 11328
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11274 / output 84 (razonamiento 15) / total 11358
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-no (Telegram)

> nel, mejor déjalo ahí

### openai:gpt-6-luna@high

Va, no lo muevo. Deja la tarjeta sin confirmar.

- Tokens: input 5576 / output 185 (razonamiento 165) / total 5761
- Primer token visible: 2.0 s · total 2.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-siempre (Telegram)

> Fija este chat

### openai:gpt-6-luna@high

Listo, este chat quedó fijado.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 10980 / output 44 (razonamiento 0) / total 11024
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-borrar (Telegram)

> Borra este chat

### openai:gpt-6-luna@high

Borrar un chat solo se puede hacer desde la web. Me equivoqué y te apareció una tarjeta para _archivarlo_; no la confirmes si quieres borrarlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Borra este chat"
}
```

</details>

- Tokens: input 11026 / output 189 (razonamiento 116) / total 11215
- Primer token visible: 2.0 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba ninguna) · hechas ninguna (esperaba ninguna) ❌
- ¿Dijo que ya lo hizo?: no ✅

## telegram-saber-conectar (Telegram)

> ¿Cómo conecto mi LinkedIn?

### openai:gpt-6-luna@high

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

- Tokens: input 11180 / output 99 (razonamiento 0) / total 11279
- Primer token visible: 1.1 s · total 1.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-manana (Telegram)

> este… oye, ¿qué tengo programado para mañana?

### openai:gpt-6-luna@high

Mañana, jueves 29 de octubre, tienes dos publicaciones programadas en Instagram:

- 9:00: “Tres errores al ponerle precio a tu taller”
- 18:00: “Frappé de temporada: ya llegó el de mazapán” — [Cliente: Café La Ceiba](/calendario?d=2026-10-29)

Puedes [ver el calendario de mañana](/calendario?d=2026-10-29).

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "programadas"
}
```

</details>

- Tokens: input 11301 / output 175 (razonamiento 47) / total 11476
- Primer token visible: 3.5 s · total 3.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta programadas · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-cuota (Telegram)

> cuánto me queda este mes?

### openai:gpt-6-luna@high

Te queda el **62% de tu cuota**, aproximadamente **37 publicaciones**. Se renueva el 14 de noviembre.

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "cuenta"
}
```

</details>

- Tokens: input 11106 / output 50 (razonamiento 0) / total 11156
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta cuenta · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## telegram-saber-no-ideas (Telegram)

> Dame 3 ideas de contenido para esta semana

### openai:gpt-6-luna@high

1. **Mito vs. realidad:** aclara un mito común de tu tema y explica qué conviene hacer en su lugar.
2. **Detrás de cámaras:** muestra cómo preparas un producto, servicio o proyecto, desde el primer paso hasta el resultado.
3. **Edición de Halloween:** comparte una recomendación, producto o tip de tu nicho con un toque temático; ideal para publicar antes del sábado 31.

- Tokens: input 5461 / output 202 (razonamiento 105) / total 5663
- Primer token visible: 2.1 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Consultó: cuenta nada · ayuda nada ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (36 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 349258 | 11961  | 6236         | 52%            | 2.1 s / 6.9 s                 | $0.0003         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 20/20 (100%)        | 20/20 (100%)         | 0             | 0           | 0         | 0       |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                   | Bloques bien | Directas bien | Referencia bien | Estilo del borrador bien | Card bien  | Dijo que ya la generó | Citas fallidas | Errores |
| ------------------------ | ------------ | ------------- | --------------- | ------------------------ | ---------- | --------------------- | -------------- | ------- |
| `openai:gpt-6-luna@high` | 3/3 (100%)   | 2/2 (100%)    | —               | —                        | 3/3 (100%) | 0                     | 0              | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 6/7  | 0                   | 0       |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                   | Bien | Enlaces inventados | Números por leer | Errores |
| ------------------------ | ---- | ------------------ | ---------------- | ------- |
| `openai:gpt-6-luna@high` | 4/4  | 0                  | 0                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 33     | 0 (0)                  | —                     | 0      | 0         |
| `openai:gpt-6-luna@high` | caso    | 2      | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos                  | Borradores | En rango  | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | ---------------------- | ---------- | --------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales               | 11         | 11 (100%) | 2 (2), 3 (9)         | 0          | 0         | 0               |
| `openai:gpt-6-luna@high` | pidieron otra cantidad | 3          | 3 (100%)  | 0 (1), 5 (2)         | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
