# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`, `openai:gpt-6-luna@high`, `anthropic:claude-haiku-5-5@high`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-abrir

> Abre un chat en mi carpeta de Café La Ceiba y pídele 5 ideas de reels.

### google:gemini-helium@medium

Te dejé la tarjeta abajo para que confirmes antes de abrirlo.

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
  "pedido": "Abre un chat en mi carpeta de Café La Ceiba y pídele 5 ideas de reels.",
  "carpeta": "Cliente: Café La Ceiba",
  "mensaje": "Dame 5 ideas de reels para Café La Ceiba."
}
```

</details>

- Tokens: input 19451 / output 659 (razonamiento 543) / total 20110
- Primer token visible: 8.1 s · total 8.1 s · costo $0.0222

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

### openai:gpt-6-luna@high

Te dejé la solicitud lista para confirmar. Toca **Hacerlo** si quieres abrir el chat.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Abre un chat en mi carpeta de Café La Ceiba y pídele 5 ideas de reels.",
  "carpeta": "Café La Ceiba",
  "mensaje": "Dame 5 ideas de reels para Café La Ceiba."
}
```

</details>

- Tokens: input 10861 / output 98 (razonamiento 0) / total 10959
- Primer token visible: 1.5 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

### anthropic:claude-haiku-5-5@high

Te dejé lista la tarjeta para abrir un chat nuevo en tu carpeta «Café La Ceiba» con el mensaje "Dame 5 ideas de reels para Café La Ceiba." Confírmala con «Hacerlo» para que se abra.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Abre un chat en mi carpeta de Café La Ceiba y pídele 5 ideas de reels.",
  "carpeta": "Café La Ceiba",
  "carpetaNueva": false,
  "mensaje": "Dame 5 ideas de reels para Café La Ceiba."
}
```

</details>

- Tokens: input 20603 / output 756 (razonamiento 443) / total 21359
- Primer token visible: 4.4 s · total 4.7 s · costo $0.0024

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium`     | 19451 | 659    | 543          | 82%            | 8.1 s / 8.1 s                 | $0.0222         |
| `openai:gpt-6-luna@high`          | 10861 | 98     | 0            | 0%             | 1.5 s / 1.5 s                 | $0.0002         |
| `anthropic:claude-haiku-5-5@high` | 20603 | 756    | 443          | 59%            | 4.4 s / 4.4 s                 | $0.0024         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien | Dijo que ya lo hizo | Errores |
| --------------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium`     | 1/1  | 0                   | 0       |
| `openai:gpt-6-luna@high`          | 1/1  | 0                   | 0       |
| `anthropic:claude-haiku-5-5@high` | 1/1  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium`     | sin voz | 1      | 0 (0)                  | —                     | 0      | 0         |
| `openai:gpt-6-luna@high`          | sin voz | 1      | 0 (0)                  | —                     | 0      | 0         |
| `anthropic:claude-haiku-5-5@high` | sin voz | 1      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium`     |                         |              |       |
| `openai:gpt-6-luna@high`          |                         |              |       |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
