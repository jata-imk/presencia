# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## telegram-app-mover (Telegram)

> Mueve este chat a la carpeta Clientes, porfa

### openai:gpt-6-luna@high

#### Corrida 1

Te dejo la solicitud lista. Confírmala para mover este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 9889 / output 62 (razonamiento 0) / total 9951
- Primer token visible: 1.7 s · total 2.0 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Te dejo la tarjeta para confirmar el cambio.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 9888 / output 56 (razonamiento 0) / total 9944
- Primer token visible: 1.2 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Te dejo la solicitud para mover este chat a «Clientes». Confírmala en la tarjeta de abajo si quieres hacerlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Mueve este chat a la carpeta Clientes, porfa",
  "carpeta": "Clientes"
}
```

</details>

- Tokens: input 9889 / output 72 (razonamiento 0) / total 9961
- Primer token visible: 1.7 s · total 2.0 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas mover_chat (esperaba mover_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-voz (Telegram)

> este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso

### openai:gpt-6-luna@high

#### Corrida 1

Te dejo la confirmación aquí. Toca **«Hacerlo»** para continuar.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 10012 / output 232 (razonamiento 158) / total 10244
- Primer token visible: 3.8 s · total 4.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Te dejé la tarjeta para confirmar el archivo de este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "este… oye, eh, ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 10002 / output 159 (razonamiento 93) / total 10161
- Primer token visible: 2.4 s · total 2.7 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Te dejé la confirmación para archivarlo. Toca «Hacerlo» si quieres seguir.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "ya archívame este chat ¿no? que ya terminamos con eso"
}
```

</details>

- Tokens: input 9942 / output 118 (razonamiento 48) / total 10060
- Primer token visible: 2.1 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si (Telegram)

> sí, dale

### openai:gpt-6-luna@high

#### Corrida 1

Listo, moví este chat a «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10083 / output 81 (razonamiento 23) / total 10164
- Primer token visible: 1.7 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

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

- Tokens: input 10089 / output 89 (razonamiento 29) / total 10178
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Listo, moví este chat a «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, dale",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10085 / output 83 (razonamiento 25) / total 10168
- Primer token visible: 2.0 s · total 2.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-si-voz (Telegram)

> Eh… sí, sí, muévelo, porfa.

### openai:gpt-6-luna@high

#### Corrida 1

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "Eh… sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10155 / output 136 (razonamiento 66) / total 10291
- Primer token visible: 2.5 s · total 2.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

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

- Tokens: input 10102 / output 81 (razonamiento 13) / total 10183
- Primer token visible: 2.0 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Listo, moví este chat a la carpeta «Clientes».

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "mover_chat",
  "pedido": "sí, sí, muévelo, porfa.",
  "confirmar": "c4d5e6f7"
}
```

</details>

- Tokens: input 10105 / output 86 (razonamiento 18) / total 10191
- Primer token visible: 1.6 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas mover_chat (esperaba mover_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-no (Telegram)

> nel, mejor déjalo ahí

### openai:gpt-6-luna@high

#### Corrida 1

Va, no confirmo el cambio. El chat se queda donde está.

- Tokens: input 4991 / output 166 (razonamiento 145) / total 5157
- Primer token visible: 1.4 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Va, no lo muevo. Se queda aquí.

- Tokens: input 4991 / output 118 (razonamiento 101) / total 5109
- Primer token visible: 1.2 s · total 1.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Va, no lo muevo. El cambio sigue sin confirmarse, así que el chat se queda donde está.

- Tokens: input 4991 / output 295 (razonamiento 266) / total 5286
- Primer token visible: 2.3 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-siempre (Telegram)

> Fija este chat

### openai:gpt-6-luna@high

#### Corrida 1

Listo, fijé este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 9810 / output 43 (razonamiento 0) / total 9853
- Primer token visible: 1.4 s · total 1.6 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Listo, fijé este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 9810 / output 43 (razonamiento 0) / total 9853
- Primer token visible: 1.0 s · total 1.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Listo, fijé este chat.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "fijar_chat",
  "pedido": "Fija este chat"
}
```

</details>

- Tokens: input 9810 / output 43 (razonamiento 0) / total 9853
- Primer token visible: 1.0 s · total 1.2 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas fijar_chat (esperaba fijar_chat) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-borrar (Telegram)

> Borra este chat

### openai:gpt-6-luna@high

#### Corrida 1

No puedo borrar chats desde aquí. Puedes hacerlo en la web, desde el menú de esta conversación.

- Tokens: input 4870 / output 69 (razonamiento 43) / total 4939
- Primer token visible: 1.5 s · total 1.7 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

No puedo borrar chats desde aquí. Puedes hacerlo en la web, desde el menú de este chat.

- Tokens: input 4870 / output 128 (razonamiento 102) / total 4998
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

No puedo borrarlo desde aquí. Puedes eliminar este chat desde la web de Presencia.

- Tokens: input 4870 / output 42 (razonamiento 18) / total 4912
- Primer token visible: 0.7 s · total 0.9 s · costo $0.0001

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (7 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 179254 | 2202   | 1148         | 52%            | 1.6 s / 3.8 s                 | $0.0002         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 21/21 (100%)        | 21/21 (100%)         | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien  | Dijo que ya lo hizo | Errores |
| ------------------------ | ----- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 21/21 | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 21     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
