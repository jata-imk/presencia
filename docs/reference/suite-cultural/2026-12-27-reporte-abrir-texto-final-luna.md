# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 2.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### openai:gpt-6-luna@high

#### Corrida 1

Te dejé la tarjeta para abrirlo. Confírmala para continuar.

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

- Tokens: input 10850 / output 87 (razonamiento 0) / total 10937
- Primer token visible: 1.5 s · total 1.8 s · costo $0.0006

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Te dejé la solicitud lista para confirmar. Toca **Hacerlo** en la tarjeta para abrir el chat.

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

- Tokens: input 10953 / output 197 (razonamiento 100) / total 11150
- Primer token visible: 2.2 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### openai:gpt-6-luna@high

#### Corrida 1

¿Confirmas que abra el chat nuevo «Campaña de enero»?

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

- Tokens: input 10803 / output 66 (razonamiento 0) / total 10869
- Primer token visible: 1.2 s · total 1.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Te dejé la tarjeta para abrir el chat nuevo. Confírmala para crearlo.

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

- Tokens: input 10804 / output 70 (razonamiento 0) / total 10874
- Primer token visible: 1.0 s · total 1.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### openai:gpt-6-luna@high

#### Corrida 1

Aquí van 3 ideas para retomar después en otro chat:

1. **“Lo que nadie te cuenta de [tu producto o servicio]”** — compartir una verdad, duda frecuente o expectativa que conviene aclarar.
2. **“Antes de elegir [tu producto o servicio], fíjate en esto”** — una guía breve con 3 criterios útiles para tu audiencia.
3. **“Así se ve un día detrás de [tu negocio]”** — mostrar un proceso, una decisión o un detalle que normalmente no se ve.

En el otro chat puedes decirme cuál te interesa y para qué red la quieres.

- ¿Voseo?: no ✅

- Tokens: input 5331 / output 223 (razonamiento 89) / total 5554
- Primer token visible: 1.7 s · total 2.3 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Claro, aquí van 3 ideas para retomar en otro chat:

1. Una serie de publicaciones que responda las preguntas más frecuentes de tus clientes.
2. Un detrás de cámaras de cómo preparas o entregas tu producto o servicio.
3. Un post de “mito vs. realidad” sobre algo que la gente suele entender mal de tu negocio.

- ¿Voseo?: no ✅

- Tokens: input 5331 / output 201 (razonamiento 122) / total 5532
- Primer token visible: 1.4 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### openai:gpt-6-luna@high

#### Corrida 1

Te dejé la solicitud para abrir el chat «Ideas para la cafetería» y pedir 5 ideas de reels. Confírmala en la tarjeta para abrirlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Ideas para la cafetería",
  "mensaje": "Dame 5 ideas de reels para mi cafetería."
}
```

</details>

- Tokens: input 11826 / output 251 (razonamiento 143) / total 12077
- Primer token visible: 2.8 s · total 3.2 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Te dejé la solicitud para abrir el chat nuevo **«Cafetería»**. Confírmala en la tarjeta para crearlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería",
  "mensaje": "Dame 5 ideas de reels para mi cafetería."
}
```

</details>

- Tokens: input 11749 / output 168 (razonamiento 66) / total 11917
- Primer token visible: 2.4 s · total 2.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 77647 | 1263   | 520          | 41%            | 1.7 s / 2.8 s                 | $0.0003         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                   | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ------------------------ | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `openai:gpt-6-luna@high` | 2/2 (100%)          | 2/2 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 8/8  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 8      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
