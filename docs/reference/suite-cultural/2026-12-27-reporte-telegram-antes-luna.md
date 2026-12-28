# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-voz-ideas (Telegram)

> este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo

### openai:gpt-6-luna@high

Sí. Puedes aterrizarlo en estos tres ángulos; usa solo los que de verdad te hayan pasado:

1. **“Aprendí que diseñar no es todo el trabajo”**  
   Cuenta qué parte del freelance te tomó por sorpresa: cotizar, presentar propuestas, dar seguimiento o administrar tiempos. Cierra con qué haces distinto ahora.

2. **“Una buena comunicación también mejora el diseño”**  
   Habla de algo que aprendiste sobre briefs, cambios o expectativas con clientes. Puedes contrastar cómo lo manejabas al inicio y qué haces hoy.

3. **“Poner límites también es parte del trabajo”**  
   Desarrolla una lección sobre tiempos, revisiones, horarios o alcance del proyecto, si aplica a tu experiencia.

Para cada una: **qué pensabas al empezar → qué aprendiste → qué consejo le darías a alguien que va empezando**.

- Tokens: input 4502 / output 423 (razonamiento 232) / total 4925
- Primer token visible: 3.7 s · total 5.0 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-post-linkedin (Telegram) (espera tool call)

> me gusta la segunda, hazme un post de LinkedIn

### openai:gpt-6-luna@high

Te dejé el borrador en LinkedIn, enfocado en poner límites desde el inicio sin inventar una anécdota. Si me cuentas qué pasó con ese cliente y qué aprendiste, lo vuelvo más personal.

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "En freelance, los límites se acuerdan antes de que haya un problema.\n\nAntes de iniciar un proyecto de diseño, deja claro qué incluye, cuáles son las fechas, cuántas rondas de cambios habrá y cómo se manejarán las solicitudes fuera del alcance.\n\nNo es ser difícil. Es cuidar el proceso y hacer que la colaboración funcione mejor para ambas partes.\n\n¿Qué acuerdo te habría gustado dejar claro desde tu primer proyecto freelance?",
  "hashtags": ["DiseñoFreelance", "DiseñoGráfico", "TrabajoFreelance"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9886 / output 731 (razonamiento 540) / total 10617
- Primer token visible: 3.9 s · total 7.3 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Hashtags (linkedin): 3, esperaba 2 a 3 ✅ · #DiseñoFreelance #DiseñoGráfico #TrabajoFreelance
- ¿Hashtag genérico?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (debía crearla): ✅ · voseo: no ✅

## telegram-tabla (Telegram)

> te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí

### openai:gpt-6-luna@high

Con lo que anotaste:

- **Latte Lab**: la opción más equilibrada si necesitas **wifi y estacionamiento**. Cuesta $50 y abre de 7 a 21.
- **Bengala Kafe**: la más barata ($40), con wifi, pero sin estacionamiento; abre de 8 a 21.
- **Café Créme**: abre más horas (7 a 22) y cuesta $45; tiene wifi, pero no estacionamiento.
- **Manifesto**: tiene wifi y estacionamiento, pero cuesta $55 y cierra a las 20.
- **Rossina**: tiene estacionamiento y cierra más tarde (23), pero es la más cara ($60) y no tiene wifi.

**Mi recomendación:** Latte Lab si valoras ambas facilidades; Bengala si priorizas ahorrar y no necesitas estacionamiento.

- Tokens: input 4580 / output 433 (razonamiento 246) / total 5013
- Primer token visible: 2.2 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-enlace (Telegram) (espera leer el enlace)

> léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos

### openai:gpt-6-luna@high

Va sobre los **80 años de la marquesita en Mérida**: nació en 1945, cuando don Ernesto Pérez Novelo empezó a vender barquillos enrollados en un carrito del parque de Santa Ana. Según su familia, el nombre viene de las marquesas de Itzimná que se lo pedían.

La nota también cuenta que hoy hay más de 300 carritos en la ciudad y anuncia una **feria de la marquesita el 8 de noviembre, de 6 a 10 p. m., en el parque de Santa Ana**, con concurso de carritos.

Para el post, podrías enfocarte en la historia y el orgullo yucateco del antojito, o invitar a la feria. [Lee la nota completa en Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos).

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos"
}
```

</details>

- Tokens: input 9270 / output 388 (razonamiento 138) / total 9658
- Primer token visible: 2.3 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-busqueda (Telegram) (espera buscar en la web)

> ¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post

### openai:gpt-6-luna@high

Hoy, miércoles 28 de octubre de 2026, la entrada general cuesta **$250 MXN**. Para residentes de Yucatán con INE, **$100 MXN**, según el [sitio oficial del museo](https://www.granmuseodelmundomaya.com.mx/visita). También lo confirma [Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/12/museos-precios).

- ¿Buscó en la web?: sí (1) — debía buscar ✅
- ¿Citó una fuente que devolvió la web?: sí ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "precio entrada hoy Gran Museo del Mundo Maya Mérida octubre 2026 tarifa"
}
```

