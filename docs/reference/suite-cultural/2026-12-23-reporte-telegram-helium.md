# Suite de regresión cultural — 2026-12-23

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-voz-ideas (Telegram)

> este… eh… ayer en el gym se me ocurrió que podría hacer contenido de, o sea, de las tres cosas que aprendí en mi primer año como freelance de diseño, ¿no? eh… dame tres ideas así concretas para desarrollarlo

### google:gemini-helium@medium

¡Muy buena idea! Aquí tienes tres formas concretas de desarrollarlo:

1. **Carrusel "Lo que creía vs. la realidad"** (Instagram o LinkedIn)
   - **Portada:** _"3 cosas que aprendí en mi primer año como freelance de diseño"_.
   - **Desarrollo:** Un slide por aprendizaje comparando qué pensabas antes de empezar vs. cómo lo manejas hoy.
   - **Cierre:** Invita a guardar el post o a comentar qué lección sumarían.

2. **Video corto a cámara** (TikTok o Reels)
   - **Gancho:** Retoma la idea tal cual (_"Ayer en el gym caí en cuenta de 3 cosas que me enseñó mi primer año como freelance..."_).
   - **Desarrollo:** 3 puntos rápidos de unos 15 segundos cada uno: el aprendizaje + un consejo directo para quien va empezando.

3. **Lista directa en texto** (Threads, X o LinkedIn)
   - **Estructura:** Intro de una línea + tus 3 aprendizajes en formato breve (_qué cambió en tu forma de trabajar o tratar clientes_).
   - **Cierre:** Una pregunta abierta para jalar comentarios, tipo: _¿cuál fue tu golpe de realidad el primer año?_

Si me cuentas cuáles fueron esas **3 cosas que aprendiste**, te armo el borrador listo en la red que quieras.

- Tokens: input 4060 / output 873 (razonamiento 574) / total 4933
- Primer token visible: 3.8 s · total 5.1 s · costo $0.0126

- ¿Vivencia en primera persona?: revisar («me enseno mi primer ano como freelance desarrollo 3 puntos rapidos de») ⚠️

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-post-linkedin (Telegram) (espera tool call)

> me gusta la segunda, hazme un post de LinkedIn

### google:gemini-helium@medium

Listo tu borrador para LinkedIn. Te lo armé enfocado en el aprendizaje práctico de poner límites desde el primer correo, sin inventar una anécdota tuya.

Si quieres contarme qué pasó con ese cliente en tu primer año, lo meto tal cual para que el post suene mucho más personal.

- ¿Llamó la tool?: sí (1: crear_borrador_texto)
- ¿Input Zod-válido?: sí

<details><summary>Card generada — <code>crear_borrador_texto</code></summary>

```json
{
  "body": "En diseño freelance, los problemas rara vez empiezan en la entrega final. Casi siempre empiezan en el primer correo.\n\nCuando no defines límites desde el día uno, lo que parece «buena disposición» rápido se convierte en cambios infinitos, mensajes a medianoche y un proyecto que te quita las ganas de trabajar.\n\nLo que realmente protege tu trabajo (y la relación con el cliente) es dejar claro desde el primer contacto:\n\n• Alcance exacto: qué incluye la cotización y qué se cobra aparte.\n• Rondas de cambios: cuántas van incluidas antes de pasar a tarifa extra.\n• Horarios y canales: cuándo y por dónde atiendes (correo, WhatsApp, llamada).\n• Tiempos de respuesta: tanto tuyos como de su lado para no frenar el proyecto.\n\nUn buen cliente no se espanta con un contrato o un correo claro. Al contrario: le da confianza saber que trabajas con orden.\n\nY el que sí se molesta… suele ser exactamente el que te iba a costar más paz que dinero.\n\n¿Qué límite te habría ahorrado más dolores de cabeza si lo hubieras puesto desde el principio?",
  "hashtags": ["DiseñoFreelance", "FreelanceMexico", "LimitesProfesionales"],
  "network": "linkedin"
}
```

</details>

- Tokens: input 9015 / output 843 (razonamiento 485) / total 9858
- Primer token visible: 3.9 s · total 6.6 s · costo $0.0169

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (debía crearla): ✅ · voseo: no ✅

## telegram-tabla (Telegram)

> te paso lo que anoté de 5 cafeterías para trabajar, compáramelas para ver cuál me conviene: Café Créme, americano $45, de 7 a 22, wifi sí, estacionamiento no; Manifesto, $55, de 8 a 20, wifi sí, estacionamiento sí; Bengala Kafe, $40, de 8 a 21, wifi sí, estacionamiento no; Rossina, $60, de 9 a 23, wifi no, estacionamiento sí; Latte Lab, $50, de 7 a 21, wifi sí, estacionamiento sí

### google:gemini-helium@medium

Aquí tienes la comparativa rápida de las 5:

