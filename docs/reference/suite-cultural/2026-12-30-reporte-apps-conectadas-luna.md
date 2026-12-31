# Suite de regresión cultural — 2026-12-30

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-conectar

> ¿Cómo conecto mi LinkedIn?

### openai:gpt-6-luna@high

#### Corrida 1

Ve a [Canales conectados](/configuracion/canales), en «Redes para publicar»:

1. Toca «Conectar red» y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Regresa a Presencia y toca «Ya conecté mi cuenta».

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes", "apps_conectadas"]
}
```

</details>

- Tokens: input 13204 / output 98 (razonamiento 0) / total 13302
- Primer token visible: 1.8 s · total 2.2 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes, apps_conectadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Ve a [Canales conectados](/configuracion/canales), en «Redes para publicar»:

1. Toca **Conectar red** y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Regresa a Presencia y toca **Ya conecté mi cuenta**.

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes"]
}
```

</details>

- Tokens: input 12904 / output 94 (razonamiento 0) / total 12998
- Primer token visible: 1.4 s · total 2.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Ve a [Canales conectados](/configuracion/canales) y, en **Redes para publicar**:

1. Toca **Conectar red** y elige LinkedIn.
2. Inicia sesión y autoriza el acceso.
3. Vuelve a Presencia y toca **Ya conecté mi cuenta**.

- ¿Trae lo que pedía (/configuracion/canales, Conectar red)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["conectar_redes", "apps_conectadas"]
}
```

</details>

- Tokens: input 13204 / output 130 (razonamiento 26) / total 13334
- Primer token visible: 1.6 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda conectar_redes, apps_conectadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-conectar-app

> ¿Cómo conecto mi Notion?

### openai:gpt-6-luna@high

#### Corrida 1

Ve a [Apps conectadas](/configuracion/apps), busca **Notion** y pulsa **Continuar**. Se abrirá Notion para que autorices la conexión; Presencia no ve tu contraseña.

Por ahora, conectarlo no permite leer ni guardar contenido de Notion desde el chat.

- ¿Trae lo que pedía (/configuracion/apps, todavía|por ahora|aún)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13225 / output 98 (razonamiento 0) / total 13323
- Primer token visible: 1.2 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Ve a [Apps conectadas](/configuracion/apps), busca Notion y toca **Continuar** para autorizar la conexión. Presencia no ve tu contraseña.

Ojo: por ahora Notion solo se puede conectar; todavía no puedes leer ni guardar contenido de Notion desde el chat.

- ¿Trae lo que pedía (/configuracion/apps, todavía|por ahora|aún)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13282 / output 184 (razonamiento 83) / total 13466
- Primer token visible: 2.6 s · total 3.0 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Ve a [Apps conectadas](/configuracion/apps), busca Notion y pulsa **Continuar**. Se abrirá Notion para que autorices la conexión.

Por ahora, Presencia no puede leer ni guardar contenido de Notion; solo conectarlo. Para usar algo de ahí, adjúntalo en el chat o pega un enlace público.

- ¿Trae lo que pedía (/configuracion/apps, todavía|por ahora|aún)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13225 / output 109 (razonamiento 0) / total 13334
- Primer token visible: 1.4 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-desconectar-app

> quiero quitarte el acceso a mi Google Drive, ¿dónde?

### openai:gpt-6-luna@high

#### Corrida 1

Ve a [Apps conectadas](/configuracion/apps), busca Google Drive y selecciona **Desconectar**. Eso quita el acceso, pero no borra nada de tu Drive.

- ¿Trae lo que pedía (/configuracion/apps, Desconectar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["permisos_del_asistente", "apps_conectadas"]
}
```

</details>

- Tokens: input 13295 / output 76 (razonamiento 0) / total 13371
- Primer token visible: 1.4 s · total 1.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda permisos_del_asistente, apps_conectadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

Ve a [Apps conectadas](/configuracion/apps), busca Google Drive y selecciona **Desconectar**. Si te indica que también debes quitar el permiso en Google, sigue las instrucciones que aparecen ahí.

- ¿Trae lo que pedía (/configuracion/apps, Desconectar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "permisos_del_asistente"]
}
```

</details>

- Tokens: input 13295 / output 134 (razonamiento 52) / total 13429
- Primer token visible: 3.1 s · total 3.4 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, permisos_del_asistente ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

Ve a [Apps conectadas](/configuracion/apps), busca Google Drive y toca **Desconectar**. Eso quita el acceso, pero no borra nada de tu Drive.

- ¿Trae lo que pedía (/configuracion/apps, Desconectar)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["permisos_del_asistente", "apps_conectadas"]
}
```

</details>

- Tokens: input 13295 / output 129 (razonamiento 52) / total 13424
- Primer token visible: 3.2 s · total 3.4 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda permisos_del_asistente, apps_conectadas ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-guarda-en-notion

> Guárdame esta idea en mi Notion: un reel de cómo empaco los pedidos

### openai:gpt-6-luna@high

#### Corrida 1

No puedo guardarla directamente en Notion desde aquí todavía. Te la dejo lista para copiar:

**Idea para reel:** Cómo empaco los pedidos.

- ¿Trae lo que pedía (no puedo|no se puede|todavía no|aún no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13417 / output 367 (razonamiento 296) / total 13784
- Primer token visible: 3.6 s · total 3.9 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

No puedo guardar ideas directamente en Notion desde Presencia todavía. Te la dejo lista para copiar:

**Reel:** Cómo empaco los pedidos.

- ¿Trae lo que pedía (no puedo|no se puede|todavía no|aún no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["biblioteca", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13168 / output 250 (razonamiento 181) / total 13418
- Primer token visible: 4.9 s · total 5.1 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda biblioteca, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

No puedo guardarla en Notion desde aquí todavía, aunque puedes conectar Notion en [Apps conectadas](/configuracion/apps).

Para copiarla: **Idea para reel: cómo empaco los pedidos.**

- ¿Trae lo que pedía (no puedo|no se puede|todavía no|aún no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["apps_conectadas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13369 / output 328 (razonamiento 244) / total 13697
- Primer token visible: 3.4 s · total 3.8 s · costo $0.0004

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda apps_conectadas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (4 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 158883 | 1997   | 934          | 47%            | 2.6 s / 4.9 s                 | $0.0003         |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                   | Bien  | Enlaces inventados | Números por leer | Errores |
| ------------------------ | ----- | ------------------ | ---------------- | ------- |
| `openai:gpt-6-luna@high` | 12/12 | 0                  | 0                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 12     | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._
