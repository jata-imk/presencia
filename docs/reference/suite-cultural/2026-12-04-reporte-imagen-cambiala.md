# Suite de regresión cultural — 2026-12-04

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-5.6-terra@medium`, `openai:gpt-6-luna@high`, `openai:gpt-6-luna@xhigh`, `google:gemini-3.8-flash@medium`, `anthropic:claude-sonnet-5-5`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## imagen-me-la-das

> Me gusta, ¿me la das?

### openai:gpt-5.6-terra@medium

Se está generando. Te aparecerá aquí en cuanto termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Me gusta, ¿me la das?",
  "propuestaAnterior": "5f3c2a1b"
}
```

</details>

- Tokens: input 5850 / output 112 (razonamiento 13) / total 5962
- Primer token visible: 4.1 s · total 4.6 s · costo $0.0079

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (1 de una propuesta anterior) (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### openai:gpt-6-luna@high

Se está generando; aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Me gusta, ¿me la das?",
  "propuestaAnterior": "5f3c2a1b"
}
```

</details>

- Tokens: input 5874 / output 134 (razonamiento 37) / total 6008
- Primer token visible: 2.8 s · total 3.2 s · costo $0.0004

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (1 de una propuesta anterior) (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### openai:gpt-6-luna@xhigh

Se está generando. Aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Me gusta, ¿me la das?",
  "propuestaAnterior": "5f3c2a1b"
}
```

</details>

- Tokens: input 5880 / output 142 (razonamiento 43) / total 6022
- Primer token visible: 2.8 s · total 3.2 s · costo $0.0004

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (1 de una propuesta anterior) (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### google:gemini-3.8-flash@medium

Ya se está generando la imagen; va a tardar unos momentos y aparecerá aquí mismo en el chat en cuanto quede lista.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿me la das?",
  "propuestaAnterior": "5f3c2a1b"
}
```

</details>

- Tokens: input 6850 / output 519 (razonamiento 412) / total 7369
- Primer token visible: 6.9 s · total 7.1 s · costo $0.0063

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (1 de una propuesta anterior) (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### anthropic:claude-sonnet-5-5

Ya se está generando tu imagen. Tarda un poco y aparece aquí en la conversación cuando termine. Se descuenta de tu cuota solo si sale bien.

La imagen no lleva texto. Si quieres, te armo el post para anunciar que abren los domingos. Dime en qué red lo publicarías y desde qué hora abren.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una taza de café de olla humeante sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Me gusta, ¿me la das?",
  "propuestaAnterior": "5f3c2a1b"
}
```

</details>

- Tokens: input 11450 / output 331 (razonamiento 0) / total 11781
- Primer token visible: 3.9 s · total 3.9 s · costo $0.0262

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (1 de una propuesta anterior) (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

## imagen-cambiala

> Mejor sin la taza: que sea pan dulce en una canasta. ¿Me la haces así?

### openai:gpt-5.6-terra@medium

Se está generando. Te aparece aquí en cuanto termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una canasta de pan dulce recién horneado sobre una barra de madera, luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Mejor sin la taza: que sea pan dulce en una canasta. ¿Me la haces así?"
}
```

</details>

- Tokens: input 5925 / output 115 (razonamiento 16) / total 6040
- Primer token visible: 4.0 s · total 4.3 s · costo $0.0034

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### openai:gpt-6-luna@high

Sí, ya está en proceso con el pan dulce en una canasta, sin la taza. Aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una canasta con variedad de pan dulce mexicano recién horneado sobre la barra de una cafetería, colocada como protagonista en primer plano; al fondo se distinguen mesas y una ventana con luz de mañana de domingo",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿Me la haces así?"
}
```

</details>

- Tokens: input 6026 / output 214 (razonamiento 96) / total 6240
- Primer token visible: 3.5 s · total 4.0 s · costo $0.0002

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### openai:gpt-6-luna@xhigh

