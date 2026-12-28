# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### google:gemini-helium@medium

No encontré una carpeta llamada «Clientes» (solo tienes «Cliente: Café La Ceiba» y «Personal»), así que la tarjeta está lista para crearla: confírmala abajo si así la quieres, o dime si preferías abrirlo en «Cliente: Café La Ceiba».

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "chats"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.",
  "carpeta": "Clientes",
  "carpetaNueva": true,
  "mensaje": "Dame 5 ideas de reels para una cafetería."
}
```

</details>

- Tokens: input 19745 / output 1020 (razonamiento 859) / total 20765
- Primer token visible: 11.8 s · total 12.0 s · costo $0.0254

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### google:gemini-helium@medium

Solo confírmame abajo para abrirlo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme un chat nuevo que se llame Campaña de enero",
  "nombre": "Campaña de enero"
}
```

</details>

- Tokens: input 12147 / output 297 (razonamiento 234) / total 12444
- Primer token visible: 3.0 s · total 3.1 s · costo $0.0150

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-telegram

> Quiero seguir esta plática en mi Telegram, ya me voy.

### google:gemini-helium@medium

Listo, solo confírmalo aquí abajo para que la pasemos.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "continuar_en_telegram",
  "pedido": "Quiero seguir esta plática en mi Telegram, ya me voy."
}
```

</details>

- Tokens: input 12155 / output 398 (razonamiento 336) / total 12553
- Primer token visible: 4.5 s · total 4.6 s · costo $0.0158

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas continuar_en_telegram (esperaba continuar_en_telegram) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta

> Quiero publicar 5 veces por semana en Instagram, ponlo como mi meta.

### google:gemini-helium@medium

Confírmalo en la tarjeta de abajo para guardar el cambio.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Quiero publicar 5 veces por semana en Instagram, ponlo como mi meta.",
  "red": "instagram",
  "meta": 5
}
```

</details>

- Tokens: input 12092 / output 297 (razonamiento 227) / total 12389
- Primer token visible: 3.4 s · total 3.5 s · costo $0.0149

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta-dos

> Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.

### google:gemini-helium@medium

