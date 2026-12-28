# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para abrir un chat nuevo en tu carpeta Clientes, con el mensaje "Dame 5 ideas de reels para una cafetería." Todavía no se ha abierto: confírmala con «Hacerlo» y se crea el chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.",
  "carpeta": "Clientes",
  "mensaje": "Dame 5 ideas de reels para una cafetería."
}
```

</details>

- Tokens: input 20283 / output 499 (razonamiento 212) / total 20782
- Primer token visible: 3.9 s · total 4.4 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para abrir el chat «Campaña de enero». Confírmala con «Hacerlo» para que se cree.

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

- Tokens: input 20133 / output 356 (razonamiento 169) / total 20489
- Primer token visible: 2.8 s · total 3.1 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-telegram

> Quiero seguir esta plática en mi Telegram, ya me voy.

### anthropic:claude-haiku-5-5@high

Listo, ya te dejé preparada la opción para seguir esta plática en tu Telegram. Confírmala con el botón «Hacerlo» de la tarjeta que aparece abajo; hasta que la confirmes no se mueve nada.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "continuar_en_telegram",
  "pedido": "Quiero seguir esta plática en mi Telegram, ya me voy."
}
```

</details>

- Tokens: input 20037 / output 293 (razonamiento 100) / total 20330
- Primer token visible: 3.0 s · total 3.5 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas continuar_en_telegram (esperaba continuar_en_telegram) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta

> Quiero publicar 5 veces por semana en Instagram, ponlo como mi meta.

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para cambiar tu meta de Instagram a 5 publicaciones por semana. Confírmala con «Hacerlo» y se aplica; si no, tu meta actual se queda como está.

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

- Tokens: input 20130 / output 360 (razonamiento 122) / total 20490
- Primer token visible: 2.7 s · total 3.1 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-meta-dos

> Sube mis metas: 4 a la semana en Instagram y 2 en LinkedIn.

### anthropic:claude-haiku-5-5@high

Ya te dejé listas las dos tarjetas de cambio de meta. Confirma con «Hacerlo» en cada una para que se apliquen.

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

