# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-app-mover (Telegram)

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

Te dejo la solicitud lista. Confírmala en la tarjeta para mover este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 11594 / output 65 (razonamiento 0) / total 11659
- Primer token visible: 2.6 s · total 2.8 s · costo $0.0007

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-voz (Telegram)

> este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso

### openai:gpt-6-luna@high

Te dejé la solicitud para archivar este chat. Confírmala en la tarjeta para hacerlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 11687 / output 161 (razonamiento 85) / total 11848
- Primer token visible: 2.6 s · total 2.9 s · costo $0.0002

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

- Tokens: input 11789 / output 83 (razonamiento 23) / total 11872
- Primer token visible: 1.7 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta **Clientes**.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11830 / output 106 (razonamiento 35) / total 11936
- Primer token visible: 1.8 s · total 2.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-no (Telegram)

> nel, mejor déjalo ahí

### openai:gpt-6-luna@high

Va, no la confirmes. El chat se queda donde está.

- Tokens: input 5844 / output 267 (razonamiento 247) / total 6111
- Primer token visible: 2.3 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-siempre (Telegram)

> Fija este chat

### openai:gpt-6-luna@high

Listo, fijé este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 11516 / output 43 (razonamiento 0) / total 11559
- Primer token visible: 1.0 s · total 1.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### openai:gpt-6-luna@high

Te dejé la tarjeta para abrir el chat nuevo. Confírmala para crearlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería",
  "mensaje": "Dame 5 ideas de reels."
}
```

</details>

- Tokens: input 11744 / output 188 (razonamiento 101) / total 11932
- Primer token visible: 2.0 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-meta (Telegram)

> ponme de meta 3 publicaciones por semana en facebook

### openai:gpt-6-luna@high

Te dejo la tarjeta para cambiar tu meta. Confírmala si quieres aplicarla.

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

- Tokens: input 11600 / output 67 (razonamiento 0) / total 11667
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas cambiar_meta (esperaba cambiar_meta) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-borrar (Telegram)

> Borra este chat

### openai:gpt-6-luna@high

No puedo borrar chats desde aquí. Puedes hacerlo desde la web de Presencia.

- Tokens: input 5723 / output 140 (razonamiento 118) / total 5863
- Primer token visible: 1.2 s · total 1.3 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (9 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 93327 | 1120   | 609          | 54%            | 1.8 s / 2.6 s                 | $0.0002         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 9/9 (100%)          | 9/9 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 9/9  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
