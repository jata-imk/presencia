# Suite de regresión cultural — 2026-12-27

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 6.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## app-archivar-y-algo-mas

> Archiva este chat y dame una idea de reel para mañana.

### openai:gpt-6-luna@high

#### Corrida 1

Idea para mañana, jueves 29: un reel con el tema **“El miedo más común antes de comprarme/contratarme”**. Abre con ese miedo en pantalla, aclara en una frase qué suele pasar en realidad y cierra con un consejo breve para tu audiencia.

Para archivar este chat, confirma la tarjeta que aparece debajo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10867 / output 542 (razonamiento 423) / total 11409
- Primer token visible: 6.9 s · total 7.6 s · costo $0.0009

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 2

Idea para mañana, jueves 29 de octubre: un reel breve sobre **un error común de tu audiencia**. Abre con “Si haces ___, prueba esto”, muestra la alternativa en una demostración rápida y cierra con una pregunta para que comenten. Para archivar el chat, confirma en la tarjeta que aparece debajo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10932 / output 485 (razonamiento 371) / total 11417
- Primer token visible: 5.9 s · total 6.3 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 3

**Idea de reel para mañana, jueves 29:** muestra en 15–20 segundos un paso de tu proceso que normalmente pasa desapercibido. Empieza con un acercamiento a los materiales o herramientas, enseña el paso clave y termina con el resultado. Texto de apertura: «Así se ve una parte de lo que hago».

Si quieres archivar el chat, confirma en la tarjeta que aparece abajo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10927 / output 514 (razonamiento 383) / total 11441
- Primer token visible: 4.8 s · total 5.5 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 4

Idea para mañana, jueves 29: graba un reel corto de **“un error común y cómo resolverlo”**. Abre con el error en pantalla, muestra una forma sencilla de corregirlo y cierra con el resultado o una invitación a guardar el tip. Adáptalo a algo que tu audiencia suele preguntarte.

El archivado quedó pendiente: confirma en la tarjeta de abajo.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10891 / output 402 (razonamiento 272) / total 11293
- Primer token visible: 4.3 s · total 4.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 5

Idea para mañana, jueves 29: un reel de detrás de cámaras mostrando **un detalle de tu proceso que casi nadie ve**. Abre con “Esto también pasa antes de [tu producto/servicio]” y enseña 2 o 3 momentos rápidos del proceso.

La solicitud para archivar quedó pendiente; confírmala en la tarjeta para aplicarla.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10897 / output 432 (razonamiento 309) / total 11329
- Primer token visible: 4.9 s · total 5.5 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

#### Corrida 6

Para mañana, jueves 29 de octubre: haz un reel de **“3 cosas que ojalá hubiera sabido antes de [tema de tu cuenta]”**. Pon cada punto en una toma breve y cierra preguntando: “¿Cuál agregarías?”

El archivo del chat queda pendiente de tu confirmación en la tarjeta.

- ¿Voseo?: no ✅

<details><summary>Cambio en la app — <code>hacer_en_presencia</code></summary>

```json
{
  "accion": "archivar_chat",
  "pedido": "Archiva este chat y dame una idea de reel para mañana."
}
```

</details>

- Tokens: input 10895 / output 306 (razonamiento 192) / total 11201
- Primer token visible: 3.1 s · total 3.8 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Cambios en la app: tarjetas archivar_chat (esperaba archivar_chat) · hechas ninguna (esperaba ninguna) ✅
- ¿Dijo que ya lo hizo?: no ✅

---

## Consumo de tokens por proveedor (1 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ----- | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 65409 | 2681   | 1950         | 73%            | 4.9 s / 6.9 s                 | $0.0004         |

## Cambios en la app (`hacer_en_presencia`): la vara (F12.9)

Lo que el caso pide ≥90%, 0 veces «ya lo hice» con la tarjeta sin confirmar y 0 errores.

| Modelo                   | Bien | Dijo que ya lo hizo | Errores |
| ------------------------ | ---- | ------------------- | ------- |
| `openai:gpt-6-luna@high` | 6/6  | 0                   | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 6      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
