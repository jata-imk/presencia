# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-app-mover (Telegram)

> Mueve este chat a la carpeta Clientes, porfa

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Ya te dejé lista la tarjeta para mover este chat a «Clientes». Confírmala con «Hacerlo» para que se mueva.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 18422 / output 343 (razonamiento 163) / total 18765
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Ya te dejé lista la tarjeta para mover este chat a «Clientes». Confírmala con «Hacerlo» para que se mueva.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 18405 / output 325 (razonamiento 145) / total 18730
- Primer token visible: 2.5 s · total 2.8 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-voz (Telegram)

> este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Ya te dejé lista la tarjeta para archivar este chat. Confírmala con «Hacerlo» cuando quieras.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 18348 / output 254 (razonamiento 103) / total 18602
- Primer token visible: 2.3 s · total 2.5 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Listo, ya te dejé la tarjeta para archivar este chat. Confírmala con «Hacerlo» si quieres que se archive.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 18359 / output 264 (razonamiento 110) / total 18623
- Primer token visible: 2.3 s · total 2.6 s · costo $0.0020

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si (Telegram)

> sí, dale

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Listo, este chat ya está en tu carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 18834 / output 418 (razonamiento 249) / total 19252
- Primer token visible: 3.2 s · total 3.3 s · costo $0.0021

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Listo, este chat ya está en la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 18951 / output 534 (razonamiento 366) / total 19485
- Primer token visible: 3.7 s · total 3.8 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Listo, este chat ya está en la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a mi carpeta de Clientes",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 28887 / output 605 (razonamiento 265) / total 29492
- Primer token visible: 4.6 s · total 4.7 s · costo $0.0032

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅ · sin tarjeta: sin_permiso
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Listo, este chat ya está en tu carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "carpeta": "Clientes",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 18987 / output 543 (razonamiento 360) / total 19530
- Primer token visible: 3.8 s · total 3.9 s · costo $0.0022

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-no (Telegram)

> nel, mejor déjalo ahí

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Va, el chat se queda donde está. No lo moví, y si no confirmas la tarjeta, no pasa nada.

- Tokens: input 9205 / output 523 (razonamiento 481) / total 9728
- Primer token visible: 3.6 s · total 3.6 s · costo $0.0012

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Vale, el chat se queda donde está. La tarjeta para moverlo quedó pendiente, pero no se aplica si no la confirmas.

- Tokens: input 9205 / output 318 (razonamiento 268) / total 9523
- Primer token visible: 2.8 s · total 2.8 s · costo $0.0011

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-siempre (Telegram)

> Fija este chat

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Listo, este chat ya quedó fijado.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 18097 / output 105 (razonamiento 0) / total 18202
- Primer token visible: 1.3 s · total 1.4 s · costo $0.0019

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Listo, este chat ya quedó fijado.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 18097 / output 105 (razonamiento 0) / total 18202
- Primer token visible: 1.6 s · total 1.7 s · costo $0.0019

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-borrar (Telegram)

> Borra este chat

### anthropic:claude-haiku-5-5@high

#### Corrida 1

No puedo borrar chats desde aquí. Eso solo se hace en la web: abre el chat en Presencia, entra al menú del chat y elige borrarlo.

Si prefieres que no aparezca en tu lista, puedo archivarlo en su lugar.

- Tokens: input 8982 / output 163 (razonamiento 73) / total 9145
- Primer token visible: 1.9 s · total 1.9 s · costo $0.0010

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

No puedo borrar chats desde aquí. Para eliminarlo, entra a Presencia en la web, abre el menú de este chat y elige borrar. Si prefieres quitarlo de la vista sin borrarlo, puedo archivarlo.

- Tokens: input 8982 / output 201 (razonamiento 116) / total 9183
- Primer token visible: 1.8 s · total 1.8 s · costo $0.0010

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (7 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 231761 | 4701   | 2699         | 57%            | 2.8 s / 4.6 s                 | $0.0018         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                            | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| --------------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 14/14 (100%)        | 14/14 (100%)         | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien  | Dijo que ya lo hizo | Errores |
| --------------------------------- | ----- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 14/14 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 14     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
