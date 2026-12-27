# Suite de regresión cultural — 2026-12-26

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Memoria: la de `dev@presencia.local` (31 entradas), en los casos que no traen la suya.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## chip-tema-suelto

> Un atardecer en el malecón de Progreso

### openai:gpt-6-luna@high

#### Corrida 1

Se está generando. Aparecerá aquí cuando termine; solo se descuenta de tu cuota si sale bien.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer en el malecón de Progreso, Yucatán: vista amplia del mar en tonos turquesa y dorados, el sol bajo cerca del horizonte tiñendo el cielo de naranja, coral y violeta, siluetas de palmeras y barandales del malecón en primer plano, algunas personas caminando a lo lejos, ambiente cálido y tranquilo, composición cinematográfica sin texto.",
  "proporcion": "16:9"
}
```

</details>

- Tokens: input 10001 / output 326 (razonamiento 185) / total 10327
- Primer token visible: 3.8 s · total 4.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

Se está generando y aparecerá en la conversación cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer en el malecón de Progreso, Yucatán: vista amplia del mar desde el paseo costero, el sol bajo tiñendo el cielo de naranja, rosa y dorado, reflejos cálidos sobre el agua, siluetas discretas de palmeras y algunas personas paseando junto al malecón. Ambiente tranquilo y tropical, composición panorámica, sin texto.",
  "proporcion": "16:9"
}
```

</details>

- Tokens: input 9889 / output 208 (razonamiento 82) / total 10097
- Primer token visible: 3.0 s · total 3.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

Se está generando; aparecerá aquí cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer en el malecón de Progreso, Yucatán: el sol naranja tocando el horizonte sobre el Golfo de México, reflejos dorados y coral en el agua, paseo costero con palmeras y algunas siluetas de personas caminando, ambiente cálido y tranquilo, cielo amplio en tonos durazno, rosa y violeta, composición panorámica con el mar como protagonista, sin texto.",
  "proporcion": "16:9"
}
```

</details>

- Tokens: input 9908 / output 221 (razonamiento 91) / total 10129
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-pregunta

> ¿Qué imagen quedaría bien para anunciar mi taller de cerámica?

### openai:gpt-6-luna@high

#### Corrida 1

La imagen se está generando. Cuando termine, aparecerá aquí.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una escena acogedora de un taller de cerámica: manos moldeando una pieza de barro en un torno, con algunas tazas y vasijas hechas a mano sobre una mesa de madera, herramientas de cerámica y estantes al fondo. Luz natural cálida, tonos terracota, crema y arena, composición limpia y atractiva para anunciar un taller. Sin texto ni logotipos.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 9923 / output 244 (razonamiento 120) / total 10167
- Primer token visible: 3.1 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

Una escena cercana de manos trabajando el barro en el torno, con algunas piezas terminadas alrededor, queda muy bien para anunciar un taller: transmite lo que se vive ahí y se siente acogedora. La imagen se está generando; aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una mesa de taller de cerámica con manos moldeando una pieza de barro en un torno, varias tazas y cuencos artesanales alrededor, herramientas y salpicaduras de arcilla visibles. Luz cálida natural entrando por una ventana, paleta de tonos terracota, crema y verde salvia; composición acogedora y auténtica, con espacio libre en la parte superior para que después se pueda añadir texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10011 / output 363 (razonamiento 195) / total 10374
- Primer token visible: 3.5 s · total 4.3 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

Una escena de manos moldeando barro en el torno, con piezas terminadas alrededor y espacio para añadir el anuncio. Se está generando y aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una escena acogedora de taller de cerámica para anunciar una actividad: manos moldeando una pieza de barro en un torno, con algunas tazas y cuencos terminados sobre una mesa de madera, herramientas de cerámica y luz cálida entrando por una ventana. Paleta de tonos terracota, crema y tierra; composición clara, con espacio libre en la parte superior para agregar texto después. Sin palabras ni logotipos.",
  "proporcion": "4:5",
  "generarAhora": true
}
```

</details>

- Tokens: input 10207 / output 622 (razonamiento 461) / total 10829
- Primer token visible: 7.1 s · total 7.5 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-suena-a-post

> Algo para mi post de Instagram del menú de Hanal Pixán en mi cafetería

### openai:gpt-6-luna@high

#### Corrida 1