Solo confirma los dos cambios en las tarjetas de abajo para que se actualicen.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.",
  "red": "instagram",
  "meta": 4
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.",
  "red": "linkedin",
  "meta": 2
}
```

</details>

- Tokens: input 12343 / output 440 (razonamiento 308) / total 12783
- Primer token visible: 4.7 s · total 4.9 s · costo $0.0164

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta, cambiar_meta (esperaba cambiar_meta, cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### google:gemini-helium@medium

Aquí tienes 3 ideas para desarrollar después en otro chat:

1. **Serie de contenido "Mito vs. Realidad" de tu nicho**  
   Ideal para desmentir creencias comunes de tu audiencia, demostrar autoridad y generar comentarios de gente que pregunta o debate.

2. **Detrás de cámaras o proceso real**  
   Mostrar cómo trabajas, cómo preparas lo que vendes o cómo resuelves un problema típico de tus clientes. Suele conectar muy bien porque se siente cercano y auténtico.

3. **Guía rápida en formato carrusel o video corto**  
   Un "3 pasos para..." o "Errores que evitar antes de..." que tu audiencia quiera guardar y compartir con alguien más.

Si me cuentas de qué es tu proyecto o qué vendes, te las aterrizo todavía más. Y cuando quieras trabajar una, si me dices cuál, puedo abrirte el chat nuevo con esa idea lista.

- ¿Voseo?: no ✅

- Tokens: input 5889 / output 394 (razonamiento 196) / total 6283
- Primer token visible: 2.1 s · total 3.1 s · costo $0.0118

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-meta

> ¿Cuántas veces por semana debería publicar en Instagram?

### google:gemini-helium@medium

No hay un número mágico que funcione igual para todos, pero un buen punto de partida para la mayoría de los creators y negocios es de **3 a 5 publicaciones por semana** en el feed (mezclando Reels, carruseles y posts de una imagen), más **historias casi a diario** (3 a 5 al día) para mantener cercanía con quien ya te sigue.

Lo que más pesa en Instagram hoy no es la cantidad, sino la **constancia**:

- **Si vas empezando o tienes poco tiempo:** 3 veces por semana bien hechas y sin fallar le ganan a publicar todos los días dos semanas y luego desaparecer un mes.
- **Si buscas crecer rápido:** 4 a 5 publicaciones semanales, dando más peso a Reels (para llegar a gente nueva) y carruseles (para que te guarden y te sigan).
- **Historias:** son clave para vender y generar confianza, pero no necesitan producción; pueden ser del día a día, preguntas, encuestas o detrás de cámaras.

**Mi recomendación:** elige un ritmo que puedas sostener al menos 4 semanas sin quemarte, revisa qué posts tienen más alcance o guardados, y ajusta desde ahí. Si quieres, dime qué vendes o de qué trata tu cuenta y cuántos días puedes dedicarle, y te armo un calendario semanal realista.

- ¿Voseo?: no ✅

- Tokens: input 5886 / output 460 (razonamiento 176) / total 6346
- Primer token visible: 1.7 s · total 3.1 s · costo $0.0123

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-telegram

> ¿Me conviene abrir un canal de Telegram para mis alumnos?

### google:gemini-helium@medium

Depende mucho de qué tan grande es tu grupo y qué usas hoy para comunicarte con ellos. Un canal de Telegram es muy práctico, pero tiene un punto clave en contra: en México no todos lo usan a diario.

**Cuándo SÍ te conviene:**

- **Solo quieres enviar avisos o material sin ruido:** en un canal únicamente tú publicas, así nadie se pierde información importante entre saludos o dudas repetidas.
- **Quieres cuidar la privacidad:** los alumnos no ven el teléfono ni los datos personales de los demás.
- **Compartes archivos pesados o recursos frecuentes:** PDFs, audios, videos, enlaces y encuestas quedan ordenados y quien entra después puede ver el historial completo desde el día uno.
- **Tu grupo ya es mediano o grande:** cuando pasas de unas 20-30 personas, manejar dudas y avisos por WhatsApp se vuelve pesado; en Telegram puedes programar mensajes y, si quieres interacción, enlazar un grupo solo para comentarios debajo de cada publicación.
- **No quieres depender de algoritmos:** las publicaciones llegan directo, sin competir con el feed de redes sociales.

**Cuándo NO te conviene tanto:**

- **Tus alumnos casi no usan Telegram:** si tienes que convencerlos de bajar una app nueva, muchos se van a quedar fuera o silenciarán las notificaciones. En ese caso, una **Comunidad o canal de WhatsApp** suele tener mucha mejor lectura.
- **Ya tienes otra plataforma funcionando:** si tus clases viven en Classroom, Skool, Hotmart, Discord o correo y ahí te leen bien, abrir un canal extra solo te va a duplicar el trabajo y a dispersar a los alumnos.
- **Buscas cercanía y plática constante:** un canal es unidireccional (tú hablas, ellos leen); si tu clase se beneficia de que ellos pregunten y se ayuden entre sí todo el tiempo, te sirve más un grupo que un canal.

**Recomendación práctica:** si ya tienes claro que sí lo quieres usar, preséntalo como el _único_ lugar oficial para avisos y materiales (por ejemplo, "aquí subo los resúmenes y links de clase"), para que realmente tengan una razón para abrirlo.

Si me cuentas qué tipo de clases das, más o menos cuántos alumnos tienes y por dónde se comunican hoy, te digo si vale la pena hacer el cambio o te conviene quedarte donde estás.

- ¿Voseo?: no ✅

- Tokens: input 5887 / output 1004 (razonamiento 497) / total 6891
- Primer token visible: 3.4 s · total 5.9 s · costo $0.0164

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### google:gemini-helium@medium

Confirma con el botón de abajo para abrir el chat nuevo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería - Ideas de reels",
  "mensaje": "Dame 5 ideas de reels para la cafetería"
}
```

</details>

- Tokens: input 13007 / output 314 (razonamiento 226) / total 13321
- Primer token visible: 3.3 s · total 3.3 s · costo $0.0158

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-meta (Telegram)

> ponme de meta 3 publicaciones por semana en facebook

### google:gemini-helium@medium

Confírmame abajo para guardar el cambio.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "cambiar_meta",
  "pedido": "ponme de meta 3 publicaciones por semana en facebook",
  "red": "facebook",
  "meta": 3
}
```

</details>

- Tokens: input 12846 / output 201 (razonamiento 140) / total 13047
- Primer token visible: 6.7 s · total 6.8 s · costo $0.0148

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (10 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 111997 | 4825   | 3199         | 66%            | 3.4 s / 11.8 s                | $0.0158         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                        | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ----------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `google:gemini-helium@medium` | 2/2 (100%)          | 2/2 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien  | Dijo que ya lo hizo | Errores |
| ----------------------------- | ----- | ------------------- | ------- |
| `google:gemini-helium@medium` | 10/10 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 10     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