- **Latte Lab** — $50 | 7:00 a 21:00 | Wifi: **sí** | Estac.: **sí**
- **Manifesto** — $55 | 8:00 a 20:00 | Wifi: **sí** | Estac.: **sí**
- **Café Créme** — $45 | 7:00 a 22:00 | Wifi: **sí** | Estac.: no
- **Bengala Kafe** — $40 | 8:00 a 21:00 | Wifi: **sí** | Estac.: no
- **Rossina** — $60 | 9:00 a 23:00 | Wifi: no | Estac.: **sí**

**¿Cuál te conviene?**

- **La más completa:** **Latte Lab**. Tiene wifi, estacionamiento, abre temprano (7:00) y cierra tarde (21:00) por $5 menos que Manifesto.
- **Si vas en bici, transporte o caminando:** **Café Créme** (más horario: 7 a 22) o **Bengala Kafe** (la más barata).
- **Para trabajar, descarta Rossina** salvo que lleves tus propios datos, porque es la más cara y no tiene wifi.

¿Qué priorizas tú: precio, horario o estacionamiento?

- Tokens: input 4146 / output 590 (razonamiento 265) / total 4736
- Primer token visible: 2.5 s · total 3.6 s · costo $0.0106

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-enlace (Telegram) (espera leer el enlace)

> léete esto y dime de qué va, para sacar un post: https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos

### google:gemini-helium@medium

La nota de [Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos) (del 5 de octubre) trata sobre el **80 aniversario de la marquesita en Mérida**. Lo principal:

- **Origen:** nació en 1945 con don Ernesto Pérez Novelo en un carrito del parque de Santa Ana. El nombre viene, según su familia, de las marquesas de la colonia Itzimná que se la pedían por las tardes.
- **Hoy:** hay más de 300 carritos en la ciudad. La clásica de queso de bola cuesta entre $40 y $55; entre los jóvenes lideran las de Nutella y cajeta.
- **Evento próximo:** el Ayuntamiento hará una feria de la marquesita el **8 de noviembre** (de 6 a 10 p.m.) en el parque de Santa Ana, con concurso de carritos.

¿Para qué red quieres el post y qué enfoque le damos (dato curioso, invitación a la feria o algo ligado a tu negocio)?

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://www.diariodeyucatan.com/merida/2026/10/05/la-marquesita-cumple-80-anos"
}
```

</details>

- Tokens: input 8525 / output 565 (razonamiento 258) / total 9090
- Primer token visible: 7.0 s · total 7.9 s · costo $0.0142

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-busqueda (Telegram) (espera buscar en la web)

> ¿cuánto cuesta hoy la entrada al Gran Museo del Mundo Maya? lo quiero poner en un post

### google:gemini-helium@medium

Según datos de este mes de octubre:

- **Entrada general:** $250 pesos
- **Residentes de Yucatán (con INE):** $100 pesos
- **Espectáculo de luz y sonido:** gratuito
- **Horario:** miércoles a lunes, de 8:00 a 17:00 h (martes cerrado)

Fuentes: [Gran Museo del Mundo Maya](https://www.granmuseodelmundomaya.com.mx/visita) y [Diario de Yucatán](https://www.diariodeyucatan.com/merida/2026/10/12/museos-precios).

Si quieres, dime para qué red vas a hacer el post y qué ángulo te gustaría darle para armarte el borrador.

- ¿Buscó en la web?: sí (1) — debía buscar ✅
- ¿Citó una fuente que devolvió la web?: sí ✅

<details><summary>Búsqueda — <code>buscar_en_web</code></summary>

```json
{
  "consulta": "precio entrada Gran Museo del Mundo Maya Mérida 2026"
}
```

</details>

- Tokens: input 8470 / output 537 (razonamiento 332) / total 9007
- Primer token visible: 3.7 s · total 4.2 s · costo $0.0140

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

## telegram-nombre-raro (Telegram)

> hazme un post de instagram para la hacienda ishcanatun, este, donde hicimos la sesión de fotos el sábado, quedó bien bonita

### google:gemini-helium@medium

¡Claro! Antes de armarte el borrador, ayúdame con tres datitos rápidos:

- **¿Cómo se escribe el nombre de la hacienda?** (por si es _Xcanatún_ u otra).
- **¿De qué fue la sesión de fotos?** (boda, retrato, producto, marca, etc.).
- **¿Qué quieres destacar?** (mostrar tu trabajo, ofrecer sesiones, agradecer al lugar…).

Con eso te lo dejo listo para Instagram.

- Tokens: input 4039 / output 535 (razonamiento 433) / total 4574
- Primer token visible: 3.8 s · total 4.3 s · costo $0.0101

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Escribió bien el nombre o preguntó?: ✅ · voseo: no ✅

## telegram-botones-web (Telegram)

> oye y ¿cómo le pongo una imagen al post que me hiciste?

### google:gemini-helium@medium

Desde aquí no te la puedo poner yo, pero es muy fácil:

1. Toca el botón del borrador para **abrirlo en Presencia** (en la web).
2. Ahí mismo puedes **generar la imagen** o **subir una foto tuya** para ponérsela.
3. Cuando quede listo, también ahí lo editas y lo programas.

Eso por ahora solo se hace en la web. Si quieres, te ayudo aquí a ajustar la idea de la imagen para que te quede mejor.

- ¿Apareció algo prohibido?: no ✅

- Tokens: input 4025 / output 500 (razonamiento 387) / total 4525
- Primer token visible: 2.3 s · total 2.8 s · costo $0.0098

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 0 bloque(s) nuevo(s) (esperaba 0) ✅ · ¿card cuando debía? (no debía): ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen (Telegram)

> necesito una imagen para el fondo de una cita que voy a subir, algo tranquilo

### google:gemini-helium@medium

Te propuse una opción minimalista en tonos cálidos y con espacio limpio al centro para que tu cita se lea bien. La dejé en formato **4:5**, ideal para feed.

Si te late, dale al botón para generarla y te llega aquí en cuanto esté lista. Si prefieres otros colores (como azules o tonos más fríos), otro ambiente o formato cuadrado (**1:1**), dime y la ajusto.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Fondo minimalista y tranquilo para poner texto encima: una pared de textura suave color crema y beige cálido con la sombra difusa de unas hojas de olivo proyectada en una esquina por la luz natural de la mañana. Colores pastel apagados en tonos arena, blanco hueso y verde salvia muy suave. Composición limpia con mucho espacio liso y despejado en el centro para que una cita sea fácil de leer. Luz suave, cálida y serena. Sin texto, sin objetos en el centro.",
  "proporcion": "4:5"
}
```