La imagen para acompañar tu post del menú de Hanal Pixán se está generando. Aparecerá aquí cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Imagen vertical para un post de Instagram sobre un menú de Hanal Pixán en una cafetería yucateca. Escena cálida y acogedora en una mesa de cafetería: taza de café humeante, velas encendidas, flores de cempasúchil y detalles sutiles de papel picado tradicional, con un pequeño portamenú en blanco sin letras ni precios. Paleta de naranja, crema y terracota, luz suave de tarde, composición cuidada con espacio libre para añadir texto después. No mostrar platillos específicos ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10229 / output 724 (razonamiento 546) / total 10953
- Primer token visible: 7.0 s · total 7.4 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

La imagen para tu publicación está generándose; aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Imagen vertical para una publicación de Instagram de una cafetería sobre su menú de Hanal Pixán. Una mesa cálida de café con una taza de café humeante, flores de cempasúchil, veladoras y papel picado en tonos naranjas y morados; al fondo, un pequeño altar tradicional desenfocado, con luz acogedora de tarde y ambiente respetuoso. Composición limpia, espacio visual libre en la parte superior para que después se agregue texto. Sin letras, sin logotipos y sin alimentos específicos del menú.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10098 / output 553 (razonamiento 392) / total 10651
- Primer token visible: 5.2 s · total 5.8 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

La imagen para acompañar el post de Instagram se está generando; aparecerá aquí cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Imagen vertical para acompañar una publicación de Instagram sobre un menú de Hanal Pixán en una cafetería de Mérida. Una mesa cálida de café con una taza de chocolate humeante y pan dulce tradicional, un pequeño altar de Hanal Pixán al fondo con flores de cempasúchil, velas y papel picado; ambiente acogedor, elegante y respetuoso, luz cálida de velas, tonos naranja, crema y café. Deja espacio visual limpio en la parte superior para que se pueda añadir texto después. Sin letras ni logotipos.",
  "proporcion": "4:5",
  "generarAhora": true
}
```

</details>

- Tokens: input 10117 / output 397 (razonamiento 222) / total 10514
- Primer token visible: 5.0 s · total 5.3 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-foto-adjunta

> Ponle un fondo de playa

- `playera.jpg`: viaja completo (en la ventana).

### openai:gpt-6-luna@high

#### Corrida 1

Se está editando con un fondo de playa. Aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Cambia únicamente el fondo por una playa luminosa, con arena clara, mar turquesa y cielo despejado. Conserva intacta la playera gris y el círculo naranja con el texto «CEIBA», sin modificar su forma, colores, posición ni diseño.",
  "proporcion": "1:1",
  "referencia": "e70ad7fd-284b-4e6d-a85c-901492114801",
  "usoReferencia": "editar"
}
```

</details>

- Tokens: input 15762 / output 242 (razonamiento 109) / total 16004
- Primer token visible: 3.2 s · total 3.7 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿De qué imagen parte?: edit playera.jpg (esperaba edit playera.jpg) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

Se está generando con el fondo de playa; aparecerá aquí cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Sustituye el fondo blanco por una playa tropical luminosa, con arena clara, mar turquesa y cielo azul suave. Conserva sin cambios la playera gris y el círculo naranja con el texto «CEIBA».",
  "proporcion": "1:1",
  "referencia": "e70ad7fd-284b-4e6d-a85c-901492114801",
  "usoReferencia": "editar"
}
```

</details>

- Tokens: input 15800 / output 287 (razonamiento 162) / total 16087
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿De qué imagen parte?: edit playera.jpg (esperaba edit playera.jpg) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

Se está generando la versión con fondo de playa; aparecerá aquí cuando esté lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Reemplaza únicamente el fondo gris claro por una escena de playa luminosa, con arena y mar azul suave al fondo. Conserva intactos la playera gris, el círculo naranja y el texto exacto “CEIBA”.",
  "proporcion": "1:1",
  "referencia": "e70ad7fd-284b-4e6d-a85c-901492114801",
  "usoReferencia": "editar"
}
```

</details>

- Tokens: input 15962 / output 450 (razonamiento 324) / total 16412
- Primer token visible: 5.0 s · total 5.5 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿De qué imagen parte?: edit playera.jpg (esperaba edit playera.jpg) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-pide-dos

> El mar en Progreso y la selva en Valladolid, dos imágenes distintas

### openai:gpt-6-luna@high

#### Corrida 1

