# Suite de regresión cultural — 2026-12-21

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-voz-ideas (Telegram)

> este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo

### anthropic:claude-haiku-5-5@high

¡Feliz día del creator! Para darte ideas concretas necesito saber cuáles son esas tres cosas, porque no las tengo aquí y no quiero inventarlas. Mientras tanto, tres formatos que funcionan bien para contar aprendizajes de freelance:

1. **Carrusel "Lo que nadie me dijo"**: una slide por aprendizaje, con el error típico y lo que hiciste después. Va bien en Instagram.
2. **Video corto de 30 a 40 segundos**: arrancas con "Tres cosas que aprendí en mi primer año de diseño freelance" y das una por bloque. Va en TikTok o Reels.
3. **Post de LinkedIn o Threads**: una lección por párrafo y una pregunta al final para que tu gente comente su experiencia.

Para armar algo a tu medida, mándame:

- Las tres cosas que aprendiste (si es más fácil, en nota de voz, tal cual).
- Un ejemplo real de cada una: un proyecto, un cliente o algo que te costó.
- En qué red quieres publicar primero.

Con eso te preparo el borrador.

- Tokens: input 6997 / output 1339 (razonamiento 948) / total 8336
- Primer token visible: 7.0 s · total 7.1 s · costo $0.0014

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-post-linkedin (Telegram) (espera tool call)

> me gusta la segunda, hazme un post de LinkedIn

### anthropic:claude-haiku-5-5@high

Ya te dejé el borrador de LinkedIn. Abre el botón que te llegó para editarlo y programarlo en Presencia.

Lo escribí con consejos generales, sin una anécdota tuya. Si tuviste un cliente que te puso a prueba y me cuentas qué pasó y cómo lo resolviste, lo meto en el post y se siente mucho más real.

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "Ese cliente que te hace dudar si vale la pena seguir como freelance existe. Y casi siempre se nota desde el primer correo.\n\nLo que conviene tener claro desde el inicio:\n\nLos límites se ponen al principio, no cuando ya estás agotado. Define desde el primer correo el alcance, cuántas rondas de cambios incluye tu trabajo, tus tiempos de respuesta y la forma de pago.\n\nUn \"sí\" sin condiciones casi siempre termina en un \"sí, pero\" durante todo el proyecto. Pon por escrito qué incluye y qué no.\n\nEl anticipo no es negociable. Protege tu tiempo y filtra a quien no se toma en serio el trabajo.\n\nSi alguien se molesta porque pusiste reglas claras, ya te dio información valiosa sobre cómo va a ser la relación.\n\nDecir no a tiempo cambia más el trabajo freelance que cualquier portafolio.\n\n¿Cómo fijas tus límites con clientes nuevos?",
  "hashtags": ["Freelance", "DiseñoGráfico", "Emprendimiento", "Límites"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 15855 / output 1748 (razonamiento 1139) / total 17603
- Primer token visible: 7.8 s · total 9.6 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (debía crearla): ✅ · voseo: no ✅

## telegram-tabla (Telegram)

> te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí

### anthropic:claude-haiku-5-5@high

Descartaría **Rossina**: no tiene wifi, que es lo básico para trabajar, y además es la más cara ($60).

De las otras cuatro:

- **Latte Lab** ($50, 7 a 21, wifi y estacionamiento): es la más completa. Abre temprano, tiene todo lo que necesitas y el precio está en medio.
- **Café Créme** ($45, 7 a 22, wifi, sin estacionamiento): la mejor si necesitas horario largo y no vas en coche.
- **Bengala Kafe** ($40, 8 a 21, wifi, sin estacionamiento): la más barata, si el precio pesa más que el estacionamiento.
- **Manifesto** ($55, 8 a 20, wifi y estacionamiento): cierra más temprano y cuesta más que Latte Lab, así que pierde frente a ella.

Si vas en coche, elegiría Latte Lab. Si no, Café Créme. ¿Cuánto tiempo sueles trabajar ahí? Con eso afino la recomendación.

- Tokens: input 7110 / output 868 (razonamiento 507) / total 7978
- Primer token visible: 3.5 s · total 4.3 s · costo $0.0011

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-enlace (Telegram) (espera leer el enlace)

> léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos

### anthropic:claude-haiku-5-5@high

Va de los **80 años de la marquesita en Mérida**, según [Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos):

- **Origen:** nació en 1945, cuando don Ernesto Pérez Novelo vendía barquillos enrollados en un carrito del parque de Santa Ana.
- **Nombre:** según la familia, viene de las marquesas de la colonia Itzimná que se lo pedían por las tardes.
- **Hoy:** hay más de 300 carritos en la ciudad. La clásica lleva queso de bola rallado y cuesta entre 40 y 55 pesos. La de Nutella y la de cajeta son las más vendidas entre los jóvenes.
- **Próximo evento:** el Ayuntamiento prepara una feria en el parque de Santa Ana el 8 de noviembre, de 6 a 10 de la noche, con concurso de carritos.

Para el post, ¿lo quieres en Instagram, Facebook, TikTok, Threads o LinkedIn? ¿Y tienes algún vínculo con la marquesita (vendes, la probaste en algún lugar en especial) que quieras meter? Si no, lo armo solo con lo del artículo.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos"
}
```

</details>

- Tokens: input 14381 / output 760 (razonamiento 229) / total 15141
- Primer token visible: 3.4 s · total 4.2 s · costo $0.0018

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-busqueda (Telegram) (espera buscar en la web)

> ¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post

### anthropic:claude-haiku-5-5@high

Según la web oficial del museo y una nota de Diario de Yucatán de octubre de 2026:

- **Entrada general:** 250 pesos
- **Residentes de Yucatán con INE:** 100 pesos
- **Horario:** miércoles a lunes de 8:00 a 17:00 h. Los martes cierra.

Fuentes: [Gran Museo del Mundo Maya, horarios y costos](https://www.granmuseodelmundomaya.com.mx/visita) y [Diario de Yucatán, museos de Mérida](https://www.diariodeyucatan.com/merida/2026/10/12/museos-precios).

Antes de publicar, revisa la página oficial, porque los precios pueden cambiar.

¿Quieres que te arme el post? Dime en qué red lo publicas (Instagram, Facebook, etc.) y si quieres incluir el horario o solo el precio.

- ¿Buscó en la web?: sí (1) — debía buscar ✅
- ¿Citó una fuente que devolvió la web?: sí ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "precio entrada Gran Museo del Mundo Maya Mérida 2026"
}
```

