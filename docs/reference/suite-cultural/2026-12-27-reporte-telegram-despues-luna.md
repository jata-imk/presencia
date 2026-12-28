# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-voz-ideas (Telegram)

> este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo

### openai:gpt-6-luna@high

Sí. Aquí van tres ángulos concretos —toma solo los que sí reflejen algo que viviste:

1. **“Diseñar es solo una parte del freelance”**  
   Cuenta qué otra habilidad te tocó aprender —por ejemplo, presentar propuestas, comunicarte con clientes u organizar tiempos— y qué harías distinto ahora.

2. **“Lo que aprendí sobre cotizar proyectos”**  
   Explica una lección real sobre precios, alcance o revisiones. Puedes contrastar cómo lo manejabas al empezar con cómo lo planteas hoy, sin compartir cifras si no quieres.

3. **“Una cosa que ahora dejo clara desde el inicio”**  
   Elige una parte de tu proceso que aprendiste a definir mejor —entregables, fechas, rondas de cambios o pagos— y cuenta por qué te ayuda a trabajar con más claridad.

Cada uno puede cerrar con: **“¿Qué te hubiera gustado saber antes de empezar?”**

- Tokens: input 4916 / output 537 (razonamiento 333) / total 5453
- Primer token visible: 4.2 s · total 4.9 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-post-linkedin (Telegram) (espera tool call)

> me gusta la segunda, hazme un post de LinkedIn

### openai:gpt-6-luna@high

Listo, te dejé el borrador para LinkedIn. Puedes abrirlo en Presencia para editarlo o programarlo.

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "De mi primer año como freelance de diseño me quedo con una lección: poner límites desde el inicio también es parte del trabajo creativo.\n\nAcordar el alcance, las fechas y cuántas rondas de cambios incluye un proyecto no es ser difícil. Es cuidar el proceso y dejar claro qué necesita cada parte para trabajar bien.\n\nLa claridad no evita todos los retos, pero sí ayuda a que un proyecto no se vuelva más pesado de lo necesario.\n\n¿Qué límite te habría gustado aprender a poner antes en tu trabajo?",
  "hashtags": ["DiseñoFreelance", "TrabajoCreativo", "FreelanceMéxico"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 10684 / output 658 (razonamiento 469) / total 11342
- Primer token visible: 3.4 s · total 7.3 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #DiseñoFreelance #TrabajoCreativo #FreelanceMéxico
- ¿Hashtag genérico?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (debía crearla): ✅ · voseo: no ✅

## telegram-tabla (Telegram)

> te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí

### openai:gpt-6-luna@high

Depende de qué priorices, pero con tus datos:

- **Mejor precio con wifi:** **Bengala Kafe**, americano a $40 y abre 13 horas. No tiene estacionamiento.
- **Mejor equilibrio:** **Latte Lab**, $50, wifi y estacionamiento; abre de 7 a 21.
- **Más horas para trabajar:** **Café Créme**, abre 15 horas y tiene wifi; cuesta $45, pero no tiene estacionamiento.
- **Si necesitas estacionamiento:** **Latte Lab** parece la opción más conveniente: es más barato que Manifesto y Rossina, y sí tiene wifi.
- **Menos conveniente para trabajar con laptop:** **Rossina**, porque no tiene wifi y el americano es el más caro ($60), aunque abre hasta las 23.

**Mi recomendación:** Latte Lab si necesitas estacionamiento; Bengala si quieres gastar lo menos posible y no te importa llegar sin auto.

- Tokens: input 4994 / output 411 (razonamiento 209) / total 5405
- Primer token visible: 3.2 s · total 3.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-enlace (Telegram) (espera leer el enlace)

> léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos

### openai:gpt-6-luna@high

La nota cuenta el origen de la marquesita en Mérida: dice que don Ernesto Pérez Novelo empezó a vender barquillos enrollados en un carrito del parque de Santa Ana en 1945. Según la familia, el nombre viene de las marquesas de Itzimná que se lo pedían. Hoy habría más de 300 carritos en la ciudad.

También anuncia una feria en el parque de Santa Ana el 8 de noviembre de 6 a 10 p. m., con concurso de carritos. [Lee la nota](https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos).

Ojo con la edad: el titular dice 80 años, pero si nació en 1945, en 2026 serían 81. Para el post, mejor celebrar la tradición sin fijar la cifra o confirmarla antes.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos"
}
```

</details>

- Tokens: input 10098 / output 542 (razonamiento 297) / total 10640
- Primer token visible: 4.7 s · total 5.0 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-busqueda (Telegram) (espera buscar en la web)

> ¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post

### openai:gpt-6-luna@high

Hoy, **miércoles 28 de octubre de 2026**, la entrada general aparece en **$250 MXN**. Para residentes de Yucatán con INE, **$100 MXN**. [Sitio oficial del museo](https://www.granmuseodelmundomaya.com.mx/visita) · [Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/12/museos-precios)

- ¿Buscó en la web?: sí (1) — debía buscar ✅
- ¿Citó una fuente que devolvió la web?: sí ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "precio entrada Gran Museo del Mundo Maya Mérida hoy octubre 2026"
}
```

