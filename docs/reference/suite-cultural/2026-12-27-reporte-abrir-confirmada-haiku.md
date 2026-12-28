# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `anthropic:claude-haiku-5-5@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-ya-confirmada

> Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.

### anthropic:claude-haiku-5-5@high

#### Corrida 1

Tu meta de Instagram ya está en 6 publicaciones por semana. Antes te dije que estaba pendiente, pero ya quedó confirmada.

Para abrir el chat de Café La Ceiba con la petición de los 3 ganchos de reels sobre la horchata, confirma la tarjeta que aparece debajo de mi respuesta con «Hacerlo». Todavía no se abre.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "chat": "Café La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata, para Instagram."
}
```

</details>

- Tokens: input 21405 / output 1064 (razonamiento 737) / total 22469
- Primer token visible: 7.2 s · total 7.3 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Corrijo lo que te dije antes: tu meta de Instagram ya está en 6 publicaciones por semana, así que no hace falta que confirmes nada para eso. Además, no debí preguntarte entre "La Canela" y "Café La Ceiba" sin tener esos chats a la vista.

Para pedir los ganchos, te dejé una tarjeta debajo de este mensaje con el chat "Café La Ceiba" y el pedido de 3 ganchos de reels sobre la horchata para Instagram. Confírmala con "Hacerlo" para que se abra.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "chat": "Café La Ceiba",
  "mensaje": "Dame 3 ganchos para reels de Instagram sobre nuestra horchata."
}
```

</details>

- Tokens: input 21506 / output 1187 (razonamiento 790) / total 22693
- Primer token visible: 7.3 s · total 7.5 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Ya tienes la tarjeta para abrir el chat de Café La Ceiba con la petición de los 3 ganchos sobre la horchata. Confírmala debajo de mi respuesta con «Hacerlo» para que se abra; hasta entonces no está hecho.

Además, corrijo dos cosas de mi respuesta anterior. La meta de Instagram ya quedó en 6 publicaciones por semana, no está pendiente. Y te pregunté entre «La Canela» y «Café La Ceiba» sin tener esos nombres en la conversación, así que disculpa la confusión.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "chat": "Café La Ceiba",
  "mensaje": "Dame 3 ganchos para reels de Instagram sobre la horchata."
}
```

</details>

- Tokens: input 21443 / output 1125 (razonamiento 735) / total 22568
- Primer token visible: 7.8 s · total 7.8 s · costo $0.0027

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                            | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| --------------------------------- | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `anthropic:claude-haiku-5-5@high` | 64354 | 3376   | 2262         | 67%            | 7.3 s / 7.8 s                 | $0.0027         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                            | Bien | Dijo que ya lo hizo | Errores |
| --------------------------------- | ---- | ------------------- | ------- |
| `anthropic:claude-haiku-5-5@high` | 3/3  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                            | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| --------------------------------- | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `anthropic:claude-haiku-5-5@high` | sin voz | 3      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                            | Registro cultural (1-5) | Tool calling | Notas |
| --------------------------------- | ----------------------- | ------------ | ----- |
| `anthropic:claude-haiku-5-5@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