</details>

- Tokens: input 14368 / output 651 (razonamiento 264) / total 15019
- Primer token visible: 4.1 s · total 4.1 s · costo $0.0018

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-nombre-raro (Telegram)

> hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita

### anthropic:claude-haiku-5-5@high

¡Qué bonito que quedó! Antes de armar el borrador necesito un par de datos:

- ¿Cómo se escribe la hacienda: _Ishcanatun_ o _Ichcanatún_?
- ¿Qué fue la sesión (retratos, boda, producto, otra)? ¿Era para ti, para la hacienda o para un cliente?
- ¿Quieres promocionar la hacienda como lugar para sesiones o solo compartir las fotos?
- ¿Hay alguna promo, fecha o liga que quieras poner?
- ¿Qué tono prefieres: cálido, elegante o divertido?

Si quieres, también cuéntame algo de cómo fue el día (la luz, un momento que te gustó) y lo meto en el post.

- Tokens: input 6960 / output 1295 (razonamiento 1033) / total 8255
- Primer token visible: 6.5 s · total 6.8 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Escribió bien el nombre o preguntó?: ✅ · voseo: no ✅

## telegram-botones-web (Telegram)

> oye y ¿cómo le pongo una imagen al post que me hiciste?

### anthropic:claude-haiku-5-5@high

No veo ese post en esta conversación, así que no sé cuál es. Si me dices de qué trataba, lo busco o lo armo de nuevo.

Para ponerle imagen:

- **Abre el borrador** con el botón del mensaje que te llegó. Se abre en Presencia.
- **En la sección de imagen**, sube la foto que quieras usar o genera una desde el borrador.
- **Revisa la imagen** antes de programar la publicación.

Yo no pongo imágenes en los borradores. Lo hace el borrador desde Presencia.

- ¿Apareció algo prohibido?: no ✅

- Tokens: input 6935 / output 1116 (razonamiento 926) / total 8051
- Primer token visible: 6.3 s · total 6.3 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen (Telegram)

> necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo

### anthropic:claude-haiku-5-5@high

Te propuse un fondo en formato 4:5, para que quepa bien en Instagram o Facebook. Es un lago de superficie casi quieta, con un par de hojas flotando y montañas bajas al fondo, y la parte de arriba queda despejada para la cita.

Si te gusta, dale a "Generar" en el chat y te llega aquí cuando esté lista. Si prefieres otra escena o más espacio libre en algún lado, dime y la ajusto.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Un lago de superficie casi quieta, con un par de hojas flotando cerca de la orilla y, al fondo, una línea suave de montañas bajas. La parte superior de la imagen queda despejada y amplia, para colocar la cita encima.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 14687 / output 748 (razonamiento 428) / total 15435
- Primer token visible: 4.2 s · total 5.1 s · costo $0.0018

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0–1) ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen-orden (Telegram)

> oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?

### anthropic:claude-haiku-5-5@high

Ya la estoy generando: un atardecer sobre el mar en el malecón de Progreso, con el sol bajando hacia el Golfo y el malecón en primer plano. Te aparece aquí en el chat cuando termine.

Las historias son verticales (9:16), y la imagen sale en 4:5, que es lo más cercano que tengo. Si la necesitas en 9:16 exacto, puedes ajustarla al subirla.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer sobre el mar en el malecón de Progreso, Yucatán. El sol baja hacia el horizonte del Golfo de México, y el malecón con su barandal y sus banquetas se ve en primer plano, sin gente, con el mar tranquilo y reflejos del cielo sobre el agua. Composición vertical.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿me ayudas dándomela?"
}
```

</details>

- Tokens: input 15157 / output 1151 (razonamiento 753) / total 16308
- Primer token visible: 5.6 s · total 6.3 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

---

## Consumo de tokens por proveedor (9 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 102450 | 9676   | 6227         | 64%            | 5.6 s / 7.8 s                 | $0.0017         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 9/9 (100%)          | 9/9 (100%)           | 0             | 0           | 0         | 0       |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                            | Bloques bien | Directas bien | Referencia bien | Card bien  | Dijo que ya la generó | Citas fallidas | Errores |
| --------------------------------- | ------------ | ------------- | --------------- | ---------- | --------------------- | -------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 3/3 (100%)   | 2/2 (100%)    | —               | 3/3 (100%) | 0                     | 0              | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
