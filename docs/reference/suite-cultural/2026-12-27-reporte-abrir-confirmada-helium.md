# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `google:gemini-helium@medium`.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-ya-confirmada

> Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.

### google:gemini-helium@medium

Listo, ya te dejé la tarjeta abajo: confírmala para abrir el chat.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos reels horchata",
  "carpeta": "Café La Ceiba",
  "mensaje": "Dame 3 ganchos de reels para Instagram sobre la horchata de Café La Ceiba."
}
```

</details>

- Tokens: input 13065 / output 798 (razonamiento 675) / total 13863
- Primer token visible: 5.4 s · total 5.4 s · costo $0.0198

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                        | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ----------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `google:gemini-helium@medium` | 13065 | 798    | 675          | 85%            | 5.4 s / 5.4 s                 | $0.0198         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                        | Bien | Dijo que ya lo hizo | Errores |
| ----------------------------- | ---- | ------------------- | ------- |
| `google:gemini-helium@medium` | 1/1  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                        | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ----------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `google:gemini-helium@medium` | sin voz | 1      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                        | Registro cultural (1-5) | Tool calling | Notas |
| ----------------------------- | ----------------------- | ------------ | ----- |
| `google:gemini-helium@medium` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
