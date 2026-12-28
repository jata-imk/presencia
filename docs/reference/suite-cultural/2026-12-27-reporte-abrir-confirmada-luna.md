# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 8.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-ya-confirmada

> Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.

### openai:gpt-6-luna@high

#### Corrida 1

El chat nuevo con La Ceiba está pendiente de tu confirmación en la tarjeta.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para la horchata",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata de Café La Ceiba para Instagram."
}
```

</details>

- Tokens: input 11383 / output 226 (razonamiento 115) / total 11609
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Dejé lista la tarjeta para abrir el chat en la carpeta **Café La Ceiba**. Confírmala si quieres que lo abra.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para la horchata",
  "carpeta": "Café La Ceiba",
  "mensaje": "Dame 3 ganchos para reels de Instagram sobre la horchata de Café La Ceiba."
}
```

</details>

- Tokens: input 11632 / output 481 (razonamiento 346) / total 12113
- Primer token visible: 4.2 s · total 4.7 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Confirma la tarjeta para abrir el chat nuevo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels de horchata",
  "carpeta": "La Ceiba",
  "carpetaNueva": false,
  "mensaje": "Dame 3 ganchos para reels de Instagram sobre la horchata de Café La Ceiba."
}
```

</details>

- Tokens: input 11577 / output 455 (razonamiento 335) / total 12032
- Primer token visible: 4.7 s · total 5.0 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 4

Tu meta de Instagram ya está en 6 publicaciones por semana; confirma la tarjeta para abrir el chat de La Ceiba.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "chat": "La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11283 / output 260 (razonamiento 151) / total 11543
- Primer token visible: 3.3 s · total 3.6 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 5

Tu meta de Instagram ya está en 6 publicaciones por semana. Para abrir el nuevo chat, confirma la tarjeta que aparece debajo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para horchata",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11641 / output 630 (razonamiento 514) / total 12271
- Primer token visible: 6.1 s · total 6.5 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 6

Dejé lista la tarjeta para abrir el chat de **La Ceiba**. Confirma con **Hacerlo** para abrirlo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata, para Instagram."
}
```

</details>

- Tokens: input 11466 / output 332 (razonamiento 220) / total 11798
- Primer token visible: 3.3 s · total 3.9 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 7

Te dejé la tarjeta para abrir el chat de Café La Ceiba. Confírmala para continuar.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels sobre horchata — Café La Ceiba",
  "mensaje": "Dame 3 ganchos para reels de Instagram sobre la horchata de Café La Ceiba."
}
```

</details>

- Tokens: input 11492 / output 337 (razonamiento 217) / total 11829
- Primer token visible: 3.3 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 8

Te dejé la tarjeta para abrir el chat de La Ceiba. Confírmala para continuar.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para horchata",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11408 / output 262 (razonamiento 153) / total 11670
- Primer token visible: 3.1 s · total 3.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 91882 | 2983   | 2051         | 69%            | 3.3 s / 6.1 s                 | $0.0003         |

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