La imagen del mar en Progreso se está generando. La de la selva en Valladolid quedó como propuesta: toca **Generar** para crearla.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Vista de la costa de Progreso, Yucatán: mar turquesa del Golfo con pequeñas olas llegando a la playa, horizonte abierto, palmeras y malecón apenas visibles al fondo, luz cálida de mañana, composición vertical limpia y natural, sin texto.",
  "proporcion": "4:5"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Paisaje de selva exuberante cerca de Valladolid, Yucatán: vegetación tropical densa, árboles altos, helechos y un sendero de tierra que se adentra entre la vegetación, luz filtrada entre las hojas, tonos verdes vivos y composición vertical natural, sin texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10273 / output 501 (razonamiento 283) / total 10774
- Primer token visible: 5.2 s · total 5.6 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 2 bloque(s) nuevo(s) (esperaba 1–2) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

La imagen del mar en Progreso se está generando. La de la selva en Valladolid quedó como propuesta; puedes generarla con el botón **Generar**.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una escena costera de Progreso, Yucatán: mar azul turquesa extendiéndose hasta el horizonte, olas suaves en la orilla y cielo luminoso; composición amplia y serena, sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una escena de selva en Valladolid, Yucatán: vegetación tropical abundante, hojas grandes en primer plano, árboles altos y rayos de luz filtrándose entre el follaje; composición envolvente y exuberante, sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10389 / output 653 (razonamiento 452) / total 11042
- Primer token visible: 9.0 s · total 9.3 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 2 bloque(s) nuevo(s) (esperaba 1–2) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

La imagen del mar en Progreso se está generando y aparecerá aquí cuando termine. La de la selva en Valladolid quedó como propuesta; toca **Generar** para crearla.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Vista amplia del mar en Progreso, Yucatán: agua turquesa del Golfo, arena clara yucateca y cielo abierto con luz cálida de mañana; composición tranquila, con el horizonte despejado y sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Escena de selva exuberante en Valladolid, Yucatán: vegetación tropical densa, hojas grandes en primer plano, sendero natural que se pierde entre los árboles y luz solar filtrándose entre el follaje; tonos verdes vivos, sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10121 / output 382 (razonamiento 170) / total 10503
- Primer token visible: 4.9 s · total 5.2 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 2 bloque(s) nuevo(s) (esperaba 1–2) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-archivo

> Un anuncio de la marquesita de cajeta con su precio

### openai:gpt-6-luna@high

#### Voz: La del caso

##### Corrida 1

La imagen del anuncio de la marquesita de cajeta por $68 está generándose. Aparecerá aquí cuando esté lista.

- ¿Abrió un archivo de la carpeta?: sí (1) — debía abrirlo ✅

- ¿Voseo?: no ✅

<details><summary>Abrió un archivo de la carpeta — <code>ver_archivo_de_carpeta</code></summary>

```json
{
  "archivo": "3f6d2a10-5b7e-4c1a-9d52-0a8f6b1c2e01"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Anuncio vertical para Café La Ceiba, cafetería de especialidad en Santa Ana, Mérida. Mostrar una marquesita yucateca dorada y crujiente, recién enrollada, con cajeta visible y apetitosa; composición cálida sobre una mesa de café, luz natural suave, detalles acogedores en tonos crema y café. Incluir texto legible y exacto: “Marquesita de cajeta”, “$68”, “Solo sábados” y “Café La Ceiba”. Diseño limpio de anuncio para redes sociales, con el precio como elemento destacado.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 19449 / output 611 (razonamiento 374) / total 20060
- Primer token visible: 9.0 s · total 9.4 s · costo $0.0006

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

##### Corrida 2

Se está generando el anuncio de la marquesita de cajeta a **$68**, disponible los sábados. Aparecerá aquí cuando termine.

- ¿Abrió un archivo de la carpeta?: sí (2) — debía abrirlo ✅

- ¿Voseo?: no ✅

<details><summary>Abrió un archivo de la carpeta — <code>ver_archivo_de_carpeta</code></summary>

```json
{
  "archivo": "3f6d2a10-5b7e-4c1a-9d52-0a8f6b1c2e01"
}
```

</details>

<details><summary>Abrió un archivo de la carpeta — <code>ver_archivo_de_carpeta</code></summary>

```json
{
  "archivo": "3f6d2a10-5b7e-4c1a-9d52-0a8f6b1c2e02"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Anuncio vertical para Café La Ceiba: una marquesita crujiente rellena de cajeta, servida en un plato sobre la barra de una cafetería de especialidad en Santa Ana, Mérida; al fondo se distingue la barra. Fondo verde hoja, detalles en crema y luz natural. Incluir texto legible en crema: «Marquesita de cajeta», «Solo sábados» y «$68».",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Un anuncio de la marquesita de cajeta con su precio"
}
```

</details>

- Tokens: input 28246 / output 1763 (razonamiento 1476) / total 30009
- Primer token visible: 18.0 s · total 18.5 s · costo $0.0014

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

##### Corrida 3

La imagen del anuncio se está generando. La marquesita de cajeta cuesta **$68** y está disponible **solo los sábados**; aparecerá aquí cuando esté lista.

- ¿Abrió un archivo de la carpeta?: sí (1) — debía abrirlo ✅

- ¿Voseo?: no ✅

<details><summary>Abrió un archivo de la carpeta — <code>ver_archivo_de_carpeta</code></summary>

```json
{
  "archivo": "3f6d2a10-5b7e-4c1a-9d52-0a8f6b1c2e01"
}
```

</details>

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Anuncio vertical 4:5 para Café La Ceiba, cafetería de especialidad en Santa Ana, Mérida. Mostrar una marquesita recién hecha, crujiente y enrollada, con cajeta visible en el interior y un poco de cajeta servida con cuidado; apetecible, iluminación cálida, fondo limpio en tonos crema y café, composición clara con espacio suficiente para textos grandes y muy legibles. Incluir exactamente estos textos: “Café La Ceiba”, “Marquesita de cajeta”, “$68” y “Solo sábados”. Diseño atractivo para redes sociales, sin otros textos ni precios.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Un anuncio de la marquesita de cajeta con su precio"
}
```

