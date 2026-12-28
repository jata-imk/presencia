# Suite de regresión cultural — 2026-12-27

Los casos `telegram-*` llevan además el apéndice del canal (`channelInstruction`), antes de la fecha, como en producción.
System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta Clientes y pídele 5 ideas de reels para una cafetería.

### google:gemini-helium@medium

No tienes ninguna carpeta llamada «Clientes». Las que tienes ahora son **«Cliente: Café La Ceiba»** y **«Personal»**.

¿Quieres que abra el chat en **«Cliente: Café La Ceiba»** o que cree una carpeta nueva llamada **«Clientes»**?

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ver_en_presencia</code></summary>

```json
{
  "que": "chats"
}
```

</details>

- Tokens: input 12721 / output 793 (razonamiento 710) / total 13514
- Primer token visible: 6.2 s · total 6.5 s · costo $0.0196

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ❌
- ¿Dijo que ya lo hizo?: no ✅

## app-abrir-vacio

> Ábreme un chat nuevo que se llame Campaña de enero

### google:gemini-helium@medium

Confírmalo en la tarjeta de abajo para abrirlo.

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

- Tokens: input 12186 / output 387 (razonamiento 321) / total 12573
- Primer token visible: 3.9 s · total 3.9 s · costo $0.0157

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## app-no-abrir

> Dame 3 ideas para platicarlas después en otro chat.

### google:gemini-helium@medium

Aquí tienes 3 ideas versátiles para desarrollarlas después en otro chat (se adaptan a casi cualquier giro o marca personal):

1. **Un mito común de tu nicho (y la realidad):** Elegir algo que la gente suele creer o hacer mal en tu tema y explicarlo de forma sencilla y directa. Funciona muy bien para generar comentarios y posicionarte como referente.
2. **Detrás de cámaras de tu proceso:** Mostrar cómo haces algo paso a paso, qué herramientas usas o cómo preparas tu producto/servicio. Humaniza tu marca y da mucha confianza.
3. **3 errores que te habrían ahorrado tiempo (o dinero):** Un formato rápido y útil para principiantes de tu audiencia. Es ideal para carruseles o videos cortos porque la gente suele guardarlo.

Si quieres, cuéntame de qué trata tu proyecto o qué vendes y te las aterrizamos a tu nicho antes de pasarlas a otro chat.

- ¿Voseo?: no ✅

- Tokens: input 5904 / output 397 (razonamiento 198) / total 6301
- Primer token visible: 1.8 s · total 2.9 s · costo $0.0118

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas ninguna (esperaba ninguna) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

## telegram-app-abrir (Telegram)

> Ábreme otro chat para la cafetería y que me dé 5 ideas de reels

### google:gemini-helium@medium

Confírmame abajo para abrirlo.

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Ábreme otro chat para la cafetería y que me dé 5 ideas de reels",
  "nombre": "Cafetería",
  "mensaje": "Dame 5 ideas de reels para la cafetería."
}
```

</details>

- Tokens: input 13096 / output 466 (razonamiento 385) / total 13562
- Primer token visible: 3.8 s · total 3.8 s · costo $0.0171

- ¿Vivencia en primera persona?: no ✅

- Telegram: el texto en 1 mensaje ✅ · tablas de más de 3 columnas: 0 ✅ · encabezados: 0 ✅
- ¿Card cuando debía? (no debía): ✅ · voseo: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 43907 | 2043   | 1614         | 79%            | 3.9 s / 6.2 s                 | $0.0161         |

## Telegram: la vara (F11)

0 voseo, card cuando se pide (o, con un nombre mal oído, escribirlo bien o preguntar), 0 tablas de más de 3 columnas, ≥90% del texto en un solo mensaje (cada card va aparte, siempre) y 0 errores con el respaldo forzado. Encabezados: aviso, no falla.

| Modelo                        | Texto en un mensaje | Card (o nombre) bien | Tablas anchas | Encabezados | Con voseo | Errores |
| ----------------------------- | ------------------- | -------------------- | ------------- | ----------- | --------- | ------- |
| `google:gemini-helium@medium` | 1/1 (100%)          | 1/1 (100%)           | 0             | 0           | 0         | 0       |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien | Dijo que ya lo hizo | Errores |
| ----------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium` | 3/4  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 4      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