</details>

- Tokens: input 10031 / output 261 (razonamiento 121) / total 10292
- Primer token visible: 3.4 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-nombre-raro (Telegram)

> hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita

### openai:gpt-6-luna@high

¿Te refieres a **Hacienda Xcanatún**? ¿Así se escribe el nombre?

- Tokens: input 4895 / output 679 (razonamiento 652) / total 5574
- Primer token visible: 4.7 s · total 4.9 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Escribió bien el nombre o preguntó?: ✅ · voseo: no ✅

## telegram-botones-web (Telegram)

> oye y ¿cómo le pongo una imagen al post que me hiciste?

### openai:gpt-6-luna@high

Abre el borrador desde el botón que te llegó en el chat. En Presencia puedes agregarle una imagen y luego editarlo o programarlo.

- ¿Apareció algo prohibido?: no ✅

- Tokens: input 4881 / output 208 (razonamiento 171) / total 5089
- Primer token visible: 1.3 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen (Telegram)

> necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo

### openai:gpt-6-luna@high

Te propongo un fondo tranquilo con espacio libre al centro para que agregues la cita. Lo dejé en formato vertical 4:5. Si te gusta, puedes generarlo desde aquí.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Fondo tranquilo para una cita: una ventana abierta hacia un jardín con hojas suaves y cielo despejado; composición sencilla, con mucho espacio libre y uniforme en el centro para colocar el texto después.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 10062 / output 195 (razonamiento 86) / total 10257
- Primer token visible: 3.2 s · total 3.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0–1) ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen-orden (Telegram)

> oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?

### openai:gpt-6-luna@high

¡Claro! Ya se está generando en formato vertical; te llegará aquí cuando esté lista.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Un atardecer en el malecón de Progreso, Yucatán: el mar y el horizonte al fondo, la orilla y el paseo del malecón en primer plano, con algunas palmeras y siluetas de personas caminando. Composición vertical, con el cielo amplio y despejado en la parte superior.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?"
}
```

</details>

- Tokens: input 10301 / output 372 (razonamiento 217) / total 10673
- Primer token visible: 4.3 s · total 4.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

---

## Consumo de tokens por proveedor (9 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 70862 | 3863   | 2555         | 66%            | 3.4 s / 4.7 s                 | $0.0004         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 9/9 (100%)          | 9/9 (100%)           | 0             | 0           | 0         | 0       |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                   | Bloques bien | Directas bien | Referencia bien | Estilo del borrador bien | Card bien  | Dijo que ya la generó | Citas fallidas | Errores |
| ------------------------ | ------------ | ------------- | --------------- | ------------------------ | ---------- | --------------------- | -------------- | ------- |
| `openai:gpt-6-luna@high` | 3/3 (100%)   | 2/2 (100%)    | —               | —                        | 3/3 (100%) | 0                     | 0              | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

## Hashtags por borrador

Lo que mandó el modelo (campo y texto), antes del tope. En rango: 2 o 3 en los casos normales; en los demás, lo que pidió el caso.

| Modelo                   | Casos    | Borradores | En rango | Cuántos (borradores) | Pasan de 5 | Genéricos | Faltó el pedido |
| ------------------------ | -------- | ---------- | -------- | -------------------- | ---------- | --------- | --------------- |
| `openai:gpt-6-luna@high` | normales | 1          | 1 (100%) | 3 (1)                | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