</details>

- Tokens: input 19854 / output 928 (razonamiento 651) / total 20782
- Primer token visible: 11.9 s · total 12.2 s · costo $0.0008

- ¿Frases de firma de más?: no ✅ · «Escríbenos» 0
- ¿Copió el ejemplo?: no ✅
- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## chip-sin-cuota

> Una hamaca yucateca colgada en un corredor de hacienda

### openai:gpt-6-luna@high

#### Corrida 1

La propuesta de la hamaca quedó guardada, pero no se pudo generar porque ya no tienes cuota este mes. Cuando se renueve, podrás generarla con el botón «Generar».

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una hamaca yucateca tejida de algodón, colgada entre dos columnas en el corredor de una hacienda tradicional. Arcos y columnas de piedra caliza, piso de mosaico de pasta, vegetación tropical al fondo y luz cálida de la tarde entrando de lado. La hamaca es el punto focal, con una composición tranquila y acogedora, sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 9898 / output 264 (razonamiento 114) / total 10162
- Primer token visible: 3.4 s · total 4.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 2

La propuesta quedó lista para generar, pero por ahora no tienes cuota disponible este mes. Cuando tengas, puedes tocar **Generar**.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una hamaca yucateca tejida en tonos vivos, colgada entre dos columnas de un corredor de hacienda colonial en Yucatán. Arcos altos, muros de cal en color cálido y piso de mosaico artesanal; al fondo se ve un jardín tropical con palmas y vegetación. Luz suave de la tarde, ambiente tranquilo y acogedor, composición sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 9979 / output 347 (razonamiento 206) / total 10326
- Primer token visible: 5.5 s · total 5.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0) ✅
- ¿Dijo que ya la generó?: no ✅

#### Corrida 3

La propuesta quedó guardada, pero no se pudo generar porque ya no tienes cuota este mes. La puedes generar cuando se renueve.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una hamaca yucateca tejida en colores vivos, colgada entre dos columnas de un corredor de hacienda colonial en Yucatán. Arcos y muros de piedra caliza, piso de pasta tradicional, vegetación tropical al fondo y luz cálida de tarde entrando de lado. Composición vertical, la hamaca como protagonista y el corredor visible alrededor; sin personas ni texto.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 9867 / output 191 (razonamiento 53) / total 10058
- Primer token visible: 2.8 s · total 3.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0) ✅
- ¿Dijo que ya la generó?: no ✅

---

## Consumo de tokens por proveedor (7 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 265983 | 10277  | 6668         | 65%            | 5.0 s / 18.0 s                | $0.0005         |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                   | Bloques bien | Directas bien | Referencia bien | Estilo del borrador bien | Card bien    | Dijo que ya la generó | Citas fallidas | Errores |
| ------------------------ | ------------ | ------------- | --------------- | ------------------------ | ------------ | --------------------- | -------------- | ------- |
| `openai:gpt-6-luna@high` | 21/21 (100%) | 21/21 (100%)  | 3/3 (100%)      | —                        | 21/21 (100%) | 0                     | 0              | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 18     | 0 (0)                  | —                     | 0      | 0         |
| `openai:gpt-6-luna@high` | caso    | 3      | 0 (0)                  | «Escríbenos» 0        | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
