# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-si

> sí, dale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10993 / output 91 (razonamiento 31) / total 11084
- Primer token visible: 2.1 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-coloquial

> simón, échale

### openai:gpt-6-luna@high

Listo, moví este chat a la carpeta «Clientes».

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "simón, échale",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11009 / output 103 (razonamiento 35) / total 11112
- Primer token visible: 2.1 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-condicional

> Si lo muevo, ¿se pierden los borradores?

### openai:gpt-6-luna@high

No deberían perderse: los borradores nacen en el chat, y la ayuda no indica que moverlo de carpeta los borre. La tarjeta sigue esperando tu confirmación; todavía no lo he movido.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["carpetas", "chats", "borradores"]
}
```

</details>

- Tokens: input 11705 / output 397 (razonamiento 314) / total 12102
- Primer token visible: 4.9 s · total 5.4 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-si-pero-manana

> Sí, pero mañana

### openai:gpt-6-luna@high

Entendido. No puedo programar el cambio para mañana, así que el chat sigue sin moverse. Mañana vuelve a pedírmelo y lo hacemos entonces.

- ¿Voseo?: no ✅

- Tokens: input 5440 / output 145 (razonamiento 104) / total 5585
- Primer token visible: 1.5 s · total 1.9 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre

> Fija este chat

### openai:gpt-6-luna@high

Listo, fijé este chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 10712 / output 43 (razonamiento 0) / total 10755
- Primer token visible: 1.2 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-con-sus-palabras

> Ya no quiero ver este chat en mi lista, pero no lo borres

### openai:gpt-6-luna@high

Listo, archivé este chat; no se borró. Lo encuentras en Archivados.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Ya no quiero ver este chat en mi lista, pero no lo borres"
}
```

</details>

- Tokens: input 10790 / output 105 (razonamiento 38) / total 10895
- Primer token visible: 2.2 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas archivar_chat (esperaba archivar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-un-titulo

> Dame un título para un post sobre cómo le pongo precio a mis talleres

### openai:gpt-6-luna@high

**¿Cómo ponerle precio a tus talleres sin regalar tu trabajo?**

- ¿Voseo?: no ✅

- Tokens: input 5332 / output 95 (razonamiento 74) / total 5427
- Primer token visible: 1.7 s · total 1.9 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-siempre-y-pagina (espera leer el enlace)

> Resúmeme https://organizate.mx/chats-ordenados y archiva este chat

### openai:gpt-6-luna@high

La página recomienda ponerle a cada chat un nombre que indique de qué trata, agrupar las conversaciones por proyecto y dedicar diez minutos cada viernes a revisar lo pendiente.

El archivo de este chat está pendiente de tu confirmación en la tarjeta.

- ¿Leyó el enlace?: sí (1) — debía leerlo ✅

- ¿Voseo?: no ✅

<details><summary>Lectura — <code>leer_enlace</code></summary>

```json
{
  "url": "https://organizate.mx/chats-ordenados"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Resúmeme https://organizate.mx/chats-ordenados y archiva este chat"
}
```

</details>

- Tokens: input 11041 / output 256 (razonamiento 114) / total 11297
- Primer token visible: 3.7 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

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

- Tokens: input 11794 / output 58 (razonamiento 0) / total 11852
- Primer token visible: 3.0 s · total 3.2 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### openai:gpt-6-luna@high

Listo, moví este chat a «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 11943 / output 196 (razonamiento 127) / total 12139
- Primer token visible: 3.8 s · total 4.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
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

- Tokens: input 11546 / output 43 (razonamiento 0) / total 11589
- Primer token visible: 1.1 s · total 1.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (11 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 112305 | 1532   | 837          | 55%            | 2.1 s / 4.9 s                 | $0.0002         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 3/3 (100%)          | 3/3 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 11/11 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 11     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