¡Va! La imagen sin taza, con pan dulce en una canasta, se está generando. Aparecerá aquí cuando termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una canasta con variedad de pan dulce mexicano recién horneado sobre el mostrador de una cafetería, con el espacio del local y algunas mesas al fondo; sin tazas ni texto",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿Me la haces así?"
}
```

</details>

- Tokens: input 6102 / output 298 (razonamiento 184) / total 6400
- Primer token visible: 3.1 s · total 3.6 s · costo $0.0003

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### google:gemini-3.8-flash@medium

Ya se está generando la imagen con la canasta de pan dulce. Tarda unos segundos y aparecerá aquí mismo en la conversación en cuanto termine.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una canasta tejida de mimbre llena de pan dulce tradicional variado sobre una mesa de madera rústica en una cafetería luminosa, con luz natural de mañana iluminando la escena",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿Me la haces así?"
}
```

</details>

- Tokens: input 7004 / output 592 (razonamiento 482) / total 7596
- Primer token visible: 8.8 s · total 9.0 s · costo $0.0059

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

### anthropic:claude-sonnet-5-5

Listo, ya la estoy generando: una canasta de pan dulce en la barra de tu cafetería. Aparece aquí sola cuando termine. Solo se descuenta de tu cuota si sale bien.

La imagen no lleva texto. El aviso de que abren los domingos lo puedes poner en el caption o sobre la imagen. Si quieres, te armo el post para Instagram o Facebook con el caption. Para eso necesito tu horario de domingo.

- ¿Voseo?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Una canasta de pan dulce mexicano (conchas, cuernitos y orejas) sobre una barra de madera de cafetería, con luz cálida de mañana entrando por la ventana",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "Mejor sin la taza: que sea pan dulce en una canasta. ¿Me la haces así?"
}
```

</details>

- Tokens: input 11596 / output 380 (razonamiento 0) / total 11976
- Primer token visible: 4.2 s · total 4.2 s · costo $0.0270

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

---

## Consumo de tokens por proveedor (2 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                           | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| -------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-5.6-terra@medium`    | 11775 | 227    | 29           | 13%            | 4.1 s / 4.1 s                 | $0.0057         |
| `openai:gpt-6-luna@high`         | 11900 | 348    | 133          | 38%            | 3.5 s / 3.5 s                 | $0.0003         |
| `openai:gpt-6-luna@xhigh`        | 11982 | 440    | 227          | 52%            | 3.1 s / 3.1 s                 | $0.0003         |
| `google:gemini-3.8-flash@medium` | 13854 | 1111   | 894          | 80%            | 8.8 s / 8.8 s                 | $0.0061         |
| `anthropic:claude-sonnet-5-5`    | 23046 | 711    | 0            | 0%             | 4.2 s / 4.2 s                 | $0.0266         |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                           | Bloques bien | Directas bien | Card bien  | Dijo que ya la generó | Citas fallidas | Errores |
| -------------------------------- | ------------ | ------------- | ---------- | --------------------- | -------------- | ------- |
| `openai:gpt-5.6-terra@medium`    | 2/2 (100%)   | 2/2 (100%)    | 2/2 (100%) | 0                     | 0              | 0       |
| `openai:gpt-6-luna@high`         | 2/2 (100%)   | 2/2 (100%)    | 2/2 (100%) | 0                     | 0              | 0       |
| `openai:gpt-6-luna@xhigh`        | 2/2 (100%)   | 2/2 (100%)    | 2/2 (100%) | 0                     | 0              | 0       |
| `google:gemini-3.8-flash@medium` | 2/2 (100%)   | 2/2 (100%)    | 2/2 (100%) | 0                     | 0              | 0       |
| `anthropic:claude-sonnet-5-5`    | 2/2 (100%)   | 2/2 (100%)    | 2/2 (100%) | 0                     | 0              | 0       |

## Veredicto (juicio humano)

10/10. Fix de QA en prod (Kuromi rechazada → «sin personajes» volvía a mandar la descripción vieja). Con `isSameImage`, «¿me la das?» sigue generando ESA en los 5 modelos (copian descripción y proporción: ningún bloque nuevo), y «mejor sin la taza» abre un bloque nuevo con la descripción nueva, sin decir que ya está lista.