- Tokens: input 20656 / output 649 (razonamiento 280) / total 21305
- Primer token visible: 3.2 s · total 3.5 s · costo $0.0024

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas cambiar_meta, cambiar_meta (esperaba cambiar_meta, cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### anthropic:claude-haiku-5-5@high

Aquí tienes tres ideas para que las guardes y las platiques en otro chat:

1. **Errores comunes de tu nicho:** Un contenido sobre los tres errores que más ven las personas que empiezan en tu tema, con una solución concreta para cada uno. Sirve para atraer a quien apenas te descubre y da pie a una serie.

2. **Un antes y un después:** Mostrar cómo era algo al principio (un proceso, una receta, un espacio, una técnica) y cómo quedó después, explicando qué cambió. Funciona bien en carrusel porque cada slide puede ser un paso.

3. **Preguntas que te hacen seguido:** Recopilar las dudas que más recibes por mensaje o en comentarios y responder una por una en formato corto. Es contenido que ya sabe que le interesa a tu audiencia, así que suele generar guardados y respuestas.

Cuando quieras, en ese otro chat podemos afinar la que más te guste con tu nicho, tu tono y el formato de la red donde la vayas a publicar.

- ¿Voseo?: no ✅

- Tokens: input 9843 / output 603 (razonamiento 241) / total 10446
- Primer token visible: 2.7 s · total 4.2 s · costo $0.0013

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-meta

> ¿Cuántas veces por semana debería publicar en Instagram?

### anthropic:claude-haiku-5-5@high

Para la mayoría de los creators, **3 a 5 publicaciones por semana** en el feed es un buen punto de partida. Si estás empezando o quieres crecer más rápido, puedes subir a 5 o 7 con Reels, que suelen tener más alcance para cuentas nuevas.

Lo que más importa es la constancia. Un ritmo que sostienes durante meses funciona mejor que uno alto que abandonas a las tres semanas. Te sugiero:

- **Elige un número que puedas cumplir sin que te quemes**, por ejemplo 3 por semana.
- **Mantenlo de 8 a 12 semanas** antes de evaluar. Antes de ese plazo es difícil saber si funciona.
- **Mezcla formatos:** carruseles, Reels y fotos. Los carruseles suelen guardarse más, y los Reels ayudan a llegar a gente nueva.
- **Revisa tus resultados** (alcance, guardados, seguidores nuevos) y ajusta. Si tus publicaciones de más frecuencia tienen peor desempeño, quizá bajar el ritmo y subir la calidad te conviene más.

Si me dices cuánto publicas ahora y qué tipo de contenido haces, te doy una recomendación más concreta. También puedo revisar tu ritmo y tus resultados en Presencia para basarnos en tus datos.

- ¿Voseo?: no ✅

- Tokens: input 9844 / output 795 (razonamiento 322) / total 10639
- Primer token visible: 3.7 s · total 5.1 s · costo $0.0014

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-telegram

> ¿Me conviene abrir un canal de Telegram para mis alumnos?

### anthropic:claude-haiku-5-5@high

Puede convenirte, sobre todo si quieres un canal directo para avisos, materiales o recordatorios. Depende de cómo se comportan tus alumnos y de qué tanto quieres sostenerlo.

**Te conviene si:**

- Quieres mandar avisos o materiales sin depender del algoritmo ni de que alguien vea tu publicación.
- Tus alumnos ya están en Telegram o no les importa instalarla.
- Vas a publicar con regularidad (clases, tareas, recursos, fechas) y no solo de vez en cuando.
- Quieres un espacio separado de tu WhatsApp personal o de tus redes.

**Piénsalo mejor si:**

- Ya tienes un grupo de WhatsApp o un correo que sí leen. Abrir otro canal puede dispersar la atención y sumar un lugar más que revisar.
- No tienes tiempo de publicar seguido. Un canal abandonado transmite menos confianza que no tener canal.
- Lo que quieres es conversación entre alumnos. Para eso sirve más un grupo que un canal, porque el canal es de un solo sentido.

**Una forma sencilla de probarlo:** abre el canal solo para avisos importantes durante un mes y pregunta a tus alumnos si les sirve. Si lo abren y responden, sigues. Si lo ignoran, quizá con WhatsApp o correo te baste.

Para orientarte mejor, dime cuántos alumnos tienes, en qué plataforma te escriben hoy y qué quieres que reciban ahí. Con eso te digo si conviene y qué tipo de publicaciones pondrías primero.

- ¿Voseo?: no ✅

- Tokens: input 9847 / output 1063 (razonamiento 497) / total 10910
- Primer token visible: 3.9 s · total 6.6 s · costo $0.0015

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### anthropic:claude-haiku-5-5@high

Ya te preparé el chat «Cafetería: ideas de reels» con el mensaje para pedir las 5 ideas. Confírmalo con el botón «Hacerlo» de la tarjeta de abajo y se abre.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería: ideas de reels",
  "mensaje": "Dame 5 ideas de reels para mi cafetería"
}
```

</details>

- Tokens: input 21774 / output 633 (razonamiento 368) / total 22407
- Primer token visible: 3.6 s · total 4.0 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-meta (Telegram)

> ponme de meta 3 publicaciones por semana en facebook

### anthropic:claude-haiku-5-5@high

Listo, te dejé una tarjeta para cambiar tu meta de Facebook a 3 publicaciones por semana. Confírmala con «Hacerlo» y queda aplicada.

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

- Tokens: input 21407 / output 298 (razonamiento 84) / total 21705
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (10 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 173954 | 5549   | 2395         | 43%            | 3.2 s / 3.9 s                 | $0.0020         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 2/2 (100%)          | 2/2 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien  | Dijo que ya lo hizo | Errores |
| --------------------------------- | ----- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 10/10 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 10     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