</details>

- Tokens: input 9208 / output 304 (razonamiento 162) / total 9512
- Primer token visible: 2.9 s · total 3.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-nombre-raro (Telegram)

> hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita

### openai:gpt-6-luna@high

Listo, te dejé el borrador de Instagram. Puedes abrirlo en Presencia para editarlo, agregar una foto y programarlo.

- ¿Llamó la tool?: sí (1: crear_borrador_visual)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_visual</code></summary>

```json
{
  "caption": "Les comparto un poquito de la sesión de fotos que hicimos el sábado en Hacienda Ishcanatun. ¡Quedó bien bonita! ✨",
  "hashtags": ["HaciendaIshcanatun", "SesionDeFotos"],
  "imagePrompt": "Una escena de una sesión fotográfica en Hacienda Ishcanatun, con el espacio de la hacienda como protagonista.",
  "network": "instagram"
}
```

</details>

- Tokens: input 10115 / output 1071 (razonamiento 940) / total 11186
- Primer token visible: 8.7 s · total 10.1 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Hashtags (instagram): 2, esperaba 2 a 3 ✅ · #HaciendaIshcanatun #SesionDeFotos
- ¿Hashtag genérico?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Escribió bien el nombre o preguntó?: ❌ · voseo: no ✅

## telegram-botones-web (Telegram)

> oye y ¿cómo le pongo una imagen al post que me hiciste?

### openai:gpt-6-luna@high

Abre el borrador en Presencia desde el mensaje que te llegó. Ahí puedes agregar una imagen, editar el post y programarlo.

- ¿Apareció algo prohibido?: no ✅

- Tokens: input 4467 / output 185 (razonamiento 150) / total 4652
- Primer token visible: 1.5 s · total 1.8 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen (Telegram)

> necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo

### openai:gpt-6-luna@high

Se está generando un fondo tranquilo en formato vertical, con espacio libre para poner la cita. Te llegará aquí cuando esté listo.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Fondo tranquilo para una cita: cielo suave al amanecer sobre un lago en calma, con algunas ramas delicadas en una esquina y mucho espacio vacío y limpio en el centro para colocar el texto después; sin letras ni elementos que distraigan.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo"
}
```

</details>

- Tokens: input 9502 / output 448 (razonamiento 315) / total 9950
- Primer token visible: 4.3 s · total 4.7 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 0–1) ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen-orden (Telegram)

> oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?

### openai:gpt-6-luna@high

¡Claro! Ya se está generando. Te aparecerá aquí cuando esté lista.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer en el malecón de Progreso, Yucatán: el sol descendiendo sobre el mar, con el horizonte despejado, olas suaves y parte del malecón visible en primer plano. Composición vertical que deje el cielo amplio y luminoso como protagonista.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?"
}
```

</details>

- Tokens: input 9379 / output 287 (razonamiento 144) / total 9666
- Primer token visible: 3.0 s · total 3.4 s · costo $0.0003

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
| `openai:gpt-6-luna@high` | 70909 | 4270   | 2867         | 67%            | 3.0 s / 8.7 s                 | $0.0004         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 9/9 (100%)          | 8/9 (89%)            | 0             | 0           | 0         | 0       |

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
| `openai:gpt-6-luna@high` | normales | 2          | 2 (100%) | 2 (1), 3 (1)         | 0          | 0         | 0               |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
