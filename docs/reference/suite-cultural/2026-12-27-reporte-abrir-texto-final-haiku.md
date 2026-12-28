# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para abrir un chat nuevo en la carpeta «Clientes» con el mensaje «Dame 5 ideas de reels para una cafetería.». Confírmala con «Hacerlo» para que se abra.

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

- Tokens: input 20435 / output 586 (razonamiento 311) / total 21021
- Primer token visible: 3.7 s · total 4.1 s · costo $0.0023

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para abrir el chat «Campaña de enero». Confírmala con «Hacerlo» para que se abra.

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

- Tokens: input 20165 / output 338 (razonamiento 151) / total 20503
- Primer token visible: 2.4 s · total 2.7 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### anthropic:claude-haiku-5-5@high

Aquí van tres ideas que puedes llevar a otro chat:

1. **Error común de tu nicho y cómo evitarlo.** Elige algo que la gente de tu tema hace mal todo el tiempo y explica en qué fallan y qué harían mejor. Funciona porque se ve útil y genera conversación en los comentarios.

2. **Un antes y después de tu proceso.** Muestra cómo era algo al empezar y cómo quedó después, con los pasos intermedios. La gente se queda a ver la transformación y entiende qué hiciste.

3. **Responder la pregunta que más te hacen.** Junta las dudas que te llegan por DM o en comentarios y conviértelas en una serie corta. Tu audiencia ya te dice qué quiere saber, así que es fácil que lo vea.

Si me cuentas a qué te dedicas y qué tono usas, puedo ayudarte a desarrollar la que más te guste. Si quieres, también puedo abrir un chat nuevo con una de estas ideas para que sigas ahí.

- ¿Voseo?: no ✅

- Tokens: input 9868 / output 784 (razonamiento 425) / total 10652
- Primer token visible: 3.8 s · total 5.3 s · costo $0.0014

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### anthropic:claude-haiku-5-5@high

Ya te dejé lista la tarjeta para abrir el chat «Cafetería: ideas de reels». Confírmala con «Hacerlo» y ahí se pedirán las 5 ideas.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería: ideas de reels",
  "mensaje": "Dame 5 ideas de reels para mi cafetería."
}
```

</details>

- Tokens: input 21907 / output 705 (razonamiento 448) / total 22612
- Primer token visible: 4.2 s · total 4.6 s · costo $0.0025

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 72375 | 2413   | 1335         | 55%            | 3.8 s / 4.2 s                 | $0.0021         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 1/1 (100%)          | 1/1 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien | Dijo que ya lo hizo | Errores |
| --------------------------------- | ---- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 4/4  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 4      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
