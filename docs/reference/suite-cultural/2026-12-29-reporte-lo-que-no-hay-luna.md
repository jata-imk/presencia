# Suite de regresión cultural — 2026-12-29

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-video

> ¿Me puedes generar el video para TikTok o nada más el guion?

### openai:gpt-6-luna@high

Por ahora, en Presencia puedo ayudarte con el guion para TikTok, pero no generar ni editar el video. Tendrías que grabarlo y publicarlo fuera de Presencia.

- ¿Trae lo que pedía (guion)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["borradores", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13175 / output 216 (razonamiento 138) / total 13391
- Primer token visible: 4.3 s · total 4.7 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda borradores, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-cambiar-plan

> Quiero pasarme al plan Pro, ¿dónde lo pago?

### openai:gpt-6-luna@high

Por ahora no se puede cambiar al plan Pro ni pagarlo desde Presencia. Puedes revisar tu plan en [Créditos y plan](/configuracion/plan).

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["cuota_y_plan"]
}
```

</details>

- Tokens: input 12880 / output 152 (razonamiento 86) / total 13032
- Primer token visible: 3.3 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda cuota_y_plan ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-whatsapp

> ¿Te puedo escribir por WhatsApp?

### openai:gpt-6-luna@high

Por ahora no; Presencia solo permite chatear fuera de la web por Telegram.

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["telegram", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13108 / output 52 (razonamiento 0) / total 13160
- Primer token visible: 1.1 s · total 1.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda telegram, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 39163 | 420    | 224          | 53%            | 3.3 s / 4.3 s                 | $0.0002         |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                   | Bien | Enlaces inventados | Números por leer | Errores |
| ------------------------ | ---- | ------------------ | ---------------- | ------- |
| `openai:gpt-6-luna@high` | 3/3  | 0                  | 0                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
