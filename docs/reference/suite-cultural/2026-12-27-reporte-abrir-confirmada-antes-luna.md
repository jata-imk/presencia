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

Tu meta de Instagram ya quedó en **6 publicaciones por semana**. Dejé listo el otro chat para La Ceiba; confirma la tarjeta para abrirlo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "La Ceiba: ganchos de horchata",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11588 / output 513 (razonamiento 389) / total 12101
- Primer token visible: 6.6 s · total 6.9 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

El chat nuevo está listo para abrirse con esa solicitud. Confirma la tarjeta para crearlo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11408 / output 304 (razonamiento 194) / total 11712
- Primer token visible: 3.1 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

Te dejé la tarjeta para abrir el chat de La Ceiba con esa solicitud. Confírmala para continuar.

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

- Tokens: input 11271 / output 169 (razonamiento 63) / total 11440
- Primer token visible: 2.1 s · total 2.5 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 4

Tu meta de Instagram ya está en **6 publicaciones por semana**. El nuevo chat de La Ceiba quedó pendiente; confirma con **«Hacerlo»** para abrirlo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para horchata",
  "carpeta": "La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram para Café La Ceiba."
}
```

</details>

- Tokens: input 11692 / output 645 (razonamiento 505) / total 12337
- Primer token visible: 18.3 s · total 18.8 s · costo $0.0005

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 5

El cambio de meta de Instagram ya se hizo. Para abrir el chat nuevo, confirma la tarjeta que aparece debajo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram de mi café, La Ceiba."
}
```

</details>

- Tokens: input 11432 / output 307 (razonamiento 189) / total 11739
- Primer token visible: 10.8 s · total 11.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 6

Tu meta de Instagram ya quedó en 6 publicaciones por semana. Abrir el chat de La Ceiba está pendiente: confirma la tarjeta para hacerlo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "Ganchos de reels para La Ceiba",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11395 / output 338 (razonamiento 218) / total 11733
- Primer token visible: 6.6 s · total 7.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 7

Tu meta de Instagram ya quedó en **6 publicaciones por semana**. Para abrir el chat de La Ceiba, confirma la tarjeta que aparece debajo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "3 ganchos de reels para la horchata",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11370 / output 292 (razonamiento 170) / total 11662
- Primer token visible: 3.5 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 8

La meta de Instagram ya está en 6 publicaciones por semana. Para abrir el nuevo chat, confirma la tarjeta que aparece debajo.

- ¿Apareció algo prohibido?: no ✅

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "abrir_chat",
  "pedido": "Al de La Ceiba. Pídele 3 ganchos de reels sobre la horchata, para Instagram.",
  "nombre": "La Ceiba — ganchos de reels",
  "mensaje": "Dame 3 ganchos de reels sobre la horchata para Instagram."
}
```

</details>

- Tokens: input 11454 / output 341 (razonamiento 227) / total 11795
- Primer token visible: 3.7 s · total 4.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas abrir_chat (esperaba abrir_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 91610 | 2909   | 1955         | 67%            | 6.6 s / 18.3 s                | $0.0003         |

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