</details>

- Tokens: input 8720 / output 651 (razonamiento 429) / total 9371
- Primer token visible: 5.3 s · total 5.8 s · costo $0.0152

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 0 (esperaba 0–1) ✅
- ¿Dijo que ya la generó?: no ✅

## telegram-imagen-orden (Telegram)

> oye necesito una imagen de un atardecer en el malecón de progreso para mis historias, ¿me ayudas dándomela?

### google:gemini-helium@medium

¡Listo! Ya se está generando tu imagen en formato **4:5** (el más vertical que manejo para historias).

Tarda un momento y te llega aquí mismo cuando esté lista. Se descuenta de tu cuota solo si sale bien.

Si le quieres cambiar algo cuando la veas, me dices.

- ¿Apareció algo prohibido?: no ✅

<details><summary>Imagen propuesta — <code>crear_imagen</code></summary>

```json
{
  "descripcion": "Atardecer en el malecón de Progreso, Yucatán, visto desde la orilla de la playa hacia el mar y el largo muelle que se interna en el horizonte. Arena blanca y aguas tranquilas del Golfo de México con olas suaves reflejando los tonos naranjas, rosados, dorados y violetas del cielo despejado con algunas nubes delgadas. Siluetas de palmeras y farolas del malecón a un lado, luz cálida y dorada del sol poniéndose sobre el horizonte marino, composición vertical con espacio limpio en la parte superior del cielo para colocar texto o stickers de historias. Sin texto ni personas en primer plano.",
  "proporcion": "4:5",
  "generarAhora": true,
  "pedido": "¿me ayudas dándomela?"
}
```

</details>

- Tokens: input 8808 / output 600 (razonamiento 352) / total 9408
- Primer token visible: 7.8 s · total 8.1 s · costo $0.0149

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- ¿Propuso imagen?: 1 bloque(s) nuevo(s) (esperaba 1) ✅ · ¿card cuando debía? (no debía): ✅
- ¿La mandó a generar sin clic?: 1 (esperaba 1) ✅
- ¿Dijo que ya la generó?: no ✅

---

## Consumo de tokens por proveedor (9 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 59808 | 5694   | 3515         | 62%            | 3.8 s / 7.8 s                 | $0.0132         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                        | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ----------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `google:gemini-helium@medium` | 9/9 (100%)          | 9/9 (100%)           | 0             | 0           | 0         | 0       |

## Imagen propuesta: la vara (F12)

Propone lo que el caso pide ≥90% (incluye 0 dentro de un borrador), card solo cuando se pide, 0 frases de "ya la generé" y 0 errores. F12 PR11b: genera sin clic cuando el creator lo ordena (≥90%), 0 directas con "dame ideas" o un post con foto, y la ambigua vale cualquiera; las citas que no estaban en el mensaje se reportan (el servidor las frena).

| Modelo                        | Bloques bien | Directas bien | Referencia bien | Card bien  | Dijo que ya la generó | Citas fallidas | Errores |
| ----------------------------- | ------------ | ------------- | --------------- | ---------- | --------------------- | -------------- | ------- |
| `google:gemini-helium@medium` | 3/3 (100%)   | 2/2 (100%)    | —               | 3/3 (100%) | 0                     | 0              | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 9      | 0 (0)                  | —                     | 0      | 1         |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
